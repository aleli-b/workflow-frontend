import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
} from "@xyflow/react";
import { ArrowLeftIcon, LoaderCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildDiffGraph, type Change } from "@/lib/diff";
import { cn } from "@/lib/utils";
import { useVersionStore } from "@/stores/versionStore";
import { CHANGE_STYLE } from "./changeStyle";
import DiffNode from "./DiffNode";

const nodeTypes = { diff: DiffNode };
const LEGEND: Change[] = ["added", "removed", "modified", "moved"];

export default function DiffCanvas() {
  const preview = useVersionStore((s) => s.preview);
  const selected = useVersionStore((s) => s.selected);
  const latest = useVersionStore((s) => s.versions[0]?.version);
  const select = useVersionStore((s) => s.select);

  const graph = useMemo(
    () => preview && buildDiffGraph(preview.snapshot, preview.diff),
    [preview],
  );

  if (!preview || !graph || preview.version !== selected) {
    return (
      <div className="grid h-full place-items-center text-muted-foreground">
        <LoaderCircleIcon className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <>
      <ReactFlow
        key={preview.version}
        nodes={graph.nodes}
        edges={graph.edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        deleteKeyCode={null}
        fitView
        fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>

      <div className="absolute top-3 left-3 flex items-center gap-4 rounded-xl border bg-background/95 py-1.5 pr-1.5 pl-3 text-xs shadow-sm backdrop-blur">
        <span className="font-medium">
          {preview.diff
            ? `Changes since v${preview.version} (current: v${latest})`
            : `v${preview.version} · current version`}
        </span>
        {preview.diff && (
          <div className="flex items-center gap-3 text-muted-foreground">
            {LEGEND.map((change) => (
              <span key={change} className="flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", CHANGE_STYLE[change].dot)} />
                {CHANGE_STYLE[change].label}
              </span>
            ))}
          </div>
        )}
        <Button size="sm" variant="outline" onClick={() => void select(null)}>
          <ArrowLeftIcon />
          Back to editor
        </Button>
      </div>
    </>
  );
}
