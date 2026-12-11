import { Handle, Position, type NodeProps } from "@xyflow/react";
import { StatusIcon } from "@/components/run/StatusBadge";
import { STATUS, TONE_BORDER } from "@/components/run/status";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useExecutionStore } from "@/stores/executionStore";
import { describeConfig, metaOf } from "./nodeMeta";

const HANDLE_CLASS =
  "size-2.5! border-2! border-background! bg-muted-foreground/60!";

export default function WorkflowNode({ id, type, data, selected }: NodeProps) {
  const run = useExecutionStore((s) =>
    s.execution?.node_executions?.findLast((n) => n.node_id === id),
  );
  const waiting = useExecutionStore((s) => s.running);
  const { icon: Icon, chip } = metaOf(type);
  const { label, config } = data as {
    label: string;
    config: Record<string, unknown>;
  };

  return (
    <div
      className={cn(
        "w-56 rounded-xl border-2 bg-card shadow-sm transition-[border-color,box-shadow,opacity]",
        run
          ? TONE_BORDER[STATUS[run.status].tone]
          : waiting
            ? "border-dashed border-muted-foreground/30"
            : "border-border",
        selected && "ring-4 ring-primary/10",
        selected && !run && "border-primary/60",
      )}
    >
      <Handle type="target" position={Position.Top} className={HANDLE_CLASS} />
      <div className="flex items-center gap-2.5 p-3">
        <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg", chip)}>
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{label}</p>
          <p className="truncate text-xs text-muted-foreground">
            {describeConfig(type, config)}
          </p>
        </div>
        {run && <StatusIcon status={run.status} />}
      </div>
      {run && (run.duration_ms != null || run.error) && (
        <div className="flex items-center justify-between gap-2 border-t px-3 py-1.5 text-[11px] text-muted-foreground">
          <span className="truncate">{run.error ?? STATUS[run.status].label}</span>
          {run.duration_ms != null && (
            <span className="shrink-0 tabular-nums">
              {formatDuration(run.duration_ms)}
            </span>
          )}
        </div>
      )}
      <Handle type="source" position={Position.Bottom} className={HANDLE_CLASS} />
    </div>
  );
}
