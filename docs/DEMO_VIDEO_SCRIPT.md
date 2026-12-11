# SlipScope demo video script (≤ 3:00)

Format: screen recording of the live app (or localhost) + voiceover.
Record at 1440×900 or 1920×1080, browser zoom 100%. Total spoken words
≈ 380 → about 2:40 at a calm pace. Demo data is labeled on screen the
whole time — say so out loud; judges reward the honesty.

## 0:00–0:20 — Hook (hero on screen)
> "Every Solana trader knows their PnL. Almost none know what slippage
> quietly took. SlipScope audits a wallet's DEX swaps and totals the
> hidden execution cost — fill by fill, venue by venue."

## 0:20–0:50 — The grade (scroll to grade card + KPIs)
> "This demo wallet — labeled demo data, live mode uses your CoinGecko
> Analyst key — grades a B: ninety-seven dollars leaked on forty-four
> thousand in volume, twenty-two basis points volume-weighted. But the
> average hides the story."

## 0:50–1:25 — Where the money leaked (venue bars)
> "By venue: Orca fills ran eight basis points adverse. Raydium twenty.
> Pump.fun — four hundred and two. Five small memecoin trades cost more
> than thirteen thousand dollars of majors volume. Venue choice is a
> cost, and now it's a number you can see."

## 1:25–1:55 — Worst fills + honesty (worst cards, then trade table)
> "Worst fills are ranked by dollars lost, not basis points, because
> size is what hurts. And the honest part: three trades have no pool
> benchmark within five minutes, so they're labeled unscored — shown,
> with the reason, never estimated. Fills that beat the benchmark count
> as savings. Nothing is fabricated."

## 1:55–2:30 — How it works (method cards / README)
> "Under the hood: CoinGecko's wallet-trades endpoint gives every fill;
> pool OHLCV minute-closes give the benchmark price at that minute;
> adverse basis points times volume is the cost. A read-only Solana RPC
> balance check confirms the wallet. No signing, no custody — point it
> at any wallet safely."

## 2:30–2:50 — Close (back to hero)
> "SlipScope: execution quality you can audit. Paste a wallet, see what
> slippage really cost you. Data by CoinGecko API, built for the
> Superteam Long Tail hackathon."

## Shot list / screenshot equivalents
1. Hero + grade (docs/screenshots/01-hero-grade.png)
2. Venue leakage bars (in 02-full-report.png)
3. Worst fills + unscored rows (in 02-full-report.png)
4. Method cards + CoinGecko attribution footer

## Recording notes
- If the Analyst key has arrived, do one live audit of a public wallet
  at 0:20 instead of demo, and keep the demo segment as backup.
- Never show the API key, .env, or terminal env on screen.
- Upload unlisted/public on enola's YouTube; paste link into Superteam.
