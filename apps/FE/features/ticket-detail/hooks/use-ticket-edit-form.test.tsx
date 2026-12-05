import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import {
  getTicketChanges,
  useTicketEditForm,
  type UseTicketEditFormOptions,
} from "./use-ticket-edit-form"

const ticket: Ticket = {
  id: "t-1",
  title: "Fix login redirect",
  description: null,
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-12-01T14:30:00.000Z",
}

function setup(overrides: Partial<UseTicketEditFormOptions> = {}) {
  const options: UseTicketEditFormOptions = {
    ticket,
    isSaving: false,
    editTicket: vi.fn().mockResolvedValue(ticket),
    clearSaveError: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  const hook = renderHook(
    (props: UseTicketEditFormOptions) => useTicketEditForm(props),
    { initialProps: options }
  )
  return { ...hook, options }
}

describe("getTicketChanges", () => {
  it("returns only changed fields and maps an empty description to null", () => {
    expect(
      getTicketChanges(ticket, {
        title: "Fix login redirect",
        description: "",
        status: "TODO",
      })
    ).toEqual({})
    expect(
      getTicketChanges(
        { ...ticket, description: "Old" },
        { title: "New", description: "", status: "DONE" }
      )
    ).toEqual({ title: "New", description: null, status: "DONE" })
  })
})

describe("useTicketEditForm", () => {
  it("does not start editing without a ticket or while saving", () => {
    const { result, rerender, options } = setup({ ticket: null })
    act(() => result.current.startEdit())
    expect(result.current.isEditing).toBe(false)

    rerender({ ...options, ticket, isSaving: true })
    act(() => result.current.startEdit())
    expect(result.current.isEditing).toBe(false)
  })

  it("drops edit mode when the dialog switches to another ticket", () => {
    const { result, rerender, options } = setup()
    act(() => result.current.startEdit())
    expect(result.current.isEditing).toBe(true)

    rerender({ ...options, ticket: { ...ticket, id: "t-2" } })
    expect(result.current.isEditing).toBe(false)
  })

  it("ignores status changes while editing or without a ticket", () => {
    const { result, rerender, options } = setup()
    act(() => result.current.startEdit())
    act(() => result.current.changeStatus("DONE"))
    expect(options.editTicket).not.toHaveBeenCalled()

    rerender({ ...options, ticket: null })
    act(() => result.current.changeStatus("DONE"))
    expect(options.editTicket).not.toHaveBeenCalled()
  })

  it("does not submit without a ticket", async () => {
    const { result, options } = setup({ ticket: null })
    await act(() => result.current.submit())
    expect(options.editTicket).not.toHaveBeenCalled()
  })
})
