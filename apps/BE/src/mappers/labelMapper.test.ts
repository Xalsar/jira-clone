import { describe, expect, it } from "vitest"

import { toLabelDto, toLabelWithUsageDto } from "./labelMapper.js"

const row = {
  id: "l-1",
  name: "bug",
  color: "RED" as const,
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  updatedAt: new Date("2026-12-01T10:00:00.000Z"),
  ownerId: "user-1",
}

describe("toLabelDto", () => {
  it("exposes only id, name, and color", () => {
    expect(toLabelDto(row)).toEqual({ id: "l-1", name: "bug", color: "RED" })
  })
})

describe("toLabelWithUsageDto", () => {
  it("adds the ticket count", () => {
    expect(toLabelWithUsageDto({ ...row, _count: { tickets: 4 } })).toEqual({
      id: "l-1",
      name: "bug",
      color: "RED",
      ticketCount: 4,
    })
  })
})
