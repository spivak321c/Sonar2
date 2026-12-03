// Sonar — weekly wallet digest builder.
//
// Combines wallet PnL + trade history + live prices into one short,
// plain-English note. Falls back to a demo fixture when live data is
// unavailable.

import { fetchSimplePrice, fetchWalletPnl, fetchWalletTrades } from './coingecko';
import { DEMO_WALLET_DIGESTS } from './demoData';
import type { WalletDigestResult, WalletHolding } from './types';
import { formatUsd, formatPct } from './format';

export interface MarketPulseItem {
  id: string;
  symbol: string;
  priceUsd: number;
  change24hPct: number;
}

const DEMO_MARKET_PULSE: MarketPulseItem[] = [
  { id: 'solana', symbol: 'SOL', priceUsd: 192.4, change24hPct: 3.1 },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', priceUsd: 0.86, change24hPct: 14.2 },
  { id: 'bonk', symbol: 'BONK', priceUsd: 0.000028, change24hPct: -11.4 },
  { id: 'ondo-us-dollar-yield', symbol: 'USDY', priceUsd: 1.07, change24hPct: 0.1 },
];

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
  const map: Array<{ id: string; symbol: string }> = [
    { id: 'solana', symbol: 'SOL' },
    { id: 'jupiter-exchange-solana', symbol: 'JUP' },
    { id: 'bonk', symbol: 'BONK' },
    { id: 'ondo-us-dollar-yield', symbol: 'USDY' },
  ];
  const items: MarketPulseItem[] = map
    .filter((m) => res.data[m.id]?.usd !== undefined)
    .map((m) => ({
      id: m.id,
      symbol: m.symbol,
      priceUsd: Number(res.data[m.id].usd),
      change24hPct: Number(res.data[m.id].usd_24h_change ?? 0),
    }));
  return items.length ? { items, demo: false } : { items: DEMO_MARKET_PULSE, demo: true };
}

function buildNote(d: Omit<WalletDigestResult, 'note' | 'demo'>): string {
  const direction = d.valueChangeWeekUsd >= 0 ? 'up' : 'down';
  const sentences: string[] = [];

  sentences.push(
    `Your wallet is worth ${formatUsd(d.totalValueUsd)} today, ${direction} ` +
      `${formatUsd(Math.abs(d.valueChangeWeekUsd))} (${formatPct(Math.abs(d.valueChangeWeekPct))}) over the last week.`
  );

  if (d.biggestMover) {
    const moveDir = d.biggestMover.change24hPct >= 0 ? 'up' : 'down';
    sentences.push(
      `${d.biggestMover.name} (${d.biggestMover.symbol}) was the biggest mover, ${moveDir} ` +
        `${formatPct(Math.abs(d.biggestMover.change24hPct))} in the last day.`
    );
  }

  if (d.tradeCountWeek > 0) {
    sentences.push(
      `You made ${d.tradeCountWeek} trade${d.tradeCountWeek === 1 ? '' : 's'} this week, banking ` +
        `${formatUsd(d.realizedPnlWeekUsd)} in realized ${d.realizedPnlWeekUsd >= 0 ? 'gains' : 'losses'}.`
    );
  } else {
    sentences.push("You didn't make any trades this week.");
  }

  sentences.push(
    `You're sitting on ${formatUsd(Math.abs(d.unrealizedPnlUsd))} in unrealized ` +
      `${d.unrealizedPnlUsd >= 0 ? 'gains' : 'losses'} across your current holdings.`
  );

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
        "Running in demo mode (no COINGECKO_API_KEY configured on the server yet), and this address isn't " +
        'one of the sample wallets. Try a sample wallet or configure COINGECKO_API_KEY on the server.',
      demo: true,
    };
  }

  // ---- live parsing (defensive) ------------------------------------------
  const attrs = pnl.data?.data?.attributes ?? {};
  const totalValueUsd = Number(attrs.total_value_usd ?? 0);
  const valueChangeWeekUsd = Number(attrs.value_change_7d_usd ?? 0);
  const valueChangeWeekPct = Number(attrs.value_change_7d_pct ?? 0);
  const realizedPnlWeekUsd = Number(attrs.realized_pnl_7d_usd ?? 0);
  const unrealizedPnlUsd = Number(attrs.unrealized_pnl_usd ?? 0);

  const holdingsRaw: any[] = attrs.holdings ?? [];
  const holdings: WalletHolding[] = holdingsRaw.map((h) => ({
    symbol: h.symbol ?? '?',
    name: h.name ?? h.symbol ?? 'Unknown',
    valueUsd: Number(h.value_usd ?? 0),
    change24hPct: Number(h.price_change_24h_pct ?? 0),
  }));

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

  return { ...result, note: buildNote(result), demo: false };
}
