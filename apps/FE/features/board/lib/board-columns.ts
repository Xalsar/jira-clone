import type { TicketStatus } from "@/src/lib/api/generated/model"

export interface BoardColumnConfig {
  status: TicketStatus
  label: string
  accentClassName: string
}

export const BOARD_COLUMNS: ReadonlyArray<BoardColumnConfig> = [
  {
    status: "TODO",
    label: "Todo",
    accentClassName: "bg-muted-foreground/60",
  },
  {
    status: "IN_PROGRESS",
    label: "In progress",
    accentClassName: "bg-info",
  },
  {
    status: "DONE",
    label: "Done",
    accentClassName: "bg-success",
  },
]

export function getColumnLabel(status: TicketStatus): string {
  return (
    BOARD_COLUMNS.find((column) => column.status === status)?.label ?? status
  )
}
