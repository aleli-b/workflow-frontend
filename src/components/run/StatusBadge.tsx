import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STATUS, TONE_BADGE, TONE_TEXT, type AnyStatus } from "./status";

export function StatusIcon({
  status,
  className,
}: {
  status: AnyStatus;
  className?: string;
}) {
  const { icon: Icon, tone, spin } = STATUS[status];
  return (
    <Icon
      className={cn("size-4 shrink-0", TONE_TEXT[tone], spin && "animate-spin", className)}
    />
  );
}

export function StatusBadge({ status }: { status: AnyStatus }) {
  const { icon: Icon, tone, spin, label } = STATUS[status];
  return (
    <Badge className={TONE_BADGE[tone]}>
      <Icon className={cn(spin && "animate-spin")} />
      {label}
    </Badge>
  );
}
