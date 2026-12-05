import { generateNKeysBetween } from "fractional-indexing"

import { prisma } from "../lib/prisma.js"
import type { TicketStatus } from "../schemas/ticket.js"

const POSITION_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

const SEED_TICKETS: Array<{
  id: string
  title: string
  description: string | null
  status: TicketStatus
}> = [
  {
    id: "seed-ticket-1",
    title: "Design drag-and-drop interaction with dnd-kit",
    description:
      "Plan column drop zones and optimistic SWR updates for moving cards between statuses.",
    status: "TODO",
  },
  {
    id: "seed-ticket-2",
    title: "Add ticket creation dialog",
    description:
      "Allow creating new tickets with title, optional description, and initial status.",
    status: "TODO",
  },
  {
    id: "seed-ticket-3",
    title: "Support editing and deleting tickets",
    description: null,
    status: "TODO",
  },
  {
    id: "seed-ticket-4",
    title: "Build read-only 3-column Kanban board",
    description:
      "Fetch seeded tickets from Hono API via generated Orval SWR hooks and group by status.",
    status: "IN_PROGRESS",
  },
  {
    id: "seed-ticket-5",
    title: "Wire OpenAPI spec to Orval client generation",
    description:
      "Keep Zod route contracts as the single source of truth for validation and FE types.",
    status: "IN_PROGRESS",
  },
  {
    id: "seed-ticket-6",
    title: "Bootstrap pnpm monorepo with Hono and Next.js",
    description:
      "Configure TypeScript, Prettier, Vitest coverage thresholds, and local Postgres.",
    status: "DONE",
  },
  {
    id: "seed-ticket-7",
    title: "Configure Prisma 6 schema and initial migration",
    description:
      "Define Ticket model with TODO, IN_PROGRESS, and DONE status enum.",
    status: "DONE",
  },
]

function buildSeedTicketsWithPositions() {
  const grouped = new Map<TicketStatus, typeof SEED_TICKETS>()
  for (const ticket of SEED_TICKETS) {
    const list = grouped.get(ticket.status) ?? []
    list.push(ticket)
    grouped.set(ticket.status, list)
  }

  return Array.from(grouped.values()).flatMap((columnTickets) => {
    const positions = generateNKeysBetween(
      null,
      null,
      columnTickets.length,
      POSITION_DIGITS
    )
    return columnTickets.map((ticket, index) => ({
      ...ticket,
      position: positions[index]!,
    }))
  })
}

async function main() {
  // Tickets must have an owner; seed them for the oldest existing user.
  const owner = await prisma.user.findFirst({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, email: true },
  })
  if (!owner) {
    throw new Error(
      "No users found. Sign up in the app first, then re-run the seed."
    )
  }

  const tickets = buildSeedTicketsWithPositions().map((ticket) => ({
    ...ticket,
    ownerId: owner.id,
  }))

  for (const ticket of tickets) {
    await prisma.ticket.upsert({
      where: { id: ticket.id },
      update: {
        title: ticket.title,
        description: ticket.description,
        status: ticket.status,
        position: ticket.position,
        ownerId: ticket.ownerId,
      },
      create: ticket,
    })
  }

  console.log(`Seeded ${tickets.length} tickets for ${owner.email}.`)
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
