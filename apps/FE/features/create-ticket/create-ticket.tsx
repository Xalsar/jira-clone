"use client"

import { useCallback } from "react"

import { useEditTicketStore } from "@/features/ticket-detail/store/edit-ticket-store"
import type { CreateTicket as CreateTicketInput } from "@/src/lib/api/generated/model"

import { CreateTicketDialog } from "./components/create-ticket-dialog"
import { useCreateTicket } from "./hooks/use-create-ticket"
import { useCreateTicketShortcut } from "./hooks/use-create-ticket-shortcut"
import { useCreateTicketStore } from "./store/create-ticket-store"

export function CreateTicket() {
  const isOpen = useCreateTicketStore((state) => state.isOpen)
  const defaultStatus = useCreateTicketStore((state) => state.defaultStatus)
  const openDialog = useCreateTicketStore((state) => state.open)
  const closeDialog = useCreateTicketStore((state) => state.close)
  const isTicketDetailOpen = useEditTicketStore(
    (state) => state.selectedTicketId !== null
  )

  const { createTicket, isSubmitting, submitError, clearSubmitError } =
    useCreateTicket()

  const handleShortcutTrigger = useCallback(() => {
    clearSubmitError()
    openDialog("TODO")
  }, [clearSubmitError, openDialog])

  useCreateTicketShortcut(!isOpen && !isTicketDetailOpen, handleShortcutTrigger)

  async function handleSubmit(input: CreateTicketInput) {
    const created = await createTicket(input)
    if (created) {
      closeDialog()
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      clearSubmitError()
      closeDialog()
    }
  }

  return (
    <CreateTicketDialog
      open={isOpen}
      defaultStatus={defaultStatus}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onOpenChange={handleOpenChange}
      onSubmit={handleSubmit}
      onClearSubmitError={clearSubmitError}
    />
  )
}
