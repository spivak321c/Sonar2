# PR: Sonar Watch — post-purchase token monitoring

## Summary

This revamp makes Sonar Watch the primary application experience. It moves the product from a one-time pre-swap checker and wallet summary toward a consumer-friendly, post-purchase monitoring workflow.

## User story

As a Solana token holder, I want to save an asset after I buy it and understand meaningful changes to its price, liquidity, holder concentration and token controls, so that I can decide when to investigate further.

## Included

- Replace the old multi-page primary shell with a focused Watch overview.
- Add a responsive watchlist, token detail panel and signal-history view.
- Add a persistent browser-side watchlist and observation snapshots.
- Compare new CoinGecko observations with the previous snapshot.
- Generate explainable alerts for threshold-crossing changes.
- Distinguish missing data from passing checks.
- Add manual refresh and five-minute visible-tab polling.
- Keep demo fixtures explicitly labelled and prevent demo data from generating monitoring alerts.
- Apply a Moon-inspired visual system using publicly documented CoinGecko brand guidance.
- Update application metadata and documentation.

## Monitoring logic

- Price declines: warning at -8%, critical at -15%.
- Pool-liquidity reductions: warning at -12%, critical at -25%.
- Top-ten concentration increases: warning at +4 percentage points, critical at +8.
- Mint/freeze authority changing from revoked to active: critical.
- Sell-side trade-count tilt: warning when the buy/sell count ratio falls below 0.6 after previously being at least 0.8.

These are heuristics, not forecasts. The product does not claim to determine whether a token is definitively safe.

## Data handling

- Live observations use the existing server-side CoinGecko proxy.
- Fixtures are visibly labelled as demo data.
- Demo-mode snapshots do not emit fabricated change alerts.
- An unknown custom address in demo mode produces an error rather than invented token metrics.
- The API key remains server-side and must be configured as an encrypted Vercel environment variable.

## Limitations

- Watchlist state is local to the browser.
- Automatic checks only run while the app is open and visible.
- No server-side scheduler, cross-device sync or push notifications are included.
- No transaction signing or automated selling is performed.
- Wallet connection is optional; adding addresses manually remains the supported watchlist flow in this MVP.

## Validation checklist

- [ ] `npm run build`
- [ ] Add an included sample token in demo mode.
- [ ] Confirm the demo notice is visible.
- [ ] Confirm unknown custom addresses are not populated with invented data.
- [ ] Refresh a watched token and confirm local state persists.
- [ ] Confirm missing data is displayed as unavailable.
- [ ] Confirm manual refresh and pause/resume controls work.
- [ ] Test desktop, tablet and mobile layouts.
- [ ] Verify live API mode using a rotated server-side CoinGecko key.
- [ ] Verify preview deployment and review the protected-preview access policy.

## Design references

- CoinGecko Brand Guidelines: https://brand.coingecko.com/
- Core brand colors: https://brand.coingecko.com/visual-identity/color/core-brand-colors
- Typography: https://brand.coingecko.com/visual-identity/typography/primary-typeface
