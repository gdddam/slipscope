# SlipScope — Solana execution-quality report

**What did slippage really cost your wallet?** SlipScope audits a Solana
wallet's DEX swaps: every fill is compared with the pool's market price at
that minute, and the hidden execution cost is totaled — per trade, per
venue, with an A–F execution grade. Built for the Superteam **Long Tail**
hackathon, Trading & Financial Markets track (Dec 2026).

**Live demo:** https://slipscope.vercel.app/ — paste any Solana wallet, or open `/?wallet=<address>` for an instant live audit. The numbers are
right and the risk is visible — including the trades we refuse to score.

![SlipScope dashboard — grade, hidden cost, venue leakage](docs/screenshots/01-hero-grade.png)

## Run it (judges: 60 seconds)

```bash
cp .env.example .env   # add your CoinGecko Analyst API key
npm start              # http://localhost:4173
npm test               # 12 engine tests, zero dependencies
```

No key? The app opens in clearly-labeled **demo mode** (28 sample trades,
banner on screen, numbers never presented as real) so the full report —
grade, venue leakage, worst fills, unscored labels — is explorable
immediately. Live audits need a CoinGecko Analyst key (hackathon access);
paste any Solana wallet and hit **Audit wallet**.

## How CoinGecko API is used

- **Wallet trades** — `GET /onchain/networks/solana/wallets/{address}/trades`
  (Analyst+): the wallet's swaps with fill prices, USD volume, pool and DEX
  (`pool_dex`), 100 per page with `meta.next_cursor` pagination; SlipScope
  audits the latest 200.
- **Pool OHLCV** — `GET /onchain/networks/solana/pools/{pool}/ohlcv/minute`
  with `token=base|quote`: the benchmark. Each fill is compared to the
  close of the last completed minute candle **before** the trade, on the
  side of the pool the traded token actually sits (response `meta` names
  base/quote addresses) — a fill never grades itself against its own
  candle. Token symbols come from `GET /onchain/networks/solana/tokens/multi/…`.
- **Honesty rule:** a trade with no completed benchmark candle within
  5 minutes before it, or flagged `is_anomalous`, is reported
  **unscored** with its reason, never estimated. Fills that beat the
  benchmark count as savings, not clamped to zero. No fabricated
  results, no leaked keys (`.env` is gitignored; see `.env.example`).
- **Verified live 2026-12-11** with the hackathon Analyst key against a
  public active wallet: 200 trades fetched, 188 scored, 12 unscored (no
  completed candle in window), $10,440 scored volume, grade F at
  159 bps volume-weighted — Pump.fun fills 697 bps vs Orca 8 bps.
  Deep link `/?wallet=<address>` runs a live audit immediately.
- Data by CoinGecko API — attribution in the UI footer and page metadata.

## How Solana is used

- Audits any Solana wallet's onchain DEX activity (Raydium, Orca,
  Meteora, Pump.fun, Jupiter routes, …) from CoinGecko's Solana onchain
  data — pools, venues and fills are all Solana-native.
- Read-only mainnet RPC balance check (`getBalance` via
  `api.mainnet-beta.solana.com`) confirms the wallet on Solana.
- No signing, no custody, no transactions: paper/read-only by design,
  safe to point at any wallet.

## Method

Adverse slippage per trade, in basis points vs benchmark: a buy fill
above benchmark, or a sell fill below it, counts as cost.
`costUsd ≈ volumeUsd × adverseBps / 10,000`. The report shows total
hidden cost (gross lost vs favorable savings), volume-weighted and
median bps, % of fills adverse, venue cost-share bars, worst fills by
dollars lost, every trade with its score or unscored reason, and a grade:

| Grade | Volume-weighted slippage | Meaning |
|-------|--------------------------|---------|
| A | ≤ 10 bps | tight execution |
| B | ≤ 30 bps | healthy |
| C | ≤ 75 bps | leaking |
| D | ≤ 150 bps | expensive fills |
| F | > 150 bps | execution is the strategy now |

Demo wallet story (labeled sample): grade **B**, $97.32 leaked on
$44,460 scored volume — but Pump.fun fills ran **402 bps** adverse while
Orca ran **8 bps**. That spread is the product: venue choice is a cost.

## Screenshots

| File | Shows |
|------|-------|
| `docs/screenshots/01-hero-grade.png` | Hero, grade B card, KPI cards, venue leakage bars |
| `docs/screenshots/02-full-report.png` | Full report: venues, worst fills, every trade + unscored labels |
| `docs/screenshots/03-mobile.png` | Mobile layout |

## Architecture

```
server.js          zero-dependency Node server (static + JSON API + /healthz)
src/coingecko.js   CoinGecko client: wallet trades + OHLCV benchmarks
src/analyze.js     slippage engine (pure, 12 unit tests)
src/sample.js      labeled demo data (fills derived from benchmarks)
public/index.html  dashboard (no build step, no framework)
test/              node:test suite for the engine
docs/              screenshots, demo-video script, deploy guide
```

## Submission checklist

- [x] Analysis engine + 12 tests passing
- [x] Dashboard: grade, venue breakdown, worst fills, unscored honesty
- [x] Demo dataset (28 trades, internally consistent, labeled)
- [x] Screenshots (desktop hero, full report, mobile)
- [x] Demo video script ≤ 3 min (`docs/DEMO_VIDEO_SCRIPT.md`)
- [x] Deploy instructions (`docs/DEPLOY.md`)
- [x] Verify live pipeline with hackathon Analyst key (2026-12-11, real wallet end-to-end)
- [x] Public GitHub repo: github.com/gdddam/slipscope
- [x] Live demo deployed: slipscope.vercel.app (key in host env)
- [x] Demo video recorded (1:53); upload + link by enola
- [ ] Submit on Superteam Earn before 15 Dec 23:59 UTC (enola)

## License

MIT
