::: {align="center"}
# RunWay-Sim

### A Personal Finance Runway & What-If Simulator

**Understand your monthly cash flow. Explore EMI decisions. Stress-test
your financial runway before making big commitments.**

[![GitHub
repo](https://img.shields.io/badge/GitHub-RunWay--Sim-181717?logo=github)](https://github.com/Nikilesh-puri/RunWay-Sim)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2)](https://ai.google.dev/)
:::Overview
RunWay-Sim is an Indian personal-finance planning application
designed to help users understand how income, savings, recurring
expenses, existing EMIs, and new purchase decisions may affect their
future bank balance.

Instead of looking at a single monthly budget, RunWay-Sim projects cash
flow across a 12- or 24-month horizon. Users can enter financial
details through an AI-assisted chat or adjust them manually, simulate
financial events, compare two plans, and inspect a month-by-month
ledger.

The application supports English and Hinglish experiences and uses
Indian Rupee (INR) formatting.
Important: RunWay-Sim is an educational planning and simulation
tool. Its projections are estimates based on the information entered
and assumptions selected. It is not financial, investment, lending,
tax, or legal advice.

What you can do
  Area                                Capabilities
  Financial profile                   Model monthly income, savings,
rent, living expenses, existing
EMI, SIP, household members, and a
safety threshold.

  AI-assisted chat                    Describe a financial situation in
natural language and receive a
structured summary and
simulation-oriented response.

  Hinglish parser                     Use the built-in basic parser for
common Indian amount formats and
Hinglish financial descriptions.

  Runway projection                   Project monthly balances over 12 or
24 months.

  EMI planning                        Estimate monthly EMI and total
interest for a proposed purchase.

  What-if scenarios                   Model events such as a new EMI,
one-time expense or income,
temporary income pause, and rent
change.

  Stress tests                        Explore built-in scenarios such as
a temporary job-loss period, an
unexpected expense, a rent
increase, or a bonus.

  Plan comparison                     Pin a Plan B snapshot and compare
it with the current live Plan A.

  Monthly ledger                      Review projected monthly income,
outflow, new EMI, and closing
balance.

  CSV export                          Download the generated monthly
ledger as a CSV file.
Language settings                   Switch between English and
Hinglish.
Product areas
1. Chat
Enter a financial situation in everyday English or Hinglish. The app can
use the configured Gemini-powered server mode, an optional user-provided
Gemini API key, or the built-in basic parser mode.

Example input:
I earn 60000 per month, rent is 10000,
living expenses are 12000, existing EMI is 5000,
and I have 150000 in savings.
2. Live financial dashboard
The dashboard presents the simulation summary and visual breakdowns,
including projected balance, monthly cash flow, and runway-related
indicators.
3. Scenarios & Sliders
Adjust financial inputs and simulation assumptions to see how changes
affect the projection. The available horizon options are 12 and 24
months.
4. Plan A vs Plan B
Save the current simulation as a comparison snapshot, change
assumptions, and compare the resulting plans. The comparison view
includes end-balance, monthly-surplus, and lowest-balance differences,
along with an overlaid balance curve.
5. Monthly Ledger
Inspect the month-by-month projection. Filter the ledger to show all
months, months with events/EMIs, or months below the configured safe
threshold. Export the ledger to CSV.
Visual analytics
RunWay-Sim includes interactive visual components to make projections
easier to inspect.
  Visualization                       What it communicates
  Balance projection chart            How the projected bank balance
changes month by month.

  Plan comparison overlay             The difference between the current
Plan A curve and the pinned Plan B
curve.

  Donut breakdown                     How modeled monthly cash flow is
distributed across expense and
surplus categories.
Monthly ledger                      The underlying month-wise figures
behind the projection.
Simulation flow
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
Application architecture
```mermaid
flowchart LR
    U[User] --> UI[React + TypeScript UI]
    UI --> CORE[Finance simulation engine]
    UI --> PARSER[Basic Hinglish parser]
    UI --> API[Express server]
    API --> GEMINI[Google Gemini API]
    CORE --> DASH[Dashboard and charts]
    CORE --> LEDGER[Monthly ledger]
    CORE --> COMPARE[Plan comparison]
```
Technology stack
  Technology         Purpose
  React 19           Component-based user interface
TypeScript         Typed application logic and data models
Vite 8             Development server and production build
Tailwind CSS 4     Utility-first styling
Express 4          Server-side API layer
Google GenAI SDK   Gemini model integration
Lucide React       Interface icons
dotenv             Local environment configuration
Getting started
Requirements
- Node.js (a current LTS release is recommended)
- npm
- A Google Gemini API key for Gemini-powered AI features
The basic parser and simulation functionality can be used without
configuring a Gemini key.
1. Clone the repository
git clone https://github.com/Nikilesh-puri/RunWay-Sim.git
cd RunWay-Sim
2. Install dependencies
npm install
3. Configure environment variables
Create a local .env.local file in the project root:
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
GEMINI_API_KEY is used by the server for Gemini API requests.
APP_URL is used by the server for app URL-related behavior.

The repository includes an .env.example file as a reference. Keep real
API keys private: never commit .env.local, API keys, or other
secrets to GitHub.
4. Start the development server
npm run dev
Open the local URL printed in your terminal.
5. Create a production build
npm run build
To preview the generated Vite build:
npm run preview
Available scripts
  Command                             Description
  npm run dev                       Starts the app through the
TypeScript server entry point.

  npm run build                     Creates the production frontend
build.

  npm run preview                   Serves the production build locally
for preview.

  npm run lint                      Runs the TypeScript compiler
without emitting files.
npm start                         Starts the server entry point with
Node.js.
Environment variables
  Variable                                  Required Description
  GEMINI_API_KEY          Optional for basic mode; Server-side Google
required for server Gemini Gemini API key.
mode 
APP_URL                     Deployment-dependent Base URL used by the
server for app
URL-related behavior.
An optional Gemini key can also be entered through the application's AI
Settings interface. Do not expose private keys in screenshots, issue
reports, source files, or commits.
Project structure
RunWay-Sim/
├── public/
│   └── assets/
│       └── aistudio/
├── src/
│   ├── components/
│   │   ├── BalanceChart.tsx
│   │   ├── ChatPanel.tsx
│   │   ├── CompareView.tsx
│   │   ├── DonutChart.tsx
│   │   ├── LedgerView.tsx
│   │   ├── LeftRail.tsx
│   │   ├── LiveBentoDeck.tsx
│   │   ├── SettingsModal.tsx
│   │   └── SlidersView.tsx
│   ├── lib/
│   │   ├── finance.ts
│   │   ├── parser.ts
│   │   └── sanitize.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── .env.example
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
Main modules
- src/lib/finance.ts --- financial calculations, EMI calculation,
  scenario simulation, cash-versus-EMI comparison, and ledger-related
  helpers.
- src/lib/parser.ts --- basic Hinglish input normalization and
  financial information parsing.
- src/lib/sanitize.ts --- response text and amount normalization
  helpers.
- src/components/ --- dashboard, charts, chat, sliders, comparison,
  settings, and ledger UI.
- src/types.ts --- shared TypeScript types for profiles, events,
  simulation results, and application state.
- server.ts --- Express server and Gemini API integration.
- src/App.tsx --- main application state and view orchestration.
Simulation concepts
Runway status
The application uses four status labels:
  Status                              Meaning in the interface
  EMPTY                             No financial profile data is
available for a meaningful
projection.

  SAFE                              The simulation is within the
application's configured safe
conditions.

  TIGHT                             The simulation indicates a tighter
cash-flow position.
DANGER                            The simulation indicates a risk
condition that deserves attention.
The status is a model output, not a guarantee about a user's actual
financial situation.
EMI calculation
The finance module calculates an estimated fixed monthly EMI using the
principal, annual interest rate, and tenure in months.

For a positive monthly interest rate:

\(EMI = `\frac{P \times r \times (1+r)^n}{(1+r)^n-1}`{=tex}\)

Where:
- P = principal amount
- r = monthly interest rate (annual rate divided by 12)
- n = number of monthly instalments
The implementation also handles a zero-interest-rate case.
Data and privacy notes
- Financial projections depend on the values and assumptions entered
  by the user.
- Gemini-powered responses require sending the relevant prompt/context
  to Google's Gemini API.
- Keep API keys in local environment configuration or approved secret
  storage.
- Do not commit real user financial information, API keys, or private
  deployment configuration.
- Review the applicable Google AI service terms and privacy
  requirements before deploying the app for other users.
Screenshots
Screenshots are intentionally not embedded yet because the repository
snapshot provided for this README did not include confirmed product
screenshots. Add your own current screenshots to a folder such as
docs/screenshots/, then link them here.

Suggested captures:
1. Main dashboard with a demo profile.
2. Chat view showing a sample financial breakdown.
3. Scenarios & Sliders view.
4. Plan A vs Plan B comparison chart.
5. Monthly Ledger with CSV export controls.
Example Markdown once the images have been added:
![RunWay-Sim dashboard](docs/screenshots/dashboard.png)
Contributing
Contributions, bug reports, and thoughtful feature suggestions are
welcome.
1. Fork the repository.
2. Create a feature branch:
   git checkout -b feature/your-feature-name
3. Make your changes and run the checks:
   npm run lint
   npm run build
4. Commit your changes:
   git commit -m "Add: describe your change"
5. Push your branch and open a Pull Request.
For bug reports, include clear reproduction steps and remove all
personal financial information, API keys, and other sensitive data from
screenshots or logs.
Roadmap ideas
The following are possible future improvements, not claims about
features already implemented:
- Automated unit tests for financial calculations and scenario edge
  cases.
- More export formats and shareable simulation reports.
- Additional scenario templates and configurable assumptions.
- Improved accessibility and localization.
- Optional persistence and backup controls with clear privacy choices.
License
No license file was present in the inspected project snapshot. Until a
license is added, the project should be treated as all rights
reserved by its owner. If you want others to reuse, modify, or
distribute the code, add a license that matches your intentions.
::: {align="center"}
**Built to make financial what-if planning easier to understand.**

[View Repository](https://github.com/Nikilesh-puri/RunWay-Sim) · [Report
an Issue](https://github.com/Nikilesh-puri/RunWay-Sim/issues)
:::
