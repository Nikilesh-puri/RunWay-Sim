import React, { useState } from 'react';
import type { LedgerRow, PlanSnapshot, RunwayStatus } from '../types';
import { formatCompactINR, formatINR } from '../lib/finance';

interface BalanceChartProps {
  hasData: boolean;
  ledger: LedgerRow[];
  safeLimit: number;
  status: RunwayStatus;
  planB?: PlanSnapshot | null;
  heightClass?: string;
}

/**
 * Area/sparkline balance chart with pure HTML Y and X axis labels so text
 * never stretches or blurs inside preserveAspectRatio="none" SVG.
 */
export const BalanceChart: React.FC<BalanceChartProps> = ({
  hasData,
  ledger,
  safeLimit,
  status,
  planB,
  heightClass = 'h-32 xl:h-40',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!hasData || ledger.length === 0) {
    return (
      <div className={`relative w-full ${heightClass} flex flex-col justify-between`}>
        <div className="flex flex-1 min-h-0 gap-2.5">
          <div className="w-10 flex flex-col justify-between text-[10px] text-[#141413]/35 tabular-nums text-right py-0.5 select-none">
            <span>₹—</span>
            <span>₹—</span>
            <span>₹0</span>
          </div>
          <div className="relative flex-1 border-l border-b border-[#E5DFD3] flex items-center justify-center">
            <svg
              viewBox="0 0 300 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <line x1="0" y1="50" x2="300" y2="50" stroke="#D5CEC0" strokeWidth="1.5" strokeDasharray="5 5" />
            </svg>
            <span className="relative z-10 text-xs text-[#141413]/45 bg-white px-2.5 py-0.5">
              Share salary &amp; expenses to plot runway
            </span>
          </div>
        </div>
        <div className="flex justify-between pl-12 pt-1 text-[10px] text-[#141413]/35 tabular-nums select-none">
          <span>M1</span>
          <span>M4</span>
          <span>M8</span>
          <span>M12</span>
        </div>
      </div>
    );
  }

  const planBSeries = planB ? planB.summary.ledger.slice(0, ledger.length).map((r) => r.closing) : [];
  const allValues = [
    ...ledger.map((r) => r.closing),
    ...planBSeries,
    0,
    ...(safeLimit > 0 ? [safeLimit] : []),
  ];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const pad = Math.max(5000, (rawMax - rawMin) * 0.14);
  const minVal = rawMin < 0 ? rawMin - pad * 0.5 : Math.max(0, rawMin - pad * 0.25);
  const maxVal = rawMax + pad;
  const span = Math.max(1, maxVal - minVal);

  const w = 360;
  const h = 120;
  const n = ledger.length;
  const xAt = (idx: number) => (n <= 1 ? w / 2 : (idx / (n - 1)) * w);
  const yAt = (val: number) => h - ((val - minVal) / span) * h;

  const linePoints = ledger.map((r, i) => `${xAt(i).toFixed(1)},${yAt(r.closing).toFixed(1)}`);
  const linePath = `M ${linePoints.join(' L ')}`;
  const zeroY = Math.min(h, Math.max(0, yAt(0)));
  const areaPath = `${linePath} L ${xAt(n - 1).toFixed(1)},${zeroY.toFixed(1)} L ${xAt(0).toFixed(1)},${zeroY.toFixed(1)} Z`;

  const planBPath =
    planBSeries.length === ledger.length
      ? `M ${planBSeries.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' L ')}`
      : null;

  const strokeColor = status === 'DANGER' ? '#E04F33' : status === 'TIGHT' ? '#C98A18' : '#157347';
  const midVal = (maxVal + minVal) / 2;

  // Choose clean X-axis tick indices
  const xIndices =
    n <= 12 ? [0, 3, 7, n - 1] : [0, 5, 11, 17, n - 1];

  const hovered = hoverIdx !== null && ledger[hoverIdx] ? ledger[hoverIdx] : null;
  const hoveredPct = hoverIdx !== null && n > 1 ? (hoverIdx / (n - 1)) * 100 : 50;

  return (
    <div className={`relative w-full ${heightClass} flex flex-col justify-between`}>
      <div className="flex flex-1 min-h-0 gap-2.5">
        {/* Pure HTML Y-Axis labels */}
        <div className="w-11 shrink-0 flex flex-col justify-between text-[10px] text-[#141413]/50 tabular-nums text-right py-0.5 select-none leading-none">
          <span>{formatCompactINR(maxVal)}</span>
          <span>{formatCompactINR(midVal)}</span>
          <span>{formatCompactINR(minVal)}</span>
        </div>

        {/* SVG plot area */}
        <div
          className="relative flex-1 min-w-0 border-l border-b border-[#E5DFD3]"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <svg
            viewBox={`0 0 ${w} ${h}`}
            preserveAspectRatio="none"
            className="w-full h-full block overflow-visible"
            role="img"
            aria-label="Projected monthly bank balance curve"
          >
            <defs>
              <linearGradient id="runwayAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Subtle horizontal gridlines */}
            <line x1="0" y1={h * 0.5} x2={w} y2={h * 0.5} stroke="#EFEAE0" strokeWidth="1" />
            {minVal < 0 && maxVal > 0 && (
              <line x1="0" y1={yAt(0)} x2={w} y2={yAt(0)} stroke="#E04F33" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
            )}
            {safeLimit > 0 && safeLimit >= minVal && safeLimit <= maxVal && (
              <line x1="0" y1={yAt(safeLimit)} x2={w} y2={yAt(safeLimit)} stroke="#141413" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="4 4" />
            )}

            <path d={areaPath} fill="url(#runwayAreaGrad)" />
            {planBPath && (
              <path
                d={planBPath}
                fill="none"
                stroke="#24506B"
                strokeWidth="1.75"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Interactive HTML crosshair & hover hit targets (never stretched!) */}
          {hovered && (
            <>
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#141413]/25"
                style={{ left: `${hoveredPct}%` }}
              />
              <div
                className="pointer-events-none absolute w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${hoveredPct}%`,
                  top: `${Math.min(100, Math.max(0, (yAt(hovered.closing) / h) * 100))}%`,
                  backgroundColor: strokeColor,
                }}
              />
              <div
                className="pointer-events-none absolute -top-1 z-20 px-2.5 py-1.5 rounded-lg bg-[#141413] text-white text-[11px] leading-tight shadow-md whitespace-nowrap"
                style={{
                  left: hoveredPct > 68 ? undefined : hoveredPct < 20 ? '0%' : `${hoveredPct}%`,
                  right: hoveredPct > 68 ? '0%' : undefined,
                  transform: hoveredPct >= 20 && hoveredPct <= 68 ? 'translateX(-50%) translateY(-100%)' : 'translateY(-100%)',
                }}
              >
                <div className="font-medium text-white/75">
                  M{hovered.month} · {hovered.label}
                </div>
                <div className="font-semibold tabular-nums">{formatINR(hovered.closing)}</div>
                {hovered.notes.length > 0 && (
                  <div className="text-[10px] text-[#F5C77B] max-w-[160px] truncate">
                    {hovered.notes[0]}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Invisible hover columns */}
          <div className="absolute inset-0 flex">
            {ledger.map((row, idx) => (
              <div
                key={row.month}
                className="flex-1 h-full cursor-crosshair"
                onMouseEnter={() => setHoverIdx(idx)}
                onFocus={() => setHoverIdx(idx)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Pure HTML X-Axis labels */}
      <div className="flex justify-between pl-[54px] pt-1 text-[10px] text-[#141413]/50 tabular-nums select-none leading-none">
        {xIndices.map((idx) => (
          <span key={idx}>
            M{ledger[idx].month} · {ledger[idx].label}
          </span>
        ))}
      </div>
    </div>
  );
};
