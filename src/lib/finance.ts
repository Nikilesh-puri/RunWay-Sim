import type {
  CashVsEmiComparison,
  ChatBreakdown,
  DonutBucket,
  FinancialProfile,
  Horizon,
  Language,
  LedgerRow,
  PendingTenureItem,
  RunwayStatus,
  SimEvent,
  SimulationResult,
} from '../types';

export const DEFAULT_INTEREST_RATE = 10;

export const EMPTY_PROFILE: FinancialProfile = {
  hasData: false,
  isDemo: false,
  label: 'Blank Slate',
  income: 0,
  savings: 0,
  rent: 0,
  living: 0,
  existingEmi: 0,
  sip: 0,
  members: 1,
  safeLimit: 0,
};

export interface DemoPersona {
  code: 'S' | 'St' | 'F';
  name: string;
  hint: string;
  profile: FinancialProfile;
  events: SimEvent[];
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    code: 'S',
    name: 'Salaried',
    hint: '₹75k/mo • Bengaluru • ₹2L Savings',
    profile: {
      hasData: true,
      isDemo: true,
      label: 'Salaried Demo',
      income: 75000,
      savings: 200000,
      rent: 18000,
      living: 16000,
      existingEmi: 6000,
      sip: 10000,
      members: 1,
      safeLimit: 75000,
    },
    events: [],
  },
  {
    code: 'St',
    name: 'Student',
    hint: '₹18k/mo • PG & Allowance • ₹25k Savings',
    profile: {
      hasData: true,
      isDemo: true,
      label: 'Student Demo',
      income: 18000,
      savings: 25000,
      rent: 7500,
      living: 6000,
      existingEmi: 0,
      sip: 1000,
      members: 1,
      safeLimit: 15000,
    },
    events: [],
  },
  {
    code: 'F',
    name: 'Freelancer',
    hint: '₹95k/mo • Family of 3 • ₹3.5L Savings',
    profile: {
      hasData: true,
      isDemo: true,
      label: 'Freelancer Demo',
      income: 95000,
      savings: 350000,
      rent: 22000,
      living: 24000,
      existingEmi: 8000,
      sip: 12000,
      members: 3,
      safeLimit: 150000,
    },
    events: [],
  },
];

export const STRESS_TESTS: Array<{
  id: string;
  itemKey: string;
  label: string;
  shortLabel: string;
  type: SimEvent['type'];
  amount: number;
  durationMonths?: number;
  startMonth: number;
}> = [
  {
    id: 'stress-job-loss',
    itemKey: 'stress_job_loss',
    label: 'Job Loss 3m',
    shortLabel: 'Job Loss 3m',
    type: 'income_pause',
    amount: 0,
    durationMonths: 3,
    startMonth: 2,
  },
  {
    id: 'stress-medical',
    itemKey: 'stress_medical',
    label: 'Medical ₹1L',
    shortLabel: 'Medical ₹1L',
    type: 'one_time_expense',
    amount: 100000,
    startMonth: 2,
  },
  {
    id: 'stress-rent-hike',
    itemKey: 'stress_rent_hike',
    label: 'Rent +₹4k',
    shortLabel: 'Rent +₹4k',
    type: 'rent_delta',
    amount: 4000,
    startMonth: 1,
  },
  {
    id: 'stress-bonus',
    itemKey: 'stress_bonus',
    label: 'Bonus +₹50k',
    shortLabel: 'Bonus +₹50k',
    type: 'one_time_income',
    amount: 50000,
    startMonth: 3,
  },
];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}₹${Math.abs(safe).toLocaleString('en-IN')}`;
}

export function formatCompactINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(abs % 10000000 === 0 ? 0 : 2)}Cr`;
  }
  if (abs >= 100000) {
    const val = abs / 100000;
    return `${sign}₹${val % 1 === 0 ? val.toFixed(0) : val.toFixed(val < 10 ? 1 : 0).replace(/\.0$/, '')}L`;
  }
  if (abs >= 1000) {
    const val = abs / 1000;
    return `${sign}₹${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

/**
 * Standard reducing-balance EMI formula.
 */
export function calcEmi(principal: number, annualRatePct: number, tenureMonths: number): number {
  const p = Math.max(0, principal);
  const n = Math.max(1, Math.round(tenureMonths));
  if (p === 0) return 0;
  const r = Math.max(0, annualRatePct) / 12 / 100;
  if (r === 0) return Math.round(p / n);
  const factor = Math.pow(1 + r, n);
  return Math.round((p * r * factor) / (factor - 1));
}

export function getEventMonthlyEmi(ev: SimEvent, annualRatePct: number): number {
  if (ev.type !== 'emi') return 0;
  return calcEmi(ev.amount, annualRatePct, ev.tenureMonths ?? 12);
}

export function normalizeItemKey(raw: string): string {
  const s = raw.toLowerCase().trim();
  if (/phone|iphone|mobile|smartphone|pixel|oneplus|samsung/.test(s)) return 'phone';
  if (/\bpc\b|computer|desktop|gaming pc|rig/.test(s)) return 'pc';
  if (/laptop|macbook|notebook/.test(s)) return 'laptop';
  if (/bike|motorcycle|scooty|scooter|bullet|enfield|activa|ktm/.test(s)) return 'bike';
  if (/\bcar\b|\bcat\b|gadi|gaadi|suv|sedan|hatchback/.test(s)) return 'car';
  if (/plot|zameen|jamin|land|property|flat/.test(s)) return 'plot';
  if (/ipad|tablet|\btab\b/.test(s)) return 'tablet';
  if (/\btv\b|television/.test(s)) return 'tv';
  if (/fridge|refrigerator/.test(s)) return 'fridge';
  if (/\bac\b|air conditioner/.test(s)) return 'ac';
  if (/camera|dslr|lens/.test(s)) return 'camera';
  if (/sofa|bed|furniture/.test(s)) return 'furniture';
  if (/gold|jewellery|jewelry/.test(s)) return 'gold';
  if (/wedding|shaadi|shadi/.test(s)) return 'wedding';
  if (/trip|vacation|travel|goa|europe/.test(s)) return 'trip';
  if (/medical|hospital|health/.test(s)) return 'medical';
  if (/job.?loss|layoff/.test(s)) return 'stress_job_loss';
  if (/bonus/.test(s)) return 'bonus';
  if (/rent.?hike|rent \+/.test(s)) return 'stress_rent_hike';
  return s.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'item';
}

export function prettyItemLabel(itemKey: string): string {
  const map: Record<string, string> = {
    phone: 'Phone',
    pc: 'PC',
    laptop: 'Laptop',
    bike: 'Bike',
    car: 'Car',
    plot: 'Plot',
    tablet: 'Tablet',
    tv: 'TV',
    fridge: 'Fridge',
    ac: 'AC',
    camera: 'Camera',
    furniture: 'Furniture',
    gold: 'Gold',
    wedding: 'Wedding',
    trip: 'Trip',
    medical: 'Medical',
    bonus: 'Bonus',
  };
  if (map[itemKey]) return map[itemKey];
  return itemKey.charAt(0).toUpperCase() + itemKey.slice(1).replace(/_/g, ' ');
}

export function getMonthShortLabel(offsetFromNow: number): string {
  const base = new Date();
  const d = new Date(base.getFullYear(), base.getMonth() + offsetFromNow, 1);
  return d.toLocaleDateString('en-IN', { month: 'short' });
}

export function simulate(
  profile: FinancialProfile,
  events: SimEvent[],
  horizon: Horizon,
  interestRate: number = DEFAULT_INTEREST_RATE
): SimulationResult {
  const hasAnyNumber =
    profile.hasData ||
    profile.income > 0 ||
    profile.savings > 0 ||
    profile.rent > 0 ||
    profile.living > 0 ||
    profile.existingEmi > 0 ||
    profile.sip > 0 ||
    events.length > 0;

  if (!hasAnyNumber) {
    return {
      hasData: false,
      horizon,
      interestRate,
      status: 'EMPTY',
      endBalance: 0,
      lowestBalance: 0,
      lowestBalanceMonth: 0,
      monthlyIncome: 0,
      monthlyFixedOutflow: 0,
      monthlyEssentialOutflow: 0,
      monthlyNewEmi: 0,
      monthlySurplus: 0,
      emiToIncomePct: 0,
      backupMonths: 0,
      ledger: [],
      donut: [
        { key: 'rentAndOldEmi', label: 'Rent + Purani EMI', amount: 0, pct: 0, color: '#8C6D4F' },
        { key: 'newEmi', label: 'Nayi EMI', amount: 0, pct: 0, color: '#E04F33' },
        { key: 'living', label: 'Ghar ka kharcha', amount: 0, pct: 0, color: '#C98A18' },
        { key: 'sip', label: 'SIP', amount: 0, pct: 0, color: '#24506B' },
        { key: 'freeCash', label: 'Bachega (Free)', amount: 0, pct: 0, color: '#157347' },
      ],
      totalNewEmiInterest: 0,
    };
  }

  let running = Math.max(0, profile.savings);
  let lowestBalance = running;
  let lowestBalanceMonth = 1;
  let totalNewEmiInterest = 0;

  for (const ev of events) {
    if (ev.type === 'emi') {
      const m = ev.tenureMonths ?? 12;
      const emi = calcEmi(ev.amount, interestRate, m);
      totalNewEmiInterest += Math.max(0, emi * m - ev.amount);
    }
  }

  const ledger: LedgerRow[] = [];

  for (let m = 1; m <= horizon; m++) {
    const opening = running;
    const notes: string[] = [];

    let monthIncome = profile.income;
    let monthRentDelta = 0;
    let monthNewEmi = 0;
    let oneTimeNet = 0;

    for (const ev of events) {
      if (ev.type === 'income_pause') {
        const dur = ev.durationMonths ?? 3;
        if (m >= ev.startMonth && m < ev.startMonth + dur) {
          monthIncome = 0;
          notes.push(`${ev.label}`);
        }
      } else if (ev.type === 'rent_delta') {
        if (m >= ev.startMonth) {
          monthRentDelta += ev.amount;
          if (m === ev.startMonth) notes.push(ev.label);
        }
      } else if (ev.type === 'emi') {
        const tenure = ev.tenureMonths ?? 12;
        if (m >= ev.startMonth && m < ev.startMonth + tenure) {
          const emi = calcEmi(ev.amount, interestRate, tenure);
          monthNewEmi += emi;
          const inst = m - ev.startMonth + 1;
          notes.push(`${ev.label} (${inst}/${tenure})`);
        }
      } else if (ev.type === 'one_time_expense') {
        if (m === ev.startMonth) {
          oneTimeNet -= ev.amount;
          notes.push(`${ev.label} (-${formatCompactINR(ev.amount)})`);
        }
      } else if (ev.type === 'one_time_income') {
        if (m === ev.startMonth) {
          oneTimeNet += ev.amount;
          notes.push(`${ev.label} (+${formatCompactINR(ev.amount)})`);
        }
      }
    }

    const rentAndOldEmi = Math.max(0, profile.rent + monthRentDelta) + profile.existingEmi;
    const living = profile.living;
    const sip = profile.sip;
    const totalOutflow = rentAndOldEmi + living + sip + monthNewEmi;
    const netCashflow = monthIncome + oneTimeNet - totalOutflow;
    const closing = opening + netCashflow;

    running = closing;
    if (m === 1 || closing < lowestBalance) {
      lowestBalance = closing;
      lowestBalanceMonth = m;
    }

    const isLow = closing < (profile.safeLimit > 0 ? profile.safeLimit : 0) || closing < 0;

    ledger.push({
      month: m,
      label: getMonthShortLabel(m - 1),
      opening: Math.round(opening),
      income: Math.round(monthIncome),
      rentAndOldEmi: Math.round(rentAndOldEmi),
      living: Math.round(living),
      sip: Math.round(sip),
      newEmi: Math.round(monthNewEmi),
      oneTimeNet: Math.round(oneTimeNet),
      totalOutflow: Math.round(totalOutflow),
      netCashflow: Math.round(netCashflow),
      closing: Math.round(closing),
      notes,
      isLow,
    });
  }

  // Month-1 steady state metrics (ignoring temporary job-loss pause in M2 for steady monthly comparison)
  const rentDeltaM1 = events
    .filter((e) => e.type === 'rent_delta' && e.startMonth <= 1)
    .reduce((acc, e) => acc + e.amount, 0);
  const monthlyNewEmi = events
    .filter((e) => e.type === 'emi' && e.startMonth <= 1)
    .reduce((acc, e) => acc + calcEmi(e.amount, interestRate, e.tenureMonths ?? 12), 0);

  const rentAndOldEmiM1 = Math.max(0, profile.rent + rentDeltaM1) + profile.existingEmi;
  const monthlyEssentialOutflow = rentAndOldEmiM1 + profile.living + monthlyNewEmi;
  const monthlyFixedOutflow = monthlyEssentialOutflow + profile.sip;
  const monthlyIncome = profile.income;
  const monthlySurplus = monthlyIncome - monthlyFixedOutflow;
  const totalEmiMonthly = profile.existingEmi + monthlyNewEmi;
  const emiToIncomePct = monthlyIncome > 0 ? (totalEmiMonthly / monthlyIncome) * 100 : totalEmiMonthly > 0 ? 100 : 0;

  const backupBase = monthlyEssentialOutflow > 0 ? monthlyEssentialOutflow : 0;
  const backupMonths =
    backupBase > 0 ? Math.max(0, Number((profile.savings / backupBase).toFixed(1))) : profile.savings > 0 ? 99 : 0;

  const endBalance = ledger.length > 0 ? ledger[ledger.length - 1].closing : profile.savings;

  let status: RunwayStatus = 'SAFE';
  if (lowestBalance < 0 || endBalance < 0 || (monthlyIncome > 0 && monthlySurplus < 0)) {
    status = 'DANGER';
  } else if (
    (backupBase > 0 && backupMonths < 3) ||
    (profile.safeLimit > 0 && lowestBalance < profile.safeLimit) ||
    emiToIncomePct > 35 ||
    (monthlyIncome > 0 && monthlySurplus / monthlyIncome < 0.12)
  ) {
    status = 'TIGHT';
  } else {
    status = 'SAFE';
  }

  const freeCashPositive = Math.max(0, monthlySurplus);
  const donutTotal = Math.max(
    1,
    rentAndOldEmiM1 + monthlyNewEmi + profile.living + profile.sip + freeCashPositive
  );

  const donut: DonutBucket[] = [
    {
      key: 'rentAndOldEmi',
      label: 'Rent + Purani EMI',
      amount: rentAndOldEmiM1,
      pct: Math.round((rentAndOldEmiM1 / donutTotal) * 100),
      color: '#8C6D4F',
    },
    {
      key: 'newEmi',
      label: 'Nayi EMI',
      amount: monthlyNewEmi,
      pct: Math.round((monthlyNewEmi / donutTotal) * 100),
      color: '#E04F33',
    },
    {
      key: 'living',
      label: 'Ghar ka kharcha',
      amount: profile.living,
      pct: Math.round((profile.living / donutTotal) * 100),
      color: '#C98A18',
    },
    {
      key: 'sip',
      label: 'SIP',
      amount: profile.sip,
      pct: Math.round((profile.sip / donutTotal) * 100),
      color: '#24506B',
    },
    {
      key: 'freeCash',
      label: 'Bachega (Free)',
      amount: freeCashPositive,
      pct: Math.round((freeCashPositive / donutTotal) * 100),
      color: '#157347',
    },
  ];

  return {
    hasData: true,
    horizon,
    interestRate,
    status,
    endBalance,
    lowestBalance,
    lowestBalanceMonth,
    monthlyIncome,
    monthlyFixedOutflow,
    monthlyEssentialOutflow,
    monthlyNewEmi,
    monthlySurplus,
    emiToIncomePct: Number(emiToIncomePct.toFixed(1)),
    backupMonths,
    ledger,
    donut,
    totalNewEmiInterest: Math.round(totalNewEmiInterest),
  };
}

/**
 * Exact transparent Wait & Buy Cash vs EMI comparison.
 * Formula: Abhi ki savings + (N × monthly free cash) = Total (remaining after paying cash)
 */
export function computeCashVsEmi(
  profile: FinancialProfile,
  existingEvents: SimEvent[],
  item: Pick<PendingTenureItem, 'itemKey' | 'label' | 'principal'>,
  tenureMonths: number,
  interestRate: number = DEFAULT_INTEREST_RATE
): CashVsEmiComparison {
  const withoutSameItem = existingEvents.filter((e) => e.itemKey !== item.itemKey);
  const baseSim = simulate(profile, withoutSameItem, 12, interestRate);
  const monthlyFreeBefore = Math.max(0, baseSim.monthlySurplus);
  const emiMonthly = calcEmi(item.principal, interestRate, tenureMonths);
  const totalEmiPaid = emiMonthly * tenureMonths;
  const totalInterest = Math.max(0, totalEmiPaid - item.principal);
  const cashTotalAfterWait = profile.savings + tenureMonths * monthlyFreeBefore;
  const cashRemainingAfterPurchase = cashTotalAfterWait - item.principal;

  let monthsToSaveCash: number | null = null;
  if (profile.savings >= item.principal) {
    monthsToSaveCash = 0;
  } else if (monthlyFreeBefore > 0) {
    monthsToSaveCash = Math.ceil((item.principal - profile.savings) / monthlyFreeBefore);
  }

  return {
    itemLabel: item.label,
    principal: item.principal,
    annualRatePct: interestRate,
    tenureMonths,
    emiMonthly,
    totalEmiPaid,
    totalInterest,
    currentSavings: profile.savings,
    monthlyFreeBeforeNewEmi: monthlyFreeBefore,
    cashTotalAfterWait,
    cashRemainingAfterPurchase,
    canAffordCashNow: profile.savings >= item.principal,
    canAffordCashAfterWait: cashTotalAfterWait >= item.principal,
    monthsToSaveCash,
  };
}

export function buildLedgerCSV(result: SimulationResult): string {
  const headers = [
    'Month',
    'Label',
    'Opening Balance (INR)',
    'Income (INR)',
    'Rent + Old EMI (INR)',
    'Living (INR)',
    'SIP (INR)',
    'New EMI (INR)',
    'One-Time Net (INR)',
    'Closing Balance (INR)',
    'Notes',
  ];
  const rows = result.ledger.map((r) => [
    r.month,
    r.label,
    r.opening,
    r.income,
    r.rentAndOldEmi,
    r.living,
    r.sip,
    r.newEmi,
    r.oneTimeNet,
    r.closing,
    `"${r.notes.join('; ').replace(/"/g, '""')}"`,
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

/**
 * Builds an exact, human-readable step-by-step Hinglish breakdown object directly
 * from the simulation result so the chat always matches the live bento deck to the rupee.
 */
export function buildBreakdown(
  profile: FinancialProfile,
  events: SimEvent[],
  sim: SimulationResult,
  lang: Language = 'hinglish'
): ChatBreakdown {
  const isEn = lang === 'en';
  const rentDeltaM1 = events
    .filter((e) => e.type === 'rent_delta' && e.startMonth <= 1)
    .reduce((acc, e) => acc + e.amount, 0);

  const effectiveRent = Math.max(0, profile.rent + rentDeltaM1);

  const newEmis = events
    .filter((e) => e.type === 'emi')
    .map((e) => {
      const tenureMonths = e.tenureMonths ?? 12;
      const monthlyEmi = calcEmi(e.amount, sim.interestRate, tenureMonths);
      return {
        label: e.label,
        principal: e.amount,
        tenureMonths,
        ratePct: sim.interestRate,
        monthlyEmi,
        totalInterest: Math.max(0, monthlyEmi * tenureMonths - e.amount),
        startMonth: e.startMonth,
      };
    });

  const otherEvents: ChatBreakdown['otherEvents'] = events
    .filter((e) => e.type !== 'emi')
    .map((e) => {
      if (e.type === 'income_pause') {
        const dur = e.durationMonths ?? 3;
        return {
          label: e.label,
          detail: isEn
            ? `Month ${e.startMonth}–${e.startMonth + dur - 1}: ₹0 salary`
            : `Month ${e.startMonth}–${e.startMonth + dur - 1}: Salary ₹0`,
          kind: 'pause' as const,
        };
      }
      if (e.type === 'one_time_expense') {
        return {
          label: e.label,
          detail: isEn
            ? `Month ${e.startMonth}: ${formatINR(e.amount)} expense`
            : `Month ${e.startMonth}: ${formatINR(e.amount)} kharcha`,
          kind: 'expense' as const,
        };
      }
      if (e.type === 'one_time_income') {
        return {
          label: e.label,
          detail: isEn
            ? `Month ${e.startMonth}: ${formatINR(e.amount)} bonus`
            : `Month ${e.startMonth}: ${formatINR(e.amount)} extra`,
          kind: 'income' as const,
        };
      }
      return {
        label: e.label,
        detail: isEn
          ? `Month ${e.startMonth}+: ${formatINR(Math.abs(e.amount))}/mo ${e.amount >= 0 ? 'extra' : 'less'}`
          : `Month ${e.startMonth}+: ${formatINR(Math.abs(e.amount))}/mo ${e.amount >= 0 ? 'zyada' : 'kam'}`,
        kind: 'rent' as const,
      };
    });

  const missingFields: string[] = [];
  if (profile.income > 0) {
    if (profile.rent === 0 && rentDeltaM1 === 0) missingFields.push(isEn ? 'Rent' : 'Rent');
    if (profile.living === 0) missingFields.push(isEn ? 'Living expenses' : 'Ghar ka kharcha');
    if (profile.savings === 0) missingFields.push(isEn ? 'Savings' : 'Savings');
    if (profile.existingEmi === 0) missingFields.push(isEn ? 'Existing EMI' : 'Purani EMI');
  }

  const absSurplus = Math.abs(sim.monthlySurplus);
  const absEnd = Math.abs(sim.endBalance);

  // Direct plain-language lines — NO confusing minus signs or raw formulas!
  const surplusFormula =
    sim.monthlySurplus >= 0
      ? isEn
        ? `${formatINR(absSurplus)} saved / mo`
        : `${formatINR(absSurplus)} / mo bachega`
      : isEn
      ? `${formatINR(absSurplus)} extra needed / mo`
      : `${formatINR(absSurplus)} / mo extra lagega`;

  const hasMidHorizonChange =
    newEmis.some((e) => e.startMonth > 1 || e.startMonth + e.tenureMonths - 1 < sim.horizon) ||
    otherEvents.length > 0;

  const endBalanceFormula =
    sim.endBalance >= 0
      ? isEn
        ? `${formatINR(absEnd)} in bank`
        : `${formatINR(absEnd)} bank mein honge`
      : isEn
      ? `${formatINR(absEnd)} shortfall / due`
      : `${formatINR(absEnd)} kam padega (udhaar)`;

  let verdictTitle = isEn ? 'Plan looks balanced' : 'Plan balanced hai';
  let verdictDetail = '';
  let needsExtraIncomeQuestion = false;
  const monthlyShortfall = sim.monthlySurplus < 0 ? absSurplus : 0;

  if (sim.monthlyIncome === 0 && sim.monthlyFixedOutflow === 0) {
    verdictTitle = isEn ? 'More info needed' : 'Data adhoora hai';
    verdictDetail = isEn
      ? 'Share your monthly salary and expenses for an accurate summary.'
      : 'Apni monthly salary aur kharcha batao taaki sahi hisab dikha sakun.';
  } else if (sim.monthlySurplus < 0) {
    needsExtraIncomeQuestion = true;
    verdictTitle = isEn
      ? `You need ${formatINR(absSurplus)} extra every month`
      : `Har mahine ${formatINR(absSurplus)} extra lagega`;
    verdictDetail = isEn
      ? `Your monthly expenses (${formatINR(sim.monthlyFixedOutflow)}) are higher than your salary (${formatINR(sim.monthlyIncome)}). Do you have any extra income (side gig, freelance, or family support)?`
      : `Aapka monthly kharcha (${formatINR(sim.monthlyFixedOutflow)}) salary (${formatINR(sim.monthlyIncome)}) se zyada hai. Kya aapki koi extra income hai (side job, freelance, ya ghar se support)?`;
  } else if (sim.lowestBalance < 0 || sim.endBalance < 0) {
    verdictTitle = isEn
      ? `Shortfall expected in Month ${sim.lowestBalanceMonth}`
      : `Month ${sim.lowestBalanceMonth} mein paisa kam pad sakta hai`;
    verdictDetail = isEn
      ? `Because of active events or EMIs, you could fall short by ${formatINR(Math.abs(sim.lowestBalance))}. Keep extra buffer ready.`
      : `Active events ya EMI ki wajah se Month ${sim.lowestBalanceMonth} mein lagbhag ${formatINR(Math.abs(sim.lowestBalance))} kam pad sakte hain. Pehle se backup rakhna sahi rahega.`;
  } else if (sim.monthlyEssentialOutflow > 0 && sim.backupMonths < 3) {
    verdictTitle =
      sim.backupMonths === 0
        ? isEn
          ? 'No emergency backup yet'
          : 'Abhi koi emergency backup nahi hai'
        : isEn
        ? `Low emergency backup (${sim.backupMonths} months)`
        : `Emergency backup kam hai (${sim.backupMonths} mahine)`;
    verdictDetail = isEn
      ? `Keep at least 3–6 months of essential expenses saved in case income pauses.`
      : `Income rukne par suraksha ke liye kam se kam 3–6 mahine ka essential kharcha bank mein rakhna zaroori hai.`;
  } else if (sim.emiToIncomePct > 35) {
    verdictTitle = isEn
      ? `Heavy EMI load (${sim.emiToIncomePct}% of salary)`
      : `EMI load zyada hai (${sim.emiToIncomePct}%)`;
    verdictDetail = isEn
      ? `Keeping total EMIs under 35% of salary keeps your monthly cashflow comfortable.`
      : `Total EMI salary ke 35% se kam rakho to mahina comfortable rehta hai.`;
  } else if (sim.status === 'TIGHT') {
    verdictTitle = isEn ? 'Budget is tight' : 'Budget thoda tight hai';
    verdictDetail = isEn
      ? `You save ${formatINR(sim.monthlySurplus)}/mo, leaving a thin margin for surprises.`
      : `Har mahine ${formatINR(sim.monthlySurplus)} bachta hai, par achanak kharche ke liye margin patla hai.`;
  } else {
    verdictTitle = isEn ? 'Comfortable & safe zone' : 'Plan safe zone mein hai';
    verdictDetail = isEn
      ? `You save ${formatINR(sim.monthlySurplus)} every month and end with ${formatINR(sim.endBalance)} after ${sim.horizon} months.`
      : `Har mahine ${formatINR(sim.monthlySurplus)} bachega aur ${sim.horizon} mahine baad lagbhag ${formatINR(sim.endBalance)} bank mein honge.`;
  }

  return {
    salary: profile.income,
    savings: profile.savings,
    rent: effectiveRent,
    living: profile.living,
    existingEmi: profile.existingEmi,
    sip: profile.sip,
    newEmis,
    otherEvents,
    totalNewEmi: sim.monthlyNewEmi,
    totalOutflow: sim.monthlyFixedOutflow,
    essentialOutflow: sim.monthlyEssentialOutflow,
    monthlySurplus: sim.monthlySurplus,
    emiToIncomePct: sim.emiToIncomePct,
    backupMonths: sim.backupMonths,
    horizon: sim.horizon,
    endBalance: sim.endBalance,
    lowestBalance: sim.lowestBalance,
    lowestBalanceMonth: sim.lowestBalanceMonth,
    interestRate: sim.interestRate,
    status: sim.status,
    missingFields,
    surplusFormula,
    endBalanceFormula,
    hasMidHorizonChange,
    verdictTitle,
    verdictDetail,
    needsExtraIncomeQuestion,
    monthlyShortfall,
  };
}
