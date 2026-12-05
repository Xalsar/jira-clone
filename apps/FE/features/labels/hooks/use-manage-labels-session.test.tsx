import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
}))

vi.mock("./use-create-label", () => ({ useCreateLabel: vi.fn() }))
vi.mock("./use-update-label", () => ({ useUpdateLabel: vi.fn() }))
vi.mock("./use-delete-label", () => ({ useDeleteLabel: vi.fn() }))

import { useGetLabels } from "@/src/lib/api/generated/client"

import { bugLabel, docsLabel } from "./test-utils"
import { useCreateLabel } from "./use-create-label"
import { useDeleteLabel } from "./use-delete-label"
import { useManageLabelsSession } from "./use-manage-labels-session"
import { useUpdateLabel } from "./use-update-label"

const createLabel = vi.fn()
const clearCreateError = vi.fn()
const updateLabel = vi.fn()
const clearUpdateError = vi.fn()
const deleteLabel = vi.fn()
const clearDeleteError = vi.fn()

describe("useManageLabelsSession", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useGetLabels).mockReturnValue({
      data: [bugLabel, docsLabel],
    } as unknown as ReturnType<typeof useGetLabels>)
    vi.mocked(useCreateLabel).mockReturnValue({
      createLabel,
      isCreating: false,
      createError: null,
      clearCreateError,
    })
    vi.mocked(useUpdateLabel).mockReturnValue({
      updateLabel,
      isUpdating: false,
      updateError: null,
      clearUpdateError,
    })
    vi.mocked(useDeleteLabel).mockReturnValue({
      deleteLabel,
      isDeleting: false,
      deleteError: null,
      clearDeleteError,
    })
  })

  describe("create", () => {
    it("rejects a blank name without calling the API", async () => {
      const { result } = renderHook(() => useManageLabelsSession())

      await act(() => result.current.create.submit())

      expect(
        result.current.create.form.getFieldState("name").error?.message
      ).toBe("Give the label a name.")
      expect(createLabel).not.toHaveBeenCalled()
    })

    it("rejects a name that is already taken, ignoring case", async () => {
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.create.form.setValue("name", " BUG "))
      await act(() => result.current.create.submit())

      expect(
        result.current.create.form.getFieldState("name").error?.message
      ).toBe("A label called “BUG” already exists.")
      expect(createLabel).not.toHaveBeenCalled()
    })

    it("creates a trimmed label and resets the form on success", async () => {
      createLabel.mockResolvedValue({ ...docsLabel, id: "l-new" })
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => {
        result.current.create.form.setValue("name", "  feature ")
        result.current.create.form.setValue("color", "BLUE")
      })
      await act(() => result.current.create.submit())

      expect(createLabel).toHaveBeenCalledWith({
        name: "feature",
        color: "BLUE",
      })
      expect(result.current.create.form.getValues()).toEqual({
        name: "",
        color: "GRAY",
      })
    })

    it("keeps the values when the API call fails", async () => {
      createLabel.mockResolvedValue(null)
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.create.form.setValue("name", "feature"))
      await act(() => result.current.create.submit())

      expect(result.current.create.form.getValues("name")).toBe("feature")
    })
  })

  describe("edit", () => {
    it("starts editing with the label's values and saves changes", async () => {
      updateLabel.mockResolvedValue(bugLabel)
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.edit.start(bugLabel))
      expect(result.current.edit.labelId).toBe("l-bug")
      expect(result.current.edit.form.getValues()).toEqual({
        name: "bug",
        color: "RED",
      })

      act(() => {
        result.current.edit.form.setValue("name", "Bug")
        result.current.edit.form.setValue("color", "ORANGE")
      })
      await act(() => result.current.edit.submit())

      // Its own name in another case is not a clash.
      expect(updateLabel).toHaveBeenCalledWith("l-bug", {
        name: "Bug",
        color: "ORANGE",
      })
      expect(result.current.edit.labelId).toBeNull()
    })

    it("blocks renaming onto another label and stays in edit mode on failure", async () => {
      updateLabel.mockResolvedValue(null)
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.edit.start(bugLabel))
      act(() => result.current.edit.form.setValue("name", "docs"))
      await act(() => result.current.edit.submit())
      expect(
        result.current.edit.form.getFieldState("name").error?.message
      ).toBe("A label called “docs” already exists.")
      expect(updateLabel).not.toHaveBeenCalled()

      act(() => result.current.edit.form.setValue("name", "defect"))
      await act(() => result.current.edit.submit())
      expect(updateLabel).toHaveBeenCalledTimes(1)
      expect(result.current.edit.labelId).toBe("l-bug")

      act(() => result.current.edit.cancel())
      expect(result.current.edit.labelId).toBeNull()
    })

    it("does nothing when submitted with no label in edit mode", async () => {
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.edit.form.setValue("name", "valid"))
      await act(() => result.current.edit.submit())

      expect(updateLabel).not.toHaveBeenCalled()
    })
  })

  describe("delete", () => {
    it("asks for confirmation, ending any edit, then deletes", async () => {
      deleteLabel.mockResolvedValue(true)
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.edit.start(bugLabel))
      act(() => result.current.remove.request("l-bug"))
      expect(result.current.edit.labelId).toBeNull()
      expect(result.current.remove.labelId).toBe("l-bug")

      await act(() => result.current.remove.confirm())
      expect(deleteLabel).toHaveBeenCalledWith("l-bug")
      expect(result.current.remove.labelId).toBeNull()
    })

    it("keeps the confirmation open when deletion fails, and can cancel", async () => {
      deleteLabel.mockResolvedValue(false)
      const { result } = renderHook(() => useManageLabelsSession())

      act(() => result.current.remove.request("l-bug"))
      await act(() => result.current.remove.confirm())
      expect(result.current.remove.labelId).toBe("l-bug")

      act(() => result.current.remove.cancel())
      expect(result.current.remove.labelId).toBeNull()
    })

    it("does nothing when confirmed with nothing pending", async () => {
      const { result } = renderHook(() => useManageLabelsSession())

      await act(() => result.current.remove.confirm())

      expect(deleteLabel).not.toHaveBeenCalled()
    })
  })

  it("reset clears the create form, the edit, and a pending delete", async () => {
    vi.mocked(useGetLabels).mockReturnValue({
      data: undefined,
    } as unknown as ReturnType<typeof useGetLabels>)
    createLabel.mockResolvedValue(null)
    const { result } = renderHook(() => useManageLabelsSession())

    act(() => result.current.create.form.setValue("name", "x"))
    await act(() => result.current.create.submit())
    act(() => result.current.remove.request("l-bug"))
    act(() => result.current.reset())

    expect(result.current.create.form.getValues("name")).toBe("")
    expect(
      result.current.create.form.getFieldState("name").error
    ).toBeUndefined()
    expect(clearCreateError).toHaveBeenCalled()
    expect(result.current.remove.labelId).toBeNull()
    expect(result.current.isBusy).toBe(false)
  })
})
