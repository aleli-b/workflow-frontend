import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { describeConfig, metaOf } from "@/components/nodes/nodeMeta";
import type { DiffNodeData } from "@/lib/diff";
import { cn } from "@/lib/utils";
import { CHANGE_STYLE } from "./changeStyle";

const HANDLE_CLASS = "size-2! border-0! bg-muted-foreground/40!";

export default function DiffNode({ data }: NodeProps<Node<DiffNodeData>>) {
  const { icon: Icon, chip } = metaOf(data.kind);
  const style = data.change ? CHANGE_STYLE[data.change] : null;

  return (
    <div
      className={cn(
        "relative w-56 rounded-xl border-2 bg-card shadow-sm",
        style?.node ?? "border-border opacity-80",
      )}
    >
      {style && (
        <span
          className={cn(
            "absolute -top-2.5 right-3 rounded-full px-2 py-0.5 text-[10px] font-semibold",
            style.tag,
          )}
        >
          {style.label}
        </span>
      )}
      <Handle type="target" position={Position.Top} isConnectable={false} className={HANDLE_CLASS} />
      <div className="flex items-center gap-2.5 p-3">
        <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg", chip)}>
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-sm font-medium",
              data.change === "removed" && "line-through decoration-red-400",
            )}
          >
            {data.label}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {describeConfig(data.kind, data.config)}
          </p>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} isConnectable={false} className={HANDLE_CLASS} />
    </div>
  );
}
