import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi"

import {
  ErrorResponseSchema,
  TicketIdParamsSchema,
  TicketSchema,
  UpdateTicketStatusSchema,
} from "../schemas/ticket.js"
import { listTickets, updateTicketStatus } from "../services/ticketService.js"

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

const updateTicketStatusRoute = createRoute({
  method: "patch",
  path: "/{id}/status",
  operationId: "updateTicketStatus",
  request: {
    params: TicketIdParamsSchema,
    body: {
      required: true,
      content: {
        "application/json": {
          schema: UpdateTicketStatusSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Updated ticket",
      content: {
        "application/json": {
          schema: TicketSchema,
        },
      },
    },
    404: {
      description: "Ticket not found",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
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

ticketsRouter.openapi(updateTicketStatusRoute, async (c) => {
  const { id } = c.req.valid("param")
  const { status } = c.req.valid("json")

  const ticket = await updateTicketStatus(id, status)
  if (!ticket) {
    return c.json({ error: "Ticket not found" }, 404)
  }

  return c.json(ticket, 200)
})
