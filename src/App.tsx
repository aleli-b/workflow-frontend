import { ReactFlow } from '@xyflow/react';
import { useCanvasStore } from './stores/canvasStore';
import '@xyflow/react/dist/style.css';
import Toolbar from './components/toolbar/Toolbar';

export default function App() {
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const onNodesChange = useCanvasStore((s) => s.onNodesChange);
  const onEdgesChange = useCanvasStore((s) => s.onEdgesChange);
  const onConnect = useCanvasStore((s) => s.onConnect);

  return (
    <div style={{ width: '100vw', height: '100vh' }} className="flex">
      <Toolbar />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
        defaultEdgeOptions={{ animated: true }}
      />
    </div>
  );
}