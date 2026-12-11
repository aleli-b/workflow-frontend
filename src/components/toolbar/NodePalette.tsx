import { PlusIcon, Trash2Icon } from "lucide-react";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { NODE_META } from "@/components/nodes/nodeMeta";
import { NODE_KINDS } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";
import { useVersionStore } from "@/stores/versionStore";

export default function NodePalette() {
  const nodes = useCanvasStore((s) => s.nodes);
  const addNode = useCanvasStore((s) => s.addNode);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const running = useExecutionStore((s) => s.running);
  const previewing = useVersionStore((s) => s.selected != null);
  const locked = running || previewing;

  return (
    <aside className="flex w-52 shrink-0 flex-col border-r bg-muted/30 xl:w-60">
      <div className="flex flex-col gap-2 p-3">
        <p className="px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Add a step
        </p>
        {NODE_KINDS.map((kind) => {
          const { icon: Icon, name, description, chip } = NODE_META[kind];
          return (
            <button
              key={kind}
              type="button"
              disabled={locked}
              onClick={() => void addNode(kind)}
              className="group flex items-center gap-3 rounded-lg border bg-background p-2.5 text-left transition hover:border-foreground/20 hover:shadow-sm disabled:pointer-events-none disabled:opacity-50"
            >
              <div className={cn("grid size-8 shrink-0 place-items-center rounded-md", chip)}>
                <Icon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {description}
                </p>
              </div>
              <PlusIcon className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
            </button>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col gap-3 border-t p-3">
        <ul className="flex flex-col gap-1.5 px-1 text-xs text-muted-foreground">
          <li>Drag from a node's bottom dot to connect it.</li>
          <li>
            Select and press <Kbd>⌫</Kbd> to delete.
          </li>
          <li>Steps run top to bottom along connections.</li>
        </ul>
        <ConfirmDialog
          trigger={
            <>
              <Trash2Icon /> Clear canvas
            </>
          }
          triggerVariant="ghost"
          triggerClassName="justify-start text-muted-foreground"
          disabled={nodes.length === 0 || locked}
          title="Clear the canvas?"
          description={`This deletes all ${nodes.length} steps and their connections. You can bring them back from History.`}
          confirmLabel="Clear canvas"
          destructive
          onConfirm={() => deleteNodes(nodes)}
        />
      </div>
    </aside>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border bg-background px-1 font-sans text-[10px]">
      {children}
    </kbd>
  );
}
