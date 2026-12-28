import React, { useEffect, useRef, useState } from 'react';
import type {
  AIMode,
  ChatBreakdown,
  ChatMessage,
  FinancialProfile,
  Language,
  RunwayStatus,
} from '../types';
import { formatCompactINR, formatINR } from '../lib/finance';
import { normalizeReplyText, tokenizeInlineBold } from '../lib/sanitize';
import { AlertIcon, CheckIcon, PlusIcon, SendIcon } from './Icons';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onNewChat: () => void;
  isLoading: boolean;
  profile: FinancialProfile;
  aiMode: AIMode;
  activeModel: string;
  onOpenSettings: () => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
}

const STARTER_PILLS: Record<Language, string[]> = {
  hinglish: [
    '60k kamaata hu',
    'student 18k, pg 7.5k, khana 6k, 30k phone 6m emi',
    '45k salary, rent 10k, ghar 14k, 1.5L bike EMI',
    'salary 50k, rent 10k, ghar ka kharcha 12k, purani emi 5k, sip 3k',
  ],
  en: [
    'I earn 60k per month',
    'student 18k, pg 7.5k, food 6k, 30k phone 6m emi',
    '45k salary, rent 10k, living 14k, 1.5L bike EMI',
    'salary 50k, rent 10k, living 12k, existing emi 5k, sip 3k',
  ],
};

const STATUS_BADGE: Record<RunwayStatus, { cls: string; label: string }> = {
  EMPTY: { cls: 'bg-[#F3EFE6] text-[#141413]/55 border-[#E5DFD3]', label: 'EMPTY' },
  SAFE: { cls: 'bg-[#157347]/10 text-[#157347] border-[#157347]/25', label: 'SAFE' },
  TIGHT: { cls: 'bg-[#C98A18]/12 text-[#9A670E] border-[#C98A18]/30', label: 'TIGHT' },
  DANGER: { cls: 'bg-[#E04F33]/10 text-[#C23B21] border-[#E04F33]/30', label: 'DANGER' },
};

function renderSafeMarkdown(raw: string) {
  const clean = normalizeReplyText(raw);
  const lines = clean.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} className="h-1.5" />;
    }
    const isBullet = /^([•\-*]|\d+\.)\s+/.test(trimmed);
    const content = isBullet ? trimmed.replace(/^([•\-*]|\d+\.)\s+/, '') : line;
    const tokens = tokenizeInlineBold(content);
    const rendered = tokens.map((tok, j) =>
      tok.type === 'bold' ? (
        <strong key={j} className="font-semibold text-[#141413]">
          {tok.value}
        </strong>
      ) : (
        <React.Fragment key={j}>{tok.value}</React.Fragment>
      )
    );

    if (isBullet) {
      return (
        <div key={i} className="flex items-start gap-2 leading-relaxed pl-0.5">
          <span className="mt-[9px] w-1.5 h-1.5 rounded-full bg-[#141413]/45 shrink-0" aria-hidden="true" />
          <p className="flex-1 min-w-0">{rendered}</p>
        </div>
      );
    }

    return (
      <p key={i} className="leading-relaxed">
        {rendered}
      </p>
    );
  });
}

const BreakdownCard: React.FC<{
  breakdown: ChatBreakdown;
  language: Language;
  onQuickReply: (text: string) => void;
}> = ({ breakdown, language, onQuickReply }) => {
  const isEn = language === 'en';
  const st = STATUS_BADGE[breakdown.status];
  const isDanger = breakdown.status === 'DANGER' || (breakdown.essentialOutflow > 0 && breakdown.backupMonths < 3);
  const isTight = !isDanger && breakdown.status === 'TIGHT';

  const backupText =
    breakdown.essentialOutflow === 0
      ? isEn
        ? 'Add expenses first'
        : 'Pehle kharcha add karo'
      : breakdown.backupMonths === 0
      ? isEn
        ? '0 months (no backup yet)'
        : '0 mahine (koi backup nahi)'
      : breakdown.backupMonths >= 99
      ? isEn
        ? '99+ months'
        : '99+ mahine'
      : isEn
      ? `${breakdown.backupMonths} months`
      : `${breakdown.backupMonths} mahine chalega`;

  const expenseRows: Array<{ label: string; value: number; isMissing?: boolean; tone?: string }> = [
    {
      label: isEn ? 'Rent / PG' : 'Rent / PG',
      value: breakdown.rent,
      isMissing: breakdown.missingFields.includes('Rent'),
    },
    {
      label: isEn ? 'Living expenses' : 'Ghar ka kharcha',
      value: breakdown.living,
      isMissing:
        breakdown.missingFields.includes('Ghar ka kharcha') ||
        breakdown.missingFields.includes('Living expenses'),
    },
    {
      label: isEn ? 'Existing EMI' : 'Purani EMI',
      value: breakdown.existingEmi,
      isMissing:
        breakdown.missingFields.includes('Purani EMI') ||
        breakdown.missingFields.includes('Existing EMI'),
    },
    {
      label: 'SIP',
      value: breakdown.sip,
      tone: breakdown.sip > 0 ? 'text-[#24506B]' : undefined,
    },
  ];

  return (
    <div className="w-full bg-white border border-[#E5DFD3] rounded-[22px] overflow-hidden text-xs tabular-nums">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#FBF9F4] border-b border-[#EFEAE0]">
        <span className="font-display text-[19px] leading-none text-[#141413]">
          {isEn ? 'Clear Monthly Summary' : 'Aapka Seedha Hisab'}
        </span>
        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border whitespace-nowrap ${st.cls}`}>
          {st.label}
        </span>
      </div>

      {/* Direct clean numbers — NO minus signs! */}
      <div className="px-4 py-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#141413]/75 font-medium">
            {isEn ? 'Monthly Salary' : 'Monthly Salary'}
          </span>
          <span className="font-semibold text-[#157347]">{formatINR(breakdown.salary)}</span>
        </div>
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFEAE0]">
          <span className="text-[#141413]/75 font-medium">
            {isEn ? 'Current Savings' : 'Abhi ki Savings'}
            {breakdown.missingFields.includes('Savings') && (
              <span className="ml-1.5 text-[10px] text-[#9A670E] font-normal">
                ({isEn ? 'not added' : 'nahi batayi'})
              </span>
            )}
          </span>
          <span className="font-semibold text-[#24506B]">{formatINR(breakdown.savings)}</span>
        </div>

        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#141413]/45 pt-0.5">
          {isEn ? 'Monthly Expenses' : 'Har Mahine Ke Kharche'}
        </div>

        {expenseRows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-2">
            <span className="text-[#141413]/75">
              {row.label}
              {row.isMissing && (
                <span className="ml-1.5 text-[10px] text-[#9A670E]">
                  ({isEn ? 'add' : 'add karo'})
                </span>
              )}
            </span>
            <span className={`font-medium ${row.value === 0 ? 'text-[#141413]/35' : row.tone || 'text-[#141413]'}`}>
              {formatINR(row.value)}
            </span>
          </div>
        ))}

        {breakdown.newEmis.map((em) => (
          <div key={`${em.label}-${em.tenureMonths}`} className="flex items-start justify-between gap-2 pt-0.5">
            <div className="min-w-0">
              <div className="text-[#C23B21] font-medium truncate">
                {isEn ? 'New EMI' : 'Nayi EMI'} · {em.label}
              </div>
              <div className="text-[10px] text-[#141413]/50">
                {em.tenureMonths} {isEn ? 'mo' : 'mahine'} @ {em.ratePct}% p.a. ·{' '}
                {isEn ? 'Interest' : 'Extra byaj'} {formatINR(em.totalInterest)}
              </div>
            </div>
            <span className="font-semibold text-[#E04F33] shrink-0">{formatINR(em.monthlyEmi)}</span>
          </div>
        ))}

        {breakdown.otherEvents.map((oe, i) => (
          <div key={`${oe.label}-${i}`} className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
            <span className="text-[#141413]/75">{oe.label}</span>
            <span className={`font-medium ${oe.kind === 'income' ? 'text-[#157347]' : 'text-[#C23B21]'}`}>
              {oe.detail}
            </span>
          </div>
        ))}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5DFD3] font-semibold text-[#141413]">
          <span>{isEn ? 'Total Monthly Expenses' : 'Kul Monthly Kharcha'}</span>
          <span>{formatINR(breakdown.totalOutflow)}</span>
        </div>
      </div>

      {/* Direct Plain-Language Outcomes (ZERO raw formulas, ZERO minus signs!) */}
      <div className="px-4 py-3 bg-[#FBF9F4] border-t border-[#EFEAE0] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#141413]/65">
            {breakdown.monthlySurplus < 0
              ? isEn
                ? 'Extra needed every month'
                : 'Har mahine extra lagega'
              : isEn
              ? 'Leftover every month'
              : 'Har mahine bachega'}
          </span>
          <span
            className={`font-semibold text-[13px] ${
              breakdown.monthlySurplus < 0 ? 'text-[#E04F33]' : 'text-[#157347]'
            }`}
          >
            {breakdown.surplusFormula}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#141413]/65">
            {isEn ? `After ${breakdown.horizon} months` : `${breakdown.horizon} mahine baad`}
          </span>
          <span
            className={`font-semibold text-[13px] ${
              breakdown.endBalance < 0 ? 'text-[#E04F33]' : 'text-[#141413]'
            }`}
          >
            {breakdown.endBalanceFormula}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#141413]/65">
            {isEn ? 'Emergency backup' : 'Backup kitna chalega'}
          </span>
          <span
            className={`font-semibold ${
              breakdown.essentialOutflow > 0 && breakdown.backupMonths < 3
                ? 'text-[#E04F33]'
                : 'text-[#141413]'
            }`}
          >
            {backupText}
          </span>
        </div>

        {breakdown.emiToIncomePct > 0 && (
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#141413]/65 pt-0.5 border-t border-[#EFEAE0]">
            <span>{isEn ? 'EMI share of salary' : 'Salary ka EMI hissa'}</span>
            <span
              className={`font-semibold ${
                breakdown.emiToIncomePct > 35 ? 'text-[#E04F33]' : 'text-[#157347]'
              }`}
            >
              {breakdown.emiToIncomePct}% ·{' '}
              {breakdown.emiToIncomePct > 35
                ? isEn
                  ? 'High'
                  : 'Zyada'
                : isEn
                ? 'Safe'
                : 'Safe hai'}
            </span>
          </div>
        )}
      </div>

      {/* Honest Verdict + Proactive Extra Income Prompt */}
      <div
        className={`px-4 py-2.5 border-t flex items-start gap-2 text-[12px] leading-snug ${
          isDanger
            ? 'bg-[#E04F33]/8 border-[#E04F33]/22 text-[#8F2815]'
            : isTight
            ? 'bg-[#C98A18]/10 border-[#C98A18]/25 text-[#7A5109]'
            : 'bg-[#157347]/7 border-[#157347]/20 text-[#125536]'
        }`}
      >
        {isDanger || isTight ? (
          <AlertIcon className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <CheckIcon className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{breakdown.verdictTitle}</div>
          <div className="text-[11px] opacity-90 mt-0.5 leading-relaxed">
            {breakdown.verdictDetail}
          </div>
          {breakdown.needsExtraIncomeQuestion && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onQuickReply(
                    isEn
                      ? `Yes, ₹${Math.max(2000, Math.ceil((breakdown.monthlyShortfall || 2000) / 1000) * 1000)} extra income`
                      : `Haan, ₹${Math.max(2000, Math.ceil((breakdown.monthlyShortfall || 2000) / 1000) * 1000)} extra income`
                  )
                }
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-[#E04F33]/35 text-[#8F2815] hover:bg-[#141413] hover:text-white hover:border-[#141413] transition-colors cursor-pointer"
              >
                {isEn ? 'Yes, I have extra income' : 'Haan, extra income hai'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onQuickReply(isEn ? 'No extra income' : 'Nahi, koi extra income nahi')
                }
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/80 border border-[#E04F33]/25 text-[#8F2815] hover:bg-[#141413] hover:text-white hover:border-[#141413] transition-colors cursor-pointer"
              >
                {isEn ? 'No extra income' : 'Nahi hai'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSend,
  onNewChat,
  isLoading,
  profile,
  aiMode,
  activeModel,
  onOpenSettings,
  language,
  onChangeLanguage,
}) => {
  const isEn = language === 'en';
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isLoading) return;
    setDraft('');
    onSend(trimmed);
  };

  const modeBadge =
    aiMode === 'custom'
      ? { label: `Gemini (${activeModel.replace('gemini-', '')})`, cls: 'bg-[#157347]/10 text-[#157347] border-[#157347]/25' }
      : aiMode === 'server'
      ? { label: 'Gemini AI', cls: 'bg-[#24506B]/10 text-[#24506B] border-[#24506B]/25' }
      : { label: 'Basic Mode', cls: 'bg-[#C98A18]/12 text-[#9A670E] border-[#C98A18]/30' };

  const starterPills = STARTER_PILLS[language];

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#FBF9F4]/60 lg:border-r lg:border-[#E5DFD3]">
      {/* Sticky Chat Header with English / Hinglish Toggle */}
      <header className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#FBF9F4]/92 backdrop-blur-sm border-b border-[#E5DFD3] flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] xl:text-[30px] leading-none text-[#141413] truncate">
            RunwaySim
          </h1>
          <div className="text-xs text-[#141413]/55 mt-0.5 truncate">
            {profile.hasData ? profile.label : isEn ? 'Blank Slate' : 'Blank Slate'} ·{' '}
            {isEn ? 'What-If & EMI Simulator' : 'What-If & EMI Simulator'}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* New Chat button for instant fresh testing */}
          <button
            type="button"
            onClick={onNewChat}
            title={isEn ? 'Start a new blank chat' : 'Nayi blank chat shuru karo'}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[#E5DFD3] bg-white text-[#141413] hover:bg-[#141413] hover:text-white hover:border-[#141413] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>{isEn ? 'New Chat' : 'Nayi Chat'}</span>
          </button>

          {/* Language Segmented Toggle: Hinglish | English */}
          <div
            className="flex items-center p-0.5 rounded-full bg-[#EFEAE0] border border-[#E5DFD3]"
            role="group"
            aria-label="Language switch"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('hinglish')}
              className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                language === 'hinglish'
                  ? 'bg-[#141413] text-white'
                  : 'text-[#141413]/65 hover:text-[#141413]'
              }`}
            >
              Hinglish
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                language === 'en'
                  ? 'bg-[#141413] text-white'
                  : 'text-[#141413]/65 hover:text-[#141413]'
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className={`hidden xl:inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80 ${modeBadge.cls}`}
            title="Configure AI model or optional API key"
          >
            {modeBadge.label}
          </button>
        </div>
      </header>

      {/* Scrollable Chat Thread */}
      <div className="flex-1 min-h-0 overflow-y-auto editorial-scroll px-4 sm:px-6 py-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center max-w-md mx-auto text-center py-6">
            <h2 className="font-display text-[32px] sm:text-[38px] leading-[1.1] text-[#141413]">
              {isEn
                ? 'Plan your month clearly, zero guesswork.'
                : 'Apna mahina simulate karo, seedha aur saaf.'}
            </h2>
            <p className="text-sm text-[#141413]/65 mt-3 leading-relaxed">
              {isEn
                ? 'Enter your salary, savings, and expenses in plain English or Hinglish. Get direct amounts with no confusing math.'
                : 'Salary, savings aur daily kharcha Hinglish ya English mein likho. Seedha pata chalega kitna bachega ya kitna extra lagega.'}
            </p>
            <div className="mt-6 grid grid-cols-1 gap-2 text-left">
              {starterPills.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => onSend(starter)}
                  className="px-4 py-2.5 rounded-[16px] bg-white border border-[#E5DFD3] hover:border-[#141413]/35 text-[13px] text-[#141413]/85 text-left transition-colors cursor-pointer"
                >
                  &ldquo;{starter}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] px-4 py-2.5 rounded-[20px] rounded-br-[6px] bg-[#141413] text-[#FBF9F4] text-[14px] leading-relaxed">
                    {msg.text}
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex flex-col items-start gap-2.5 max-w-[98%]">
                {msg.notice && (
                  <div className="text-[11px] text-[#9A670E] bg-[#C98A18]/10 border border-[#C98A18]/25 px-3 py-1 rounded-full">
                    {msg.notice}
                  </div>
                )}

                <div className="w-full bg-white border border-[#E5DFD3] rounded-[22px] rounded-bl-[6px] px-4 py-3.5 text-[14px] text-[#141413]/88 space-y-1.5">
                  {renderSafeMarkdown(msg.text)}

                  {msg.changeChips && msg.changeChips.length > 0 && (
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {msg.changeChips.map((chip, idx) => (
                        <span
                          key={`${chip.field}-${idx}`}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border tabular-nums ${
                            chip.kind === 'remove'
                              ? 'bg-[#E04F33]/8 text-[#C23B21] border-[#E04F33]/25'
                              : 'bg-[#FBF9F4] text-[#141413]/80 border-[#E5DFD3]'
                          }`}
                        >
                          <span className="text-[#141413]/50">{chip.label}:</span>
                          <span className="font-semibold">{chip.valueText}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Clean direct summary card (NO minus signs or raw equations!) */}
                {msg.showReceipt && msg.breakdown && (
                  <BreakdownCard
                    breakdown={msg.breakdown}
                    language={language}
                    onQuickReply={onSend}
                  />
                )}

                {/* Multi-tenure side-by-side preview (minus-free!) */}
                {msg.multiTenurePreview && (
                  <div className="w-full bg-white border border-[#E5DFD3] rounded-[20px] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-[#141413]">
                        {msg.multiTenurePreview.itemLabel} ({formatCompactINR(msg.multiTenurePreview.principal)}) —{' '}
                        {isEn ? 'Pick tenure' : 'Option choose karo'}
                      </span>
                      <span className="text-[11px] text-[#141413]/50 tabular-nums shrink-0">
                        {msg.multiTenurePreview.ratePct}% p.a.
                      </span>
                    </div>
                    <div className="text-[11px] text-[#141413]/55 mb-2.5 tabular-nums">
                      {isEn ? 'Current monthly leftover:' : 'Abhi har mahine bachta hai:'}{' '}
                      <strong className="text-[#141413]">
                        {msg.multiTenurePreview.monthlyFreeBefore >= 0
                          ? formatINR(msg.multiTenurePreview.monthlyFreeBefore)
                          : isEn
                          ? `₹0 (${formatINR(Math.abs(msg.multiTenurePreview.monthlyFreeBefore))} extra needed)`
                          : `₹0 (${formatINR(Math.abs(msg.multiTenurePreview.monthlyFreeBefore))} extra lag raha hai)`}
                      </strong>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
                      {msg.multiTenurePreview.options.map((opt) => (
                        <button
                          key={opt.tenureMonths}
                          type="button"
                          onClick={() =>
                            onSend(
                              isEn
                                ? `${opt.tenureMonths} months EMI`
                                : `${opt.tenureMonths} mahine EMI`
                            )
                          }
                          className="p-3 rounded-[14px] border border-[#E5DFD3] bg-[#FBF9F4] hover:border-[#141413] text-left transition-colors cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#141413]">
                              {opt.tenureMonths} {isEn ? 'mo' : 'mahine'}
                            </span>
                            <span className="text-[10px] text-[#141413]/45">Tap</span>
                          </div>
                          <div className="text-[14px] font-semibold text-[#E04F33]">
                            {formatINR(opt.emiMonthly)}/mo
                          </div>
                          <div className="text-[10px] text-[#141413]/60">
                            {isEn ? 'Interest' : 'Extra byaj'}:{' '}
                            <strong>{formatCompactINR(opt.totalInterest)}</strong>
                          </div>
                          <div
                            className={`text-[11px] font-medium pt-1 border-t border-[#E5DFD3] ${
                              opt.surplusAfter < 0 ? 'text-[#E04F33]' : 'text-[#157347]'
                            }`}
                          >
                            {opt.surplusAfter < 0
                              ? isEn
                                ? `Extra ${formatCompactINR(Math.abs(opt.surplusAfter))}/mo`
                                : `${formatCompactINR(Math.abs(opt.surplusAfter))}/mo extra lagega`
                              : isEn
                              ? `Saves ${formatCompactINR(opt.surplusAfter)}/mo`
                              : `${formatCompactINR(opt.surplusAfter)}/mo bachega`}
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[#EFEAE0]">
                      <span className="text-[11px] text-[#141413]/55">
                        {isEn
                          ? 'Not sure about EMI?'
                          : 'EMI sahi rahega ya Cash?'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onSend(isEn ? 'Compare Cash vs EMI' : 'Cash plan compare karo')
                        }
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[#E5DFD3] bg-white text-[#24506B] hover:bg-[#141413] hover:text-white hover:border-[#141413] transition-colors cursor-pointer"
                      >
                        {isEn ? 'Compare Cash vs EMI' : 'Cash vs EMI Compare'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Wait & Buy Cash vs EMI Comparison Card */}
                {msg.comparison && (
                  <div className="w-full bg-white border border-[#E5DFD3] rounded-[20px] p-3.5 sm:p-4 space-y-2.5 text-xs tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[20px] leading-none text-[#141413]">
                        {isEn ? 'Save & Buy Cash vs EMI' : 'Cash vs EMI Compare'}
                      </span>
                      <span className="text-[11px] text-[#141413]/55">
                        {msg.comparison.itemLabel} · {msg.comparison.annualRatePct}% p.a.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-[14px] bg-[#FBF9F4] border border-[#E5DFD3]">
                        <div className="font-semibold text-[#24506B]">
                          {isEn
                            ? `Wait & Buy Cash (${msg.comparison.tenureMonths}m)`
                            : `Cash se lo (${msg.comparison.tenureMonths}m baad)`}
                        </div>
                        <div className="text-[11px] text-[#141413]/70 mt-1.5 leading-relaxed">
                          {isEn
                            ? `Total saved in ${msg.comparison.tenureMonths} mo: `
                            : `${msg.comparison.tenureMonths} mahine mein jama: `}
                          <strong className="text-[#141413]">
                            {formatINR(msg.comparison.cashTotalAfterWait)}
                          </strong>
                        </div>
                        <div
                          className={`text-[12px] font-semibold mt-1.5 inline-flex items-center gap-1 ${
                            msg.comparison.canAffordCashAfterWait ? 'text-[#157347]' : 'text-[#E04F33]'
                          }`}
                        >
                          {msg.comparison.canAffordCashAfterWait ? (
                            <>
                              <CheckIcon className="w-3.5 h-3.5 shrink-0" />
                              {isEn
                                ? `${formatINR(msg.comparison.cashRemainingAfterPurchase)} left after buying`
                                : `Khareedne ke baad ${formatINR(msg.comparison.cashRemainingAfterPurchase)} bachega`}
                            </>
                          ) : (
                            <>
                              <AlertIcon className="w-3.5 h-3.5 shrink-0" />
                              {isEn
                                ? `Need ${formatINR(Math.abs(msg.comparison.cashRemainingAfterPurchase))} more`
                                : `${formatINR(Math.abs(msg.comparison.cashRemainingAfterPurchase))} kam padega`}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="p-3 rounded-[14px] bg-[#FBF9F4] border border-[#E5DFD3]">
                        <div className="font-semibold text-[#E04F33]">
                          {isEn
                            ? `EMI Plan (${msg.comparison.tenureMonths} mo)`
                            : `EMI Plan (${msg.comparison.tenureMonths} mahine)`}
                        </div>
                        <div className="text-[15px] font-semibold text-[#141413] mt-1">
                          {formatINR(msg.comparison.emiMonthly)}/mo
                        </div>
                        <div className="text-[11px] text-[#141413]/65 mt-1 leading-relaxed">
                          {isEn ? 'Total paid' : 'Kul bhugtan'} {formatINR(msg.comparison.totalEmiPaid)} ·{' '}
                          {isEn ? 'Extra interest' : 'Extra byaj'}{' '}
                          <strong className="text-[#E04F33]">
                            {formatINR(msg.comparison.totalInterest)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {msg.followups && msg.followups.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.followups.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => onSend(chip)}
                        disabled={isLoading}
                        className="px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-[#E5DFD3] text-[#141413]/85 hover:border-[#141413] hover:bg-[#141413] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-[18px] bg-white border border-[#E5DFD3] text-xs text-[#141413]/60 w-fit">
            <span className="inline-block w-3 h-3 rounded-full border-2 border-[#141413]/25 border-t-[#141413] animate-spin" />
            {isEn ? 'Updating summary...' : 'Hisab update ho raha hai...'}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Pinned Bottom Quick-Starter Pills + Rounded Composer */}
      <div className="shrink-0 px-4 sm:px-6 pt-2 pb-3.5 bg-[#FBF9F4] border-t border-[#E5DFD3]">
        {messages.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
            <button
              type="button"
              onClick={() => onSend(isEn ? 'explain summary' : 'hisab samjhao')}
              disabled={isLoading}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#141413]/6 border border-[#141413]/15 text-[#141413]/85 hover:bg-[#141413] hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {isEn ? 'Explain summary' : 'Hisab samjhao'}
            </button>
            {starterPills.slice(0, 3).map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => onSend(pill)}
                disabled={isLoading}
                className="px-2.5 py-1 rounded-full text-[11px] bg-white border border-[#E5DFD3] text-[#141413]/70 hover:text-[#141413] hover:border-[#141413]/40 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {pill}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 bg-white border border-[#E5DFD3] focus-within:border-[#141413] rounded-full pl-4 pr-1.5 py-1.5 transition-colors"
        >
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              isEn
                ? 'E.g. 60k salary, 15k rent, 10k living, 1.5L bike 12m emi...'
                : 'E.g. 60k salary, 15k rent, 10k ghar ka kharcha, 1.5L bike 12m emi...'
            }
            className="flex-1 min-w-0 bg-transparent text-[14px] text-[#141413] placeholder:text-[#141413]/40 outline-none"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!draft.trim() || isLoading}
            aria-label="Send message"
            className="w-9 h-9 rounded-full bg-[#141413] text-white flex items-center justify-center shrink-0 hover:bg-[#2b2b29] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <SendIcon className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
