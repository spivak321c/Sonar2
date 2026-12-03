// Sonar — beginner-friendly demo fixtures covering everyday, savings, meme, and scam-risk coins.

import type { TokenCheckResult, WalletDigestResult } from './types';

export const SAMPLE_TOKENS = [
  {
    label: 'Jupiter (JUP)',
    hint: 'Popular everyday app coin',
    address: 'JUPAG1Q6Z1BZ1JGJZMB1H1YQNWYST8BZ6EHXMHMW3RLX',
  },
  {
    label: 'Ondo Dollars (USDY)',
    hint: 'Digital dollar savings',
    address: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
  },
  {
    label: 'Bonk (BONK)',
    hint: 'Well-known meme coin',
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  },
  {
    label: 'MoonPump (MPUMP)',
    hint: 'Brand-new risky coin',
    address: 'F4KERu6Pr0jectxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  },
] as const;

export const SAMPLE_WALLETS = [
  {
    label: 'Everyday starter wallet',
    address: 'Demo1111111111111111111111111111111111111',
  },
  {
    label: 'Meme-heavy wallet',
    address: 'Whale888888888888888888888888888888888888',
  },
] as const;

export const DEMO_TOKEN_CHECKS: Record<string, Omit<TokenCheckResult, 'demo'>> = {
  jupag1q6z1bz1jgjzmb1h1yqnwyst8bz6ehxmhmw3rlx: {
    address: 'JUPAG1Q6Z1BZ1JGJZMB1H1YQNWYST8BZ6EHXMHMW3RLX',
    name: 'Jupiter',
    symbol: 'JUP',
    plainSummary: 'The main coin behind Solana’s most widely used swap app.',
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
        question: 'Can the creator print surprise coins or freeze yours?',
        text: 'No. Both locks are permanently turned off—nobody can print extra supply or trap your coins.',
        technicalDetail: 'Mint authority revoked · Freeze authority revoked',
      },
      {
        level: 'green',
        question: 'Can you easily cash back out to dollars?',
        text: 'Yes. There is $18.4M waiting in the main exchange pool, so swapping $50 or $500 won’t move the price.',
        technicalDetail: 'Top pool liquidity: $18.4M USD',
      },
      {
        level: 'green',
        question: 'Has it survived the first-week scam window?',
        text: 'Yes. It has been actively trading on Solana for well over a year.',
        technicalDetail: 'Pool age: ~1.6 years',
      },
      {
        level: 'green',
        question: 'Do a few insiders own most of it?',
        text: 'No. The 10 biggest wallets hold 22.5% combined, which is healthy for an established coin.',
        technicalDetail: 'Top 10 holder concentration: 22.5%',
      },
    ],
  },
  a1klobrkbde8ty9qtnqutq3c2ortoc3u7twggz7seto6: {
    address: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
    name: 'Ondo US Dollar Yield',
    symbol: 'USDY',
    plainSummary: 'A digital dollar coin backed by US Treasury bills that slowly earns interest.',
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
        question: 'Can the creator print or freeze coins?',
        text: 'Yes—because this is a regulated bank-backed dollar product, the company keeps admin controls like a traditional bank account.',
        technicalDetail: 'Active mint & freeze authority (regulated RWA issuer)',
      },
      {
        level: 'green',
        question: 'Can you easily cash back out?',
        text: 'Yes. Nearly $4.9M is available in its Solana pool and it has been live for over a year.',
        technicalDetail: 'Top pool liquidity: $4.85M · Age: ~13 months',
      },
      {
        level: 'yellow',
        question: 'Who holds most of the supply?',
        text: 'The top 10 wallets hold 38.2%, mostly large savings accounts and institutional treasuries.',
        technicalDetail: 'Top 10 holder concentration: 38.2%',
      },
    ],
  },
  dezxaz8z7pnrnrjjz3wxborgixca6xjnb7yab1ppb263: {
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    name: 'Bonk',
    symbol: 'BONK',
    plainSummary: 'Solana’s oldest dog meme coin—real community, but prices swing fast.',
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
        question: 'Is the contract safe from creator tricks?',
        text: 'Yes. Creator print and freeze switches are permanently disabled, and $6.2M sits in the pool.',
        technicalDetail: 'Mint & freeze revoked · $6.2M liquidity · >2 years old',
      },
      {
        level: 'yellow',
        question: 'What is the crowd doing today?',
        text: 'More people have been cashing out than buying in the last 24 hours—expect bumpy price drops.',
        technicalDetail: '24h buy/sell ratio: 0.56x',
      },
    ],
  },
  f4keru6pr0jectxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx: {
    address: 'F4KERu6Pr0jectxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    name: 'MoonPump',
    symbol: 'MPUMP',
    plainSummary: 'A brand-new unknown coin showing classic rug-pull warning signs.',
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
        question: 'Can the creator print surprise coins?',
        text: 'Yes. The creator can print millions of free coins anytime and dump them, making yours worthless.',
        technicalDetail: 'Mint authority: ACTIVE',
      },
      {
        level: 'red',
        question: 'Can they lock you from selling?',
        text: 'Yes. They kept a master freeze switch that can block your wallet from cashing out.',
        technicalDetail: 'Freeze authority: ACTIVE',
      },
      {
        level: 'red',
        question: 'Is there enough cash to sell back out?',
        text: 'No. There is only $3,200 in the whole pool—even a tiny sell order will crash the price.',
        technicalDetail: 'Top pool liquidity: $3,200 USD',
      },
      {
        level: 'red',
        question: 'Has it lasted past day one?',
        text: 'No. This pool was created 6 hours ago. Most rug pulls happen in the first 24 hours.',
        technicalDetail: 'Pool age: 6 hours',
      },
      {
        level: 'red',
        question: 'Who owns the coins right now?',
        text: 'Just 10 wallets control 71.4% of all coins. If they sell, the price drops near zero.',
        technicalDetail: 'Top 10 holder share: 71.4%',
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
      bucket: 'core',
      plainDescription: 'Popular Solana swap app coin',
    },
    tradeCountWeek: 5,
    holdings: [
      {
        symbol: 'SOL',
        name: 'Solana',
        valueUsd: 2_210.0,
        change24hPct: 3.1,
        bucket: 'core',
        plainDescription: 'Main Solana coin (used for tiny network fees too)',
      },
      {
        symbol: 'USDC',
        name: 'Digital Dollars (USDC)',
        valueUsd: 1_370.27,
        change24hPct: 0.0,
        bucket: 'cash',
        plainDescription: 'Always worth $1.00 — safe place to park cash',
      },
      {
        symbol: 'JUP',
        name: 'Jupiter',
        valueUsd: 1_240.1,
        change24hPct: 14.2,
        bucket: 'core',
        plainDescription: 'Popular Solana swap app coin',
      },
    ],
    note:
      'Your wallet is at $4,820.37 today, up $312.50 (+6.9%) from last Sunday. ' +
      'Most of that boost came from Jupiter (JUP), which rose 14.2% yesterday. ' +
      'You still have $1,370.27 safely parked in digital dollars (USDC) that does not swing up or down, and zero high-risk meme coins.',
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
      bucket: 'wildcard',
      plainDescription: 'Fast-moving dog meme coin',
    },
    tradeCountWeek: 11,
    holdings: [
      {
        symbol: 'BONK',
        name: 'Bonk',
        valueUsd: 6_474.0,
        change24hPct: -11.4,
        bucket: 'wildcard',
        plainDescription: 'Fast-moving dog meme coin',
      },
      {
        symbol: 'SOL',
        name: 'Solana',
        valueUsd: 4_120.0,
        change24hPct: 2.4,
        bucket: 'core',
        plainDescription: 'Main Solana coin',
      },
      {
        symbol: 'USDY',
        name: 'Ondo Savings Dollars',
        valueUsd: 1_400.0,
        change24hPct: 0.1,
        bucket: 'cash',
        plainDescription: 'Digital dollar savings backed by US Treasuries',
      },
      {
        symbol: 'USDC',
        name: 'Digital Dollars (USDC)',
        valueUsd: 456.0,
        change24hPct: 0.0,
        bucket: 'cash',
        plainDescription: 'Always worth $1.00 — safe spending cash',
      },
    ],
    note:
      'Your wallet is at $12,450.00 today, down $640.80 (-4.9%) this week. ' +
      'That drop happened because over half your wallet (52%) is sitting in one meme coin (Bonk), which fell 11.4% yesterday. ' +
      'You have $1,856.00 in digital dollars for spending or emergencies, and moving a slice of Bonk into dollars would calm those daily swings.',
  },
};
