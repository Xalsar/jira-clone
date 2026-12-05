import type { Label as PrismaLabel } from "@prisma/client"

import type { Label, LabelWithUsage } from "../schemas/label.js"

export type PrismaLabelWithCount = PrismaLabel & {
  _count: { tickets: number }
}

export function toLabelDto(row: PrismaLabel): Label {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
  }
}

export function toLabelWithUsageDto(row: PrismaLabelWithCount): LabelWithUsage {
  return {
    ...toLabelDto(row),
    ticketCount: row._count.tickets,
  }
}
