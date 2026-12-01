import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core"

vi.mock("@dnd-kit/core", () => ({
  KeyboardSensor: vi.fn(),
  PointerSensor: vi.fn(),
  useSensor: vi.fn((sensor, options) => ({ sensor, options })),
  useSensors: vi.fn((...sensors) => sensors),
}))

vi.mock("@dnd-kit/sortable", () => ({
  sortableKeyboardCoordinates: vi.fn(),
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
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"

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
    id: "todo-1",
    title: "Todo 1",
    description: null,
    status: "TODO",
    position: "i0",
    createdAt: "2026-11-29T10:00:00.000Z",
    updatedAt: "2026-11-29T10:00:00.000Z",
  },
  {
    id: "todo-2",
    title: "Todo 2",
    description: null,
    status: "TODO",
    position: "i1",
    createdAt: "2026-11-29T10:01:00.000Z",
    updatedAt: "2026-11-29T10:01:00.000Z",
  },
  {
    id: "todo-3",
    title: "Todo 3",
    description: null,
    status: "TODO",
    position: "i2",
    createdAt: "2026-11-29T10:02:00.000Z",
    updatedAt: "2026-11-29T10:02:00.000Z",
  },
  {
    id: "prog-1",
    title: "In progress 1",
    description: null,
    status: "IN_PROGRESS",
    position: "i0",
    createdAt: "2026-11-29T10:03:00.000Z",
    updatedAt: "2026-11-29T10:03:00.000Z",
  },
  {
    id: "prog-2",
    title: "In progress 2",
    description: null,
    status: "IN_PROGRESS",
    position: "i1",
    createdAt: "2026-11-29T10:04:00.000Z",
    updatedAt: "2026-11-29T10:04:00.000Z",
  },
]

function makeDragOverEvent(params: {
  activeId: string
  overId: string | null
  activeTop?: number
  overTop?: number
  overHeight?: number
}): DragOverEvent {
  return {
    active: {
      id: params.activeId,
      rect: {
        current: {
          translated:
            params.activeTop !== undefined ? { top: params.activeTop } : null,
        },
      },
    },
    over:
      params.overId === null
        ? null
        : {
            id: params.overId,
            rect: {
              top: params.overTop ?? 100,
              height: params.overHeight ?? 100,
            },
          },
  } as unknown as DragOverEvent
}

describe("useBoardDnd", () => {
  const moveTicketMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useMoveTicketMock.mockReturnValue({ moveTicket: moveTicketMock })
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
  })

  it("configures pointer and sortable keyboard sensors", () => {
    const { result } = renderHook(() => useBoardDnd())

    expect(useSensorMock).toHaveBeenCalledWith(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
    expect(useSensorMock).toHaveBeenCalledWith(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
    expect(useSensorsMock).toHaveBeenCalledTimes(1)
    expect(result.current.sensors).toHaveLength(2)
  })

  it("tracks activeTicket on drag start and clears draft state on cancel", () => {
    const { result } = renderHook(() => useBoardDnd())

    expect(result.current.activeTicket).toBeNull()

    act(() => {
      result.current.handleDragStart({
        active: { id: "todo-1" },
      } as unknown as DragStartEvent)
    })

    expect(result.current.activeTicket?.id).toBe("todo-1")

    act(() => {
      result.current.handleDragOver(
        makeDragOverEvent({ activeId: "todo-1", overId: "DONE" })
      )
    })
    expect(
      result.current.displayTickets.find((t) => t.id === "todo-1")?.status
    ).toBe("DONE")

    act(() => {
      result.current.handleDragCancel()
    })

    expect(result.current.activeTicket).toBeNull()
    expect(
      result.current.displayTickets.find((t) => t.id === "todo-1")?.status
    ).toBe("TODO")
  })

  it("handles unknown active ids and undefined tickets data gracefully", () => {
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

    expect(result.current.displayTickets).toEqual([])
    expect(result.current.activeTicket).toBeNull()
  })

  it("reorders tickets within the same column and skips no-op drops", () => {
    const { result } = renderHook(() => useBoardDnd())

    // Same position drop is a no-op
    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-1" },
        over: { id: "todo-1" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).not.toHaveBeenCalled()

    // Move todo-1 down onto todo-2 -> between todo-2 (i1) and todo-3 (i2)
    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-1" },
        over: { id: "todo-2" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).toHaveBeenCalledWith("todo-1", "TODO", "i1i")

    // Move todo-3 up onto todo-1 -> before todo-1 (i0)
    moveTicketMock.mockClear()
    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-3" },
        over: { id: "todo-1" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).toHaveBeenCalledWith("todo-3", "TODO", "hz")

    // Move todo-1 to bottom by dropping onto the TODO column container
    moveTicketMock.mockClear()
    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-1" },
        over: { id: "TODO" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).toHaveBeenCalledWith("todo-1", "TODO", "i3")
  })

  it("previews cross-column moves on dragOver (above/below card and empty column) and commits on dragEnd", () => {
    const { result } = renderHook(() => useBoardDnd())

    act(() => {
      result.current.handleDragStart({
        active: { id: "todo-1" },
      } as unknown as DragStartEvent)
    })

    // Hover above prog-2 midpoint -> inserts before prog-2 (index 1, between prog-1 and prog-2)
    act(() => {
      result.current.handleDragOver(
        makeDragOverEvent({
          activeId: "todo-1",
          overId: "prog-2",
          activeTop: 120,
          overTop: 100,
          overHeight: 100,
        })
      )
    })
    expect(
      result.current.displayTickets
        .filter((t) => t.status === "IN_PROGRESS")
        .map((t) => t.id)
    ).toEqual(["prog-1", "todo-1", "prog-2"])

    // Drop immediately when over.id equals active.id (the previewed card itself)
    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-1" },
        over: { id: "todo-1" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).toHaveBeenCalledWith("todo-1", "IN_PROGRESS", "i0i")

    // Hover below prog-2 midpoint -> inserts after prog-2 (index 2)
    moveTicketMock.mockClear()
    act(() => {
      result.current.handleDragStart({
        active: { id: "todo-2" },
      } as unknown as DragStartEvent)
      result.current.handleDragOver(
        makeDragOverEvent({
          activeId: "todo-2",
          overId: "prog-2",
          activeTop: 180,
          overTop: 100,
          overHeight: 100,
        })
      )
    })
    expect(
      result.current.displayTickets
        .filter((t) => t.status === "IN_PROGRESS")
        .map((t) => t.id)
    ).toEqual(["prog-1", "prog-2", "todo-2"])

    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-2" },
        over: { id: "todo-2" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).toHaveBeenCalledWith("todo-2", "IN_PROGRESS", "i2")
  })

  it("ignores invalid, missing, or same-column dragOver and dragEnd events", () => {
    const { result } = renderHook(() => useBoardDnd())
    const initialTickets = result.current.displayTickets

    act(() => {
      result.current.handleDragOver(
        makeDragOverEvent({ activeId: "todo-1", overId: null })
      )
      result.current.handleDragOver(
        makeDragOverEvent({ activeId: "todo-1", overId: "todo-1" })
      )
      result.current.handleDragOver(
        makeDragOverEvent({ activeId: "unknown", overId: "DONE" })
      )
      result.current.handleDragOver(
        makeDragOverEvent({ activeId: "todo-1", overId: "unknown-target" })
      )
      result.current.handleDragOver(
        makeDragOverEvent({ activeId: "todo-1", overId: "todo-2" })
      )
    })
    expect(result.current.displayTickets).toBe(initialTickets)

    act(() => {
      result.current.handleDragEnd({
        active: { id: "todo-1" },
        over: null,
      } as unknown as DragEndEvent)
      result.current.handleDragEnd({
        active: { id: "unknown" },
        over: { id: "DONE" },
      } as unknown as DragEndEvent)
      result.current.handleDragEnd({
        active: { id: "todo-1" },
        over: { id: "INVALID" },
      } as unknown as DragEndEvent)
    })
    expect(moveTicketMock).not.toHaveBeenCalled()
  })
})
