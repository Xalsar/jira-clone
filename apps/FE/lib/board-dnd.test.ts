import { describe, expect, it } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import {
  isBelowMidpoint,
  isTicketStatus,
  previewColumnChange,
  resolveDrop,
  resolveTargetStatus,
} from "./board-dnd"

function makeTicket(
  id: string,
  status: Ticket["status"],
  position: string
): Ticket {
  return {
    id,
    title: id,
    description: null,
    status,
    position,
    labels: [],
    createdAt: "2026-11-29T10:00:00.000Z",
    updatedAt: "2026-11-29T10:00:00.000Z",
  }
}

const tickets: Ticket[] = [
  makeTicket("todo-1", "TODO", "i0"),
  makeTicket("todo-2", "TODO", "i1"),
  makeTicket("todo-3", "TODO", "i2"),
  makeTicket("prog-1", "IN_PROGRESS", "i0"),
  makeTicket("prog-2", "IN_PROGRESS", "i1"),
]

function columnIds(list: readonly Ticket[] | null, status: Ticket["status"]) {
  return (list ?? []).filter((t) => t.status === status).map((t) => t.id)
}

describe("board-dnd", () => {
  it("recognises ticket statuses", () => {
    expect(isTicketStatus("TODO")).toBe(true)
    expect(isTicketStatus("todo-1")).toBe(false)
    expect(isTicketStatus(42)).toBe(false)
  })

  it("resolves the target column from a column id or a ticket id", () => {
    expect(resolveTargetStatus("DONE", tickets)).toBe("DONE")
    expect(resolveTargetStatus("prog-2", tickets)).toBe("IN_PROGRESS")
    expect(resolveTargetStatus("unknown", tickets)).toBeNull()
  })

  it("checks whether the dragged card is below the hovered card's midpoint", () => {
    const rect = { top: 100, height: 100 }
    expect(isBelowMidpoint(151, rect)).toBe(true)
    expect(isBelowMidpoint(150, rect)).toBe(false)
    expect(isBelowMidpoint(undefined, rect)).toBe(false)
  })

  describe("previewColumnChange", () => {
    it.each([
      { isBelowOver: false, expected: ["prog-1", "todo-1", "prog-2"] },
      { isBelowOver: true, expected: ["prog-1", "prog-2", "todo-1"] },
    ])(
      "inserts relative to the hovered card (below: $isBelowOver)",
      ({ isBelowOver, expected }) => {
        const draft = previewColumnChange(tickets, {
          activeId: "todo-1",
          overId: "prog-2",
          isBelowOver,
        })
        expect(columnIds(draft, "IN_PROGRESS")).toEqual(expected)
        expect(columnIds(draft, "TODO")).toEqual(["todo-2", "todo-3"])
      }
    )

    it("appends to the end when hovering a column", () => {
      const draft = previewColumnChange(tickets, {
        activeId: "todo-1",
        overId: "IN_PROGRESS",
        isBelowOver: false,
      })
      expect(columnIds(draft, "IN_PROGRESS")).toEqual([
        "prog-1",
        "prog-2",
        "todo-1",
      ])
    })

    it.each([
      { activeId: "todo-1", overId: "todo-1" },
      { activeId: "todo-1", overId: "todo-2" },
      { activeId: "unknown", overId: "DONE" },
      { activeId: "todo-1", overId: "unknown" },
    ])("returns null for no-op hover $activeId -> $overId", (target) => {
      expect(
        previewColumnChange(tickets, { ...target, isBelowOver: false })
      ).toBeNull()
    })
  })

  describe("resolveDrop", () => {
    it.each([
      { activeId: "todo-1", overId: "todo-2", position: "i1i" },
      { activeId: "todo-3", overId: "todo-1", position: "hz" },
      { activeId: "todo-1", overId: "TODO", position: "i3" },
      { activeId: "todo-1", overId: "DONE", status: "DONE", position: "i0" },
    ])(
      "moves $activeId onto $overId",
      ({ activeId, overId, status = "TODO", position }) => {
        expect(resolveDrop(tickets, tickets, { activeId, overId })).toEqual({
          status,
          position,
        })
      }
    )

    it("keeps the previewed slot when dropped on itself after a column change", () => {
      const draft = previewColumnChange(tickets, {
        activeId: "todo-1",
        overId: "prog-2",
        isBelowOver: false,
      })
      expect(draft).not.toBeNull()
      expect(
        resolveDrop(tickets, draft ?? [], {
          activeId: "todo-1",
          overId: "todo-1",
        })
      ).toEqual({ status: "IN_PROGRESS", position: "i0i" })
    })

    it.each([
      { activeId: "todo-1", overId: "todo-1" },
      { activeId: "todo-3", overId: "TODO" },
      { activeId: "unknown", overId: "DONE" },
      { activeId: "todo-1", overId: "INVALID" },
    ])("returns null for no-op drop $activeId -> $overId", (target) => {
      expect(resolveDrop(tickets, tickets, target)).toBeNull()
    })
  })
})
