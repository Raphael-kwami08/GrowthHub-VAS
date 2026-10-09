export interface BarDatum {
  label: string;
  value: number;
}

// Fixed viewBox + a hard pixel height on the <svg> itself. Without a fixed
// height, an SVG scaled only by width="100%" inherits its height from the
// viewBox aspect ratio - for a chart with just 1-3 bars that viewBox is
// very narrow, so stretching it to a wide card balloons the height to
// 1000px+ (this was the actual bug: giant text, broken-looking bars).
const VB_W = 420;
const VB_H = 150;
const CHART_H = 110;
const RENDER_HEIGHT = 150;

export function BarChart({
  data,
  color = "var(--accent)",
}: {
  data: BarDatum[];
  color?: string;
}) {
  const values = data.map((d) => d.value);
  const max = Math.max(1, ...values);
  const n = Math.max(1, data.length);
  const slot = VB_W / n;
  const barW = Math.min(30, slot * 0.5);

  return (
    <svg
      width="100%"
      height={RENDER_HEIGHT}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <line
        x1="0"
        y1={CHART_H}
        x2={VB_W}
        y2={CHART_H}
        stroke="var(--border)"
        strokeWidth="1"
      />

      {data.map((d, i) => {
        const barH =
          d.value === 0 ? 2 : Math.max(4, (d.value / max) * (CHART_H - 24));
        const x = i * slot + (slot - barW) / 2;
        const y = CHART_H - barH;
        const fill = d.value > 0 ? color : "var(--border-strong)";

        return (
          <g key={`${d.label}-${i}`}>
            <rect x={x} y={y} width={barW} height={barH} rx={4} fill={fill} />
            {d.value > 0 && (
              <text
                x={x + barW / 2}
                y={y - 7}
                textAnchor="middle"
                fontSize="11"
                fontFamily="var(--font-ui)"
                fontWeight="500"
                fill="var(--ink-700)"
              >
                {d.value}
              </text>
            )}
            <text
              x={x + barW / 2}
              y={CHART_H + 20}
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="var(--font-ui)"
              fill="var(--ink-400)"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
