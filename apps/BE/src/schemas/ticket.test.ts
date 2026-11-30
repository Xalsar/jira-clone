import { describe, expect, it } from "vitest"

import { TicketSchema, TicketStatusSchema } from "./ticket.js"

describe("TicketStatusSchema", () => {
  it("accepts valid statuses", () => {
    expect(TicketStatusSchema.parse("TODO")).toBe("TODO")
    expect(TicketStatusSchema.parse("IN_PROGRESS")).toBe("IN_PROGRESS")
    expect(TicketStatusSchema.parse("DONE")).toBe("DONE")
  })

  it("rejects unknown statuses", () => {
    expect(TicketStatusSchema.safeParse("ARCHIVED").success).toBe(false)
  })
})

describe("TicketSchema", () => {
  it("validates a complete ticket payload", () => {
    const payload = {
      id: "ticket-1",
      title: "Fix login bug",
      description: "Handle expired sessions",
      status: "IN_PROGRESS",
      createdAt: "2026-11-29T12:00:00.000Z",
      updatedAt: "2026-11-29T12:00:00.000Z",
    }

    expect(TicketSchema.parse(payload)).toEqual(payload)
  })

  it("allows null descriptions", () => {
    const payload = {
      id: "ticket-2",
      title: "Ship v1",
      description: null,
      status: "TODO",
      createdAt: "2026-11-29T12:00:00.000Z",
      updatedAt: "2026-11-29T12:00:00.000Z",
    }

    expect(TicketSchema.parse(payload)).toEqual(payload)
  })

  it("rejects non-ISO timestamps", () => {
    const result = TicketSchema.safeParse({
      id: "ticket-3",
      title: "Bad date",
      description: null,
      status: "DONE",
      createdAt: "not-a-date",
      updatedAt: "2026-11-29T12:00:00.000Z",
    })

    expect(result.success).toBe(false)
  })
})
