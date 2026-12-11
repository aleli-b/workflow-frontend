import { create } from "zustand";
import { api } from "@/lib/api";
import type { Execution, LogLine, NodeRun } from "@/lib/graph";
import { connectSocket, socket } from "@/lib/socket";
import { ApiError, useAuthStore } from "./authStore";

const SAFETY_POLL_MS = 5000; // while subscribed: just fills dropped events
const FALLBACK_POLL_MS = 1000; // if the subscribe failed: polling does the work
const MAX_FAILURES = 3;
const LOG_PAGE = 500;
const STALE_MS = 15 * 60 * 1000; // matches STALE_AFTER on the backend

const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong";
const isActive = (e: Execution) =>
  e.status === "pending" || e.status === "running" || e.status === "cancelling";
const isFresh = (e: Execution) =>
  Date.now() - Date.parse(e.created_at) < STALE_MS;

const latestExecution = async (pipelineId: string) =>
  (await api<Execution[]>(`/pipelines/${pipelineId}/executions`))[0] ?? null;

const drainLogs = async (executionId: string, after: number) => {
  const all: LogLine[] = [];
  for (;;) {
    const batch = await api<LogLine[]>(
      `/executions/${executionId}/logs?after=${after}`,
    );
    all.push(...batch);
    if (batch.length < LOG_PAGE) return all;
    after = batch[batch.length - 1].id;
  }
};

// Socket events and REST snapshots overlap and can arrive in any order,
// so every merge is idempotent and never moves a record backwards.
const mergeLogs = (a: LogLine[], b: LogLine[]) => {
  if (!b.length) return a;
  const byId = new Map(a.map((l) => [l.id, l]));
  for (const l of b) byId.set(l.id, l);
  return [...byId.values()].sort((x, y) => x.id - y.id);
};

const mergeRuns = (a: NodeRun[] = [], b: NodeRun[]) => {
  const byId = new Map(a.map((r) => [r.id, r]));
  for (const r of b) {
    const prev = byId.get(r.id);
    if (!prev || r.finished_at || !prev.finished_at) byId.set(r.id, r);
  }
  return [...byId.values()].sort((x, y) =>
    x.started_at.localeCompare(y.started_at),
  );
};

const mergeExecution = (prev: Execution | null, next: Execution): Execution => {
  const base = prev?.id === next.id ? prev : null;
  if (base && !isActive(base) && isActive(next)) return base;
  return {
    ...base,
    ...next,
    node_executions: mergeRuns(base?.node_executions, next.node_executions ?? []),
  };
};

interface ExecutionStore {
  execution: Execution | null;
  logs: LogLine[];
  running: boolean;
  error: string | null;
  run: (pipelineId: string) => Promise<void>;
  resume: (pipelineId: string) => Promise<void>;
  cancel: () => Promise<void>;
  clear: () => void;
  reset: () => void;
}

let generation = 0; // bumped on logout so late responses are ignored
let busy = false;
let following: string | null = null; // execution whose events we apply
let logCursor = 0; // advanced only by REST, so it can fill socket gaps
let failures = 0;
let safetyTimer: ReturnType<typeof setInterval> | undefined;

export const useExecutionStore = create<ExecutionStore>((set, get) => {
  const stopTimer = () => {
    clearInterval(safetyTimer);
    safetyTimer = undefined;
  };

  const apply = (next: Execution) => {
    if (next.id !== following) return;
    let execution = mergeExecution(get().execution, next);
    if (isActive(execution) && !isFresh(execution)) {
      execution = { ...execution, status: "failed", error: "run was interrupted" };
    }
    set({ execution, running: isActive(execution) });
    if (!isActive(execution)) stopTimer();
  };

  // REST snapshot: detail first, then logs, so a final status implies complete logs.
  const reconcile = async (id: string) => {
    const gen = generation;
    try {
      const detail = await api<Execution>(`/executions/${id}`);
      const fresh = await drainLogs(id, logCursor);
      if (gen !== generation || id !== following) return;
      if (fresh.length) logCursor = fresh[fresh.length - 1].id;
      set({ logs: mergeLogs(get().logs, fresh) });
      apply(detail);
      failures = 0;
    } catch (e) {
      if (gen !== generation || id !== following) return;
      if (++failures >= MAX_FAILURES && !socket.connected) {
        stopTimer();
        set({ error: `Lost track of the run: ${messageOf(e)}`, running: false });
      }
    }
  };

  const subscribe = (id: string) =>
    new Promise<boolean>((resolve) => {
      connectSocket();
      // Buffered until connected; the timeout covers "never connected" too.
      socket
        .timeout(5000)
        .emit(
          "subscribe",
          { execution_id: id },
          (err: Error | null, res?: { ok: boolean }) => resolve(!err && !!res?.ok),
        );
    });

  const follow = async (initial: Execution) => {
    stopTimer();
    following = initial.id;
    logCursor = 0;
    failures = 0;
    set({ execution: null, logs: [] });
    apply(initial);

    if (get().running) {
      // Join the room before taking the snapshot so nothing slips between them.
      const ok = await subscribe(initial.id);
      if (following !== initial.id) return;
      safetyTimer = setInterval(
        () => void reconcile(initial.id),
        ok ? SAFETY_POLL_MS : FALLBACK_POLL_MS,
      );
    }
    await reconcile(initial.id);
  };

  // --- socket events ---
  const onExecution = (p: { execution_id: string; execution: Execution }) =>
    apply(p.execution);

  const onDone = (p: { execution_id: string; execution: Execution }) => {
    apply(p.execution);
    void reconcile(p.execution_id); // pick up anything that was dropped
  };

  const onNodeRun = (p: { execution_id: string; node_execution: NodeRun }) => {
    const current = get().execution;
    if (p.execution_id !== following || !current) return;
    set({
      execution: {
        ...current,
        node_executions: mergeRuns(current.node_executions, [p.node_execution]),
      },
    });
  };

  const onLog = (p: { execution_id: string; log: LogLine }) => {
    if (p.execution_id === following) set({ logs: mergeLogs(get().logs, [p.log]) });
  };

  // Rooms don't survive a reconnect: rejoin and catch up.
  const onConnect = () => {
    const id = following;
    if (id && get().running) void subscribe(id).then(() => reconcile(id));
  };

  socket.on("execution_started", onExecution);
  socket.on("execution_updated", onExecution);
  socket.on("execution_done", onDone);
  socket.on("node_started", onNodeRun);
  socket.on("node_finished", onNodeRun);
  socket.on("log", onLog);
  socket.on("connect", onConnect);

  // Vite HMR re-runs this module against the same socket; don't double-bind.
  import.meta.hot?.dispose(() => {
    socket.off("execution_started", onExecution);
    socket.off("execution_updated", onExecution);
    socket.off("execution_done", onDone);
    socket.off("node_started", onNodeRun);
    socket.off("node_finished", onNodeRun);
    socket.off("log", onLog);
    socket.off("connect", onConnect);
  });

  return {
    execution: null,
    logs: [],
    running: false,
    error: null,

    run: async (pipelineId) => {
      if (busy || get().running) return;
      busy = true;
      const gen = generation;
      set({ running: true, execution: null, logs: [], error: null });
      try {
        let execution: Execution;
        try {
          execution = await api<Execution>(
            `/pipelines/${pipelineId}/executions`,
            { method: "POST" },
          );
        } catch (e) {
          // 409 = the pipeline already has a live run: attach to it.
          const active =
            e instanceof ApiError && e.status === 409
              ? await latestExecution(pipelineId)
              : null;
          if (!active || !isActive(active)) throw e;
          execution = active;
        }
        if (gen !== generation) return;
        await follow(execution);
      } catch (e) {
        if (gen === generation) set({ error: messageOf(e), running: false });
      } finally {
        if (gen === generation) busy = false;
      }
    },

    resume: async (pipelineId) => {
      if (busy || get().running) return;
      busy = true;
      const gen = generation;
      try {
        const latest = await latestExecution(pipelineId);
        if (latest && gen === generation) await follow(latest);
      } catch {
        // nothing to resume
      } finally {
        if (gen === generation) busy = false;
      }
    },

    cancel: async () => {
      const id = following;
      const current = get().execution;
      if (!id || !current || !isActive(current) || current.status === "cancelling") return;
      try {
        apply(await api<Execution>(`/executions/${id}/cancel`, { method: "POST" }));
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) void reconcile(id);
        else set({ error: messageOf(e) });
      }
    },

    clear: () => {
      if (!get().running) set({ execution: null, logs: [], error: null });
    },

    reset: () => {
      generation++;
      busy = false;
      following = null;
      stopTimer();
      set({ execution: null, logs: [], running: false, error: null });
    },
  };
});

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    useExecutionStore.getState().reset();
  }
});