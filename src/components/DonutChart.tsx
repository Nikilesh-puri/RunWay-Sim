import React from 'react';
import type { DonutBucket, Language } from '../types';
import { formatCompactINR } from '../lib/finance';

interface DonutChartProps {
  hasData: boolean;
  monthlyIncome: number;
  buckets: DonutBucket[];
  monthlySurplus: number;
  language?: Language;
}

const BUCKET_LABELS_EN: Record<DonutBucket['key'], string> = {
  rentAndOldEmi: 'Rent + Old EMI',
  newEmi: 'New EMI',
  living: 'Living expenses',
  sip: 'SIP',
  freeCash: 'Leftover (Free)',
};

export const DonutChart: React.FC<DonutChartProps> = ({
  hasData,
  monthlyIncome,
  buckets,
  monthlySurplus,
  language = 'hinglish',
}) => {
  const isEn = language === 'en';
  const size = 124;
  const strokeWidth = 17;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const total = buckets.reduce((acc, b) => acc + Math.max(0, b.amount), 0);

  let cumulative = 0;
  const segments =
    hasData && total > 0
      ? buckets
          .filter((b) => b.amount > 0)
          .map((b) => {
            const frac = b.amount / total;
            const dash = frac * circumference;
            const offset = -cumulative * circumference;
            cumulative += frac;
            return { ...b, dash, offset };
          })
      : [];

  return (
    <div className="flex items-center gap-4 sm:gap-5">
      <div className="relative w-[108px] h-[108px] xl:w-[120px] xl:h-[120px] shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EFEAE0"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${seg.dash} ${circumference}`}
              strokeDashoffset={seg.offset}
              strokeLinecap="butt"
              className="transition-all duration-300"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
          <span className="text-[10px] text-[#141413]/50 leading-none">
            {hasData
              ? monthlySurplus < 0
                ? isEn
                  ? 'Extra needed'
                  : 'Extra lagega'
                : 'Salary'
              : 'Monthly'}
          </span>
          <span
            className={`font-display text-lg xl:text-xl leading-tight tabular-nums mt-0.5 ${
              hasData && monthlySurplus < 0 ? 'text-[#E04F33]' : 'text-[#141413]'
            }`}
          >
            {hasData
              ? formatCompactINR(monthlySurplus < 0 ? Math.abs(monthlySurplus) : monthlyIncome)
              : '—'}
          </span>
        </div>
      </div>

      <div className="flex-1 min-w-0 grid grid-cols-1 gap-1">
        {buckets.map((b) => (
          <div
            key={b.key}
            className="flex items-center justify-between gap-2 text-xs leading-snug"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: hasData && b.amount > 0 ? b.color : '#DDD6C7' }}
                aria-hidden="true"
              />
              <span className="text-[#141413]/80 truncate">
                {isEn ? BUCKET_LABELS_EN[b.key] : b.label}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span className="font-medium text-[#141413]">
                {hasData ? formatCompactINR(b.amount) : '—'}
              </span>
              <span className="text-[10px] text-[#141413]/45 w-7 text-right">
                {hasData ? `${b.pct}%` : ''}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
