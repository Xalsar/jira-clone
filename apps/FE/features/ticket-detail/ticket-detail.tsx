"use client"

import { useGetTickets } from "@/src/lib/api/generated/client"

import { TicketDetailDialog } from "./components/ticket-detail-dialog"
import { TicketLabelsField } from "./components/ticket-labels-field"
import { useDeleteTicket } from "./hooks/use-delete-ticket"
import { useEditTicket } from "./hooks/use-edit-ticket"
import { useTicketDeleteConfirm } from "./hooks/use-ticket-delete-confirm"
import { useTicketEditForm } from "./hooks/use-ticket-edit-form"
import { useTicketLabels } from "./hooks/use-ticket-labels"
import { useEditTicketStore } from "./store/edit-ticket-store"

export function TicketDetail() {
  const { data: tickets } = useGetTickets()
  const selectedTicketId = useEditTicketStore((state) => state.selectedTicketId)
  const closeDialog = useEditTicketStore((state) => state.close)
  const { editTicket, isSaving, saveError, clearSaveError } = useEditTicket()
  const { deleteTicket, isDeleting, deleteError, clearDeleteError } =
    useDeleteTicket()
  const isBusy = isSaving || isDeleting

  const selectedTicket =
    selectedTicketId !== null
      ? ((tickets ?? []).find((ticket) => ticket.id === selectedTicketId) ??
        null)
      : null

  const ticketLabels = useTicketLabels(selectedTicket)

  const deleteConfirm = useTicketDeleteConfirm({
    ticket: selectedTicket,
    isBusy,
    deleteTicket,
    clearDeleteError,
    onDeleted: closeDialog,
  })

  const editSession = useTicketEditForm({
    ticket: selectedTicket,
    isSaving: isBusy,
    editTicket,
    clearSaveError,
    onClose: () => {
      deleteConfirm.reset()
      closeDialog()
    },
  })

  return (
    <TicketDetailDialog
      ticket={selectedTicket}
      isSaving={isSaving}
      saveError={saveError}
      editSession={editSession}
      onClearSaveError={clearSaveError}
      isDeleting={isDeleting}
      deleteError={deleteError}
      deleteConfirm={deleteConfirm}
      labelsField={
        selectedTicket ? (
          <TicketLabelsField
            value={selectedTicket.labels}
            state={ticketLabels}
            disabled={isBusy}
          />
        ) : null
      }
    />
  )
}
