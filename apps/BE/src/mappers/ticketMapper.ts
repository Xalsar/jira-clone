import type { Ticket as PrismaTicket } from "@prisma/client"

import type { Ticket } from "../schemas/ticket.js"

export function toTicketDto(row: PrismaTicket): Ticket {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
