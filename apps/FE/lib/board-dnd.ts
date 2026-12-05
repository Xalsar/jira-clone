import { TicketStatus, type Ticket } from "@/src/lib/api/generated/model"

import {
  applyTicketMove,
  computePositionForIndex,
  getColumnTickets,
} from "./ticket-order"

// Droppable ids on the board are either a column (its status) or a ticket (its id).
export interface DragTarget {
  activeId: string
  overId: string
}

export interface TicketMove {
  status: TicketStatus
  position: string
}

const VALID_STATUSES = new Set<string>(Object.values(TicketStatus))

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === "string" && VALID_STATUSES.has(value)
}

export function resolveTargetStatus(
  overId: string,
  tickets: readonly Ticket[]
): TicketStatus | null {
  if (isTicketStatus(overId)) {
    return overId
  }

  return tickets.find((ticket) => ticket.id === overId)?.status ?? null
}

export function isBelowMidpoint(
  activeTop: number | undefined,
  overRect: { top: number; height: number }
): boolean {
  return (
    activeTop !== undefined && activeTop > overRect.top + overRect.height / 2
  )
}

/**
 * Live preview while dragging: moves the active ticket into the column it is
 * hovering. Returns `null` when nothing changes (same column, unknown ids).
 * Reordering inside a column is left to dnd-kit's sortable animation.
 */
export function previewColumnChange(
  tickets: readonly Ticket[],
  { activeId, overId, isBelowOver }: DragTarget & { isBelowOver: boolean }
): Ticket[] | null {
  if (activeId === overId) {
    return null
  }

  const activeTicket = tickets.find((ticket) => ticket.id === activeId)
  const targetStatus = resolveTargetStatus(overId, tickets)
  if (!activeTicket || !targetStatus || activeTicket.status === targetStatus) {
    return null
  }

  const column = getColumnTickets(tickets, targetStatus)
  const insertIndex = isTicketStatus(overId)
    ? column.length
    : column.findIndex((ticket) => ticket.id === overId) + (isBelowOver ? 1 : 0)

  return applyTicketMove(
    tickets,
    activeId,
    targetStatus,
    computePositionForIndex(column, insertIndex)
  )
}

/**
 * Works out where a dropped ticket should be saved. `tickets` is the server
 * state; `draft` is what the board showed at drop time (it may already contain
 * a cross-column preview). Returns `null` when the ticket did not move.
 */
export function resolveDrop(
  tickets: readonly Ticket[],
  draft: readonly Ticket[],
  { activeId, overId }: DragTarget
): TicketMove | null {
  const originalTicket = tickets.find((ticket) => ticket.id === activeId)
  const status = resolveTargetStatus(overId, draft)
  if (!originalTicket || !status) {
    return null
  }

  const column = getColumnTickets(draft, status)
  const columnWithoutActive = column.filter((ticket) => ticket.id !== activeId)

  // Dropped on a column: go to the end. Dropped on a card: take that card's
  // slot. Using its index in the full column, then inserting into the column
  // without the dragged card, lands after it when moving down and before it
  // when moving up (same semantics as dnd-kit's `arrayMove`).
  const targetIndex = isTicketStatus(overId)
    ? columnWithoutActive.length
    : column.findIndex((ticket) => ticket.id === overId)

  const originalIndex = getColumnTickets(
    tickets,
    originalTicket.status
  ).findIndex((ticket) => ticket.id === activeId)

  if (status === originalTicket.status && targetIndex === originalIndex) {
    return null
  }

  return {
    status,
    position: computePositionForIndex(columnWithoutActive, targetIndex),
  }
}
