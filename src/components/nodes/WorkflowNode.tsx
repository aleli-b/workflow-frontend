import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "@/lib/utils";
import type { NodeKind, NodeRunStatus } from "@/lib/graph";
import { useExecutionStore } from "@/stores/executionStore";
import { NODE_ICONS } from "./nodeMeta";

const RUN_BORDER: Record<NodeRunStatus, string> = {
  started: "border-blue-500",
  success: "border-green-500",
  failed: "border-red-500",
  skipped: "border-muted-foreground opacity-60",
  cancelled: "border-amber-500",
};

export default function WorkflowNode({ id, type, data, selected }: NodeProps) {
  const run = useExecutionStore((s) =>
    s.execution?.node_executions?.findLast((n) => n.node_id === id),
  );
  const active = useExecutionStore((s) =>
    ["pending", "running", "cancelling"].includes(s.execution?.status ?? ""),
  );
  const Icon = NODE_ICONS[type as NodeKind];

  return (
    <div
      className={cn(
        "rounded-md border-2 bg-card px-3 py-2 text-sm shadow-sm",
        run
          ? RUN_BORDER[run.status]
          : active
            ? "border-dashed border-muted-foreground"
            : "border-border",
        selected && "ring-2 ring-ring",
      )}
    >
      <Handle type="target" position={Position.Top} />
      <div className="flex items-center gap-2">
        {Icon && <Icon className="size-4" />}
        <span>{data.label as string}</span>
      </div>
      {run && (
        <p className="text-xs text-muted-foreground">
          {run.status}
          {run.duration_ms != null && ` · ${run.duration_ms}ms`}
        </p>
      )}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}