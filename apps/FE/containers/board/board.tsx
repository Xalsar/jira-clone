"use client"

import { useGetTickets } from "@/src/lib/api/generated/client"

import { BoardContent } from "./components/board-content"

export function Board() {
  const { data, error, isLoading, mutate } = useGetTickets()

  return (
    <BoardContent
      isLoading={isLoading}
      isError={Boolean(error)}
      tickets={data ?? []}
      onRetry={() => {
        void mutate()
      }}
    />
  )
}
