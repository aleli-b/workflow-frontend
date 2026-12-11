import { ArrowRightIcon, RotateCcwIcon, XIcon } from "lucide-react";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fieldChanges, type Change } from "@/lib/diff";
import { formatValue } from "@/lib/format";
import type { ApiNode, VersionDiff } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { useExecutionStore } from "@/stores/executionStore";
import { useVersionStore } from "@/stores/versionStore";
import { CHANGE_STYLE } from "./changeStyle";

export default function VersionDetails() {
  const selected = useVersionStore((s) => s.selected);
  const preview = useVersionStore((s) => s.preview);
  const restoring = useVersionStore((s) => s.restoring);
  const select = useVersionStore((s) => s.select);
  const rollback = useVersionStore((s) => s.rollback);
  const running = useExecutionStore((s) => s.running);

  if (selected == null) return null;
  const ready = preview?.version === selected;

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Version {selected}</h3>
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={() => void select(null)}
          title="Close"
        >
          <XIcon />
        </Button>
      </div>

      {!ready ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-16" />
        </div>
      ) : !preview.diff ? (
        <p className="text-xs text-muted-foreground">
          This is the current version of the pipeline.
        </p>
      ) : (
        <>
          <ChangeList diff={preview.diff} />
          <ConfirmDialog
            trigger={
              <>
                <RotateCcwIcon /> Restore v{selected}
              </>
            }
            triggerVariant="default"
            disabled={running || restoring}
            title={`Restore version ${selected}?`}
            description="The canvas will be replaced with this version. Nothing is lost: the current state stays in history as an earlier version."
            confirmLabel="Restore"
            onConfirm={() => rollback(selected)}
          />
          {running && (
            <p className="text-xs text-muted-foreground">
              You can restore once the current run finishes.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function ChangeList({ diff }: { diff: VersionDiff }) {
  const { nodes, edges } = diff;
  const edited = nodes.modified.filter((m) => m.fields.some((f) => f !== "position"));
  const moved = nodes.modified.filter((m) => m.fields.every((f) => f === "position"));
  const nothing =
    !nodes.added.length && !nodes.removed.length && !nodes.modified.length &&
    !edges.added.length && !edges.removed.length;

  if (nothing) {
    return (
      <p className="text-xs text-muted-foreground">
        No differences from the current version.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-xs">
      <p className="text-muted-foreground">
        Changes made since this version. Restoring undoes them.
      </p>
      <ul className="flex flex-col gap-2">
        {nodes.added.map((n) => (
          <NodeRow key={n.id} change="added" node={n} />
        ))}
        {nodes.removed.map((n) => (
          <NodeRow key={n.id} change="removed" node={n} />
        ))}
        {edited.map((m) => (
          <NodeRow key={m.id} change="modified" node={m.after}>
            <ul className="mt-1 flex flex-col gap-0.5 pl-4">
              {fieldChanges(m.before, m.after).map((c) => (
                <li key={c.field} className="flex flex-wrap items-center gap-1 text-muted-foreground">
                  <span className="font-medium text-foreground">{c.field}</span>
                  <span className="font-mono line-through decoration-red-400">
                    {formatValue(c.before)}
                  </span>
                  <ArrowRightIcon className="size-3" />
                  <span className="font-mono text-foreground">{formatValue(c.after)}</span>
                </li>
              ))}
              {m.fields.includes("position") && <li className="text-muted-foreground">moved</li>}
            </ul>
          </NodeRow>
        ))}
        {moved.length > 0 && (
          <li className="flex items-start gap-2">
            <Dot change="moved" />
            <span className="text-muted-foreground">
              Moved {moved.map((m) => m.after.label).join(", ")}
            </span>
          </li>
        )}
      </ul>
      {(edges.added.length > 0 || edges.removed.length > 0) && (
        <p className="text-muted-foreground">
          Connections:{" "}
          {edges.added.length > 0 && (
            <span className="text-emerald-700">+{edges.added.length} added</span>
          )}
          {edges.added.length > 0 && edges.removed.length > 0 && " · "}
          {edges.removed.length > 0 && (
            <span className="text-red-700">−{edges.removed.length} removed</span>
          )}
        </p>
      )}
    </div>
  );
}

function NodeRow({
  change,
  node,
  children,
}: {
  change: Change;
  node: ApiNode;
  children?: React.ReactNode;
}) {
  return (
    <li>
      <div className="flex items-center gap-2">
        <Dot change={change} />
        <span className={cn("font-medium", change === "removed" && "line-through")}>
          {node.label}
        </span>
        <span className="text-muted-foreground">
          {CHANGE_STYLE[change].label.toLowerCase()}
        </span>
      </div>
      {children}
    </li>
  );
}

function Dot({ change }: { change: Change }) {
  return (
    <span className={cn("mt-0.5 size-2 shrink-0 rounded-full", CHANGE_STYLE[change].dot)} />
  );
}
