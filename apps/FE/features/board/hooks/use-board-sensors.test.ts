import { renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("@dnd-kit/core", () => ({
  KeyboardSensor: vi.fn(),
  PointerSensor: vi.fn(),
  useSensor: vi.fn((sensor, options) => ({ sensor, options })),
  useSensors: vi.fn((...sensors) => sensors),
}))

vi.mock("@dnd-kit/sortable", () => ({
  sortableKeyboardCoordinates: vi.fn(),
}))

import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"

import { useBoardSensors } from "./use-board-sensors"

describe("useBoardSensors", () => {
  it("configures pointer and sortable keyboard sensors", () => {
    const { result } = renderHook(() => useBoardSensors())

    expect(vi.mocked(useSensor)).toHaveBeenCalledWith(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
    expect(vi.mocked(useSensor)).toHaveBeenCalledWith(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
    expect(vi.mocked(useSensors)).toHaveBeenCalledTimes(1)
    expect(result.current).toHaveLength(2)
  })
})
