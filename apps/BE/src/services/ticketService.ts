import { generateKeyBetween } from "fractional-indexing"

import { prisma } from "../lib/prisma.js"
import { toTicketDto } from "../mappers/ticketMapper.js"
import type { CreateTicket, MoveTicket, Ticket } from "../schemas/ticket.js"

const POSITION_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

export async function listTickets(): Promise<Ticket[]> {
  const rows = await prisma.ticket.findMany({
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  })

  return rows.map(toTicketDto)
}

export async function createTicket(input: CreateTicket): Promise<Ticket> {
  const firstInColumn = await prisma.ticket.findFirst({
    where: { status: input.status },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { position: true },
  })

  const position = generateKeyBetween(
    null,
    firstInColumn?.position ?? null,
    POSITION_DIGITS
  )

  const trimmedDescription = input.description?.trim() ?? ""
  const row = await prisma.ticket.create({
    data: {
      title: input.title.trim(),
      description: trimmedDescription.length > 0 ? trimmedDescription : null,
      status: input.status,
      position,
    },
  })

  return toTicketDto(row)
}

export async function moveTicket(
  id: string,
  input: MoveTicket
): Promise<Ticket | null> {
  const [row] = await prisma.ticket.updateManyAndReturn({
    where: { id },
    data: {
      status: input.status,
      position: input.position,
    },
  })

  return row ? toTicketDto(row) : null
}
