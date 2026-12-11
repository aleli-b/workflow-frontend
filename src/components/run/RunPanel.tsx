import { useEffect, useRef, useState } from "react";
import { ChevronRightIcon, PlayIcon } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatDuration, formatRelative, formatTime } from "@/lib/format";
import type { Execution, LogLine, VersionSnapshot } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";
import StatsStrip from "./StatsStrip";
import { StatusBadge, StatusIcon } from "./StatusBadge";

export default function RunPanel() {
  const execution = useExecutionStore((s) => s.execution);
  const running = useExecutionStore((s) => s.running);
  const error = useExecutionStore((s) => s.error);

  return (
    <div className="flex flex-col gap-4">
      <StatsStrip />
      {execution ? (
        <CurrentRun execution={execution} />
      ) : running ? (
        <p className="text-sm text-muted-foreground">Starting run…</p>
      ) : error ? (
        <ErrorBox>{error}</ErrorBox>
      ) : (
        <EmptyState icon={PlayIcon} title="No runs yet">
          Press Run to execute the pipeline. Progress and logs show up here
          live.
        </EmptyState>
      )}
    </div>
  );
}

function CurrentRun({ execution }: { execution: Execution }) {
  const logs = useExecutionStore((s) => s.logs);
  const running = useExecutionStore((s) => s.running);
  const error = useExecutionStore((s) => s.error);
  const clear = useExecutionStore((s) => s.clear);
  const labelOf = useNodeLabels(execution);
  const runs = execution.node_executions ?? [];

  return (
    <>
      <section className="flex flex-col gap-3 rounded-xl border p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Latest run
          </h3>
          {!running && (
            <Button size="xs" variant="ghost" onClick={clear}>
              Clear
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <StatusBadge status={execution.status} />
          {execution.total_duration_ms != null && (
            <span className="tabular-nums">
              {formatDuration(execution.total_duration_ms)}
            </span>
          )}
          {execution.pipeline_version != null && (
            <Badge variant="outline">v{execution.pipeline_version}</Badge>
          )}
          <span className="ml-auto">
            {formatRelative(execution.started_at ?? execution.created_at)}
          </span>
        </div>
        {(execution.error || error) && (
          <ErrorBox>{execution.error ?? error}</ErrorBox>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="px-1 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Steps
        </h3>
        {runs.length === 0 ? (
          <p className="px-1 text-xs text-muted-foreground">
            {running ? "Waiting for the first step…" : "No steps ran."}
          </p>
        ) : (
          <ol className="flex flex-col">
            {runs.map((r) => (
              <li key={r.id} className="rounded-lg px-1 py-1.5">
                <div className="flex items-center gap-2 text-sm">
                  <StatusIcon status={r.status} />
                  <span className="min-w-0 flex-1 truncate">{labelOf(r.node_id)}</span>
                  {r.attempt > 1 && (
                    <Badge variant="outline">attempt {r.attempt}</Badge>
                  )}
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDuration(r.duration_ms)}
                  </span>
                </div>
                {r.error && (
                  <p className="mt-1 pl-6 text-xs text-red-700">{r.error}</p>
                )}
                {r.output && (
                  <details className="group mt-1 pl-6">
                    <summary className="flex cursor-pointer list-none items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <ChevronRightIcon className="size-3 transition group-open:rotate-90" />
                      Output
                    </summary>
                    <pre className="mt-1 max-h-40 overflow-auto rounded-md bg-muted p-2 text-[11px]">
                      {JSON.stringify(r.output, null, 2)}
                    </pre>
                  </details>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="px-1 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Logs
        </h3>
        <LogView logs={logs} running={running} />
      </section>
    </>
  );
}

function LogView({ logs, running }: { logs: LogLine[]; running: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [logs]);

  return (
    <div
      ref={ref}
      onScroll={(e) => {
        const el = e.currentTarget;
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
      }}
      className="h-56 overflow-y-auto rounded-lg bg-zinc-950 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-300"
    >
      {logs.length === 0 ? (
        <p className="text-zinc-500">
          {running ? "Waiting for output…" : "No log output."}
        </p>
      ) : (
        logs.map((l) => (
          <div key={l.id} className="flex gap-2">
            <span className="shrink-0 text-zinc-500">{formatTime(l.created_at)}</span>
            <span
              className={cn(
                "break-all whitespace-pre-wrap",
                l.level === "error" && "text-red-400",
                l.level === "warning" && "text-amber-300",
              )}
            >
              {l.message}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-700">
      {children}
    </p>
  );
}

// Steps deleted since the run still have rows; name them from the run's version.
function useNodeLabels(execution: Execution) {
  const nodes = useCanvasStore((s) => s.nodes);
  const pipelineId = useCanvasStore((s) => s.pipelineId);
  const [archived, setArchived] = useState<{
    version: number;
    labels: Record<string, string>;
  } | null>(null);

  const version = execution.pipeline_version;
  const current = new Map(nodes.map((n) => [n.id, n.data.label as string]));
  const missing = (execution.node_executions ?? []).some(
    (r) => !current.has(r.node_id),
  );
  const fetched = archived?.version === version;

  useEffect(() => {
    if (!missing || version == null || !pipelineId || fetched) return;
    let stale = false;
    api<{ snapshot: VersionSnapshot }>(`/pipelines/${pipelineId}/versions/${version}`)
      .then(({ snapshot }) => {
        if (stale) return;
        setArchived({
          version,
          labels: Object.fromEntries(snapshot.nodes.map((n) => [n.id, n.label])),
        });
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [missing, version, pipelineId, fetched]);

  return (id: string) =>
    current.get(id) ??
    (fetched ? archived?.labels[id] : undefined) ??
    "Deleted step";
}
