import { describe, expect, it } from "vitest"

import {
  CreateTicketSchema,
  ErrorResponseSchema,
  MoveTicketSchema,
  TicketIdParamsSchema,
  TicketPositionSchema,
  TicketSchema,
  TicketStatusSchema,
  UpdateTicketSchema,
} from "./ticket.js"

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

describe("TicketPositionSchema", () => {
  it("accepts base-36 fractional keys and rejects empty or uppercase keys", () => {
    expect(TicketPositionSchema.parse("i0")).toBe("i0")
    expect(TicketPositionSchema.parse("i0i")).toBe("i0i")
    expect(TicketPositionSchema.safeParse("").success).toBe(false)
    expect(TicketPositionSchema.safeParse("A0").success).toBe(false)
    expect(TicketPositionSchema.safeParse("i-0").success).toBe(false)
  })
})

describe("TicketIdParamsSchema", () => {
  it("accepts non-empty ids and rejects empty strings", () => {
    expect(TicketIdParamsSchema.parse({ id: "ticket-1" })).toEqual({
      id: "ticket-1",
    })
    expect(TicketIdParamsSchema.safeParse({ id: "" }).success).toBe(false)
  })
})

describe("CreateTicketSchema", () => {
  it("validates create payloads, trims strings, and defaults status to TODO", () => {
    expect(
      CreateTicketSchema.parse({
        title: "  Add search bar  ",
        description: "  Filter tickets by title  ",
      })
    ).toEqual({
      title: "Add search bar",
      description: "Filter tickets by title",
      status: "TODO",
    })

    expect(
      CreateTicketSchema.parse({
        title: "Ship release",
        description: "   ",
        status: "DONE",
      })
    ).toEqual({
      title: "Ship release",
      description: null,
      status: "DONE",
    })
  })

  it("rejects empty titles, overly long fields, and invalid statuses", () => {
    expect(CreateTicketSchema.safeParse({ title: "   " }).success).toBe(false)
    expect(
      CreateTicketSchema.safeParse({ title: "a".repeat(201) }).success
    ).toBe(false)
    expect(
      CreateTicketSchema.safeParse({
        title: "Valid",
        description: "a".repeat(5001),
      }).success
    ).toBe(false)
    expect(
      CreateTicketSchema.safeParse({ title: "Valid", status: "INVALID" })
        .success
    ).toBe(false)
  })
})

describe("MoveTicketSchema", () => {
  it("validates move payloads", () => {
    expect(MoveTicketSchema.parse({ status: "DONE", position: "i0i" })).toEqual(
      {
        status: "DONE",
        position: "i0i",
      }
    )
    expect(
      MoveTicketSchema.safeParse({ status: "INVALID", position: "i0" }).success
    ).toBe(false)
    expect(
      MoveTicketSchema.safeParse({ status: "DONE", position: "" }).success
    ).toBe(false)
  })
})

describe("UpdateTicketSchema", () => {
  it("accepts partial updates and trims title and description", () => {
    expect(UpdateTicketSchema.parse({ title: "  Renamed  " })).toEqual({
      title: "Renamed",
    })
    expect(
      UpdateTicketSchema.parse({ description: "  Updated notes  " })
    ).toEqual({
      description: "Updated notes",
    })
    expect(UpdateTicketSchema.parse({ description: null })).toEqual({
      description: null,
    })
    expect(UpdateTicketSchema.parse({ description: "   " })).toEqual({
      description: null,
    })
    expect(UpdateTicketSchema.parse({ status: "IN_PROGRESS" })).toEqual({
      status: "IN_PROGRESS",
    })
  })

  it("rejects empty payloads and invalid field values", () => {
    expect(UpdateTicketSchema.safeParse({}).success).toBe(false)
    expect(UpdateTicketSchema.safeParse({ title: "   " }).success).toBe(false)
    expect(
      UpdateTicketSchema.safeParse({ title: "a".repeat(201) }).success
    ).toBe(false)
    expect(
      UpdateTicketSchema.safeParse({ description: "a".repeat(5001) }).success
    ).toBe(false)
    expect(UpdateTicketSchema.safeParse({ status: "INVALID" }).success).toBe(
      false
    )
  })
})

describe("ErrorResponseSchema", () => {
  it("validates error payloads", () => {
    expect(ErrorResponseSchema.parse({ error: "Ticket not found" })).toEqual({
      error: "Ticket not found",
    })
  })
})

describe("TicketSchema", () => {
  it("validates a complete ticket payload", () => {
    const payload = {
      id: "ticket-1",
      title: "Fix login bug",
      description: "Handle expired sessions",
      status: "IN_PROGRESS",
      position: "i0",
      labels: [{ id: "label-1", name: "bug", color: "RED" }],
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
      position: "i1",
      labels: [],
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
      position: "i0",
      labels: [],
      createdAt: "not-a-date",
      updatedAt: "2026-11-29T12:00:00.000Z",
    })

    expect(result.success).toBe(false)
  })
})
