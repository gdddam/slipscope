# Deploy SlipScope (free, no credit card)

SlipScope is a zero-dependency Node ≥20 app. The only secret is
`COINGECKO_API_KEY` — set it in the host's env UI, never in the repo.
Without the key the deploy still works in labeled demo mode.

**Render now asks for a credit card — use Vercel instead (free Hobby
plan, GitHub login, no card).**

## Vercel — exact click steps for enola

Repo: `gdddam/slipscope` (already pushed, includes `vercel.json` +
`api/index.js` serverless entry; `public/index.html` is served
statically, `/api/*` and `/healthz` rewrite to the function).

1. Open **vercel.com** → **Sign Up / Log In** → **Continue with
   GitHub** (account `gdddam`). No card asked on Hobby plan.
2. Dashboard → **Add New… → Project**.
3. **Import Git Repository** → find **`slipscope`** → **Import**.
   (If the repo list is empty: **Adjust GitHub App Permissions** →
   grant access to `slipscope` → back to import.)
4. Configure Project screen:
   - Framework Preset: **Other** (auto-detected; leave as is).
   - Root Directory: `./` (default).
   - Build Command / Output Directory / Install Command: leave
     defaults/empty — zero dependencies, no build step.
5. **Environment Variables** (expand that section before deploying):
   - Name: `COINGECKO_API_KEY`
   - Value: paste the Analyst key from the CoinGecko email.
   - Environments: Production (default all is fine).
   - Click **Add**.
6. Click **Deploy**. Wait ~1 minute for "Congratulations".
7. Open the production URL (`slipscope-….vercel.app`):
   - `/` → dashboard loads.
   - `/healthz` → `{"ok":true,"live":true}`.
   - Paste a Solana wallet → live report (first audit can take
     ~10–20s; function `maxDuration` is set to 60s in `vercel.json`).
8. Send the production URL back to Saza for verification + README
   demo link + Superteam submission.

Notes:
- Every push to `main` auto-redeploys.
- If env var was added after first deploy: Project → Settings →
  Environment Variables → add → Deployments → ⋯ → **Redeploy**.
- Hobby plan is free and card-free; functions sleep when idle but
  cold start is ~1s, much better than Render free for judges.

## Fallbacks (only if Vercel blocks)
- **Netlify** free: import repo, publish dir `public`, functions
  would need a Netlify adapter — ask Saza first.
- **VPS / tunnel**: `COINGECKO_API_KEY=... PORT=4173 npm start`
  behind Caddy/nginx HTTPS. Last resort.

## Pre-deploy checklist
- [x] `npm test` green (12/12)
- [x] `.env` not committed (gitignored), key only in host env
- [x] Local `node server.js` + serverless handler both verified
- [ ] `/healthz` returns `{"ok":true,"live":true}` on Vercel
- [ ] Live audit of one public wallet returns scored trades
- [ ] README demo link updated to the deployed URL
