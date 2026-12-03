// Sonar — demo fixtures covering established, RWA, community, and high-risk Solana tokens.

import type { TokenCheckResult, WalletDigestResult } from './types';

export const SAMPLE_TOKENS = [
  {
    label: 'Jupiter (JUP)',
    tag: 'Established DeFi',
    address: 'JUPAG1Q6Z1BZ1JGJZMB1H1YQNWYST8BZ6EHXMHMW3RLX',
  },
  {
    label: 'Ondo Yield (USDY)',
    tag: 'Tokenized RWA',
    address: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
  },
  {
    label: 'Bonk (BONK)',
    tag: 'High-volume meme',
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  },
  {
    label: 'MoonPump (MPUMP)',
    tag: 'Unverified launch',
    address: 'F4KERu6Pr0jectxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  },
] as const;

export const SAMPLE_WALLETS = [
  {
    label: 'Balanced Portfolio',
    address: 'Demo1111111111111111111111111111111111111',
  },
  {
    label: 'Over-Concentrated Portfolio',
    address: 'Whale888888888888888888888888888888888888',
  },
] as const;

export const DEMO_TOKEN_CHECKS: Record<string, Omit<TokenCheckResult, 'demo'>> = {
  jupag1q6z1bz1jgjzmb1h1yqnwyst8bz6ehxmhmw3rlx: {
    address: 'JUPAG1Q6Z1BZ1JGJZMB1H1YQNWYST8BZ6EHXMHMW3RLX',
    name: 'Jupiter',
    symbol: 'JUP',
    category: 'Solana DeFi Infrastructure',
    priceUsd: 0.86,
    mintAuthorityRevoked: true,
    freezeAuthorityRevoked: true,
    topPoolLiquidityUsd: 18_400_000,
    topPoolAgeHours: 14_200,
    top10HolderSharePct: 22.5,
    buyVsSellRatio24h: 1.08,
    verdict: 'green',
    reasons: [
      {
        level: 'green',
        text: "Mint and freeze authority are both revoked — the team can't create new supply or lock your tokens.",
      },
      {
        level: 'green',
        text: "Its main pool holds $18.4M in liquidity, deep enough that a normal swap won't move the price.",
      },
      {
        level: 'green',
        text: 'That pool has been trading for over a year and a half with consistent volume.',
      },
      {
        level: 'green',
        text: 'The top 10 wallets hold 22.5% of circulating supply — reasonably distributed.',
      },
    ],
  },
  a1klobrkbde8ty9qtnqutq3c2ortoc3u7twggz7seto6: {
    address: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
    name: 'Ondo US Dollar Yield',
    symbol: 'USDY',
    category: 'Tokenized Treasury RWA',
    priceUsd: 1.07,
    mintAuthorityRevoked: false,
    freezeAuthorityRevoked: false,
    topPoolLiquidityUsd: 4_850_000,
    topPoolAgeHours: 9_600,
    top10HolderSharePct: 38.2,
    buyVsSellRatio24h: 1.24,
    verdict: 'yellow',
    reasons: [
      {
        level: 'yellow',
        text: 'Mint and freeze controls remain active by design for regulated RWA compliance — verify issuer custody terms before holding large size.',
      },
      {
        level: 'green',
        text: 'Main Solana pool holds $4.9M in liquidity and has traded for over 13 months.',
      },
      {
        level: 'yellow',
        text: 'Top 10 wallets hold 38.2% of onchain supply, typical for institutional yield wrappers.',
      },
      {
        level: 'green',
        text: 'Steady net buying (1.24 buy-to-sell ratio) over the last 24 hours.',
      },
    ],
  },
  dezxaz8z7pnrnrjjz3wxborgixca6xjnb7yab1ppb263: {
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    name: 'Bonk',
    symbol: 'BONK',
    category: 'Community Meme Token',
    priceUsd: 0.000028,
    mintAuthorityRevoked: true,
    freezeAuthorityRevoked: true,
    topPoolLiquidityUsd: 6_200_000,
    topPoolAgeHours: 19_500,
    top10HolderSharePct: 26.8,
    buyVsSellRatio24h: 0.56,
    verdict: 'yellow',
    reasons: [
      {
        level: 'green',
        text: 'Mint and freeze authority are both revoked and the main pool has $6.2M in liquidity.',
      },
      {
        level: 'green',
        text: 'Established pool age — trading on Solana for over two years.',
      },
      {
        level: 'yellow',
        text: 'More sellers than buyers in the last 24 hours (0.56 buy/sell ratio) — short-term momentum is leaning downward.',
      },
    ],
  },
  f4keru6pr0jectxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx: {
    address: 'F4KERu6Pr0jectxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    name: 'MoonPump',
    symbol: 'MPUMP',
    category: 'New Micro-Cap Pool',
    priceUsd: 0.000041,
    mintAuthorityRevoked: false,
    freezeAuthorityRevoked: false,
    topPoolLiquidityUsd: 3_200,
    topPoolAgeHours: 6,
    top10HolderSharePct: 71.4,
    buyVsSellRatio24h: 0.41,
    verdict: 'red',
    reasons: [
      {
        level: 'red',
        text: 'The creator can still mint new tokens at will — your share of supply can be diluted overnight.',
      },
      {
        level: 'red',
        text: 'The creator can freeze token accounts, including yours, at any time.',
      },
      {
        level: 'red',
        text: 'Its only pool holds just $3,200 — even a small sell could crash the price.',
      },
      {
        level: 'red',
        text: 'That pool is only 6 hours old with almost no trading track record.',
      },
      {
        level: 'red',
        text: 'The top 10 wallets hold 71.4% of supply — a few insiders could sink the price at any time.',
      },
      {
        level: 'yellow',
        text: 'Roughly 2.4 sells for every buy over the last 24 hours — exit pressure is building.',
      },
    ],
  },
};

export const DEMO_WALLET_DIGESTS: Record<string, Omit<WalletDigestResult, 'demo'>> = {
  demo1111111111111111111111111111111111111: {
    address: 'Demo1111111111111111111111111111111111111',
    totalValueUsd: 4_820.37,
    valueChangeWeekUsd: 312.5,
    valueChangeWeekPct: 6.9,
    realizedPnlWeekUsd: 48.2,
    unrealizedPnlUsd: 891.4,
    biggestMover: {
      symbol: 'JUP',
      name: 'Jupiter',
      valueUsd: 1_240.1,
      change24hPct: 14.2,
      category: 'DeFi',
    },
    tradeCountWeek: 5,
    holdings: [
      { symbol: 'SOL', name: 'Solana', valueUsd: 2_210.0, change24hPct: 3.1, category: 'Core' },
      { symbol: 'USDC', name: 'USD Coin', valueUsd: 1_370.27, change24hPct: 0.0, category: 'Stablecoin' },
      { symbol: 'JUP', name: 'Jupiter', valueUsd: 1_240.1, change24hPct: 14.2, category: 'DeFi' },
    ],
    note:
      'Your wallet is worth $4,820.37 today, up $312.50 (6.9%) over the last week. ' +
      'Jupiter (JUP) was the biggest mover, up 14.2% in the last day and now 25.7% of your portfolio. ' +
      'You made 5 trades this week, banking $48.20 in realized gains, and you are sitting on $891.40 in unrealized gains across your current holdings.',
  },
  whale888888888888888888888888888888888888: {
    address: 'Whale888888888888888888888888888888888888',
    totalValueUsd: 12_450.0,
    valueChangeWeekUsd: -640.8,
    valueChangeWeekPct: -4.9,
    realizedPnlWeekUsd: -115.0,
    unrealizedPnlUsd: 1_420.5,
    biggestMover: {
      symbol: 'BONK',
      name: 'Bonk',
      valueUsd: 6_474.0,
      change24hPct: -11.4,
      category: 'Long Tail',
    },
    tradeCountWeek: 11,
    holdings: [
      { symbol: 'BONK', name: 'Bonk', valueUsd: 6_474.0, change24hPct: -11.4, category: 'Long Tail' },
      { symbol: 'SOL', name: 'Solana', valueUsd: 4_120.0, change24hPct: 2.4, category: 'Core' },
      { symbol: 'USDY', name: 'Ondo US Dollar Yield', valueUsd: 1_400.0, change24hPct: 0.1, category: 'RWA' },
      { symbol: 'USDC', name: 'USD Coin', valueUsd: 456.0, change24hPct: 0.0, category: 'Stablecoin' },
    ],
    note:
      'Your wallet is worth $12,450.00 today, down $640.80 (-4.9%) over the last week. ' +
      'Bonk (BONK) drove most of the drop, down 11.4% in the last 24 hours while representing 52.0% of your total portfolio. ' +
      'You executed 11 trades this week with $115.00 in realized losses, though you still hold $1,420.50 in unrealized gains overall.',
  },
};
