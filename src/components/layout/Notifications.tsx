import { useEffect } from "react";
import { toast } from "sonner";
import { formatDuration } from "@/lib/format";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";

export default function Notifications() {
  useEffect(
    () =>
      useCanvasStore.subscribe((state, prev) => {
        // Without a pipeline the full-screen error view shows it instead.
        if (!state.error || state.error === prev.error || !state.pipelineId) return;
        toast.error(state.error);
        state.clearError();
      }),
    [],
  );

  useEffect(
    () =>
      useExecutionStore.subscribe((state, prev) => {
        if (state.error && state.error !== prev.error) toast.error(state.error);

        const run = state.execution;
        const before = prev.execution;
        if (!run || before?.id !== run.id || !prev.running || state.running) return;
        if (run.status === "success") {
          toast.success("Run succeeded", {
            description: `Finished in ${formatDuration(run.total_duration_ms)}.`,
          });
        } else if (run.status === "failed") {
          toast.error("Run failed", { description: run.error ?? undefined });
        } else if (run.status === "cancelled") {
          toast("Run cancelled");
        }
      }),
    [],
  );

  return null;
}
