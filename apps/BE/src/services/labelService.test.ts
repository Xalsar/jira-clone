import { Prisma } from "@prisma/client"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    label: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}))

import { prisma } from "../lib/prisma.js"
import type { PrismaLabelWithCount } from "../mappers/labelMapper.js"
import { LabelNameTakenError } from "./errors.js"
import {
  createLabel,
  deleteLabel,
  listLabels,
  updateLabel,
} from "./labelService.js"

const findManyMock = vi.mocked(prisma.label.findMany)
const findFirstMock = vi.mocked(prisma.label.findFirst)
const createMock = vi.mocked(prisma.label.create)
const updateMock = vi.mocked(prisma.label.update)
const deleteManyMock = vi.mocked(prisma.label.deleteMany)

const WITH_TICKET_COUNT = { _count: { select: { tickets: true } } }

function labelRow(
  overrides: Partial<PrismaLabelWithCount> = {}
): PrismaLabelWithCount {
  return {
    id: "l-1",
    name: "bug",
    color: "RED",
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    ownerId: "user-1",
    _count: { tickets: 0 },
    ...overrides,
  }
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(code, {
    code,
    clientVersion: "6.19.3",
  })
}

describe("labelService.listLabels", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists the owner's labels by name with ticket counts", async () => {
    findManyMock.mockResolvedValue([
      labelRow({ _count: { tickets: 3 } }),
      labelRow({ id: "l-2", name: "docs", color: "GRAY" }),
    ])

    const result = await listLabels("user-1")

    expect(findManyMock).toHaveBeenCalledWith({
      where: { ownerId: "user-1" },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      include: WITH_TICKET_COUNT,
    })
    expect(result).toEqual([
      { id: "l-1", name: "bug", color: "RED", ticketCount: 3 },
      { id: "l-2", name: "docs", color: "GRAY", ticketCount: 0 },
    ])
  })
})

describe("labelService.createLabel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("creates the label when the name is free (case-insensitively)", async () => {
    findFirstMock.mockResolvedValue(null)
    createMock.mockResolvedValue(labelRow())

    const result = await createLabel("user-1", { name: "bug", color: "RED" })

    expect(findFirstMock).toHaveBeenCalledWith({
      where: {
        ownerId: "user-1",
        name: { equals: "bug", mode: "insensitive" },
      },
      select: { id: true },
    })
    expect(createMock).toHaveBeenCalledWith({
      data: { name: "bug", color: "RED", ownerId: "user-1" },
      include: WITH_TICKET_COUNT,
    })
    expect(result).toEqual({
      id: "l-1",
      name: "bug",
      color: "RED",
      ticketCount: 0,
    })
  })

  it("throws LabelNameTakenError when another label has the same name", async () => {
    findFirstMock.mockResolvedValue({ id: "l-existing" } as never)

    await expect(
      createLabel("user-1", { name: "Bug", color: "RED" })
    ).rejects.toBeInstanceOf(LabelNameTakenError)
    expect(createMock).not.toHaveBeenCalled()
  })

  it("maps a unique-constraint race to LabelNameTakenError", async () => {
    findFirstMock.mockResolvedValue(null)
    createMock.mockRejectedValue(prismaError("P2002"))

    await expect(
      createLabel("user-1", { name: "bug", color: "RED" })
    ).rejects.toThrow('A label called "bug" already exists')
  })

  it("rethrows unexpected errors", async () => {
    findFirstMock.mockResolvedValue(null)
    createMock.mockRejectedValue(new Error("connection lost"))

    await expect(
      createLabel("user-1", { name: "bug", color: "RED" })
    ).rejects.toThrow("connection lost")
  })
})

describe("labelService.updateLabel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renames and recolors, ignoring the label's own current name", async () => {
    findFirstMock.mockResolvedValue(null)
    updateMock.mockResolvedValue(
      labelRow({ name: "defect", color: "ORANGE", _count: { tickets: 2 } })
    )

    const result = await updateLabel("user-1", "l-1", {
      name: "defect",
      color: "ORANGE",
    })

    expect(findFirstMock).toHaveBeenCalledWith({
      where: {
        ownerId: "user-1",
        name: { equals: "defect", mode: "insensitive" },
        NOT: { id: "l-1" },
      },
      select: { id: true },
    })
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "l-1", ownerId: "user-1" },
      data: { name: "defect", color: "ORANGE" },
      include: WITH_TICKET_COUNT,
    })
    expect(result).toEqual({
      id: "l-1",
      name: "defect",
      color: "ORANGE",
      ticketCount: 2,
    })
  })

  it("skips the name check for a color-only change", async () => {
    updateMock.mockResolvedValue(labelRow({ color: "BLUE" }))

    await updateLabel("user-1", "l-1", { color: "BLUE" })

    expect(findFirstMock).not.toHaveBeenCalled()
  })

  it("throws LabelNameTakenError when the new name is taken", async () => {
    findFirstMock.mockResolvedValue({ id: "l-2" } as never)

    await expect(
      updateLabel("user-1", "l-1", { name: "docs" })
    ).rejects.toBeInstanceOf(LabelNameTakenError)
    expect(updateMock).not.toHaveBeenCalled()
  })

  it("returns null when the label does not exist or is not owned", async () => {
    updateMock.mockRejectedValue(prismaError("P2025"))

    expect(await updateLabel("user-1", "missing", { color: "BLUE" })).toBeNull()
  })

  it("maps a unique-constraint race to LabelNameTakenError", async () => {
    findFirstMock.mockResolvedValue(null)
    updateMock.mockRejectedValue(prismaError("P2002"))

    await expect(
      updateLabel("user-1", "l-1", { name: "docs" })
    ).rejects.toBeInstanceOf(LabelNameTakenError)
  })

  it("rethrows unexpected errors", async () => {
    updateMock.mockRejectedValue(new Error("connection lost"))

    await expect(
      updateLabel("user-1", "l-1", { color: "BLUE" })
    ).rejects.toThrow("connection lost")
  })
})

describe("labelService.deleteLabel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("deletes by id and owner and reports whether it existed", async () => {
    deleteManyMock.mockResolvedValue({ count: 1 })
    expect(await deleteLabel("user-1", "l-1")).toBe(true)
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { id: "l-1", ownerId: "user-1" },
    })

    deleteManyMock.mockResolvedValue({ count: 0 })
    expect(await deleteLabel("user-1", "missing")).toBe(false)
  })
})
