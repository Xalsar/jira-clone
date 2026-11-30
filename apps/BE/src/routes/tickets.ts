import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi"

import { TicketSchema } from "../schemas/ticket.js"
import { listTickets } from "../services/ticketService.js"

const listTicketsRoute = createRoute({
  method: "get",
  path: "/",
  operationId: "getTickets",
  responses: {
    200: {
      description: "List of tickets",
      content: {
        "application/json": {
          schema: z.array(TicketSchema),
        },
      },
    },
  },
})

export const ticketsRouter = new OpenAPIHono()

ticketsRouter.openapi(listTicketsRoute, async (c) => {
  const tickets = await listTickets()
  return c.json(tickets, 200)
})
