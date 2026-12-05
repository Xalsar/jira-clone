import { Prisma } from "@prisma/client"
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest"

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  handler: vi.fn(),
}))

vi.mock("../lib/auth.js", () => ({
  auth: {
    api: { getSession: authMocks.getSession },
    handler: authMocks.handler,
  },
}))

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      update: vi.fn(),
    },
    label: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}))

import { app } from "../app.js"
import { prisma } from "../lib/prisma.js"
import type { PrismaLabelWithCount } from "../mappers/labelMapper.js"
import type { PrismaTicketWithLabels } from "../mappers/ticketMapper.js"

const findManyMock = vi.mocked(prisma.label.findMany) as unknown as Mock<
  () => Promise<PrismaLabelWithCount[]>
>
const findFirstMock = vi.mocked(prisma.label.findFirst)
const countMock = vi.mocked(prisma.label.count)
const createMock = vi.mocked(prisma.label.create) as unknown as Mock<
  () => Promise<PrismaLabelWithCount>
>
const updateMock = vi.mocked(prisma.label.update) as unknown as Mock<
  () => Promise<PrismaLabelWithCount>
>
const deleteManyMock = vi.mocked(prisma.label.deleteMany)
const ticketUpdateMock = vi.mocked(prisma.ticket.update) as unknown as Mock<
  () => Promise<PrismaTicketWithLabels>
>

const TIMESTAMP = new Date("2026-12-01T12:00:00.000Z")

const labelRow = {
  id: "l-1",
  name: "bug",
  color: "RED" as const,
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
  ownerId: "user-1",
}

function notFoundError() {
  return new Prisma.PrismaClientKnownRequestError("Record not found", {
    code: "P2025",
    clientVersion: "6.19.3",
  })
}

function json(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  authMocks.getSession.mockResolvedValue({ user: { id: "user-1" } })
})

describe("label routes require a session", () => {
  it.each([
    ["GET", "/labels"],
    ["POST", "/labels"],
    ["PATCH", "/labels/l-1"],
    ["DELETE", "/labels/l-1"],
    ["PUT", "/tickets/t-1/labels"],
  ])("%s %s returns 401 when unauthenticated", async (method, path) => {
    authMocks.getSession.mockResolvedValue(null)

    const res = await app.request(
      path,
      method === "GET" ? undefined : json(method, {})
    )

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
  })
})

describe("GET /labels", () => {
  it("returns the user's labels with usage counts", async () => {
    findManyMock.mockResolvedValue([{ ...labelRow, _count: { tickets: 2 } }])

    const res = await app.request("/labels")

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual([
      { id: "l-1", name: "bug", color: "RED", ticketCount: 2 },
    ])
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: "user-1" } })
    )
  })
})

describe("POST /labels", () => {
  it("returns 201 with the created label", async () => {
    findFirstMock.mockResolvedValue(null)
    createMock.mockResolvedValue({ ...labelRow, _count: { tickets: 0 } })

    const res = await app.request(
      "/labels",
      json("POST", { name: " bug ", color: "RED" })
    )

    expect(res.status).toBe(201)
    await expect(res.json()).resolves.toEqual({
      id: "l-1",
      name: "bug",
      color: "RED",
      ticketCount: 0,
    })
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { name: "bug", color: "RED", ownerId: "user-1" },
      })
    )
  })

  it("returns 409 when the name is taken", async () => {
    findFirstMock.mockResolvedValue({ id: "l-other" } as never)

    const res = await app.request("/labels", json("POST", { name: "Bug" }))

    expect(res.status).toBe(409)
    await expect(res.json()).resolves.toEqual({
      error: 'A label called "Bug" already exists',
    })
  })

  it("returns 400 for an invalid payload", async () => {
    const res = await app.request(
      "/labels",
      json("POST", { name: "ok", color: "NEON" })
    )

    expect(res.status).toBe(400)
    expect(createMock).not.toHaveBeenCalled()
  })

  it("propagates unexpected errors as 500", async () => {
    findFirstMock.mockRejectedValue(new Error("db down"))

    const res = await app.request("/labels", json("POST", { name: "bug" }))

    expect(res.status).toBe(500)
  })
})

describe("PATCH /labels/:id", () => {
  it("returns 200 with the updated label", async () => {
    findFirstMock.mockResolvedValue(null)
    updateMock.mockResolvedValue({
      ...labelRow,
      name: "defect",
      _count: { tickets: 1 },
    })

    const res = await app.request(
      "/labels/l-1",
      json("PATCH", { name: "defect" })
    )

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({
      id: "l-1",
      name: "defect",
      color: "RED",
      ticketCount: 1,
    })
  })

  it("returns 404 for a missing or foreign label", async () => {
    updateMock.mockRejectedValue(notFoundError())

    const res = await app.request(
      "/labels/someone-elses",
      json("PATCH", { color: "BLUE" })
    )

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Label not found" })
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "someone-elses", ownerId: "user-1" },
      })
    )
  })

  it("returns 409 when renaming onto another label's name", async () => {
    findFirstMock.mockResolvedValue({ id: "l-2" } as never)

    const res = await app.request(
      "/labels/l-1",
      json("PATCH", { name: "docs" })
    )

    expect(res.status).toBe(409)
  })

  it("returns 400 for an empty payload", async () => {
    const res = await app.request("/labels/l-1", json("PATCH", {}))

    expect(res.status).toBe(400)
  })

  it("propagates unexpected errors as 500", async () => {
    updateMock.mockRejectedValue(new Error("db down"))

    const res = await app.request(
      "/labels/l-1",
      json("PATCH", { color: "BLUE" })
    )

    expect(res.status).toBe(500)
  })
})

describe("DELETE /labels/:id", () => {
  it("returns 204 when the label is deleted", async () => {
    deleteManyMock.mockResolvedValue({ count: 1 })

    const res = await app.request("/labels/l-1", { method: "DELETE" })

    expect(res.status).toBe(204)
    await expect(res.text()).resolves.toBe("")
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { id: "l-1", ownerId: "user-1" },
    })
  })

  it("returns 404 when the label does not exist", async () => {
    deleteManyMock.mockResolvedValue({ count: 0 })

    const res = await app.request("/labels/missing", { method: "DELETE" })

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Label not found" })
  })
})

describe("PUT /tickets/:id/labels", () => {
  it("returns 200 with the ticket and its new labels", async () => {
    countMock.mockResolvedValue(1)
    ticketUpdateMock.mockResolvedValue({
      id: "t-1",
      title: "Fix login",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: TIMESTAMP,
      updatedAt: TIMESTAMP,
      ownerId: "user-1",
      labels: [labelRow],
    })

    const res = await app.request(
      "/tickets/t-1/labels",
      json("PUT", { labelIds: ["l-1"] })
    )

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({
      id: "t-1",
      title: "Fix login",
      description: null,
      status: "TODO",
      position: "i0",
      labels: [{ id: "l-1", name: "bug", color: "RED" }],
      createdAt: "2026-12-01T12:00:00.000Z",
      updatedAt: "2026-12-01T12:00:00.000Z",
    })
  })

  it("returns 400 when a label is unknown or belongs to someone else", async () => {
    countMock.mockResolvedValue(0)

    const res = await app.request(
      "/tickets/t-1/labels",
      json("PUT", { labelIds: ["someone-elses"] })
    )

    expect(res.status).toBe(400)
    await expect(res.json()).resolves.toEqual({
      error: "One or more labels do not exist",
    })
    expect(ticketUpdateMock).not.toHaveBeenCalled()
  })

  it("returns 404 when the ticket does not exist", async () => {
    ticketUpdateMock.mockRejectedValue(notFoundError())

    const res = await app.request(
      "/tickets/missing/labels",
      json("PUT", { labelIds: [] })
    )

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Ticket not found" })
  })

  it("returns 400 for duplicate label ids", async () => {
    const res = await app.request(
      "/tickets/t-1/labels",
      json("PUT", { labelIds: ["l-1", "l-1"] })
    )

    expect(res.status).toBe(400)
    expect(countMock).not.toHaveBeenCalled()
  })

  it("propagates unexpected errors as 500", async () => {
    countMock.mockResolvedValue(1)
    ticketUpdateMock.mockRejectedValue(new Error("db down"))

    const res = await app.request(
      "/tickets/t-1/labels",
      json("PUT", { labelIds: ["l-1"] })
    )

    expect(res.status).toBe(500)
  })
})
