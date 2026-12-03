// Rôle : état d'ouverture des trois dialogues de la coquille (palette Ctrl+K, aide des raccourcis, À propos), piloté par les touches, l'en-tête et la palette.
import { create } from "zustand";

interface OverlayState {
  palette: boolean;
  help: boolean;
  about: boolean;
  setPalette(open: boolean): void;
  setHelp(open: boolean): void;
  setAbout(open: boolean): void;
}

export const useOverlays = create<OverlayState>((set) => ({
  palette: false,
  help: false,
  about: false,
  setPalette: (palette) => set({ palette }),
  setHelp: (help) => set({ help }),
  setAbout: (about) => set({ about }),
}));
