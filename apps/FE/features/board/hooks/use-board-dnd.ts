import { useMemo, useRef, useState } from "react"
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"

import { useGetTickets } from "@/src/lib/api/generated/client"
import { TicketStatus, type Ticket } from "@/src/lib/api/generated/model"

import {
  applyTicketMove,
  computePositionForIndex,
  getColumnTickets,
  sortTickets,
} from "../lib/ticket-order"
import { useMoveTicket } from "./use-move-ticket"

const VALID_STATUSES = new Set<string>(Object.values(TicketStatus))

function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === "string" && VALID_STATUSES.has(value)
}

function resolveTargetStatus(
  overId: string,
  tickets: readonly Ticket[]
): TicketStatus | null {
  if (isTicketStatus(overId)) {
    return overId
  }

  return tickets.find((ticket) => ticket.id === overId)?.status ?? null
}

export function useBoardDnd() {
  const { data } = useGetTickets()
  const { moveTicket } = useMoveTicket()
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null)
  const [draftTickets, setDraftTickets] = useState<Ticket[] | null>(null)
  const draftTicketsRef = useRef<Ticket[] | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const tickets = useMemo(() => sortTickets(data ?? []), [data])
  const displayTickets = draftTickets ?? tickets
  const activeTicket =
    activeTicketId !== null
      ? (displayTickets.find((ticket) => ticket.id === activeTicketId) ?? null)
      : null

  function clearDragState() {
    setActiveTicketId(null)
    draftTicketsRef.current = null
    setDraftTickets(null)
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveTicketId(String(event.active.id))
    draftTicketsRef.current = null
    setDraftTickets(null)
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event
    if (!over) {
      return
    }

    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) {
      return
    }

    const current = draftTicketsRef.current ?? tickets
    const activeItem = current.find((ticket) => ticket.id === activeId)
    if (!activeItem) {
      return
    }

    const targetStatus = resolveTargetStatus(overId, current)
    if (!targetStatus || activeItem.status === targetStatus) {
      return
    }

    const targetColumnTickets = getColumnTickets(current, targetStatus)
    let insertIndex = targetColumnTickets.length

    if (!isTicketStatus(overId)) {
      const overIndex = targetColumnTickets.findIndex(
        (ticket) => ticket.id === overId
      )
      const activeTop = active.rect.current.translated?.top
      const isBelowOverItem =
        activeTop !== undefined &&
        activeTop > over.rect.top + over.rect.height / 2
      insertIndex = overIndex + (isBelowOverItem ? 1 : 0)
    }

    const nextPosition = computePositionForIndex(
      targetColumnTickets,
      insertIndex
    )
    const nextDraft = applyTicketMove(
      current,
      activeId,
      targetStatus,
      nextPosition
    )

    draftTicketsRef.current = nextDraft
    setDraftTickets(nextDraft)
  }

  function handleDragCancel() {
    clearDragState()
  }

  function handleDragEnd(event: DragEndEvent) {
    const current = draftTicketsRef.current ?? tickets
    clearDragState()

    const { active, over } = event
    if (!over) {
      return
    }

    const activeId = String(active.id)
    const overId = String(over.id)
    const originalTicket = tickets.find((ticket) => ticket.id === activeId)
    if (!originalTicket) {
      return
    }

    const targetStatus = resolveTargetStatus(overId, current)
    if (!targetStatus) {
      return
    }

    const currentColumnTickets = getColumnTickets(current, targetStatus)
    const columnWithoutActive = currentColumnTickets.filter(
      (ticket) => ticket.id !== activeId
    )

    let targetIndex: number
    if (isTicketStatus(overId)) {
      targetIndex = columnWithoutActive.length
    } else if (overId === activeId) {
      targetIndex = currentColumnTickets.findIndex(
        (ticket) => ticket.id === activeId
      )
    } else {
      targetIndex = currentColumnTickets.findIndex(
        (ticket) => ticket.id === overId
      )
    }

    const originalIndex = getColumnTickets(
      tickets,
      originalTicket.status
    ).findIndex((ticket) => ticket.id === activeId)

    if (
      targetStatus === originalTicket.status &&
      targetIndex === originalIndex
    ) {
      return
    }

    const nextPosition = computePositionForIndex(
      columnWithoutActive,
      targetIndex
    )
    void moveTicket(activeId, targetStatus, nextPosition)
  }

  return {
    sensors,
    activeTicket,
    displayTickets,
    handleDragStart,
    handleDragOver,
    handleDragCancel,
    handleDragEnd,
  }
}
