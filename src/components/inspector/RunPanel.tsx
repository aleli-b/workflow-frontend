import { Button } from "@/components/ui/button";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";

const COLOR: Record<string, string> = {
  success: "text-green-600",
  failed: "text-red-600",
  skipped: "text-muted-foreground",
  started: "text-blue-600",
  running: "text-blue-600",
  pending: "text-muted-foreground",
};

export default function RunPanel() {
  const execution = useExecutionStore((s) => s.execution);
  const logs = useExecutionStore((s) => s.logs);
  const running = useExecutionStore((s) => s.running);
  const error = useExecutionStore((s) => s.error);
  const clear = useExecutionStore((s) => s.clear);
  const nodes = useCanvasStore((s) => s.nodes);

  const labelOf = (id: string) =>
    (nodes.find((n) => n.id === id)?.data.label as string | undefined) ??
    "deleted node";

  if (!execution && !running && !error) return null;

  return (
    <section className="flex flex-col gap-2 border-t pt-3 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Last run</h2>
        {!running && (
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear
          </Button>
        )}
      </div>

      {running && !execution && (
        <p className="text-muted-foreground">Running…</p>
      )}
      {error && <p className="text-destructive">{error}</p>}

      {execution && (
        <>
          <p className={COLOR[execution.status]}>
            {execution.status}
            {execution.total_duration_ms != null &&
              ` · ${execution.total_duration_ms}ms`}
          </p>
          {execution.error && (
            <p className="text-destructive">{execution.error}</p>
          )}

          <ul className="flex flex-col gap-1">
            {execution.node_executions?.map((r) => (
              <li key={r.id}>
                <span className={COLOR[r.status]}>{r.status}</span>{" "}
                {labelOf(r.node_id)}
                {r.duration_ms != null && (
                  <span className="text-muted-foreground">
                    {" "}
                    · {r.duration_ms}ms
                  </span>
                )}
                {r.error && <p className="text-destructive">{r.error}</p>}
                {r.output && (
                  <details>
                    <summary className="cursor-pointer text-muted-foreground">
                      output
                    </summary>
                    <pre className="max-h-32 overflow-auto text-xs">
                      {JSON.stringify(r.output, null, 2)}
                    </pre>
                  </details>
                )}
              </li>
            ))}
          </ul>

          <h3 className="font-medium">Logs</h3>
          <ul className="max-h-40 overflow-auto font-mono text-xs">
            {logs.map((l) => (
              <li
                key={l.id}
                className={l.level === "error" ? "text-destructive" : ""}
              >
                {l.message}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}