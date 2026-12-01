"use client"

import type { KeyboardEventHandler, PointerEventHandler } from "react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"

import type { Ticket } from "@/src/lib/api/generated/model"

import { TicketCard } from "./ticket-card"

export interface DraggableTicketCardProps {
  ticket: Ticket
  onSelectTicket: (ticketId: string) => void
}

export function DraggableTicketCard({
  ticket,
  onSelectTicket,
}: DraggableTicketCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: ticket.id,
    data: { ticket },
  })

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onPointerDown={
        listeners?.onPointerDown as
          PointerEventHandler<HTMLDivElement> | undefined
      }
      className="group touch-none rounded-xl"
    >
      <TicketCard
        ticket={ticket}
        isDragging={isDragging}
        onSelect={() => {
          if (!isDragging) {
            onSelectTicket(ticket.id)
          }
        }}
        dragHandle={
          <button
            type="button"
            aria-label={`Drag ${ticket.title}`}
            {...attributes}
            onKeyDown={
              listeners?.onKeyDown as
                KeyboardEventHandler<HTMLButtonElement> | undefined
            }
            className="mt-0.5 mr-1.5 flex size-6 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground opacity-40 transition-opacity outline-none group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          >
            <GripVertical aria-hidden="true" className="size-3.5" />
          </button>
        }
      />
    </div>
  )
}
