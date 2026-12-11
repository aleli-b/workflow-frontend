import { PlayIcon, SquareIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NODE_ICONS } from "@/components/nodes/nodeMeta";
import { NODE_DEFAULTS, NODE_KINDS } from "@/lib/graph";
import { useAuthStore } from "@/stores/authStore";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";

export default function Toolbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const nodes = useCanvasStore((s) => s.nodes);
  const pipelineId = useCanvasStore((s) => s.pipelineId);
  const error = useCanvasStore((s) => s.error);
  const addNode = useCanvasStore((s) => s.addNode);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const clearError = useCanvasStore((s) => s.clearError);

  const running = useExecutionStore((s) => s.running);
  const status = useExecutionStore((s) => s.execution?.status);
  const run = useExecutionStore((s) => s.run);
  const cancel = useExecutionStore((s) => s.cancel);

  const stopping = status === "cancelling";

  return (
    <div className="flex w-48 flex-col justify-between gap-2 border-r p-2">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium uppercase text-muted-foreground">
          Add node
        </p>
        {NODE_KINDS.map((kind) => {
          const Icon = NODE_ICONS[kind];
          return (
            <Button
              key={kind}
              variant="outline"
              disabled={running}
              onClick={() => addNode(kind)}
            >
              <Icon /> {NODE_DEFAULTS[kind].label}
            </Button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        {error && (
          <button
            type="button"
            onClick={clearError}
            className="text-left text-sm text-destructive"
            title="Dismiss"
          >
            {error}
          </button>
        )}
        {running ? (
          <Button
            variant="destructive"
            disabled={stopping}
            onClick={() => void cancel()}
          >
            <SquareIcon /> {stopping ? "Stopping…" : "Stop"}
          </Button>
        ) : (
          <Button
            disabled={!pipelineId || nodes.length === 0}
            onClick={() => pipelineId && run(pipelineId)}
          >
            <PlayIcon /> Run
          </Button>
        )}
        <Button
          variant="outline"
          disabled={nodes.length === 0 || running}
          onClick={() => deleteNodes(nodes)}
        >
          Clear all
        </Button>
        <p>{user?.username}</p>
        <Button onClick={logout}>Logout</Button>
      </div>
    </div>
  );
}