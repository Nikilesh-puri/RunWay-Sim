import React, { useState } from 'react';
import type { FinancialProfile, Horizon, SimEvent } from '../types';
import {
  calcEmi,
  formatCompactINR,
  formatINR,
  normalizeItemKey,
} from '../lib/finance';
import { CloseIcon } from './Icons';

interface SlidersViewProps {
  profile: FinancialProfile;
  horizon: Horizon;
  interestRate: number;
  events: SimEvent[];
  onUpdateProfile: (patch: Partial<FinancialProfile>) => void;
  onChangeHorizon: (h: Horizon) => void;
  onChangeInterestRate: (rate: number) => void;
  onAddEmiEvent: (ev: Omit<SimEvent, 'id'>) => void;
  onRemoveEvent: (id: string) => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (val: number) => void;
  hint?: string;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
  hint,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-baseline justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium text-[#141413]/80">
        {label}
      </label>
      <span className="text-sm font-semibold text-[#141413] tabular-nums">{displayValue}</span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="editorial-range w-full"
    />
    {hint && <div className="text-[11px] text-[#141413]/45">{hint}</div>}
  </div>
);

export const SlidersView: React.FC<SlidersViewProps> = ({
  profile,
  horizon,
  interestRate,
  events,
  onUpdateProfile,
  onChangeHorizon,
  onChangeInterestRate,
  onAddEmiEvent,
  onRemoveEvent,
}) => {
  const [itemName, setItemName] = useState('Bike');
  const [itemPrice, setItemPrice] = useState(150000);
  const [itemTenure, setItemTenure] = useState(12);

  const previewEmi = calcEmi(itemPrice, interestRate, itemTenure);
  const previewInterest = Math.max(0, previewEmi * itemTenure - itemPrice);

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = itemName.trim();
    if (!trimmed || itemPrice <= 0) return;
    onAddEmiEvent({
      itemKey: normalizeItemKey(trimmed),
      label: `${trimmed} ${formatCompactINR(itemPrice)}`,
      type: 'emi',
      amount: itemPrice,
      tenureMonths: itemTenure,
      startMonth: 1,
    });
  };

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#FBF9F4]/60 lg:border-r lg:border-[#E5DFD3]">
      <header className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#FBF9F4]/92 backdrop-blur-sm border-b border-[#E5DFD3] flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] xl:text-[30px] leading-none text-[#141413]">
            Scenarios &amp; Sliders
          </h1>
          <div className="text-xs text-[#141413]/55 mt-0.5">
            Fine-tune income, bills, horizon &amp; EMI interest rate
          </div>
        </div>
        <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#F3EFE6] border border-[#E5DFD3]">
          {([12, 24] as Horizon[]).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onChangeHorizon(h)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                horizon === h ? 'bg-[#141413] text-white' : 'text-[#141413]/65'
              }`}
            >
              {h}m
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto editorial-scroll px-4 sm:px-6 py-5 space-y-4">
        {/* Core cashflow sliders */}
        <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-5 space-y-4">
          <h2 className="font-display text-[22px] leading-none text-[#141413]">Monthly Cashflow</h2>
          <SliderRow
            id="sl-income"
            label="Monthly Salary / Income"
            value={profile.income}
            min={0}
            max={300000}
            step={1000}
            displayValue={formatINR(profile.income)}
            onChange={(v) => onUpdateProfile({ income: v, hasData: true, isDemo: false, label: 'Custom Plan' })}
          />
          <SliderRow
            id="sl-savings"
            label="Current Bank Savings"
            value={profile.savings}
            min={0}
            max={1500000}
            step={5000}
            displayValue={formatINR(profile.savings)}
            onChange={(v) => onUpdateProfile({ savings: v, hasData: true, isDemo: false, label: 'Custom Plan' })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <SliderRow
              id="sl-rent"
              label="Rent / PG"
              value={profile.rent}
              min={0}
              max={100000}
              step={500}
              displayValue={formatINR(profile.rent)}
              onChange={(v) => onUpdateProfile({ rent: v, hasData: true, isDemo: false })}
            />
            <SliderRow
              id="sl-living"
              label="Ghar ka kharcha (Living)"
              value={profile.living}
              min={0}
              max={100000}
              step={500}
              displayValue={formatINR(profile.living)}
              onChange={(v) => onUpdateProfile({ living: v, hasData: true, isDemo: false })}
            />
            <SliderRow
              id="sl-old-emi"
              label="Purani EMI"
              value={profile.existingEmi}
              min={0}
              max={100000}
              step={500}
              displayValue={formatINR(profile.existingEmi)}
              onChange={(v) => onUpdateProfile({ existingEmi: v, hasData: true, isDemo: false })}
            />
            <SliderRow
              id="sl-sip"
              label="Monthly SIP"
              value={profile.sip}
              min={0}
              max={100000}
              step={500}
              displayValue={formatINR(profile.sip)}
              onChange={(v) => onUpdateProfile({ sip: v, hasData: true, isDemo: false })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-[#EFEAE0]">
            <SliderRow
              id="sl-safe"
              label="Safe Balance Floor"
              value={profile.safeLimit}
              min={0}
              max={500000}
              step={5000}
              displayValue={formatINR(profile.safeLimit)}
              onChange={(v) => onUpdateProfile({ safeLimit: v })}
            />
            <SliderRow
              id="sl-members"
              label="Household Members"
              value={profile.members}
              min={1}
              max={10}
              step={1}
              displayValue={`${profile.members}`}
              onChange={(v) => onUpdateProfile({ members: v })}
            />
          </div>
        </div>

        {/* Adjustable EMI Interest Rate Slider */}
        <div className="bg-white border border-[#E5DFD3] rounded-[24px] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[22px] leading-none text-[#141413]">
              EMI Interest Rate
            </h2>
            <span className="text-xs text-[#141413]/55">Reducing balance</span>
          </div>
          <SliderRow
            id="sl-rate"
            label="Annual Interest Rate"
            value={interestRate}
            min={6}
            max={24}
            step={0.5}
            displayValue={`${interestRate.toFixed(1)}% p.a.`}
            onChange={onChangeInterestRate}
            hint="Default 10.0% p.a. — adjusts every active EMI event live across chart, donut & ledger."
          />

          <form onSubmit={handleAddPurchase} className="pt-3 border-t border-[#EFEAE0] space-y-3">
            <div className="text-xs font-semibold text-[#141413]/80">Add / Replace EMI Purchase</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Item (PC, Bike, Phone)"
                className="px-3 py-2 rounded-[12px] border border-[#E5DFD3] bg-[#FBF9F4] text-xs outline-none focus:border-[#141413]"
              />
              <input
                type="number"
                min={1000}
                step={1000}
                value={itemPrice}
                onChange={(e) => setItemPrice(Number(e.target.value) || 0)}
                className="px-3 py-2 rounded-[12px] border border-[#E5DFD3] bg-[#FBF9F4] text-xs tabular-nums outline-none focus:border-[#141413]"
              />
              <select
                value={itemTenure}
                onChange={(e) => setItemTenure(Number(e.target.value))}
                className="px-3 py-2 rounded-[12px] border border-[#E5DFD3] bg-[#FBF9F4] text-xs tabular-nums outline-none focus:border-[#141413]"
              >
                <option value={6}>6 mahine</option>
                <option value={12}>12 mahine</option>
                <option value={18}>18 mahine</option>
                <option value={24}>24 mahine</option>
                <option value={36}>36 mahine</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="text-xs text-[#141413]/70 tabular-nums">
                Est. EMI <strong className="text-[#E04F33]">{formatINR(previewEmi)}/mo</strong> · Byaj{' '}
                <strong>{formatCompactINR(previewInterest)}</strong>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-full text-xs font-semibold bg-[#141413] text-white hover:bg-[#2b2b29] cursor-pointer"
              >
                Add to Plan
              </button>
            </div>
          </form>

          {events.length > 0 && (
            <div className="pt-3 border-t border-[#EFEAE0] space-y-1.5">
              <div className="text-[11px] font-medium text-[#141413]/55">Active Events</div>
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-[#FBF9F4] border border-[#E5DFD3] text-xs"
                >
                  <span className="truncate font-medium text-[#141413]">
                    {ev.label}
                    {ev.type === 'emi' && ev.tenureMonths
                      ? ` · ${ev.tenureMonths}m (${formatINR(calcEmi(ev.amount, interestRate, ev.tenureMonths))}/mo)`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveEvent(ev.id)}
                    aria-label={`Remove ${ev.label}`}
                    className="text-[#141413]/50 hover:text-[#E04F33] cursor-pointer"
                  >
                    <CloseIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
