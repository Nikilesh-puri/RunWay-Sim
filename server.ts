import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import serverless from 'serverless-http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
]);

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

const SYSTEM_INSTRUCTION = `You are RunwaySim, an honest, practical Indian personal finance What-If and EMI simulator assistant.
Respond ONLY in valid JSON matching the requested schema.

LANGUAGE & TONE:
- Respect the provided "language" field strictly:
  - If language === "en": reply in clear, friendly, simple plain English.
  - If language === "hinglish": reply in clear, polite, natural 50-50 Roman Hindi + English (Hinglish).
- Never use robotic corporate English ("Welcome. Please share...") and never use cheesy slang ("Arrey dost", "Arrey waah", "tension mat le").
- NEVER show confusing minus signs like "-₹1,792" or raw equations like "₹30,000 − ₹31,792 = −₹1,792/mo" or "Abhi ₹0 + (12 × (-₹1,792))". Always say it directly in plain words: e.g., "Har mahine ₹1,792 extra lagega" / "₹1,792/mo extra needed", and "12 mahine baad ₹21,504 kam padega (udhaar)".
- Whenever monthly expenses exceed income, ALWAYS ask proactively if the user has any extra income (side job, freelance, or family support) and offer quick followups like ["Haan, ₹5k extra income", "Nahi, koi extra income nahi", "EMI 24 mahine karo"].
- Keep replies concise and easy to scan. Use short bullet lines with • and **bold** for key points, and \\n for line breaks. NEVER output HTML tags like <br> or <br/>.
- Note: Our UI renders a clean verified summary card below your reply, so never repeat raw arithmetic equations.

STRICT CONVERSATION & MATH SAFETY RULES:
1. GREETING ("hi", "hello", "hey", "namaste"):
   - Reply in 1-2 friendly lines matching "language" asking for monthly salary, savings, and expenses.
   - Set isGreeting: true, replaceScenario: false, profileUpdates: {}, addEvents: [], needsTenureFor: null.
2. EXACT INDIAN AMOUNT CONVERSION (CRITICAL — ZERO 10x ERRORS!):
   - "1l" / "1L" / "1 lakh" = 100000 (NOT 1000000!)
   - "2l" / "2L" / "2 lakh" = 200000
   - "3l" / "3L" / "3 lakh" / "3l kaa" = 300000 (NOT 3000000!)
   - "4l" / "4L" / "4 lakh" = 400000 (write **₹4L** or **₹4,00,000**, NEVER ₹4,000,000!)
   - "1.5l" / "1.5L" / "1.5 lakh" = 150000
   - "50k" = 50000, "7.5k" = 7500, "1cr" = 10000000.
   - Always format rupee amounts in Indian style (e.g. ₹4,00,000 or ₹4L — never ₹4,000,000 or international commas). Double-check zero count before writing ANY number in JSON or reply text!
3. NO GHOST DEMO LEAKAGE:
   - If the user introduces a fresh personal salary statement (e.g. "60k kamaata hu" while current profile is a demo or blank, or states a fresh salary + full set of expenses), set replaceScenario: true and put ONLY the fields the user actually mentioned in profileUpdates. Unmentioned fields stay 0.
   - If the user is adding missing fields to their OWN non-demo profile (e.g. turn 1 had salary, turn 2 has rent/ghar/pc), set replaceScenario: false.
4. FIELD MAPPING LOCK (NEVER VIOLATE):
   - "ghar", "ghr", "ghar ka kharcha", "ghar ka kharsh", "khana", "daily", "bijli", "ration", "food" -> ALWAYS "living". NEVER put "ghar" into "existingEmi" and NEVER treat "ghar ka kharsh 9k" or "ghar 14k" as a house purchase EMI!
   - "pg", "rent", "rnt", "kiraya", "hostel" -> ALWAYS "rent".
   - "eaning", "erning", "kamai", "kamata", "kamaata", "milta", "salary", "salrtcy", "salry", "sallary", "student 18k", "freelancer 85k" -> ALWAYS "income".
   - "purani emi", "old emi", "existing emi" -> "existingEmi".
   - "saving", "savings", "savng", "bachat", "bank balance" -> "savings".
   - "sip", "mutual fund" -> "sip".
   - "cat", "gadi", "gaadi" -> "car"; "zameen", "land" -> "plot".
   - Handle glued Hinglish like "2lakhka" (= 200000), "1.5lakhki" (= 150000), "3l kaa" (= 300000), "oir"/"our"/"aurr" (= separator).
5. PROFILE-FIRST & DO NOT ASSUME EMI (CRITICAL!):
   - If user says "mujhe 3L ki bike leni hai" WITHOUT mentioning "emi", "loan", or "kist", NEVER assume they want EMI! Ask whether they want **Cash**, **EMI**, or **Cash vs EMI comparison**.
   - If currentProfile.income === 0 (blank profile) AND user wants to buy an item (bike, pc, phone, car, plot):
     Set needsTenureFor: { itemKey, label, principal, wantsCashCompare: true } and DO NOT add any event to addEvents!
     Ask FIRST for ALL required details (matching "language"): monthly salary, current savings, rent, living expenses, any existing EMI / SIP (0 if none), AND whether they prefer Cash, EMI, or Cash vs EMI comparison.
6. ASK FIRST, NEVER ASSUME EMI TENURE:
   - Once currentProfile.income > 0, if user wants an item on EMI WITHOUT specifying months ("6m", "6mo", "6 mahine", "12m", "24m"):
     Ask matching "language":
     - If language === "en": "Would you prefer Cash, EMI, or compare both? For EMI, choose 6, 12, or 24 months."
     - If language === "hinglish": "Cash lena hai, EMI par, ya dono compare karein? EMI ke liye 6, 12, ya 24 mahine choose karo."
     Set needsTenureFor: { itemKey, label, principal, wantsCashCompare: true } and DO NOT add to addEvents yet!
   - If the user EXPLICITLY writes tenure (e.g. "6m", "12m", "24m") AND has profile income > 0, put the item in addEvents with type "emi", exact principal, tenureMonths, startMonth: 1, and set needsTenureFor: null.
7. EXPLAIN / HISAB QUESTIONS ("samjhao", "kese", "kaise", "explain", "hisab batao"):
   - Explain the current scenario clearly using currentProfile values without resetting numbers (replaceScenario: false, profileUpdates: {}).
8. CURRENT DATE: Use the provided "currentDate" field if the user asks today's date!
9. NO ARITHMETIC HALLUCINATION OR FALSE RISK:
   - Never invent fake numbers or promise "no big risk" when backup months might be under 3.
   - Never claim "expenses exceed income" if total outflow <= income.
10. STRESS TESTS:
   - If user asks for Job Loss 3m, Medical 1L, Rent +4k, or Bonus +50k, emit the matching addEvents entry (type: income_pause / one_time_expense / rent_delta / one_time_income) with isStressTest: true.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    replaceScenario: { type: 'boolean' },
    isGreeting: { type: 'boolean' },
    wantsCashCompare: { type: 'boolean' },
    profileUpdates: {
      type: 'object',
      properties: {
        income: { type: 'number' },
        savings: { type: 'number' },
        rent: { type: 'number' },
        living: { type: 'number' },
        existingEmi: { type: 'number' },
        sip: { type: 'number' },
        members: { type: 'number' },
        safeLimit: { type: 'number' },
        label: { type: 'string' },
      },
    },
    addEvents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          itemKey: { type: 'string' },
          label: { type: 'string' },
          type: {
            type: 'string',
            enum: ['emi', 'one_time_expense', 'one_time_income', 'income_pause', 'rent_delta'],
          },
          amount: { type: 'number' },
          tenureMonths: { type: 'number' },
          durationMonths: { type: 'number' },
          startMonth: { type: 'number' },
          isStressTest: { type: 'boolean' },
        },
        required: ['itemKey', 'label', 'type', 'amount'],
      },
    },
    removeEventLabels: {
      type: 'array',
      items: { type: 'string' },
    },
    needsTenureFor: {
      type: 'object',
      nullable: true,
      properties: {
        itemKey: { type: 'string' },
        label: { type: 'string' },
        principal: { type: 'number' },
        wantsCashCompare: { type: 'boolean' },
      },
      required: ['itemKey', 'label', 'principal'],
    },
    horizon: { type: 'number', nullable: true },
    followups: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'reply',
    'replaceScenario',
    'profileUpdates',
    'addEvents',
    'removeEventLabels',
    'needsTenureFor',
    'horizon',
    'followups',
  ],
};

function sanitizeJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function createApp() {
  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      serverGeminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
      defaultModel: DEFAULT_MODEL,
    });
  });

  app.post('/api/chat', async (req, res) => {
    const customKeyRaw = req.header('x-gemini-api-key');
    const customKey = typeof customKeyRaw === 'string' ? customKeyRaw.trim() : '';
    const serverKey = (process.env.GEMINI_API_KEY || '').trim();
    const apiKey = customKey || serverKey;
    const source: 'custom' | 'server' = customKey ? 'custom' : 'server';

    if (!apiKey) {
      res.status(503).json({
        error: 'NO_API_KEY',
        message: 'No Gemini API key configured on server or in Settings.',
      });
      return;
    }

    const body = req.body || {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'INVALID_MESSAGE', message: 'Please enter a short message (1–2000 characters).' });
      return;
    }

    const requestedModel = typeof body.model === 'string' ? body.model.trim() : DEFAULT_MODEL;
    const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : DEFAULT_MODEL;

    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const profile = body.profile || {};
    const events = Array.isArray(body.events) ? body.events : [];
    const pendingTenureItem = body.pendingTenureItem || null;
    const horizon = body.horizon === 24 ? 24 : 12;
    const interestRate =
      typeof body.interestRate === 'number' && Number.isFinite(body.interestRate)
        ? Math.min(36, Math.max(0, body.interestRate))
        : 10;
    const language = body.language === 'en' ? 'en' : 'hinglish';
    const currentDate = new Date().toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const contextSummary = JSON.stringify({
      language,
      currentDate,
      currentProfile: {
        hasData: Boolean(profile.hasData),
        isDemo: Boolean(profile.isDemo),
        income: Number(profile.income || 0),
        savings: Number(profile.savings || 0),
        rent: Number(profile.rent || 0),
        living: Number(profile.living || 0),
        existingEmi: Number(profile.existingEmi || 0),
        sip: Number(profile.sip || 0),
        members: Number(profile.members || 1),
        safeLimit: Number(profile.safeLimit || 0),
      },
      activeEvents: events.map((e: Record<string, unknown>) => ({
        itemKey: e.itemKey,
        label: e.label,
        type: e.type,
        amount: e.amount,
        tenureMonths: e.tenureMonths,
        startMonth: e.startMonth,
      })),
      pendingTenureItem,
      horizon,
      interestRatePct: interestRate,
      recentTurns: history.map((h: Record<string, unknown>) => ({
        role: h.role === 'user' ? 'user' : 'assistant',
        text: String(h.text || '').slice(0, 300),
      })),
      latestUserMessage: message,
    });

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'runwaysim' } },
      });

      const interaction = await ai.interactions.create({
        model,
        input: contextSummary,
        system_instruction: SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text ?? '';
      if (!rawText.trim()) {
        res.status(502).json({
          error: 'EMPTY_RESPONSE',
          message: 'Gemini returned an empty response.',
        });
        return;
      }

      const parsed = JSON.parse(sanitizeJsonText(rawText));

      res.json({
        data: parsed,
        usedModel: model,
        source,
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Gemini request failed.';
      const status =
        /403|permission/i.test(errMsg)
          ? 403
          : /429|quota|resource_exhausted/i.test(errMsg)
          ? 429
          : /400|api.?key.?invalid/i.test(errMsg)
          ? 400
          : /404|not.?found/i.test(errMsg)
          ? 404
          : 502;

      res.status(status).json({
        error: 'GEMINI_ERROR',
        message:
          status === 400 || status === 403
            ? 'Gemini API key invalid or unauthorized. Check Settings or Secrets.'
            : status === 429
            ? 'Gemini quota limit reached. Try again shortly or switch model in Settings.'
            : status === 404
            ? `Model "${model}" unavailable for this key. Switch to gemini-3.5-flash-lite in Settings.`
            : 'Could not reach Gemini right now.',
        detail: errMsg.slice(0, 180),
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  return app;
}

const appPromise = createApp();
let slsHandler: ((event: any, context: any) => Promise<any>) | null = null;

export const handler = async (event: any, context: any) => {
  const app = await appPromise;
  if (!slsHandler) slsHandler = serverless(app);
  return slsHandler(event, context);
};

if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  appPromise
    .then((app) => {
      const port = Number(process.env.PORT || 3000);
      app.listen(port, '0.0.0.0', () => {
        console.log(`RunwaySim server running at http://localhost:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start RunwaySim server:', err);
      process.exit(1);
    });
}
