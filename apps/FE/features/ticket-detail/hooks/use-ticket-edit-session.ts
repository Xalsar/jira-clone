import { useReducer, useRef } from "react"

import type {
  Ticket,
  TicketStatus,
  UpdateTicket,
} from "@/src/lib/api/generated/model"

export type EditableField = "title" | "description"

/** What to do if the user confirms "Discard" in the unsaved-changes warning. */
export type DiscardIntent = "close" | "cancel-description"

export interface EditSessionState {
  /** Title and description are edited independently, like in Jira. */
  isEditingTitle: boolean
  isEditingDescription: boolean
  /** The description draft differs from the saved description. */
  isDescriptionDirty: boolean
  /** Non-null while the unsaved-changes warning is shown. */
  pendingDiscard: DiscardIntent | null
}

export type EditSessionAction =
  | { type: "START_EDIT"; field: EditableField }
  | { type: "CANCEL_EDIT"; field: EditableField }
  | { type: "REQUEST_CANCEL_DESCRIPTION" }
  | { type: "DESCRIPTION_CHANGED"; isDirty: boolean }
  | { type: "KEEP_EDITING" }
  | { type: "CONFIRM_DISCARD" }
  | { type: "SAVE_STARTED" }
  | { type: "SAVED"; field: EditableField }
  | { type: "REQUEST_CLOSE"; viaEscape: boolean }

export type CloseOutcome = "prompt-discard" | "exit-edit" | "close"

export const initialEditSessionState: EditSessionState = {
  isEditingTitle: false,
  isEditingDescription: false,
  isDescriptionDirty: false,
  pendingDiscard: null,
}

export function hasUnsavedDescription(state: EditSessionState): boolean {
  return state.isEditingDescription && state.isDescriptionDirty
}

/** Ends one field's edit, leaving the other editor untouched. */
function stopEditing(
  state: EditSessionState,
  field: EditableField
): EditSessionState {
  if (field === "title") {
    return { ...state, isEditingTitle: false }
  }
  return {
    ...state,
    isEditingDescription: false,
    isDescriptionDirty: false,
    pendingDiscard: null,
  }
}

/**
 * What a close request (Escape, outside click, X button) should do:
 * - an unsaved description blocks the close and asks first;
 * - otherwise the first Escape only leaves edit mode, the next one closes;
 * - anything else closes.
 */
export function getCloseOutcome(
  state: EditSessionState,
  viaEscape: boolean
): CloseOutcome {
  if (hasUnsavedDescription(state)) {
    return "prompt-discard"
  }
  if (viaEscape && (state.isEditingTitle || state.isEditingDescription)) {
    return "exit-edit"
  }
  return "close"
}

export function editSessionReducer(
  state: EditSessionState,
  action: EditSessionAction
): EditSessionState {
  switch (action.type) {
    case "START_EDIT":
      if (action.field === "title") {
        return { ...state, isEditingTitle: true, pendingDiscard: null }
      }
      return { ...state, isEditingDescription: true, pendingDiscard: null }

    case "CANCEL_EDIT":
    case "SAVED":
      return stopEditing(state, action.field)

    case "REQUEST_CANCEL_DESCRIPTION":
      return { ...state, pendingDiscard: "cancel-description" }

    case "DESCRIPTION_CHANGED":
      // Typing again means the user chose to keep editing.
      return {
        ...state,
        isDescriptionDirty: action.isDirty,
        pendingDiscard: null,
      }

    case "KEEP_EDITING":
    case "SAVE_STARTED":
      return { ...state, pendingDiscard: null }

    case "CONFIRM_DISCARD":
      // "Discard & close" ends everything; "Discard changes" only drops the
      // description draft and leaves an open title editor alone.
      return state.pendingDiscard === "close"
        ? initialEditSessionState
        : stopEditing(state, "description")

    case "REQUEST_CLOSE": {
      // Nothing unsaved: leaving edit mode and closing both reset everything.
      if (!hasUnsavedDescription(state)) {
        return initialEditSessionState
      }
      // X button or outside click: discarding should also close the dialog.
      if (!action.viaEscape) {
        return { ...state, pendingDiscard: "close" }
      }
      // Escape with a warning already showing: keep it as is.
      if (state.pendingDiscard) {
        return state
      }
      // Escape without a warning: offer to drop just the draft.
      return { ...state, pendingDiscard: "cancel-description" }
    }
  }
}

export interface UseTicketEditSessionOptions {
  ticket: Ticket | null
  isSaving: boolean
  saveError: string | null
  editTicket: (ticketId: string, input: UpdateTicket) => Promise<Ticket | null>
  clearSaveError: () => void
  onClose: () => void
}

export function useTicketEditSession({
  ticket,
  isSaving,
  saveError,
  editTicket,
  clearSaveError,
  onClose,
}: UseTicketEditSessionOptions) {
  const [state, dispatch] = useReducer(
    editSessionReducer,
    initialEditSessionState
  )
  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null)

  function clearError() {
    if (saveError) {
      clearSaveError()
    }
  }

  function startEdit(field: EditableField) {
    if (isSaving) {
      return
    }
    clearError()
    dispatch({ type: "START_EDIT", field })
  }

  function cancelEdit(field: EditableField) {
    dispatch({ type: "CANCEL_EDIT", field })
    clearError()
  }

  function requestCancelDescription() {
    if (isSaving) {
      return
    }
    dispatch({ type: "REQUEST_CANCEL_DESCRIPTION" })
  }

  function setDescriptionDirty(isDirty: boolean) {
    dispatch({ type: "DESCRIPTION_CHANGED", isDirty })
  }

  function keepEditing() {
    dispatch({ type: "KEEP_EDITING" })
    descriptionTextareaRef.current?.focus()
  }

  function confirmDiscard() {
    const intent = state.pendingDiscard
    dispatch({ type: "CONFIRM_DISCARD" })
    clearError()
    if (intent === "close") {
      onClose()
    }
  }

  async function save(
    field: EditableField,
    input: UpdateTicket
  ): Promise<boolean> {
    if (!ticket) {
      return false
    }
    dispatch({ type: "SAVE_STARTED" })
    const updated = await editTicket(ticket.id, input)
    if (!updated) {
      return false
    }
    dispatch({ type: "SAVED", field })
    return true
  }

  function changeStatus(status: TicketStatus) {
    if (!ticket || isSaving || status === ticket.status) {
      return
    }
    clearError()
    void editTicket(ticket.id, { status })
  }

  /** Returns true when the dialog may close; false when the close must be cancelled. */
  function requestClose(viaEscape: boolean): boolean {
    if (isSaving) {
      return false
    }
    const outcome = getCloseOutcome(state, viaEscape)
    dispatch({ type: "REQUEST_CLOSE", viaEscape })
    if (outcome === "prompt-discard") {
      return false
    }
    clearError()
    if (outcome === "exit-edit") {
      return false
    }
    onClose()
    return true
  }

  return {
    ...state,
    descriptionTextareaRef,
    clearError,
    startEdit,
    cancelEdit,
    requestCancelDescription,
    setDescriptionDirty,
    keepEditing,
    confirmDiscard,
    saveTitle: (title: string) => save("title", { title }),
    saveDescription: (description: string | null) =>
      save("description", { description }),
    changeStatus,
    requestClose,
  }
}

export type TicketEditSession = ReturnType<typeof useTicketEditSession>
