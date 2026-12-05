"use client"

import { useGetLabels } from "@/src/lib/api/generated/client"

import { ManageLabelsDialog } from "./components/manage-labels-dialog"
import { useManageLabelsSession } from "./hooks/use-manage-labels-session"
import { useManageLabelsStore } from "./store/manage-labels-store"

export function ManageLabels() {
  const isOpen = useManageLabelsStore((state) => state.isOpen)
  const close = useManageLabelsStore((state) => state.close)
  const { data: labels, error, isLoading, mutate } = useGetLabels()
  const session = useManageLabelsSession()

  return (
    <ManageLabelsDialog
      open={isOpen}
      isLoading={isLoading}
      isError={Boolean(error)}
      labels={labels ?? []}
      session={session}
      onRetry={() => {
        void mutate()
      }}
      onClose={() => {
        session.reset()
        close()
      }}
    />
  )
}
