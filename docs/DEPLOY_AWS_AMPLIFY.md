# Deploying RunWay-Sim on AWS Amplify

This guide deploys the front end to **AWS Amplify Hosting** (free/Basic tier). The repo already contains [`amplify.yml`](../amplify.yml), which runs `npm run build` and publishes `dist/`.

> **What works on static hosting:** the full simulator (charts, sliders, Plan A vs Plan B, ledger, CSV export, demo personas, reports) and the **Basic Mode** Hinglish parser. The optional Express `/api/chat` Gemini route needs a server; see section 4 if you want Gemini on the Amplify URL.

---

## 1. Push the latest code to GitHub

```bash
git add .
git commit -m "Update README, add MIT license, docs and Amplify build spec"
git push origin main
```

Amplify builds from the GitHub repo, so the repo must be public and up to date.

*(The competition asks you to use the AWS Agent Toolkit + AWS Amplify skill for this. If you have the Agent Toolkit installed in your coding agent, ask the agent to create and deploy the Amplify app for this repository. Save screenshots in `docs/proof/`.)*

---

## 2. Console connect (GitHub)

1. Sign in to the AWS Console and open **AWS Amplify**.
2. Choose **Create new app** → **Hosting** → **Git provider** → **GitHub** and authorize Amplify to read the repo.
3. Select repository `Nikilesh-puri/RunWay-Sim`, branch `main`.
4. On the **Build settings** step, Amplify should auto-detect the build spec from `amplify.yml`. If it does not, paste it from the repo root.
5. Open **Advanced settings** → **Environment variables** (optional):
   - `APP_URL` = the Amplify URL (you can add this after the first deploy)
   - Do **not** put `GEMINI_API_KEY` in a static front end. Static builds cannot hide it. Only add it if you run a serverless function (section 4).
6. Click **Save and deploy**. The first build takes 2–4 minutes.
7. Open the generated URL, for example `https://main.<app-id>.amplifyapp.com`.

Check these on the live URL:

- [ ] Home page loads with the blank slate and left rail demo profiles (S / St / F)
- [ ] Chat with `salary 60k, rent 10k, ghar ka kharcha 12k, savings 1.5L` shows the summary card and chart
- [ ] `mujhe 3L ki bike leni hai` shows the Cash / EMI / compare question and the 6 / 12 / 24 month options
- [ ] Plan B pin, Ledger view and CSV export work
- [ ] The AI Settings modal opens and saves a key locally

---

## 3. Amplify free tier limits (Basic plan)

| Limit | Value |
| --- | --- |
| Price | $0/month |
| CDN serving | 1,000,000 requests or 100 GB/month |
| After the limit | Serving pauses until the next month resets |
| Build minutes | Included monthly allowance on the Basic tier |
| URL | Free `*.amplifyapp.com` domain (custom domain optional) |

AWS may ask for a credit card to verify the account, but the Basic tier itself costs $0 within the limits.

---

## 4. Optional — enable Gemini AI on the Amplify URL

The Express server in `server.ts` is not run by Amplify Hosting. Choose one of these options if you want AI chat on the live URL:

### Option A: Amplify Function (recommended for the hackathon)

1. In the Amplify console, open the app → **Hosting** → **Functions** (or use the Amplify backend CLI) and create a Node.js function named `chat`.
2. Move the `/api/chat` handler logic from `server.ts` into the function entry. Keep the same request body and JSON response shape so the front end needs no change.
3. Add an environment variable `GEMINI_API_KEY` to the function (never to the front end).
4. Create a rewrite rule in **Rewrites and redirects**:
   - Source: `/api/chat`
   - Target: the function URL
   - Type: `200 (Rewrite)`
5. Redeploy and test the chat. If the function is unreachable, the app falls back to Basic Mode automatically.

### Option B: Separate host for the API

Deploy `server.ts` on any Node host (for example AWS App Runner, EC2, or Lambda with a Function URL) and add a rewrite rule for `/api/chat` to that URL. Use the same rewrite approach as Option A.

### Option C: Static only

Ship without the server. Users can still open **AI Settings** and paste their own Gemini key; the browser sends it to `/api/chat`, which is not present on static hosting, so the app falls back to Basic Mode. Basic Mode is fully usable.

---

## 5. Custom domain (optional)

Amplify console → **Domain management** → **Add domain**. Amplify issues a free managed SSL certificate. This is optional for the hackathon; the default `amplifyapp.com` URL is enough.

---

## 6. Keeping the app live during judging

- Do not delete the Amplify app or branch until the winners are announced.
- Keep the GitHub repo public.
- If you later add an API function, keep the Gemini key valid.
- Watch the Amplify **Basic** tier usage so serving does not pause during judging.
