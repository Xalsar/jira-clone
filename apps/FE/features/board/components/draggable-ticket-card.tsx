"use client"

import { useDraggable } from "@dnd-kit/core"

import type { Ticket } from "@/src/lib/api/generated/model"

import { TicketCard } from "./ticket-card"

export interface DraggableTicketCardProps {
  ticket: Ticket
}

export function DraggableTicketCard({ ticket }: DraggableTicketCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className="cursor-grab touch-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
    >
      <TicketCard ticket={ticket} isDragging={isDragging} />
    </div>
  )
}
