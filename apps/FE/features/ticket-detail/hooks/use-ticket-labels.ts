import { useState } from "react"

import { toast } from "@/components/ui/toast"

import { useCreateLabel } from "@/features/labels/hooks/use-create-label"
import { useManageLabelsStore } from "@/features/labels/store/manage-labels-store"
import { isLabelNameTaken } from "@/lib/labels"
import { useGetLabels } from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useSetTicketLabels } from "./use-set-ticket-labels"

/**
 * State and actions for the ticket's Labels field: the picker's open state and
 * search text, toggling a label on or off, and creating a label from the
 * search text and adding it in one step.
 */
export function useTicketLabels(ticket: Ticket | null) {
  const { data: labels, isLoading } = useGetLabels()
  const { setTicketLabels } = useSetTicketLabels()
  const { createLabel, isCreating } = useCreateLabel()
  const openManageLabels = useManageLabelsStore((state) => state.open)
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [query, setQuery] = useState("")
  const ticketId = ticket?.id ?? null
  const [pickerTicketId, setPickerTicketId] = useState(ticketId)

  // A different ticket (or none) is shown: start with the picker closed.
  if (ticketId !== pickerTicketId) {
    setPickerTicketId(ticketId)
    setIsPickerOpen(false)
    setQuery("")
  }

  const selectedIds = ticket ? ticket.labels.map((label) => label.id) : []
  const trimmedQuery = query.trim()
  const canCreate =
    trimmedQuery.length > 0 && !isLabelNameTaken(labels ?? [], trimmedQuery)

  function changePickerOpen(open: boolean) {
    setIsPickerOpen(open)
    if (!open) {
      setQuery("")
    }
  }

  function toggleLabel(labelId: string) {
    if (!ticket) {
      return
    }
    const next = selectedIds.includes(labelId)
      ? selectedIds.filter((id) => id !== labelId)
      : [...selectedIds, labelId]
    void setTicketLabels(ticket.id, next)
  }

  async function createAndAdd() {
    if (!ticket || !canCreate) {
      return
    }
    const created = await createLabel({ name: trimmedQuery, color: "GRAY" })
    if (!created) {
      toast.add({
        type: "error",
        title: "Could not create label",
        description: "Please try again.",
      })
      return
    }
    setQuery("")
    await setTicketLabels(ticket.id, [...selectedIds, created.id], [created])
  }

  function manageLabels() {
    changePickerOpen(false)
    openManageLabels()
  }

  return {
    labels: labels ?? [],
    isLoading,
    selectedIds,
    isPickerOpen,
    query,
    canCreate,
    isCreating,
    changePickerOpen,
    changeQuery: setQuery,
    toggleLabel,
    createAndAdd,
    manageLabels,
  }
}

export type TicketLabelsState = ReturnType<typeof useTicketLabels>
