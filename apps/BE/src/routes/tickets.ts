import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi"

import { SetTicketLabelsSchema } from "../schemas/label.js"

import {
  CreateTicketSchema,
  ErrorResponseSchema,
  MoveTicketSchema,
  TicketIdParamsSchema,
  TicketSchema,
  UpdateTicketSchema,
} from "../schemas/ticket.js"
import {
  createTicket,
  deleteTicket,
  listTickets,
  moveTicket,
  setTicketLabels,
  updateTicket,
} from "../services/ticketService.js"
import { UnknownLabelError } from "../services/errors.js"
import type { AuthVariables } from "../middleware/requireAuth.js"

export const ticketsRouter = new OpenAPIHono<{ Variables: AuthVariables }>()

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
  const tickets = await listTickets(c.get("userId"))
  return c.json(tickets, 200)
})

const createTicketRoute = createRoute({
  method: "post",
  path: "/",
  operationId: "createTicket",
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: CreateTicketSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Created ticket",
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
  },
})

ticketsRouter.openapi(createTicketRoute, async (c) => {
  const payload = c.req.valid("json")
  const ticket = await createTicket(c.get("userId"), payload)
  return c.json(ticket, 201)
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

  const ticket = await moveTicket(c.get("userId"), id, payload)
  if (!ticket) {
    return c.json({ error: "Ticket not found" }, 404)
  }

  return c.json(ticket, 200)
})

const updateTicketRoute = createRoute({
  method: "patch",
  path: "/{id}",
  operationId: "updateTicket",
  request: {
    params: TicketIdParamsSchema,
    body: {
      required: true,
      content: {
        "application/json": {
          schema: UpdateTicketSchema,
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

ticketsRouter.openapi(updateTicketRoute, async (c) => {
  const { id } = c.req.valid("param")
  const payload = c.req.valid("json")

  const ticket = await updateTicket(c.get("userId"), id, payload)
  if (!ticket) {
    return c.json({ error: "Ticket not found" }, 404)
  }

  return c.json(ticket, 200)
})

const deleteTicketRoute = createRoute({
  method: "delete",
  path: "/{id}",
  operationId: "deleteTicket",
  request: {
    params: TicketIdParamsSchema,
  },
  responses: {
    204: {
      description: "Ticket deleted",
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

ticketsRouter.openapi(deleteTicketRoute, async (c) => {
  const { id } = c.req.valid("param")

  const deleted = await deleteTicket(c.get("userId"), id)
  if (!deleted) {
    return c.json({ error: "Ticket not found" }, 404)
  }

  return c.body(null, 204)
})

const setTicketLabelsRoute = createRoute({
  method: "put",
  path: "/{id}/labels",
  operationId: "setTicketLabels",
  request: {
    params: TicketIdParamsSchema,
    body: {
      required: true,
      content: {
        "application/json": {
          schema: SetTicketLabelsSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Ticket with its new labels",
      content: {
        "application/json": {
          schema: TicketSchema,
        },
      },
    },
    400: {
      description: "One or more labels do not exist",
      content: {
        "application/json": {
          schema: ErrorResponseSchema,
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

ticketsRouter.openapi(setTicketLabelsRoute, async (c) => {
  const { id } = c.req.valid("param")
  const { labelIds } = c.req.valid("json")

  try {
    const ticket = await setTicketLabels(c.get("userId"), id, labelIds)
    if (!ticket) {
      return c.json({ error: "Ticket not found" }, 404)
    }
    return c.json(ticket, 200)
  } catch (error) {
    if (error instanceof UnknownLabelError) {
      return c.json({ error: error.message }, 400)
    }
    throw error
  }
})
