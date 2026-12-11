import type { Edge, Node } from "@xyflow/react";
import type { ApiEdge, ApiNode, VersionDiff, VersionSnapshot } from "./graph";

export type Change = "added" | "removed" | "modified" | "moved";

export interface DiffNodeData extends Record<string, unknown> {
  label: string;
  kind: string;
  config: Record<string, unknown>;
  change: Change | null;
}

export interface FieldChange {
  field: string;
  before: unknown;
  after: unknown;
}

const EDGE_STYLE: Record<"added" | "removed", Edge["style"]> = {
  added: { stroke: "#10b981", strokeWidth: 2 },
  removed: { stroke: "#f87171", strokeWidth: 2, strokeDasharray: "6 4" },
};

// The diff runs selected -> latest, so "added" means added since that version.
export const buildDiffGraph = (
  snapshot: VersionSnapshot,
  diff: VersionDiff | null,
): { nodes: Node<DiffNodeData>[]; edges: Edge[] } => {
  const nodes = new Map<string, ApiNode>(snapshot.nodes.map((n) => [n.id, n]));
  const edges = new Map<string, ApiEdge>(snapshot.edges.map((e) => [e.id, e]));
  const nodeChanges = new Map<string, Change>();
  const edgeChanges = new Map<string, "added" | "removed">();

  if (diff) {
    for (const n of diff.nodes.removed) nodeChanges.set(n.id, "removed");
    for (const m of diff.nodes.modified) {
      nodes.set(m.id, m.after);
      nodeChanges.set(
        m.id,
        m.fields.some((f) => f !== "position") ? "modified" : "moved",
      );
    }
    for (const n of diff.nodes.added) {
      nodes.set(n.id, n);
      nodeChanges.set(n.id, "added");
    }
    for (const e of diff.edges.removed) edgeChanges.set(e.id, "removed");
    for (const e of diff.edges.added) {
      edges.set(e.id, e);
      edgeChanges.set(e.id, "added");
    }
  }

  return {
    nodes: [...nodes.values()].map((n) => ({
      id: n.id,
      type: "diff",
      position: n.position,
      data: {
        label: n.label,
        kind: n.type,
        config: n.config,
        change: nodeChanges.get(n.id) ?? null,
      },
    })),
    edges: [...edges.values()].map((e) => {
      const change = edgeChanges.get(e.id);
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        style: change ? EDGE_STYLE[change] : undefined,
        animated: change === "added",
      };
    }),
  };
};

export const fieldChanges = (before: ApiNode, after: ApiNode): FieldChange[] => {
  const changes: FieldChange[] = [];
  if (before.label !== after.label) {
    changes.push({ field: "label", before: before.label, after: after.label });
  }
  if (before.type !== after.type) {
    changes.push({ field: "type", before: before.type, after: after.type });
  }
  const keys = new Set([...Object.keys(before.config), ...Object.keys(after.config)]);
  for (const key of keys) {
    const a = before.config[key];
    const b = after.config[key];
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      changes.push({ field: key, before: a, after: b });
    }
  }
  return changes;
};
