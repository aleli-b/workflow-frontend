import { toast } from "sonner";
import { create } from "zustand";
import { api } from "@/lib/api";
import type {
  Execution,
  PipelineVersion,
  VersionDiff,
  VersionSnapshot,
} from "@/lib/graph";
import { useAuthStore } from "./authStore";
import { useCanvasStore } from "./canvasStore";
import { useExecutionStore } from "./executionStore";
import { useUiStore } from "./uiStore";

const RELOAD_DEBOUNCE_MS = 1500;

export interface Preview {
  version: number;
  snapshot: VersionSnapshot;
  diff: VersionDiff | null; // null when the selected version is the latest
}

interface VersionStore {
  versions: PipelineVersion[];
  ran: Set<number>;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  selected: number | null;
  preview: Preview | null;
  restoring: boolean;

  load: () => Promise<void>;
  select: (version: number | null) => Promise<void>;
  rollback: (version: number) => Promise<boolean>;
  reset: () => void;
}

let generation = 0; // bumped on logout
let selection = 0; // bumped on every select so slow previews can't win
let reloadTimer: ReturnType<typeof setTimeout> | undefined;

const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong";

const pipelinePath = () => {
  const id = useCanvasStore.getState().pipelineId;
  return id ? `/pipelines/${id}` : null;
};

export const useVersionStore = create<VersionStore>((set, get) => ({
  versions: [],
  ran: new Set(),
  status: "idle",
  error: null,
  selected: null,
  preview: null,
  restoring: false,

  load: async () => {
    const path = pipelinePath();
    if (!path) return;
    const gen = generation;
    if (get().status !== "ready") set({ status: "loading", error: null });
    try {
      const [versions, executions] = await Promise.all([
        api<PipelineVersion[]>(`${path}/versions`),
        api<Execution[]>(`${path}/executions`),
      ]);
      if (gen !== generation) return;
      const latestBefore = get().versions[0]?.version;
      set({
        versions,
        ran: new Set(
          executions
            .map((e) => e.pipeline_version)
            .filter((v): v is number => v != null),
        ),
        status: "ready",
        error: null,
      });
      const { selected } = get();
      if (selected != null && versions[0]?.version !== latestBefore) {
        void get().select(selected);
      }
    } catch (e) {
      if (gen === generation) set({ status: "error", error: messageOf(e) });
    }
  },

  select: async (version) => {
    const token = ++selection;
    set({ selected: version });
    if (version == null) {
      set({ preview: null });
      return;
    }
    const path = pipelinePath();
    if (!path) return;
    const latest = get().versions[0]?.version;
    try {
      const [detail, diff] = await Promise.all([
        api<PipelineVersion & { snapshot: VersionSnapshot }>(
          `${path}/versions/${version}`,
        ),
        latest != null && latest !== version
          ? api<VersionDiff>(`${path}/versions/diff?from=${version}&to=${latest}`)
          : Promise.resolve(null),
      ]);
      if (token !== selection) return;
      set({ preview: { version, snapshot: detail.snapshot, diff } });
    } catch (e) {
      if (token !== selection) return;
      set({ selected: null, preview: null });
      toast.error(messageOf(e));
    }
  },

  rollback: async (version) => {
    const path = pipelinePath();
    if (!path || get().restoring) return false;
    set({ restoring: true });
    try {
      const restored = await api<PipelineVersion>(
        `${path}/versions/${version}/rollback`,
        { method: "POST" },
      );
      selection++;
      set({ selected: null, preview: null });
      await Promise.all([useCanvasStore.getState().load(), get().load()]);
      toast.success(`Restored version ${version}`, {
        description: `Saved as v${restored.version}. The previous state is still in history.`,
      });
      return true;
    } catch (e) {
      toast.error(messageOf(e));
      return false;
    } finally {
      set({ restoring: false });
    }
  },

  reset: () => {
    generation++;
    selection++;
    clearTimeout(reloadTimer);
    set({
      versions: [],
      ran: new Set(),
      status: "idle",
      error: null,
      selected: null,
      preview: null,
      restoring: false,
    });
  },
}));

const scheduleReload = () => {
  if (useVersionStore.getState().status === "idle") return;
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(
    () => void useVersionStore.getState().load(),
    RELOAD_DEBOUNCE_MS,
  );
};

// Every saved edit creates or updates a version on the backend.
useCanvasStore.subscribe((state, prev) => {
  if (state.nodes === prev.nodes && state.edges === prev.edges) return;
  if (useUiStore.getState().tab === "history") scheduleReload();
});

useExecutionStore.subscribe((state, prev) => {
  if (state.running !== prev.running) scheduleReload();
});

useUiStore.subscribe((state, prev) => {
  if (prev.tab === "history" && state.tab !== "history") {
    void useVersionStore.getState().select(null);
  }
});

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    useVersionStore.getState().reset();
  }
});
