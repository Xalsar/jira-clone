import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
      updateManyAndReturn: vi.fn(),
    },
  },
}))

import { app } from "../app.js"
import { prisma } from "../lib/prisma.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)
const updateManyAndReturnMock = vi.mocked(prisma.ticket.updateManyAndReturn)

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
        position: "i0",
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
        position: "i0",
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

describe("PATCH /tickets/:id/move", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns 200 with the moved ticket", async () => {
    const createdAt = new Date("2026-11-29T12:00:00.000Z")
    const updatedAt = new Date("2026-11-30T15:00:00.000Z")

    updateManyAndReturnMock.mockResolvedValue([
      {
        id: "seed-1",
        title: "Build board",
        description: "Three columns",
        status: "DONE",
        position: "i0i",
        createdAt,
        updatedAt,
      },
    ])

    const res = await app.request("/tickets/seed-1/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE", position: "i0i" }),
    })

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({
      id: "seed-1",
      title: "Build board",
      description: "Three columns",
      status: "DONE",
      position: "i0i",
      createdAt: "2026-11-29T12:00:00.000Z",
      updatedAt: "2026-11-30T15:00:00.000Z",
    })
  })

  it("automatically returns 400 when payload is invalid", async () => {
    const res = await app.request("/tickets/seed-1/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "NOT_A_STATUS", position: "i0" }),
    })

    expect(res.status).toBe(400)
    expect(updateManyAndReturnMock).not.toHaveBeenCalled()

    const badPosRes = await app.request("/tickets/seed-1/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE", position: "BAD!" }),
    })

    expect(badPosRes.status).toBe(400)
    expect(updateManyAndReturnMock).not.toHaveBeenCalled()
  })

  it("returns 404 when the ticket does not exist", async () => {
    updateManyAndReturnMock.mockResolvedValue([])

    const res = await app.request("/tickets/missing/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS", position: "i0" }),
    })

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Ticket not found" })
  })
})
