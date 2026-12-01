import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
      updateManyAndReturn: vi.fn(),
    },
  },
}))

import { prisma } from "../lib/prisma.js"
import { listTickets, moveTicket } from "./ticketService.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)
const updateManyAndReturnMock = vi.mocked(prisma.ticket.updateManyAndReturn)

describe("ticketService.listTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("queries tickets ordered by position, createdAt, and id and serializes dates", async () => {
    const createdAt = new Date("2026-11-29T10:00:00.000Z")
    const updatedAt = new Date("2026-11-29T11:30:00.000Z")

    findManyMock.mockResolvedValue([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "TODO",
        position: "i0",
        createdAt,
        updatedAt,
      },
      {
        id: "t-2",
        title: "Second ticket",
        description: null,
        status: "DONE",
        position: "i0",
        createdAt,
        updatedAt,
      },
    ])

    const result = await listTickets()

    expect(findManyMock).toHaveBeenCalledWith({
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    })
    expect(result).toEqual([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "TODO",
        position: "i0",
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: "2026-11-29T11:30:00.000Z",
      },
      {
        id: "t-2",
        title: "Second ticket",
        description: null,
        status: "DONE",
        position: "i0",
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: "2026-11-29T11:30:00.000Z",
      },
    ])
  })
})

describe("ticketService.moveTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates ticket status and position and returns the serialized ticket", async () => {
    const createdAt = new Date("2026-11-29T10:00:00.000Z")
    const updatedAt = new Date("2026-11-30T12:00:00.000Z")

    updateManyAndReturnMock.mockResolvedValue([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "IN_PROGRESS",
        position: "i0i",
        createdAt,
        updatedAt,
      },
    ])

    const result = await moveTicket("t-1", {
      status: "IN_PROGRESS",
      position: "i0i",
    })

    expect(updateManyAndReturnMock).toHaveBeenCalledWith({
      where: { id: "t-1" },
      data: { status: "IN_PROGRESS", position: "i0i" },
    })
    expect(result).toEqual({
      id: "t-1",
      title: "First ticket",
      description: "Details",
      status: "IN_PROGRESS",
      position: "i0i",
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-11-30T12:00:00.000Z",
    })
  })

  it("returns null when no matching ticket exists", async () => {
    updateManyAndReturnMock.mockResolvedValue([])

    const result = await moveTicket("missing-id", {
      status: "DONE",
      position: "i0",
    })

    expect(result).toBeNull()
  })
})
