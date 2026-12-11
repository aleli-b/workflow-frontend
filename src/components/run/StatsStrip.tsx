import { formatDuration, formatPercent, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useStatsStore } from "@/stores/statsStore";

const rateColor = (rate: number) =>
  rate >= 0.9 ? "bg-emerald-500" : rate >= 0.6 ? "bg-amber-500" : "bg-red-500";

export default function StatsStrip() {
  const stats = useStatsStore((s) => s.stats);
  const rate = stats?.success_rate ?? null;

  return (
    <section className="rounded-xl border p-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Pipeline health
        </h3>
        <span className="text-xs text-muted-foreground">
          {stats?.total_runs ?? 0} {stats?.total_runs === 1 ? "run" : "runs"}
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums">
          {formatPercent(rate)}
        </span>
        <span className="text-xs text-muted-foreground">success rate</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        {rate != null && (
          <div
            className={cn("h-full rounded-full transition-all", rateColor(rate))}
            style={{ width: `${rate * 100}%` }}
          />
        )}
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <Metric label="Median" value={formatDuration(stats?.median_duration_ms)} />
        <Metric
          label="Avg (last 10)"
          value={formatDuration(stats?.rolling_avg_duration_ms)}
        />
        <Metric label="Last run" value={formatRelative(stats?.last_run_at)} />
      </dl>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Updated about once a minute.
      </p>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
