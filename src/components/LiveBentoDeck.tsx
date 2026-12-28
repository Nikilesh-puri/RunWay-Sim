import React from 'react';
import type {
  FinancialProfile,
  Horizon,
  Language,
  PlanSnapshot,
  RunwayStatus,
  SimEvent,
  SimulationResult,
} from '../types';
import {
  formatCompactINR,
  formatINR,
  STRESS_TESTS,
} from '../lib/finance';
import { BalanceChart } from './BalanceChart';
import { DonutChart } from './DonutChart';
import { CloseIcon, PinIcon } from './Icons';

interface LiveBentoDeckProps {
  profile: FinancialProfile;
  sim: SimulationResult;
  events: SimEvent[];
  horizon: Horizon;
  onChangeHorizon: (h: Horizon) => void;
  onToggleStressTest: (itemKey: string) => void;
  onRemoveEvent: (id: string) => void;
  planB: PlanSnapshot | null;
  onPinPlanB: () => void;
  onOpenCompare: () => void;
  language: Language;
}

const STATUS_STYLE: Record<RunwayStatus, { bg: string; text: string; border: string; label: string }> = {
  EMPTY: { bg: 'bg-[#F4F0E7]', text: 'text-[#141413]/55', border: 'border-[#E5DFD3]', label: 'EMPTY' },
  SAFE: { bg: 'bg-[#157347]/10', text: 'text-[#157347]', border: 'border-[#157347]/25', label: 'SAFE' },
  TIGHT: { bg: 'bg-[#C98A18]/12', text: 'text-[#9A670E]', border: 'border-[#C98A18]/30', label: 'TIGHT' },
  DANGER: { bg: 'bg-[#E04F33]/10', text: 'text-[#C23B21]', border: 'border-[#E04F33]/30', label: 'DANGER' },
};

export const LiveBentoDeck: React.FC<LiveBentoDeckProps> = ({
  profile,
  sim,
  events,
  horizon,
  onChangeHorizon,
  onToggleStressTest,
  onRemoveEvent,
  planB,
  onPinPlanB,
  onOpenCompare,
  language,
}) => {
  const isEn = language === 'en';
  const st = STATUS_STYLE[sim.status];
  const hasData = sim.hasData;

  const backupLabel = !hasData
    ? isEn ? 'Share details to check' : 'Details share karo'
    : sim.monthlyEssentialOutflow === 0
    ? isEn ? 'Expenses not added yet' : 'Kharcha abhi add nahi hua'
    : sim.backupMonths === 0
    ? isEn ? 'No backup saved yet' : 'Koi backup nahi hai'
    : sim.backupMonths < 3
    ? isEn ? 'Low backup · High risk' : 'Kam backup · High risk'
    : sim.backupMonths < 6
    ? isEn ? 'Building buffer' : 'Buffer ban raha hai'
    : isEn ? 'Solid safety net' : 'Accha safety backup';

  const backupColor = !hasData
    ? 'text-[#141413]/45'
    : sim.monthlyEssentialOutflow === 0
    ? 'text-[#C98A18]'
    : sim.backupMonths < 3
    ? 'text-[#E04F33]'
    : sim.backupMonths < 6
    ? 'text-[#9A670E]'
    : 'text-[#157347]';

  const endShortfall = hasData && sim.endBalance < 0;
  const lowShortfall = hasData && sim.lowestBalance < 0;

  return (
    <section
      className="h-full min-h-0 flex flex-col gap-2.5 xl:gap-3.5 p-3.5 sm:p-4 lg:p-4 xl:p-5 overflow-y-auto lg:overflow-hidden"
      aria-label="Live financial projection deck"
    >
      {/* 1. Hero Card */}
      <div className="bg-white border border-[#E5DFD3] rounded-[24px] xl:rounded-[28px] p-4 xl:p-5 flex flex-col justify-between flex-[1.25] min-h-[210px]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-[#141413]/60 whitespace-nowrap">
                {endShortfall
                  ? isEn
                    ? `Shortfall after ${horizon} months`
                    : `${horizon} mahine baad kam padega`
                  : isEn
                  ? `Bank balance after ${horizon} months`
                  : `${horizon} mahine baad bank mein`}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-semibold tracking-wide rounded-full border whitespace-nowrap ${st.bg} ${st.text} ${st.border}`}
              >
                {st.label}
              </span>
            </div>
            <div className="flex items-baseline gap-2 flex-wrap mt-1">
              <div
                className={`font-display text-[36px] xl:text-[46px] leading-[1.05] tabular-nums ${
                  endShortfall ? 'text-[#E04F33]' : 'text-[#141413]'
                }`}
              >
                {hasData ? formatINR(Math.abs(sim.endBalance)) : '₹0'}
              </div>
              {endShortfall && (
                <span className="text-xs font-semibold text-[#E04F33]">
                  {isEn ? 'extra needed' : 'udhaar / kam'}
                </span>
              )}
            </div>
          </div>

          {/* Horizon Segmented Toggle */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#F3EFE6] border border-[#E5DFD3] shrink-0"
            role="group"
            aria-label="Projection horizon"
          >
            {([12, 24] as Horizon[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => onChangeHorizon(h)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  horizon === h
                    ? 'bg-[#141413] text-white'
                    : 'text-[#141413]/65 hover:text-[#141413]'
                }`}
              >
                {h}m
              </button>
            ))}
          </div>
        </div>

        {/* Inline Summary Row (minus-free!) */}
        <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-xs text-[#141413]/65 tabular-nums my-2">
          <span>
            Salary <strong className="text-[#141413] font-semibold">{hasData ? formatCompactINR(profile.income) : '—'}</strong>
          </span>
          <span aria-hidden="true" className="text-[#D4CCC0]">•</span>
          <span>
            {isEn ? 'Expenses' : 'Kharcha'}{' '}
            <strong className="text-[#141413] font-semibold">{hasData ? formatCompactINR(sim.monthlyFixedOutflow) : '—'}</strong>
          </span>
          <span aria-hidden="true" className="text-[#D4CCC0]">•</span>
          <span>
            Savings <strong className="text-[#141413] font-semibold">{hasData ? formatCompactINR(profile.savings) : '—'}</strong>
          </span>
          {hasData && (
            <>
              <span aria-hidden="true" className="text-[#D4CCC0]">•</span>
              <span className={sim.monthlySurplus < 0 ? 'text-[#E04F33] font-medium' : 'text-[#157347] font-medium'}>
                {sim.monthlySurplus < 0
                  ? isEn
                    ? `Extra ${formatCompactINR(Math.abs(sim.monthlySurplus))}/mo`
                    : `${formatCompactINR(Math.abs(sim.monthlySurplus))}/mo extra lagega`
                  : isEn
                  ? `Saves ${formatCompactINR(sim.monthlySurplus)}/mo`
                  : `${formatCompactINR(sim.monthlySurplus)}/mo bachega`}
              </span>
            </>
          )}
        </div>

        {/* Chart */}
        <div className="flex-1 min-h-[112px] flex items-end pt-1">
          <BalanceChart
            hasData={hasData}
            ledger={sim.ledger}
            safeLimit={profile.safeLimit}
            status={sim.status}
            planB={planB}
            heightClass="h-full min-h-[112px] max-h-[168px]"
          />
        </div>
      </div>

      {/* 2. Split Row: Backup Time + Sabse Kam Balance */}
      <div className="grid grid-cols-2 gap-2.5 xl:gap-3.5 shrink-0">
        <div className="bg-white border border-[#E5DFD3] rounded-[24px] xl:rounded-[28px] p-3.5 xl:p-4 flex flex-col justify-between">
          <div className="text-xs font-medium text-[#141413]/60">
            {isEn ? 'Backup Time' : 'Backup Time'}
          </div>
          <div className="font-display text-[30px] xl:text-[36px] leading-tight text-[#141413] tabular-nums mt-0.5">
            {!hasData
              ? '—'
              : sim.monthlyEssentialOutflow === 0
              ? '—'
              : sim.backupMonths >= 99
              ? '99+ mo'
              : `${sim.backupMonths} mo`}
          </div>
          <div className={`text-[11px] font-medium mt-0.5 leading-snug ${backupColor}`}>
            {backupLabel}
          </div>
        </div>

        <div className="bg-white border border-[#E5DFD3] rounded-[24px] xl:rounded-[28px] p-3.5 xl:p-4 flex flex-col justify-between">
          <div className="text-xs font-medium text-[#141413]/60">
            {lowShortfall
              ? isEn ? 'Max Shortfall' : 'Sabse Zyada Kami'
              : isEn ? 'Lowest Balance' : 'Sabse Kam Balance'}
          </div>
          <div
            className={`font-display text-[30px] xl:text-[36px] leading-tight tabular-nums mt-0.5 ${
              lowShortfall ? 'text-[#E04F33]' : 'text-[#141413]'
            }`}
          >
            {hasData ? formatCompactINR(Math.abs(sim.lowestBalance)) : '—'}
          </div>
          <div className="text-[11px] text-[#141413]/55 mt-0.5 tabular-nums truncate">
            {hasData
              ? `M${sim.lowestBalanceMonth}${lowShortfall ? (isEn ? ' short' : ' kam') : ''} · Safe ${profile.safeLimit > 0 ? formatCompactINR(profile.safeLimit) : '—'} · ${profile.members} ${profile.members === 1 ? 'member' : 'members'}`
              : 'Lowest month · Safe limit · Members'}
          </div>
        </div>
      </div>

      {/* 3. Donut Ring: Har mahine ka batwara */}
      <div className="bg-white border border-[#E5DFD3] rounded-[24px] xl:rounded-[28px] p-3.5 xl:p-4 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="font-display text-[20px] xl:text-[22px] leading-none text-[#141413]">
            {isEn ? 'Monthly Breakdown' : 'Har mahine ka batwara'}
          </h2>
          {hasData && (
            <span className="text-[11px] text-[#141413]/50 tabular-nums whitespace-nowrap">
              EMI {sim.emiToIncomePct}% · Rate {sim.interestRate}% p.a.
            </span>
          )}
        </div>
        <DonutChart
          hasData={hasData}
          monthlyIncome={profile.income}
          buckets={sim.donut}
          monthlySurplus={sim.monthlySurplus}
          language={language}
        />
      </div>

      {/* 4. Quick Stress Tests + Pin Plan B + Active Event Chips */}
      <div className="bg-white border border-[#E5DFD3] rounded-[24px] xl:rounded-[28px] p-3.5 xl:p-4 shrink-0 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#141413]/75">Quick Stress Tests</span>
          <div className="flex items-center gap-1.5">
            {planB && (
              <button
                type="button"
                onClick={onOpenCompare}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium text-[#24506B] bg-[#24506B]/10 hover:bg-[#24506B]/18 transition-colors cursor-pointer whitespace-nowrap"
              >
                Compare B
              </button>
            )}
            <button
              type="button"
              onClick={onPinPlanB}
              disabled={!hasData}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                hasData
                  ? 'bg-[#24506B] text-white hover:bg-[#1C3F54] cursor-pointer'
                  : 'bg-[#F0ECE3] text-[#141413]/35 cursor-not-allowed'
              }`}
            >
              <PinIcon className="w-3 h-3" />
              Pin Plan B
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {STRESS_TESTS.map((stItem) => {
            const active = events.some((e) => e.itemKey === stItem.itemKey);
            return (
              <button
                key={stItem.id}
                type="button"
                onClick={() => onToggleStressTest(stItem.itemKey)}
                disabled={!hasData}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap truncate ${
                  !hasData
                    ? 'border-[#E5DFD3] text-[#141413]/30 bg-[#FAF8F3] cursor-not-allowed'
                    : active
                    ? 'border-[#141413] bg-[#141413] text-white cursor-pointer'
                    : 'border-[#E5DFD3] text-[#141413]/80 bg-[#FBF9F4] hover:border-[#141413]/40 cursor-pointer'
                }`}
              >
                {stItem.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Active removable event chips */}
        {events.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            {events.map((ev) => (
              <span
                key={ev.id}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E04F33]/8 text-[#141413] border border-[#E04F33]/25 whitespace-nowrap"
              >
                <span>
                  {ev.label}
                  {ev.type === 'emi' && ev.tenureMonths ? ` · ${ev.tenureMonths}m` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveEvent(ev.id)}
                  aria-label={`Remove ${ev.label}`}
                  className="w-4 h-4 rounded-full hover:bg-[#141413]/12 flex items-center justify-center cursor-pointer"
                >
                  <CloseIcon className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
