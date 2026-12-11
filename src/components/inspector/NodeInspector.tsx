import { useState } from "react";
import type { Node } from "@xyflow/react";
import { LoaderCircleIcon, LockIcon, MousePointerClickIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import EmptyState from "@/components/common/EmptyState";
import { metaOf } from "@/components/nodes/nodeMeta";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export default function NodeInspector() {
  const nodes = useCanvasStore((s) => s.nodes);
  const selected = nodes.filter((n) => n.selected);

  if (selected.length !== 1) {
    return (
      <EmptyState icon={MousePointerClickIcon} title="No step selected">
        {selected.length > 1
          ? `${selected.length} steps selected. Select a single step to edit it.`
          : "Click a step on the canvas to edit its settings."}
      </EmptyState>
    );
  }
  return <InspectorForm key={selected[0].id} node={selected[0]} />;
}

const validate = (type: string | undefined, label: string, config: Record<string, unknown>) => {
  if (!label.trim()) return "Label can't be empty";
  if (type === "delay") {
    const s = config.seconds as number;
    if (!Number.isFinite(s) || s < 0 || s > 30) return "Seconds must be between 0 and 30";
  }
  if (type === "http" && !/^https?:\/\/\S+$/.test(String(config.url ?? ""))) {
    return "URL must start with http:// or https://";
  }
  return null;
};

function InspectorForm({ node }: { node: Node }) {
  const updateNode = useCanvasStore((s) => s.updateNode);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const running = useExecutionStore((s) => s.running);
  const data = node.data as { label: string; config: Record<string, unknown> };
  const { icon: Icon, name, chip } = metaOf(node.type);

  const [label, setLabel] = useState(data.label);
  const [config, setConfig] = useState(data.config);
  const [saving, setSaving] = useState(false);

  const setField = (key: string, value: unknown) =>
    setConfig((c) => ({ ...c, [key]: value }));

  const dirty =
    label !== data.label || JSON.stringify(config) !== JSON.stringify(data.config);
  const invalid = validate(node.type, label, config);
  const seconds = config.seconds as number;

  const save = async () => {
    setSaving(true);
    const ok = await updateNode(node.id, { label: label.trim(), config });
    setSaving(false);
    if (ok) toast.success("Step saved");
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty && !invalid) void save();
      }}
    >
      <div className="flex items-center gap-3">
        <div className={cn("grid size-10 shrink-0 place-items-center rounded-lg", chip)}>
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium">{data.label}</p>
          <p className="text-xs text-muted-foreground">{name}</p>
        </div>
      </div>

      {running && (
        <p className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          <LockIcon className="size-3.5" />
          Editing is locked while the pipeline runs.
        </p>
      )}

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="label">Label</FieldLabel>
          <Input
            id="label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            disabled={running}
          />
        </Field>

        {node.type === "log" && (
          <Field>
            <FieldLabel htmlFor="message">Message</FieldLabel>
            <Input
              id="message"
              value={String(config.message ?? "")}
              onChange={(e) => setField("message", e.target.value)}
              disabled={running}
            />
            <FieldDescription>Written to the run log when this step runs.</FieldDescription>
          </Field>
        )}

        {node.type === "delay" && (
          <Field>
            <FieldLabel htmlFor="seconds">Seconds</FieldLabel>
            <Input
              id="seconds"
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={Number.isFinite(seconds) ? seconds : ""}
              onChange={(e) => setField("seconds", e.target.valueAsNumber)}
              disabled={running}
            />
            <FieldDescription>Between 0 and 30 seconds.</FieldDescription>
          </Field>
        )}

        {node.type === "http" && (
          <>
            <Field>
              <FieldLabel>Method</FieldLabel>
              <Select
                value={String(config.method ?? "GET")}
                onValueChange={(v) => v && setField("method", v)}
                disabled={running}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="url">URL</FieldLabel>
              <Input
                id="url"
                value={String(config.url ?? "")}
                onChange={(e) => setField("url", e.target.value)}
                placeholder="https://api.example.com/health"
                disabled={running}
              />
              <FieldDescription>Only public hosts are allowed.</FieldDescription>
            </Field>
          </>
        )}
      </FieldGroup>

      {dirty && invalid && <p className="text-xs text-destructive">{invalid}</p>}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={!dirty || !!invalid || saving || running}>
          {saving && <LoaderCircleIcon className="animate-spin" />}
          {saving ? "Saving…" : "Save changes"}
        </Button>
        {dirty && !saving && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setLabel(data.label);
              setConfig(data.config);
            }}
          >
            Reset
          </Button>
        )}
        <ConfirmDialog
          trigger={<Trash2Icon />}
          triggerVariant="ghost"
          triggerSize="icon"
          triggerClassName="ml-auto text-muted-foreground hover:text-destructive"
          disabled={running}
          title={`Delete “${data.label}”?`}
          description="The step and its connections are removed. You can bring it back from History."
          confirmLabel="Delete"
          destructive
          onConfirm={() => deleteNodes([node])}
        />
      </div>
    </form>
  );
}
