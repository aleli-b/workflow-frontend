import { create } from "zustand";
import { api } from "@/lib/api";
import type { Execution, LogLine } from "@/lib/graph";
import { ApiError, useAuthStore } from "./authStore";

const POLL_MS = 500;
const MAX_POLL_FAILURES = 3;
const LOG_PAGE = 500;
const STALE_MS = 15 * 60 * 1000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong";

const isActive = (e: Execution) => e.status === "pending" || e.status === "running";
const isFresh = (e: Execution) => Date.now() - Date.parse(e.created_at) < STALE_MS;

const latestExecution = async (pipelineId: string) =>
  (await api<Execution[]>(`/pipelines/${pipelineId}/executions`))[0] ?? null;

const drainLogs = async (executionId: string, after: number) => {
  const all: LogLine[] = [];
  for (;;) {
    const batch = await api<LogLine[]>(`/executions/${executionId}/logs?after=${after}`);
    all.push(...batch);
    if (batch.length < LOG_PAGE) return all;
    after = batch[batch.length - 1].id;
  }
};

interface ExecutionStore {
  execution: Execution | null;
  logs: LogLine[];
  running: boolean;
  error: string | null;
  run: (pipelineId: string) => Promise<void>;
  resume: (pipelineId: string) => Promise<void>;
  clear: () => void;
  reset: () => void;
}

let generation = 0;
let busy = false;

export const useExecutionStore = create<ExecutionStore>((set, get) => {
  const follow = async (initial: Execution, gen: number) => {
    const alive = () => gen === generation;
    let execution = initial;
    let cursor = 0;
    let failures = 0;
    set({ execution, logs: [], running: isActive(execution) });

    for (;;) {
      try {
        execution = await api<Execution>(`/executions/${execution.id}`);
        const fresh = await drainLogs(execution.id, cursor);
        if (!alive()) return;
        if (fresh.length) cursor = fresh[fresh.length - 1].id;
        set({ execution, logs: [...get().logs, ...fresh] });
        failures = 0;
      } catch (e) {
        if (!alive()) return;
        if (++failures >= MAX_POLL_FAILURES) {
          set({ error: `Lost track of the run: ${messageOf(e)}`, running: false });
          return;
        }
      }

      if (!isActive(execution)) break;
      if (!isFresh(execution)) {
        set({ execution: { ...execution, status: "failed", error: "run was interrupted" } });
        break;
      }
      await sleep(POLL_MS);
      if (!alive()) return;
    }
    set({ running: false });
  };

  return {
    execution: null,
    logs: [],
    running: false,
    error: null,

    run: async (pipelineId) => {
      if (busy) return;
      busy = true;
      const gen = generation;
      set({ running: true, execution: null, logs: [], error: null });
      try {
        let execution: Execution;
        try {
          execution = await api<Execution>(`/pipelines/${pipelineId}/executions`, {
            method: "POST",
          });
        } catch (e) {
          // 409 = the pipeline already has a live run (another tab, or before a
          // refresh): attach to it instead of failing.
          const active =
            e instanceof ApiError && e.status === 409
              ? await latestExecution(pipelineId)
              : null;
          if (!active || !isActive(active)) throw e;
          execution = active;
        }
        if (gen !== generation) return;
        await follow(execution, gen);
      } catch (e) {
        if (gen === generation) set({ error: messageOf(e), running: false });
      } finally {
        if (gen === generation) busy = false;
      }
    },

    resume: async (pipelineId) => {
      if (busy) return;
      busy = true;
      const gen = generation;
      try {
        const latest = await latestExecution(pipelineId);
        if (!latest || gen !== generation) return;
        if (isActive(latest) && !isFresh(latest)) {
          set({ execution: { ...latest, status: "failed", error: "run was interrupted" }, logs: [] });
          return;
        }
        await follow(latest, gen);
      } catch {
        // ignored
      } finally {
        if (gen === generation) busy = false;
      }
    },

    clear: () => set({ execution: null, logs: [], error: null }),

    reset: () => {
      generation++;
      busy = false;
      set({ execution: null, logs: [], running: false, error: null });
    },
  };
});

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    useExecutionStore.getState().reset();
  }
});