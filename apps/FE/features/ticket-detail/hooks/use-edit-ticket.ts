import { useCallback, useState } from "react"

import { toast } from "@/components/ui/toast"
import {
  updateTicket as updateTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket, UpdateTicket } from "@/src/lib/api/generated/model"

import { sortTickets } from "@/lib/ticket-order"

const EDIT_TICKET_ERROR_MESSAGE =
  "Check your connection and try again. Your draft is still here."

export function useEditTicket() {
  const { mutate } = useGetTickets()
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const clearSaveError = useCallback(() => {
    setSaveError(null)
  }, [])

  async function editTicket(
    ticketId: string,
    input: UpdateTicket
  ): Promise<Ticket | null> {
    setIsSaving(true)
    setSaveError(null)

    try {
      const updated = await updateTicketRequest(ticketId, input)
      await mutate(
        (latestTickets) =>
          sortTickets(
            (latestTickets ?? []).map((ticket) =>
              ticket.id === ticketId ? updated : ticket
            )
          ),
        { revalidate: false }
      )
      toast.add({
        type: "success",
        title: "Ticket updated",
      })
      return updated
    } catch {
      setSaveError(EDIT_TICKET_ERROR_MESSAGE)
      return null
    } finally {
      setIsSaving(false)
    }
  }

  return {
    editTicket,
    isSaving,
    saveError,
    clearSaveError,
  }
}
