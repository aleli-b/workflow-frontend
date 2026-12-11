import { ActivityIcon, HistoryIcon, SlidersHorizontalIcon } from "lucide-react";
import HistoryPanel from "@/components/history/HistoryPanel";
import NodeInspector from "@/components/inspector/NodeInspector";
import RunPanel from "@/components/run/RunPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useExecutionStore } from "@/stores/executionStore";
import { useUiStore, type SidebarTab } from "@/stores/uiStore";

export default function Sidebar() {
  const tab = useUiStore((s) => s.tab);
  const setTab = useUiStore((s) => s.setTab);
  const running = useExecutionStore((s) => s.running);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-background xl:w-96">
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as SidebarTab)}
        className="min-h-0 flex-1 gap-0"
      >
        <div className="border-b p-2">
          <TabsList className="w-full">
            <TabsTrigger value="inspector">
              <SlidersHorizontalIcon /> Inspector
            </TabsTrigger>
            <TabsTrigger value="run">
              <ActivityIcon /> Runs
              {running && (
                <span className="size-1.5 animate-pulse rounded-full bg-blue-500" />
              )}
            </TabsTrigger>
            <TabsTrigger value="history">
              <HistoryIcon /> History
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="inspector" className="min-h-0 overflow-y-auto p-4">
          <NodeInspector />
        </TabsContent>
        <TabsContent value="run" className="min-h-0 overflow-y-auto p-4">
          <RunPanel />
        </TabsContent>
        <TabsContent value="history" className="min-h-0 overflow-y-auto p-4">
          <HistoryPanel />
        </TabsContent>
      </Tabs>
    </aside>
  );
}
