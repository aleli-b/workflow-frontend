import {
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import { create } from "zustand";
import { api } from "@/lib/api";
import {
  NODE_DEFAULTS,
  toFlowEdge,
  toFlowNode,
  type ApiEdge,
  type ApiNode,
  type NodeKind,
  type Pipeline,
} from "@/lib/graph";
import { ApiError, useAuthStore } from "./authStore";

type Status = "idle" | "loading" | "ready" | "error";

interface CanvasStore {
  pipelineId: string | null;
  pipelineName: string | null;
  status: Status;
  error: string | null;
  nodes: Node[];
  edges: Edge[];

  load: () => Promise<void>;
  reset: () => void;
  clearError: () => void;

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;

  addNode: (kind: NodeKind) => Promise<void>;
  updateNode: (
    id: string,
    patch: { label?: string; config?: Record<string, unknown> },
  ) => Promise<boolean>;
  moveNodes: (nodes: Node[]) => Promise<void>;
  deleteNodes: (nodes: Node[]) => Promise<void>;
  connect: (connection: Connection) => Promise<void>;
  deleteEdges: (edges: Edge[]) => Promise<void>;
}

let loading: Promise<void> | null = null;
let generation = 0;

const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong";

const ignoreNotFound = (e: unknown) => {
  if (!(e instanceof ApiError && e.status === 404)) throw e;
};

export const useCanvasStore = create<CanvasStore>((set, get) => {
  const doLoad = async () => {
    const gen = generation;
    set({ status: "loading", error: null });
    try {
      const pipelines = await api<Pipeline[]>("/pipelines");
      const pipeline =
        pipelines[0] ??
        (await api<Pipeline>("/pipelines", {
          method: "POST",
          body: { name: "Untitled" },
        }));
      const [nodes, edges] = await Promise.all([
        api<ApiNode[]>(`/pipelines/${pipeline.id}/nodes`),
        api<ApiEdge[]>(`/pipelines/${pipeline.id}/edges`),
      ]);
      if (gen !== generation) return;
      set({
        pipelineId: pipeline.id,
        pipelineName: pipeline.name,
        nodes: nodes.map(toFlowNode),
        edges: edges.map(toFlowEdge),
        status: "ready",
      });
    } catch (e) {
      if (gen !== generation) return;
      set({ status: "error", error: messageOf(e) });
    }
  };

  return {
    pipelineId: null,
    pipelineName: null,
    status: "idle",
    error: null,
    nodes: [],
    edges: [],

    load: () => {
      loading ??= doLoad().finally(() => {
        loading = null;
      });
      return loading;
    },

    reset: () => {
      generation++;
      loading = null;
      set({
        pipelineId: null,
        pipelineName: null,
        nodes: [],
        edges: [],
        status: "idle",
        error: null,
      });
    },

    clearError: () => set({ error: null }),

    onNodesChange: (changes) =>
      set({ nodes: applyNodeChanges(changes, get().nodes) }),
    onEdgesChange: (changes) =>
      set({ edges: applyEdgeChanges(changes, get().edges) }),

    addNode: async (kind) => {
      const { pipelineId, nodes } = get();
      if (!pipelineId) return;
      const y = nodes.length
        ? Math.max(...nodes.map((n) => n.position.y)) + 120
        : 0;
      const { label, config } = NODE_DEFAULTS[kind];
      try {
        const created = await api<ApiNode>(`/pipelines/${pipelineId}/nodes`, {
          method: "POST",
          body: { type: kind, label, config, position: { x: 0, y } },
        });
        set({ nodes: [...get().nodes, toFlowNode(created)] });
      } catch (e) {
        set({ error: messageOf(e) });
      }
    },

    updateNode: async (id, patch) => {
      try {
        const updated = await api<ApiNode>(`/nodes/${id}`, {
          method: "PATCH",
          body: patch,
        });
        set({
          nodes: get().nodes.map((n) =>
            n.id === id ? { ...n, data: toFlowNode(updated).data } : n,
          ),
        });
        return true;
      } catch (e) {
        set({ error: messageOf(e) });
        return false;
      }
    },

    moveNodes: async (moved) => {
      try {
        await Promise.all(
          moved.map((n) =>
            api(`/nodes/${n.id}`, {
              method: "PATCH",
              body: { position: n.position },
            }),
          ),
        );
      } catch (e) {
        set({ error: messageOf(e) });
      }
    },

    deleteNodes: async (deleted) => {
      const ids = new Set(deleted.map((n) => n.id));
      set({
        nodes: get().nodes.filter((n) => !ids.has(n.id)),
        edges: get().edges.filter(
          (e) => !ids.has(e.source) && !ids.has(e.target),
        ),
      });
      try {
        await Promise.all(
          deleted.map((n) =>
            api(`/nodes/${n.id}`, { method: "DELETE" }).catch(ignoreNotFound),
          ),
        );
      } catch (e) {
        set({ error: messageOf(e) });
        await get().load();
      }
    },

    connect: async ({ source, target }) => {
      const { pipelineId } = get();
      if (!pipelineId || !source || !target) return;
      try {
        const created = await api<ApiEdge>(`/pipelines/${pipelineId}/edges`, {
          method: "POST",
          body: { source, target },
        });
        set({ edges: [...get().edges, toFlowEdge(created)] });
      } catch (e) {
        set({ error: messageOf(e) });
      }
    },

    deleteEdges: async (deleted) => {
      const ids = new Set(deleted.map((e) => e.id));
      set({ edges: get().edges.filter((e) => !ids.has(e.id)) });
      try {
        await Promise.all(
          deleted.map((e) =>
            api(`/edges/${e.id}`, { method: "DELETE" }).catch(ignoreNotFound),
          ),
        );
      } catch (e) {
        set({ error: messageOf(e) });
        await get().load();
      }
    },
  };
});

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    useCanvasStore.getState().reset();
  }
});