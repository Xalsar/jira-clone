import { prisma } from "../lib/prisma.js"
import type { Ticket } from "../schemas/ticket.js"

export async function listTickets(): Promise<Ticket[]> {
  const rows = await prisma.ticket.findMany({
    orderBy: { createdAt: "asc" },
  })

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }))
}
