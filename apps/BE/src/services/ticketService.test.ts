import { Prisma } from "@prisma/client"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
    label: {
      count: vi.fn(),
    },
  },
}))

import { prisma } from "../lib/prisma.js"
import type { PrismaTicketWithLabels } from "../mappers/ticketMapper.js"
import { UnknownLabelError } from "./errors.js"
import {
  createTicket,
  deleteTicket,
  listTickets,
  moveTicket,
  setTicketLabels,
  updateTicket,
} from "./ticketService.js"

const findManyMock = vi.mocked(prisma.ticket.findMany)
const findFirstMock = vi.mocked(prisma.ticket.findFirst)
const findUniqueMock = vi.mocked(prisma.ticket.findUnique)
const createMock = vi.mocked(prisma.ticket.create)
const updateMock = vi.mocked(prisma.ticket.update)
const deleteManyMock = vi.mocked(prisma.ticket.deleteMany)
const labelCountMock = vi.mocked(prisma.label.count)

const WITH_LABELS = {
  labels: { orderBy: [{ name: "asc" }, { id: "asc" }] },
}

const CREATED_AT = new Date("2026-11-29T10:00:00.000Z")
const UPDATED_AT = new Date("2026-11-30T12:00:00.000Z")

const BUG_LABEL = {
  id: "label-bug",
  name: "bug",
  color: "RED" as const,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ownerId: "user-1",
}

function ticketRow(
  overrides: Partial<PrismaTicketWithLabels> = {}
): PrismaTicketWithLabels {
  return {
    id: "t-1",
    title: "First ticket",
    description: "Details",
    status: "TODO",
    position: "i0",
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT,
    ownerId: "user-1",
    labels: [],
    ...overrides,
  }
}

function notFoundError() {
  return new Prisma.PrismaClientKnownRequestError("Record not found", {
    code: "P2025",
    clientVersion: "6.19.3",
  })
}

describe("ticketService.listTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("queries the owner's tickets with their labels and serializes dates", async () => {
    findManyMock.mockResolvedValue([
      ticketRow({ labels: [BUG_LABEL] }),
      ticketRow({ id: "t-2", description: null, status: "DONE" }),
    ])

    const result = await listTickets("user-1")

    expect(findManyMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1" },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      include: WITH_LABELS,
    })
    expect(result).toEqual([
      {
        id: "t-1",
        title: "First ticket",
        description: "Details",
        status: "TODO",
        position: "i0",
        labels: [{ id: "label-bug", name: "bug", color: "RED" }],
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: "2026-11-30T12:00:00.000Z",
      },
      {
        id: "t-2",
        title: "First ticket",
        description: null,
        status: "DONE",
        position: "i0",
        labels: [],
        createdAt: "2026-11-29T10:00:00.000Z",
        updatedAt: "2026-11-30T12:00:00.000Z",
      },
    ])
  })
})

describe("ticketService.createTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("places a new ticket at the top of a populated column", async () => {
    findFirstMock.mockResolvedValue({ position: "i0" } as never)
    createMock.mockResolvedValue(
      ticketRow({
        id: "t-new",
        title: "New ticket",
        status: "IN_PROGRESS",
        position: "hz",
      })
    )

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
      include: WITH_LABELS,
    })
    expect(result).toEqual({
      id: "t-new",
      title: "New ticket",
      description: "Details",
      status: "IN_PROGRESS",
      position: "hz",
      labels: [],
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-11-30T12:00:00.000Z",
    })
  })

  it("generates an initial position in an empty column and defaults omitted description to null", async () => {
    findFirstMock.mockResolvedValue(null)
    createMock.mockResolvedValue(
      ticketRow({ title: "First in column", description: null })
    )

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
      include: WITH_LABELS,
    })
    expect(result.description).toBeNull()
  })
})

describe("ticketService.moveTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates ticket status and position and returns the serialized ticket", async () => {
    updateMock.mockResolvedValue(
      ticketRow({ status: "IN_PROGRESS", position: "i0i" })
    )

    const result = await moveTicket("user-1", "t-1", {
      status: "IN_PROGRESS",
      position: "i0i",
    })

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: { status: "IN_PROGRESS", position: "i0i" },
      include: WITH_LABELS,
    })
    expect(result).toMatchObject({
      id: "t-1",
      status: "IN_PROGRESS",
      position: "i0i",
      labels: [],
    })
  })

  it("returns null when no matching ticket exists", async () => {
    updateMock.mockRejectedValue(notFoundError())

    const result = await moveTicket("user-1", "missing-id", {
      status: "DONE",
      position: "i0",
    })

    expect(result).toBeNull()
  })

  it("rethrows unexpected database errors", async () => {
    updateMock.mockRejectedValue(new Error("connection lost"))

    await expect(
      moveTicket("user-1", "t-1", { status: "DONE", position: "i0" })
    ).rejects.toThrow("connection lost")
  })
})

describe("ticketService.updateTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates title and nullable description directly", async () => {
    findUniqueMock.mockResolvedValue(
      ticketRow({ title: "Old title", description: "Old details" })
    )
    updateMock.mockResolvedValue(
      ticketRow({ title: "New title", description: null })
    )

    const result = await updateTicket("user-1", "t-1", {
      title: "New title",
      description: null,
    })

    expect(findUniqueMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      include: WITH_LABELS,
    })
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: {
        title: "New title",
        description: null,
      },
      include: WITH_LABELS,
    })
    expect(result).toEqual({
      id: "t-1",
      title: "New title",
      description: null,
      status: "TODO",
      position: "i0",
      labels: [],
      createdAt: "2026-11-29T10:00:00.000Z",
      updatedAt: "2026-11-30T12:00:00.000Z",
    })
  })

  it("updates description and moves ticket to top of target column when status changes", async () => {
    findUniqueMock.mockResolvedValue(
      ticketRow({ description: null, position: "i1" })
    )
    findFirstMock.mockResolvedValue({ position: "i0" } as never)
    updateMock.mockResolvedValue(
      ticketRow({
        description: "Added notes",
        status: "IN_PROGRESS",
        position: "hz",
      })
    )

    const result = await updateTicket("user-1", "t-1", {
      description: "Added notes",
      status: "IN_PROGRESS",
    })

    expect(findFirstMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1", status: "IN_PROGRESS" },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { position: true },
    })
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: {
        description: "Added notes",
        status: "IN_PROGRESS",
        position: "hz",
      },
      include: WITH_LABELS,
    })
    expect(result?.status).toBe("IN_PROGRESS")
    expect(result?.position).toBe("hz")
  })

  it("returns the existing ticket without writing when status is unchanged and no other field is set", async () => {
    findUniqueMock.mockResolvedValue(
      ticketRow({ title: "Same status", labels: [BUG_LABEL] })
    )

    const result = await updateTicket("user-1", "t-1", { status: "TODO" })

    expect(findFirstMock).not.toHaveBeenCalled()
    expect(updateMock).not.toHaveBeenCalled()
    expect(result).toMatchObject({
      title: "Same status",
      status: "TODO",
      labels: [{ id: "label-bug", name: "bug", color: "RED" }],
    })
  })

  it("returns null when the ticket does not exist or disappears before update", async () => {
    findUniqueMock.mockResolvedValue(null)
    expect(
      await updateTicket("user-1", "missing-id", { title: "Updated" })
    ).toBeNull()
    expect(updateMock).not.toHaveBeenCalled()

    findUniqueMock.mockResolvedValue(ticketRow({ id: "t-gone" }))
    updateMock.mockRejectedValue(notFoundError())
    expect(
      await updateTicket("user-1", "t-gone", { title: "Updated" })
    ).toBeNull()
  })
})

describe("ticketService.setTicketLabels", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("checks the labels belong to the owner, then replaces the ticket's labels", async () => {
    labelCountMock.mockResolvedValue(1)
    updateMock.mockResolvedValue(ticketRow({ labels: [BUG_LABEL] }))

    const result = await setTicketLabels("user-1", "t-1", ["label-bug"])

    expect(labelCountMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1", id: { in: ["label-bug"] } },
    })
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: { labels: { set: [{ id: "label-bug" }] } },
      include: WITH_LABELS,
    })
    expect(result?.labels).toEqual([
      { id: "label-bug", name: "bug", color: "RED" },
    ])
  })

  it("clears all labels without checking ownership when the list is empty", async () => {
    updateMock.mockResolvedValue(ticketRow())

    const result = await setTicketLabels("user-1", "t-1", [])

    expect(labelCountMock).not.toHaveBeenCalled()
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "t-1", ownerId: "user-1" },
      data: { labels: { set: [] } },
      include: WITH_LABELS,
    })
    expect(result?.labels).toEqual([])
  })

  it("throws UnknownLabelError without writing when a label is missing or not owned", async () => {
    labelCountMock.mockResolvedValue(1)

    await expect(
      setTicketLabels("user-1", "t-1", ["label-bug", "someone-elses"])
    ).rejects.toBeInstanceOf(UnknownLabelError)
    expect(updateMock).not.toHaveBeenCalled()
  })

  it("returns null when the ticket does not exist", async () => {
    labelCountMock.mockResolvedValue(1)
    updateMock.mockRejectedValue(notFoundError())

    expect(
      await setTicketLabels("user-1", "missing-id", ["label-bug"])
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
