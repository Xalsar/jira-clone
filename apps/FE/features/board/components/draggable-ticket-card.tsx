"use client"

import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import type { Ticket } from "@/src/lib/api/generated/model"

import { TicketCard } from "./ticket-card"

export interface DraggableTicketCardProps {
  ticket: Ticket
}

export function DraggableTicketCard({ ticket }: DraggableTicketCardProps) {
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
      {...listeners}
      {...attributes}
      className="cursor-grab touch-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
    >
      <TicketCard ticket={ticket} isDragging={isDragging} />
    </div>
  )
}
