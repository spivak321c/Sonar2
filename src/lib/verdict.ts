// Sonar — plain-English scam & safety translator for Solana coins.
// Turns CoinGecko onchain signals into simple Yes/No safety answers any beginner understands.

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
    return {
      address,
      name: 'Unknown coin',
      symbol: '?',
      plainSummary: 'We could not look up this custom address in offline demo mode.',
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
          question: 'Why are details unavailable?',
          text:
            'Sonar is running with sample data right now (no COINGECKO_API_KEY configured on the server yet). Try one of the sample coins below, or add your key in Settings > Secrets.',
        },
      ],
      demo: true,
    };
  }

  const attrs = info.data?.data?.attributes ?? {};
  const name: string = attrs.name ?? 'Unknown coin';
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
    reasons.push({
      level: 'red',
      question: 'Can the creator print surprise coins?',
      text: 'Yes. The creator can print unlimited new coins anytime and make yours worthless.',
      technicalDetail: 'Mint authority: ACTIVE',
    });
  } else if (mintAuthorityRevoked === true) {
    reasons.push({
      level: 'green',
      question: 'Can the creator print surprise coins?',
      text: 'No. Nobody can print more coins out of thin air.',
      technicalDetail: 'Mint authority: revoked',
    });
  }

  if (freezeAuthorityRevoked === false) {
    reasons.push({
      level: 'red',
      question: 'Can they lock you from selling?',
      text: 'Yes. The creator kept a master freeze switch that can block your wallet from cashing out.',
      technicalDetail: 'Freeze authority: ACTIVE',
    });
  } else if (freezeAuthorityRevoked === true) {
    reasons.push({
      level: 'green',
      question: 'Can they lock you from selling?',
      text: 'No. Nobody has a switch to freeze your wallet.',
      technicalDetail: 'Freeze authority: revoked',
    });
  }

  if (topPoolLiquidityUsd !== null) {
    if (topPoolLiquidityUsd < 10_000) {
      reasons.push({
        level: 'red',
        question: 'Can you easily cash back out to dollars?',
        text: `No. There is only ${formatUsd(topPoolLiquidityUsd)} in the exchange pool—even a small sell could crash the price.`,
        technicalDetail: `Top pool liquidity: ${formatUsd(topPoolLiquidityUsd)}`,
      });
    } else if (topPoolLiquidityUsd < 100_000) {
      reasons.push({
        level: 'yellow',
        question: 'Can you easily cash back out to dollars?',
        text: `Be careful. The pool only holds ${formatUsd(topPoolLiquidityUsd)}, so big trades could shift the price.`,
        technicalDetail: `Top pool liquidity: ${formatUsd(topPoolLiquidityUsd)}`,
      });
    } else {
      reasons.push({
        level: 'green',
        question: 'Can you easily cash back out to dollars?',
        text: `Yes. There is ${formatUsd(topPoolLiquidityUsd, { compact: true })} in the main pool, plenty for everyday swaps.`,
        technicalDetail: `Top pool liquidity: ${formatUsd(topPoolLiquidityUsd, { compact: true })}`,
      });
    }
  }

  if (topPoolAgeHours !== null) {
    if (topPoolAgeHours < 24) {
      reasons.push({
        level: 'red',
        question: 'Has it survived the first-week scam window?',
        text: `No. This pool is only ${formatAge(topPoolAgeHours)}—most scams happen in the first 24 hours.`,
        technicalDetail: `Pool age: ${formatAge(topPoolAgeHours)}`,
      });
    } else if (topPoolAgeHours < 24 * 7) {
      reasons.push({
        level: 'yellow',
        question: 'Has it survived the first-week scam window?',
        text: `Not yet. It is only ${formatAge(topPoolAgeHours)}, so it is still very new.`,
        technicalDetail: `Pool age: ${formatAge(topPoolAgeHours)}`,
      });
    } else {
      reasons.push({
        level: 'green',
        question: 'Has it survived the first-week scam window?',
        text: `Yes. It has been trading on Solana for ${formatAge(topPoolAgeHours)}.`,
        technicalDetail: `Pool age: ${formatAge(topPoolAgeHours)}`,
      });
    }
  }

  if (top10HolderSharePct !== null) {
    if (top10HolderSharePct > 50) {
      reasons.push({
        level: 'red',
        question: 'Do a few insiders own most of it?',
        text: `Yes. Just 10 wallets own ${top10HolderSharePct.toFixed(0)}% of the coins—if they sell, the price crashes.`,
        technicalDetail: `Top 10 holder share: ${top10HolderSharePct.toFixed(1)}%`,
      });
    } else if (top10HolderSharePct > 30) {
      reasons.push({
        level: 'yellow',
        question: 'Do a few insiders own most of it?',
        text: `Somewhat. The top 10 wallets hold ${top10HolderSharePct.toFixed(0)}% of supply.`,
        technicalDetail: `Top 10 holder share: ${top10HolderSharePct.toFixed(1)}%`,
      });
    } else {
      reasons.push({
        level: 'green',
        question: 'Do a few insiders own most of it?',
        text: `No. The top 10 wallets hold ${top10HolderSharePct.toFixed(0)}%, which is fairly spread out.`,
        technicalDetail: `Top 10 holder share: ${top10HolderSharePct.toFixed(1)}%`,
      });
    }
  }

  if (buyVsSellRatio24h !== null && Number.isFinite(buyVsSellRatio24h)) {
    if (buyVsSellRatio24h < 0.6) {
      reasons.push({
        level: 'yellow',
        question: 'What is the crowd doing today?',
        text: 'More people are cashing out than buying right now—expect bumpy price drops.',
        technicalDetail: `24h buy/sell ratio: ${buyVsSellRatio24h.toFixed(2)}x`,
      });
    } else if (buyVsSellRatio24h > 1.5) {
      reasons.push({
        level: 'green',
        question: 'What is the crowd doing today?',
        text: 'More people are buying than selling over the last 24 hours.',
        technicalDetail: `24h buy/sell ratio: ${buyVsSellRatio24h.toFixed(2)}x`,
      });
    }
  }

  const verdict = reasons.length ? worst(reasons.map((r) => r.level)) : 'yellow';

  return {
    address,
    name,
    symbol,
    plainSummary: 'Live Solana token checked directly via CoinGecko onchain data.',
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
