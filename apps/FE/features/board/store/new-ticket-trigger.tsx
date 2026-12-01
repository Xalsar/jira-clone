"use client"

import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { authClient } from "@/src/lib/auth-client"

import { useCreateTicketStore } from "./create-ticket-store"

export function NewTicketTrigger() {
  const { data } = authClient.useSession()
  const open = useCreateTicketStore((state) => state.open)

  if (!data?.session) {
    return null
  }

  return (
    <Button
      type="button"
      size="sm"
      aria-keyshortcuts="c"
      title="New ticket (C)"
      onClick={() => open("TODO")}
    >
      <Plus data-icon="inline-start" aria-hidden="true" />
      New ticket
    </Button>
  )
}
