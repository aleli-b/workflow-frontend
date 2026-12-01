import { Trash2Icon } from "lucide-react";
import { useCanvasStore } from "../../stores/canvasStore";
import { Button } from "../ui/button";

export default function Toolbar() {
  const setNodes = useCanvasStore((s) => s.setNodes);
  const setEdges = useCanvasStore((s) => s.setEdges);
  const deleteNode = useCanvasStore((s) => s.deleteNode);
  const nodes = useCanvasStore((s) => s.nodes);

  const selected = nodes.filter((node) => node.selected);

  return (
    <div className="flex flex-col justify-between gap-2 p-2 border-r">
      <div>
        {selected.length > 0
          ? selected.map((node) => (
              <div key={node.id} className="flex items-center gap-2">
                <p>{node.data.label as string}</p>
                <Button className="p-2 rounded-full" onClick={() => deleteNode(node.id)}>
                  <Trash2Icon />
                </Button>
              </div>
            ))
          : "No nodes selected"}
      </div>
      <div>
        <Button
          onClick={() => {
            setNodes([]);
            setEdges([]);
          }}
        >
          Reset
        </Button>
        <Button
          onClick={() => {
            setNodes([
              ...nodes,
              {
                id: `n${nodes.length + 1}`,
                position: { x: 0, y: nodes.length * 100 },
                data: { label: `Node ${nodes.length + 1}` },
              },
            ]);
          }}
        >
          Add Node
        </Button>
      </div>
    </div>
  );
}
