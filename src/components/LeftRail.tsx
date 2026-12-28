import React from 'react';
import type { ActiveView } from '../types';
import { DEMO_PERSONAS, type DemoPersona } from '../lib/finance';
import {
  ChatIcon,
  CompareIcon,
  GearIcon,
  LedgerIcon,
  ResetIcon,
  SlidersIcon,
} from './Icons';

interface LeftRailProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onLoadDemo: (persona: DemoPersona) => void;
  onReset: () => void;
  onOpenSettings: () => void;
  activeDemoCode: string | null;
  hasData: boolean;
}

const NAV_ITEMS: Array<{ id: ActiveView; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'chat', label: 'Chat', icon: ChatIcon },
  { id: 'sliders', label: 'Scenarios & Sliders', icon: SlidersIcon },
  { id: 'compare', label: 'Plan A vs B', icon: CompareIcon },
  { id: 'ledger', label: 'Monthly Ledger', icon: LedgerIcon },
];

export const LeftRail: React.FC<LeftRailProps> = ({
  activeView,
  onSelectView,
  onLoadDemo,
  onReset,
  onOpenSettings,
  activeDemoCode,
  hasData,
}) => {
  return (
    <aside
      className="hidden lg:flex w-[68px] shrink-0 h-full bg-[#141413] text-white flex-col items-center justify-between py-4 select-none"
      aria-label="Primary navigation"
    >
      {/* Top: Brand Mark + View Tabs */}
      <div className="flex flex-col items-center gap-5 w-full">
        <button
          type="button"
          onClick={() => onSelectView('chat')}
          title="RunwaySim"
          className="w-10 h-10 rounded-[14px] bg-[#FBF9F4] text-[#141413] font-display text-[26px] leading-none flex items-center justify-center hover:scale-[1.04] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#157347]"
        >
          R
        </button>

        <nav className="flex flex-col items-center gap-1.5 w-full px-2">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectView(id)}
                title={label}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative w-11 h-11 rounded-[14px] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF9F4]/60 ${
                  isActive
                    ? 'bg-white text-[#141413]'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-[56px] z-50 px-2.5 py-1.5 rounded-lg bg-[#141413] text-white text-xs font-medium whitespace-nowrap shadow-lg border border-white/10">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="w-7 h-px bg-white/12" aria-hidden="true" />

        {/* Optional Demo Persona Buttons (never auto-loaded) */}
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[9px] text-white/40 font-medium tracking-wider uppercase">
            Demo
          </span>
          {DEMO_PERSONAS.map((persona) => {
            const isActive = activeDemoCode === persona.code;
            return (
              <button
                key={persona.code}
                type="button"
                onClick={() => onLoadDemo(persona)}
                title={`${persona.name} Demo — ${persona.hint}`}
                aria-label={`Load ${persona.name} demo profile`}
                className={`group relative w-9 h-9 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF9F4]/60 ${
                  isActive
                    ? 'bg-[#C98A18] text-white'
                    : 'bg-white/8 text-white/75 hover:bg-white/18 hover:text-white border border-white/12'
                }`}
              >
                {persona.code}
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-[50px] z-50 px-2.5 py-1.5 rounded-lg bg-[#141413] text-white text-xs whitespace-nowrap shadow-lg border border-white/10 text-left">
                  <div className="font-semibold">{persona.name} Demo</div>
                  <div className="text-[10px] text-white/65">{persona.hint}</div>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom: Reset + Settings Gear */}
      <div className="flex flex-col items-center gap-2">
        {hasData && (
          <button
            type="button"
            onClick={onReset}
            title="Reset to blank slate"
            aria-label="Reset to blank slate"
            className="w-10 h-10 rounded-[12px] text-white/55 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF9F4]/60"
          >
            <ResetIcon className="w-[18px] h-[18px]" />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenSettings}
          title="AI Key & Model Settings"
          aria-label="AI Key and Model Settings"
          className="w-11 h-11 rounded-[14px] text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FBF9F4]/60"
        >
          <GearIcon className="w-[19px] h-[19px]" />
        </button>
      </div>
    </aside>
  );
};
