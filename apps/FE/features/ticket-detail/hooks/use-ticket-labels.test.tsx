import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
}))

vi.mock("@/features/labels/hooks/use-create-label", () => ({
  useCreateLabel: vi.fn(),
}))

vi.mock("./use-set-ticket-labels", () => ({
  useSetTicketLabels: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import { useCreateLabel } from "@/features/labels/hooks/use-create-label"
import { useManageLabelsStore } from "@/features/labels/store/manage-labels-store"
import { useGetLabels } from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useSetTicketLabels } from "./use-set-ticket-labels"
import { useTicketLabels } from "./use-ticket-labels"

const bug = { id: "l-bug", name: "bug", color: "RED" as const }

const ticket: Ticket = {
  id: "t-1",
  title: "Fix login",
  description: null,
  status: "TODO",
  position: "i0",
  labels: [bug],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

describe("useTicketLabels", () => {
  const setTicketLabels = vi.fn()
  const createLabel = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useManageLabelsStore.setState({ isOpen: false })
    vi.mocked(useGetLabels).mockReturnValue({
      data: [
        { ...bug, ticketCount: 1 },
        { id: "l-docs", name: "docs", color: "GRAY", ticketCount: 0 },
      ],
      isLoading: false,
    } as unknown as ReturnType<typeof useGetLabels>)
    vi.mocked(useSetTicketLabels).mockReturnValue({ setTicketLabels })
    vi.mocked(useCreateLabel).mockReturnValue({
      createLabel,
      isCreating: false,
      createError: null,
      clearCreateError: vi.fn(),
    })
  })

  it("exposes all labels and the ticket's selected ids", () => {
    const { result } = renderHook(() => useTicketLabels(ticket))

    expect(result.current.labels).toHaveLength(2)
    expect(result.current.selectedIds).toEqual(["l-bug"])
  })

  it("toggles labels on and off", () => {
    const { result } = renderHook(() => useTicketLabels(ticket))

    act(() => result.current.toggleLabel("l-docs"))
    expect(setTicketLabels).toHaveBeenLastCalledWith("t-1", ["l-bug", "l-docs"])

    act(() => result.current.toggleLabel("l-bug"))
    expect(setTicketLabels).toHaveBeenLastCalledWith("t-1", [])
  })

  it("offers to create only a new, non-blank name", () => {
    const { result } = renderHook(() => useTicketLabels(ticket))

    expect(result.current.canCreate).toBe(false)
    act(() => result.current.changeQuery("  BUG "))
    expect(result.current.canCreate).toBe(false)
    act(() => result.current.changeQuery("feature"))
    expect(result.current.canCreate).toBe(true)
  })

  it("creates a gray label from the search text and adds it", async () => {
    const created = {
      id: "l-new",
      name: "feature",
      color: "GRAY",
      ticketCount: 0,
    }
    createLabel.mockResolvedValue(created)
    const { result } = renderHook(() => useTicketLabels(ticket))

    act(() => result.current.changeQuery(" feature "))
    await act(() => result.current.createAndAdd())

    expect(createLabel).toHaveBeenCalledWith({ name: "feature", color: "GRAY" })
    expect(setTicketLabels).toHaveBeenCalledWith(
      "t-1",
      ["l-bug", "l-new"],
      [created]
    )
    expect(result.current.query).toBe("")
  })

  it("toasts when creating fails and does nothing without a valid name", async () => {
    createLabel.mockResolvedValue(null)
    const { result } = renderHook(() => useTicketLabels(ticket))

    await act(() => result.current.createAndAdd())
    expect(createLabel).not.toHaveBeenCalled()

    act(() => result.current.changeQuery("feature"))
    await act(() => result.current.createAndAdd())
    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        title: "Could not create label",
      })
    )
    expect(setTicketLabels).not.toHaveBeenCalled()
  })

  it("does nothing without a ticket", async () => {
    vi.mocked(useGetLabels).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as unknown as ReturnType<typeof useGetLabels>)
    const { result } = renderHook(() => useTicketLabels(null))

    expect(result.current.labels).toEqual([])
    expect(result.current.selectedIds).toEqual([])
    act(() => result.current.toggleLabel("l-bug"))
    act(() => result.current.changeQuery("x"))
    await act(() => result.current.createAndAdd())
    expect(setTicketLabels).not.toHaveBeenCalled()
    expect(createLabel).not.toHaveBeenCalled()
  })

  it("clears the search when the picker closes and opens Manage labels", () => {
    const { result } = renderHook(() => useTicketLabels(ticket))

    act(() => result.current.changePickerOpen(true))
    act(() => result.current.changeQuery("fea"))
    act(() => result.current.changePickerOpen(false))
    expect(result.current.query).toBe("")

    act(() => result.current.changePickerOpen(true))
    act(() => result.current.manageLabels())
    expect(result.current.isPickerOpen).toBe(false)
    expect(useManageLabelsStore.getState().isOpen).toBe(true)
  })

  it("closes the picker when a different ticket is shown", () => {
    const { result, rerender } = renderHook(
      ({ current }) => useTicketLabels(current),
      { initialProps: { current: ticket as Ticket | null } }
    )

    act(() => result.current.changePickerOpen(true))
    act(() => result.current.changeQuery("fea"))
    rerender({ current: { ...ticket, id: "t-2" } })

    expect(result.current.isPickerOpen).toBe(false)
    expect(result.current.query).toBe("")
  })
})
