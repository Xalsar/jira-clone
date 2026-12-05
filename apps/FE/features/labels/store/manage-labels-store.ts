import { create } from "zustand"

export interface ManageLabelsStoreState {
  isOpen: boolean
  open: () => void
  close: () => void
}

export const useManageLabelsStore = create<ManageLabelsStoreState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}))
