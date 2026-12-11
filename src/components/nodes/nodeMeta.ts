import {
  BoxIcon,
  GlobeIcon,
  HourglassIcon,
  ScrollTextIcon,
  type LucideIcon,
} from "lucide-react";
import type { NodeKind } from "@/lib/graph";

interface NodeMeta {
  icon: LucideIcon;
  name: string;
  description: string;
  chip: string;
}

export const NODE_META: Record<NodeKind, NodeMeta> = {
  log: {
    icon: ScrollTextIcon,
    name: "Log",
    description: "Write a message to the run log",
    chip: "bg-sky-500/10 text-sky-600",
  },
  delay: {
    icon: HourglassIcon,
    name: "Delay",
    description: "Wait before the next step",
    chip: "bg-amber-500/10 text-amber-600",
  },
  http: {
    icon: GlobeIcon,
    name: "HTTP request",
    description: "Call a public URL",
    chip: "bg-violet-500/10 text-violet-600",
  },
};

const UNKNOWN: NodeMeta = {
  icon: BoxIcon,
  name: "Unknown",
  description: "Unsupported node type",
  chip: "bg-muted text-muted-foreground",
};

export const metaOf = (type: string | undefined) =>
  type && type in NODE_META ? NODE_META[type as NodeKind] : UNKNOWN;

const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

export const describeConfig = (
  type: string | undefined,
  config: Record<string, unknown> = {},
) => {
  switch (type) {
    case "log":
      return `“${String(config.message ?? "")}”`;
    case "delay":
      return `Wait ${Number(config.seconds ?? 0)}s`;
    case "http":
      return `${String(config.method ?? "GET")} ${hostOf(String(config.url ?? ""))}`;
    default:
      return "Not runnable";
  }
};
