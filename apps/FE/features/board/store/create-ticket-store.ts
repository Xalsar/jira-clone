import { create } from "zustand"

import type { TicketStatus } from "@/src/lib/api/generated/model"

export interface CreateTicketStoreState {
  isOpen: boolean
  defaultStatus: TicketStatus
  openCount: number
  open: (status?: TicketStatus) => void
  close: () => void
}

export const useCreateTicketStore = create<CreateTicketStoreState>((set) => ({
  isOpen: false,
  defaultStatus: "TODO",
  openCount: 0,
  open: (status = "TODO") =>
    set((state) => ({
      isOpen: true,
      defaultStatus: status,
      openCount: state.openCount + 1,
    })),
  close: () => set({ isOpen: false }),
}))
