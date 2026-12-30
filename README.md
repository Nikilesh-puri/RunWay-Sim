<div align="center">

# RunWay-Sim

### A Personal Finance Runway & What-If Simulator

**Understand your monthly cash flow. Explore EMI decisions. Stress-test your financial runway before making big commitments.**

[![GitHub repo](https://img.shields.io/badge/GitHub-RunWay--Sim-181717?logo=github)](https://github.com/Nikilesh-puri/RunWay-Sim)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2)](https://ai.google.dev/)
[![AWS Amplify](https://img.shields.io/badge/Deploy-AWS%20Amplify-FF9900?logo=amazonaws&logoColor=white)](https://aws.amazon.com/amplify/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Built for AWS Amplify Your Ideas](https://img.shields.io/badge/Hackathon-Amplify%20Your%20Ideas-232F3E?logo=amazonaws&logoColor=white)](docs/COMPETITION_CHECKLIST.md)

[Overview](#overview) · [Features](#what-you-can-do) · [Screenshots](#screenshots) · [Architecture](#how-it-works) · [Quick Start](#getting-started) · [Hackathon](#hackathon--aws-amplify-your-ideas) · [Deploy](#deployment-on-aws-amplify)

</div>

---

## Overview

**RunWay-Sim** (the app UI is branded **RunwaySim**) is an Indian personal-finance planning application. It helps users understand how income, savings, recurring expenses, existing EMIs, and new purchase decisions may affect their future bank balance.

Instead of looking at a single monthly budget, RunWay-Sim projects cash flow across a **12- or 24-month horizon**. Users can enter financial details through an AI-assisted chat or adjust them manually, simulate financial events, compare two plans, and inspect a month-by-month ledger.

The application supports **English and Hinglish** experiences and uses Indian Rupee (INR) formatting.

> **Important:** RunWay-Sim is an educational planning and simulation tool. Its projections are estimates based on the information entered and assumptions selected. It is not financial, investment, lending, tax, or legal advice.

### The problem it solves

| Problem in typical EMI / budget calculators | How RunWay-Sim handles it |
| --- | --- |
| Show only one month's EMI, not the next 12–24 months | Projects a full month-by-month cash flow ledger |
| Confusing output like `-₹1,792/mo` | Plain-language Hinglish/English answers ("har mahine ₹1,792 extra lagega") |
| Assumes you want EMI | Asks first: Cash, EMI, or compare both |
| Ignores job loss, medical bills, rent hikes | One-click stress tests and what-if events |
| Silent risk | Clear status: `SAFE` / `TIGHT` / `DANGER`, backup months, lowest balance month |
| Needs an API key to work at all | Built-in **Basic Mode** deterministic Hinglish parser works offline |

---

## What you can do

| Area | Capabilities |
| --- | --- |
| **Financial profile** | Model monthly income, savings, rent, living expenses, existing EMI, SIP, household members, and a safety threshold. |
| **AI-assisted chat** | Describe a financial situation in natural language (English or Hinglish) and receive a structured summary and simulation-oriented response. |
| **Hinglish parser** | Use the built-in basic parser for common Indian amount formats (`50k`, `1.5L`, `1cr`) and Hinglish financial descriptions. |
| **Runway projection** | Project monthly balances over a 12- or 24-month horizon. |
| **EMI planning** | Estimate monthly EMI and total interest for a proposed purchase (reducing-balance formula). |
| **What-if scenarios** | Model events such as a new EMI, one-time expense or income, temporary income pause, and rent change. |
| **Stress tests** | Explore built-in scenarios: temporary job loss, unexpected expense, rent increase, or a bonus. |
| **Plan comparison** | Pin a Plan B snapshot and compare it with the current live Plan A. |
| **Monthly ledger** | Review projected monthly income, outflow, new EMI, and closing balance. |
| **CSV export** | Download the generated monthly ledger as a CSV file. |
| **Language settings** | Switch between English and Hinglish. |

---

## Screenshots

| Dashboard + Hinglish chat | EMI tenure options |
| :---: | :---: |
| ![Dashboard with chat summary and projection chart](docs/screenshots/dashboard-chat.png) | ![EMI tenure picker with 6, 12 and 24 month options](docs/screenshots/emi-tenure-options.png) |
| Ask in plain Hinglish. The chat gives a clear monthly summary and the right side updates the balance chart, backup time, donut breakdown and stress tests. | When you ask about a purchase, the app asks for tenure first and shows 6 / 12 / 24 month EMI options with total interest. |

| Blank state (no data yet) |
| :---: |
| ![Blank state with demo profile buttons](docs/screenshots/blank-state.png) |
| Start by typing salary and expenses, or load a demo profile from the left rail (Salaried, Student, Freelancer). |

### Visual analytics

| Visualization | What it communicates |
| --- | --- |
| **Balance projection chart** | How the projected bank balance changes month by month. |
| **Plan comparison overlay** | The difference between the current Plan A curve and the pinned Plan B curve. |
| **Donut breakdown** | How modeled monthly cash flow is distributed across expense and surplus categories. |
| **Monthly ledger** | The underlying month-wise figures behind the projection. |

---

## How it works

### Simulation flow

```mermaid
flowchart TD
    A[Financial profile] --> B[Income, savings and expenses]
    B --> C[Scenario events]
    C --> D[EMI and cash-flow calculations]
    D --> E[12 / 24 month simulation]
    E --> F[Runway status and balance projection]
    F --> G[Dashboard charts]
    F --> H[Monthly ledger]
    F --> I[Plan A / Plan B comparison]
    H --> J[CSV export]
```

### Application architecture

```mermaid
flowchart LR
    U[User] --> UI[React + TypeScript UI]
    UI --> CORE[Finance simulation engine]
    UI --> PARSER[Basic Hinglish parser]
    UI --> API[Express server /api/chat]
    API --> GEMINI[Google Gemini API]
    CORE --> DASH[Dashboard and charts]
    CORE --> LEDGER[Monthly ledger]
    CORE --> COMPARE[Plan comparison]
```

### AI modes

RunWay-Sim has three ways to understand chat input. It picks one automatically:

| Mode | When it is used | Needs API key? | Where the key lives |
| --- | --- | --- | --- |
| **Server Gemini** | `GEMINI_API_KEY` is set on the server | No (for the user) | Server environment variable |
| **Custom Gemini** | User saves their own key in AI Settings | Yes | Browser `localStorage` only, sent as `x-gemini-api-key` header |
| **Basic Mode** | No key, or Gemini is unreachable | No | Not needed — local parser runs in the browser |

The chat always falls back to Basic Mode when the API fails, so the app never stops working.

---

## Technology stack

| Technology | Purpose |
| --- | --- |
| React 19 | Component-based user interface |
| TypeScript | Typed application logic and data models |
| Vite 8 | Development server and production build |
| Tailwind CSS 4 | Utility-first styling |
| Express 4 | Server-side API layer (`/api/health`, `/api/chat`) |
| Google GenAI SDK (`@google/genai`) | Gemini model integration |
| Lucide React | Interface icons |
| dotenv | Local environment configuration |

---

## Getting started

### Requirements

- Node.js (a current LTS release is recommended)
- npm
- A Google Gemini API key for Gemini-powered AI features (optional — Basic Mode works without one)

### 1. Clone the repository

```bash
git clone https://github.com/Nikilesh-puri/RunWay-Sim.git
cd RunWay-Sim
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file in the project root (it is git-ignored):

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

`GEMINI_API_KEY` is used by the server for Gemini API requests. `APP_URL` is the base URL of the app.

The repository includes an `.env.example` file as a reference. Keep real API keys private: **never commit `.env`, API keys, or other secrets to GitHub.**

### 4. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000`.

### 5. Create a production build

```bash
npm run build
```

To preview the generated Vite build locally:

```bash
npm run preview
```

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the app through the TypeScript server entry point (`server.ts` with Vite middleware). |
| `npm run build` | Creates the production frontend build in `dist/`. |
| `npm run preview` | Serves the production build locally for preview. |
| `npm run lint` | Runs the TypeScript compiler without emitting files. |
| `npm start` | Starts the Express server (`NODE_ENV=production` serves `dist/` and `/api/*`). |

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional (required only for server Gemini mode) | Server-side Google Gemini API key. |
| `APP_URL` | Deployment-dependent | Base URL used by the server for app URL-related behavior. |
| `PORT` | Optional | Port for the Express server (default `3000`). |

An optional Gemini key can also be entered through the application's AI Settings interface. Do not expose private keys in screenshots, issue reports, source files, or commits.

---

## Project structure

```text
RunWay-Sim/
├── docs/
│   ├── COMPETITION_CHECKLIST.md     # Hackathon compliance checklist and proof log
│   ├── DEPLOY_AWS_AMPLIFY.md        # Step-by-step AWS Amplify deployment guide
│   └── screenshots/                 # README and submission screenshots
├── src/
│   ├── components/
│   │   ├── BalanceChart.tsx         # Balance projection chart
│   │   ├── ChatPanel.tsx            # Chat UI + verified summary cards
│   │   ├── CompareView.tsx          # Plan A vs Plan B
│   │   ├── DonutChart.tsx           # Monthly breakdown donut
│   │   ├── Icons.tsx                # Icon set
│   │   ├── LedgerView.tsx           # Monthly ledger + CSV export
│   │   ├── LeftRail.tsx             # Navigation + demo personas
│   │   ├── LiveBentoDeck.tsx        # Live dashboard cards
│   │   ├── SettingsModal.tsx        # AI settings (key + model)
│   │   └── SlidersView.tsx          # Scenario sliders / stress tests
│   ├── lib/
│   │   ├── finance.ts               # Simulation, EMI, compare, ledger helpers
│   │   ├── parser.ts                # Basic Hinglish normalization + parser
│   │   └── sanitize.ts              # Response text and amount sanitizers
│   ├── App.tsx                      # Main state and view orchestration
│   ├── index.css
│   ├── main.tsx
│   └── types.ts                     # Shared TypeScript types
├── .env.example
├── amplify.yml                      # AWS Amplify Hosting build spec
├── index.html
├── LICENSE                          # MIT
├── metadata.json
├── package.json
├── server.ts                        # Express server + Gemini integration
├── tsconfig.json
└── vite.config.ts
```

### Main modules

- `src/lib/finance.ts` — financial calculations, EMI calculation, scenario simulation, cash-versus-EMI comparison, and ledger helpers.
- `src/lib/parser.ts` — basic Hinglish input normalization and financial information parsing.
- `src/lib/sanitize.ts` — response text and amount normalization helpers.
- `src/components/` — dashboard, charts, chat, sliders, comparison, settings, and ledger UI.
- `src/types.ts` — shared TypeScript types for profiles, events, simulation results, and application state.
- `server.ts` — Express server (`/api/health`, `/api/chat`) and Gemini API integration with a strict JSON response schema.
- `src/App.tsx` — main application state and view orchestration, including the Basic Mode fallback.

---

## Simulation concepts

### Runway status

| Status | Meaning in the interface |
| --- | --- |
| `EMPTY` | No financial profile data is available for a meaningful projection. |
| `SAFE` | The simulation is within the application's configured safe conditions. |
| `TIGHT` | The simulation indicates a tighter cash-flow position. |
| `DANGER` | The simulation indicates a risk condition that deserves attention. |

The status is a model output, not a guarantee about a user's actual financial situation.

### EMI calculation

The finance module calculates an estimated fixed monthly EMI (reducing balance) using the principal, annual interest rate, and tenure in months:

$$
\text{EMI} = \frac{P \times r \times (1+r)^n}{(1+r)^n - 1}
$$

Where:

- $P$ = principal amount
- $r$ = monthly interest rate (annual rate divided by 12)
- $n$ = number of monthly instalments

The implementation also handles the zero-interest-rate case (`EMI = P / n`).

### Example flow

1. Type: `salary 60k, rent 10k, ghar ka kharcha 12k, savings 1.5L, purani EMI 5k`
2. The app builds your profile and shows the monthly summary card.
3. Ask: `mujhe 1.5L ki bike leni hai` → the app asks Cash, EMI, or compare both, then 6 / 12 / 24 months.
4. Pick a tenure → see EMI, total interest, backup months and the 12/24-month balance chart.
5. Open **Compare** to pin Plan B, or **Ledger** to export the month-by-month CSV.

---

## Data and privacy notes

- Financial projections depend on the values and assumptions entered by the user.
- The app has no backend database. Profile, events, language and settings stay in browser memory / `localStorage` (`runwaysim_ai_settings_v1`, `runwaysim_lang_v1`).
- Gemini-powered responses require sending the relevant prompt/context to Google's Gemini API.
- Keep API keys in local environment configuration or approved secret storage (for example, AWS Amplify environment variables).
- Do not commit real user financial information, API keys, or private deployment configuration.
- Review the applicable Google AI service terms and privacy requirements before deploying the app for other users.

---

## Hackathon — AWS "Amplify Your Ideas"

RunWay-Sim is built for the **AWS Amplify Your Ideas** hackathon (Dec 7, 2026 – Jan 15, 2027, 11:59 PM PST).

| Item | Choice / status |
| --- | --- |
| Category | `#daily-life-enhancement` (alt: `#commercial-potential`) |
| Live URL on AWS Amplify | https://runway-sim.amplify.app |
| AWS Agent Toolkit + Amplify skill proof | Verified (aws-amplify v3, aws-serverless v8) — [see proof below](docs/screenshots/aws-agent-toolkit-skills-proof.jpg) |
| Public GitHub repo + README + OSI license | This repo + [MIT LICENSE](LICENSE) |
| Demo video (< 3 min) | Pending — script outline in the checklist |
| Builder Center article (500+ words) | Pending — outline in the checklist |
| Running cost | Basic Mode = ₹0 AI cost; Amplify Basic tier = $0/mo; optional Gemini key |

### Using the AWS Agent Toolkit Amplify skill

The `aws-amplify` (v3) and `aws-serverless` (v8) skills were installed via `aws agent-toolkit add-skill` and verified using `aws agent-toolkit list-installed-skills`.

![AWS Agent Toolkit skills proof](docs/screenshots/aws-agent-toolkit-skills-proof.jpg)

### How the project maps to the judging criteria

| Criterion (25% each) | RunWay-Sim evidence |
| --- | --- |
| **Innovation** | Hinglish-first finance co-pilot; AI chat + deterministic simulation engine; Cash vs EMI vs "wait and save" comparison; stress tests. |
| **Craft** | Typed finance engine (`finance.ts`), strict Gemini JSON schema, Basic Mode fallback, 3 view modes + ledger CSV, responsive UI, tests of edge cases like `1.5L` vs `15L`. |
| **Usefulness** | Solves a real Indian problem: "can I afford this EMI for the next 1–2 years?" without spreadsheet math. |
| **Storytelling** | Clear before/after: confusing EMI quotes → plain Hinglish answer with charts, backup months and risk label. |

Full requirement-by-requirement table and proof log: **[docs/COMPETITION_CHECKLIST.md](docs/COMPETITION_CHECKLIST.md)**.

---

## Deployment on AWS Amplify

The repo includes [`amplify.yml`](amplify.yml) for AWS Amplify Hosting. Amplify runs `npm run build` and serves `dist/`.

- **Static hosting only** — the full simulator, charts, ledger, demos and Basic Mode AI parser work on any static host. The optional Express `/api/chat` Gemini route is not available on static hosting.
- **With AI on Amplify** — add the Express server as an Amplify Function (or compute) and set `GEMINI_API_KEY` as an environment variable there.
- **Live production architecture** — the current deployment uses:
  - Frontend hosted on AWS Amplify Gen 3 at https://runway-sim.amplify.app (React + Vite).
  - Live backend API (`/api/health`, `/api/chat`) on AWS Lambda (`runway-sim-api`, region `us-east-1`, Function URL), connected from the frontend via the `VITE_API_BASE_URL` build environment variable.
  - `GEMINI_API_KEY` stored securely only in AWS Lambda environment variables (never hardcoded or exposed in the frontend).
  - Function URL CORS is disabled so Express handles a single clean `Access-Control-Allow-Origin` header.

Step-by-step console instructions, environment variables, and an optional custom domain: **[docs/DEPLOY_AWS_AMPLIFY.md](docs/DEPLOY_AWS_AMPLIFY.md)**.

---

## Contributing

Contributions, bug reports, and thoughtful feature suggestions are welcome.

1. Fork the repository.
2. Create a feature branch:

    ```bash
    git checkout -b feature/your-feature-name
    ```

3. Make your changes and run the checks:

    ```bash
    npm run lint
    npm run build
    ```

4. Commit your changes:

    ```bash
    git commit -m "Add: describe your change"
    ```

5. Push your branch and open a Pull Request.

For bug reports, include clear reproduction steps and remove all personal financial information, API keys, and other sensitive data from screenshots or logs.

---

## Roadmap ideas

The following are possible future improvements, not claims about features already implemented:

- Automated unit tests for financial calculations and scenario edge cases.
- More export formats and shareable simulation reports.
- Additional scenario templates and configurable assumptions.
- Improved accessibility and localization (more Indian languages).
- Optional persistence and backup controls with clear privacy choices.
- Server-side AI on AWS (Amazon Bedrock / Lambda) using the Amplify backend.

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE). It is an OSI-approved open-source license.

---

<div align="center">

**Built to make financial what-if planning easier to understand.**

[View Repository](https://github.com/Nikilesh-puri/RunWay-Sim) · [Report an Issue](https://github.com/Nikilesh-puri/RunWay-Sim/issues) · [Deployment Guide](docs/DEPLOY_AWS_AMPLIFY.md) · [Hackathon Checklist](docs/COMPETITION_CHECKLIST.md)

</div>
