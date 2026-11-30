"use client"

import { closestCorners, DndContext, DragOverlay } from "@dnd-kit/core"

import { useGetTickets } from "@/src/lib/api/generated/client"

import { BoardContent } from "./components/board-content"
import { TicketCard } from "./components/ticket-card"
import { useBoardDnd } from "./hooks/use-board-dnd"

export function Board() {
  const { data, error, isLoading, mutate } = useGetTickets()
  const {
    sensors,
    activeTicket,
    handleDragStart,
    handleDragCancel,
    handleDragEnd,
  } = useBoardDnd()

  return (
    <DndContext
      id="sprint-board-dnd"
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      <BoardContent
        isLoading={isLoading}
        isError={Boolean(error)}
        tickets={data ?? []}
        onRetry={() => {
          void mutate()
        }}
      />
      <DragOverlay>
        {activeTicket ? <TicketCard ticket={activeTicket} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  )
}
