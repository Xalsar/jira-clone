import { AuthGate } from "@/features/auth/auth-gate"
import { UserMenu } from "@/features/auth/user-menu"
import { Board } from "@/features/board/board"
import { CreateTicket } from "@/features/create-ticket/create-ticket"
import { NewTicketTrigger } from "@/features/create-ticket/store/new-ticket-trigger"
import { ThemeToggle } from "@/features/theme/theme-toggle"
import { TicketDetail } from "@/features/ticket-detail/ticket-detail"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/60 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Sprint board
            </h1>
            <p className="text-xs text-muted-foreground">
              Drag tickets between columns to update status
            </p>
          </div>
          <div className="flex items-center gap-2">
            <NewTicketTrigger />
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <AuthGate>
          <Board />
          <CreateTicket />
          <TicketDetail />
        </AuthGate>
      </main>
    </div>
  )
}
