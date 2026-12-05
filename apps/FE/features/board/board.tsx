"use client"

import { closestCorners, DndContext, DragOverlay } from "@dnd-kit/core"

import { useCreateTicketStore } from "@/features/create-ticket/store/create-ticket-store"
import { useEditTicketStore } from "@/features/ticket-detail/store/edit-ticket-store"
import { filterTicketsByLabels } from "@/lib/labels"
import { useGetTickets } from "@/src/lib/api/generated/client"

import { BoardContent } from "./components/board-content"
import { LabelFilter } from "./components/label-filter"
import { TicketCard } from "./components/ticket-card"
import { useBoardDnd } from "./hooks/use-board-dnd"
import { useLabelFilter } from "./hooks/use-label-filter"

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
  const labelFilter = useLabelFilter()
  const showFilter = !isLoading && !error

  const openCreateDialog = useCreateTicketStore((state) => state.open)
  const openEditDialog = useEditTicketStore((state) => state.open)

  return (
    <DndContext
      id="sprint-board-dnd"
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      {showFilter ? (
        <div className="mb-4">
          <LabelFilter
            labels={labelFilter.labels}
            selectedIds={labelFilter.selectedIds}
            onChange={labelFilter.setSelectedIds}
            onClear={labelFilter.clear}
          />
        </div>
      ) : null}
      <BoardContent
        isLoading={isLoading}
        isError={Boolean(error)}
        tickets={filterTicketsByLabels(displayTickets, labelFilter.selectedIds)}
        onRetry={() => {
          void mutate()
        }}
        onAddTicket={openCreateDialog}
        onSelectTicket={openEditDialog}
      />
      <DragOverlay>
        {activeTicket ? <TicketCard ticket={activeTicket} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  )
}
