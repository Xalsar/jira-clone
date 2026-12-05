import { describe, expect, it } from "vitest"

import {
  CreateLabelSchema,
  LabelColorSchema,
  LabelWithUsageSchema,
  SetTicketLabelsSchema,
  UpdateLabelSchema,
} from "./label.js"

describe("LabelColorSchema", () => {
  it("accepts the palette colors and rejects anything else", () => {
    expect(LabelColorSchema.parse("TEAL")).toBe("TEAL")
    expect(LabelColorSchema.safeParse("#ff0000").success).toBe(false)
    expect(LabelColorSchema.safeParse("teal").success).toBe(false)
  })
})

describe("CreateLabelSchema", () => {
  it("trims the name and defaults the color to GRAY", () => {
    expect(CreateLabelSchema.parse({ name: "  bug  " })).toEqual({
      name: "bug",
      color: "GRAY",
    })
  })

  it("rejects blank and overly long names", () => {
    expect(CreateLabelSchema.safeParse({ name: "   " }).success).toBe(false)
    expect(CreateLabelSchema.safeParse({ name: "a".repeat(33) }).success).toBe(
      false
    )
    expect(CreateLabelSchema.safeParse({ name: "a".repeat(32) }).success).toBe(
      true
    )
  })
})

describe("UpdateLabelSchema", () => {
  it("accepts a name, a color, or both", () => {
    expect(UpdateLabelSchema.parse({ name: " docs " })).toEqual({
      name: "docs",
    })
    expect(UpdateLabelSchema.parse({ color: "BLUE" })).toEqual({
      color: "BLUE",
    })
  })

  it("rejects empty payloads and blank names", () => {
    expect(UpdateLabelSchema.safeParse({}).success).toBe(false)
    expect(UpdateLabelSchema.safeParse({ name: "  " }).success).toBe(false)
  })
})

describe("SetTicketLabelsSchema", () => {
  it("accepts an empty list and unique ids", () => {
    expect(SetTicketLabelsSchema.parse({ labelIds: [] })).toEqual({
      labelIds: [],
    })
    expect(SetTicketLabelsSchema.parse({ labelIds: ["a", "b"] })).toEqual({
      labelIds: ["a", "b"],
    })
  })

  it("rejects duplicates, empty ids, and more than 20 labels", () => {
    expect(
      SetTicketLabelsSchema.safeParse({ labelIds: ["a", "a"] }).success
    ).toBe(false)
    expect(SetTicketLabelsSchema.safeParse({ labelIds: [""] }).success).toBe(
      false
    )
    const tooMany = Array.from({ length: 21 }, (_, index) => `label-${index}`)
    expect(SetTicketLabelsSchema.safeParse({ labelIds: tooMany }).success).toBe(
      false
    )
  })
})

describe("LabelWithUsageSchema", () => {
  it("requires a non-negative integer ticket count", () => {
    const label = { id: "l-1", name: "bug", color: "RED" }
    expect(LabelWithUsageSchema.parse({ ...label, ticketCount: 2 })).toEqual({
      ...label,
      ticketCount: 2,
    })
    expect(
      LabelWithUsageSchema.safeParse({ ...label, ticketCount: -1 }).success
    ).toBe(false)
  })
})
