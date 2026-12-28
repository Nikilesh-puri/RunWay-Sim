import React, { useMemo, useState } from 'react';
import type { SimulationResult } from '../types';
import { buildLedgerCSV, formatCompactINR, formatINR } from '../lib/finance';
import { DownloadIcon } from './Icons';

interface LedgerViewProps {
  sim: SimulationResult;
}

type FilterMode = 'all' | 'low' | 'events';

export const LedgerView: React.FC<LedgerViewProps> = ({ sim }) => {
  const [filter, setFilter] = useState<FilterMode>('all');

  const rows = useMemo(() => {
    if (filter === 'low') return sim.ledger.filter((r) => r.isLow);
    if (filter === 'events') return sim.ledger.filter((r) => r.notes.length > 0 || r.newEmi > 0);
    return sim.ledger;
  }, [sim.ledger, filter]);

  const handleDownload = () => {
    if (!sim.hasData || sim.ledger.length === 0) return;
    const csv = buildLedgerCSV(sim);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `runwaysim-ledger-${sim.horizon}m.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#FBF9F4]/60 lg:border-r lg:border-[#E5DFD3]">
      <header className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#FBF9F4]/92 backdrop-blur-sm border-b border-[#E5DFD3] flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] xl:text-[30px] leading-none text-[#141413]">
            Monthly Ledger
          </h1>
          <div className="text-xs text-[#141413]/55 mt-0.5">
            {sim.horizon}-month cashflow breakdown
          </div>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          disabled={!sim.hasData}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
            sim.hasData
              ? 'bg-[#141413] text-white hover:bg-[#2b2b29] cursor-pointer'
              : 'bg-[#F0ECE3] text-[#141413]/35 cursor-not-allowed'
          }`}
        >
          <DownloadIcon className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto editorial-scroll px-4 sm:px-6 py-4 space-y-3">
        <div className="flex items-center gap-1 p-1 rounded-full bg-[#F3EFE6] border border-[#E5DFD3] w-fit">
          {([
            { id: 'all', label: 'All months' },
            { id: 'events', label: 'Events / EMI' },
            { id: 'low', label: 'Below safe' },
          ] as Array<{ id: FilterMode; label: string }>).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id ? 'bg-white text-[#141413] shadow-xs' : 'text-[#141413]/65 hover:text-[#141413]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!sim.hasData ? (
          <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-8 text-center text-sm text-[#141413]/60">
            Share your salary &amp; expenses in Chat or adjust Sliders to populate the monthly ledger.
          </div>
        ) : rows.length === 0 ? (
          <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-6 text-center text-xs text-[#141413]/60">
            No months match this filter.
          </div>
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-[22px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5DFD3] bg-[#FBF9F4] text-[#141413]/60">
                    <th className="text-left font-semibold px-3 py-2.5">Month</th>
                    <th className="text-right font-semibold px-2.5 py-2.5">Income</th>
                    <th className="text-right font-semibold px-2.5 py-2.5">Outflow</th>
                    <th className="text-right font-semibold px-2.5 py-2.5">New EMI</th>
                    <th className="text-right font-semibold px-3 py-2.5">Closing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {rows.map((r) => (
                    <tr
                      key={r.month}
                      className={`hover:bg-[#FBF9F4] transition-colors ${
                        r.closing < 0 ? 'bg-[#E04F33]/5' : r.isLow ? 'bg-[#C98A18]/5' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#141413]">
                          M{r.month} · {r.label}
                        </div>
                        {r.notes.length > 0 && (
                          <div className="text-[10px] text-[#141413]/55 max-w-[160px] truncate">
                            {r.notes.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="text-right px-2.5 py-2.5 text-[#141413]/85">
                        {formatCompactINR(r.income + Math.max(0, r.oneTimeNet))}
                      </td>
                      <td className="text-right px-2.5 py-2.5 text-[#141413]/75">
                        {formatCompactINR(r.totalOutflow + Math.max(0, -r.oneTimeNet))}
                      </td>
                      <td className="text-right px-2.5 py-2.5 text-[#E04F33] font-medium">
                        {r.newEmi > 0 ? formatCompactINR(r.newEmi) : '—'}
                      </td>
                      <td
                        className={`text-right px-3 py-2.5 font-semibold ${
                          r.closing < 0 ? 'text-[#E04F33]' : 'text-[#141413]'
                        }`}
                      >
                        {formatINR(r.closing)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
