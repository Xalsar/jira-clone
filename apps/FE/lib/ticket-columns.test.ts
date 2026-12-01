import { describe, expect, it } from "vitest"

import type { TicketStatus } from "@/src/lib/api/generated/model"

import { BOARD_COLUMNS, getColumnLabel } from "./ticket-columns"

describe("board-columns", () => {
  it("defines Todo, In progress, and Done columns in order", () => {
    expect(BOARD_COLUMNS.map((col) => col.status)).toEqual([
      "TODO",
      "IN_PROGRESS",
      "DONE",
    ])
  })

  it("resolves column labels and falls back to the raw status if unknown", () => {
    expect(getColumnLabel("TODO")).toBe("Todo")
    expect(getColumnLabel("IN_PROGRESS")).toBe("In progress")
    expect(getColumnLabel("DONE")).toBe("Done")
    expect(getColumnLabel("UNKNOWN" as TicketStatus)).toBe("UNKNOWN")
  })
})
