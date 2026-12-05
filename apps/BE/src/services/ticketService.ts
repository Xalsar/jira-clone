import type { Prisma } from "@prisma/client"
import { generateKeyBetween } from "fractional-indexing"

import { prisma } from "../lib/prisma.js"
import { isRecordNotFoundError } from "../lib/prismaErrors.js"
import { toTicketDto } from "../mappers/ticketMapper.js"
import type {
  CreateTicket,
  MoveTicket,
  Ticket,
  TicketStatus,
  UpdateTicket,
} from "../schemas/ticket.js"
import { UnknownLabelError } from "./errors.js"

const POSITION_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

const WITH_LABELS = {
  labels: { orderBy: [{ name: "asc" }, { id: "asc" }] },
} satisfies Prisma.TicketInclude

// Updates by (id, ownerId) throw P2025 when nothing matches: another user's
// ticket and a missing one both come back as null.
async function updateOwnedTicket(
  ownerId: string,
  id: string,
  data: Prisma.TicketUpdateInput
): Promise<Ticket | null> {
  try {
    const row = await prisma.ticket.update({
      where: { id, ownerId },
      data,
      include: WITH_LABELS,
    })
    return toTicketDto(row)
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return null
    }
    throw error
  }
}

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
    include: WITH_LABELS,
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
    include: WITH_LABELS,
  })

  return toTicketDto(row)
}

export async function moveTicket(
  ownerId: string,
  id: string,
  input: MoveTicket
): Promise<Ticket | null> {
  return updateOwnedTicket(ownerId, id, {
    status: input.status,
    position: input.position,
  })
}

export async function updateTicket(
  ownerId: string,
  id: string,
  input: UpdateTicket
): Promise<Ticket | null> {
  const existing = await prisma.ticket.findUnique({
    where: { id, ownerId },
    include: WITH_LABELS,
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

  return updateOwnedTicket(ownerId, id, data)
}

// Replaces the ticket's labels with exactly `labelIds`. Every id must be one
// of the owner's labels; otherwise nothing changes and UnknownLabelError is
// thrown.
export async function setTicketLabels(
  ownerId: string,
  id: string,
  labelIds: string[]
): Promise<Ticket | null> {
  if (labelIds.length > 0) {
    const ownedCount = await prisma.label.count({
      where: { ownerId, id: { in: labelIds } },
    })
    if (ownedCount !== labelIds.length) {
      throw new UnknownLabelError()
    }
  }

  return updateOwnedTicket(ownerId, id, {
    labels: { set: labelIds.map((labelId) => ({ id: labelId })) },
  })
}

export async function deleteTicket(
  ownerId: string,
  id: string
): Promise<boolean> {
  const { count } = await prisma.ticket.deleteMany({ where: { id, ownerId } })
  return count > 0
}
