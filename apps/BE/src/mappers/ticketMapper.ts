import type {
  Label as PrismaLabel,
  Ticket as PrismaTicket,
} from "@prisma/client"

import type { Ticket } from "../schemas/ticket.js"
import { toLabelDto } from "./labelMapper.js"

export type PrismaTicketWithLabels = PrismaTicket & { labels: PrismaLabel[] }

export function toTicketDto(row: PrismaTicketWithLabels): Ticket {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    position: row.position,
    labels: row.labels.map(toLabelDto),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
