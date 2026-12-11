import { useEffect } from "react";
import { HistoryIcon, PlayIcon, RotateCwIcon } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useVersionStore } from "@/stores/versionStore";
import VersionDetails from "./VersionDetails";

export default function HistoryPanel() {
  const versions = useVersionStore((s) => s.versions);
  const ran = useVersionStore((s) => s.ran);
  const status = useVersionStore((s) => s.status);
  const error = useVersionStore((s) => s.error);
  const selected = useVersionStore((s) => s.selected);
  const load = useVersionStore((s) => s.load);
  const select = useVersionStore((s) => s.select);

  useEffect(() => {
    void load();
  }, [load]);

  if (status === "error") {
    return (
      <div className="flex flex-col items-start gap-2 text-sm">
        <p className="text-destructive">{error}</p>
        <Button size="sm" variant="outline" onClick={() => void load()}>
          <RotateCwIcon /> Retry
        </Button>
      </div>
    );
  }

  if (status !== "ready") {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <EmptyState icon={HistoryIcon} title="No versions yet">
        Every change you make to the pipeline is saved here as a version you
        can compare and restore.
      </EmptyState>
    );
  }

  const latest = versions[0].version;

  return (
    <div className="flex flex-col gap-4">
      {selected != null && <VersionDetails />}

      <section className="flex flex-col gap-1">
        <h3 className="px-1 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Versions
        </h3>
        <ol className="flex flex-col gap-0.5">
          {versions.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                onClick={() =>
                  void select(selected === v.version ? null : v.version)
                }
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 text-left text-sm transition hover:bg-muted",
                  selected === v.version && "border-border bg-muted",
                )}
              >
                <span className="w-9 font-mono text-xs font-semibold">
                  v{v.version}
                </span>
                <span className="flex-1 truncate text-muted-foreground">
                  {formatRelative(v.created_at)}
                </span>
                {ran.has(v.version) && (
                  <Badge variant="outline" title="A run used this version">
                    <PlayIcon />
                    ran
                  </Badge>
                )}
                {v.version === latest && <Badge variant="secondary">current</Badge>}
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
