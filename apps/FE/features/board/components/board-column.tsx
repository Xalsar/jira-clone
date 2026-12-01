"use client"

import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { Plus } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from "@/components/ui/empty"
import { cn } from "@/lib/utils"
import type { Ticket, TicketStatus } from "@/src/lib/api/generated/model"

import { DraggableTicketCard } from "./draggable-ticket-card"

export interface BoardColumnProps {
  status: TicketStatus
  label: string
  accentClassName: string
  tickets: Ticket[]
  onAddTicket: (status: TicketStatus) => void
  onSelectTicket: (ticketId: string) => void
}

export function BoardColumn({
  status,
  label,
  accentClassName,
  tickets,
  onAddTicket,
  onSelectTicket,
}: BoardColumnProps) {
  const headingId = `column-${status.toLowerCase()}`
  const { isOver, setNodeRef } = useDroppable({
    id: status,
  })
  const ticketIds = tickets.map((ticket) => ticket.id)

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      data-over={isOver || undefined}
      className={cn(
        "flex min-h-80 flex-col rounded-xl border bg-muted/45 p-3.5 transition-colors",
        isOver && "border-primary/50 bg-accent/70 ring-2 ring-ring/30"
      )}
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
        <div className="flex items-center gap-1.5">
          <Badge variant="secondary" aria-label={`${tickets.length} tickets`}>
            {tickets.length}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Add ticket to ${label}`}
            onClick={() => onAddTicket(status)}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </div>

      <SortableContext items={ticketIds} strategy={verticalListSortingStrategy}>
        {tickets.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyDescription>No tickets in {label}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onAddTicket(status)}
              >
                <Plus data-icon="inline-start" aria-hidden="true" />
                Add ticket
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <DraggableTicketCard
                  ticket={ticket}
                  onSelectTicket={onSelectTicket}
                />
              </li>
            ))}
          </ul>
        )}
      </SortableContext>
    </section>
  )
}
