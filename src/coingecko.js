// CoinGecko API client (Analyst plan via Long Tail hackathon access).
// Verified live 2026-12-11 against pro-api.coingecko.com:
//   GET /onchain/networks/solana/wallets/{address}/trades   (Analyst+,
//     100/page, meta.next_cursor pagination)
//   GET /onchain/networks/solana/pools/{pool}/ohlcv/minute  (token=base|quote,
//     meta names base/quote token addresses)
//   GET /onchain/networks/solana/tokens/multi/{addresses}   (symbols)
//
// Transport: COINGECKO_API_KEY env var (deploy; enola sets it on the host,
// never in the repo) OR, locally, the Muse connector helper
// (COINGECKO_HELPER, default ~/workspace/custom-connectors/custom.coingecko/
// bin/coingecko.py when present) which carries the Secure Vault key.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const BASE = process.env.COINGECKO_BASE || 'https://pro-api.coingecko.com/api/v3';
const KEY = process.env.COINGECKO_API_KEY || '';
const HELPER =
  process.env.COINGECKO_HELPER ||
  join(homedir(), 'workspace/custom-connectors/custom.coingecko/bin/coingecko.py');

export function hasLiveAccess() {
  return Boolean(KEY) || existsSync(HELPER);
}

async function get(path, query = '') {
  if (KEY) {
    const res = await fetch(BASE + path + (query ? `?${query}` : ''), {
      headers: { 'x-cg-pro-api-key': KEY, accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path}`);
    return res.json();
  }
  if (existsSync(HELPER)) {
    const { stdout } = await execFileAsync(
      'python3',
      [HELPER, 'get', '/api/v3' + path, query],
      { timeout: 60000, maxBuffer: 32 * 1024 * 1024 }
    );
    return JSON.parse(stdout);
  }
  throw new Error('No CoinGecko access: set COINGECKO_API_KEY');
}

export async function walletTrades(wallet, { pages = 2 } = {}) {
  const items = [];
  let cursor = '';
  for (let page = 0; page < pages; page++) {
    const data = await get(
      `/onchain/networks/solana/wallets/${wallet}/trades`,
      cursor ? `cursor=${encodeURIComponent(cursor)}` : ''
    );
    items.push(...(data?.data ?? []));
    cursor = data?.meta?.next_cursor || '';
    if (!cursor) break;
  }
  const trades = items.map(normalizeTrade).filter(Boolean);
  await attachSymbols(trades);
  return trades;
}

function normalizeTrade(item) {
  const a = item?.attributes ?? item;
  if (!a) return null;
  const side = a.kind === 'sell' ? 'sell' : 'buy';
  const fill = Number(side === 'buy' ? a.price_to_in_usd : a.price_from_in_usd);
  return {
    ts: a.block_timestamp,
    pool: a.pool_address ?? null,
    dex: a.pool_dex ?? 'unknown',
    side,
    tokenAddress: side === 'buy' ? a.to_token_address : a.from_token_address,
    token: null, // filled by attachSymbols()
    volumeUsd: Number(a.volume_in_usd || 0),
    fillPriceUsd: Number.isFinite(fill) ? fill : null,
    benchmarkPriceUsd: null, // filled by benchmarkTrades()
    anomalous: Boolean(a.is_anomalous),
    tx: a.tx_hash ?? null,
  };
}

async function attachSymbols(trades) {
  const addresses = [...new Set(trades.map((t) => t.tokenAddress).filter(Boolean))];
  const symbols = new Map();
  for (let i = 0; i < addresses.length; i += 25) {
    try {
      const data = await get(
        `/onchain/networks/solana/tokens/multi/${addresses.slice(i, i + 25).join(',')}`
      );
      for (const item of data?.data ?? []) {
        symbols.set(item.attributes.address, item.attributes.symbol);
      }
    } catch {
      // Symbols are display-only; short addresses are an honest fallback.
    }
  }
  for (const t of trades) {
    t.token =
      symbols.get(t.tokenAddress) ||
      (t.tokenAddress ? `${t.tokenAddress.slice(0, 4)}…${t.tokenAddress.slice(-4)}` : '?');
  }
}

// Benchmark = close of the last completed pool minute candle before the
// trade (pre-trade market price; the trade's own candle is never used,
// so a fill cannot grade itself). Candles are fetched per pool and side:
// token=base prices the pool's base token, token=quote the quote token,
// and meta says which address is which. A trade whose token matches
// neither, or with no completed candle within 5 minutes, stays unscored.
export async function benchmarkTrades(trades) {
  const byPool = new Map();
  for (const t of trades) {
    if (!t.pool || !t.ts || t.anomalous) continue;
    if (!byPool.has(t.pool)) byPool.set(t.pool, []);
    byPool.get(t.pool).push(t);
  }
  const entries = [...byPool.entries()];
  let next = 0;
  async function worker() {
    while (next < entries.length) {
      const [pool, poolTrades] = entries[next++];
      const sides = await fetchPoolCandles(pool, poolTrades);
      for (const t of poolTrades) {
        const candles =
          t.tokenAddress === sides.baseAddress
            ? sides.base
            : t.tokenAddress === sides.quoteAddress
              ? sides.quote
              : null;
        if (!candles) continue;
        const tsSec = Math.floor(new Date(t.ts).getTime() / 1000);
        let best = null;
        for (const [cTs, , , , close] of candles) {
          if (cTs + 60 <= tsSec && (best === null || cTs > best[0])) best = [cTs, close];
        }
        if (best && tsSec - (best[0] + 60) <= 300) t.benchmarkPriceUsd = best[1];
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, entries.length) }, worker));
  return trades;
}

async function fetchPoolCandles(pool, poolTrades) {
  const times = poolTrades.map((t) => Math.floor(new Date(t.ts).getTime() / 1000));
  const result = { baseAddress: null, quoteAddress: null, base: [], quote: [] };
  for (const side of ['base', 'quote']) {
    // Quote candles only when some trade actually trades the quote token.
    if (
      side === 'quote' &&
      !poolTrades.some((t) => t.tokenAddress === result.quoteAddress)
    ) {
      break;
    }
    let before = Math.max(...times) + 60;
    for (let call = 0; call < 4; call++) {
      let data;
      try {
        data = await get(
          `/onchain/networks/solana/pools/${pool}/ohlcv/minute`,
          `aggregate=1&limit=1000&token=${side}&before_timestamp=${before}`
        );
      } catch {
        break;
      }
      const candles = data?.data?.attributes?.ohlcv_list ?? [];
      result[side].push(...candles);
      if (side === 'base') {
        result.baseAddress = data?.meta?.base?.address ?? null;
        result.quoteAddress = data?.meta?.quote?.address ?? null;
      }
      if (!candles.length) break;
      const oldest = Math.min(...candles.map((c) => c[0]));
      if (oldest <= Math.min(...times) - 360) break;
      before = oldest;
    }
  }
  return result;
}
