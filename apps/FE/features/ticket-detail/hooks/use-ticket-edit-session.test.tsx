import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import {
  type EditSessionState,
  editSessionReducer,
  getCloseOutcome,
  initialEditSessionState,
  useTicketEditSession,
  type UseTicketEditSessionOptions,
} from "./use-ticket-edit-session"

const dirtyDescription: EditSessionState = {
  isEditingTitle: false,
  isEditingDescription: true,
  isDescriptionDirty: true,
  pendingDiscard: null,
}

const ticket: Ticket = {
  id: "t-1",
  title: "Fix login redirect",
  description: null,
  status: "TODO",
  position: "i0",
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-12-01T14:30:00.000Z",
}

describe("getCloseOutcome", () => {
  it("prompts when the description has unsaved edits", () => {
    expect(getCloseOutcome(dirtyDescription, true)).toBe("prompt-discard")
    expect(getCloseOutcome(dirtyDescription, false)).toBe("prompt-discard")
  })

  it("exits edit mode on Escape while editing, otherwise closes", () => {
    const editingTitle = { ...initialEditSessionState, isEditingTitle: true }
    const editingDescription = {
      ...initialEditSessionState,
      isEditingDescription: true,
    }
    expect(getCloseOutcome(editingTitle, true)).toBe("exit-edit")
    expect(getCloseOutcome(editingDescription, true)).toBe("exit-edit")
    expect(getCloseOutcome(editingTitle, false)).toBe("close")
    expect(getCloseOutcome(initialEditSessionState, true)).toBe("close")
  })
})

describe("editSessionReducer", () => {
  it("opens each editor independently and clears any pending prompt", () => {
    const prompting = {
      ...dirtyDescription,
      pendingDiscard: "cancel-description" as const,
    }
    expect(
      editSessionReducer(prompting, { type: "START_EDIT", field: "title" })
    ).toEqual({ ...dirtyDescription, isEditingTitle: true })
    expect(
      editSessionReducer(initialEditSessionState, {
        type: "START_EDIT",
        field: "description",
      })
    ).toEqual({ ...initialEditSessionState, isEditingDescription: true })
  })

  it("cancelling or saving one field leaves the other editor open", () => {
    const both = { ...dirtyDescription, isEditingTitle: true }
    expect(
      editSessionReducer(both, { type: "CANCEL_EDIT", field: "title" })
    ).toEqual(dirtyDescription)
    expect(editSessionReducer(both, { type: "SAVED", field: "title" })).toEqual(
      dirtyDescription
    )
    expect(
      editSessionReducer(both, { type: "SAVED", field: "description" })
    ).toEqual({ ...initialEditSessionState, isEditingTitle: true })
  })

  it("Discard changes drops only the description; Discard & close resets everything", () => {
    const both = { ...dirtyDescription, isEditingTitle: true }
    expect(
      editSessionReducer(
        { ...both, pendingDiscard: "cancel-description" },
        { type: "CONFIRM_DISCARD" }
      )
    ).toEqual({ ...initialEditSessionState, isEditingTitle: true })
    expect(
      editSessionReducer(
        { ...both, pendingDiscard: "close" },
        { type: "CONFIRM_DISCARD" }
      )
    ).toBe(initialEditSessionState)
  })

  it("typing, keeping editing, and starting a save all dismiss the prompt", () => {
    const prompting = { ...dirtyDescription, pendingDiscard: "close" as const }
    expect(
      editSessionReducer(prompting, {
        type: "DESCRIPTION_CHANGED",
        isDirty: false,
      })
    ).toEqual({ ...dirtyDescription, isDescriptionDirty: false })
    expect(editSessionReducer(prompting, { type: "KEEP_EDITING" })).toEqual(
      dirtyDescription
    )
    expect(editSessionReducer(prompting, { type: "SAVE_STARTED" })).toEqual(
      dirtyDescription
    )
    expect(
      editSessionReducer(dirtyDescription, {
        type: "REQUEST_CANCEL_DESCRIPTION",
      })
    ).toEqual({ ...dirtyDescription, pendingDiscard: "cancel-description" })
  })

  it("a close request prompts with the right intent or resets", () => {
    expect(
      editSessionReducer(dirtyDescription, {
        type: "REQUEST_CLOSE",
        viaEscape: true,
      }).pendingDiscard
    ).toBe("cancel-description")
    expect(
      editSessionReducer(
        { ...dirtyDescription, pendingDiscard: "close" },
        { type: "REQUEST_CLOSE", viaEscape: true }
      ).pendingDiscard
    ).toBe("close")
    expect(
      editSessionReducer(dirtyDescription, {
        type: "REQUEST_CLOSE",
        viaEscape: false,
      }).pendingDiscard
    ).toBe("close")
    expect(
      editSessionReducer(
        { ...initialEditSessionState, isEditingTitle: true },
        { type: "REQUEST_CLOSE", viaEscape: true }
      )
    ).toBe(initialEditSessionState)
  })
})

describe("useTicketEditSession", () => {
  function setup(overrides: Partial<UseTicketEditSessionOptions> = {}) {
    const options: UseTicketEditSessionOptions = {
      ticket,
      isSaving: false,
      saveError: null,
      editTicket: vi.fn().mockResolvedValue(ticket),
      clearSaveError: vi.fn(),
      onClose: vi.fn(),
      ...overrides,
    }
    return { options, ...renderHook(() => useTicketEditSession(options)) }
  }

  it("does not save or change status without a ticket", async () => {
    const { result, options } = setup({ ticket: null })

    await act(async () => {
      expect(await result.current.saveTitle("New")).toBe(false)
    })
    act(() => result.current.changeStatus("DONE"))

    expect(options.editTicket).not.toHaveBeenCalled()
  })

  it("ignores status changes to the current status", () => {
    const { result, options } = setup()

    act(() => result.current.changeStatus("TODO"))

    expect(options.editTicket).not.toHaveBeenCalled()
  })

  it("blocks edits, cancel prompts, status changes, and closing while saving", () => {
    const { result, options } = setup({ isSaving: true })

    act(() => {
      result.current.startEdit("title")
      result.current.requestCancelDescription()
      result.current.changeStatus("DONE")
    })

    expect(result.current.isEditingTitle).toBe(false)
    expect(result.current.pendingDiscard).toBeNull()
    expect(options.editTicket).not.toHaveBeenCalled()
    expect(result.current.requestClose(false)).toBe(false)
    expect(options.onClose).not.toHaveBeenCalled()
  })
})
