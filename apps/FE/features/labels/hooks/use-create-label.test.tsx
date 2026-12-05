import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
  createLabel: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import { ApiError } from "@/src/lib/api/fetcher"
import {
  createLabel as createLabelRequest,
  useGetLabels,
} from "@/src/lib/api/generated/client"
import type { LabelWithUsage } from "@/src/lib/api/generated/model"

import { bugLabel, cacheMutate, docsLabel } from "./test-utils"
import { useCreateLabel } from "./use-create-label"

const useGetLabelsMock = vi.mocked(useGetLabels)
const createLabelRequestMock = vi.mocked(createLabelRequest)

function mockLabelsCache(labels: LabelWithUsage[]) {
  const cache = cacheMutate(labels)
  useGetLabelsMock.mockReturnValue({
    mutate: cache.mutate,
  } as unknown as ReturnType<typeof useGetLabels>)
  return cache
}

describe("useCreateLabel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("creates a label, inserts it into the cache by name, and toasts", async () => {
    const cache = mockLabelsCache([docsLabel])
    createLabelRequestMock.mockResolvedValue(bugLabel)
    const { result } = renderHook(() => useCreateLabel())

    let created: LabelWithUsage | null = null
    await act(async () => {
      created = await result.current.createLabel({ name: "bug", color: "RED" })
    })

    expect(created).toEqual(bugLabel)
    expect(createLabelRequestMock).toHaveBeenCalledWith({
      name: "bug",
      color: "RED",
    })
    expect(cache.results).toEqual([[bugLabel, docsLabel]])
    expect(toast.add).toHaveBeenCalledWith({
      type: "success",
      title: "Label “bug” created",
    })
    expect(result.current.isCreating).toBe(false)
    expect(result.current.createError).toBeNull()
  })

  it("surfaces the API's conflict message and can clear it", async () => {
    mockLabelsCache([])
    createLabelRequestMock.mockRejectedValue(
      new ApiError(
        409,
        JSON.stringify({ error: 'A label called "bug" already exists' })
      )
    )
    const { result } = renderHook(() => useCreateLabel())

    let created: LabelWithUsage | null = bugLabel
    await act(async () => {
      created = await result.current.createLabel({ name: "bug", color: "RED" })
    })

    expect(created).toBeNull()
    expect(result.current.createError).toBe(
      'A label called "bug" already exists'
    )

    act(() => result.current.clearCreateError())
    expect(result.current.createError).toBeNull()
  })
})
