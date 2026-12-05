import { useCallback, useState } from "react"

import { toast } from "@/components/ui/toast"
import { removeLabelFromTickets } from "@/lib/labels"
import { ApiError } from "@/src/lib/api/fetcher"
import {
  deleteLabel as deleteLabelRequest,
  useGetLabels,
  useGetTickets,
} from "@/src/lib/api/generated/client"

const DELETE_LABEL_ERROR_MESSAGE = "Check your connection and try again."

export function useDeleteLabel() {
  const { mutate: mutateLabels } = useGetLabels()
  const { mutate: mutateTickets } = useGetTickets()
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const clearDeleteError = useCallback(() => {
    setDeleteError(null)
  }, [])

  async function deleteLabel(labelId: string): Promise<boolean> {
    setIsDeleting(true)
    setDeleteError(null)

    try {
      try {
        await deleteLabelRequest(labelId)
      } catch (error) {
        // Already gone (e.g. deleted in another tab): the outcome is the same.
        if (!(error instanceof ApiError && error.status === 404)) {
          throw error
        }
      }
      await mutateLabels(
        (latestLabels) =>
          (latestLabels ?? []).filter((label) => label.id !== labelId),
        { revalidate: false }
      )
      await mutateTickets(
        (latestTickets) => removeLabelFromTickets(latestTickets ?? [], labelId),
        { revalidate: false }
      )
      toast.add({ type: "success", title: "Label deleted" })
      return true
    } catch {
      setDeleteError(DELETE_LABEL_ERROR_MESSAGE)
      return false
    } finally {
      setIsDeleting(false)
    }
  }

  return { deleteLabel, isDeleting, deleteError, clearDeleteError }
}
