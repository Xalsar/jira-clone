import { AlertCircle, Tags } from "lucide-react"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import type { LabelWithUsage } from "@/src/lib/api/generated/model"

import type { ManageLabelsSession } from "../hooks/use-manage-labels-session"
import { LabelRow } from "./label-row"

export interface LabelListProps {
  isLoading: boolean
  isError: boolean
  labels: LabelWithUsage[]
  session: ManageLabelsSession
  onRetry: () => void
}

export function LabelList({
  isLoading,
  isError,
  labels,
  session,
  onRetry,
}: LabelListProps) {
  if (isLoading) {
    return (
      <div aria-label="Loading labels" className="flex flex-col gap-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    )
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertTitle>Could not load labels</AlertTitle>
        <AlertDescription>
          Check your connection and try again.
        </AlertDescription>
        <AlertAction>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </AlertAction>
      </Alert>
    )
  }

  if (labels.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Tags aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No labels yet</EmptyTitle>
          <EmptyDescription>
            Create one above, then add it to tickets from their detail view.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ul
      aria-label="Labels"
      className="divide-y overflow-hidden rounded-lg border"
    >
      {labels.map((label) => (
        <li key={label.id}>
          <LabelRow
            label={label}
            edit={session.edit}
            remove={session.remove}
            isBusy={session.isBusy}
          />
        </li>
      ))}
    </ul>
  )
}
