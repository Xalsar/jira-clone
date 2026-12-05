"use client"

import { useGetTickets } from "@/src/lib/api/generated/client"

import { TicketDetailDialog } from "./components/ticket-detail-dialog"
import { useEditTicket } from "./hooks/use-edit-ticket"
import { useTicketEditForm } from "./hooks/use-ticket-edit-form"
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

  const editSession = useTicketEditForm({
    ticket: selectedTicket,
    isSaving,
    editTicket,
    clearSaveError,
    onClose: closeDialog,
  })

  return (
    <TicketDetailDialog
      ticket={selectedTicket}
      isSaving={isSaving}
      saveError={saveError}
      editSession={editSession}
      onClearSaveError={clearSaveError}
    />
  )
}
