"use client"

import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { authClient } from "@/src/lib/auth-client"

export interface AuthGateProps {
  children: ReactNode
}

export function AuthGate({ children }: AuthGateProps) {
  const { data, isPending } = authClient.useSession()

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner />
      </div>
    )
  }

  if (data?.session) {
    return children
  }

  return (
    <div className="mx-auto mt-12 flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Sign in</h2>
        <p className="text-sm text-muted-foreground">
          Sign in with your Google account to access the sprint board.
        </p>
      </div>

      <Button
        type="button"
        onClick={() =>
          authClient.signIn.social({
            provider: "google",
            callbackURL: window.location.href,
          })
        }
      >
        Continue with Google
      </Button>
    </div>
  )
}
