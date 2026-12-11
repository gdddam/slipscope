// DEMO DATA ONLY — clearly labeled in the UI. Replaced by live
// CoinGecko wallet trades once COINGECKO_API_KEY is set.
//
// Internal consistency: every fill price is derived from its benchmark
// and a stated adverse-bps offset, so the engine's computed bps/cost
// always match the story below. Prices are plausible Dec-2026 levels,
// volumes look like an active retail wallet over ~9 days, and the
// pattern is the product's thesis: majors on deep venues execute
// tight, thin memecoin pools on Pump.fun leak the most, a few fills
// beat the benchmark (favorable), and 3 trades are unscored because
// no benchmark candle exists within 5 minutes — shown, never hidden.

function mk(ts, dex, side, token, volumeUsd, benchmarkPriceUsd, bps, pool) {
  const dir = side === 'buy' ? 1 : -1;
  return {
    ts,
    pool: pool ?? `demo-${dex.toLowerCase().replace(/[^a-z]/g, '')}-${token.toLowerCase()}`,
    dex,
    side,
    token,
    volumeUsd,
    benchmarkPriceUsd,
    fillPriceUsd:
      bps === null
        ? benchmarkPriceUsd
        : benchmarkPriceUsd * (1 + (dir * bps) / 10000),
    tx: `demo-${ts.slice(5, 10)}-${token.toLowerCase()}-${side}`,
    ...(bps === null ? { benchmarkPriceUsd: null } : {}),
  };
}

export const demoWallet = 'DemoWa11et1111111111111111111111111111111111';

export const sampleTrades = [
  // Deep-venue majors: tight, occasionally favorable.
  mk('2026-12-02T09:14:22Z', 'Raydium', 'buy', 'SOL', 3200, 138.42, 14),
  mk('2026-12-02T13:41:05Z', 'Orca', 'buy', 'JUP', 950, 0.784, 22),
  mk('2026-12-02T19:03:51Z', 'Meteora', 'buy', 'SOL', 2100, 141.07, -6),
  mk('2026-12-03T08:27:14Z', 'Raydium', 'sell', 'SOL', 2800, 143.55, 11),
  mk('2026-12-03T11:52:40Z', 'Orca', 'buy', 'PYTH', 640, 0.241, 31),
  mk('2026-12-03T16:18:09Z', 'Jupiter', 'buy', 'JTO', 1250, 2.87, 18),
  mk('2026-12-03T21:44:33Z', 'Raydium', 'buy', 'WIF', 780, 2.14, 46),
  // First memecoin leak.
  mk('2026-12-04T10:06:58Z', 'Pump.fun', 'buy', 'MOODENG', 220, 0.231, 412),
  mk('2026-12-04T10:31:17Z', 'Pump.fun', 'sell', 'MOODENG', 310, 0.258, 286),
  mk('2026-12-04T15:20:44Z', 'Orca', 'sell', 'JUP', 1100, 0.819, 9),
  mk('2026-12-04T20:57:02Z', 'Meteora', 'buy', 'SOL', 4500, 146.90, 8),
  mk('2026-12-05T07:33:26Z', 'Raydium', 'buy', 'BONK', 520, 0.0000214, 58),
  mk('2026-12-05T12:49:11Z', 'Jupiter', 'sell', 'SOL', 3600, 148.22, -4),
  mk('2026-12-05T18:15:37Z', 'Orca', 'buy', 'USDC', 6000, 1.0, 3),
  // Unscored: thin pool, no benchmark candle near the trade.
  mk('2026-12-06T09:02:48Z', 'Pump.fun', 'buy', 'PNUT', 180, 0.412, null),
  mk('2026-12-06T14:26:19Z', 'Meteora', 'buy', 'JUP', 870, 0.846, 26),
  mk('2026-12-06T22:11:54Z', 'Raydium', 'sell', 'WIF', 690, 2.31, 39),
  mk('2026-12-07T08:45:31Z', 'Pump.fun', 'buy', 'GOAT', 260, 0.318, 538),
  mk('2026-12-07T09:17:06Z', 'Pump.fun', 'sell', 'GOAT', 190, 0.291, 344),
  mk('2026-12-07T16:38:42Z', 'Orca', 'buy', 'SOL', 2900, 144.61, 12),
  mk('2026-12-08T10:24:15Z', 'Jupiter', 'buy', 'PYTH', 540, 0.259, 24),
  mk('2026-12-08T19:51:28Z', 'Meteora', 'sell', 'SOL', 4100, 142.88, 16),
  // Unscored: pool not identified by the data source.
  { ...mk('2026-12-09T06:12:03Z', 'Raydium', 'buy', 'MEW', 340, 0.00841, null), pool: null },
  mk('2026-12-09T13:37:49Z', 'Raydium', 'buy', 'SOL', 5200, 140.35, 19),
  mk('2026-12-09T20:04:21Z', 'Orca', 'sell', 'PYTH', 610, 0.252, -9),
  mk('2026-12-10T09:48:36Z', 'Pump.fun', 'buy', 'MOODENG', 150, 0.228, 467),
  mk('2026-12-10T15:29:57Z', 'Meteora', 'buy', 'JTO', 980, 3.04, 21),
  // Unscored: benchmark gap.
  mk('2026-12-10T23:16:44Z', 'Orca', 'buy', 'WIF', 430, 2.26, null),
];
