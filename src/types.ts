export type Horizon = 12 | 24;

export type RunwayStatus = 'EMPTY' | 'SAFE' | 'TIGHT' | 'DANGER';

export type ActiveView = 'chat' | 'sliders' | 'compare' | 'ledger';

export type MobilePane = 'chat' | 'deck';

export type EventType =
  | 'emi'
  | 'one_time_expense'
  | 'one_time_income'
  | 'income_pause'
  | 'rent_delta';

export type AIMode = 'server' | 'custom' | 'basic';

export type Language = 'hinglish' | 'en';

export interface FinancialProfile {
  hasData: boolean;
  isDemo: boolean;
  label: string;
  income: number;
  savings: number;
  rent: number;
  living: number;
  existingEmi: number;
  sip: number;
  members: number;
  safeLimit: number;
}

export interface SimEvent {
  id: string;
  itemKey: string;
  label: string;
  type: EventType;
  amount: number; // principal for emi, one-time amount, or monthly delta for rent_delta
  tenureMonths?: number; // for emi
  durationMonths?: number; // for income_pause
  startMonth: number; // 1-indexed
  monthlyPayment?: number; // computed dynamically from amount/tenure/rate
  isStressTest?: boolean;
}

export interface PendingTenureItem {
  itemKey: string;
  label: string;
  principal: number;
  wantsCashCompare?: boolean;
}

export interface LedgerRow {
  month: number;
  label: string;
  opening: number;
  income: number;
  rentAndOldEmi: number;
  living: number;
  sip: number;
  newEmi: number;
  oneTimeNet: number;
  totalOutflow: number;
  netCashflow: number;
  closing: number;
  notes: string[];
  isLow: boolean;
}

export interface DonutBucket {
  key: 'rentAndOldEmi' | 'newEmi' | 'living' | 'sip' | 'freeCash';
  label: string;
  amount: number;
  pct: number;
  color: string;
}

export interface SimulationResult {
  hasData: boolean;
  horizon: Horizon;
  interestRate: number;
  status: RunwayStatus;
  endBalance: number;
  lowestBalance: number;
  lowestBalanceMonth: number;
  monthlyIncome: number;
  monthlyFixedOutflow: number; // rent + living + existingEmi + sip + active month-1 newEmi
  monthlyEssentialOutflow: number; // rent + living + existingEmi + active month-1 newEmi (excludes optional SIP)
  monthlyNewEmi: number;
  monthlySurplus: number; // income - monthlyFixedOutflow
  emiToIncomePct: number; // (existingEmi + monthlyNewEmi) / income * 100
  backupMonths: number;
  ledger: LedgerRow[];
  donut: DonutBucket[];
  totalNewEmiInterest: number;
}

export interface PlanSnapshot {
  label: string;
  savedAt: number;
  profile: FinancialProfile;
  events: SimEvent[];
  horizon: Horizon;
  interestRate: number;
  summary: SimulationResult;
}

export interface ChangeChip {
  field: string;
  label: string;
  valueText: string;
  kind?: 'add' | 'update' | 'remove';
}

export interface CashVsEmiComparison {
  itemLabel: string;
  principal: number;
  annualRatePct: number;
  tenureMonths: number;
  emiMonthly: number;
  totalEmiPaid: number;
  totalInterest: number;
  currentSavings: number;
  monthlyFreeBeforeNewEmi: number;
  cashTotalAfterWait: number; // savings + (N * monthlyFree)
  cashRemainingAfterPurchase: number;
  canAffordCashNow: boolean;
  canAffordCashAfterWait: boolean;
  monthsToSaveCash: number | null;
}

export interface VerifiedReceipt {
  income: number;
  totalOutflow: number;
  monthlySurplus: number;
  endBalance: number;
  horizon: Horizon;
  backupMonths: number;
  emiToIncomePct: number;
  status: RunwayStatus;
}

export interface BreakdownEmiItem {
  label: string;
  principal: number;
  tenureMonths: number;
  ratePct: number;
  monthlyEmi: number;
  totalInterest: number;
  startMonth: number;
}

export interface ChatBreakdown {
  salary: number;
  savings: number;
  rent: number;
  living: number;
  existingEmi: number;
  sip: number;
  newEmis: BreakdownEmiItem[];
  otherEvents: Array<{
    label: string;
    detail: string;
    kind: 'expense' | 'income' | 'pause' | 'rent';
  }>;
  totalNewEmi: number;
  totalOutflow: number;
  essentialOutflow: number;
  monthlySurplus: number;
  emiToIncomePct: number;
  backupMonths: number;
  horizon: Horizon;
  endBalance: number;
  lowestBalance: number;
  lowestBalanceMonth: number;
  interestRate: number;
  status: RunwayStatus;
  missingFields: string[];
  surplusFormula: string;
  endBalanceFormula: string;
  hasMidHorizonChange: boolean;
  verdictTitle: string;
  verdictDetail: string;
  needsExtraIncomeQuestion?: boolean;
  monthlyShortfall?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  showReceipt?: boolean;
  receipt?: VerifiedReceipt;
  breakdown?: ChatBreakdown;
  changeChips?: ChangeChip[];
  followups?: string[];
  comparison?: CashVsEmiComparison;
  multiTenurePreview?: {
    itemLabel: string;
    principal: number;
    ratePct: number;
    monthlyFreeBefore: number;
    options: Array<{
      tenureMonths: number;
      emiMonthly: number;
      totalInterest: number;
      surplusAfter: number;
      backupAfter: number;
    }>;
  };
  isGreeting?: boolean;
  notice?: string;
  modeUsed?: AIMode;
}

export interface AIResponsePayload {
  reply: string;
  replaceScenario: boolean;
  profileUpdates: Partial<Pick<FinancialProfile, 'income' | 'savings' | 'rent' | 'living' | 'existingEmi' | 'sip' | 'members' | 'safeLimit' | 'label'>>;
  addEvents: Array<{
    itemKey: string;
    label: string;
    type: EventType;
    amount: number;
    tenureMonths?: number;
    durationMonths?: number;
    startMonth?: number;
    isStressTest?: boolean;
  }>;
  removeEventLabels: string[];
  needsTenureFor: PendingTenureItem | null;
  horizon: Horizon | null;
  followups: string[];
  isGreeting?: boolean;
  wantsCashCompare?: boolean;
  explicitTenurePicked?: number | null;
}

export interface AISettings {
  apiKey: string;
  model: 'gemini-3.5-flash-lite' | 'gemini-3.5-flash' | 'gemini-2.5-flash';
}
