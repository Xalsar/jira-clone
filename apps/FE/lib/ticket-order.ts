import { generateKeyBetween } from "fractional-indexing"

import type { Ticket, TicketStatus } from "@/src/lib/api/generated/model"

export const POSITION_DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

function compareStrings(a: string, b: string): number {
  if (a < b) {
    return -1
  }
  if (a > b) {
    return 1
  }
  return 0
}

export function compareTicketsByPosition(a: Ticket, b: Ticket): number {
  return (
    compareStrings(a.position, b.position) ||
    compareStrings(a.createdAt, b.createdAt) ||
    compareStrings(a.id, b.id)
  )
}

export function sortTickets(tickets: readonly Ticket[]): Ticket[] {
  return [...tickets].sort(compareTicketsByPosition)
}

export function getColumnTickets(
  tickets: readonly Ticket[],
  status: TicketStatus
): Ticket[] {
  return tickets
    .filter((ticket) => ticket.status === status)
    .sort(compareTicketsByPosition)
}

export function generatePositionBetween(
  before: string | null,
  after: string | null
): string {
  return generateKeyBetween(before, after, POSITION_DIGITS)
}

export function computePositionForIndex(
  columnTicketsWithoutMoved: readonly Ticket[],
  targetIndex: number
): string {
  const clampedIndex = Math.max(
    0,
    Math.min(targetIndex, columnTicketsWithoutMoved.length)
  )
  const before = columnTicketsWithoutMoved[clampedIndex - 1]?.position ?? null
  const after = columnTicketsWithoutMoved[clampedIndex]?.position ?? null

  return generatePositionBetween(before, after)
}

export function applyTicketMove(
  tickets: readonly Ticket[],
  ticketId: string,
  nextStatus: TicketStatus,
  nextPosition: string
): Ticket[] {
  return sortTickets(
    tickets.map((ticket) =>
      ticket.id === ticketId
        ? { ...ticket, status: nextStatus, position: nextPosition }
        : ticket
    )
  )
}
