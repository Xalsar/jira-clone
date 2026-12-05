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
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}))

import { app } from "../app.js"
import { prisma } from "../lib/prisma.js"
import type { PrismaTicketWithLabels } from "../mappers/ticketMapper.js"

const findManyMock = vi.mocked(prisma.ticket.findMany) as unknown as Mock<
  () => Promise<PrismaTicketWithLabels[]>
>
const findFirstMock = vi.mocked(prisma.ticket.findFirst)
const findUniqueMock = vi.mocked(prisma.ticket.findUnique) as unknown as Mock<
  () => Promise<PrismaTicketWithLabels | null>
>
const createMock = vi.mocked(prisma.ticket.create) as unknown as Mock<
  () => Promise<PrismaTicketWithLabels>
>
const updateMock = vi.mocked(prisma.ticket.update) as unknown as Mock<
  () => Promise<PrismaTicketWithLabels>
>

const WITH_LABELS = {
  labels: { orderBy: [{ name: "asc" }, { id: "asc" }] },
}

function notFoundError() {
  return new Prisma.PrismaClientKnownRequestError("Record not found", {
    code: "P2025",
    clientVersion: "6.19.3",
  })
}
const deleteManyMock = vi.mocked(prisma.ticket.deleteMany)

describe("Auth routes (/api/auth/*)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates GET /api/auth/* to auth.handler", async () => {
    authMocks.handler.mockResolvedValue(
      new Response(JSON.stringify({ session: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )

    const res = await app.request("/api/auth/get-session")

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ session: null })
    expect(authMocks.handler).toHaveBeenCalledTimes(1)
  })

  it("delegates POST /api/auth/* to auth.handler", async () => {
    authMocks.handler.mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )

    const res = await app.request("/api/auth/sign-out", { method: "POST" })

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ success: true })
    expect(authMocks.handler).toHaveBeenCalledTimes(1)
  })
})

describe("GET /tickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.getSession.mockResolvedValue({ user: { id: "user-1" } })
  })

  it("returns 401 when unauthenticated", async () => {
    authMocks.getSession.mockResolvedValue(null)

    const res = await app.request("/tickets")

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
    expect(findManyMock).not.toHaveBeenCalled()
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
        ownerId: "user-1",
        labels: [],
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
        labels: [],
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

describe("POST /tickets", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.getSession.mockResolvedValue({ user: { id: "user-1" } })
  })

  it("returns 401 when unauthenticated", async () => {
    authMocks.getSession.mockResolvedValue(null)

    const res = await app.request("/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New ticket" }),
    })

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
    expect(createMock).not.toHaveBeenCalled()
  })

  it("returns 201 with the created ticket", async () => {
    const timestamp = new Date("2026-12-01T12:00:00.000Z")

    findFirstMock.mockResolvedValue(null)
    createMock.mockResolvedValue({
      id: "ticket-new",
      title: "Add creation flow",
      description: "Dialog composer",
      status: "IN_PROGRESS",
      position: "i0",
      createdAt: timestamp,
      updatedAt: timestamp,
      ownerId: "user-1",
      labels: [],
    })

    const res = await app.request("/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Add creation flow",
        description: "Dialog composer",
        status: "IN_PROGRESS",
      }),
    })

    expect(res.status).toBe(201)
    await expect(res.json()).resolves.toEqual({
      id: "ticket-new",
      title: "Add creation flow",
      description: "Dialog composer",
      status: "IN_PROGRESS",
      position: "i0",
      labels: [],
      createdAt: "2026-12-01T12:00:00.000Z",
      updatedAt: "2026-12-01T12:00:00.000Z",
    })
  })

  it("returns 400 when payload is invalid", async () => {
    const res = await app.request("/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " }),
    })

    expect(res.status).toBe(400)
    expect(createMock).not.toHaveBeenCalled()
  })
})

describe("PATCH /tickets/:id/move", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.getSession.mockResolvedValue({ user: { id: "user-1" } })
  })

  it("returns 401 when unauthenticated", async () => {
    authMocks.getSession.mockResolvedValue(null)

    const res = await app.request("/tickets/seed-1/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE", position: "i0i" }),
    })

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
    expect(updateMock).not.toHaveBeenCalled()
  })

  it("returns 200 with the moved ticket", async () => {
    const createdAt = new Date("2026-11-29T12:00:00.000Z")
    const updatedAt = new Date("2026-11-30T15:00:00.000Z")

    updateMock.mockResolvedValue({
      id: "seed-1",
      title: "Build board",
      description: "Three columns",
      status: "DONE",
      position: "i0i",
      createdAt,
      updatedAt,
      ownerId: "user-1",
      labels: [],
    })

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
      labels: [],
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
    expect(updateMock).not.toHaveBeenCalled()

    const badPosRes = await app.request("/tickets/seed-1/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE", position: "BAD!" }),
    })

    expect(badPosRes.status).toBe(400)
    expect(updateMock).not.toHaveBeenCalled()
  })

  it("returns 404 when the ticket does not exist", async () => {
    updateMock.mockRejectedValue(notFoundError())

    const res = await app.request("/tickets/missing/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "IN_PROGRESS", position: "i0" }),
    })

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Ticket not found" })
  })
})

describe("PATCH /tickets/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.getSession.mockResolvedValue({ user: { id: "user-1" } })
  })

  it("returns 401 when unauthenticated", async () => {
    authMocks.getSession.mockResolvedValue(null)

    const res = await app.request("/tickets/seed-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated" }),
    })

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
    expect(findUniqueMock).not.toHaveBeenCalled()
  })

  it("returns 200 with the updated ticket", async () => {
    const createdAt = new Date("2026-11-29T12:00:00.000Z")
    const updatedAt = new Date("2026-12-01T15:00:00.000Z")

    findUniqueMock.mockResolvedValue({
      id: "seed-1",
      title: "Build board",
      description: "Three columns",
      status: "TODO",
      position: "i0",
      createdAt,
      updatedAt: createdAt,
      ownerId: "user-1",
      labels: [],
    })
    updateMock.mockResolvedValue({
      id: "seed-1",
      title: "Refine board",
      description: "Support inline editing",
      status: "TODO",
      position: "i0",
      createdAt,
      updatedAt,
      ownerId: "user-1",
      labels: [],
    })

    const res = await app.request("/tickets/seed-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Refine board",
        description: "Support inline editing",
      }),
    })

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({
      id: "seed-1",
      title: "Refine board",
      description: "Support inline editing",
      status: "TODO",
      position: "i0",
      labels: [],
      createdAt: "2026-11-29T12:00:00.000Z",
      updatedAt: "2026-12-01T15:00:00.000Z",
    })
  })

  it("returns 400 when payload is empty or invalid", async () => {
    const emptyRes = await app.request("/tickets/seed-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
    expect(emptyRes.status).toBe(400)

    const blankTitleRes = await app.request("/tickets/seed-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " }),
    })
    expect(blankTitleRes.status).toBe(400)
    expect(findUniqueMock).not.toHaveBeenCalled()
  })

  it("returns 404 when the ticket does not exist", async () => {
    findUniqueMock.mockResolvedValue(null)

    const res = await app.request("/tickets/missing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Updated" }),
    })

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Ticket not found" })
  })
})

describe("DELETE /tickets/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.getSession.mockResolvedValue({ user: { id: "user-1" } })
  })

  it("returns 401 when unauthenticated", async () => {
    authMocks.getSession.mockResolvedValue(null)

    const res = await app.request("/tickets/seed-1", { method: "DELETE" })

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
    expect(deleteManyMock).not.toHaveBeenCalled()
  })

  it("returns 204 with an empty body when the ticket is deleted", async () => {
    deleteManyMock.mockResolvedValue({ count: 1 })

    const res = await app.request("/tickets/seed-1", { method: "DELETE" })

    expect(res.status).toBe(204)
    await expect(res.text()).resolves.toBe("")
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { id: "seed-1", ownerId: "user-1" },
    })
  })

  it("returns 404 when the ticket does not exist", async () => {
    deleteManyMock.mockResolvedValue({ count: 0 })

    const res = await app.request("/tickets/missing", { method: "DELETE" })

    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toEqual({ error: "Ticket not found" })
  })
})

describe("ticket ownership", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.getSession.mockResolvedValue({ user: { id: "user-2" } })
  })

  it("lists only the session user's tickets", async () => {
    findManyMock.mockResolvedValue([])

    const res = await app.request("/tickets")

    expect(res.status).toBe(200)
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: "user-2" } })
    )
  })

  it("creates tickets owned by the session user", async () => {
    const timestamp = new Date("2026-12-01T12:00:00.000Z")
    findFirstMock.mockResolvedValue(null)
    createMock.mockResolvedValue({
      id: "ticket-new",
      title: "Mine",
      description: null,
      status: "TODO",
      position: "a0",
      createdAt: timestamp,
      updatedAt: timestamp,
      ownerId: "user-2",
      labels: [],
    })

    const res = await app.request("/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Mine", status: "TODO" }),
    })

    expect(res.status).toBe(201)
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: "user-2", status: "TODO" } })
    )
    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({ ownerId: "user-2" }),
      include: WITH_LABELS,
    })
  })

  it("returns 404 when moving another user's ticket", async () => {
    updateMock.mockRejectedValue(notFoundError())

    const res = await app.request("/tickets/someone-elses/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE", position: "i0" }),
    })

    expect(res.status).toBe(404)
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "someone-elses", ownerId: "user-2" },
      })
    )
  })

  it("returns 404 when updating another user's ticket", async () => {
    findUniqueMock.mockResolvedValue(null)

    const res = await app.request("/tickets/someone-elses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Hijacked" }),
    })

    expect(res.status).toBe(404)
    expect(findUniqueMock).toHaveBeenCalledWith({
      where: { id: "someone-elses", ownerId: "user-2" },
      include: WITH_LABELS,
    })
    expect(updateMock).not.toHaveBeenCalled()
  })

  it("returns 404 when deleting another user's ticket", async () => {
    deleteManyMock.mockResolvedValue({ count: 0 })

    const res = await app.request("/tickets/someone-elses", {
      method: "DELETE",
    })

    expect(res.status).toBe(404)
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { id: "someone-elses", ownerId: "user-2" },
    })
  })
})
