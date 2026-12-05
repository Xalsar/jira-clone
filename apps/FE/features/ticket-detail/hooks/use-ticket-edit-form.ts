import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type {
  Ticket,
  TicketStatus,
  UpdateTicket,
} from "@/src/lib/api/generated/model"

export const ticketEditFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title cannot be empty.")
    .max(200, "Title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or fewer."),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]),
})

export type TicketEditFormValues = z.infer<typeof ticketEditFormSchema>

/** What confirming the unsaved-changes warning does: leave edit mode, or close the dialog. */
export type DiscardIntent = "cancel" | "close"

function toFormValues(ticket: Ticket | null): TicketEditFormValues {
  return {
    title: ticket?.title ?? "",
    description: ticket?.description ?? "",
    status: ticket?.status ?? "TODO",
  }
}

/** Only the fields that differ from the saved ticket; an empty description becomes null. */
export function getTicketChanges(
  ticket: Ticket,
  values: TicketEditFormValues
): UpdateTicket {
  const changes: UpdateTicket = {}
  if (values.title !== ticket.title) {
    changes.title = values.title
  }
  const description = values.description.length > 0 ? values.description : null
  if (description !== ticket.description) {
    changes.description = description
  }
  if (values.status !== ticket.status) {
    changes.status = values.status
  }
  return changes
}

export interface UseTicketEditFormOptions {
  ticket: Ticket | null
  isSaving: boolean
  editTicket: (ticketId: string, input: UpdateTicket) => Promise<Ticket | null>
  clearSaveError: () => void
  onClose: () => void
}

export function useTicketEditForm({
  ticket,
  isSaving,
  editTicket,
  clearSaveError,
  onClose,
}: UseTicketEditFormOptions) {
  // Tracking the ticket id (not a boolean) means edit mode never leaks into
  // another ticket if the dialog's ticket changes or disappears.
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null)
  const [pendingDiscardState, setPendingDiscard] =
    useState<DiscardIntent | null>(null)
  const form = useForm<TicketEditFormValues>({
    resolver: zodResolver(ticketEditFormSchema),
    defaultValues: toFormValues(ticket),
  })

  const isEditing = ticket !== null && editingTicketId === ticket.id
  const pendingDiscard = isEditing ? pendingDiscardState : null
  const isDirty = form.formState.isDirty

  function exitEdit() {
    setEditingTicketId(null)
    setPendingDiscard(null)
    clearSaveError()
  }

  function startEdit() {
    if (!ticket || isSaving) {
      return
    }
    clearSaveError()
    form.reset(toFormValues(ticket))
    setPendingDiscard(null)
    setEditingTicketId(ticket.id)
  }

  function requestCancel() {
    if (isSaving) {
      return
    }
    if (isDirty) {
      setPendingDiscard((current) => current ?? "cancel")
      return
    }
    exitEdit()
  }

  function keepEditing() {
    setPendingDiscard(null)
    form.setFocus("title")
  }

  function confirmDiscard() {
    const intent = pendingDiscard
    exitEdit()
    if (intent === "close") {
      onClose()
    }
  }

  const submit = form.handleSubmit(async (values) => {
    if (!ticket || isSaving) {
      return
    }
    setPendingDiscard(null)
    const changes = getTicketChanges(ticket, values)
    if (Object.keys(changes).length === 0) {
      exitEdit()
      return
    }
    const updated = await editTicket(ticket.id, changes)
    if (updated) {
      exitEdit()
    }
  })

  /** View mode only: saves right away. In edit mode the status is part of the draft. */
  function changeStatus(status: TicketStatus) {
    if (!ticket || isSaving || isEditing || status === ticket.status) {
      return
    }
    clearSaveError()
    void editTicket(ticket.id, { status })
  }

  /**
   * Handles Escape, outside clicks and the X button.
   * Returns true when the dialog may close; false when the close must be cancelled.
   */
  function requestClose(viaEscape: boolean): boolean {
    if (isSaving) {
      return false
    }
    if (isEditing) {
      // Escape behaves like the Cancel button.
      if (viaEscape) {
        requestCancel()
        return false
      }
      if (isDirty) {
        setPendingDiscard("close")
        return false
      }
    }
    exitEdit()
    onClose()
    return true
  }

  return {
    form,
    isEditing,
    pendingDiscard,
    startEdit,
    requestCancel,
    keepEditing,
    confirmDiscard,
    submit,
    changeStatus,
    requestClose,
  }
}

export type TicketEditSession = ReturnType<typeof useTicketEditForm>
