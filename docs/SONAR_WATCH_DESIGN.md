# Sonar Watch — visual system

## Product and point of view

- **Product:** Sonar watches the Solana tokens a person already owns and explains meaningful changes in the signals around those tokens.
- **Character:** watchful, assured, editorial.
- **World:** a concise market-watch bulletin — a field note prepared for someone who wants the facts without becoming a trader.
- **Moments:** the ordered watchlist and the selected asset's latest evidence; a chronological change log when a real comparison crosses a threshold.
- **Signature:** a quiet green signal rule marks the selected asset and the most important state. It appears only where it communicates active attention.

This is an **Operate** surface. The visitor is trying to understand whether a token needs attention. Scanability, truthful state, and a short path to the underlying evidence matter more than decorative expression.

## Brand and colour

Sonar uses its own layout and component implementation. CoinGecko's published brand guidance informs the brand accent and status semantics:

- Gecko Green: `#4BCC00` (primary brand accent).
- Primary ink: `#1B211D`.
- Secondary ink: `#414A43`.
- Muted text: `#707B72`.
- Page: `#F6F6F1`.
- Paper surface: `#FFFEFA`.
- Hairline: `#DFE3DB`.
- Success: deep green.
- Warning: muted amber.
- Danger: muted red.

Colour strategy is restrained: neutral paper and ink carry most of the interface; green marks the selected row, primary action and healthy state. Amber and red only appear when the data justifies them. Do not use colour to decorate empty regions.

The implementation follows the public CoinGecko brand guidance for Gecko Green and flat, low-elevation surfaces. It does not claim to bundle CoinGecko's internal Moon component library or reproduce unpublished Moon component tokens. No unrelated package sharing the name Moon is installed.

## Typography

- **Newsreader:** display headlines and important asset names. Use sparingly, at readable sizes.
- **Inter:** interface text, labels, buttons and descriptions.
- **IBM Plex Mono:** numeric values, addresses, and timestamps only.

Avoid tiny tracked uppercase labels as a default. Use sentence case and meaningful words. The type scale should carry hierarchy rather than stacks of badges.

## Layout

- No permanent sidebar. Primary navigation lives in the site header.
- One centred content column with a generous reading width.
- A short product introduction followed by a single monitoring summary ledger.
- The main screen is an asymmetric two-column work area: a legible asset list and one selected-asset inspector.
- The asset list uses rows and hairline dividers, not a grid of indistinguishable cards.
- The inspector is separated by a single rule and shows evidence in a compact, readable sequence.
- The signal log is a quiet chronological list, not another dashboard.

## Interaction and content

- The primary action is **Watch a token**. It opens one focused address form.
- Selecting an asset updates the inspector without navigating away.
- Filters and search operate on the watchlist.
- Manual refresh is always available; the visible-tab polling interval is five minutes.
- Wallet connection is optional and never blocks read-only token checks.
- Demo data is identified as a sample. Demo snapshots never fabricate change events.
- Baseline risk and post-baseline changes are different concepts and must not be conflated.
- Missing data is always unknown, never a passing check.
- Warnings explain the underlying observation in ordinary language.

## Motion and detail

- Interaction transitions use a short ease-out; avoid large entrance animations.
- A spinner only appears during an actual request.
- No pulsing dots, breathing glows, decorative orbits, gradient surfaces, drop-shadow stacks or parallax.
- Hover states are small surface changes; pressed state is a subtle downward movement.
- Respect reduced-motion preferences.

## Responsive behaviour and accessibility

- Desktop shows the watchlist and selected-asset inspector side by side.
- Tablet stacks the inspector below the list.
- Mobile uses a two-row header and a single-column asset list. Secondary columns disappear rather than squeeze values into illegible widths.
- Status always includes text, not colour alone.
- Controls retain visible keyboard focus, descriptive labels and touch-friendly heights.
- The add-token dialog can be dismissed using its close control or by clicking the backdrop.

## Design methodology

The redesign applies the ordered audit-and-pass approach from **Unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir), CC BY 4.0): spacing, colour, icons, copy, typography, layout, details, visuals and motion. The product's existing behaviour and data truth remain intact.

Reference: https://github.com/heydamir/unslop
