import type { ReactNode } from "react"

import { LabelBadge } from "@/components/label-badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { Ticket } from "@/src/lib/api/generated/model"

export interface TicketCardProps {
  ticket: Ticket
  isDragging?: boolean
  isOverlay?: boolean
  onSelect?: () => void
  dragHandle?: ReactNode
}

export function TicketCard({
  ticket,
  isDragging = false,
  isOverlay = false,
  onSelect,
  dragHandle,
}: TicketCardProps) {
  const headerContent = (
    <CardHeader className="min-w-0 flex-1">
      <CardTitle>{ticket.title}</CardTitle>
      {ticket.description ? (
        <CardDescription className="line-clamp-3 whitespace-pre-line">
          {ticket.description}
        </CardDescription>
      ) : null}
      {ticket.labels.length > 0 ? (
        <ul aria-label="Labels" className="mt-1 flex flex-wrap gap-1">
          {ticket.labels.map((label) => (
            <li key={label.id} className="max-w-full">
              <LabelBadge name={label.name} color={label.color} size="sm" />
            </li>
          ))}
        </ul>
      ) : null}
    </CardHeader>
  )

  return (
    <Card
      size="sm"
      className={cn(
        "transition-colors select-none",
        onSelect && "hover:ring-foreground/20",
        isDragging && "opacity-40",
        isOverlay && "cursor-grabbing shadow-md ring-2 ring-ring/40"
      )}
    >
      <div className="flex items-start gap-1">
        {onSelect ? (
          <button
            type="button"
            onClick={onSelect}
            className="min-w-0 flex-1 cursor-pointer rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {headerContent}
          </button>
        ) : (
          headerContent
        )}
        {dragHandle}
      </div>
    </Card>
  )
}
