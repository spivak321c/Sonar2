// Sonar — everyday Solana money-friend engine.
// Organizes wallets into plain Money Buckets (Digital Cash, Core Crypto, Wildcards),
// checks new coins against personal comfort levels with protective speed bumps,
// and answers beginner questions in plain English.

import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import type {
  AdvisorNudge,
  ComfortLevel,
  DecisionEntry,
  MoneyBucket,
  PersonalFitEvaluation,
  TokenCheckResult,
  UserComfortProfile,
  WalletDigestResult,
} from './types';
import { classifyBucket } from './digest';
import { formatAge, formatPct, formatUsd } from './format';

const PROFILE_STORAGE_KEY = 'sonar_comfort_profile_v2';
const DECISIONS_STORAGE_KEY = 'sonar_decision_log_v2';

export const COMFORT_PRESETS: Record<
  ComfortLevel,
  UserComfortProfile & { label: string; tagline: string }
> = {
  safe: {
    level: 'safe',
    label: 'Play it safe',
    tagline: 'Warn me about any coin under $250K in the pool, new launches, or creator switches.',
    minLiquidityUsd: 250_000,
    minPoolAgeHours: 24 * 30,
    maxSingleCoinPct: 25,
    maxWildcardPct: 10,
    allowCreatorControls: false,
  },
  steady: {
    level: 'steady',
    label: 'Steady & curious',
    tagline: 'Keep most money in digital dollars & main coins; cap risky coins at 20%.',
    minLiquidityUsd: 100_000,
    minPoolAgeHours: 24 * 7,
    maxSingleCoinPct: 35,
    maxWildcardPct: 20,
    allowCreatorControls: false,
  },
  explore: {
    level: 'explore',
    label: 'Here to experiment',
    tagline: 'Only flag extreme rug-pull traps; okay putting up to 45% in fast-moving coins.',
    minLiquidityUsd: 25_000,
    minPoolAgeHours: 24,
    maxSingleCoinPct: 45,
    maxWildcardPct: 45,
    allowCreatorControls: true,
  },
};

export function loadComfortProfile(): UserComfortProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserComfortProfile;
      if (parsed && parsed.level && COMFORT_PRESETS[parsed.level]) {
        return { ...COMFORT_PRESETS[parsed.level], ...parsed };
      }
    }
  } catch {
    // ignore storage errors
  }
  return COMFORT_PRESETS.steady;
}

export function saveComfortProfile(profile: UserComfortProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function loadDecisionLog(): DecisionEntry[] {
  try {
    const raw = localStorage.getItem(DECISIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function appendDecisionEntry(
  entry: Omit<DecisionEntry, 'id' | 'timestamp'>
): DecisionEntry[] {
  const next: DecisionEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  const updated = [next, ...loadDecisionLog()].slice(0, 30);
  try {
    localStorage.setItem(DECISIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function clearDecisionLog(): DecisionEntry[] {
  try {
    localStorage.removeItem(DECISIONS_STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}

export function summarizeBuckets(digest: WalletDigestResult) {
  const totals: Record<MoneyBucket, number> = { cash: 0, core: 0, wildcard: 0 };
  for (const h of digest.holdings) {
    const bucket = h.bucket ?? classifyBucket(h.symbol);
    totals[bucket] += h.valueUsd;
  }
  const total = Math.max(digest.totalValueUsd, totals.cash + totals.core + totals.wildcard);
  return {
    cashUsd: totals.cash,
    coreUsd: totals.core,
    wildcardUsd: totals.wildcard,
    cashPct: total > 0 ? (totals.cash / total) * 100 : 0,
    corePct: total > 0 ? (totals.core / total) * 100 : 0,
    wildcardPct: total > 0 ? (totals.wildcard / total) * 100 : 0,
  };
}

export function recommendWhatToSpend(digest: WalletDigestResult, amountUsd = 50): string {
  if (digest.totalValueUsd <= 0) {
    return 'Load a wallet first and Sonar will pick the smartest coin to spend from.';
  }
  const buckets = summarizeBuckets(digest);
  const cashHolding = digest.holdings.find(
    (h) => (h.bucket ?? classifyBucket(h.symbol)) === 'cash' && h.valueUsd >= amountUsd
  );
  if (cashHolding) {
    return `Use your ${cashHolding.name} (${formatUsd(cashHolding.valueUsd)} available). Each coin stays around $1, so spending ${formatUsd(amountUsd)} won't force you to sell crypto at a bad moment.`;
  }
  if (buckets.wildcardUsd >= amountUsd) {
    const wild = digest.holdings.find((h) => (h.bucket ?? classifyBucket(h.symbol)) === 'wildcard');
    if (wild) {
      return `You don't have enough digital dollars—cashing out ${formatUsd(amountUsd)} of ${wild.name} helps lock in money from your riskiest bucket.`;
    }
  }
  const core = digest.holdings[0];
  return `You can spend ${formatUsd(amountUsd)} from ${core?.name ?? 'SOL'}—keep at least $5 of SOL left over so network pennies stay covered.`;
}

export function evaluatePersonalFit(
  token: TokenCheckResult,
  profile: UserComfortProfile,
  plannedBuyUsd: number,
  wallet: WalletDigestResult | null
): PersonalFitEvaluation {
  const checks: PersonalFitEvaluation['checks'] = [];

  if (token.topPoolLiquidityUsd !== null) {
    const passed = token.topPoolLiquidityUsd >= profile.minLiquidityUsd;
    checks.push({
      question: 'Enough cash in the pool to sell later?',
      passed,
      plainAnswer: passed
        ? `Yes (${formatUsd(token.topPoolLiquidityUsd, { compact: true })} available — your ${formatUsd(plannedBuyUsd)} buy won't get stuck).`
        : `No (only ${formatUsd(token.topPoolLiquidityUsd, { compact: true })} in the pool — too thin for your comfort level).`,
    });
  }

  if (token.topPoolAgeHours !== null) {
    const passed = token.topPoolAgeHours >= profile.minPoolAgeHours;
    checks.push({
      question: 'Has it survived long enough to trust?',
      passed,
      plainAnswer: passed
        ? `Yes, it's ${formatAge(token.topPoolAgeHours)}.`
        : `No, it's only ${formatAge(token.topPoolAgeHours)} — brand-new pools carry high scam odds.`,
    });
  }

  const creatorCanInterfere =
    token.mintAuthorityRevoked === false || token.freezeAuthorityRevoked === false;
  if (token.mintAuthorityRevoked !== null || token.freezeAuthorityRevoked !== null) {
    const passed = !creatorCanInterfere || profile.allowCreatorControls;
    checks.push({
      question: 'Free of creator print/freeze switches?',
      passed,
      plainAnswer: !creatorCanInterfere
        ? 'Yes — nobody can print surprise coins or freeze your wallet.'
        : profile.allowCreatorControls
          ? 'Creator still holds admin switches — treat any buy here strictly as an experiment.'
          : 'No — the creator can print or freeze coins, which breaks your comfort rules.',
    });
  }

  let projectedWeightPct: number | null = null;
  if (wallet && wallet.totalValueUsd > 0) {
    const existing = wallet.holdings.find(
      (h) => h.symbol.toLowerCase() === token.symbol.toLowerCase()
    );
    const existingValue = existing ? existing.valueUsd : 0;
    projectedWeightPct =
      ((existingValue + plannedBuyUsd) / (wallet.totalValueUsd + plannedBuyUsd)) * 100;

    const withinCap = projectedWeightPct <= profile.maxSingleCoinPct;
    checks.push({
      question: 'Keeps your wallet balanced?',
      passed: withinCap,
      plainAnswer: withinCap
        ? `Yes — ${token.symbol} would be ${projectedWeightPct.toFixed(1)}% of your money (under your ${profile.maxSingleCoinPct}% limit).`
        : `Careful — ${token.symbol} would become ${projectedWeightPct.toFixed(1)}% of your wallet, over your ${profile.maxSingleCoinPct}% comfort limit.`,
    });
  }

  const estimatedCoinsReceived =
    token.priceUsd && token.priceUsd > 0 ? plannedBuyUsd / token.priceUsd : null;

  const slippagePct =
    token.topPoolLiquidityUsd && token.topPoolLiquidityUsd > 0
      ? (plannedBuyUsd / token.topPoolLiquidityUsd) * 200
      : null;

  const cashOutRiskNote =
    slippagePct === null
      ? 'We could not estimate how easily this swaps back into dollars.'
      : slippagePct > 2
        ? `Watch out: swapping ${formatUsd(plannedBuyUsd)} here could move the price by ~${slippagePct.toFixed(1)}% when you try to cash out.`
        : `Easy exit: swapping ${formatUsd(plannedBuyUsd)} barely moves the price (<0.1% impact).`;

  const failedCount = checks.filter((c) => !c.passed).length;
  const presetLabel = COMFORT_PRESETS[profile.level].label;

  if (token.verdict === 'red' || failedCount >= 2) {
    return {
      status: 'mismatch',
      headline: `Skip this one — it fails ${failedCount} of your "${presetLabel}" safety checks.`,
      estimatedCoinsReceived,
      cashOutRiskNote,
      projectedWeightPct,
      needsSpeedBump: true,
      checks,
    };
  }

  if (token.verdict === 'yellow' || failedCount === 1) {
    return {
      status: 'caution',
      headline: `Double-check before buying — one rule doesn't quite match "${presetLabel}".`,
      estimatedCoinsReceived,
      cashOutRiskNote,
      projectedWeightPct,
      needsSpeedBump: true,
      checks,
    };
  }

  return {
    status: 'aligned',
    headline: `Fits your "${presetLabel}" comfort level — all safety checks look good.`,
    estimatedCoinsReceived,
    cashOutRiskNote,
    projectedWeightPct,
    needsSpeedBump: false,
    checks,
  };
}

export function buildWalletNudges(
  digest: WalletDigestResult,
  profile: UserComfortProfile,
  decisions: DecisionEntry[]
): AdvisorNudge[] {
  const nudges: AdvisorNudge[] = [];
  if (digest.totalValueUsd <= 0) return nudges;

  const buckets = summarizeBuckets(digest);

  // 1. Too much in Wildcard / Meme coins
  if (buckets.wildcardPct > profile.maxWildcardPct) {
    const excessUsd =
      buckets.wildcardUsd - (digest.totalValueUsd * profile.maxWildcardPct) / 100;
    const biggestWildcard = digest.holdings.find(
      (h) => (h.bucket ?? classifyBucket(h.symbol)) === 'wildcard'
    );
    nudges.push({
      id: 'wildcard-heavy',
      level: buckets.wildcardPct > 40 ? 'red' : 'yellow',
      title: `${buckets.wildcardPct.toFixed(0)}% of your money is in high-swing coins`,
      detail: `Your "${COMFORT_PRESETS[profile.level].label}" setting aims to keep wildcard coins under ${profile.maxWildcardPct}%. Moving ~${formatUsd(Math.max(0, excessUsd))} out of ${biggestWildcard?.name ?? 'meme coins'} into Digital Dollars (USDC) makes your wallet much calmer.`,
      action: biggestWildcard
        ? {
            label: `Log plan to move ~${formatUsd(Math.max(0, excessUsd))} to Digital Dollars`,
            summary: `Planned to move ~${formatUsd(Math.max(0, excessUsd))} from ${biggestWildcard.symbol} into USDC to stay calm.`,
            subject: biggestWildcard.symbol,
          }
        : undefined,
    });
  }

  // 2. Digital Cash safety cushion
  if (buckets.cashPct < 15) {
    nudges.push({
      id: 'cash-cushion-low',
      level: 'yellow',
      title: `Only ${buckets.cashPct.toFixed(0)}% is parked in steady Digital Dollars`,
      detail:
        'Digital dollars (USDC or USDY) always stay near $1. Keeping at least 15–25% there gives you worry-free spending money even if crypto dips.',
    });
  } else {
    nudges.push({
      id: 'cash-cushion-good',
      level: 'green',
      title: `${formatUsd(buckets.cashUsd)} safely parked in Digital Dollars`,
      detail: `${buckets.cashPct.toFixed(0)}% of your wallet does not swing with crypto markets—you can spend or sit tight without stress.`,
    });
  }

  // 3. Past memory reminder
  if (decisions.length > 0) {
    nudges.push({
      id: 'recent-memory',
      level: 'green',
      title: `Last decision remembered: ${decisions[0].subject}`,
      detail: `${decisions[0].summary} (${new Date(decisions[0].timestamp).toLocaleDateString()}).`,
    });
  }

  return nudges;
}

export function answerBeginnerQuestion(
  rawQuestion: string,
  digest: WalletDigestResult,
  profile: UserComfortProfile,
  decisions: DecisionEntry[]
): string {
  const q = rawQuestion.toLowerCase();

  if (digest.totalValueUsd <= 0) {
    return 'Pick one of the sample wallets above (or connect Phantom/Solflare) so I can look at real coins and answer in plain English.';
  }

  const buckets = summarizeBuckets(digest);

  if (q.includes('spend') || q.includes('coffee') || q.includes('pay') || q.includes('50')) {
    return recommendWhatToSpend(digest, 50);
  }

  if (q.includes('move') || q.includes('week') || q.includes('happen') || q.includes('why')) {
    const dir = digest.valueChangeWeekUsd >= 0 ? 'went up' : 'dropped';
    const mover = digest.biggestMover;
    const moverText = mover
      ? ` The main reason was ${mover.name} (${mover.symbol}), which ${mover.change24hPct >= 0 ? 'climbed' : 'fell'} ${formatPct(Math.abs(mover.change24hPct))} in the last day.`
      : '';
    return `This week your wallet ${dir} ${formatUsd(Math.abs(digest.valueChangeWeekUsd))} (${formatPct(digest.valueChangeWeekPct, { signed: true })}), putting your total at ${formatUsd(digest.totalValueUsd)}.${moverText}`;
  }

  if (q.includes('risk') || q.includes('safe') || q.includes('meme') || q.includes('wildcard')) {
    if (buckets.wildcardPct === 0) {
      return `Right now 0% of your money is in risky wildcard coins. You hold ${formatUsd(buckets.cashUsd)} (${buckets.cashPct.toFixed(0)}%) in steady Digital Dollars and ${formatUsd(buckets.coreUsd)} (${buckets.corePct.toFixed(0)}%) in mainstream Solana coins.`;
    }
    return `You currently have ${formatUsd(buckets.wildcardUsd)} (${buckets.wildcardPct.toFixed(0)}% of your wallet) in fast-moving wildcard coins. For "${COMFORT_PRESETS[profile.level].label}", we recommend keeping wildcards under ${profile.maxWildcardPct}%.`;
  }

  if (q.includes('cash') || q.includes('dollar') || q.includes('sell') || q.includes('need')) {
    return `You have ${formatUsd(buckets.cashUsd)} in Digital Dollars (USDC / USDY) that you can spend or withdraw without worrying about market timing. ${recommendWhatToSpend(digest, 200)}`;
  }

  if (q.includes('decision') || q.includes('history') || q.includes('remember')) {
    if (decisions.length === 0) {
      return "You haven't saved any coin checks or tidy-up plans yet. Check a coin on the Scam Check page to start your history.";
    }
    return `I remember ${decisions.length} past choice${decisions.length === 1 ? '' : 's'}. Most recently: ${decisions[0].subject} — ${decisions[0].summary}.`;
  }

  return `Your wallet holds ${formatUsd(digest.totalValueUsd)} split between ${buckets.cashPct.toFixed(0)}% Digital Dollars, ${buckets.corePct.toFixed(0)}% Mainstream Crypto, and ${buckets.wildcardPct.toFixed(0)}% Wildcards. Ask me what moved your money this week, if you have too much risk, or which coin to spend for a $50 purchase.`;
}

const RPC_ENDPOINT =
  (import.meta as any).env?.VITE_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';

export async function fetchLiveSolBalance(address: string): Promise<number | null> {
  try {
    const pubkey = new PublicKey(address.trim());
    const conn = new Connection(RPC_ENDPOINT, 'confirmed');
    const lamports = await Promise.race([
      conn.getBalance(pubkey),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 3500)),
    ]);
    return lamports / LAMPORTS_PER_SOL;
  } catch {
    return null;
  }
}
