# PR: Sonar Watch — editorial post-purchase monitoring

## Summary

This PR makes Sonar Watch the primary application experience: a consumer-focused watchlist for the Solana tokens a person already owns. It compares successive CoinGecko observations and explains meaningful changes without turning the screen into a trading terminal.

## User story

As a Solana token holder, I want to save a token after I buy it and understand when its price, liquidity, holder concentration or token controls change, so that I know when to investigate further.

## Product behaviour

- Save Solana token mint addresses and their first observed state.
- Compare future snapshots for price, top-pool liquidity, top-ten holder share, mint/freeze authority and recent buy/sell trade-count signals.
- Generate clear, threshold-based alerts with a plain-English explanation.
- Distinguish missing data from positive checks.
- Keep an asset inspector beside the watchlist so evidence is visible without opening a separate page.
- Keep a chronological signal log for changes that cross a threshold.
- Allow manual refresh and pause/resume of five-minute polling while the browser tab is open and visible.
- Keep demo fixtures explicitly labelled and prevent demo snapshots from generating fabricated change alerts.
- Keep wallet connection optional and read-only.

## Visual redesign

The previous sidebar / dark hero / metric-card dashboard was removed rather than polished. The new UI is an editorial watch bulletin:

- Horizontal navigation, not a permanent sidebar.
- A large, product-specific display headline and a compact monitoring ledger.
- A readable asset list with thin dividers instead of a card grid.
- A focused selected-token inspector showing actual latest evidence.
- A separate chronological signal log.
- Newsreader display type, Inter UI type, IBM Plex Mono for figures.
- CoinGecko Gecko Green and restrained semantic status colours; flat surfaces and minimal elevation.

The colour usage follows CoinGecko's public brand guidance. The implementation is Sonar's own layout and component system; it does not claim to ship CoinGecko's internal Moon component library or use unrelated packages that share the Moon name.

Design methodology reference: [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop) ([@heydamir](https://x.com/heydamir), CC BY 4.0).

## Monitoring logic

- Price declines: warning at -8%, critical at -15%.
- Pool-liquidity reductions: warning at -12%, critical at -25%.
- Top-ten concentration increases: warning at +4 percentage points, critical at +8.
- Mint/freeze authority changing from revoked to active: critical.
- Sell-side trade-count tilt: warning when the buy/sell count ratio falls below 0.6 after previously being at least 0.8.

These are transparent heuristics, not forecasts or proof that a token is safe. Buy/sell analysis uses trade counts, not USD volume.

## Data handling

- Live observations use the existing server-side CoinGecko proxy.
- Fixtures are visibly labelled as sample data.
- Demo-mode snapshots do not emit fabricated change alerts.
- An unknown custom address in demo mode produces an error rather than invented token metrics.
- The API key remains server-side and must be configured as an encrypted Vercel environment variable.

## Limitations

- Watchlist state is local to the browser.
- Automatic checks only run while the app is open and visible.
- No server-side scheduler, cross-device sync or push notifications are included.
- No transaction signing or automated selling is performed.
- Wallet connection is optional; adding addresses manually remains the supported watchlist flow in this MVP.

## Validation

- [x] `npm run lint`
- [x] `npm run test`
- [x] `npm run build`
- [x] Browser load check at 1440px desktop and 390px mobile: no horizontal overflow.
- [x] Browser interaction check: watchlist, pause/resume, signal log and add-token dialog.
- [x] No browser runtime errors during interaction check.
- [ ] Owner review of protected Vercel preview and live CoinGecko readings.

## Design references

- CoinGecko Brand Guidelines: https://brand.coingecko.com/
- Core brand colours: https://brand.coingecko.com/visual-identity/color/core-brand-colors
- Typography: https://brand.coingecko.com/visual-identity/typography/primary-typeface
- Unslop: https://github.com/heydamir/unslop
