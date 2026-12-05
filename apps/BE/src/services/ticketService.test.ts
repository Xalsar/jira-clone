import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      updateManyAndReturn: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}))

import { prisma } from "../lib/prisma.js"
import {
  createTicket,
  deleteTicket,
  listTickets,
  moveTicket,
  updateTicket,
} from "./ticketService.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)
const findFirstMock = vi.mocked(prisma.ticket.findFirst)
const findUniqueMock = vi.mocked(prisma.ticket.findUnique)
const createMock = vi.mocked(prisma.ticket.create)
const updateManyAndReturnMock = vi.mocked(prisma.ticket.updateManyAndReturn)
const deleteManyMock = vi.mocked(prisma.ticket.deleteMany)

describe("ticketService.listTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("queries the owner's tickets ordered by position, createdAt, and id and serializes dates", async () => {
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
        ownerId: "user-1",
      },
      {
        id: "t-2",
        title: "Second ticket",
        description: null,
        status: "DONE",
        position: "i0",
        createdAt,
        updatedAt,
        ownerId: "user-1",
      },
    ])

    const result = await listTickets("user-1")

    expect(findManyMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1" },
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

  it("places a new ticket at the top of a populated column", async () => {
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
      ownerId: "user-1",
    })

    const result = await createTicket("user-1", {
      title: "New ticket",
      description: "Details",
      status: "IN_PROGRESS",
    })

    expect(findFirstMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1", status: "IN_PROGRESS" },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { position: true },
    })
    expect(createMock).toHaveBeenCalledWith({
      data: {
        title: "New ticket",
        description: "Details",
        status: "IN_PROGRESS",
        position: "hz",
        ownerId: "user-1",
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

  it("generates an initial position in an empty column and defaults omitted description to null", async () => {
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
      ownerId: "user-1",
    })

    const result = await createTicket("user-1", {
      title: "First in column",
      status: "TODO",
    })

    expect(createMock).toHaveBeenCalledWith({
      data: {
        title: "First in column",
        description: null,
        status: "TODO",
        position: "i0",
        ownerId: "user-1",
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
        ownerId: "user-1",
      },
    ])

    const result = await moveTicket("user-1", "t-1", {
      status: "IN_PROGRESS",
      position: "i0i",
    })

    expect(updateManyAndReturnMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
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

    const result = await moveTicket("user-1", "missing-id", {
      status: "DONE",
      position: "i0",
    })

    expect(result).toBeNull()
  })
})

describe("ticketService.updateTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates title and nullable description directly", async () => {
    const createdAt = new Date("2026-11-29T10:00:00.000Z")
    const updatedAt = new Date("2026-12-01T12:00:00.000Z")

    findUniqueMock.mockResolvedValue({
      id: "t-1",
      title: "Old title",
      description: "Old details",
      status: "TODO",
      position: "i0",
      createdAt,
      updatedAt: createdAt,
      ownerId: "user-1",
    })
    updateManyAndReturnMock.mockResolvedValue([
      {
        id: "t-1",
        title: "New title",
        description: null,
        status: "TODO",
        position: "i0",
        createdAt,
        updatedAt,
        ownerId: "user-1",
      },
    ])

    const result = await updateTicket("user-1", "t-1", {
      title: "New title",
      description: null,
    })

    expect(updateManyAndReturnMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: {
        title: "New title",
        description: null,
      },
    })
    expect(result).toEqual({
      id: "t-1",
      title: "New title",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-12-01T12:00:00.000Z",
    })
  })

  it("updates description and moves ticket to top of target column when status changes", async () => {
    const createdAt = new Date("2026-11-29T10:00:00.000Z")
    const updatedAt = new Date("2026-12-01T13:00:00.000Z")

    findUniqueMock.mockResolvedValue({
      id: "t-1",
      title: "Existing",
      description: null,
      status: "TODO",
      position: "i1",
      createdAt,
      updatedAt: createdAt,
      ownerId: "user-1",
    })
    findFirstMock.mockResolvedValue({ position: "i0" } as never)
    updateManyAndReturnMock.mockResolvedValue([
      {
        id: "t-1",
        title: "Existing",
        description: "Added notes",
        status: "IN_PROGRESS",
        position: "hz",
        createdAt,
        updatedAt,
        ownerId: "user-1",
      },
    ])

    const result = await updateTicket("user-1", "t-1", {
      description: "Added notes",
      status: "IN_PROGRESS",
    })

    expect(findFirstMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1", status: "IN_PROGRESS" },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { position: true },
    })
    expect(updateManyAndReturnMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: {
        description: "Added notes",
        status: "IN_PROGRESS",
        position: "hz",
      },
    })
    expect(result?.status).toBe("IN_PROGRESS")
    expect(result?.position).toBe("hz")
  })

  it("returns the existing ticket without writing when status is unchanged and no other field is set", async () => {
    const timestamp = new Date("2026-11-29T10:00:00.000Z")

    findUniqueMock.mockResolvedValue({
      id: "t-1",
      title: "Same status",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: timestamp,
      updatedAt: timestamp,
      ownerId: "user-1",
    })

    const result = await updateTicket("user-1", "t-1", { status: "TODO" })

    expect(findFirstMock).not.toHaveBeenCalled()
    expect(updateManyAndReturnMock).not.toHaveBeenCalled()
    expect(result).toEqual({
      id: "t-1",
      title: "Same status",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-11-29T10:00:00.000Z",
    })
  })

  it("returns null when the ticket does not exist or disappears before update", async () => {
    findUniqueMock.mockResolvedValue(null)
    expect(
      await updateTicket("user-1", "missing-id", { title: "Updated" })
    ).toBeNull()
    expect(updateManyAndReturnMock).not.toHaveBeenCalled()

    const timestamp = new Date("2026-11-29T10:00:00.000Z")
    findUniqueMock.mockResolvedValue({
      id: "t-gone",
      title: "Old",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: timestamp,
      updatedAt: timestamp,
      ownerId: "user-1",
    })
    updateManyAndReturnMock.mockResolvedValue([])
    expect(
      await updateTicket("user-1", "t-gone", { title: "Updated" })
    ).toBeNull()
  })
})

describe("ticketService.deleteTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("deletes the ticket by id and reports whether it existed", async () => {
    deleteManyMock.mockResolvedValue({ count: 1 })
    expect(await deleteTicket("user-1", "t-1")).toBe(true)
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
    })

    deleteManyMock.mockResolvedValue({ count: 0 })
    expect(await deleteTicket("user-1", "missing-id")).toBe(false)
  })
})
