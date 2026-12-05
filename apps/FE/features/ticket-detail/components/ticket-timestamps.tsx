import { Separator } from "@/components/ui/separator"

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return TIMESTAMP_FORMATTER.format(date)
}

export interface TicketTimestampsProps {
  createdAt: string
  updatedAt: string
}

export function TicketTimestamps({
  createdAt,
  updatedAt,
}: TicketTimestampsProps) {
  return (
    <div className="flex flex-col gap-3">
      <Separator />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Created {formatTimestamp(createdAt)}</span>
        <span>Updated {formatTimestamp(updatedAt)}</span>
      </div>
    </div>
  )
}
