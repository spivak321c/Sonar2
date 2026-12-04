# Sonar Watch — design direction

## Intent

Sonar Watch is a consumer-facing protection companion, not a trading terminal. The interface should lower the cognitive load of monitoring on-chain assets: show a change first, explain its impact in ordinary language, and reveal the underlying signal on demand.

## Visual foundation

The design borrows principles and selected brand tokens from CoinGecko's public Moon / brand guidance, while keeping Sonar's own name, icon, copy and component implementation.

- Gecko Green: `#4BCC00` for primary actions and active monitoring.
- Moon Night: `#0D1217` for the persistent navigation rail and monitoring hero.
- Moon Light: `#FFFFFF` for working surfaces.
- Inter for all UI text and tabular figures.
- Semantic warning, danger and success colours are reserved for actual status.
- Flat surfaces, quiet borders and limited shadows; hierarchy comes from spacing and typography.
- Sentence case, compact but readable labels, and tabular numerals for financial values.

Official references:
- https://brand.coingecko.com/
- https://brand.coingecko.com/visual-identity/color/core-brand-colors
- https://brand.coingecko.com/visual-identity/color/tints-and-shades
- https://brand.coingecko.com/visual-identity/typography/primary-typeface
- https://brand.coingecko.com/visual-identity/style/effects

This is an independently implemented, Moon-inspired visual language. It is not a claim that Sonar embeds CoinGecko's proprietary Moon component library or is an official CoinGecko product.

## Product hierarchy

1. **Overview:** whether the watchlist needs attention, number of assets monitored, new signals, and the latest observations.
2. **Watchlist:** searchable assets with health state and last-check time.
3. **Asset detail:** current price, authority status, top-pool liquidity, pool age, top-holder concentration and trade-count ratio.
4. **Signal history:** chronological change events with the metric delta and a plain-English explanation.

## Interaction principles

- The first-run experience seeds a small set of known examples so the interface is explorable without a wallet or API key.
- Demo data is labelled everywhere it affects the experience. Demo snapshots do not produce simulated change alerts.
- Adding a custom address triggers a real lookup. A custom address cannot silently resolve to invented fixture data.
- Manual checks are always available. Automatic checks run every five minutes only while the browser is open and visible.
- Removing an asset removes its local monitoring history.
- Wallet connection remains optional and read-only.

## Alert principles

Alert thresholds are visible in the README. Alerts are comparisons between observations, not forecasts. A missing metric is unknown, never a pass. Trade count ratios must not be described as volume-weighted pressure. A healthy status is not a safety guarantee.

## Responsive behaviour and accessibility

- Desktop uses a compact left navigation rail and a two-column overview.
- Tablet collapses the rail and stacks panels where needed.
- Mobile uses a bottom navigation bar, single-column cards and compact asset rows.
- Interactive controls use semantic buttons and labels. Status is conveyed with text as well as colour.
- Reduced-motion preferences disable non-essential animation.
- The modal can be dismissed by the close button or backdrop.

## Current MVP boundaries

The browser owns the watchlist in local storage. No background job runs after the browser is closed. There is no server-side user account, push-notification service or cross-device synchronisation in this iteration. Those require persistent storage, authentication and a scheduled worker.
