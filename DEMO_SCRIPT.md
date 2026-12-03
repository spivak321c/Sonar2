# Sonar — demo video script (3 minutes)

I can't operate a screen recorder or camera myself, so this is a word-for-word script and
shot list to record in one take. Run the app in demo mode (`npm run dev`, no setup needed) —
the two sample addresses always return the same result, so the recording is repeatable.

Target length: 2:50–3:00. Record at 1280×800 or larger, cursor visible, no background noise.

---

## Shot 1 — Landing page (0:00–0:30)

**Screen:** Open `http://localhost:5173`, landing page, scrolled to top.

**Say:**
> "If you've never bought a token on Solana before, here's the actual experience: a security
> scanner, a DEX chart, a holder tool, and a trades feed — four tabs, and still no answer.
> This is Sonar. It's a plain-English advisor that sits next to your wallet. It does two
> things: it checks a token before you buy it, and it tells you, in one short note, what
> happened to your money this week. Everything it says is backed by live CoinGecko data."

**Action:** Scroll slowly past the problem and feature sections, then click "Check a token."

## Shot 2 — Pre-swap check, safe token (0:30–1:20)

**Screen:** Pre-swap check view.

**Say:**
> "Say I'm about to swap into Jupiter's JUP token. I paste the address — or just hit this
> sample button — and Sonar reads its mint and freeze authority, its liquidity, how old its
> main pool is, and how concentrated the holders are."

**Action:** Click "Sample: an established token." Wait for the green verdict card to render.

**Say (reading the card, paraphrased, don't read every line verbatim):**
> "Green: looks okay. Mint and freeze authority are revoked, so the team can't create more
> supply or freeze my tokens. Eighteen million dollars of liquidity, a pool that's been
> trading for years, not days. That's a verdict I can act on in five seconds — not five
> tabs."

## Shot 3 — Pre-swap check, risky token (1:20–2:00)

**Say:**
> "Now the opposite case — a token that looks exactly like what shows up in a new Telegram
> group ten minutes after launch."

**Action:** Click "Sample: a risky brand-new token." Wait for the red verdict card.

**Say:**
> "Red: high risk. The creator can still mint new tokens and freeze accounts. The only pool
> has three thousand dollars in it. It's six hours old. Ten wallets hold seventy percent of
> the supply. This is the exact moment someone new to crypto needs a plain answer before they
> lose money, not a glossary."

## Shot 4 — Weekly digest (2:00–2:40)

**Action:** Click "Weekly digest" in the header. Click "Sample wallet."

**Say:**
> "The second half is the weekly check-in. Connect a wallet — Phantom or Solflare — or just
> paste any public address, no connection required. Sonar turns your wallet's PnL and trade
> history into one note."

**Action:** Let the digest note render; point at the holdings list underneath.

**Say (paraphrase the generated note):**
> "My wallet's worth four thousand eight hundred and twenty dollars today, up about three
> hundred and twelve dollars this week. Jupiter was the biggest mover, up fourteen percent. I
> made five trades, banked forty-eight dollars in realized gains, and I'm sitting on about
> eight hundred ninety dollars in unrealized gains. That's my whole financial week, in one
> paragraph."

## Shot 5 — Wallet connect + close (2:40–2:55)

**Action:** Click the wallet-connect button, show the Phantom modal opening (connect a real
devnet/demo wallet if available, or narrate over the modal without completing connection if
not).

**Say:**
> "Connecting is optional, and read-only — Sonar never asks for a transaction or custody of
> funds, only a signature to prove a wallet's yours. Every number you just saw came straight
> from the CoinGecko API, across Solana's onchain data. That's Sonar — built for the CoinGecko
> × Solana Long Tail hackathon."

**Action:** Cut to black or back to the landing page.

---

## Recording checklist

- [ ] Run `npm install && npm run dev` fresh right before recording (confirms the README's
      setup steps actually work from a clean clone — judges will do the same).
- [ ] Use the two sample buttons, not a freehand paste, so the recording is repeatable.
- [ ] Keep total runtime under 3:00.
- [ ] Upload to YouTube/Loom/X as "Unlisted" or "Public" (anyone with the link), not Private.
- [ ] Paste the final video link into the submission form and this README.
