import { ApiError } from "@/src/lib/api/fetcher"

/** The API's `{ error }` message for a 4xx response, else `fallback`. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError) || error.status >= 500) {
    return fallback
  }
  try {
    const body: unknown = JSON.parse(error.body)
    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
    ) {
      return body.error
    }
  } catch {
    // Not JSON: fall through.
  }
  return fallback
}
