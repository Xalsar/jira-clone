"use client"

import { useCallback } from "react"
import { closestCorners, DndContext, DragOverlay } from "@dnd-kit/core"

import { useGetTickets } from "@/src/lib/api/generated/client"
import type { CreateTicket } from "@/src/lib/api/generated/model"

import { BoardContent } from "./components/board-content"
import { CreateTicketDialog } from "./components/create-ticket-dialog"
import { TicketCard } from "./components/ticket-card"
import { useBoardDnd } from "./hooks/use-board-dnd"
import { useCreateTicket } from "./hooks/use-create-ticket"
import { useCreateTicketShortcut } from "./hooks/use-create-ticket-shortcut"
import { useCreateTicketStore } from "./store/create-ticket-store"

export function Board() {
  const { error, isLoading, mutate } = useGetTickets()
  const {
    sensors,
    activeTicket,
    displayTickets,
    handleDragStart,
    handleDragOver,
    handleDragCancel,
    handleDragEnd,
  } = useBoardDnd()

  const isCreateOpen = useCreateTicketStore((state) => state.isOpen)
  const defaultStatus = useCreateTicketStore((state) => state.defaultStatus)
  const openCount = useCreateTicketStore((state) => state.openCount)
  const openCreateDialog = useCreateTicketStore((state) => state.open)
  const closeCreateDialog = useCreateTicketStore((state) => state.close)

  const { createTicket, isSubmitting, submitError, clearSubmitError } =
    useCreateTicket()

  const handleShortcutTrigger = useCallback(() => {
    clearSubmitError()
    openCreateDialog("TODO")
  }, [clearSubmitError, openCreateDialog])

  useCreateTicketShortcut(!isCreateOpen, handleShortcutTrigger)

  async function handleCreateSubmit(input: CreateTicket) {
    const created = await createTicket(input)
    if (created) {
      closeCreateDialog()
    }
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      clearSubmitError()
      closeCreateDialog()
    }
  }

  return (
    <>
      <DndContext
        id="sprint-board-dnd"
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragCancel={handleDragCancel}
        onDragEnd={handleDragEnd}
      >
        <BoardContent
          isLoading={isLoading}
          isError={Boolean(error)}
          tickets={displayTickets}
          onRetry={() => {
            void mutate()
          }}
          onAddTicket={(status) => {
            clearSubmitError()
            openCreateDialog(status)
          }}
        />
        <DragOverlay>
          {activeTicket ? <TicketCard ticket={activeTicket} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

      <CreateTicketDialog
        open={isCreateOpen}
        formKey={openCount}
        defaultStatus={defaultStatus}
        isSubmitting={isSubmitting}
        submitError={submitError}
        onOpenChange={handleDialogOpenChange}
        onSubmit={handleCreateSubmit}
        onClearSubmitError={clearSubmitError}
      />
    </>
  )
}
