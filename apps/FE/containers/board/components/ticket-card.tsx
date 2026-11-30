import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Ticket } from "@/src/lib/api/generated/model"

interface TicketCardProps {
  ticket: Ticket
}

export function TicketCard({ ticket }: TicketCardProps) {
  return (
    <Card size="sm" className="shadow-xs">
      <CardHeader>
        <CardTitle className="text-sm leading-snug font-medium text-card-foreground">
          {ticket.title}
        </CardTitle>
      </CardHeader>
      {ticket.description ? (
        <CardContent>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {ticket.description}
          </p>
        </CardContent>
      ) : null}
    </Card>
  )
}
