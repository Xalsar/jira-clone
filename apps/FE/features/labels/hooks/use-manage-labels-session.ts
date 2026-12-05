import { useState } from "react"

import { isLabelNameTaken } from "@/lib/labels"
import { useGetLabels } from "@/src/lib/api/generated/client"
import type { LabelWithUsage } from "@/src/lib/api/generated/model"

import { useCreateLabel } from "./use-create-label"
import { useDeleteLabel } from "./use-delete-label"
import { EMPTY_LABEL_FORM, useLabelForm } from "./use-label-form"
import { useUpdateLabel } from "./use-update-label"

/**
 * Everything the Manage labels dialog does: the create form, the one row that
 * may be in edit mode, and the one row that may be awaiting delete
 * confirmation. The form schema rejects blank / too-long names; a name that is
 * already taken becomes a field error here, so the common mistakes need no
 * round-trip. The API's 409 still covers races (shown as the server error).
 */
export function useManageLabelsSession() {
  const { data: labels } = useGetLabels()
  const { createLabel, isCreating, createError, clearCreateError } =
    useCreateLabel()
  const { updateLabel, isUpdating, updateError, clearUpdateError } =
    useUpdateLabel()
  const { deleteLabel, isDeleting, deleteError, clearDeleteError } =
    useDeleteLabel()

  const createForm = useLabelForm()
  const editForm = useLabelForm()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null
  )

  function takenMessage(name: string, exceptId?: string): string | null {
    return isLabelNameTaken(labels ?? [], name, exceptId)
      ? `A label called “${name}” already exists.`
      : null
  }

  const submitCreate = createForm.handleSubmit(async (values) => {
    const taken = takenMessage(values.name)
    if (taken) {
      createForm.setError("name", { type: "validate", message: taken })
      return
    }
    const created = await createLabel(values)
    if (created) {
      createForm.reset(EMPTY_LABEL_FORM)
    }
  })

  function startEdit(label: LabelWithUsage) {
    setConfirmingDeleteId(null)
    clearDeleteError()
    clearUpdateError()
    editForm.reset({ name: label.name, color: label.color })
    setEditingId(label.id)
  }

  function cancelEdit() {
    setEditingId(null)
    clearUpdateError()
  }

  const submitEdit = editForm.handleSubmit(async (values) => {
    if (editingId === null) {
      return
    }
    const taken = takenMessage(values.name, editingId)
    if (taken) {
      editForm.setError("name", { type: "validate", message: taken })
      return
    }
    const updated = await updateLabel(editingId, values)
    if (updated) {
      setEditingId(null)
    }
  })

  function requestDelete(labelId: string) {
    cancelEdit()
    clearDeleteError()
    setConfirmingDeleteId(labelId)
  }

  function cancelDelete() {
    setConfirmingDeleteId(null)
    clearDeleteError()
  }

  async function confirmDelete() {
    if (confirmingDeleteId === null) {
      return
    }
    const deleted = await deleteLabel(confirmingDeleteId)
    if (deleted) {
      setConfirmingDeleteId(null)
    }
  }

  /** Back to a clean slate, e.g. when the dialog closes. */
  function reset() {
    createForm.reset(EMPTY_LABEL_FORM)
    clearCreateError()
    cancelEdit()
    cancelDelete()
  }

  return {
    create: {
      form: createForm,
      serverError: createError,
      isSubmitting: isCreating,
      clearServerError: clearCreateError,
      submit: submitCreate,
    },
    edit: {
      labelId: editingId,
      form: editForm,
      serverError: updateError,
      isSubmitting: isUpdating,
      clearServerError: clearUpdateError,
      start: startEdit,
      cancel: cancelEdit,
      submit: submitEdit,
    },
    remove: {
      labelId: confirmingDeleteId,
      error: deleteError,
      isDeleting,
      request: requestDelete,
      cancel: cancelDelete,
      confirm: confirmDelete,
    },
    isBusy: isCreating || isUpdating || isDeleting,
    reset,
  }
}

export type ManageLabelsSession = ReturnType<typeof useManageLabelsSession>
