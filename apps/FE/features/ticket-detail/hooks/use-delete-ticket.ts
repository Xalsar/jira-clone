import { useCallback, useState } from "react"

import { toast } from "@/components/ui/toast"
import { ApiError } from "@/src/lib/api/fetcher"
import {
  deleteTicket as deleteTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"

const DELETE_TICKET_ERROR_MESSAGE = "Check your connection and try again."

export function useDeleteTicket() {
  const { mutate } = useGetTickets()
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const clearDeleteError = useCallback(() => {
    setDeleteError(null)
  }, [])

  async function deleteTicket(ticketId: string): Promise<boolean> {
    setIsDeleting(true)
    setDeleteError(null)

    try {
      try {
        await deleteTicketRequest(ticketId)
      } catch (error) {
        // Already gone (e.g. deleted in another tab): the outcome is the same.
        if (!(error instanceof ApiError && error.status === 404)) {
          throw error
        }
      }
      await mutate(
        (latestTickets) =>
          (latestTickets ?? []).filter((ticket) => ticket.id !== ticketId),
        { revalidate: false }
      )
      toast.add({
        type: "success",
        title: "Ticket deleted",
      })
      return true
    } catch {
      setDeleteError(DELETE_TICKET_ERROR_MESSAGE)
      return false
    } finally {
      setIsDeleting(false)
    }
  }

  return {
    deleteTicket,
    isDeleting,
    deleteError,
    clearDeleteError,
  }
}
