import { useEffect } from "react";
import { ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Button } from "@/components/ui/button";
import NodeInspector from "./components/inspector/NodeInspector";
import RunPanel from "./components/inspector/RunPanel";
import WorkflowNode from "./components/nodes/WorkflowNode";
import Toolbar from "./components/toolbar/Toolbar";
import { useCanvasStore } from "./stores/canvasStore";
import { useExecutionStore } from "./stores/executionStore";

const nodeTypes = {
  log: WorkflowNode,
  delay: WorkflowNode,
  http: WorkflowNode,
};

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

  const resume = useExecutionStore((s) => s.resume);
  const running = useExecutionStore((s) => s.running);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (pipelineId) resume(pipelineId);
  }, [pipelineId, resume]);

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

      <div className="min-w-0 flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={connect}
          onNodeDragStop={(_, __, dragged) => moveNodes(dragged)}
          onNodesDelete={deleteNodes}
          onEdgesDelete={deleteEdges}
          fitView
          defaultEdgeOptions={{ animated: true }}
          nodesConnectable={!running}
          deleteKeyCode={running ? null : "Backspace"}
        />
      </div>

      <aside className="flex w-80 flex-col gap-4 overflow-y-auto border-l p-3">
        <NodeInspector />
        <RunPanel />
      </aside>
    </div>
  );
}