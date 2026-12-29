import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ActiveView,
  AIMode,
  AIResponsePayload,
  AISettings,
  ChangeChip,
  ChatMessage,
  FinancialProfile,
  Horizon,
  Language,
  MobilePane,
  PendingTenureItem,
  PlanSnapshot,
  SimEvent,
} from './types';
import {
  buildBreakdown,
  calcEmi,
  computeCashVsEmi,
  DEFAULT_INTEREST_RATE,
  EMPTY_PROFILE,
  formatCompactINR,
  formatINR,
  normalizeItemKey,
  prettyItemLabel,
  simulate,
  STRESS_TESTS,
  type DemoPersona,
} from './lib/finance';
import { runBasicHinglishParser, verifyPrincipalAmount } from './lib/parser';
import { fixHallucinatedRupeeAmounts } from './lib/sanitize';
import { LeftRail } from './components/LeftRail';
import { ChatPanel } from './components/ChatPanel';
import { LiveBentoDeck } from './components/LiveBentoDeck';
import { SlidersView } from './components/SlidersView';
import { CompareView } from './components/CompareView';
import { LedgerView } from './components/LedgerView';
import { SettingsModal } from './components/SettingsModal';
import { ChatIcon, DeckIcon, GearIcon } from './components/Icons';

const SETTINGS_STORAGE_KEY = 'runwaysim_ai_settings_v1';
const LANG_STORAGE_KEY = 'runwaysim_lang_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const DEFAULT_SETTINGS: AISettings = {
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
};

function loadLanguage(): Language {
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    return val === 'en' ? 'en' : 'hinglish';
  } catch {
    return 'hinglish';
  }
}

function saveLanguage(lang: Language) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage restrictions
  }
}

function loadSettings(): AISettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const validModels: AISettings['model'][] = [
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash',
      'gemini-2.5-flash',
    ];
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: validModels.includes(parsed.model) ? parsed.model : 'gemini-3.5-flash-lite',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(next: AISettings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted sandboxes
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  // Strictly blank slate initial state (hasData: false, ₹0 / —)
  const [profile, setProfile] = useState<FinancialProfile>({ ...EMPTY_PROFILE });
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [horizon, setHorizon] = useState<Horizon>(12);
  const [interestRate, setInterestRate] = useState<number>(DEFAULT_INTEREST_RATE);
  const [pendingTenureItem, setPendingTenureItem] = useState<PendingTenureItem | null>(null);
  const [planB, setPlanB] = useState<PlanSnapshot | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [mobilePane, setMobilePane] = useState<MobilePane>('chat');
  const [activeDemoCode, setActiveDemoCode] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<AISettings>(() => loadSettings());
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const [serverGeminiConfigured, setServerGeminiConfigured] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleChangeLanguage = (nextLang: Language) => {
    setLanguage(nextLang);
    saveLanguage(nextLang);
    setMessages((prev) =>
      prev.map((m) =>
        m.breakdown && m.showReceipt
          ? {
              ...m,
              breakdown: buildBreakdown(
                profile,
                events,
                simulate(profile, events, horizon, interestRate),
                nextLang
              ),
            }
          : m
      )
    );
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Check if server-side Gemini is available
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.serverGeminiConfigured) {
          setServerGeminiConfigured(true);
        }
      })
      .catch(() => {
        // Offline / Basic Mode works seamlessly
      });
    return () => {
      active = false;
    };
  }, []);

  const aiMode: AIMode = settings.apiKey.trim()
    ? 'custom'
    : serverGeminiConfigured
    ? 'server'
    : 'basic';

  const sim = useMemo(
    () => simulate(profile, events, horizon, interestRate),
    [profile, events, horizon, interestRate]
  );

  const handleSaveSettings = (next: AISettings) => {
    setSettings(next);
    saveSettings(next);
    showToast(next.apiKey.trim() ? 'Custom AI key saved locally' : 'AI settings updated');
  };

  const handleReset = () => {
    setProfile({ ...EMPTY_PROFILE });
    setEvents([]);
    setHorizon(12);
    setPendingTenureItem(null);
    setActiveDemoCode(null);
    setMessages([]);
    setActiveView('chat');
    setMobilePane('chat');
    showToast(language === 'en' ? 'New chat started' : 'Nayi chat shuru ho gayi');
  };

  const handleLoadDemo = (persona: DemoPersona) => {
    setProfile({ ...persona.profile });
    setEvents([...persona.events]);
    setPendingTenureItem(null);
    setActiveDemoCode(persona.code);
    const demoSim = simulate(persona.profile, persona.events, horizon, interestRate);
    const demoBreakdown = buildBreakdown(persona.profile, persona.events, demoSim, language);
    setMessages([
      {
        id: makeId('msg'),
        role: 'assistant',
        text: `**${persona.name} Demo** load ho gaya hai (${persona.hint}). Neeche poora monthly hisab dekho. Apna real data dalne ke liye seedha chat mein salary likh do — demo automatically clear ho jayega.`,
        timestamp: Date.now(),
        showReceipt: true,
        breakdown: demoBreakdown,
        receipt: {
          income: demoSim.monthlyIncome,
          totalOutflow: demoSim.monthlyFixedOutflow,
          monthlySurplus: demoSim.monthlySurplus,
          endBalance: demoSim.endBalance,
          horizon: demoSim.horizon,
          backupMonths: demoSim.backupMonths,
          emiToIncomePct: demoSim.emiToIncomePct,
          status: demoSim.status,
        },
        followups: ['1.5L bike EMI check karo', 'Job Loss 3m test karo', '60k kamaata hu'],
      },
    ]);
    setActiveView('chat');
    setMobilePane('chat');
  };

  const handleUpdateProfile = (patch: Partial<FinancialProfile>) => {
    setActiveDemoCode(null);
    setProfile((prev) => ({
      ...prev,
      ...patch,
      hasData: true,
      isDemo: false,
    }));
  };

  const handleAddOrReplaceEvent = (ev: Omit<SimEvent, 'id'>) => {
    setEvents((prev) => {
      const filtered = prev.filter((item) => item.itemKey !== ev.itemKey);
      return [...filtered, { ...ev, id: makeId('ev') }];
    });
    setProfile((prev) => ({ ...prev, hasData: true }));
    showToast(`${ev.label} added`);
  };

  const handleRemoveEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const handleToggleStressTest = (itemKey: string) => {
    if (!sim.hasData) return;
    const def = STRESS_TESTS.find((s) => s.itemKey === itemKey);
    if (!def) return;
    setEvents((prev) => {
      const exists = prev.some((e) => e.itemKey === itemKey);
      if (exists) {
        showToast(`${def.label} removed`);
        return prev.filter((e) => e.itemKey !== itemKey);
      }
      showToast(`${def.label} applied`);
      return [
        ...prev,
        {
          id: makeId('stress'),
          itemKey: def.itemKey,
          label: def.label,
          type: def.type,
          amount: def.amount,
          durationMonths: def.durationMonths,
          startMonth: def.startMonth,
          isStressTest: true,
        },
      ];
    });
  };

  const handlePinPlanB = () => {
    if (!sim.hasData) return;
    setPlanB({
      label: profile.label || 'Plan B',
      savedAt: Date.now(),
      profile: { ...profile },
      events: events.map((e) => ({ ...e })),
      horizon,
      interestRate,
      summary: sim,
    });
    showToast('Current scenario pinned as Plan B');
  };

  const applyAIResult = useCallback(
    (
      payload: AIResponsePayload,
      rawUserInput: string,
      usedMode: AIMode,
      fallbackNotice?: string
    ) => {
      const updates = payload.profileUpdates || {};
      const changeChips: ChangeChip[] = [];

      // Hard guardrail: NEVER let "ghar ka kharsh/kharcha" leak into existingEmi
      const mentionsGharAsLiving =
        /\bghar\b/i.test(rawUserInput) && !/\b(purani|old|existing|home\s*loan|house\s*loan)\b/i.test(rawUserInput);
      const safeUpdates: typeof updates = { ...updates };
      if (
        mentionsGharAsLiving &&
        typeof safeUpdates.existingEmi === 'number' &&
        safeUpdates.existingEmi > 0 &&
        (safeUpdates.living === undefined || safeUpdates.living === 0) &&
        !/\b(purani|old|existing)\s*emi\b/i.test(rawUserInput)
      ) {
        safeUpdates.living = safeUpdates.existingEmi;
        delete safeUpdates.existingEmi;
      }

      // Compute next profile cleanly (no ghost demo leakage!)
      const isReset = Boolean(payload.replaceScenario);
      const hasAnyUpdate = Object.keys(safeUpdates).some(
        (k) => (safeUpdates as Record<string, unknown>)[k] !== undefined
      );

      let nextProfile: FinancialProfile = isReset
        ? { ...EMPTY_PROFILE, hasData: hasAnyUpdate || payload.addEvents.length > 0 }
        : { ...profile };

      if (isReset) {
        setActiveDemoCode(null);
      }

      type NumericProfileKey =
        | 'income'
        | 'savings'
        | 'rent'
        | 'living'
        | 'existingEmi'
        | 'sip'
        | 'safeLimit'
        | 'members';

      const fieldLabels: Array<{ key: NumericProfileKey; label: string }> = [
        { key: 'income', label: 'Salary' },
        { key: 'savings', label: 'Savings' },
        { key: 'rent', label: 'Rent' },
        { key: 'living', label: 'Ghar/Living' },
        { key: 'existingEmi', label: 'Purani EMI' },
        { key: 'sip', label: 'SIP' },
        { key: 'safeLimit', label: 'Safe Limit' },
        { key: 'members', label: 'Members' },
      ];

      for (const { key, label } of fieldLabels) {
        const val = safeUpdates[key];
        if (typeof val === 'number' && Number.isFinite(val)) {
          const rounded = Math.max(0, Math.round(val));
          nextProfile[key] = rounded;
          // Show chips ONLY for values the user actually provided (skip zero-default spam on resets)
          if (rounded > 0 || (!isReset && profile[key] !== rounded)) {
            changeChips.push({
              field: key,
              label,
              valueText: key === 'members' ? `${rounded}` : formatCompactINR(rounded),
              kind: 'update',
            });
          }
        }
      }

      if (typeof safeUpdates.label === 'string' && safeUpdates.label.trim()) {
        nextProfile.label = safeUpdates.label.trim();
      } else if (hasAnyUpdate && (!nextProfile.hasData || isReset || nextProfile.isDemo)) {
        nextProfile.label = 'My Plan';
      }

      if (hasAnyUpdate && !payload.isGreeting) {
        nextProfile.hasData =
          nextProfile.income > 0 ||
          nextProfile.savings > 0 ||
          nextProfile.rent > 0 ||
          nextProfile.living > 0 ||
          nextProfile.existingEmi > 0 ||
          nextProfile.sip > 0;
        nextProfile.isDemo = false;
      }

      // Compute next events with strict itemKey deduplication
      let nextEvents: SimEvent[] = isReset ? [] : [...events];

      if (Array.isArray(payload.removeEventLabels) && payload.removeEventLabels.length > 0) {
        const removeSet = new Set(payload.removeEventLabels.map((l) => l.toLowerCase()));
        nextEvents = nextEvents.filter((ev) => {
          const hit = removeSet.has(ev.label.toLowerCase()) || removeSet.has(ev.itemKey.toLowerCase());
          if (hit) {
            changeChips.push({
              field: `rm-${ev.itemKey}`,
              label: 'Removed',
              valueText: ev.label,
              kind: 'remove',
            });
          }
          return !hit;
        });
      }

      let addedEmiEvent: SimEvent | null = null;
      if (Array.isArray(payload.addEvents)) {
        for (const rawEv of payload.addEvents) {
          if (!rawEv || !rawEv.label) continue;
          const itemKey = normalizeItemKey(rawEv.itemKey || rawEv.label);
          const rawAmount = Math.max(0, Math.round(rawEv.amount || 0));
          const verifiedAmount =
            rawEv.type === 'emi' || rawEv.type === 'one_time_expense'
              ? verifyPrincipalAmount(rawUserInput, rawAmount)
              : rawAmount;
          const fixedLabel =
            verifiedAmount !== rawAmount
              ? `${prettyItemLabel(itemKey)} ${formatCompactINR(verifiedAmount)}`
              : rawEv.label;
          // Remove any prior event for this exact item first (zero duplication)
          nextEvents = nextEvents.filter((e) => e.itemKey !== itemKey);
          const evObj: SimEvent = {
            id: makeId('ev'),
            itemKey,
            label: fixedLabel,
            type: rawEv.type,
            amount: verifiedAmount,
            tenureMonths:
              rawEv.type === 'emi'
                ? Math.max(1, Math.min(60, Math.round(rawEv.tenureMonths || 12)))
                : undefined,
            durationMonths:
              rawEv.type === 'income_pause'
                ? Math.max(1, Math.min(12, Math.round(rawEv.durationMonths || 3)))
                : undefined,
            startMonth: Math.max(1, Math.round(rawEv.startMonth || 1)),
            isStressTest: Boolean(rawEv.isStressTest),
          };
          nextEvents.push(evObj);
          if (evObj.type === 'emi') addedEmiEvent = evObj;
          changeChips.push({
            field: `ev-${itemKey}`,
            label: evObj.type === 'emi' ? `${prettyItemLabel(itemKey)} EMI` : 'Event',
            valueText:
              evObj.type === 'emi' && evObj.tenureMonths
                ? `${formatCompactINR(evObj.amount)} × ${evObj.tenureMonths}m`
                : evObj.label,
            kind: 'add',
          });
          nextProfile.hasData = true;
          nextProfile.isDemo = false;
        }
      }

      // PROFILE-FIRST GATE: Even if Gemini emits an EMI event on a blank ₹0 profile,
      // convert it to a pending purchase so we ask salary/savings/expenses + Cash vs EMI first.
      let interceptedFromBlankProfile = false;
      let correctedEventAmount: { label: string; orig: number; fixed: number } | null = null;
      if (addedEmiEvent && nextProfile.income === 0) {
        interceptedFromBlankProfile = true;
        const evToHold = addedEmiEvent;
        nextEvents = nextEvents.filter((e) => e.itemKey !== evToHold.itemKey);
        const rawOrig =
          payload.addEvents?.find((r) => normalizeItemKey(r.itemKey || r.label) === evToHold.itemKey)
            ?.amount || evToHold.amount;
        correctedEventAmount = {
          label: prettyItemLabel(evToHold.itemKey),
          orig: Math.round(rawOrig),
          fixed: evToHold.amount,
        };
        addedEmiEvent = null;
        if (!payload.needsTenureFor) {
          payload = {
            ...payload,
            needsTenureFor: {
              itemKey: evToHold.itemKey,
              label: prettyItemLabel(evToHold.itemKey),
              principal: evToHold.amount,
              wantsCashCompare: true,
            },
          };
        }
        nextProfile.hasData = false;
      } else if (addedEmiEvent) {
        const rawOrig =
          payload.addEvents?.find((r) => normalizeItemKey(r.itemKey || r.label) === addedEmiEvent!.itemKey)
            ?.amount || addedEmiEvent.amount;
        if (Math.round(rawOrig) !== addedEmiEvent.amount) {
          correctedEventAmount = {
            label: prettyItemLabel(addedEmiEvent.itemKey),
            orig: Math.round(rawOrig),
            fixed: addedEmiEvent.amount,
          };
        }
      }

      // Deterministic guardrail on pending purchase / tenure item (fixes 3L -> 30L slips!)
      let nextPending: PendingTenureItem | null = payload.needsTenureFor
        ? {
            ...payload.needsTenureFor,
            itemKey: normalizeItemKey(payload.needsTenureFor.itemKey || payload.needsTenureFor.label),
            label: prettyItemLabel(normalizeItemKey(payload.needsTenureFor.itemKey || payload.needsTenureFor.label)),
            principal: verifyPrincipalAmount(rawUserInput, Math.max(0, Math.round(payload.needsTenureFor.principal || 0))),
          }
        : null;

      // Preserve existing pending purchase if user just provided salary/savings/expenses without canceling
      if (!nextPending && !addedEmiEvent && pendingTenureItem && hasAnyUpdate) {
        nextPending = pendingTenureItem;
      }

      // Apply horizon update
      const nextHorizon: Horizon =
        payload.horizon === 24 ? 24 : payload.horizon === 12 ? 12 : horizon;

      setProfile(nextProfile);
      setEvents(nextEvents);
      setHorizon(nextHorizon);
      setPendingTenureItem(nextPending);

      const postSim = simulate(nextProfile, nextEvents, nextHorizon, interestRate);

      // Compute Cash vs EMI comparison card when an EMI event is finalized
      let comparison = undefined;
      if (addedEmiEvent && addedEmiEvent.tenureMonths) {
        comparison = computeCashVsEmi(
          nextProfile,
          nextEvents,
          {
            itemKey: addedEmiEvent.itemKey,
            label: addedEmiEvent.label,
            principal: addedEmiEvent.amount,
          },
          addedEmiEvent.tenureMonths,
          interestRate
        );
      }

      // PROFILE-FIRST GATE: Only show 6/12/24m EMI cards once we actually know the user's monthly income!
      let multiTenurePreview = undefined;
      if (nextPending && nextProfile.income > 0) {
        const pItem = nextPending;
        const freeBefore = postSim.monthlySurplus;
        multiTenurePreview = {
          itemLabel: pItem.label,
          principal: pItem.principal,
          ratePct: interestRate,
          monthlyFreeBefore: freeBefore,
          options: [6, 12, 24].map((m) => {
            const emi = calcEmi(pItem.principal, interestRate, m);
            const newEssential = postSim.monthlyEssentialOutflow + emi;
            const backupAfter =
              newEssential > 0 ? Number((nextProfile.savings / newEssential).toFixed(1)) : 0;
            return {
              tenureMonths: m,
              emiMonthly: emi,
              totalInterest: Math.max(0, emi * m - pItem.principal),
              surplusAfter: freeBefore - emi,
              backupAfter,
            };
          }),
        };
      }

      // Guard reply text if Gemini hallucinated a 10x amount (e.g. ₹3,000,000 for 3L) OR
      // jumped straight to EMI on a completely blank ₹0 profile!
      let finalReply = payload.reply;
      let finalFollowups = payload.followups?.length ? payload.followups.slice(0, 4) : undefined;
      const isEn = language === 'en';
      if (nextPending && (payload.needsTenureFor || interceptedFromBlankProfile)) {
        const origP = Math.round(payload.needsTenureFor?.principal || nextPending.principal || 0);
        const fixedP = nextPending.principal;
        const fixedCompact = formatCompactINR(fixedP);
        if (nextProfile.income === 0) {
          finalReply = isEn
            ? `Got it — you want to plan a **${nextPending.label} (${fixedCompact})**. Before choosing **Cash vs EMI**, please share your financial details so I can give honest advice:\n• Monthly **salary / income**\n• Current **savings** (bank balance)\n• **Rent** & **living expenses**\n• Any **existing EMI** or **SIP** (0 if none)\n• Preference: **Cash**, **EMI**, or **compare both**?`
            : `Theek hai — aap **${nextPending.label} (${fixedCompact})** lena chahte ho. **Cash vs EMI** decide karne se pehle ye details bata do taaki sahi advice mil sake:\n• Monthly **salary / income**\n• Abhi ki **savings** (bank mein kitna hai)\n• **Rent** & **ghar ka kharcha**\n• Koi **purani EMI** ya **SIP** (0 ho to 0)\n• Preference: **Cash**, **EMI**, ya **dono compare**?`;
          finalFollowups = isEn
            ? [
                'salary 50k, savings 1L, rent 10k, living 12k, old emi 0',
                'salary 30k, savings 40k, rent 8k, living 10k, compare cash vs emi',
              ]
            : [
                'salary 50k, savings 1L, rent 10k, ghar ka kharcha 12k, purani emi 0',
                'salary 30k, savings 40k, rent 8k, ghar 10k, cash vs emi compare',
              ];
        } else if (origP !== fixedP && origP > 0) {
          finalReply = isEn
            ? `Got it — **${nextPending.label} (${fixedCompact})**. Would you like to check **Cash**, **EMI**, or **compare both**? Pick 6, 12, or 24 months below:`
            : `Theek hai — **${nextPending.label} (${fixedCompact})**. **Cash** lena hai, **EMI** par, ya **dono compare** karein? Neeche 6, 12, ya 24 mahine choose karo:`;
        }
      } else if (addedEmiEvent && correctedEventAmount && correctedEventAmount.orig !== correctedEventAmount.fixed) {
        const emiAmt = calcEmi(addedEmiEvent.amount, interestRate, addedEmiEvent.tenureMonths ?? 12);
        const totalInt = Math.max(0, emiAmt * (addedEmiEvent.tenureMonths ?? 12) - addedEmiEvent.amount);
        finalReply = isEn
          ? `Set **${addedEmiEvent.label}** on a **${addedEmiEvent.tenureMonths}-month EMI** (${formatINR(emiAmt)}/mo, total interest ${formatINR(totalInt)} @ ${interestRate}% p.a.). Compare Cash vs EMI below.`
          : `**${addedEmiEvent.label}** par **${addedEmiEvent.tenureMonths} mahine ki EMI** set ho gayi: har mahine **${formatINR(emiAmt)}** (extra byaj **${formatINR(totalInt)}** @ ${interestRate}% p.a.). Neeche Cash vs EMI compare dekho.`;
      }

      // Sanitize any 10x / 0.1x rupee slip inside Gemini prose (e.g. ₹4,000,000 -> ₹4,00,000 for a ₹4L Plot)
      finalReply = fixHallucinatedRupeeAmounts(finalReply, [
        nextPending?.principal,
        addedEmiEvent?.amount,
        ...nextEvents.map((e) => e.amount),
      ]);

      // CRITICAL:
      // 1) Never show ₹0 receipt card on a greeting or blank reset.
      // 2) While waiting for the user to pick a tenure (6 / 12 / 24 mo), HIDE Clear Monthly Summary
      //    and low-backup warnings so ONLY the clean 3 Pick Tenure cards (+ Cash vs EMI button) show.
      //    Once the user picks a tenure (or explicitly clicks Compare Cash vs EMI), show the full summary!
      const isExplicitCompareRequest = /\bcompare\b|\bcash\s*plan\b/i.test(rawUserInput);
      const isAwaitingTenurePick = Boolean(multiTenurePreview) && !isExplicitCompareRequest;
      const showReceipt = !payload.isGreeting && postSim.hasData && !isAwaitingTenurePick;
      const breakdown = showReceipt
        ? buildBreakdown(nextProfile, nextEvents, postSim, language)
        : undefined;

      if (isAwaitingTenurePick) {
        finalFollowups = undefined;
      }

      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        text: finalReply,
        timestamp: Date.now(),
        showReceipt,
        breakdown,
        receipt: showReceipt
          ? {
              income: postSim.monthlyIncome,
              totalOutflow: postSim.monthlyFixedOutflow,
              monthlySurplus: postSim.monthlySurplus,
              endBalance: postSim.endBalance,
              horizon: postSim.horizon,
              backupMonths: postSim.backupMonths,
              emiToIncomePct: postSim.emiToIncomePct,
              status: postSim.status,
            }
          : undefined,
        changeChips: changeChips.length > 0 ? changeChips : undefined,
        followups: finalFollowups,
        comparison,
        multiTenurePreview,
        isGreeting: payload.isGreeting,
        notice: fallbackNotice,
        modeUsed: usedMode,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    },
    [events, horizon, interestRate, language, pendingTenureItem, profile]
  );

  const handleSend = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: makeId('usr'),
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    // Try real Gemini backend if custom key or server key is available
    const shouldCallApi = Boolean(settings.apiKey.trim() || serverGeminiConfigured);
    if (shouldCallApi) {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (settings.apiKey.trim()) {
          headers['x-gemini-api-key'] = settings.apiKey.trim();
        }
        const res = await fetch(`${API_BASE}/api/chat`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: trimmed,
            model: settings.model,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            profile,
            events,
            pendingTenureItem,
            horizon,
            interestRate,
            language,
          }),
        });

        if (res.ok) {
          const json = await res.json();
          const data = json?.data as AIResponsePayload | undefined;
          if (data && typeof data.reply === 'string') {
            applyAIResult(data, trimmed, json.source === 'custom' ? 'custom' : 'server');
            setIsLoading(false);
            return;
          }
        } else {
          const errJson = await res.json().catch(() => ({}));
          const notice =
            typeof errJson?.message === 'string'
              ? `${errJson.message} Using Basic Mode parser.`
              : 'Gemini unavailable right now — using Basic Mode parser.';
          const fallback = runBasicHinglishParser(
            trimmed,
            profile,
            events,
            pendingTenureItem,
            interestRate,
            language
          );
          applyAIResult(fallback, trimmed, 'basic', notice);
          setIsLoading(false);
          return;
        }
      } catch {
        const fallback = runBasicHinglishParser(
          trimmed,
          profile,
          events,
          pendingTenureItem,
          interestRate,
          language
        );
        applyAIResult(
          fallback,
          trimmed,
          'basic',
          'Network unreachable — using Basic Mode parser.'
        );
        setIsLoading(false);
        return;
      }
    }

    // Pure Basic Mode deterministic Hinglish parser
    const parsed = runBasicHinglishParser(
      trimmed,
      profile,
      events,
      pendingTenureItem,
      interestRate,
      language
    );
    applyAIResult(parsed, trimmed, 'basic');
    setIsLoading(false);
  };

  return (
    <div className="paper-grain h-[100dvh] lg:h-screen w-full flex flex-col lg:flex-row overflow-hidden">
      {/* Zone 1: Desktop Obsidian Left Rail (68px) */}
      <LeftRail
        activeView={activeView}
        onSelectView={setActiveView}
        onLoadDemo={handleLoadDemo}
        onReset={handleReset}
        onOpenSettings={() => setSettingsOpen(true)}
        activeDemoCode={activeDemoCode}
        hasData={sim.hasData}
      />

      {/* Mobile Compact Obsidian Header (< lg) */}
      <header className="lg:hidden shrink-0 h-12 px-3.5 bg-[#141413] text-white flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-[9px] bg-[#FBF9F4] text-[#141413] font-display text-xl leading-none flex items-center justify-center shrink-0">
            R
          </div>
          <span className="font-display text-xl leading-none truncate">RunwaySim</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(['chat', 'sliders', 'compare', 'ledger'] as ActiveView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setActiveView(v);
                setMobilePane('chat');
              }}
              className={`px-2 py-1 rounded-full text-[10px] font-semibold capitalize whitespace-nowrap ${
                activeView === v && mobilePane === 'chat'
                  ? 'bg-white text-[#141413]'
                  : 'text-white/65'
              }`}
            >
              {v === 'compare' ? 'A/B' : v}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/75"
          >
            <GearIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Split Body: Center (49%) + Right Live Bento Deck (51%) */}
      <main className="flex-1 min-h-0 min-w-0 flex flex-col lg:flex-row pb-16 lg:pb-0">
        {/* Zone 2: Center Panel (49% on desktop) */}
        <div
          className={`flex-1 lg:flex-none lg:w-[49%] min-h-0 min-w-0 ${
            mobilePane === 'chat' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'
          }`}
        >
          {activeView === 'chat' && (
            <ChatPanel
              messages={messages}
              onSend={handleSend}
              onNewChat={handleReset}
              isLoading={isLoading}
              profile={profile}
              aiMode={aiMode}
              activeModel={settings.model}
              onOpenSettings={() => setSettingsOpen(true)}
              language={language}
              onChangeLanguage={handleChangeLanguage}
            />
          )}
          {activeView === 'sliders' && (
            <SlidersView
              profile={profile}
              horizon={horizon}
              interestRate={interestRate}
              events={events}
              onUpdateProfile={handleUpdateProfile}
              onChangeHorizon={setHorizon}
              onChangeInterestRate={setInterestRate}
              onAddEmiEvent={handleAddOrReplaceEvent}
              onRemoveEvent={handleRemoveEvent}
            />
          )}
          {activeView === 'compare' && (
            <CompareView
              profile={profile}
              currentSim={sim}
              planB={planB}
              onPinPlanB={handlePinPlanB}
              onClearPlanB={() => setPlanB(null)}
            />
          )}
          {activeView === 'ledger' && <LedgerView sim={sim} />}
        </div>

        {/* Zone 3: Right Live Bento Deck (51% on desktop, zero vertical scroll on laptop) */}
        <div
          className={`flex-1 lg:flex-none lg:w-[51%] min-h-0 min-w-0 ${
            mobilePane === 'deck' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'
          }`}
        >
          <LiveBentoDeck
            profile={profile}
            sim={sim}
            events={events}
            horizon={horizon}
            onChangeHorizon={setHorizon}
            onToggleStressTest={handleToggleStressTest}
            onRemoveEvent={handleRemoveEvent}
            planB={planB}
            onPinPlanB={handlePinPlanB}
            onOpenCompare={() => {
              setActiveView('compare');
              setMobilePane('chat');
            }}
            language={language}
          />
        </div>
      </main>

      {/* Mobile Bottom Floating Pill Dock (< lg) */}
      <nav
        className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 p-1 rounded-full bg-[#141413] text-white shadow-xl border border-white/10"
        aria-label="Mobile view switcher"
      >
        <button
          type="button"
          onClick={() => setMobilePane('chat')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
            mobilePane === 'chat' ? 'bg-white text-[#141413]' : 'text-white/75'
          }`}
        >
          <ChatIcon className="w-3.5 h-3.5" />
          Chat
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('deck')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
            mobilePane === 'deck' ? 'bg-white text-[#141413]' : 'text-white/75'
          }`}
        >
          <DeckIcon className="w-3.5 h-3.5" />
          Live Deck
        </button>
      </nav>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
        serverGeminiConfigured={serverGeminiConfigured}
      />

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#141413] text-[#FBF9F4] text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
