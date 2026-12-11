import { useEffect } from "react";
import "@xyflow/react/dist/style.css";
import { LoaderCircleIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import Editor from "./components/canvas/Editor";
import DiffCanvas from "./components/history/DiffCanvas";
import Notifications from "./components/layout/Notifications";
import Sidebar from "./components/layout/Sidebar";
import NodePalette from "./components/toolbar/NodePalette";
import TopBar from "./components/toolbar/TopBar";
import { Button } from "./components/ui/button";
import { Toaster } from "./components/ui/sonner";
import { useCanvasStore } from "./stores/canvasStore";
import { useExecutionStore } from "./stores/executionStore";
import { useStatsStore } from "./stores/statsStore";
import { useVersionStore } from "./stores/versionStore";

export default function App() {
  const pipelineId = useCanvasStore((s) => s.pipelineId);
  const status = useCanvasStore((s) => s.status);
  const error = useCanvasStore((s) => s.error);
  const load = useCanvasStore((s) => s.load);
  const resume = useExecutionStore((s) => s.resume);
  const loadStats = useStatsStore((s) => s.load);
  const previewing = useVersionStore((s) => s.selected != null);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!pipelineId) return;
    resume(pipelineId);
    loadStats(pipelineId);
  }, [pipelineId, resume, loadStats]);

  if (!pipelineId) {
    return (
      <div className="grid h-screen place-items-center">
        {status === "error" ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <TriangleAlertIcon className="size-6 text-destructive" />
            <div>
              <p className="font-medium">Couldn't load your pipeline</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <Button variant="outline" onClick={() => load()}>
              <RotateCwIcon /> Try again
            </Button>
          </div>
        ) : (
          <LoaderCircleIcon className="size-6 animate-spin text-muted-foreground" />
        )}
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <NodePalette />
        <main className="relative min-w-0 flex-1 bg-muted/20">
          {previewing ? <DiffCanvas /> : <Editor />}
        </main>
        <Sidebar />
      </div>
      <Notifications />
      <Toaster position="bottom-center" />
    </div>
  );
}
