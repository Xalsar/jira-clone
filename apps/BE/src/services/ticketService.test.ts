import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      updateManyAndReturn: vi.fn(),
    },
  },
}))

import { prisma } from "../lib/prisma.js"
import { createTicket, listTickets, moveTicket } from "./ticketService.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)
const findFirstMock = vi.mocked(prisma.ticket.findFirst)
const createMock = vi.mocked(prisma.ticket.create)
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

describe("ticketService.createTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("places a new ticket at the top of a populated column and trims fields", async () => {
    const createdAt = new Date("2026-12-01T10:00:00.000Z")
    const updatedAt = new Date("2026-12-01T10:00:00.000Z")

    findFirstMock.mockResolvedValue({ position: "i0" } as never)
    createMock.mockResolvedValue({
      id: "t-new",
      title: "New ticket",
      description: "Details",
      status: "IN_PROGRESS",
      position: "hz",
      createdAt,
      updatedAt,
    })

    const result = await createTicket({
      title: "  New ticket  ",
      description: "  Details  ",
      status: "IN_PROGRESS",
    })

    expect(findFirstMock).toHaveBeenCalledWith({
      where: { status: "IN_PROGRESS" },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { position: true },
    })
    expect(createMock).toHaveBeenCalledWith({
      data: {
        title: "New ticket",
        description: "Details",
        status: "IN_PROGRESS",
        position: "hz",
      },
    })
    expect(result).toEqual({
      id: "t-new",
      title: "New ticket",
      description: "Details",
      status: "IN_PROGRESS",
      position: "hz",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    })
  })

  it("generates an initial position in an empty column and normalizes blank description to null", async () => {
    const timestamp = new Date("2026-12-01T10:00:00.000Z")

    findFirstMock.mockResolvedValue(null)
    createMock.mockResolvedValue({
      id: "t-first",
      title: "First in column",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: timestamp,
      updatedAt: timestamp,
    })

    const result = await createTicket({
      title: "First in column",
      description: "   ",
      status: "TODO",
    })

    expect(createMock).toHaveBeenCalledWith({
      data: {
        title: "First in column",
        description: null,
        status: "TODO",
        position: "i0",
      },
    })
    expect(result.description).toBeNull()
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
