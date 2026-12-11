import { create } from "zustand";
import { useAuthStore } from "./authStore";

export type SidebarTab = "inspector" | "run" | "history";

interface UiStore {
  tab: SidebarTab;
  setTab: (tab: SidebarTab) => void;
}

export const useUiStore = create<UiStore>((set) => ({
  tab: "inspector",
  setTab: (tab) => set({ tab }),
}));

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    useUiStore.setState({ tab: "inspector" });
  }
});
