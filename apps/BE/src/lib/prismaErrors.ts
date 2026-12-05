import { Prisma } from "@prisma/client"

function hasCode(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  )
}

/** A record required by the operation (e.g. the `where` of an update) was not found. */
export function isRecordNotFoundError(error: unknown): boolean {
  return hasCode(error, "P2025")
}

/** A unique constraint was violated. */
export function isUniqueConstraintError(error: unknown): boolean {
  return hasCode(error, "P2002")
}
