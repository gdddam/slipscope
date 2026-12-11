# Deploy SlipScope (free hosts)

SlipScope is a zero-dependency Node ≥20 server (`npm start`, binds
`$PORT`). No build step, no database. The only secret is
`COINGECKO_API_KEY` — set it in the host's env UI, never in the repo.
Without the key the deploy still works in labeled demo mode, so deploy
can happen before the Analyst key email arrives.

**Do not deploy until enola approves** public repo + host account.

## Option A — Render (free web service, simplest)
1. Push repo to GitHub (enola's @gdddam, public).
2. render.com → New → Web Service → connect repo.
3. Runtime: Node. Build command: *(empty)*. Start command: `npm start`.
4. Env: `COINGECKO_API_KEY` = Analyst key (add when email arrives).
5. Health check path: `/healthz`. Free tier sleeps when idle — first
   judge click may take ~30s; demo mode still renders after wake.

## Option B — Railway / Fly.io (small free credit)
- Railway: New Project → Deploy from GitHub → variables:
  `COINGECKO_API_KEY`. Start command auto-detected (`npm start`).
- Fly.io: `fly launch` (Node detected), `fly secrets set
  COINGECKO_API_KEY=...`, `fly deploy`. Needs enola's Fly account + card
  on file for some regions — prefer Render if no card.

## Option C — VPS / tunnel (fallback)
Any box with Node 20: `COINGECKO_API_KEY=... PORT=4173 npm start`
behind Caddy/nginx HTTPS. A Cloudflare Tunnel from a home machine also
works for judging week, but uptime is on us — last resort.

## Pre-deploy checklist
- [ ] `npm test` green (12/12)
- [ ] `.env` not committed (gitignored), key only in host env
- [ ] `/healthz` returns `{"ok":true,"live":true}` once key is set
- [ ] Live audit of one public wallet returns scored trades
- [ ] Demo banner absent in live mode, present without key
- [ ] README demo link updated to the deployed URL
