import { useState } from "react";
import type { Node } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCanvasStore } from "@/stores/canvasStore";
import { useExecutionStore } from "@/stores/executionStore";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export default function NodeInspector() {
  const nodes = useCanvasStore((s) => s.nodes);
  const selected = nodes.filter((n) => n.selected);
  if (selected.length !== 1) {
    return (
      <p className="text-sm text-muted-foreground">Select a node to edit it.</p>
    );
  }
  return <InspectorForm key={selected[0].id} node={selected[0]} />;
}

function InspectorForm({ node }: { node: Node }) {
  const updateNode = useCanvasStore((s) => s.updateNode);
  const deleteNodes = useCanvasStore((s) => s.deleteNodes);
  const running = useExecutionStore((s) => s.running);
  const data = node.data as { label: string; config: Record<string, unknown> };

  const [label, setLabel] = useState(data.label);
  const [config, setConfig] = useState(data.config);
  const [saving, setSaving] = useState(false);

  const setField = (key: string, value: unknown) =>
    setConfig((c) => ({ ...c, [key]: value }));

  const save = async () => {
    setSaving(true);
    await updateNode(node.id, { label, config });
    setSaving(false);
  };

  const seconds = config.seconds as number;

  return (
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
        </Field>
      )}

      {node.type === "delay" && (
        <Field>
          <FieldLabel htmlFor="seconds">Seconds (0-30)</FieldLabel>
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
        </Field>
      )}

      {node.type === "http" && (
        <>
          <Field>
            <FieldLabel htmlFor="method">Method</FieldLabel>
            <select
              id="method"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={String(config.method ?? "GET")}
              onChange={(e) => setField("method", e.target.value)}
              disabled={running}
            >
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
          <Field>
            <FieldLabel htmlFor="url">URL</FieldLabel>
            <Input
              id="url"
              value={String(config.url ?? "")}
              onChange={(e) => setField("url", e.target.value)}
              disabled={running}
            />
          </Field>
        </>
      )}

      <div className="flex gap-2">
        <Button onClick={save} disabled={saving || running}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button
          variant="outline"
          disabled={running}
          onClick={() => deleteNodes([node])}
        >
          Delete
        </Button>
      </div>
    </FieldGroup>
  );
}