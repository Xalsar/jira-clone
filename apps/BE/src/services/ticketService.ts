import { prisma } from "../lib/prisma.js"
import { toTicketDto } from "../mappers/ticketMapper.js"
import type { MoveTicket, Ticket } from "../schemas/ticket.js"

export async function listTickets(): Promise<Ticket[]> {
  const rows = await prisma.ticket.findMany({
    orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  })

  return rows.map(toTicketDto)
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
