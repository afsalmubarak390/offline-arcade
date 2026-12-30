import { formatPlaytime, type CategoryBreakdownItem, type DayChartPoint, type OutcomeBreakdown } from '@/core/stats';

function safeNum(value: number, fallback = 0): number {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function WeeklyActivityChart({ data }: { data: readonly DayChartPoint[] }) {
  const safeData = data.length > 0 ? data : [];
  const maxPlays = Math.max(1, ...safeData.map((d) => safeNum(d.plays)));
  const totalPlays = safeData.reduce((sum, d) => sum + safeNum(d.plays), 0);
  const width = 350;
  const height = 152;
  const padX = 12;
  const topY = 18;
  const chartH = 102;
  const count = Math.max(1, safeData.length);
  const slotW = (width - padX * 2) / count;
  const barW = Math.min(28, slotW * 0.56);

  return (
    <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink">Last 7 Days</h3>
          <p className="text-xs text-muted">Games completed per day</p>
        </div>
        <span className="text-xs font-bold text-accent-cyan tabular-nums">
          {totalPlays} {totalPlays === 1 ? 'play' : 'plays'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Weekly activity bar chart showing ${totalPlays} plays across the last 7 days`}
      >
        <defs>
          <linearGradient id="oa-chart-bar" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#00C8FF" />
            <stop offset="100%" stopColor="#7657FF" />
          </linearGradient>
        </defs>

        {/* Horizontal guide lines */}
        <line
          x1={padX}
          y1={topY}
          x2={width - padX}
          y2={topY}
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeDasharray="3 4"
        />
        <line
          x1={padX}
          y1={topY + chartH / 2}
          x2={width - padX}
          y2={topY + chartH / 2}
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeDasharray="3 4"
        />
        <line
          x1={padX}
          y1={topY + chartH}
          x2={width - padX}
          y2={topY + chartH}
          stroke="currentColor"
          strokeOpacity="0.14"
        />

        {safeData.map((point, idx) => {
          const plays = safeNum(point.plays);
          const ratio = plays / maxPlays;
          const barH = plays > 0 ? Math.max(8, Math.round(ratio * chartH)) : 4;
          const x = padX + idx * slotW + (slotW - barW) / 2;
          const y = topY + chartH - barH;
          const centerX = padX + idx * slotW + slotW / 2;
          const isToday = idx === safeData.length - 1;

          return (
            <g key={point.dateKey}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={barW / 3}
                fill={plays > 0 ? 'url(#oa-chart-bar)' : 'currentColor'}
                fillOpacity={plays > 0 ? 1 : 0.12}
              >
                <title>
                  {point.label} ({point.dateKey}): {plays} plays, {formatPlaytime(safeNum(point.playtimeSec))}
                </title>
              </rect>
              {plays > 0 && (
                <text
                  x={centerX}
                  y={Math.max(11, y - 5)}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="currentColor"
                  fillOpacity="0.85"
                >
                  {plays}
                </text>
              )}
              <text
                x={centerX}
                y={height - 10}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={isToday ? '700' : '500'}
                fill={isToday ? 'var(--oa-accent-cyan)' : 'var(--oa-muted)'}
              >
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CategoryDonutChart({ items }: { items: readonly CategoryBreakdownItem[] }) {
  const totalPlays = items.reduce((sum, i) => sum + safeNum(i.plays), 0);
  const size = 148;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 52;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
      <div className="mb-3">
        <h3 className="text-sm font-bold text-ink">Category Mix</h3>
        <p className="text-xs text-muted">Share of completed plays by genre</p>
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-36 w-36 shrink-0"
          role="img"
          aria-label={`Category distribution donut chart with ${totalPlays} total plays`}
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeWidth={strokeWidth}
          />
          {totalPlays > 0 &&
            items.map((item) => {
              const plays = safeNum(item.plays);
              if (plays <= 0) return null;
              const segLen = (plays / totalPlays) * circumference;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += segLen;

              return (
                <circle
                  key={item.category}
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke={item.accentColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${cx} ${cy})`}
                >
                  <title>
                    {item.title}: {plays} plays ({safeNum(item.sharePct)}%)
                  </title>
                </circle>
              );
            })}
          <text
            x={cx}
            y={cy - 3}
            textAnchor="middle"
            fontSize="20"
            fontWeight="800"
            fill="var(--oa-ink)"
          >
            {totalPlays}
          </text>
          <text
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill="var(--oa-muted)"
          >
            {totalPlays === 1 ? 'PLAY' : 'PLAYS'}
          </text>
        </svg>

        <ul className="w-full space-y-2">
          {items.map((item) => (
            <li key={item.category} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.accentColor }}
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-ink">{item.title}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2 tabular-nums">
                <span className="text-muted">
                  {safeNum(item.uniqueGamesPlayed)}/{safeNum(item.totalGamesInCategory)}
                </span>
                <span className="w-9 text-right font-bold text-ink">
                  {safeNum(item.sharePct)}%
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function OutcomeBreakdownBar({ breakdown }: { breakdown: OutcomeBreakdown }) {
  const total = safeNum(breakdown.total);
  const won = safeNum(breakdown.won);
  const lost = safeNum(breakdown.lost);
  const draw = safeNum(breakdown.draw);
  const gameover = safeNum(breakdown.gameover);
  const winRatePct = safeNum(breakdown.winRatePct);

  const segments = [
    { key: 'won', label: 'Won', count: won, color: 'var(--oa-success)' },
    { key: 'draw', label: 'Draw', count: draw, color: 'var(--oa-warning)' },
    { key: 'gameover', label: 'Completed', count: gameover, color: 'var(--oa-accent-cyan)' },
    { key: 'lost', label: 'Lost', count: lost, color: 'var(--oa-danger)' },
  ];

  const barWidth = 320;
  let offset = 0;

  return (
    <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink">Match Outcomes</h3>
          <p className="text-xs text-muted">Wins, draws, finishes and losses</p>
        </div>
        <span className="text-xs font-bold text-success tabular-nums">
          {won + lost > 0 ? `${winRatePct}% win rate` : '--'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${barWidth} 16`}
        className="h-4 w-full overflow-hidden rounded-full"
        role="img"
        aria-label={`Outcome breakdown: ${won} won, ${draw} drawn, ${gameover} completed, ${lost} lost`}
      >
        <rect x="0" y="0" width={barWidth} height="16" rx="8" fill="currentColor" fillOpacity="0.1" />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.count <= 0) return null;
            const segW = (seg.count / total) * barWidth;
            const x = offset;
            offset += segW;
            return (
              <rect key={seg.key} x={x} y="0" width={segW} height="16" fill={seg.color}>
                <title>
                  {seg.label}: {seg.count}
                </title>
              </rect>
            );
          })}
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {segments.map((seg) => (
          <div key={seg.key} className="rounded-xl bg-primary/60 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span>{seg.label}</span>
            </div>
            <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">{seg.count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
