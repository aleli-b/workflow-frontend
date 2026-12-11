import { create } from "zustand";
import { api } from "@/lib/api";
import type { PipelineStats } from "@/lib/graph";
import { useAuthStore } from "./authStore";
import { useCanvasStore } from "./canvasStore";
import { useExecutionStore } from "./executionStore";

// The backend refreshes the pipeline_stats view every 60s.
const VIEW_REFRESH_MS = 65_000;

interface StatsStore {
  stats: PipelineStats | null;
  load: (pipelineId: string) => Promise<void>;
  reset: () => void;
}

let generation = 0;
let followUp: ReturnType<typeof setTimeout> | undefined;

export const useStatsStore = create<StatsStore>((set) => ({
  stats: null,

  load: async (pipelineId) => {
    const gen = generation;
    try {
      const stats = await api<PipelineStats>(`/pipelines/${pipelineId}/stats`);
      if (gen === generation) set({ stats });
    } catch {
      // keep showing the last known numbers
    }
  },

  reset: () => {
    generation++;
    clearTimeout(followUp);
    set({ stats: null });
  },
}));

useExecutionStore.subscribe((state, prev) => {
  const pipelineId = useCanvasStore.getState().pipelineId;
  if (!pipelineId || !prev.running || state.running) return;
  const { load } = useStatsStore.getState();
  void load(pipelineId);
  clearTimeout(followUp);
  followUp = setTimeout(() => void load(pipelineId), VIEW_REFRESH_MS);
});

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    useStatsStore.getState().reset();
  }
});
