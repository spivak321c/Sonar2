// Sonar — pre-swap verdict engine.
//
// Turns raw CoinGecko onchain data (token security, pools, holders, trades)
// into one plain-English verdict with reasons a newcomer can act on. Falls
// back to demo fixtures when the live calls are unavailable.

import {
  fetchTokenInfo,
  fetchTokenPools,
  fetchTokenHolders,
  fetchPoolTrades,
} from './coingecko';
import { DEMO_TOKEN_CHECKS } from './demoData';
import type { TokenCheckResult, VerdictLevel, VerdictReason } from './types';
import { formatUsd, formatAge } from './format';

function worst(levels: VerdictLevel[]): VerdictLevel {
  if (levels.includes('red')) return 'red';
  if (levels.includes('yellow')) return 'yellow';
  return 'green';
}

export async function checkToken(rawAddress: string): Promise<TokenCheckResult> {
  const address = rawAddress.trim();
  const key = address.toLowerCase();

  const [info, pools, holders] = await Promise.all([
    fetchTokenInfo(address),
    fetchTokenPools(address),
    fetchTokenHolders(address),
  ]);

  const anyDemo = info.demo || pools.demo || holders.demo;

  if (anyDemo) {
    const fixture = DEMO_TOKEN_CHECKS[key];
    if (fixture) return { ...fixture, demo: true };
    // Unknown address with no live data available — be upfront about it
    // rather than inventing a verdict.
    return {
      address,
      name: 'Unknown token',
      symbol: '?',
      priceUsd: null,
      mintAuthorityRevoked: null,
      freezeAuthorityRevoked: null,
      topPoolLiquidityUsd: null,
      topPoolAgeHours: null,
      top10HolderSharePct: null,
      buyVsSellRatio24h: null,
      verdict: 'yellow',
      reasons: [
        {
          level: 'yellow',
          text:
            "This is demo mode (no live CoinGecko key configured yet), and this address " +
            "isn't one of the two sample tokens. Try the sample addresses below, or add " +
            "your API key — see the README.",
        },
      ],
      demo: true,
    };
  }

  // ---- live parsing (defensive — CoinGecko's exact field names can shift
  // between endpoint versions, so every access is optional-chained) --------
  const attrs = info.data?.data?.attributes ?? {};
  const name: string = attrs.name ?? 'Unknown token';
  const symbol: string = attrs.symbol ?? '?';
  const priceUsd: number | null = attrs.price_usd ? Number(attrs.price_usd) : null;
  const mintAuthorityRevoked: boolean | null =
    attrs.mint_authority === null ? true : attrs.mint_authority ? false : null;
  const freezeAuthorityRevoked: boolean | null =
    attrs.freeze_authority === null ? true : attrs.freeze_authority ? false : null;

  const poolList: any[] = pools.data?.data ?? [];
  const topPool = poolList[0]?.attributes ?? {};
  const topPoolLiquidityUsd: number | null = topPool.reserve_in_usd
    ? Number(topPool.reserve_in_usd)
    : null;
  const topPoolAgeHours: number | null = topPool.pool_created_at
    ? (Date.now() - new Date(topPool.pool_created_at).getTime()) / 3_600_000
    : null;
  const topPoolAddress: string | undefined = poolList[0]?.attributes?.address;

  const holderList: any[] = holders.data?.data?.attributes?.holders ?? [];
  const top10HolderSharePct: number | null = holderList.length
    ? holderList.slice(0, 10).reduce((sum, h) => sum + Number(h.percentage ?? 0), 0)
    : null;

  let buyVsSellRatio24h: number | null = null;
  if (topPoolAddress) {
    const trades = await fetchPoolTrades(topPoolAddress);
    const tradeList: any[] = trades.data?.data ?? [];
    const buys = tradeList.filter((t) => t.attributes?.kind === 'buy').length;
    const sells = tradeList.filter((t) => t.attributes?.kind === 'sell').length;
    if (sells > 0) buyVsSellRatio24h = buys / sells;
    else if (buys > 0) buyVsSellRatio24h = Infinity;
  }

  const reasons: VerdictReason[] = [];

  if (mintAuthorityRevoked === false) {
    reasons.push({ level: 'red', text: "The creator can still mint new tokens at will — your share of supply can be diluted overnight." });
  } else if (mintAuthorityRevoked === true) {
    reasons.push({ level: 'green', text: "Mint authority is revoked — no one can create more supply." });
  }

  if (freezeAuthorityRevoked === false) {
    reasons.push({ level: 'red', text: "The creator can freeze token accounts, including yours, at any time." });
  } else if (freezeAuthorityRevoked === true) {
    reasons.push({ level: 'green', text: "Freeze authority is revoked — no one can lock your tokens." });
  }

  if (topPoolLiquidityUsd !== null) {
    if (topPoolLiquidityUsd < 10_000) {
      reasons.push({ level: 'red', text: `Its main pool holds just ${formatUsd(topPoolLiquidityUsd)} — even a small sell could crash the price.` });
    } else if (topPoolLiquidityUsd < 100_000) {
      reasons.push({ level: 'yellow', text: `Its main pool holds ${formatUsd(topPoolLiquidityUsd)} — thin enough that a large swap will move the price.` });
    } else {
      reasons.push({ level: 'green', text: `Its main pool holds ${formatUsd(topPoolLiquidityUsd, { compact: true })}, deep enough that a normal-size swap won't move the price much.` });
    }
  }

  if (topPoolAgeHours !== null) {
    if (topPoolAgeHours < 24) {
      reasons.push({ level: 'red', text: `That pool is only ${formatAge(topPoolAgeHours)} — there is almost no track record yet.` });
    } else if (topPoolAgeHours < 24 * 7) {
      reasons.push({ level: 'yellow', text: `That pool is ${formatAge(topPoolAgeHours)} — still very new.` });
    } else {
      reasons.push({ level: 'green', text: `That pool has been trading for ${formatAge(topPoolAgeHours)}.` });
    }
  }

  if (top10HolderSharePct !== null) {
    if (top10HolderSharePct > 50) {
      reasons.push({ level: 'red', text: `The top 10 wallets hold ${top10HolderSharePct.toFixed(0)}% of supply — a few wallets could sink the price at any time.` });
    } else if (top10HolderSharePct > 30) {
      reasons.push({ level: 'yellow', text: `The top 10 wallets hold ${top10HolderSharePct.toFixed(0)}% of supply — fairly concentrated.` });
    } else {
      reasons.push({ level: 'green', text: `The top 10 wallets hold ${top10HolderSharePct.toFixed(0)}% of supply — reasonably spread out.` });
    }
  }

  if (buyVsSellRatio24h !== null && Number.isFinite(buyVsSellRatio24h)) {
    if (buyVsSellRatio24h < 0.6) {
      reasons.push({ level: 'yellow', text: "More people have been selling than buying recently — sell pressure is building." });
    } else if (buyVsSellRatio24h > 1.5) {
      reasons.push({ level: 'green', text: "Buying has outpaced selling recently." });
    }
  }

  const verdict = reasons.length ? worst(reasons.map((r) => r.level)) : 'yellow';

  return {
    address,
    name,
    symbol,
    category: 'Solana Onchain Token',
    priceUsd,
    mintAuthorityRevoked,
    freezeAuthorityRevoked,
    topPoolLiquidityUsd,
    topPoolAgeHours,
    top10HolderSharePct,
    buyVsSellRatio24h: Number.isFinite(buyVsSellRatio24h) ? buyVsSellRatio24h : null,
    verdict,
    reasons,
    demo: false,
  };
}
