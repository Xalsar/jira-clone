import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core"

vi.mock("@dnd-kit/core", () => ({
  KeyboardSensor: vi.fn(),
  PointerSensor: vi.fn(),
  useSensor: vi.fn((sensor, options) => ({ sensor, options })),
  useSensors: vi.fn((...sensors) => sensors),
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
}))

vi.mock("./use-move-ticket", () => ({
  useMoveTicket: vi.fn(),
}))

import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"

import { useGetTickets } from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useBoardDnd } from "./use-board-dnd"
import { useMoveTicket } from "./use-move-ticket"

const useGetTicketsMock = vi.mocked(useGetTickets)
const useMoveTicketMock = vi.mocked(useMoveTicket)
const useSensorMock = vi.mocked(useSensor)
const useSensorsMock = vi.mocked(useSensors)

const sampleTickets: Ticket[] = [
  {
    id: "seed-1",
    title: "Seeded ticket",
    description: "From API",
    status: "TODO",
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
]

describe("useBoardDnd", () => {
  const moveTicketMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useMoveTicketMock.mockReturnValue({ moveTicket: moveTicketMock })
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
  })

  it("configures pointer and keyboard sensors", () => {
    const { result } = renderHook(() => useBoardDnd())

    expect(useSensorMock).toHaveBeenCalledWith(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
    expect(useSensorMock).toHaveBeenCalledWith(KeyboardSensor)
    expect(useSensorsMock).toHaveBeenCalledTimes(1)
    expect(result.current.sensors).toHaveLength(2)
  })

  it("tracks activeTicket on drag start and clears it on cancel", () => {
    const { result } = renderHook(() => useBoardDnd())

    expect(result.current.activeTicket).toBeNull()

    act(() => {
      result.current.handleDragStart({
        active: { id: "seed-1" },
      } as unknown as DragStartEvent)
    })

    expect(result.current.activeTicket).toEqual(sampleTickets[0])

    act(() => {
      result.current.handleDragCancel()
    })

    expect(result.current.activeTicket).toBeNull()
  })

  it("returns null activeTicket for unknown ids or when tickets data is empty", () => {
    const { result, rerender } = renderHook(() => useBoardDnd())

    act(() => {
      result.current.handleDragStart({
        active: { id: "non-existent" },
      } as unknown as DragStartEvent)
    })

    expect(result.current.activeTicket).toBeNull()

    useGetTicketsMock.mockReturnValue({
      data: undefined,
    } as unknown as ReturnType<typeof useGetTickets>)
    rerender()

    act(() => {
      result.current.handleDragStart({
        active: { id: "seed-1" },
      } as unknown as DragStartEvent)
    })

    expect(result.current.activeTicket).toBeNull()
  })

  it("moves ticket when dropped onto a valid status column and ignores invalid drops", () => {
    const { result } = renderHook(() => useBoardDnd())

    act(() => {
      result.current.handleDragStart({
        active: { id: "seed-1" },
      } as unknown as DragStartEvent)
    })
    expect(result.current.activeTicket).toEqual(sampleTickets[0])

    act(() => {
      result.current.handleDragEnd({
        active: { id: "seed-1" },
        over: null,
      } as unknown as DragEndEvent)
    })
    expect(result.current.activeTicket).toBeNull()
    expect(moveTicketMock).not.toHaveBeenCalled()

    act(() => {
      result.current.handleDragEnd({
        active: { id: "seed-1" },
        over: { id: "INVALID" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).not.toHaveBeenCalled()

    act(() => {
      result.current.handleDragEnd({
        active: { id: "seed-1" },
        over: { id: 123 },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).not.toHaveBeenCalled()

    act(() => {
      result.current.handleDragEnd({
        active: { id: "seed-1" },
        over: { id: "IN_PROGRESS" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).toHaveBeenCalledWith("seed-1", "IN_PROGRESS")
  })
})
