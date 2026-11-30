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
import { listTickets, updateTicketStatus } from "./ticketService.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)
const updateManyAndReturnMock = vi.mocked(prisma.ticket.updateManyAndReturn)

describe("ticketService.listTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("queries tickets ordered by createdAt asc and serializes dates", async () => {
    const createdAt = new Date("2026-11-29T10:00:00.000Z")
    const updatedAt = new Date("2026-11-29T11:30:00.000Z")

    findManyMock.mockResolvedValue([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "TODO",
        createdAt,
        updatedAt,
      },
      {
        id: "t-2",
        title: "Second ticket",
        description: null,
        status: "DONE",
        createdAt,
        updatedAt,
      },
    ])

    const result = await listTickets()

    expect(findManyMock).toHaveBeenCalledWith({
      orderBy: { createdAt: "asc" },
    })
    expect(result).toEqual([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "TODO",
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: "2026-11-29T11:30:00.000Z",
      },
      {
        id: "t-2",
        title: "Second ticket",
        description: null,
        status: "DONE",
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: "2026-11-29T11:30:00.000Z",
      },
    ])
  })
})

describe("ticketService.updateTicketStatus", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates ticket status and returns the serialized ticket", async () => {
    const createdAt = new Date("2026-11-29T10:00:00.000Z")
    const updatedAt = new Date("2026-11-30T12:00:00.000Z")

    updateManyAndReturnMock.mockResolvedValue([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "IN_PROGRESS",
        createdAt,
        updatedAt,
      },
    ])

    const result = await updateTicketStatus("t-1", "IN_PROGRESS")

    expect(updateManyAndReturnMock).toHaveBeenCalledWith({
      where: { id: "t-1" },
      data: { status: "IN_PROGRESS" },
    })
    expect(result).toEqual({
      id: "t-1",
      title: "First ticket",
      description: "Details",
      status: "IN_PROGRESS",
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-11-30T12:00:00.000Z",
    })
  })

  it("returns null when no matching ticket exists", async () => {
    updateManyAndReturnMock.mockResolvedValue([])

    const result = await updateTicketStatus("missing-id", "DONE")

    expect(result).toBeNull()
  })
})
