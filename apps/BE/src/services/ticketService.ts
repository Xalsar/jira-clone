import { prisma } from "../lib/prisma.js"
import { toTicketDto } from "../mappers/ticketMapper.js"
import type { Ticket, TicketStatus } from "../schemas/ticket.js"

export async function listTickets(): Promise<Ticket[]> {
  const rows = await prisma.ticket.findMany({
    orderBy: { createdAt: "asc" },
  })

  return rows.map(toTicketDto)
}

export async function updateTicketStatus(
  id: string,
  status: TicketStatus
): Promise<Ticket | null> {
  const [row] = await prisma.ticket.updateManyAndReturn({
    where: { id },
    data: { status },
  })

  return row ? toTicketDto(row) : null
}
