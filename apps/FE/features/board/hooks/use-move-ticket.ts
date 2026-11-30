import { toast } from "@/components/ui/toast"
import {
  updateTicketStatus,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { TicketStatus } from "@/src/lib/api/generated/model"

export function useMoveTicket() {
  const { data: tickets, mutate } = useGetTickets()

  async function moveTicket(ticketId: string, nextStatus: TicketStatus) {
    const currentTickets = tickets ?? []
    const target = currentTickets.find((ticket) => ticket.id === ticketId)
    if (!target || target.status === nextStatus) {
      return
    }

    const optimisticTickets = currentTickets.map((ticket) =>
      ticket.id === ticketId ? { ...ticket, status: nextStatus } : ticket
    )

    try {
      await mutate(
        async (latestTickets) => {
          const updated = await updateTicketStatus(ticketId, {
            status: nextStatus,
          })
          return (latestTickets ?? currentTickets).map((ticket) =>
            ticket.id === ticketId ? updated : ticket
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
