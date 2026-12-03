// Sonar — plain-English weekly money note & bucket classification.

import { fetchSimplePrice, fetchWalletPnl, fetchWalletTrades } from './coingecko';
import { DEMO_WALLET_DIGESTS } from './demoData';
import type { MoneyBucket, WalletDigestResult, WalletHolding } from './types';
import { formatUsd, formatPct } from './format';

export interface MarketPulseItem {
  id: string;
  symbol: string;
  label: string;
  priceUsd: number;
  change24hPct: number;
}

const DEMO_MARKET_PULSE: MarketPulseItem[] = [
  { id: 'solana', symbol: 'SOL', label: 'Solana', priceUsd: 192.4, change24hPct: 3.1 },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', label: 'Jupiter', priceUsd: 0.86, change24hPct: 14.2 },
  { id: 'bonk', symbol: 'BONK', label: 'Bonk', priceUsd: 0.000028, change24hPct: -11.4 },
  { id: 'ondo-us-dollar-yield', symbol: 'USDY', label: 'Ondo Dollars', priceUsd: 1.07, change24hPct: 0.1 },
];

export function classifyBucket(symbol: string): MoneyBucket {
  const s = symbol.toUpperCase();
  if (['USDC', 'USDT', 'USDY', 'PYUSD', 'USDS'].includes(s)) return 'cash';
  if (['SOL', 'WSOL', 'JUP', 'JTO', 'PYTH', 'RAY', 'MSOL', 'JITOSOL'].includes(s)) return 'core';
  return 'wildcard';
}

export async function fetchMarketPulse(): Promise<{ items: MarketPulseItem[]; demo: boolean }> {
  const res = await fetchSimplePrice([
    'solana',
    'jupiter-exchange-solana',
    'bonk',
    'ondo-us-dollar-yield',
  ]);
  if (res.demo || !res.data) {
    return { items: DEMO_MARKET_PULSE, demo: true };
  }
  const map: Array<{ id: string; symbol: string; label: string }> = [
    { id: 'solana', symbol: 'SOL', label: 'Solana' },
    { id: 'jupiter-exchange-solana', symbol: 'JUP', label: 'Jupiter' },
    { id: 'bonk', symbol: 'BONK', label: 'Bonk' },
    { id: 'ondo-us-dollar-yield', symbol: 'USDY', label: 'Ondo Dollars' },
  ];
  const items: MarketPulseItem[] = map
    .filter((m) => res.data[m.id]?.usd !== undefined)
    .map((m) => ({
      id: m.id,
      symbol: m.symbol,
      label: m.label,
      priceUsd: Number(res.data[m.id].usd),
      change24hPct: Number(res.data[m.id].usd_24h_change ?? 0),
    }));
  return items.length ? { items, demo: false } : { items: DEMO_MARKET_PULSE, demo: true };
}

function buildFriendlyNote(d: Omit<WalletDigestResult, 'note' | 'demo'>): string {
  const direction = d.valueChangeWeekUsd >= 0 ? 'up' : 'down';
  const sentences: string[] = [];

  sentences.push(
    `Your wallet is at ${formatUsd(d.totalValueUsd)} today, ${direction} ` +
      `${formatUsd(Math.abs(d.valueChangeWeekUsd))} (${formatPct(Math.abs(d.valueChangeWeekPct))}) from last Sunday.`
  );

  if (d.biggestMover) {
    const moveDir = d.biggestMover.change24hPct >= 0 ? 'rose' : 'dropped';
    sentences.push(
      `Most of the movement came from ${d.biggestMover.name} (${d.biggestMover.symbol}), which ${moveDir} ` +
        `${formatPct(Math.abs(d.biggestMover.change24hPct))} in the last day.`
    );
  }

  const cashTotal = d.holdings
    .filter((h) => (h.bucket ?? classifyBucket(h.symbol)) === 'cash')
    .reduce((sum, h) => sum + h.valueUsd, 0);

  if (cashTotal > 0) {
    sentences.push(
      `You have ${formatUsd(cashTotal)} safely parked in digital dollars that don't swing up and down.`
    );
  }

  if (d.tradeCountWeek > 0) {
    sentences.push(
      `You made ${d.tradeCountWeek} swap${d.tradeCountWeek === 1 ? '' : 's'} this week.`
    );
  } else {
    sentences.push("You didn't make any swaps this week.");
  }

  return sentences.join(' ');
}

export async function buildWeeklyDigest(rawAddress: string): Promise<WalletDigestResult> {
  const address = rawAddress.trim();
  const key = address.toLowerCase();

  const [pnl, trades] = await Promise.all([fetchWalletPnl(address), fetchWalletTrades(address)]);
  const anyDemo = pnl.demo || trades.demo;

  if (anyDemo) {
    const fixture = DEMO_WALLET_DIGESTS[key];
    if (fixture) return { ...fixture, demo: true };
    return {
      address,
      totalValueUsd: 0,
      valueChangeWeekUsd: 0,
      valueChangeWeekPct: 0,
      realizedPnlWeekUsd: 0,
      unrealizedPnlUsd: 0,
      biggestMover: null,
      tradeCountWeek: 0,
      holdings: [],
      note:
        "Sonar is running with sample wallets right now (no COINGECKO_API_KEY configured on the server yet). Pick one of the sample wallets below to explore, or add your CoinGecko key in Settings > Secrets.",
      demo: true,
    };
  }

  const attrs = pnl.data?.data?.attributes ?? {};
  const totalValueUsd = Number(attrs.total_value_usd ?? 0);
  const valueChangeWeekUsd = Number(attrs.value_change_7d_usd ?? 0);
  const valueChangeWeekPct = Number(attrs.value_change_7d_pct ?? 0);
  const realizedPnlWeekUsd = Number(attrs.realized_pnl_7d_usd ?? 0);
  const unrealizedPnlUsd = Number(attrs.unrealized_pnl_usd ?? 0);

  const holdingsRaw: any[] = attrs.holdings ?? [];
  const holdings: WalletHolding[] = holdingsRaw.map((h) => {
    const symbol = h.symbol ?? '?';
    return {
      symbol,
      name: h.name ?? symbol,
      valueUsd: Number(h.value_usd ?? 0),
      change24hPct: Number(h.price_change_24h_pct ?? 0),
      bucket: classifyBucket(symbol),
    };
  });

  const biggestMover =
    holdings.length > 0
      ? holdings.reduce((a, b) => (Math.abs(b.change24hPct) > Math.abs(a.change24hPct) ? b : a))
      : null;

  const tradeList: any[] = trades.data?.data ?? [];
  const tradeCountWeek = tradeList.length;

  const result: Omit<WalletDigestResult, 'note' | 'demo'> = {
    address,
    totalValueUsd,
    valueChangeWeekUsd,
    valueChangeWeekPct,
    realizedPnlWeekUsd,
    unrealizedPnlUsd,
    biggestMover,
    tradeCountWeek,
    holdings,
  };

  return { ...result, note: buildFriendlyNote(result), demo: false };
}
