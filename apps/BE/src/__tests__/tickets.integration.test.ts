import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
    },
  },
}))

import { app } from "../app.js"
import { prisma } from "../lib/prisma.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)

describe("GET /tickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns 200 with the serialized tickets array", async () => {
    const timestamp = new Date("2026-11-29T12:00:00.000Z")

    findManyMock.mockResolvedValue([
      {
        id: "seed-1",
        title: "Build board",
        description: "Three columns",
        status: "IN_PROGRESS",
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ])

    const res = await app.request("/tickets")

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual([
      {
        id: "seed-1",
        title: "Build board",
        description: "Three columns",
        status: "IN_PROGRESS",
        createdAt: "2026-11-29T12:00:00.000Z",
        updatedAt: "2026-11-29T12:00:00.000Z",
      },
    ])
  })

  it("returns an empty array when there are no tickets", async () => {
    findManyMock.mockResolvedValue([])

    const res = await app.request("/tickets")

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual([])
  })
})
