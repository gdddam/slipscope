import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { analyze } from './src/analyze.js';
import { walletTrades, benchmarkTrades, hasLiveAccess } from './src/coingecko.js';
import { sampleTrades, demoWallet } from './src/sample.js';

const PORT = process.env.PORT || 4173;
const SOLANA_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

async function solBalance(wallet) {
  // Solana mainnet RPC — read-only balance check, no signing.
  try {
    const res = await fetch('https://api.mainnet-beta.solana.com', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [wallet] }),
    });
    const data = await res.json();
    return data?.result?.value != null ? data.result.value / 1e9 : null;
  } catch {
    return null;
  }
}

// Exported for Vercel serverless (api/index.js re-exports this);
// `node server.js` still runs it as a plain HTTP server locally.
export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const json = (code, obj) => {
    res.writeHead(code, { 'content-type': 'application/json' });
    res.end(JSON.stringify(obj));
  };
  try {
    if (url.pathname === '/healthz' || url.pathname === '/api/healthz') {
      return json(200, { ok: true, live: hasLiveAccess() });
    }
    if (url.pathname === '/api/demo') {
      return json(200, { demo: true, wallet: demoWallet, ...analyze(sampleTrades) });
    }
    if (url.pathname === '/api/report') {
      const wallet = url.searchParams.get('wallet') || '';
      if (!SOLANA_ADDR.test(wallet)) return json(400, { error: 'Invalid Solana wallet address' });
      if (!hasLiveAccess()) {
        return json(503, {
          error: 'Live audits need COINGECKO_API_KEY (CoinGecko Analyst). Demo mode works without it.',
        });
      }
      const [trades, balance] = await Promise.all([walletTrades(wallet), solBalance(wallet)]);
      await benchmarkTrades(trades);
      return json(200, { demo: false, wallet, solBalance: balance, ...analyze(trades) });
    }
    // Static: only the dashboard, no directory traversal.
    if (url.pathname !== '/' && url.pathname !== '/index.html') {
      return json(404, { error: 'Not found' });
    }
    const body = await readFile(new URL('public/index.html', import.meta.url));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(body);
  } catch (err) {
    json(500, { error: String(err.message || err) });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createServer(handler).listen(PORT, () =>
    console.log(`SlipScope on http://localhost:${PORT}`)
  );
}
