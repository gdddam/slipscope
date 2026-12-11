// SlipScope analysis engine (pure, unit-tested).
// Input trade shape (normalized from CoinGecko wallet trades):
// { ts, pool, dex, side: 'buy'|'sell', token, volumeUsd,
//   fillPriceUsd, benchmarkPriceUsd|null, tx }
// Benchmark = pool OHLCV minute close at trade time (CoinGecko onchain).
// Adverse slippage: buying above benchmark or selling below it.
// A fill better than benchmark is favorable (negative adverse bps) and
// counts as savings — reported honestly, never clamped to zero.

export function adverseBps(trade) {
  if (!trade.benchmarkPriceUsd || !trade.fillPriceUsd) return null;
  if (trade.benchmarkPriceUsd <= 0 || trade.fillPriceUsd <= 0) return null;
  const rel = (trade.fillPriceUsd - trade.benchmarkPriceUsd) / trade.benchmarkPriceUsd;
  const signed = trade.side === 'buy' ? rel : -rel;
  return signed * 10000;
}

function median(sorted) {
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function analyze(trades) {
  const rows = trades.map((t) => {
    const bps = adverseBps(t);
    return {
      ...t,
      adverseBps: bps,
      costUsd: bps === null ? null : (t.volumeUsd * bps) / 10000,
      scored: bps !== null,
      unscoredReason:
        bps !== null
          ? null
          : t.anomalous
            ? 'flagged anomalous by CoinGecko'
            : !t.pool
              ? 'no pool identified for this trade'
              : 'no completed pool benchmark candle within 5 minutes before the trade',
    };
  });
  const scored = rows.filter((r) => r.scored);
  const totalVolume = scored.reduce((s, r) => s + r.volumeUsd, 0);
  const totalCost = scored.reduce((s, r) => s + r.costUsd, 0);
  const grossCost = scored
    .filter((r) => r.costUsd > 0)
    .reduce((s, r) => s + r.costUsd, 0);
  const savings = scored
    .filter((r) => r.costUsd < 0)
    .reduce((s, r) => s - r.costUsd, 0);
  const sortedBps = scored.map((r) => r.adverseBps).sort((a, b) => a - b);
  const byDex = {};
  for (const r of scored) {
    const d = (byDex[r.dex] ??= {
      dex: r.dex, trades: 0, volumeUsd: 0, costUsd: 0, worstBps: null,
    });
    d.trades += 1;
    d.volumeUsd += r.volumeUsd;
    d.costUsd += r.costUsd;
    d.worstBps = d.worstBps === null ? r.adverseBps : Math.max(d.worstBps, r.adverseBps);
  }
  for (const d of Object.values(byDex)) {
    d.weightedBps = d.volumeUsd ? (d.costUsd / d.volumeUsd) * 10000 : null;
    d.costSharePct = grossCost > 0 && d.costUsd > 0 ? (d.costUsd / grossCost) * 100 : 0;
  }
  const worst = [...scored].sort((a, b) => b.costUsd - a.costUsd).slice(0, 5);
  const best = [...scored].sort((a, b) => a.costUsd - b.costUsd).slice(0, 3);
  const weightedBps = totalVolume ? (totalCost / totalVolume) * 10000 : null;
  return {
    trades: rows,
    summary: {
      totalTrades: rows.length,
      scoredTrades: scored.length,
      unscoredTrades: rows.length - scored.length,
      totalVolumeUsd: totalVolume,
      totalCostUsd: totalCost,
      grossCostUsd: grossCost,
      savingsUsd: savings,
      weightedBps,
      medianBps: median(sortedBps),
      adverseTradePct: scored.length
        ? (scored.filter((r) => r.adverseBps > 0).length / scored.length) * 100
        : null,
      grade: grade(weightedBps),
    },
    byDex: Object.values(byDex).sort((a, b) => b.costUsd - a.costUsd),
    worst,
    best,
  };
}

export function grade(weightedBps) {
  if (weightedBps === null || weightedBps === undefined) return '—';
  if (weightedBps <= 10) return 'A';
  if (weightedBps <= 30) return 'B';
  if (weightedBps <= 75) return 'C';
  if (weightedBps <= 150) return 'D';
  return 'F';
}

export const GRADE_BANDS = [
  { grade: 'A', maxBps: 10, label: 'tight execution' },
  { grade: 'B', maxBps: 30, label: 'healthy' },
  { grade: 'C', maxBps: 75, label: 'leaking' },
  { grade: 'D', maxBps: 150, label: 'expensive fills' },
  { grade: 'F', maxBps: Infinity, label: 'execution is the strategy now' },
];
