"use client"

import { Tags } from "lucide-react"

import { Button } from "@/components/ui/button"
import { authClient } from "@/src/lib/auth-client"

import { useManageLabelsStore } from "./manage-labels-store"

export function ManageLabelsTrigger() {
  const { data } = authClient.useSession()
  const open = useManageLabelsStore((state) => state.open)

  if (!data?.session) {
    return null
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={open}>
      <Tags data-icon="inline-start" aria-hidden="true" />
      Labels
    </Button>
  )
}
