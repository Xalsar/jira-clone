import { AlertCircle } from "lucide-react"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Ticket, TicketStatus } from "@/src/lib/api/generated/model"

import { getColumnTickets } from "../lib/ticket-order"
import { BoardColumn } from "./board-column"

const BOARD_COLUMNS: ReadonlyArray<{
  status: TicketStatus
  label: string
  accentClassName: string
}> = [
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

export interface BoardContentProps {
  isLoading: boolean
  isError: boolean
  tickets: Ticket[]
  onRetry: () => void
}

export function BoardContent({
  isLoading,
  isError,
  tickets,
  onRetry,
}: BoardContentProps) {
  if (isLoading) {
    return (
      <div
        aria-label="Loading board"
        className="grid grid-cols-1 gap-5 md:grid-cols-3"
      >
        {BOARD_COLUMNS.map((column) => (
          <div
            key={column.status}
            className="flex min-h-80 flex-col gap-3 rounded-xl border bg-muted/45 p-3.5"
          >
            <div className="flex items-center justify-between px-0.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-7 rounded-full" />
            </div>
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Could not load tickets</AlertTitle>
        <AlertDescription>
          Check that the backend API is running and try again.
        </AlertDescription>
        <AlertAction>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </AlertAction>
      </Alert>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {BOARD_COLUMNS.map((column) => (
        <BoardColumn
          key={column.status}
          status={column.status}
          label={column.label}
          accentClassName={column.accentClassName}
          tickets={getColumnTickets(tickets, column.status)}
        />
      ))}
    </div>
  )
}
