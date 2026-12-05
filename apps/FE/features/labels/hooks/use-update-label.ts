import { useCallback, useState } from "react"

import { toast } from "@/components/ui/toast"
import { getApiErrorMessage } from "@/lib/api-error"
import { replaceLabelOnTickets, sortLabelsByName } from "@/lib/labels"
import {
  updateLabel as updateLabelRequest,
  useGetLabels,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { LabelWithUsage, UpdateLabel } from "@/src/lib/api/generated/model"

const UPDATE_LABEL_ERROR_MESSAGE = "Check your connection and try again."

export function useUpdateLabel() {
  const { mutate: mutateLabels } = useGetLabels()
  const { mutate: mutateTickets } = useGetTickets()
  const [isUpdating, setIsUpdating] = useState(false)
  const [updateError, setUpdateError] = useState<string | null>(null)

  const clearUpdateError = useCallback(() => {
    setUpdateError(null)
  }, [])

  async function updateLabel(
    labelId: string,
    input: UpdateLabel
  ): Promise<LabelWithUsage | null> {
    setIsUpdating(true)
    setUpdateError(null)

    try {
      const updated = await updateLabelRequest(labelId, input)
      await mutateLabels(
        (latestLabels) =>
          sortLabelsByName(
            (latestLabels ?? []).map((label) =>
              label.id === labelId ? updated : label
            )
          ),
        { revalidate: false }
      )
      // Tickets embed their labels: show the new name/color on the board too.
      await mutateTickets(
        (latestTickets) => replaceLabelOnTickets(latestTickets ?? [], updated),
        { revalidate: false }
      )
      toast.add({ type: "success", title: "Label updated" })
      return updated
    } catch (error) {
      setUpdateError(getApiErrorMessage(error, UPDATE_LABEL_ERROR_MESSAGE))
      return null
    } finally {
      setIsUpdating(false)
    }
  }

  return { updateLabel, isUpdating, updateError, clearUpdateError }
}
