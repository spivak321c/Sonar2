# Sonar Watch — stay ahead of what changes

Sonar Watch is a read-only monitoring companion for Solana tokens. Add a token after you buy it, capture its current market and security signals, and compare future observations with that baseline.

Instead of showing a wall of on-chain metrics, Sonar explains what changed, why it matters, and when a token deserves another look.

## Product experience

- **Personal watchlist.** Save Solana token mint addresses and their first observed state.
- **Change detection.** Compare subsequent price, top-pool liquidity, top-ten holder concentration, mint/freeze authority and recent trade-count signals.
- **Plain-English alerts.** Explain sharp price declines, liquidity withdrawals, concentration changes, newly active token authorities and a shift toward sells.
- **Asset detail.** Show each underlying signal and distinguish unavailable data from a positive result.
- **Monitoring history.** Keep a local timeline of detected changes.
- **Read-only wallet connection.** Phantom and Solflare can connect, but Sonar never requests a transaction or custody of funds.

The watchlist and observation history are stored in the current browser's local storage. Automatic checks run every five minutes while the app is open and visible. This is an MVP browser monitor, not an always-on server process: closing the browser stops checks until the app is opened again. Background monitoring, cross-device sync and push delivery require a persistent backend and scheduler.

## CoinGecko data

All market and security observations are fetched server-side through `/api/coingecko`. The browser never receives the CoinGecko API key.

| Endpoint family | Used for |
|---|---|
| `/onchain/networks/solana/tokens/{address}/info` | Token metadata and mint/freeze authority state |
| `/onchain/networks/solana/tokens/{address}/pools` | Top-pool liquidity and creation time |
| `/onchain/networks/solana/tokens/{address}/top_holders` | Top-ten holder concentration |
| `/onchain/networks/solana/pools/{pool_address}/trades` | Recent buy/sell trade counts |

Alerts compare the latest observation with the previous successful observation. Initial risk signals are shown separately from newly detected changes. The trade ratio is based on trade counts, not trade USD volume.

### Alert thresholds

| Signal | Warning | Critical |
|---|---:|---:|
| Price change since previous check | -8% | -15% |
| Top-pool liquidity change | -12% | -25% |
| Top-ten holder share increase | +4 percentage points | +8 percentage points |
| Active mint or freeze authority after previously being revoked | — | Critical |
| Buy/sell trade-count ratio falls below 0.6 after previously being at least 0.8 | Warning | — |

Thresholds are transparent heuristics, not predictions or guarantees. Missing fields are treated as unknown. A healthy status does not mean a token is safe.

## Data modes

- **Live API mode:** the server proxy returns CoinGecko data with `demo: false`.
- **Demo mode:** known sample addresses use the repository fixtures and are visibly labelled as sample data. Demo observations do not generate change alerts. Unknown custom addresses cannot be inspected in offline demo mode.

Do not present sample values or screenshots as live market measurements.

## Solana integration

- The application uses the Solana Wallet Adapter with Phantom and Solflare.
- Wallet connection is optional for address-based monitoring.
- Monitoring reads public on-chain market data through CoinGecko.
- Sonar never requests transaction signing, transfers or custody.

## Setup

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by the development server.

### Enable live CoinGecko data

Set a CoinGecko API key in the server environment:

```env
COINGECKO_API_KEY=your_rotated_key
```

For local development, `npm run dev` starts the Express server and Vite middleware together, so `/api/coingecko` is available.

For Vercel, add `COINGECKO_API_KEY` as an **encrypted server-side environment variable** for Preview and Production, then redeploy. Do not use a `VITE_` prefix and never commit the key. If a key has been pasted into chat, an issue, a pull request or a public log, revoke it and create a new one before use.

Optional settings:

```env
COINGECKO_API_BASE=https://pro-api.coingecko.com/api/v3
VITE_SOLANA_RPC=
```

## Security and privacy

- The API key is only read by the server proxy.
- The proxy only forwards to the `onchain/`, `simple/` and `coins/` endpoint families.
- Watchlist addresses and snapshots stay in browser local storage in this MVP.
- Wallet connection does not grant permission to move funds.
- Sonar is an informational monitoring tool, not financial advice or a guarantee against loss.

## Design

The UI uses an editorial watch-bulletin layout: horizontal navigation, a compact monitoring ledger, a readable token list and a focused evidence inspector. CoinGecko's published brand guidance informs Gecko Green and semantic status colour; Newsreader, Inter and IBM Plex Mono establish a product-specific type hierarchy. See [docs/SONAR_WATCH_DESIGN.md](./docs/SONAR_WATCH_DESIGN.md).

## Demo

Use the included Jupiter, Ondo USDY and Bonk sample addresses to explore the UI without API credentials. The interface displays a Demo environment notice whenever fixture data is used.

Before recording or submitting a live-data demonstration:
1. Configure a rotated CoinGecko key on the server.
2. Confirm the demo notice is absent and the selected asset reports a live API snapshot.
3. Use real token addresses and show the latest check times.
4. Do not narrate demo values as live market data.

## Licence

MIT — see [LICENSE](./LICENSE).
