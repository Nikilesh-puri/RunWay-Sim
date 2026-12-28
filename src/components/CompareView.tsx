import React from 'react';
import type { FinancialProfile, PlanSnapshot, SimulationResult } from '../types';
import { formatCompactINR, formatINR } from '../lib/finance';
import { BalanceChart } from './BalanceChart';
import { PinIcon } from './Icons';

interface CompareViewProps {
  profile: FinancialProfile;
  currentSim: SimulationResult;
  planB: PlanSnapshot | null;
  onPinPlanB: () => void;
  onClearPlanB: () => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  profile,
  currentSim,
  planB,
  onPinPlanB,
  onClearPlanB,
}) => {
  const deltaEnd = planB ? currentSim.endBalance - planB.summary.endBalance : 0;
  const deltaLowest = planB ? currentSim.lowestBalance - planB.summary.lowestBalance : 0;
  const deltaSurplus = planB ? currentSim.monthlySurplus - planB.summary.monthlySurplus : 0;

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#FBF9F4]/60 lg:border-r lg:border-[#E5DFD3]">
      <header className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#FBF9F4]/92 backdrop-blur-sm border-b border-[#E5DFD3] flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] xl:text-[30px] leading-none text-[#141413]">
            Plan A vs Plan B
          </h1>
          <div className="text-xs text-[#141413]/55 mt-0.5">
            Compare your live plan against a pinned snapshot
          </div>
        </div>
        <div className="flex items-center gap-2">
          {planB && (
            <button
              type="button"
              onClick={onClearPlanB}
              className="px-3 py-1.5 rounded-full text-xs font-medium text-[#141413]/70 hover:bg-[#EFEAE0] cursor-pointer"
            >
              Clear B
            </button>
          )}
          <button
            type="button"
            onClick={onPinPlanB}
            disabled={!currentSim.hasData}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
              currentSim.hasData
                ? 'bg-[#24506B] text-white hover:bg-[#1C3F54] cursor-pointer'
                : 'bg-[#F0ECE3] text-[#141413]/35 cursor-not-allowed'
            }`}
          >
            <PinIcon className="w-3.5 h-3.5" />
            Pin Current as B
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto editorial-scroll px-4 sm:px-6 py-5 space-y-4">
        {!planB ? (
          <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-8 text-center space-y-3">
            <h2 className="font-display text-[28px] leading-tight text-[#141413]">
              Koi Plan B pinned nahi hai.
            </h2>
            <p className="text-sm text-[#141413]/65 max-w-sm mx-auto leading-relaxed">
              Pehle apna base plan pin karo, phir Chat ya Sliders mein EMI / Job Loss change karke dono ka exact difference dekho.
            </p>
            <button
              type="button"
              onClick={onPinPlanB}
              disabled={!currentSim.hasData}
              className={`mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold ${
                currentSim.hasData
                  ? 'bg-[#24506B] text-white hover:bg-[#1C3F54] cursor-pointer'
                  : 'bg-[#F0ECE3] text-[#141413]/35 cursor-not-allowed'
              }`}
            >
              <PinIcon className="w-3.5 h-3.5" />
              Pin Current Plan as B
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
              <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#157347]">Plan A (Live)</span>
                  <span className="text-[11px] text-[#141413]/50">{currentSim.status}</span>
                </div>
                <div className="font-display text-[32px] leading-none text-[#141413]">
                  {formatINR(currentSim.endBalance)}
                </div>
                <div className="text-xs text-[#141413]/65 space-y-1 pt-1 border-t border-[#EFEAE0]">
                  <div className="flex justify-between">
                    <span>Bachega / mo</span>
                    <span className="font-semibold text-[#141413]">{formatINR(currentSim.monthlySurplus)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sabse kam</span>
                    <span className="font-semibold text-[#141413]">{formatCompactINR(currentSim.lowestBalance)} (M{currentSim.lowestBalanceMonth})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Backup time</span>
                    <span className="font-semibold text-[#141413]">{currentSim.backupMonths} mo</span>
                  </div>
                  <div className="flex justify-between">
                    <span>EMI interest rate</span>
                    <span className="font-semibold text-[#141413]">{currentSim.interestRate}% p.a.</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#24506B]/30 rounded-[24px] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#24506B]">Plan B (Pinned)</span>
                  <span className="text-[11px] text-[#141413]/50">{planB.summary.status}</span>
                </div>
                <div className="font-display text-[32px] leading-none text-[#24506B]">
                  {formatINR(planB.summary.endBalance)}
                </div>
                <div className="text-xs text-[#141413]/65 space-y-1 pt-1 border-t border-[#EFEAE0]">
                  <div className="flex justify-between">
                    <span>Bachega / mo</span>
                    <span className="font-semibold text-[#141413]">{formatINR(planB.summary.monthlySurplus)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sabse kam</span>
                    <span className="font-semibold text-[#141413]">{formatCompactINR(planB.summary.lowestBalance)} (M{planB.summary.lowestBalanceMonth})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Backup time</span>
                    <span className="font-semibold text-[#141413]">{planB.summary.backupMonths} mo</span>
                  </div>
                  <div className="flex justify-between">
                    <span>EMI interest rate</span>
                    <span className="font-semibold text-[#141413]">{planB.interestRate}% p.a.</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 tabular-nums">
              {[
                { label: 'End balance delta', val: deltaEnd },
                { label: 'Monthly free delta', val: deltaSurplus },
                { label: 'Lowest month delta', val: deltaLowest },
              ].map((d) => (
                <div key={d.label} className="bg-white border border-[#E5DFD3] rounded-[18px] p-3">
                  <div className="text-[10px] text-[#141413]/55">{d.label}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      d.val < 0 ? 'text-[#E04F33]' : d.val > 0 ? 'text-[#157347]' : 'text-[#141413]'
                    }`}
                  >
                    {d.val > 0 ? '+' : ''}
                    {formatCompactINR(d.val)}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#141413]">Overlay Curve</span>
                <div className="flex items-center gap-3 text-[11px] text-[#141413]/65">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-[#157347]" /> Plan A
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t-2 border-dashed border-[#24506B]" /> Plan B
                  </span>
                </div>
              </div>
              <BalanceChart
                hasData={currentSim.hasData}
                ledger={currentSim.ledger}
                safeLimit={profile.safeLimit}
                status={currentSim.status}
                planB={planB}
                heightClass="h-44"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
