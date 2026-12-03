# Sonar — a plain-English financial advisor for your Solana wallet

Sonar answers two questions a newcomer to Solana actually asks, in one sentence each, with no
jargon and no ten-tab dashboard:

1. **"Is this token safe to buy?"** — paste a Solana token address and get one verdict: looks
   okay, be careful, or high risk, with the plain reasons why.
2. **"What happened to my money this week?"** — connect a wallet, or paste any public
   address, and get a short weekly note on what it's worth, what moved it, and your realized
   and unrealized gains.

Built for the CoinGecko × Solana **Long Tail** hackathon, Consumer track. The whole product
is a thin, honest layer on top of the CoinGecko API's onchain data — the hard data work lives
in `src/lib/verdict.ts` and `src/lib/digest.ts`, the user only ever sees one answer.

## Why this, and why now

Everything in this track's prompt list (a pre-swap check, a weekly digest) is useful on its
own but incomplete alone: a safety check without a portfolio view only helps you once, before
a single trade. Sonar merges both into one advisor that sits next to your wallet for as long
as you hold anything on Solana. It is also a direct answer to the Solana Foundation's own
[Request for Startups](https://solana.com/request-for-startups) call for **"an AI financial
advisor in your wallet"** (Rishin Sharma, Head of AI, Solana Foundation) — not a hackathon
prompt we adapted, but a named ask from Solana itself.

## How CoinGecko API is used

Every number in the product comes from CoinGecko's onchain endpoints (network: `solana`):

| Feature | Endpoint | Used for |
|---|---|---|
| Pre-swap check | `/onchain/networks/solana/tokens/{address}/info` | Name, symbol, price, mint/freeze authority |
| Pre-swap check | `/onchain/networks/solana/tokens/{address}/pools` | Top pool liquidity (USD) and pool age |
| Pre-swap check | `/onchain/networks/solana/tokens/{address}/top_holders` | Top-10 holder concentration (Analyst-plan exclusive) |
| Pre-swap check | `/onchain/networks/solana/pools/{pool_address}/trades` | Recent buy/sell pressure |
| Weekly digest | `/onchain/networks/solana/wallets/{address}/pnl` | Portfolio value, realized/unrealized PnL |
| Weekly digest | `/onchain/networks/solana/wallets/{address}/trades` | Trade count and activity for the week |
| Weekly digest | `/simple/price` | Fallback live pricing |

All calls are server-side, through the serverless proxy in [`api/coingecko.ts`](./api/coingecko.ts) —
the browser never holds the API key (see **Security** below). CoinGecko data is attributed
inline wherever it's shown (see `src/components/Attribution.tsx`), per the
[attribution guide](https://brand.coingecko.com/resources/attribution-guide).

## How Solana is used

- **Wallet connect.** The weekly digest offers Phantom/Solflare connect via
  `@solana/wallet-adapter-react` (see `src/providers/SolanaWalletProvider.tsx`). Connecting is
  optional — you can check any public token or wallet address without connecting anything,
  which matters for the "no help needed" bar this track sets.
- **Ownership proof.** Once connected, "Prove it's mine" asks the wallet to sign a short,
  human-readable message (`src/components/WalletConnect.tsx`) — no transaction is sent, no
  funds move, zero cost — and shows a verified badge once signed.
- **Onchain data.** Every verdict and digest reads real Solana onchain state (pools, mint/
  freeze authority, holders, wallet PnL) through CoinGecko's `solana` network id, not a
  simulation.

## Demo mode — it runs with zero setup

Clone it, `npm install`, `npm run dev`, and the whole product works immediately with
realistic sample data — no API key, no deployment, no `vercel dev` required. The app tries the
`/api/coingecko` proxy first; if that route isn't available (plain `vite` dev server) or no
`COINGECKO_API_KEY` is configured yet, it falls back to the fixtures in
`src/lib/demoData.ts` automatically and shows a small "Demo data" badge so it's never
mistaken for a live result. The two sample addresses in the UI ("Sample: an established
token" / "Sample: a risky brand-new token", and "Sample wallet") always resolve to the same
demo result, which is what the [demo video](#demo-video) walks through.

## Setup

```bash
git clone <this-repo-url>
cd sonar
npm install
npm run dev        # open http://localhost:5173 — works immediately in demo mode
```

### Going live with real CoinGecko data

1. Get a free Analyst-plan key from the hackathon's
   [access form](https://tally.so/r/4arjxO) (free until 31 Dec).
2. `cp .env.example .env` and fill in `COINGECKO_API_KEY`.
3. Install the [Vercel CLI](https://vercel.com/docs/cli) and run `vercel dev` instead of
   `npm run dev` — this is what actually serves the `/api/coingecko` serverless function
   locally. Without it, Vite alone has no server runtime for `/api`, so the app will keep
   using demo data even with a key in `.env`.
4. Deploy: `vercel` (or connect the repo in the Vercel dashboard). Set `COINGECKO_API_KEY` as
   an environment variable in the Vercel project settings — never commit the real key.

### Live Solana RPC (optional)

The wallet adapter defaults to the public `api.mainnet-beta.solana.com` endpoint. For
production use, set `VITE_SOLANA_RPC` in `.env` to a dedicated RPC (Helius, Triton, etc.) to
avoid public rate limits.

## Project layout

```
sonar/
  api/coingecko.ts          Serverless proxy — holds the CoinGecko key server-side
  src/
    lib/
      coingecko.ts           Typed client for every CoinGecko call, with demo fallback
      verdict.ts             Pre-swap check: raw data -> one verdict + plain-English reasons
      digest.ts              Weekly digest: raw data -> one short note
      demoData.ts             Fixtures used when no live API key/proxy is available
      format.ts, types.ts
    components/               UI: Landing, Header, PreSwapCheck, WeeklyDigest, VerdictCard,
                               WalletConnect, Attribution
    providers/SolanaWalletProvider.tsx
  DEMO_SCRIPT.md             Word-for-word 3-minute demo video script + shot list
```

## What was built for this hackathon

This is a new project, built entirely from 1 December 2026 for this track — there is no prior
version.

## Security

- No API key is ever sent to the browser — `COINGECKO_API_KEY` is read only inside the
  serverless function in `api/coingecko.ts`.
- `.env` is gitignored; `.env.example` ships with empty values.
- The proxy only forwards to a fixed allow-list of CoinGecko endpoint prefixes
  (`onchain/`, `simple/`, `coins/`) so it can't be used as an open relay.
- Wallet signing is message-signing only — this product never requests a transaction
  signature or custody of funds.

## Screenshots

_Add screenshots/GIFs here before submitting — the landing page, a green verdict, a red
verdict, and the weekly digest note are the four shots judges will look for._

- `docs/screenshot-landing.png`
- `docs/screenshot-verdict-green.png`
- `docs/screenshot-verdict-red.png`
- `docs/screenshot-digest.png`

## License

MIT — see [LICENSE](./LICENSE).
