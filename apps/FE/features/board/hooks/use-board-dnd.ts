import { useState } from "react"
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"

import { useGetTickets } from "@/src/lib/api/generated/client"
import { TicketStatus } from "@/src/lib/api/generated/model"

import { useMoveTicket } from "./use-move-ticket"

const VALID_STATUSES = new Set<string>(Object.values(TicketStatus))

function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === "string" && VALID_STATUSES.has(value)
}

export function useBoardDnd() {
  const { data } = useGetTickets()
  const { moveTicket } = useMoveTicket()
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor)
  )

  const tickets = data ?? []
  const activeTicket =
    activeTicketId !== null
      ? (tickets.find((ticket) => ticket.id === activeTicketId) ?? null)
      : null

  function handleDragStart(event: DragStartEvent) {
    setActiveTicketId(String(event.active.id))
  }

  function handleDragCancel() {
    setActiveTicketId(null)
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTicketId(null)

    const targetColumn = event.over?.id
    if (!isTicketStatus(targetColumn)) {
      return
    }

    void moveTicket(String(event.active.id), targetColumn)
  }

  return {
    sensors,
    activeTicket,
    handleDragStart,
    handleDragCancel,
    handleDragEnd,
  }
}
