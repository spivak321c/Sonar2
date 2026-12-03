// Sonar — CoinGecko client.
//
// Every call goes through the serverless proxy at /api/coingecko (see
// api/coingecko.ts) so the API key never reaches the browser. If that proxy
// is unreachable — e.g. running `npm run dev` without `vercel dev`, or no
// COINGECKO_API_KEY configured yet — every function here falls back to
// realistic fixture data so the app is fully usable end to end out of the
// box. The README explains both modes.

type RawResult = { data: any; demo: boolean };

async function call(path: string, params: Record<string, string> = {}): Promise<RawResult> {
  const qs = new URLSearchParams({ path, ...params }).toString();
  try {
    const res = await fetch(`/api/coingecko?${qs}`);
    if (!res.ok) return { data: null, demo: true };
    const data = await res.json();
    return { data, demo: false };
  } catch {
    return { data: null, demo: true };
  }
}

const NETWORK = 'solana';

// ---- Pre-swap token check -------------------------------------------------

export async function fetchTokenInfo(address: string) {
  // GET /onchain/networks/{network}/tokens/{address}/info
  // Token metadata + security signals (mint/freeze authority, GT score).
  return call(`onchain/networks/${NETWORK}/tokens/${address}/info`);
}

export async function fetchTokenPools(address: string) {
  // GET /onchain/networks/{network}/tokens/{address}/pools
  // Top liquidity pools for the token: reserve_in_usd, pool_created_at.
  return call(`onchain/networks/${NETWORK}/tokens/${address}/pools`);
}

export async function fetchTokenHolders(address: string) {
  // GET /onchain/networks/{network}/tokens/{address}/top_holders
  // Analyst-plan exclusive: top holder addresses and their share of supply.
  return call(`onchain/networks/${NETWORK}/tokens/${address}/top_holders`);
}

export async function fetchPoolTrades(poolAddress: string) {
  // GET /onchain/networks/{network}/pools/{pool_address}/trades
  // Recent trades for the token's top pool — used to gauge buy/sell pressure.
  return call(`onchain/networks/${NETWORK}/pools/${poolAddress}/trades`);
}

// ---- Weekly wallet digest --------------------------------------------------

export async function fetchWalletPnl(address: string) {
  // GET /onchain/networks/{network}/wallets/{address}/pnl
  return call(`onchain/networks/${NETWORK}/wallets/${address}/pnl`);
}

export async function fetchWalletTrades(address: string) {
  // GET /onchain/networks/{network}/wallets/{address}/trades
  return call(`onchain/networks/${NETWORK}/wallets/${address}/trades`);
}

export async function fetchSimplePrice(ids: string[]) {
  // GET /simple/price?ids=...&vs_currencies=usd&include_24hr_change=true
  return call('simple/price', {
    ids: ids.join(','),
    vs_currencies: 'usd',
    include_24hr_change: 'true',
  });
}
