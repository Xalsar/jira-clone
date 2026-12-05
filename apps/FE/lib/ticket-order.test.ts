import { describe, expect, it } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import {
  applyTicketMove,
  compareTicketsByPosition,
  computePositionForIndex,
  generatePositionBetween,
  getColumnTickets,
  sortTickets,
} from "./ticket-order"

function makeTicket(overrides: Partial<Ticket> & { id: string }): Ticket {
  return {
    title: overrides.id,
    description: null,
    status: "TODO",
    position: "i0",
    labels: [],
    createdAt: "2026-11-29T10:00:00.000Z",
    updatedAt: "2026-11-29T10:00:00.000Z",
    ...overrides,
  }
}

describe("ticket-order", () => {
  it("compares tickets by position, then createdAt, then id", () => {
    const a = makeTicket({ id: "a", position: "i0" })
    const b = makeTicket({ id: "b", position: "i1" })
    expect(compareTicketsByPosition(a, b)).toBe(-1)
    expect(compareTicketsByPosition(b, a)).toBe(1)

    const earlier = makeTicket({
      id: "b",
      position: "i0",
      labels: [],
      createdAt: "2026-11-29T09:00:00.000Z",
    })
    const later = makeTicket({
      id: "a",
      position: "i0",
      labels: [],
      createdAt: "2026-11-29T11:00:00.000Z",
    })
    expect(compareTicketsByPosition(earlier, later)).toBe(-1)
    expect(compareTicketsByPosition(later, earlier)).toBe(1)

    const idA = makeTicket({ id: "a", position: "i0" })
    const idB = makeTicket({ id: "b", position: "i0" })
    expect(compareTicketsByPosition(idA, idB)).toBe(-1)
    expect(compareTicketsByPosition(idA, idA)).toBe(0)
  })

  it("sorts tickets without mutating the input array and filters per column", () => {
    const tickets = [
      makeTicket({ id: "t-2", status: "TODO", position: "i1" }),
      makeTicket({ id: "t-3", status: "DONE", position: "i0" }),
      makeTicket({ id: "t-1", status: "TODO", position: "i0" }),
    ]

    const sorted = sortTickets(tickets)
    expect(sorted.map((t) => t.id)).toEqual(["t-1", "t-3", "t-2"])
    expect(tickets.map((t) => t.id)).toEqual(["t-2", "t-3", "t-1"])

    expect(getColumnTickets(tickets, "TODO").map((t) => t.id)).toEqual([
      "t-1",
      "t-2",
    ])
  })

  it("generates base-36 fractional keys for start, middle, end, and empty lists", () => {
    const emptyPos = computePositionForIndex([], 0)
    expect(emptyPos).toBe("i0")

    const column = [
      makeTicket({ id: "t-1", position: "i0" }),
      makeTicket({ id: "t-2", position: "i1" }),
    ]

    const startPos = computePositionForIndex(column, 0)
    const midPos = computePositionForIndex(column, 1)
    const endPos = computePositionForIndex(column, 2)
    const clampedPos = computePositionForIndex(column, 99)

    expect(startPos < "i0").toBe(true)
    expect("i0" < midPos && midPos < "i1").toBe(true)
    expect("i1" < endPos).toBe(true)
    expect(clampedPos).toBe(endPos)
    expect(generatePositionBetween("i0", "i1")).toBe(midPos)
  })

  it("applies a ticket move and keeps the list sorted", () => {
    const tickets = [
      makeTicket({ id: "t-1", status: "TODO", position: "i0" }),
      makeTicket({ id: "t-2", status: "TODO", position: "i1" }),
    ]

    const moved = applyTicketMove(tickets, "t-2", "TODO", "hz")
    expect(moved.map((t) => t.id)).toEqual(["t-2", "t-1"])
    expect(moved[0]).toMatchObject({
      id: "t-2",
      status: "TODO",
      position: "hz",
    })
  })
})
