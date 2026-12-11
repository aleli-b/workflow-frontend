import {
  BanIcon,
  CircleCheckIcon,
  CircleMinusIcon,
  CircleXIcon,
  ClockIcon,
  LoaderCircleIcon,
  type LucideIcon,
} from "lucide-react";
import type { ExecutionStatus, NodeRunStatus } from "@/lib/graph";

export type Tone = "neutral" | "info" | "success" | "danger" | "warning";
export type AnyStatus = ExecutionStatus | NodeRunStatus;

export const STATUS: Record<
  AnyStatus,
  { label: string; icon: LucideIcon; tone: Tone; spin?: boolean }
> = {
  pending: { label: "Queued", icon: ClockIcon, tone: "neutral" },
  running: { label: "Running", icon: LoaderCircleIcon, tone: "info", spin: true },
  started: { label: "Running", icon: LoaderCircleIcon, tone: "info", spin: true },
  cancelling: { label: "Stopping", icon: LoaderCircleIcon, tone: "warning", spin: true },
  success: { label: "Succeeded", icon: CircleCheckIcon, tone: "success" },
  failed: { label: "Failed", icon: CircleXIcon, tone: "danger" },
  cancelled: { label: "Cancelled", icon: BanIcon, tone: "warning" },
  skipped: { label: "Skipped", icon: CircleMinusIcon, tone: "neutral" },
};

export const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  info: "text-blue-600",
  success: "text-emerald-600",
  danger: "text-red-600",
  warning: "text-amber-600",
};

export const TONE_BADGE: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-blue-500/10 text-blue-700",
  success: "bg-emerald-500/10 text-emerald-700",
  danger: "bg-red-500/10 text-red-700",
  warning: "bg-amber-500/10 text-amber-700",
};

export const TONE_BORDER: Record<Tone, string> = {
  neutral: "border-dashed border-muted-foreground/40 opacity-60",
  info: "border-blue-500 shadow-md shadow-blue-500/20",
  success: "border-emerald-500",
  danger: "border-red-500",
  warning: "border-amber-500",
};
