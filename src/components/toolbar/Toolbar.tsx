import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";
import { useCanvasStore } from "@/stores/canvasStore";

export default function Toolbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const nodes = useCanvasStore((s) => s.nodes);
  const error = useCanvasStore((s) => s.error);
  const addNode = useCanvasStore((s) => s.addNode);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const clearError = useCanvasStore((s) => s.clearError);

  const selected = nodes.filter((node) => node.selected);

  return (
    <div className="flex flex-col justify-between gap-2 p-2 border-r">
      <div>
        {selected.length > 0
          ? selected.map((node) => (
              <div key={node.id} className="flex items-center gap-2">
                <p>{node.data.label as string}</p>
                <Button
                  className="p-2 rounded-full"
                  onClick={() => deleteNodes([node])}
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))
          : "No nodes selected"}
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
        <Button onClick={() => addNode()}>Add Node</Button>
        <Button
          variant="outline"
          disabled={nodes.length === 0}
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