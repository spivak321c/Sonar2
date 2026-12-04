import type { TokenCheckResult } from './types';

export type WatchSeverity = 'critical' | 'warning' | 'info';
export type WatchHealth = 'healthy' | 'warning' | 'critical';

export interface WatchEvent {
  id: string;
  tokenAddress: string;
  tokenName: string;
  symbol: string;
  severity: WatchSeverity;
  title: string;
  detail: string;
  metric?: string;
  createdAt: string;
}

export interface WatchItem {
  id: string;
  address: string;
  name: string;
  symbol: string;
  addedAt: string;
  lastCheckedAt: string;
  snapshot: TokenCheckResult;
  events: WatchEvent[];
}

const STORAGE_KEY = 'sonar_watchlist_v1';
const MAX_EVENTS_PER_TOKEN = 30;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadWatchlist(): WatchItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is WatchItem => {
      return Boolean(
        item &&
        typeof item === 'object' &&
        typeof (item as WatchItem).address === 'string' &&
        (item as WatchItem).snapshot &&
        typeof (item as WatchItem).snapshot.verdict === 'string'
      );
    });
  } catch {
    return [];
  }
}

export function saveWatchlist(items: WatchItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Private browsing or storage quotas should not break monitoring.
  }
}

export function createWatchItem(snapshot: TokenCheckResult): WatchItem {
  const now = new Date().toISOString();
  return {
    id: makeId('watch'),
    address: snapshot.address,
    name: snapshot.name,
    symbol: snapshot.symbol,
    addedAt: now,
    lastCheckedAt: now,
    snapshot,
    events: [],
  };
}

function eventFor(
  item: WatchItem,
  severity: WatchSeverity,
  title: string,
  detail: string,
  metric?: string
): WatchEvent {
  return {
    id: makeId('event'),
    tokenAddress: item.address,
    tokenName: item.name,
    symbol: item.symbol,
    severity,
    title,
    detail,
    metric,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Compares two CoinGecko-backed observations. A missing field is unknown,
 * never a healthy signal. Thresholds are deliberately explicit and are not
 * represented as a guarantee that an asset is safe.
 */
export function compareWatchSnapshots(
  item: WatchItem,
  next: TokenCheckResult
): WatchEvent[] {
  const previous = item.snapshot;
  const events: WatchEvent[] = [];

  if (previous.demo || next.demo) return events;

  if (previous.priceUsd && next.priceUsd && previous.priceUsd > 0) {
    const changePct = ((next.priceUsd - previous.priceUsd) / previous.priceUsd) * 100;
    if (changePct <= -15) {
      events.push(eventFor(
        item,
        'critical',
        'Price dropped sharply',
        `${item.symbol} is down ${Math.abs(changePct).toFixed(1)}% since the previous check. Review the market before making another move.`,
        `${changePct.toFixed(1)}%`
      ));
    } else if (changePct <= -8) {
      events.push(eventFor(
        item,
        'warning',
        'Price moved down',
        `${item.symbol} is down ${Math.abs(changePct).toFixed(1)}% since the previous check.`,
        `${changePct.toFixed(1)}%`
      ));
    }
  }

  if (
    previous.topPoolLiquidityUsd !== null &&
    next.topPoolLiquidityUsd !== null &&
    previous.topPoolLiquidityUsd > 0
  ) {
    const changePct =
      ((next.topPoolLiquidityUsd - previous.topPoolLiquidityUsd) /
        previous.topPoolLiquidityUsd) * 100;
    if (changePct <= -25) {
      events.push(eventFor(
        item,
        'critical',
        'Pool liquidity fell sharply',
        `Available pool liquidity is down ${Math.abs(changePct).toFixed(1)}% since the previous check. A thinner pool can make exiting more expensive.`,
        `${changePct.toFixed(1)}%`
      ));
    } else if (changePct <= -12) {
      events.push(eventFor(
        item,
        'warning',
        'Pool liquidity is shrinking',
        `Available pool liquidity is down ${Math.abs(changePct).toFixed(1)}% since the previous check.`,
        `${changePct.toFixed(1)}%`
      ));
    }
  }

  if (
    previous.top10HolderSharePct !== null &&
    next.top10HolderSharePct !== null
  ) {
    const changePoints =
      next.top10HolderSharePct - previous.top10HolderSharePct;
    if (changePoints >= 8) {
      events.push(eventFor(
        item,
        'critical',
        'Ownership is becoming concentrated',
        `The ten largest holders now control ${changePoints.toFixed(1)} percentage points more of supply than at the last check.`,
        `+${changePoints.toFixed(1)} pts`
      ));
    } else if (changePoints >= 4) {
      events.push(eventFor(
        item,
        'warning',
        'Large-holder concentration increased',
        `The top-ten holder share increased by ${changePoints.toFixed(1)} percentage points.`,
        `+${changePoints.toFixed(1)} pts`
      ));
    }
  }

  if (
    previous.mintAuthorityRevoked === true &&
    next.mintAuthorityRevoked === false
  ) {
    events.push(eventFor(
      item,
      'critical',
      'Mint authority became active',
      'The token now reports an active mint authority. Its supply may be increased by an authority holder.'
    ));
  }

  if (
    previous.freezeAuthorityRevoked === true &&
    next.freezeAuthorityRevoked === false
  ) {
    events.push(eventFor(
      item,
      'critical',
      'Freeze authority became active',
      'The token now reports an active freeze authority, which may restrict token account activity.'
    ));
  }

  if (
    previous.buyVsSellRatio24h !== null &&
    next.buyVsSellRatio24h !== null &&
    next.buyVsSellRatio24h < 0.6 &&
    previous.buyVsSellRatio24h >= 0.8
  ) {
    events.push(eventFor(
      item,
      'warning',
      'Selling pressure increased',
      'Recent pool trades shifted toward sells. Trade counts do not show trade size, so treat this as an activity signal rather than a volume measure.',
      `${next.buyVsSellRatio24h.toFixed(2)}× buys / sells`
    ));
  }

  return events;
}

export function refreshWatchItem(
  item: WatchItem,
  snapshot: TokenCheckResult
): WatchItem {
  const events = compareWatchSnapshots(item, snapshot);
  return {
    ...item,
    name: snapshot.name || item.name,
    symbol: snapshot.symbol || item.symbol,
    lastCheckedAt: new Date().toISOString(),
    snapshot,
    events: [...events, ...item.events].slice(0, MAX_EVENTS_PER_TOKEN),
  };
}

export function getWatchHealth(item: WatchItem): WatchHealth {
  const recentEvents = item.events.filter(
    (event) => Date.now() - new Date(event.createdAt).getTime() < 24 * 60 * 60 * 1000
  );
  if (
    item.snapshot.verdict === 'red' ||
    recentEvents.some((event) => event.severity === 'critical')
  ) {
    return 'critical';
  }
  if (
    item.snapshot.verdict === 'yellow' ||
    recentEvents.some((event) => event.severity === 'warning')
  ) {
    return 'warning';
  }
  return 'healthy';
}

export function getAllWatchEvents(items: WatchItem[]): WatchEvent[] {
  return items
    .flatMap((item) => item.events)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
