import { LogOutIcon, PlayIcon, SquareIcon, WorkflowIcon } from "lucide-react";
import { StatusBadge } from "@/components/run/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useAuthStore } from "@/stores/authStore";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";
import { useUiStore } from "@/stores/uiStore";

export default function TopBar() {
  const pipelineId = useCanvasStore((s) => s.pipelineId);
  const pipelineName = useCanvasStore((s) => s.pipelineName);
  const hasNodes = useCanvasStore((s) => s.nodes.length > 0);

  const status = useExecutionStore((s) => s.execution?.status);
  const running = useExecutionStore((s) => s.running);
  const run = useExecutionStore((s) => s.run);
  const cancel = useExecutionStore((s) => s.cancel);
  const setTab = useUiStore((s) => s.setTab);

  const start = () => {
    if (!pipelineId) return;
    setTab("run");
    void run(pipelineId);
  };

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <div className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
          <WorkflowIcon className="size-4" />
        </div>
        Workflow
      </div>
      <Separator orientation="vertical" className="my-4" />
      <span className="truncate text-sm text-muted-foreground">
        {pipelineName}
      </span>
      {status && <StatusBadge status={status} />}

      <div className="ml-auto flex items-center gap-2">
        {running ? (
          <Button
            variant="destructive"
            disabled={status === "cancelling"}
            onClick={() => void cancel()}
          >
            <SquareIcon className="fill-current" />
            {status === "cancelling" ? "Stopping…" : "Stop"}
          </Button>
        ) : (
          <Button
            disabled={!pipelineId || !hasNodes}
            onClick={start}
            title={hasNodes ? "Run the pipeline" : "Add a node first"}
          >
            <PlayIcon className="fill-current" />
            Run
          </Button>
        )}
        <UserMenu />
      </div>
    </header>
  );
}

function UserMenu() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" title={user.username} />}
      >
        <span className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold uppercase">
          {user.username.slice(0, 1)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <p className="text-sm font-medium text-foreground">{user.username}</p>
            <p className="truncate font-normal">{user.email}</p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void logout()}>
          <LogOutIcon />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
