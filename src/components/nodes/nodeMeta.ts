import { ClockIcon, GlobeIcon, ScrollTextIcon } from "lucide-react";
import type { NodeKind } from "@/lib/graph";
import type { LucideIcon } from "lucide-react";

export const NODE_ICONS = {
  log: ScrollTextIcon,
  delay: ClockIcon,
  http: GlobeIcon,
} satisfies Record<NodeKind, LucideIcon>;