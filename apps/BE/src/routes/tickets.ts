import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi"

import {
  ErrorResponseSchema,
  MoveTicketSchema,
  TicketIdParamsSchema,
  TicketSchema,
} from "../schemas/ticket.js"
import { listTickets, moveTicket } from "../services/ticketService.js"

export const ticketsRouter = new OpenAPIHono()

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
    401: {
      description: "Unauthorized",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
})

ticketsRouter.openapi(listTicketsRoute, async (c) => {
  const tickets = await listTickets()
  return c.json(tickets, 200)
})

const moveTicketRoute = createRoute({
  method: "patch",
  path: "/{id}/move",
  operationId: "moveTicket",
  request: {
    params: TicketIdParamsSchema,
    body: {
      required: true,
      content: {
        "application/json": {
          schema: MoveTicketSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Moved ticket",
      content: {
        "application/json": {
          schema: TicketSchema,
        },
      },
    },
    401: {
      description: "Unauthorized",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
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

ticketsRouter.openapi(moveTicketRoute, async (c) => {
  const { id } = c.req.valid("param")
  const payload = c.req.valid("json")

  const ticket = await moveTicket(id, payload)
  if (!ticket) {
    return c.json({ error: "Ticket not found" }, 404)
  }

  return c.json(ticket, 200)
})
