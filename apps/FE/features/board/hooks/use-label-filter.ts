import { useState } from "react"

import { useGetLabels } from "@/src/lib/api/generated/client"

/** Which labels the board is filtered by; ids of deleted labels drop out. */
export function useLabelFilter() {
  const { data: labels } = useGetLabels()
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const activeIds = labels
    ? selectedIds.filter((id) => labels.some((label) => label.id === id))
    : selectedIds

  return {
    labels: labels ?? [],
    selectedIds: activeIds,
    setSelectedIds,
    clear: () => setSelectedIds([]),
  }
}
