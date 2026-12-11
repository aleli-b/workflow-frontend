import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
} from "@xyflow/react";
import { MousePointerClickIcon } from "lucide-react";
import WorkflowNode from "@/components/nodes/WorkflowNode";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";
import { useUiStore } from "@/stores/uiStore";

const nodeTypes = {
  log: WorkflowNode,
  delay: WorkflowNode,
  http: WorkflowNode,
  default: WorkflowNode,
};

export default function Editor() {
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const onNodesChange = useCanvasStore((s) => s.onNodesChange);
  const onEdgesChange = useCanvasStore((s) => s.onEdgesChange);
  const connect = useCanvasStore((s) => s.connect);
  const moveNodes = useCanvasStore((s) => s.moveNodes);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const deleteEdges = useCanvasStore((s) => s.deleteEdges);
  const running = useExecutionStore((s) => s.running);
  const setTab = useUiStore((s) => s.setTab);

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={connect}
        onNodeClick={() => setTab("inspector")}
        onNodeDragStop={(_, __, dragged) => moveNodes(dragged)}
        onNodesDelete={deleteNodes}
        onEdgesDelete={deleteEdges}
        fitView
        fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
        defaultEdgeOptions={{ animated: true, style: { strokeWidth: 1.5 } }}
        nodesConnectable={!running}
        deleteKeyCode={running ? null : ["Backspace", "Delete"]}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable className="rounded-lg border" />
      </ReactFlow>

      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="grid size-12 place-items-center rounded-full border bg-background text-muted-foreground shadow-sm">
              <MousePointerClickIcon className="size-5" />
            </div>
            <p className="text-sm font-medium">Your pipeline is empty</p>
            <p className="max-w-64 text-xs text-muted-foreground">
              Add a step from the left panel, then connect steps to define the
              order they run in.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
