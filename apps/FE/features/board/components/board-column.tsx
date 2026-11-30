import { Badge } from "@/components/ui/badge"
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty"
import { cn } from "@/lib/utils"
import type { Ticket, TicketStatus } from "@/src/lib/api/generated/model"

import { TicketCard } from "./ticket-card"

export interface BoardColumnProps {
  status: TicketStatus
  label: string
  accentClassName: string
  tickets: Ticket[]
}

export function BoardColumn({
  status,
  label,
  accentClassName,
  tickets,
}: BoardColumnProps) {
  const headingId = `column-${status.toLowerCase()}`

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-80 flex-col rounded-xl border bg-muted/45 p-3.5"
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-full", accentClassName)}
          />
          <h2 id={headingId} className="text-sm font-semibold tracking-tight">
            {label}
          </h2>
        </div>
        <Badge variant="secondary" aria-label={`${tickets.length} tickets`}>
          {tickets.length}
        </Badge>
      </div>

      {tickets.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyDescription>No tickets in {label}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <TicketCard ticket={ticket} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
