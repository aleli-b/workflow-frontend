export const formatDuration = (ms: number | null | undefined) => {
  if (ms == null) return "—";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60_000);
  return `${minutes}m ${Math.round((ms % 60_000) / 1000)}s`;
};

export const formatPercent = (rate: number | null | undefined) =>
  rate == null ? "—" : `${Math.round(rate * 100)}%`;

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

export const formatRelative = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const diff = Date.parse(iso) - Date.now();
  if (Math.abs(diff) < 45_000) return "just now";
  for (const [unit, size] of UNITS) {
    if (Math.abs(diff) >= size || unit === "minute") {
      return relative.format(Math.round(diff / size), unit);
    }
  }
  return "—";
};

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export const formatValue = (value: unknown) => {
  const text = typeof value === "string" ? `"${value}"` : JSON.stringify(value);
  return text && text.length > 40 ? `${text.slice(0, 39)}…` : (text ?? "—");
};
