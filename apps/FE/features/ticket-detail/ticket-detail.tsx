"use client"

import { useGetTickets } from "@/src/lib/api/generated/client"

import { TicketDetailDialog } from "./components/ticket-detail-dialog"
import { useEditTicket } from "./hooks/use-edit-ticket"
import { useTicketEditSession } from "./hooks/use-ticket-edit-session"
import { useEditTicketStore } from "./store/edit-ticket-store"

export function TicketDetail() {
  const { data: tickets } = useGetTickets()
  const selectedTicketId = useEditTicketStore((state) => state.selectedTicketId)
  const closeDialog = useEditTicketStore((state) => state.close)
  const { editTicket, isSaving, saveError, clearSaveError } = useEditTicket()

  const selectedTicket =
    selectedTicketId !== null
      ? ((tickets ?? []).find((ticket) => ticket.id === selectedTicketId) ??
        null)
      : null

  function handleClose() {
    clearSaveError()
    closeDialog()
  }

  const editSession = useTicketEditSession({
    ticket: selectedTicket,
    isSaving,
    saveError,
    editTicket,
    clearSaveError,
    onClose: handleClose,
  })

  return (
    <TicketDetailDialog
      ticket={selectedTicket}
      isSaving={isSaving}
      saveError={saveError}
      editSession={editSession}
    />
  )
}
