import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi"

import type { AuthVariables } from "../middleware/requireAuth.js"
import {
  CreateLabelSchema,
  LabelIdParamsSchema,
  LabelWithUsageSchema,
  UpdateLabelSchema,
} from "../schemas/label.js"
import { ErrorResponseSchema } from "../schemas/ticket.js"
import { LabelNameTakenError } from "../services/errors.js"
import {
  createLabel,
  deleteLabel,
  listLabels,
  updateLabel,
} from "../services/labelService.js"

export const labelsRouter = new OpenAPIHono<{ Variables: AuthVariables }>()

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ErrorResponseSchema } },
})

const labelResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: LabelWithUsageSchema } },
})

const listLabelsRoute = createRoute({
  method: "get",
  path: "/",
  operationId: "getLabels",
  responses: {
    200: {
      description: "The user's labels, sorted by name, with usage counts",
      content: {
        "application/json": { schema: z.array(LabelWithUsageSchema) },
      },
    },
    401: errorResponse("Unauthorized"),
  },
})

labelsRouter.openapi(listLabelsRoute, async (c) => {
  const labels = await listLabels(c.get("userId"))
  return c.json(labels, 200)
})

const createLabelRoute = createRoute({
  method: "post",
  path: "/",
  operationId: "createLabel",
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: CreateLabelSchema } },
    },
  },
  responses: {
    201: labelResponse("Created label"),
    401: errorResponse("Unauthorized"),
    409: errorResponse("A label with this name already exists"),
  },
})

labelsRouter.openapi(createLabelRoute, async (c) => {
  try {
    const label = await createLabel(c.get("userId"), c.req.valid("json"))
    return c.json(label, 201)
  } catch (error) {
    if (error instanceof LabelNameTakenError) {
      return c.json({ error: error.message }, 409)
    }
    throw error
  }
})

const updateLabelRoute = createRoute({
  method: "patch",
  path: "/{id}",
  operationId: "updateLabel",
  request: {
    params: LabelIdParamsSchema,
    body: {
      required: true,
      content: { "application/json": { schema: UpdateLabelSchema } },
    },
  },
  responses: {
    200: labelResponse("Updated label"),
    401: errorResponse("Unauthorized"),
    404: errorResponse("Label not found"),
    409: errorResponse("A label with this name already exists"),
  },
})

labelsRouter.openapi(updateLabelRoute, async (c) => {
  const { id } = c.req.valid("param")

  try {
    const label = await updateLabel(c.get("userId"), id, c.req.valid("json"))
    if (!label) {
      return c.json({ error: "Label not found" }, 404)
    }
    return c.json(label, 200)
  } catch (error) {
    if (error instanceof LabelNameTakenError) {
      return c.json({ error: error.message }, 409)
    }
    throw error
  }
})

const deleteLabelRoute = createRoute({
  method: "delete",
  path: "/{id}",
  operationId: "deleteLabel",
  request: {
    params: LabelIdParamsSchema,
  },
  responses: {
    204: { description: "Label deleted and removed from its tickets" },
    401: errorResponse("Unauthorized"),
    404: errorResponse("Label not found"),
  },
})

labelsRouter.openapi(deleteLabelRoute, async (c) => {
  const { id } = c.req.valid("param")

  const deleted = await deleteLabel(c.get("userId"), id)
  if (!deleted) {
    return c.json({ error: "Label not found" }, 404)
  }

  return c.body(null, 204)
})
