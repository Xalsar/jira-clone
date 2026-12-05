import { useState } from "react"

import type { Ticket } from "@/src/lib/api/generated/model"

export interface UseTicketDeleteConfirmOptions {
  ticket: Ticket | null
  /** True while any save or delete request is in flight. */
  isBusy: boolean
  deleteTicket: (ticketId: string) => Promise<boolean>
  clearDeleteError: () => void
  onDeleted: () => void
}

/** The "are you sure?" step in front of deleting the open ticket. */
export function useTicketDeleteConfirm({
  ticket,
  isBusy,
  deleteTicket,
  clearDeleteError,
  onDeleted,
}: UseTicketDeleteConfirmOptions) {
  // Keyed by ticket id so a pending confirmation never carries over to another ticket.
  const [confirmingTicketId, setConfirmingTicketId] = useState<string | null>(
    null
  )

  const isConfirming = ticket !== null && confirmingTicketId === ticket.id

  function requestDelete() {
    if (!ticket || isBusy) {
      return
    }
    clearDeleteError()
    setConfirmingTicketId(ticket.id)
  }

  function cancelDelete() {
    if (isBusy) {
      return
    }
    setConfirmingTicketId(null)
    clearDeleteError()
  }

  async function confirmDelete() {
    if (!ticket || isBusy) {
      return
    }
    const deleted = await deleteTicket(ticket.id)
    if (deleted) {
      setConfirmingTicketId(null)
      onDeleted()
    }
  }

  /** Drops any pending confirmation, e.g. when the dialog closes. */
  function reset() {
    setConfirmingTicketId(null)
    clearDeleteError()
  }

  return {
    isConfirming,
    requestDelete,
    cancelDelete,
    confirmDelete,
    reset,
  }
}

export type TicketDeleteConfirm = ReturnType<typeof useTicketDeleteConfirm>
