import { toast } from "@/components/ui/toast"
import { sortLabelsByName } from "@/lib/labels"
import {
  setTicketLabels as setTicketLabelsRequest,
  useGetLabels,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Label } from "@/src/lib/api/generated/model"

/**
 * Replaces a ticket's labels optimistically: the badges change at once and
 * roll back (with a toast) if the request fails. Label usage counts are
 * refreshed afterwards.
 */
export function useSetTicketLabels() {
  const { data: tickets, mutate: mutateTickets } = useGetTickets()
  const { data: labels, mutate: mutateLabels } = useGetLabels()

  async function setTicketLabels(
    ticketId: string,
    labelIds: string[],
    /** Labels not yet in the labels cache, e.g. one created a moment ago. */
    extraLabels: Label[] = []
  ): Promise<boolean> {
    const currentTickets = tickets ?? []
    const known = new Map<string, Label>()
    for (const label of [...(labels ?? []), ...extraLabels]) {
      known.set(label.id, {
        id: label.id,
        name: label.name,
        color: label.color,
      })
    }
    const optimisticLabels = sortLabelsByName(
      labelIds.flatMap((id) => {
        const label = known.get(id)
        return label ? [label] : []
      })
    )

    try {
      await mutateTickets(
        async (latestTickets) => {
          const updated = await setTicketLabelsRequest(ticketId, { labelIds })
          return (latestTickets ?? currentTickets).map((ticket) =>
            ticket.id === ticketId ? updated : ticket
          )
        },
        {
          optimisticData: currentTickets.map((ticket) =>
            ticket.id === ticketId
              ? { ...ticket, labels: optimisticLabels }
              : ticket
          ),
          rollbackOnError: true,
          populateCache: true,
          revalidate: false,
        }
      )
      void mutateLabels()
      return true
    } catch {
      toast.add({
        type: "error",
        title: "Could not update labels",
        description: "Your change was reverted. Please try again.",
      })
      return false
    }
  }

  return { setTicketLabels }
}
