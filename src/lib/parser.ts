import type {
  AIResponsePayload,
  FinancialProfile,
  Horizon,
  Language,
  PendingTenureItem,
  SimEvent,
} from '../types';
import {
  calcEmi,
  formatCompactINR,
  formatINR,
  normalizeItemKey,
  prettyItemLabel,
} from './finance';

/**
 * Normalizes glued Hinglish words, common typos, and separators so both
 * nearest-amount matching and keyword extraction work without commas.
 */
export function normalizeHinglishText(input: string): string {
  let s = ` ${input.toLowerCase()} `;

  // Separate glued amount + Hindi particles like "2lakhka", "1.5lakhki", "3l kaa", "30kphone"
  s = s
    .replace(/(\d+(?:\.\d+)?)\s*(lakh|lac|lacs|lakhs|lk)(k+a+|k+i+|k+e+|ko|me|mein|par|pr)\b/gi, '$1 lakh $3 ')
    .replace(/(\d+(?:\.\d+)?)\s*(l)(k+a+|k+i+|k+e+|ko|me|mein|par|pr)\b/gi, '$1L $3 ')
    .replace(/(\d+(?:\.\d+)?)\s*(cr|crore|crores)(k+a+|k+i+|k+e+|ko)\b/gi, '$1 crore $3 ')
    .replace(/(\d+(?:\.\d+)?)\s*(k|hazar|hazaar)(k+a+|k+i+|k+e+|ko|me|mein|par|pr)\b/gi, '$1k $3 ')
    .replace(/(\d+(?:\.\d+)?)(lakh|lac|lacs|lakhs|crore|k|l)([a-z]{2,})/gi, '$1$2 $3')
    .replace(/([a-z]{2,})(\d+(?:\.\d+)?(?:lakh|lac|k|l|cr)\b)/gi, '$1 $2');

  // Common Hinglish typo normalization
  s = s
    .replace(/\b(eaning|erning|earnig|ernig|earning|earnings|kamai|kamata|kamaata|kamati|milta|milti|aamdani|amdani|salrtcy|salry|sallary|salari|salaray|salery|incme|incom)\b/g, ' salary ')
    .replace(/\b(oir|our|aurr|arr|nd)\b/g, ' , ')
    .replace(/\b(or)\b/g, ' , ')
    .replace(/\b(kharsh|khrcha|khrche|khrch|kharch|karch|kharc|khars|kharcha|kharche|krcha|khanna|khana|rashan|ration|daily|bijli|electricity|food|groceries|grocery)\b/g, ' living_kw ')
    .replace(/\b(kiraya|kiraye|kirya|pg|hostel|rent|rnt|reent|room\s*rent)\b/g, ' rent_kw ')
    .replace(/\b(purani|old|existing|pehle\s*ki|pehli|current)\s+emi\b/g, ' oldemi_kw ')
    .replace(/\b(saving|savings|savng|savin|savigs|seving|bachat|bank\s*balance|bank\s*mein|balance)\b/g, ' saving_kw ')
    .replace(/\b(sip|mutual\s*fund|mf)\b/g, ' sip_kw ')
    .replace(/\b(cat|gadi|gaadi)\b/g, ' car ')
    .replace(/\b(zameen|jamin|land)\b/g, ' plot ')
    .replace(/\b(mujeh|muje|mujhe|mje)\b/g, ' mujhe ')
    .replace(/\b(ak|ek)\b/g, ' ')
    .replace(/\b(mahine|mahina|months?|mons?|mo)\b/g, ' months ');

  // Normalize "ghar ka living_kw" or standalone "ghar <num>" → living_kw (NEVER existingEmi or house purchase!)
  s = s
    .replace(/\b(ghar|ghr)\s+(?:ka|ke|ki)\s+living_kw\b/g, ' living_kw ')
    .replace(/\b(ghar|ghr)\s+(?:ka|ke|ki)\b/g, ' living_kw ')
    .replace(/\b(ghar|ghr)\b(?!\s*(?:lena|kharidna|buy|purchase|loan))/g, ' living_kw ');

  // Normalize lakh/crore units right after numbers (preserve exact decimals)
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function parseAmountToken(numStr: string, unitRaw: string): number | null {
  const num = parseFloat(numStr.replace(/,/g, ''));
  if (!Number.isFinite(num) || num <= 0) return null;
  const u = (unitRaw || '').toLowerCase();
  if (u === 'cr' || u === 'crore' || u === 'crores') return Math.round(num * 10000000);
  if (u === 'l' || u === 'lakh' || u === 'lac' || u === 'lacs' || u === 'lakhs' || u === 'lk') {
    return Math.round(num * 100000);
  }
  if (u === 'k' || u === 'hazar' || u === 'hazaar') return Math.round(num * 1000);
  return Math.round(num);
}

interface AmountToken {
  value: number;
  start: number;
  end: number;
  raw: string;
}

interface LabelToken {
  kind: 'income' | 'savings' | 'rent' | 'living' | 'existingEmi' | 'sip' | 'item';
  itemKey?: string;
  start: number;
  end: number;
  raw: string;
}

const ITEM_WORDS =
  /\b(phone|iphone|mobile|smartphone|pc|computer|desktop|laptop|macbook|bike|motorcycle|scooter|scooty|car|plot|tablet|ipad|tv|fridge|ac|camera|sofa|gold|wedding|shaadi)\b/g;

function extractAmountTokens(norm: string): AmountToken[] {
  const tokens: AmountToken[] = [];
  // Matches rupee amounts; avoids standalone tenure counts like "6 months", "12m", "24m"
  const regex =
    /(?:₹|rs\.?\s*)?(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|lk|l|hazaar|hazar|k)?\b/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(norm)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    const unit = m[2] || '';
    const rawNum = m[1];
    const after = norm.slice(end, end + 12);
    const before = norm.slice(Math.max(0, start - 10), start);

    // Skip tenure numbers (e.g. "6 months", "12m", "24 mo")
    if (!unit && /^\s*(?:m\b|months\b)/i.test(after)) continue;
    // Skip "m1", "month 2" style references
    if (!unit && /\b(?:month|mahine)\s*$/i.test(before)) continue;
    // Skip tiny plain integers under 100 without k/l/cr unit (e.g., "3 members", "2 log")
    const val = parseAmountToken(rawNum, unit);
    if (!val) continue;
    if (!unit && val < 500) continue;

    tokens.push({ value: val, start, end, raw: m[0].trim() });
  }
  return tokens;
}

/**
 * Deterministic JS guardrail: parses all explicit rupee amounts from the user's raw text
 * (so an AI hallucination like turning "3l kaa" into 30,00,000 gets snapped back to 3,00,000).
 */
export function extractExactAmountsFromText(rawInput: string): number[] {
  const norm = normalizeHinglishText(rawInput);
  return extractAmountTokens(norm).map((t) => t.value);
}

/**
 * Verifies an item principal extracted by Gemini against the exact rupee amounts written
 * by the user. Fixes classic 10x / 0.1x LLM slips (e.g. 3L -> 30L or 30k -> 3L).
 */
export function verifyPrincipalAmount(rawInput: string, candidatePrincipal: number): number {
  const exacts = extractExactAmountsFromText(rawInput);
  if (exacts.length === 0) return candidatePrincipal;
  if (exacts.includes(candidatePrincipal)) return candidatePrincipal;

  // Snap obvious 10x / 0.1x / 100x decimal slip back to the user's exact written number
  for (const exact of exacts) {
    const ratio = candidatePrincipal / exact;
    if (
      Math.abs(ratio - 10) < 0.01 ||
      Math.abs(ratio - 0.1) < 0.001 ||
      Math.abs(ratio - 100) < 0.01 ||
      Math.abs(ratio - 0.01) < 0.0001
    ) {
      return exact;
    }
  }

  // Also check if the normalized text explicitly matched an item + amount pair
  const norm = normalizeHinglishText(rawInput);
  const { items } = matchAmountsToLabels(norm);
  if (items.length > 0) {
    return items[items.length - 1].amount;
  }

  return candidatePrincipal;
}

function extractLabelTokens(norm: string): LabelToken[] {
  const labels: LabelToken[] = [];
  const pushAll = (re: RegExp, kind: LabelToken['kind']) => {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(norm)) !== null) {
      labels.push({ kind, start: m.index, end: m.index + m[0].length, raw: m[0] });
    }
  };

  pushAll(/\b(salary|income|incom|student|freelancer|salaried|ctc|take\s*home|inhand|in\s*hand|pocket\s*money|allowance|stipend)\b/g, 'income');
  pushAll(/\bsaving_kw\b/g, 'savings');
  pushAll(/\brent_kw\b/g, 'rent');
  pushAll(/\bliving_kw\b/g, 'living');
  pushAll(/\boldemi_kw\b/g, 'existingEmi');
  pushAll(/\bsip_kw\b/g, 'sip');

  ITEM_WORDS.lastIndex = 0;
  let im: RegExpExecArray | null;
  while ((im = ITEM_WORDS.exec(norm)) !== null) {
    labels.push({
      kind: 'item',
      itemKey: normalizeItemKey(im[1]),
      start: im.index,
      end: im.index + im[0].length,
      raw: im[1],
    });
  }

  labels.sort((a, b) => a.start - b.start);
  return labels;
}

function extractTenureMonths(norm: string, rawInput: string): number | null {
  // Check exact short forms first: "6m", "6mo", "12m", "24m", "6 months", "18 mahine", "1 saal"
  const m1 = norm.match(/\b(\d{1,2})\s*(?:m\b|months\b)/i);
  if (m1) {
    const n = parseInt(m1[1], 10);
    if (n >= 1 && n <= 60) return n;
  }
  const m2 = rawInput.toLowerCase().match(/\b(\d{1,2})\s*(?:m|mo|mos|month|months|mahine|mahina)\b/);
  if (m2) {
    const n = parseInt(m2[1], 10);
    if (n >= 1 && n <= 60) return n;
  }
  const mYear = rawInput.toLowerCase().match(/\b(\d)\s*(?:yr|yrs|year|years|saal|sal)\b/);
  if (mYear) {
    const n = parseInt(mYear[1], 10) * 12;
    if (n >= 6 && n <= 60) return n;
  }
  return null;
}

function isPureGreeting(raw: string): boolean {
  const clean = raw.toLowerCase().replace(/[!.,?]+/g, '').trim();
  return /^(hi+|hello+|hey+|hlo+|namaste|namaskar|good\s*(morning|afternoon|evening)|yo+|sup|kaise\s*ho|kya\s*haal\s*hai)$/.test(clean);
}

function extractHorizon(raw: string): Horizon | null {
  const low = raw.toLowerCase();
  if (/\b24\s*(m|mo|month|months|mahine)\b/.test(low) && !/emi/.test(low)) return 24;
  if (/\b12\s*(m|mo|month|months|mahine)\b/.test(low) && !/emi/.test(low)) return 12;
  return null;
}

/**
 * Splits a normalized Hinglish message on clause separators (commas, "or", etc.)
 * and assigns each amount to its nearest label without letting "ghar" ever map to EMI.
 */
function matchAmountsToLabels(norm: string): {
  profileFields: Partial<Pick<FinancialProfile, 'income' | 'savings' | 'rent' | 'living' | 'existingEmi' | 'sip'>>;
  items: Array<{ itemKey: string; label: string; amount: number }>;
} {
  const profileFields: Partial<Pick<FinancialProfile, 'income' | 'savings' | 'rent' | 'living' | 'existingEmi' | 'sip'>> = {};
  const items: Array<{ itemKey: string; label: string; amount: number }> = [];

  // Split into clauses first by comma for high accuracy when commas exist
  const clauses = norm.split(/\s*,\s*/).filter(Boolean);

  for (const clause of clauses) {
    const amounts = extractAmountTokens(clause);
    const labels = extractLabelTokens(clause);
    if (amounts.length === 0 || labels.length === 0) continue;

    // 1-to-1 greedy nearest matching between amounts and labels inside each clause
    const usedA = new Set<number>();
    const usedL = new Set<number>();

    const pairs: Array<{ ai: number; li: number; dist: number; sameOrderBonus: number }> = [];
    for (let ai = 0; ai < amounts.length; ai++) {
      for (let li = 0; li < labels.length; li++) {
        const a = amounts[ai];
        const l = labels[li];
        const aCenter = (a.start + a.end) / 2;
        const lCenter = (l.start + l.end) / 2;
        let dist = Math.abs(aCenter - lCenter);
        // Penalize crossing another label or another amount heavily
        for (let k = 0; k < labels.length; k++) {
          if (k === li) continue;
          const kc = (labels[k].start + labels[k].end) / 2;
          if ((kc > Math.min(aCenter, lCenter)) && (kc < Math.max(aCenter, lCenter))) {
            dist += 100;
          }
        }
        // Slight preference for tight adjacency like "15k rent" or "rent 15k" or "2 lakh ka pc"
        const between = clause.slice(Math.min(a.end, l.end), Math.max(a.start, l.start)).trim();
        const wordGap = between ? between.split(/\s+/).length : 0;
        const bonus = wordGap <= 2 ? -5 : 0;
        // Prefer matching "1.5L bike" / "30k phone" directly
        const sameOrderBonus = labels[li].kind === 'item' && a.end <= l.start ? -4 : 0;
        pairs.push({ ai, li, dist: dist + bonus, sameOrderBonus });
      }
    }

    pairs.sort((x, y) => (x.dist + x.sameOrderBonus) - (y.dist + y.sameOrderBonus));

    for (const p of pairs) {
      if (usedA.has(p.ai) || usedL.has(p.li)) continue;
      usedA.add(p.ai);
      usedL.add(p.li);
      const amt = amounts[p.ai].value;
      const lbl = labels[p.li];
      if (lbl.kind === 'item' && lbl.itemKey) {
        const existingIdx = items.findIndex((i) => i.itemKey === lbl.itemKey);
        const obj = { itemKey: lbl.itemKey, label: prettyItemLabel(lbl.itemKey), amount: amt };
        if (existingIdx >= 0) items[existingIdx] = obj;
        else items.push(obj);
      } else if (lbl.kind !== 'item') {
        profileFields[lbl.kind] = amt;
      }
    }
  }

  return { profileFields, items };
}

export function runBasicHinglishParser(
  rawInput: string,
  currentProfile: FinancialProfile,
  currentEvents: SimEvent[],
  pendingTenureItem: PendingTenureItem | null,
  interestRate: number,
  lang: Language = 'hinglish'
): AIResponsePayload {
  const isEn = lang === 'en';
  const trimmed = rawInput.trim();
  const low = trimmed.toLowerCase();

  // 1. Greeting rule: friendly 1-2 lines, NO ₹0 receipt card
  if (isPureGreeting(trimmed)) {
    return {
      reply: isEn
        ? 'Hi! Share your monthly **salary**, current **savings**, and regular **expenses** (rent, living, existing EMI) — I will show your clear 12/24-month summary.'
        : 'Namaste! Batao aapki monthly **salary**, abhi ki **savings**, aur regular **expenses** (rent, ghar ka kharcha, purani EMI) kitne hain — main seedha aur saaf hisab bana dunga.',
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [],
      removeEventLabels: [],
      needsTenureFor: null,
      horizon: null,
      followups: [
        '60k kamaata hu',
        'salary 50k, rent 10k, ghar ka kharcha 12k, purani emi 5k, sip 3k',
        'student 18k, pg 7.5k, khana 6k, 30k phone 6m emi',
      ],
      isGreeting: true,
    };
  }

  // 2. Reset request
  if (/^(reset|clear|start over|naya|fresh|blank)\b/.test(low)) {
    return {
      reply: isEn
        ? 'Everything is reset. Share your **salary**, **savings**, and **expenses** to start a fresh calculation.'
        : 'Sab reset kar diya hai. Ab apni **salary**, **savings**, aur **kharcha** share karo to fresh calculation shuru karein.',
      replaceScenario: true,
      profileUpdates: { income: 0, savings: 0, rent: 0, living: 0, existingEmi: 0, sip: 0, label: 'Blank Slate' },
      addEvents: [],
      removeEventLabels: currentEvents.map((e) => e.label),
      needsTenureFor: null,
      horizon: null,
      followups: ['60k kamaata hu', '45k salary, rent 10k, ghar 14k, 1.5L bike EMI'],
      isGreeting: true,
    };
  }

  // 2a. Today's date query (e.g. "ajj date ky h", "aaj ki date", "what is today's date")
  if (/\b(date|tareekh|tarikh|din)\b/.test(low) && extractAmountTokens(normalizeHinglishText(trimmed)).length === 0) {
    const todayStr = new Date().toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return {
      reply: isEn
        ? `Today is **${todayStr}** (IST). Share your monthly salary, savings, and expenses whenever you're ready to plan!`
        : `Aaj **${todayStr}** (IST) hai. Jab bhi plan karna ho, apni monthly salary, savings, aur kharcha bata do!`,
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [],
      removeEventLabels: [],
      needsTenureFor: null,
      horizon: null,
      followups: isEn
        ? ['I earn 50k per month', 'Show me a demo profile']
        : ['60k kamaata hu', 'salary 50k, rent 10k, ghar ka kharcha 12k'],
      isGreeting: true,
    };
  }

  // 2b. Explain / Hisab / Summary queries (so asking "kese", "samjhao", "hisab batao" never fails!)
  const isExplainQuery =
    /\b(samjhao|samjha|explain|hisab|hisaab|breakdown|calculation|calculate|kaise|kese|kya\s+hua|kitna\s+bachega|mera\s+plan|detail|summary)\b/i.test(
      low
    ) && extractAmountTokens(normalizeHinglishText(trimmed)).length === 0;

  if (isExplainQuery) {
    if (!currentProfile.hasData && currentEvents.length === 0) {
      return {
        reply:
          'Abhi koi data save nahi hai, isliye hisab khali hai.\n\n**Shuru karne ke liye** ek line mein likho:\n• `"salary 50k, rent 10k, ghar ka kharcha 12k, savings 80k"`\n• Ya left rail se `S`, `St`, ya `F` demo try karke dekho.',
        replaceScenario: false,
        profileUpdates: {},
        addEvents: [],
        removeEventLabels: [],
        needsTenureFor: null,
        horizon: null,
        followups: [
          'salary 50k, rent 10k, ghar ka kharcha 12k, purani emi 5k, sip 3k',
          'student 18k, pg 7.5k, khana 6k, 30k phone 6m emi',
        ],
        isGreeting: true,
      };
    }

    const totalOut =
      currentProfile.rent +
      currentProfile.living +
      currentProfile.existingEmi +
      currentProfile.sip +
      currentEvents
        .filter((e) => e.type === 'emi' && e.startMonth <= 1)
        .reduce((sum, e) => sum + calcEmi(e.amount, interestRate, e.tenureMonths ?? 12), 0);
    const surplus = currentProfile.income - totalOut;

    return {
      reply: isEn
        ? `Here is your clear monthly summary:\n• Monthly salary: **${formatINR(currentProfile.income)}**\n• Total monthly expenses: **${formatINR(totalOut)}**\n• Result: **${surplus >= 0 ? `${formatINR(surplus)}/mo saved` : `${formatINR(Math.abs(surplus))}/mo extra needed`}**\n\nCheck the full breakdown below.`
        : `Ye raha aapka seedha aur saaf hisab:\n• Monthly salary: **${formatINR(currentProfile.income)}**\n• Kul monthly kharcha: **${formatINR(totalOut)}**\n• Result: **${surplus >= 0 ? `${formatINR(surplus)}/mo bachega` : `${formatINR(Math.abs(surplus))}/mo extra lagega`}**\n\nNeeche har item alag-alag dikhaya hai.`,
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [],
      removeEventLabels: [],
      needsTenureFor: null,
      horizon: null,
      followups:
        surplus < 0
          ? isEn
            ? ['Yes, ₹5k extra income', 'No extra income', 'Extend EMI to 24 months']
            : ['Haan, ₹5k extra income', 'Nahi, koi extra income nahi', 'EMI 24 mahine karo']
          : ['1.5L bike EMI check karo', 'Job Loss 3m test karo', 'Bonus +₹50k add karo'],
    };
  }

  // 2d. Extra income reply handling (when user has shortfall and answers the extra-income question)
  const isNoExtraIncome =
    /\b(nahi|no|nope|na)\b/.test(low) && /\b(extra|side|income|support|aur)\b/.test(low);
  if (isNoExtraIncome) {
    const activeEmi = currentEvents.find((e) => e.type === 'emi');
    return {
      reply: isEn
        ? `Got it — no extra income. To avoid falling short every month, you have 3 clear options:\n• **Increase EMI tenure** (e.g., 12m → 24m) to lower your monthly payment.\n• **Pause or reduce SIP / living expenses** slightly.\n• **Save up first and buy cash** later.`
        : `Samajh gaya — koi extra income nahi hai. Har mahine paisa kam na pade, iske 3 seedhe upay hain:\n• **EMI tenure badha do** (jaise 12m → 24m) taaki monthly kist kam ho.\n• **SIP ya daily kharcha** thoda kam karo.\n• **Pehle savings badhao**, phir cash se lo.`,
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [],
      removeEventLabels: [],
      needsTenureFor: null,
      horizon: null,
      followups: activeEmi
        ? isEn
          ? ['Extend EMI to 24 months', 'Job Loss 3m test']
          : ['EMI 24 mahine karo', 'Job Loss 3m test karo']
        : isEn
        ? ['Reduce SIP to ₹0', 'Open Sliders']
        : ['SIP ₹0 kar do', 'Kharcha kam karna hai'],
    };
  }

  const isExtraIncomeAdd =
    /\b(extra|side|freelance|part\s*time|support|ghar\s*se\s*support|pocket\s*money|bonus\s*monthly)\b/.test(low) &&
    !/\b(nahi|no|nope)\b/.test(low);
  if (isExtraIncomeAdd) {
    const extraTokens = extractAmountTokens(normalizeHinglishText(trimmed));
    if (extraTokens.length > 0 && currentProfile.hasData) {
      const extraAmt = extraTokens[0].value;
      const newIncome = currentProfile.income + extraAmt;
      return {
        reply: isEn
          ? `Added **${formatINR(extraAmt)}/mo extra income**! Your total monthly income is now **${formatINR(newIncome)}**. See the updated summary below.`
          : `**${formatINR(extraAmt)}/mo extra income** add kar di hai! Ab aapki total monthly income **${formatINR(newIncome)}** ho gayi hai. Neeche updated hisab dekho.`,
        replaceScenario: false,
        profileUpdates: { income: newIncome },
        addEvents: [],
        removeEventLabels: [],
        needsTenureFor: null,
        horizon: null,
        followups: ['Job Loss 3m test karo', 'Pin Plan B'],
      };
    }
  }

  // 2e. Extend existing EMI tenure shortcut ("EMI 24 mahine karo" / "Extend EMI to 24 months")
  if (/\b(extend|badha|karo|change)\b/.test(low) && /\bemi\b/.test(low)) {
    const targetTenure = extractTenureMonths(normalizeHinglishText(trimmed), trimmed);
    const activeEmi = currentEvents.find((e) => e.type === 'emi');
    if (targetTenure && activeEmi) {
      const newEmi = calcEmi(activeEmi.amount, interestRate, targetTenure);
      return {
        reply: isEn
          ? `Updated **${activeEmi.label}** to **${targetTenure} months** — new monthly EMI is **${formatINR(newEmi)}/mo**.`
          : `**${activeEmi.label}** ko **${targetTenure} mahine** par set kar diya hai — ab monthly EMI **${formatINR(newEmi)}/mo** hogi.`,
        replaceScenario: false,
        profileUpdates: {},
        addEvents: [
          {
            itemKey: activeEmi.itemKey,
            label: activeEmi.label,
            type: 'emi',
            amount: activeEmi.amount,
            tenureMonths: targetTenure,
            startMonth: activeEmi.startMonth,
          },
        ],
        removeEventLabels: [],
        needsTenureFor: null,
        horizon: targetTenure > 12 ? 24 : null,
        followups: ['Job Loss 3m test karo', 'Pin Plan B'],
        explicitTenurePicked: targetTenure,
      };
    }
  }

  // 2c. Remove stress test / event in chat
  if (/job\s*loss.*(hata|remove|band|off)|hatao\s*job\s*loss/.test(low)) {
    return {
      reply: isEn
        ? 'Removed the **Job Loss 3m** stress test. Updated summary is below.'
        : '**Job Loss 3m** stress test hata diya hai. Updated normal projection aur hisab neeche dekho.',
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [],
      removeEventLabels: ['Job Loss 3m', 'stress_job_loss'],
      needsTenureFor: null,
      horizon: null,
      followups: ['1.5L bike EMI check karo', 'Medical ₹1L test karo'],
    };
  }

  // 3. Pending tenure quick reply handling (e.g. "6 mahine EMI", "12m", "Cash plan compare karo")
  const wantsCashCompare = /\bcash\b/.test(low) && /\b(compare|ya|vs|plan|lu|lena|better|sahi)\b/.test(low);
  const pickedTenureOnly = extractTenureMonths(normalizeHinglishText(trimmed), trimmed);

  if (
    pendingTenureItem &&
    (pickedTenureOnly !== null || /^cash\s*plan/i.test(trimmed)) &&
    extractAmountTokens(normalizeHinglishText(trimmed)).length === 0
  ) {
    if (pickedTenureOnly === null && wantsCashCompare) {
      return {
        reply: `${pendingTenureItem.label} (${formatCompactINR(pendingTenureItem.principal)}) ke liye **Wait & Buy Cash** vs **EMI options** neeche compare kar diye hain (${interestRate}% p.a. reducing balance). Kaunsi tenure select karni hai?`,
        replaceScenario: false,
        profileUpdates: {},
        addEvents: [],
        removeEventLabels: [],
        needsTenureFor: { ...pendingTenureItem, wantsCashCompare: true },
        horizon: null,
        followups: ['6 mahine EMI', '12 mahine EMI', '24 mahine EMI'],
        wantsCashCompare: true,
      };
    }

    const tenure = pickedTenureOnly ?? 12;
    const emi = calcEmi(pendingTenureItem.principal, interestRate, tenure);
    return {
      reply: `**${pendingTenureItem.label} ${formatCompactINR(pendingTenureItem.principal)}** ke liye **${tenure} mahine ki EMI** set kar di hai (**${formatINR(emi)}/mo** @ ${interestRate}% p.a.). Neeche cash vs EMI comparison aur updated runway dekho.`,
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [
        {
          itemKey: pendingTenureItem.itemKey,
          label: `${pendingTenureItem.label} ${formatCompactINR(pendingTenureItem.principal)}`,
          type: 'emi',
          amount: pendingTenureItem.principal,
          tenureMonths: tenure,
          startMonth: 1,
        },
      ],
      removeEventLabels: [],
      needsTenureFor: null,
      horizon: tenure > 12 ? 24 : null,
      followups: ['Job Loss 3m test karo', 'Cash plan compare karo', '24 mahine EMI'],
      wantsCashCompare: true,
      explicitTenurePicked: tenure,
    };
  }

  // 4. Stress test shortcuts typed in chat
  if (/job\s*loss|layoff|naukri\s*gayi/.test(low)) {
    return {
      reply: '**Job Loss 3m** stress test Month 2 se add kar diya hai. Neeche lowest balance aur backup runway par iska asli asar dekho.',
      replaceScenario: false,
      profileUpdates: {},
      addEvents: [
        {
          itemKey: 'stress_job_loss',
          label: 'Job Loss 3m',
          type: 'income_pause',
          amount: 0,
          durationMonths: 3,
          startMonth: 2,
          isStressTest: true,
        },
      ],
      removeEventLabels: [],
      needsTenureFor: null,
      horizon: null,
      followups: ['Job Loss hatao', 'Bonus +₹50k add karo', 'Medical ₹1L test karo'],
    };
  }

  const norm = normalizeHinglishText(trimmed);
  const { profileFields, items } = matchAmountsToLabels(norm);
  const horizonUpdate = extractHorizon(trimmed);

  // Special case: plain "60k" when no label found and no prior income
  if (
    Object.keys(profileFields).length === 0 &&
    items.length === 0 &&
    !horizonUpdate
  ) {
    const bareAmounts = extractAmountTokens(norm);
    if (bareAmounts.length === 1 && currentProfile.income === 0) {
      profileFields.income = bareAmounts[0].value;
    }
  }

  // Decide replaceScenario: wipe demo ghost leakage or fresh full salary sentence
  const hasNewIncome = typeof profileFields.income === 'number' && profileFields.income > 0;
  const mentionsExpensesCount =
    (profileFields.rent !== undefined ? 1 : 0) +
    (profileFields.living !== undefined ? 1 : 0) +
    (profileFields.existingEmi !== undefined ? 1 : 0) +
    (profileFields.sip !== undefined ? 1 : 0);

  const replaceScenario =
    !currentProfile.hasData ||
    currentProfile.isDemo && hasNewIncome ||
    (hasNewIncome && mentionsExpensesCount === 0 && profileFields.savings === undefined) ||
    (hasNewIncome && mentionsExpensesCount >= 2);

  // Build merged values BEFORE routing purchase events so blank ₹0 profiles always ask details first!
  const mergedIncome = profileFields.income ?? (replaceScenario ? 0 : currentProfile.income);
  const mergedRent = profileFields.rent ?? (replaceScenario ? 0 : currentProfile.rent);
  const mergedLiving = profileFields.living ?? (replaceScenario ? 0 : currentProfile.living);
  const mergedOldEmi = profileFields.existingEmi ?? (replaceScenario ? 0 : currentProfile.existingEmi);
  const mergedSavings = profileFields.savings ?? (replaceScenario ? 0 : currentProfile.savings);
  const mergedSip = profileFields.sip ?? (replaceScenario ? 0 : currentProfile.sip);

  // Check if user wants a purchase/EMI item
  const wantsPurchase = items.length > 0;
  const mentionsEmi = /\bemi\b|installment|kist|loan/.test(low);
  const explicitTenure = wantsPurchase ? extractTenureMonths(norm, trimmed) : null;

  const addEvents: AIResponsePayload['addEvents'] = [];
  let needsTenureFor: PendingTenureItem | null = null;
  let wantsCashOut = wantsCashCompare;

  if (wantsPurchase) {
    // Handle primary item (last or largest mentioned purchase)
    const item = items[items.length - 1];
    if (explicitTenure !== null && mergedIncome > 0) {
      addEvents.push({
        itemKey: item.itemKey,
        label: `${item.label} ${formatCompactINR(item.amount)}`,
        type: 'emi',
        amount: item.amount,
        tenureMonths: explicitTenure,
        startMonth: 1,
      });
      wantsCashOut = true;
    } else if (mentionsEmi || wantsPurchase) {
      // NEVER silently assume EMI tenure OR dump EMI cards on a blank ₹0 profile!
      needsTenureFor = {
        itemKey: item.itemKey,
        label: item.label,
        principal: item.amount,
        wantsCashCompare: wantsCashCompare,
      };
    }
  }

  const missing: string[] = [];
  if (mergedIncome > 0) {
    if (mergedRent === 0 && profileFields.rent === undefined) missing.push('Rent');
    if (mergedLiving === 0 && profileFields.living === undefined) {
      missing.push(isEn ? 'Living expenses' : 'Ghar/daily kharcha');
    }
    if (mergedSavings === 0 && profileFields.savings === undefined) missing.push('Savings');
    if (mergedOldEmi === 0 && profileFields.existingEmi === undefined) {
      missing.push(isEn ? 'Existing EMI' : 'Purani EMI');
    }
  }

  const parts: string[] = [];
  const followups: string[] = [];

  if (Object.keys(profileFields).length > 0) {
    const noted: string[] = [];
    if (profileFields.income !== undefined) noted.push(`Salary **${formatCompactINR(profileFields.income)}**`);
    if (profileFields.savings !== undefined) noted.push(`Savings **${formatCompactINR(profileFields.savings)}**`);
    if (profileFields.rent !== undefined) noted.push(`Rent **${formatCompactINR(profileFields.rent)}**`);
    if (profileFields.living !== undefined) {
      noted.push(`${isEn ? 'Living' : 'Ghar/daily kharcha'} **${formatCompactINR(profileFields.living)}**`);
    }
    if (profileFields.existingEmi !== undefined) {
      noted.push(`${isEn ? 'Existing EMI' : 'Purani EMI'} **${formatCompactINR(profileFields.existingEmi)}**`);
    }
    if (profileFields.sip !== undefined) noted.push(`SIP **${formatCompactINR(profileFields.sip)}**`);
    parts.push(isEn ? `Updated ${noted.join(', ')}.` : `${noted.join(', ')} update kar diya hai.`);
  }

  // Keep pending purchase item alive when user replies with salary/savings/expenses
  if (!needsTenureFor && !addEvents.length && pendingTenureItem && Object.keys(profileFields).length > 0) {
    needsTenureFor = pendingTenureItem;
  }

  if (needsTenureFor) {
    const itemAmtCompact = formatCompactINR(needsTenureFor.principal);
    if (mergedIncome === 0) {
      // PROFILE-FIRST GATE: Never dump absurd EMI cards on a blank ₹0 profile!
      parts.push(
        isEn
          ? `Got it — you want to plan a **${needsTenureFor.label} (${itemAmtCompact})**. Before suggesting Cash vs EMI, please share a few quick details so I can give honest advice:`
          : `Theek hai — aap **${needsTenureFor.label} (${itemAmtCompact})** lena chahte ho. Sahi **Cash vs EMI** advice dene se pehle ye details bata do:`
      );
      parts.push(
        isEn
          ? `• Monthly **salary / income**\n• Current **savings** (bank balance)\n• **Rent** & **living expenses**\n• Any **existing EMI** or **SIP** (0 if none)\n• Preference: **Cash**, **EMI**, or **compare both**?`
          : `• Monthly **salary / income**\n• Abhi ki **savings** (bank mein kitna hai)\n• **Rent** & **ghar ka kharcha**\n• Koi **purani EMI** ya **SIP** (0 ho to 0)\n• Preference: **Cash**, **EMI**, ya **dono compare** karna hai?`
      );
      followups.push(
        isEn
          ? 'salary 50k, savings 1L, rent 10k, living 12k, old emi 0'
          : 'salary 50k, savings 1L, rent 10k, ghar ka kharcha 12k, purani emi 0',
        isEn
          ? 'salary 30k, savings 40k, rent 8k, living 10k, compare cash vs emi'
          : 'salary 30k, savings 40k, rent 8k, ghar 10k, cash vs emi compare'
      );
      wantsCashOut = true;
    } else if (!mentionsEmi && !wantsCashCompare && !pendingTenureItem) {
      // User only said "bike 3L" with NO mention of EMI or Cash yet — ask Cash vs EMI first!
      parts.push(
        isEn
          ? `Got it — **${needsTenureFor.label} (${itemAmtCompact})**. Should we check **Cash**, **EMI**, or **compare both**?`
          : `Theek hai — **${needsTenureFor.label} (${itemAmtCompact})**. Aap **Cash** lena chahte ho, **EMI** par, ya **dono compare** karein?`
      );
      parts.push(
        isEn
          ? `If EMI, pick **6, 12, or 24 months** below (${interestRate}% p.a.):`
          : `Agar EMI leni hai to **6, 12, ya 24 mahine** choose karo (${interestRate}% p.a.):`
      );
      followups.push(
        isEn ? 'Compare Cash vs EMI' : 'Cash plan compare karo',
        isEn ? '6 months EMI' : '6 mahine EMI',
        isEn ? '12 months EMI' : '12 mahine EMI',
        isEn ? '24 months EMI' : '24 mahine EMI'
      );
      wantsCashOut = true;
    } else {
      const intro = isEn
        ? `Before finalizing **${needsTenureFor.label} (${itemAmtCompact})**, compare Cash vs 6, 12, and 24-month EMI below (${interestRate}% p.a.):`
        : `**${needsTenureFor.label} (${itemAmtCompact})** final karne se pehle neeche Cash aur 6 / 12 / 24 mahine ke EMI options compare karo (${interestRate}% p.a.):`;
      parts.push(
        isEn
          ? `${intro}\n**How many months do you want — 6, 12, or 24 months?**`
          : `${intro}\n**Kitne mahine ki EMI rakhni hai — 6, 12, ya 24 mahine?**`
      );
      followups.push(
        isEn ? '6 months EMI' : '6 mahine EMI',
        isEn ? '12 months EMI' : '12 mahine EMI',
        isEn ? '24 months EMI' : '24 mahine EMI',
        isEn ? 'Compare Cash vs EMI' : 'Cash plan compare karo'
      );
      wantsCashOut = true;
    }
  } else if (addEvents.length > 0) {
    const ev = addEvents[0];
    const emi = calcEmi(ev.amount, interestRate, ev.tenureMonths ?? 12);
    const interest = Math.max(0, emi * (ev.tenureMonths ?? 12) - ev.amount);
    const totalOutAfter =
      mergedRent + mergedLiving + mergedOldEmi + mergedSip + emi;
    const diffAfter = mergedIncome - totalOutAfter;
    parts.push(
      isEn
        ? `Set **${ev.label}** on a **${ev.tenureMonths}-month EMI** (${formatINR(emi)}/mo, total interest ${formatINR(interest)} @ ${interestRate}% p.a.).`
        : `**${ev.label}** par **${ev.tenureMonths} mahine ki EMI** set ho gayi: har mahine **${formatINR(emi)}** jaayega (extra byaj **${formatINR(interest)}** @ ${interestRate}% p.a.).`
    );
    if (mergedIncome > 0 && diffAfter < 0) {
      const extraNeeded = Math.abs(diffAfter);
      parts.push(
        isEn
          ? `After this EMI, you are short by **${formatINR(extraNeeded)}/mo**. Do you have any **extra income** (side gig, freelance, or family support)?`
          : `Is EMI ke baad har mahine **${formatINR(extraNeeded)} extra lagega**. Kya aapki koi **extra income** hai (side job, freelance, ya ghar se support)?`
      );
      followups.push(
        isEn ? 'Yes, ₹5k extra income' : 'Haan, ₹5k extra income',
        isEn ? 'No extra income' : 'Nahi, koi extra income nahi',
        isEn ? 'Extend EMI to 24 months' : 'EMI 24 mahine karo'
      );
    } else {
      followups.push('Job Loss 3m test karo', 'Bonus +₹50k add karo', '24 mahine EMI');
    }
  } else if (missing.length > 0) {
    parts.push(
      isEn
        ? `Missing details: **${missing.join(', ')}**. Share them anytime (or enter 0) — here is your summary with what we have so far:`
        : `Ye details abhi missing hain: **${missing.join(', ')}**. Ye bata do (0 ho to 0 likh sakte ho) — tab tak neeche current hisab dekho:`
    );
    if (missing.includes('Rent') && missing.includes('Ghar/daily kharcha')) {
      followups.push('rent 10k, ghar ka kharcha 12k, savings 50k, purani emi 0');
      followups.push('rent 0, ghar ka kharcha 8k, savings 20k');
    } else if (missing.includes('Savings')) {
      followups.push('savings 50k', 'savings 1L, purani emi 0', 'savings 0');
    } else if (missing.includes('Purani EMI')) {
      followups.push('purani emi 0', 'purani emi 5k, sip 3k');
    }
  } else if (Object.keys(profileFields).length > 0) {
    const totalOutNow = mergedRent + mergedLiving + mergedOldEmi + mergedSip;
    const diffNow = mergedIncome - totalOutNow;
    if (mergedIncome > 0 && diffNow < 0) {
      parts.push(
        isEn
          ? `Your expenses exceed your salary — you need **${formatINR(Math.abs(diffNow))} extra every month**. Do you have any **extra income**?`
          : `Aapka kharcha salary se zyada hai — har mahine **${formatINR(Math.abs(diffNow))} extra lagega**. Kya aapki koi **extra income** hai?`
      );
      followups.push(
        isEn ? 'Yes, ₹5k extra income' : 'Haan, ₹5k extra income',
        isEn ? 'No extra income' : 'Nahi, koi extra income nahi'
      );
    } else {
      parts.push(
        isEn
          ? 'Updated your clear summary below — no confusing formulas, just direct amounts.'
          : 'Aapka seedha aur saaf hisab neeche update ho gaya hai.'
      );
      followups.push('1.5L bike EMI check karo', 'Job Loss 3m test karo', 'Medical ₹1L test karo');
    }
  } else if (horizonUpdate) {
    parts.push(
      isEn
        ? `Updated projection horizon to **${horizonUpdate} months**.`
        : `Projection horizon **${horizonUpdate} mahine** par set kar diya hai.`
    );
    followups.push('Job Loss 3m test karo', 'Pin Plan B');
  } else {
    parts.push(
      isEn
        ? 'I could not match a number. Try:\n• `"salary 50k, rent 10k, living 12k, savings 80k"`\n• `"1.5L bike 12m emi"`\n• `"extra income 5k"`'
        : 'Main exact number samajh nahi paaya. Aise seedha likh sakte ho:\n• `"salary 50k, rent 10k, ghar ka kharcha 12k, savings 80k"`\n• `"1.5L bike 12m emi"`\n• `"extra income 5k"`'
    );
    followups.push(
      '60k kamaata hu',
      'student 18k, pg 7.5k, khana 6k, 30k phone 6m emi',
      '45k salary, rent 10k, ghar 14k, 1.5L bike EMI'
    );
  }

  return {
    reply: parts.join('\n\n'),
    replaceScenario,
    profileUpdates: profileFields,
    addEvents,
    removeEventLabels: [],
    needsTenureFor,
    horizon: horizonUpdate ?? (addEvents[0]?.tenureMonths && addEvents[0].tenureMonths > 12 ? 24 : null),
    followups: followups.slice(0, 4),
    wantsCashCompare: wantsCashOut,
    explicitTenurePicked: explicitTenure,
  };
}
