import { useCallback, useState } from "react"

import { toast } from "@/components/ui/toast"
import { getApiErrorMessage } from "@/lib/api-error"
import { sortLabelsByName } from "@/lib/labels"
import {
  createLabel as createLabelRequest,
  useGetLabels,
} from "@/src/lib/api/generated/client"
import type { CreateLabel, LabelWithUsage } from "@/src/lib/api/generated/model"

const CREATE_LABEL_ERROR_MESSAGE = "Check your connection and try again."

export function useCreateLabel() {
  const { mutate } = useGetLabels()
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const clearCreateError = useCallback(() => {
    setCreateError(null)
  }, [])

  async function createLabel(
    input: CreateLabel
  ): Promise<LabelWithUsage | null> {
    setIsCreating(true)
    setCreateError(null)

    try {
      const created = await createLabelRequest(input)
      await mutate(
        (latestLabels) => sortLabelsByName([...(latestLabels ?? []), created]),
        { revalidate: false }
      )
      toast.add({ type: "success", title: `Label “${created.name}” created` })
      return created
    } catch (error) {
      setCreateError(getApiErrorMessage(error, CREATE_LABEL_ERROR_MESSAGE))
      return null
    } finally {
      setIsCreating(false)
    }
  }

  return { createLabel, isCreating, createError, clearCreateError }
}
