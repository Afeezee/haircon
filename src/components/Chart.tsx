// Tiny SVG chart primitives. Zero deps — a viva examiner can read every line.

interface Datum {
  label: string;
  value: number;
}

/** Vertical bar chart. Auto-scales to the largest value in the series. */
export function BarChart({
  data,
  height = 160,
  formatValue = (n) => n.toLocaleString(),
}: {
  data: Datum[];
  height?: number;
  formatValue?: (n: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const barWidth = 100 / Math.max(data.length, 1);
  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Bar chart"
        className="h-auto w-full min-w-[280px]"
        style={{ height }}
      >
        {data.map((d, i) => {
          const h = (d.value / max) * (height - 24);
          const x = i * barWidth;
          const y = height - h - 20;
          return (
            <g key={d.label}>
              <title>{`${d.label}: ${formatValue(d.value)}`}</title>
              <rect
                x={x + barWidth * 0.15}
                y={y}
                width={barWidth * 0.7}
                height={Math.max(h, 0.5)}
                rx={1.5}
                className="fill-brand-500"
              />
              <text
                x={x + barWidth / 2}
                y={height - 6}
                textAnchor="middle"
                className="fill-brand-700"
                style={{ fontSize: 5 }}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Horizontal progress bar — for percentages like no-show rate. */
export function Progress({
  value,
  max = 100,
  tone = "brand",
}: {
  value: number;
  max?: number;
  tone?: "brand" | "green" | "red" | "amber";
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const bg =
    tone === "green"
      ? "bg-emerald-500"
      : tone === "red"
        ? "bg-red-500"
        : tone === "amber"
          ? "bg-amber-500"
          : "bg-brand-500";
  return (
    <div className="h-2 w-full rounded-full bg-brand-100">
      <div
        className={`h-2 rounded-full transition-all duration-700 ${bg}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
