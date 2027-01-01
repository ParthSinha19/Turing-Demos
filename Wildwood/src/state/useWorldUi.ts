import { create } from "zustand";

/** Short-lived, unsaved state shared between the 3D world and the on-screen UI. */
interface WorldUi {
  /** Animal whose field note is open in the dialogue dock. */
  noteAnimal: string | null;
  nearOliver: boolean;
  /** A HUD panel (journal, help) is covering the world, so the detective stays put. */
  panelOpen: boolean;
  openNote: (id: string | null) => void;
  closeNote: (id: string) => void;
  setNearOliver: (near: boolean) => void;
  setPanelOpen: (open: boolean) => void;
}

export const useWorldUi = create<WorldUi>()((set) => ({
  noteAnimal: null,
  nearOliver: false,
  panelOpen: false,
  openNote: (noteAnimal) => set({ noteAnimal }),
  closeNote: (id) => set((s) => (s.noteAnimal === id ? { noteAnimal: null } : s)),
  setNearOliver: (nearOliver) => set({ nearOliver }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
}));
