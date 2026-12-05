import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import {
  useTicketDeleteConfirm,
  type UseTicketDeleteConfirmOptions,
} from "./use-ticket-delete-confirm"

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

function setup(overrides: Partial<UseTicketDeleteConfirmOptions> = {}) {
  const options: UseTicketDeleteConfirmOptions = {
    ticket,
    isBusy: false,
    deleteTicket: vi.fn().mockResolvedValue(true),
    clearDeleteError: vi.fn(),
    onDeleted: vi.fn(),
    ...overrides,
  }
  const hook = renderHook(
    (props: UseTicketDeleteConfirmOptions) => useTicketDeleteConfirm(props),
    { initialProps: options }
  )
  return { ...hook, options }
}

describe("useTicketDeleteConfirm", () => {
  it("asks for confirmation, then deletes and reports success", async () => {
    const { result, options } = setup()

    act(() => result.current.requestDelete())
    expect(result.current.isConfirming).toBe(true)
    expect(options.clearDeleteError).toHaveBeenCalled()
    expect(options.deleteTicket).not.toHaveBeenCalled()

    await act(async () => {
      await result.current.confirmDelete()
    })
    expect(options.deleteTicket).toHaveBeenCalledWith("t-1")
    expect(options.onDeleted).toHaveBeenCalledTimes(1)
    expect(result.current.isConfirming).toBe(false)
  })

  it("stays confirming when the delete fails", async () => {
    const { result, options } = setup({
      deleteTicket: vi.fn().mockResolvedValue(false),
    })

    act(() => result.current.requestDelete())
    await act(async () => {
      await result.current.confirmDelete()
    })

    expect(result.current.isConfirming).toBe(true)
    expect(options.onDeleted).not.toHaveBeenCalled()
  })

  it("cancels and resets the confirmation", () => {
    const { result, options } = setup()

    act(() => result.current.requestDelete())
    act(() => result.current.cancelDelete())
    expect(result.current.isConfirming).toBe(false)

    act(() => result.current.requestDelete())
    act(() => result.current.reset())
    expect(result.current.isConfirming).toBe(false)
    expect(options.clearDeleteError).toHaveBeenCalledTimes(4)
  })

  it("ignores every action without a ticket or while busy", async () => {
    const { result, rerender, options } = setup({ ticket: null })

    act(() => result.current.requestDelete())
    await act(async () => {
      await result.current.confirmDelete()
    })
    expect(result.current.isConfirming).toBe(false)

    rerender({ ...options, ticket })
    act(() => result.current.requestDelete())
    rerender({ ...options, ticket, isBusy: true })

    act(() => result.current.cancelDelete())
    await act(async () => {
      await result.current.confirmDelete()
    })
    expect(result.current.isConfirming).toBe(true)
    expect(options.deleteTicket).not.toHaveBeenCalled()

    rerender({ ...options, ticket: null, isBusy: true })
    act(() => result.current.requestDelete())
    expect(result.current.isConfirming).toBe(false)
  })

  it("does not carry a confirmation over to another ticket", () => {
    const { result, rerender, options } = setup()

    act(() => result.current.requestDelete())
    rerender({ ...options, ticket: { ...ticket, id: "t-2" } })

    expect(result.current.isConfirming).toBe(false)
  })
})
