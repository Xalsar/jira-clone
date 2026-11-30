import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Ticket } from "@/src/lib/api/generated/model"

interface TicketCardProps {
  ticket: Ticket
}

export function TicketCard({ ticket }: TicketCardProps) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{ticket.title}</CardTitle>
        {ticket.description ? (
          <CardDescription>{ticket.description}</CardDescription>
        ) : null}
      </CardHeader>
    </Card>
  )
}
