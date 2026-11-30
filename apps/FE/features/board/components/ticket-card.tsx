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
}

export function TicketCard({
  ticket,
  isDragging = false,
  isOverlay = false,
}: TicketCardProps) {
  return (
    <Card
      size="sm"
      className={cn(
        "select-none",
        isDragging && "opacity-40",
        isOverlay && "cursor-grabbing shadow-md ring-2 ring-ring/40"
      )}
    >
      <CardHeader>
        <CardTitle>{ticket.title}</CardTitle>
        {ticket.description ? (
          <CardDescription>{ticket.description}</CardDescription>
        ) : null}
      </CardHeader>
    </Card>
  )
}
