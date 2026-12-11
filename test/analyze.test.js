import { test } from 'node:test';
import assert from 'node:assert';
import { adverseBps, analyze, grade } from '../src/analyze.js';
import { sampleTrades } from '../src/sample.js';

const T = (over = {}) => ({
  ts: '2026-12-10T00:00:00Z', pool: 'p', dex: 'Raydium', side: 'buy',
  token: 'SOL', volumeUsd: 1000, fillPriceUsd: 101, benchmarkPriceUsd: 100,
  tx: 'x', ...over,
});

test('buy above benchmark is adverse', () => {
  assert.ok(Math.abs(adverseBps(T()) - 100) < 1e-9);
});

test('sell below benchmark is adverse', () => {
  const bps = adverseBps(T({ side: 'sell', fillPriceUsd: 99 }));
  assert.ok(Math.abs(bps - 100) < 1e-9);
});

test('fill better than benchmark is favorable (negative), not clamped', () => {
  assert.ok(adverseBps(T({ fillPriceUsd: 99.5 })) < 0);
  assert.ok(adverseBps(T({ side: 'sell', fillPriceUsd: 100.5 })) < 0);
});

test('missing/invalid benchmark or fill is unscored, never fabricated', () => {
  assert.equal(adverseBps(T({ benchmarkPriceUsd: null })), null);
  assert.equal(adverseBps(T({ fillPriceUsd: null })), null);
  assert.equal(adverseBps(T({ benchmarkPriceUsd: 0 })), null);
  assert.equal(adverseBps(T({ fillPriceUsd: -1 })), null);
});

test('analyze totals cost, savings, and unscored reasons', () => {
  const r = analyze([
    T({ volumeUsd: 10000 }),                                    // +100 bps, $100 cost
    T({ dex: 'Orca', fillPriceUsd: 99, volumeUsd: 2000 }),      // -100 bps, $20 saved
    T({ dex: 'Orca', benchmarkPriceUsd: null }),                // unscored: gap
    T({ dex: 'Orca', benchmarkPriceUsd: null, pool: null }),    // unscored: no pool
  ]);
  assert.equal(r.summary.scoredTrades, 2);
  assert.equal(r.summary.unscoredTrades, 2);
  assert.ok(Math.abs(r.summary.totalCostUsd - 80) < 1e-6);
  assert.ok(Math.abs(r.summary.grossCostUsd - 100) < 1e-6);
  assert.ok(Math.abs(r.summary.savingsUsd - 20) < 1e-6);
  assert.match(r.trades[2].unscoredReason, /benchmark/);
  assert.match(r.trades[3].unscoredReason, /pool/);
});

test('empty and all-unscored wallets do not crash or invent a grade', () => {
  const empty = analyze([]);
  assert.equal(empty.summary.totalTrades, 0);
  assert.equal(empty.summary.weightedBps, null);
  assert.equal(empty.summary.grade, '—');
  const unscored = analyze([T({ benchmarkPriceUsd: null })]);
  assert.equal(unscored.summary.scoredTrades, 0);
  assert.equal(unscored.summary.grade, '—');
  assert.deepEqual(unscored.byDex, []);
});

test('zero-volume scored trade cannot divide by zero', () => {
  const r = analyze([T({ volumeUsd: 0 })]);
  assert.equal(r.summary.weightedBps, null);
  assert.equal(r.byDex[0].weightedBps, null);
});

test('median is correct for even counts', () => {
  const r = analyze([
    T({ fillPriceUsd: 100.1 }), // 10 bps
    T({ fillPriceUsd: 100.3 }), // 30 bps
  ]);
  assert.ok(Math.abs(r.summary.medianBps - 20) < 1e-9);
});

test('venue aggregation: weighted bps, worst bps, cost share sums to 100', () => {
  const r = analyze([
    T({ volumeUsd: 10000 }),                                  // Raydium $100
    T({ dex: 'Orca', volumeUsd: 10000, fillPriceUsd: 100.5 }),// Orca $50
  ]);
  const share = r.byDex.reduce((s, d) => s + d.costSharePct, 0);
  assert.ok(Math.abs(share - 100) < 1e-9);
  assert.equal(r.byDex[0].dex, 'Raydium'); // sorted by cost desc
  assert.ok(Math.abs(r.byDex[0].weightedBps - 100) < 1e-9);
  assert.ok(Math.abs(r.byDex[0].worstBps - 100) < 1e-9);
});

test('worst/best ordering by dollar cost, not bps', () => {
  const r = analyze([
    T({ volumeUsd: 100, fillPriceUsd: 110 }),     // 1000 bps but only $10
    T({ volumeUsd: 100000, fillPriceUsd: 100.2 }),// 20 bps, $200
    T({ volumeUsd: 5000, fillPriceUsd: 99 }),     // favorable -$50
  ]);
  assert.equal(r.worst[0].volumeUsd, 100000);
  assert.equal(r.best[0].costUsd < 0, true);
});

test('grade bands at boundaries', () => {
  assert.equal(grade(-5), 'A');
  assert.equal(grade(10), 'A');
  assert.equal(grade(10.01), 'B');
  assert.equal(grade(30), 'B');
  assert.equal(grade(75), 'C');
  assert.equal(grade(150), 'D');
  assert.equal(grade(150.01), 'F');
  assert.equal(grade(null), '—');
});

test('demo dataset is internally consistent and tells the thesis', () => {
  const r = analyze(sampleTrades);
  assert.equal(r.summary.totalTrades, 28);
  assert.equal(r.summary.unscoredTrades, 3);
  assert.equal(r.summary.scoredTrades, 25);
  // Venue costs reconcile with the headline total.
  const venueCost = r.byDex.reduce((s, d) => s + d.costUsd, 0);
  assert.ok(Math.abs(venueCost - r.summary.totalCostUsd) < 1e-6);
  // Pump.fun is the leakiest venue per dollar; majors stay tight.
  const pump = r.byDex.find((d) => d.dex === 'Pump.fun');
  const orca = r.byDex.find((d) => d.dex === 'Orca');
  assert.ok(pump.weightedBps > 300);
  assert.ok(orca.weightedBps < 30);
  // Some favorable fills exist and are counted as savings.
  assert.ok(r.summary.savingsUsd > 0);
  assert.ok(r.summary.adverseTradePct > 50 && r.summary.adverseTradePct < 100);
});
