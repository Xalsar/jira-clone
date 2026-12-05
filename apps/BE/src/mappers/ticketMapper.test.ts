import { describe, expect, it } from "vitest"

import { toTicketDto } from "./ticketMapper.js"

describe("toTicketDto", () => {
  it("maps a Prisma ticket record to an API Ticket DTO with ISO dates", () => {
    const dto = toTicketDto({
      id: "t-1",
      title: "Drag ticket",
      description: "Move between columns",
      status: "IN_PROGRESS",
      position: "i0",
      createdAt: new Date("2026-11-29T10:00:00.000Z"),
      updatedAt: new Date("2026-11-30T15:30:00.000Z"),
      ownerId: "user-1",
      labels: [
        {
          id: "label-1",
          name: "bug",
          color: "RED",
          createdAt: new Date("2026-11-29T10:00:00.000Z"),
          updatedAt: new Date("2026-11-29T10:00:00.000Z"),
          ownerId: "user-1",
        },
      ],
    })

    expect(dto).toEqual({
      id: "t-1",
      title: "Drag ticket",
      description: "Move between columns",
      status: "IN_PROGRESS",
      position: "i0",
      labels: [{ id: "label-1", name: "bug", color: "RED" }],
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-11-30T15:30:00.000Z",
    })
  })

  it("preserves null descriptions", () => {
    const dto = toTicketDto({
      id: "t-2",
      title: "No description",
      description: null,
      status: "TODO",
      position: "i1",
      createdAt: new Date("2026-11-29T10:00:00.000Z"),
      updatedAt: new Date("2026-11-29T10:00:00.000Z"),
      ownerId: "user-1",
      labels: [],
    })

    expect(dto.description).toBeNull()
  })
})
