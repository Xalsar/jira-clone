import { useCallback, useState } from "react"

import { toast } from "@/components/ui/toast"
import {
  createTicket as createTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { CreateTicket, Ticket } from "@/src/lib/api/generated/model"

import { getColumnLabel } from "../lib/board-columns"
import { sortTickets } from "../lib/ticket-order"

const CREATE_TICKET_ERROR_MESSAGE =
  "Check your connection and try again. Your draft is still here."

export function useCreateTicket() {
  const { mutate } = useGetTickets()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const clearSubmitError = useCallback(() => {
    setSubmitError(null)
  }, [])

  async function createTicket(input: CreateTicket): Promise<Ticket | null> {
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const created = await createTicketRequest(input)
      await mutate(
        (latestTickets) => sortTickets([...(latestTickets ?? []), created]),
        { revalidate: false }
      )
      toast.add({
        type: "success",
        title: "Ticket created",
        description: `Added to ${getColumnLabel(created.status)}`,
      })
      return created
    } catch {
      setSubmitError(CREATE_TICKET_ERROR_MESSAGE)
      return null
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    createTicket,
    isSubmitting,
    submitError,
    clearSubmitError,
  }
}
