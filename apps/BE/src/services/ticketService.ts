import { generateKeyBetween } from "fractional-indexing"

import { prisma } from "../lib/prisma.js"
import { toTicketDto } from "../mappers/ticketMapper.js"
import type {
  CreateTicket,
  MoveTicket,
  Ticket,
  TicketStatus,
  UpdateTicket,
} from "../schemas/ticket.js"

const POSITION_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

async function generateTopPosition(
  ownerId: string,
  status: TicketStatus
): Promise<string> {
  const firstInColumn = await prisma.ticket.findFirst({
    where: { ownerId, status },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { position: true },
  })

  return generateKeyBetween(
    null,
    firstInColumn?.position ?? null,
    POSITION_DIGITS
  )
}

// Every query is scoped by ownerId: tickets are private to their owner, and
// another user's ticket is indistinguishable from a missing one.
export async function listTickets(ownerId: string): Promise<Ticket[]> {
  const rows = await prisma.ticket.findMany({
    where: { ownerId },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  })

  return rows.map(toTicketDto)
}

export async function createTicket(
  ownerId: string,
  input: CreateTicket
): Promise<Ticket> {
  const position = await generateTopPosition(ownerId, input.status)

  const row = await prisma.ticket.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      position,
      ownerId,
    },
  })

  return toTicketDto(row)
}

export async function moveTicket(
  ownerId: string,
  id: string,
  input: MoveTicket
): Promise<Ticket | null> {
  const [row] = await prisma.ticket.updateManyAndReturn({
    where: { id, ownerId },
    data: {
      status: input.status,
      position: input.position,
    },
  })

  return row ? toTicketDto(row) : null
}

export async function updateTicket(
  ownerId: string,
  id: string,
  input: UpdateTicket
): Promise<Ticket | null> {
  const existing = await prisma.ticket.findUnique({
    where: { id, ownerId },
  })
  if (!existing) {
    return null
  }

  const { status, ...fields } = input
  const statusChanged = status !== undefined && status !== existing.status
  const hasFieldUpdates = Object.values(fields).some(
    (value) => value !== undefined
  )

  // Schema guarantees at least one field; the only no-op left is
  // re-sending the ticket's current status.
  if (!statusChanged && !hasFieldUpdates) {
    return toTicketDto(existing)
  }

  const data = {
    ...fields,
    ...(statusChanged && {
      status,
      position: await generateTopPosition(ownerId, status),
    }),
  }

  const [row] = await prisma.ticket.updateManyAndReturn({
    where: { id, ownerId },
    data,
  })

  return row ? toTicketDto(row) : null
}

export async function deleteTicket(
  ownerId: string,
  id: string
): Promise<boolean> {
  const { count } = await prisma.ticket.deleteMany({ where: { id, ownerId } })
  return count > 0
}
