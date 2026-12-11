import type { Change } from "@/lib/diff";

export const CHANGE_STYLE: Record<
  Change,
  { node: string; tag: string; dot: string; label: string }
> = {
  added: {
    node: "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-500/10",
    tag: "bg-emerald-500 text-white",
    dot: "bg-emerald-500",
    label: "Added",
  },
  removed: {
    node: "border-dashed border-red-400 bg-red-50/70 opacity-75",
    tag: "bg-red-500 text-white",
    dot: "bg-red-500",
    label: "Removed",
  },
  modified: {
    node: "border-amber-500 bg-amber-50 ring-4 ring-amber-500/10",
    tag: "bg-amber-500 text-white",
    dot: "bg-amber-500",
    label: "Changed",
  },
  moved: {
    node: "border-dashed border-amber-400",
    tag: "bg-amber-100 text-amber-800",
    dot: "bg-amber-300",
    label: "Moved",
  },
};
