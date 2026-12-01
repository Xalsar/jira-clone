import { toast } from "@/components/ui/toast"
import {
  moveTicket as moveTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { TicketStatus } from "@/src/lib/api/generated/model"

import { applyTicketMove, sortTickets } from "../lib/ticket-order"

export function useMoveTicket() {
  const { data: tickets, mutate } = useGetTickets()

  async function moveTicket(
    ticketId: string,
    nextStatus: TicketStatus,
    nextPosition: string
  ) {
    const currentTickets = tickets ?? []
    const target = currentTickets.find((ticket) => ticket.id === ticketId)
    if (
      !target ||
      (target.status === nextStatus && target.position === nextPosition)
    ) {
      return
    }

    const optimisticTickets = applyTicketMove(
      currentTickets,
      ticketId,
      nextStatus,
      nextPosition
    )

    try {
      await mutate(
        async (latestTickets) => {
          const updated = await moveTicketRequest(ticketId, {
            status: nextStatus,
            position: nextPosition,
          })
          return sortTickets(
            (latestTickets ?? currentTickets).map((ticket) =>
              ticket.id === ticketId ? updated : ticket
            )
          )
        },
        {
          optimisticData: optimisticTickets,
          rollbackOnError: true,
          populateCache: true,
          revalidate: false,
        }
      )
    } catch {
      toast.add({
        type: "error",
        title: "Could not move ticket",
        description: "Your change was reverted. Please try again.",
      })
    }
  }

  return { moveTicket }
}
