import assert from 'node:assert/strict';
import {
  createWatchItem,
  getWatchHealth,
  refreshWatchItem,
  type WatchItem,
} from '../src/lib/watchMonitor';
import type { TokenCheckResult } from '../src/lib/types';

function snapshot(overrides: Partial<TokenCheckResult> = {}): TokenCheckResult {
  return {
    address: 'So11111111111111111111111111111111111111112',
    name: 'Example token',
    symbol: 'EX',
    priceUsd: 1,
    mintAuthorityRevoked: true,
    freezeAuthorityRevoked: true,
    topPoolLiquidityUsd: 100_000,
    topPoolAgeHours: 24 * 30,
    top10HolderSharePct: 20,
    buyVsSellRatio24h: 1,
    verdict: 'green',
    reasons: [],
    demo: false,
    ...overrides,
  };
}

const baseline = createWatchItem(snapshot());
assert.equal(getWatchHealth(baseline), 'healthy');

const changed = snapshot({
  priceUsd: 0.8,
  topPoolLiquidityUsd: 60_000,
  top10HolderSharePct: 31,
  mintAuthorityRevoked: false,
  freezeAuthorityRevoked: false,
  buyVsSellRatio24h: 0.4,
});
const refreshed = refreshWatchItem(baseline, changed);
assert.equal(refreshed.events.length, 5);
assert.equal(getWatchHealth(refreshed), 'critical');
assert.ok(refreshed.events.some((event) => event.title === 'Price dropped sharply'));
assert.ok(refreshed.events.some((event) => event.title === 'Pool liquidity fell sharply'));
assert.ok(refreshed.events.some((event) => event.title === 'Ownership is becoming concentrated'));
assert.ok(refreshed.events.some((event) => event.title === 'Mint authority became active'));
assert.ok(refreshed.events.some((event) => event.title === 'Freeze authority became active'));

const demoBaseline = createWatchItem(snapshot({ demo: true }));
const demoRefresh = refreshWatchItem(demoBaseline, changed);
assert.equal(demoRefresh.events.length, 0);

console.log('Sonar Watch monitor tests passed.');
