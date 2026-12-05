import { useMemo, useState } from "react"
import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core"

import { useGetTickets } from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import {
  isBelowMidpoint,
  previewColumnChange,
  resolveDrop,
} from "@/lib/board-dnd"
import { sortTickets } from "@/lib/ticket-order"
import { useBoardSensors } from "./use-board-sensors"
import { useMoveTicket } from "./use-move-ticket"

export function useBoardDnd() {
  const { data } = useGetTickets()
  const { moveTicket } = useMoveTicket()
  const sensors = useBoardSensors()
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null)
  // Preview of the board while a drag is in progress; null when idle.
  const [draftTickets, setDraftTickets] = useState<Ticket[] | null>(null)

  const tickets = useMemo(() => sortTickets(data ?? []), [data])
  const displayTickets = draftTickets ?? tickets
  const activeTicket =
    displayTickets.find((ticket) => ticket.id === activeTicketId) ?? null

  function reset() {
    setActiveTicketId(null)
    setDraftTickets(null)
  }

  function handleDragStart({ active }: DragStartEvent) {
    setActiveTicketId(String(active.id))
    setDraftTickets(null)
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) {
      return
    }

    // Functional update so rapid dragOver events build on the latest draft.
    setDraftTickets(
      (prev) =>
        previewColumnChange(prev ?? tickets, {
          activeId: String(active.id),
          overId: String(over.id),
          isBelowOver: isBelowMidpoint(
            active.rect.current.translated?.top,
            over.rect
          ),
        }) ?? prev
    )
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const draft = draftTickets ?? tickets
    reset()
    if (!over) {
      return
    }

    const activeId = String(active.id)
    const move = resolveDrop(tickets, draft, {
      activeId,
      overId: String(over.id),
    })
    if (move) {
      void moveTicket(activeId, move.status, move.position)
    }
  }

  return {
    sensors,
    activeTicket,
    displayTickets,
    handleDragStart,
    handleDragOver,
    handleDragCancel: reset,
    handleDragEnd,
  }
}
