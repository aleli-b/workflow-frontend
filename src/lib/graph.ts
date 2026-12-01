import type { Edge, Node } from "@xyflow/react";

export interface Pipeline {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  version: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiNode {
  id: string;
  type: string;
  label: string;
  position: { x: number; y: number };
  config: Record<string, unknown>;
}

export interface ApiEdge {
  id: string;
  source: string;
  target: string;
}

export const toFlowNode = (n: ApiNode): Node => ({
  id: n.id,
  type: n.type,
  position: n.position,
  data: { label: n.label, config: n.config },
});

export const toFlowEdge = (e: ApiEdge): Edge => ({
  id: e.id,
  source: e.source,
  target: e.target,
});