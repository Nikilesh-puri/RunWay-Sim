# AWS "Amplify Your Ideas" — Submission Checklist & Proof Log

Hackathon: **Amplify Your Ideas** (builder.aws.com)
Window: **Dec 7, 2026 – Jan 15, 2027, 11:59 PM PST** (≈ Jan 16, 2027, 1:29 PM IST)
Entry chosen for RunWay-Sim: **`#daily-life-enhancement`**

> This file is the single source of truth for submission readiness. Update the **Status / Evidence** columns as items get done. Do not write "Done" until the linked file or URL exists.

---

## 1. Requirement-by-requirement status

| # | Requirement | Status | Evidence / where |
| --- | --- | --- | --- |
| 1 | Builder Center profile created and joined to the hackathon, 18+, eligible country (India) | Pending (manual) | builder.aws.com profile URL: `_add_` |
| 2 | Team rules: solo or up to 5 members, one entry per person/team | Pending (manual) | Solo entry by Nikilesh-puri |
| 3 | Original work, not published before the hackathon | Done | Original source in this repo. First public release is the AWS Amplify deploy. |
| 4 | Public GitHub repo with source code | Done | https://github.com/Nikilesh-puri/RunWay-Sim |
| 5 | README explains the project, setup, and usage | Done | [README.md](../README.md) |
| 6 | OSI-approved open-source license | Done | [LICENSE](../LICENSE) (MIT) |
| 7 | Live, public URL hosted on **AWS Amplify** (free/Basic tier) | **Pending — deploy** | `_add Amplify URL after deploy_` — steps in [DEPLOY_AWS_AMPLIFY.md](DEPLOY_AWS_AMPLIFY.md) |
| 8 | AWS Agent Toolkit + **AWS Amplify skill** installed and used (proof) | **Verified** | [docs/screenshots/aws-agent-toolkit-skills-proof.jpg](screenshots/aws-agent-toolkit-skills-proof.jpg) — see section 3 |
| 9 | Demo video, public, **under 3 minutes** (YouTube / Vimeo / Facebook / Youku) | Pending (manual) | `_add video URL_` — script in section 4 |
| 10 | Video **spoken mention** of the competition ("Amplify Your Ideas") | Pending | Required inside the video audio |
| 11 | Video description starts with `#AWSAmplifyCompetition  ` (with trailing spaces as stated in rules) | Pending | Copy from official rules page |
| 12 | Builder Center article, **500+ words**: problem, aha moment, tip, lessons, running cost, links | Pending (manual) | `_add article URL_` — outline in section 5 |
| 13 | Exactly **one** category tag on the submission | Pending (at submit) | `#daily-life-enhancement` |
| 14 | No third-party trademarks or copyrighted music in video/assets | Pending | Use only own screen recording; no background music or use copyright-free audio with credit |
| 15 | App stays live during judging (Top 100 → 50 → revision week → 10 winners) | Pending | Keep Amplify app and Gemini key active until winners are announced |
| 16 | Proof that the Amplify skill was used for the final build | Pending | See section 3 |

---

## 2. Judging criteria map (25% each)

| Criterion | What judges look for | RunWay-Sim proof to show |
| --- | --- | --- |
| **Innovation** | New idea or fresh angle | Hinglish-first AI finance co-pilot; "ask first, never assume EMI"; Cash vs EMI vs wait-and-save compare; job-loss/medical/rent stress tests |
| **Craft** | Quality of build, reliability, polish | Typed finance engine, Gemini JSON schema, Basic Mode fallback, 12/24-month ledger + CSV, responsive UI, clean README |
| **Usefulness** | Real problem, real users | Indian salaried / student / freelancer personas; answers "can I afford this EMI?" in 12–24 month runway terms |
| **Storytelling** | Clear narrative, demo, article | Demo video: confusing EMI quote → plain Hinglish answer with charts; article with a real example (₹3L bike, 12m EMI) |

---

## 3. AWS Agent Toolkit + Amplify skill proof

Proof: [docs/screenshots/aws-agent-toolkit-skills-proof.jpg](screenshots/aws-agent-toolkit-skills-proof.jpg)

The rules require you to **install the AWS Agent Toolkit and the AWS Amplify skill and use them** for the submission.

Steps to do and record:

1. Install the AWS Agent Toolkit in your coding agent (the toolkit is `aws/agent-toolkit-for-aws` on GitHub) and enable the **AWS Amplify** skill.
2. Install and configure the AWS CLI (v2, recent) and `aws login` / `aws configure` with your AWS account.
3. Use the Amplify skill to create and deploy the Amplify app for this repo (or to run the Gen 3 local workflow if you choose that path).
4. Save proof into `docs/proof/`:
   - `01-agent-toolkit-installed.png` — screenshot of the skill installed / listed
   - `02-amplify-skill-used.png` — screenshot of the agent transcript where the Amplify skill was invoked
   - `03-terminal-log.txt` — terminal output of the Amplify commands you ran
   - `04-amplify-console.png` — screenshot of the app in the AWS Amplify console, status **Deployed**, with the public URL visible
5. Link the proof folder in the Builder Center article.

> Only add this section to the article/video after the files actually exist.

---

## 4. Demo video script (target: 2:30–2:50, hard limit 3:00)

Say the hackathon name aloud, for example in the intro: *"This is my entry for the AWS Amplify Your Ideas hackathon — RunWay-Sim."*

| Time | Scene | What to show |
| --- | --- | --- |
| 0:00–0:20 | Hook | "Normal EMI calculators show one month's EMI. RunWay-Sim shows the next 12 to 24 months of your bank balance." |
| 0:20–0:45 | Live URL | Open the **AWS Amplify** URL. Show the blank slate and left rail demo profiles. |
| 0:45–1:15 | Hinglish chat | Type: `salary 60k, rent 10k, ghar ka kharcha 12k, savings 1.5L`. Show summary card + chart + donut update. |
| 1:15–1:45 | EMI flow | Type: `mujhe 3L ki bike leni hai`. Show the Cash / EMI / compare question and the 6 / 12 / 24 month options with total interest. |
| 1:45–2:10 | Stress test + compare | Tap `Job Loss 3m`, then `Medical ₹1L`. Show DANGER / TIGHT status and pin Plan B to compare. |
| 2:10–2:30 | Sliders + ledger | Change interest rate on Sliders; open Ledger and export CSV. |
| 2:30–2:50 | Tech + close | "React + Vite front end hosted on AWS Amplify, Express AI API, Google Gemini, and an offline Basic Mode fallback. Free to run on the Amplify Basic tier." |

Recording tips:

- Use 1080p, clear voice, no copyrighted music.
- Upload to YouTube as **Public** (not unlisted) or Vimeo/Facebook/Youku.
- Description must start with `#AWSAmplifyCompetition` exactly as the rules specify.
- Mention the competition name in the spoken audio and in the title/description.

---

## 5. Builder Center article outline (500+ words)

1. **Title** — e.g. "RunWay-Sim: a Hinglish finance runway simulator built for AWS Amplify Your Ideas"
2. **The problem** — EMI calculators show one month; real fear is "what if I lose my job?"; existing tools are English-first and confusing.
3. **The idea / aha moment** — a chat that asks first (Cash, EMI, or compare) and a deterministic simulation engine that recomputes 12/24-month cash flow for every answer.
4. **What I built** — features list + screenshots from `docs/screenshots/`.
5. **Architecture** — React/Vite/Tailwind front end, Express API, Gemini with JSON schema, Basic Mode fallback; hosted on AWS Amplify.
6. **How I used the AWS Agent Toolkit / Amplify skill** — link `docs/proof/`.
7. **One tip for other builders** — e.g. "never trust LLM math for money: let the LLM parse intent, and let deterministic code compute every rupee."
8. **Lessons learned** — Hinglish amount parsing (`1.5L` vs `15L`), fallback design, keeping cost zero.
9. **Running cost** — Amplify Basic tier $0/mo, Basic Mode ₹0, optional Gemini API key free tier.
10. **Links** — live Amplify URL, GitHub repo, demo video, license.

---

## 6. Running cost summary

| Item | Cost |
| --- | --- |
| AWS Amplify Hosting (Basic tier) | $0/month — 1M CDN requests or 100 GB/month, then serving pauses until next cycle |
| AWS credits awarded to winners | Separate; usable in AWS Credit Portal |
| Google Gemini API (optional, server mode) | Free tier / pay per use — small JSON chats per request |
| Basic Mode (offline Hinglish parser) | ₹0 — no external API calls |
| Domain | Optional — Amplify default `*.amplifyapp.com` URL is free |

---

## 7. Final pre-submit check

- [ ] Amplify URL opens in an incognito window and the demo profiles work
- [ ] GitHub repo is public, README renders, LICENSE shows "MIT"
- [ ] Video is public, < 3:00, says "Amplify Your Ideas" aloud
- [ ] Video description starts with the required hashtag
- [ ] Article is 500+ words and has working links
- [ ] Category tag selected: `#daily-life-enhancement`
- [ ] `docs/proof/` has the Agent Toolkit + Amplify skill evidence
- [ ] Submission saved before Jan 15, 2027, 11:59 PM PST (Jan 16, 1:29 PM IST)
