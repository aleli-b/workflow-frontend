import type { Edge, Node } from "@xyflow/react";

export type NodeKind = "log" | "delay" | "http";

export const NODE_DEFAULTS: Record<
  NodeKind,
  { label: string; config: Record<string, unknown> }
> = {
  log: { label: "Log", config: { message: "Hello" } },
  delay: { label: "Delay", config: { seconds: 1 } },
  http: { label: "HTTP", config: { method: "GET", url: "https://example.com" } },
};

export const NODE_KINDS = Object.keys(NODE_DEFAULTS) as NodeKind[];

export type ExecutionStatus =
  | "pending" | "running" | "cancelling" | "success" | "failed" | "cancelled";

export type NodeRunStatus = "started" | "success" | "failed" | "skipped" | "cancelled";

export interface NodeRun {
  id: string;
  node_id: string;
  attempt: number;
  status: NodeRunStatus;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  output: Record<string, unknown> | null;
  error: string | null;
}

export interface Execution {
  id: string;
  pipeline_id: string;
  triggered_by: string | null;
  status: ExecutionStatus;
  started_at: string | null;
  finished_at: string | null;
  total_duration_ms: number | null;
  pipeline_version?: number | null;
  created_at: string;
  node_executions?: NodeRun[];
  error?: string | null;
}

export interface LogLine {
  id: number;
  node_id: string | null;
  level: string;
  message: string;
  created_at: string;
}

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

export interface PipelineStats {
  pipeline_id: string;
  total_runs: number;
  success_rate: number | null;
  median_duration_ms: number | null;
  rolling_avg_duration_ms: number | null;
  last_run_at: string | null;
}

export interface PipelineVersion {
  id: string;
  version: number;
  created_by: string | null;
  created_at: string;
}

export interface VersionSnapshot {
  nodes: ApiNode[];
  edges: ApiEdge[];
}

export interface DiffSection<T> {
  added: T[];
  removed: T[];
  modified: { id: string; fields: string[]; before: T; after: T }[];
}

export interface VersionDiff {
  from: number;
  to: number;
  nodes: DiffSection<ApiNode>;
  edges: DiffSection<ApiEdge>;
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