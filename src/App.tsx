import { useEffect } from "react";
import { ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Button } from "@/components/ui/button";
import Toolbar from "./components/toolbar/Toolbar";
import { useCanvasStore } from "./stores/canvasStore";

export default function App() {
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const pipelineId = useCanvasStore((s) => s.pipelineId);
  const status = useCanvasStore((s) => s.status);
  const error = useCanvasStore((s) => s.error);
  const load = useCanvasStore((s) => s.load);
  const onNodesChange = useCanvasStore((s) => s.onNodesChange);
  const onEdgesChange = useCanvasStore((s) => s.onEdgesChange);
  const connect = useCanvasStore((s) => s.connect);
  const moveNodes = useCanvasStore((s) => s.moveNodes);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const deleteEdges = useCanvasStore((s) => s.deleteEdges);

  useEffect(() => {
    load();
  }, [load]);

  if (!pipelineId) {
    return (
      <div className="grid h-screen place-items-center">
        {status === "error" ? (
          <div className="flex flex-col items-center gap-2">
            <p className="text-destructive">{error}</p>
            <Button onClick={() => load()}>Retry</Button>
          </div>
        ) : (
          <p className="text-muted-foreground">Loading…</p>
        )}
      </div>
    );
  }

  return (
    <div style={{ width: "100vw", height: "100vh" }} className="flex">
      <Toolbar />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={connect}
        onNodeDragStop={(_, __, dragged) => moveNodes(dragged)}
        onNodesDelete={deleteNodes}
        onEdgesDelete={deleteEdges}
        fitView
        defaultEdgeOptions={{ animated: true }}
      />
    </div>
  );
}