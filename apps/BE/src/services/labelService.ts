import { prisma } from "../lib/prisma.js"
import {
  isRecordNotFoundError,
  isUniqueConstraintError,
} from "../lib/prismaErrors.js"
import { toLabelWithUsageDto } from "../mappers/labelMapper.js"
import type {
  CreateLabel,
  LabelWithUsage,
  UpdateLabel,
} from "../schemas/label.js"
import { LabelNameTakenError } from "./errors.js"

const WITH_TICKET_COUNT = { _count: { select: { tickets: true } } } as const

// The unique index on (ownerId, name) is case-sensitive; this check makes
// "Bug" and "bug" collide too. The index still backstops concurrent inserts.
async function assertNameAvailable(
  ownerId: string,
  name: string,
  exceptId?: string
): Promise<void> {
  const clash = await prisma.label.findFirst({
    where: {
      ownerId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId !== undefined && { NOT: { id: exceptId } }),
    },
    select: { id: true },
  })

  if (clash) {
    throw new LabelNameTakenError(name)
  }
}

// Like tickets, labels are private to their owner: every query is scoped by
// ownerId, and another user's label is indistinguishable from a missing one.
export async function listLabels(ownerId: string): Promise<LabelWithUsage[]> {
  const rows = await prisma.label.findMany({
    where: { ownerId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: WITH_TICKET_COUNT,
  })

  return rows.map(toLabelWithUsageDto)
}

export async function createLabel(
  ownerId: string,
  input: CreateLabel
): Promise<LabelWithUsage> {
  await assertNameAvailable(ownerId, input.name)

  try {
    const row = await prisma.label.create({
      data: { name: input.name, color: input.color, ownerId },
      include: WITH_TICKET_COUNT,
    })
    return toLabelWithUsageDto(row)
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new LabelNameTakenError(input.name)
    }
    throw error
  }
}

export async function updateLabel(
  ownerId: string,
  id: string,
  input: UpdateLabel
): Promise<LabelWithUsage | null> {
  if (input.name !== undefined) {
    await assertNameAvailable(ownerId, input.name, id)
  }

  try {
    const row = await prisma.label.update({
      where: { id, ownerId },
      data: input,
      include: WITH_TICKET_COUNT,
    })
    return toLabelWithUsageDto(row)
  } catch (error) {
    if (isRecordNotFoundError(error)) {
      return null
    }
    if (isUniqueConstraintError(error)) {
      throw new LabelNameTakenError(input.name ?? "")
    }
    throw error
  }
}

// Deleting a label also removes it from every ticket (the join rows cascade);
// the tickets themselves are kept.
export async function deleteLabel(
  ownerId: string,
  id: string
): Promise<boolean> {
  const { count } = await prisma.label.deleteMany({ where: { id, ownerId } })
  return count > 0
}
