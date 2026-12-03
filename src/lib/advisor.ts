// Sonar — goal-aware wallet financial advisor engine.
//
// Satisfies the four pillars of Solana's "AI financial advisor in your wallet"
// Request for Startups:
//   1. Persistent financial context (profile + past decision log in localStorage)
//   2. Goal-based portfolio management (preservation, balanced, alpha rules)
//   3. Proactive monitoring & plain-English answers grounded in wallet holdings
//   4. Approval-gated action evaluation before any swap or rebalance is logged

import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import type {
  AdvisorAlert,
  DecisionEntry,
  FinancialGoal,
  FinancialProfile,
  PersonalFitEvaluation,
  TokenCheckResult,
  WalletDigestResult,
} from './types';
import { formatAge, formatPct, formatUsd } from './format';

const PROFILE_STORAGE_KEY = 'sonar_financial_profile_v1';
const DECISIONS_STORAGE_KEY = 'sonar_decision_log_v1';

export const GOAL_PRESETS: Record<
  FinancialGoal,
  FinancialProfile & { label: string; summary: string }
> = {
  preservation: {
    goal: 'preservation',
    label: 'Capital Preservation',
    summary: 'Deep pools ($250K+), 30d+ track record, strict 20% single-asset cap, zero active mint/freeze.',
    minLiquidityUsd: 250_000,
    minPoolAgeHours: 24 * 30,
    maxSingleAssetPct: 20,
    maxTop10HolderPct: 35,
    requireRevokedAuthorities: true,
  },
  balanced: {
    goal: 'balanced',
    label: 'Balanced Growth',
    summary: 'Established pools ($100K+), 7d+ age, 30% max single-asset weight, moderate concentration.',
    minLiquidityUsd: 100_000,
    minPoolAgeHours: 24 * 7,
    maxSingleAssetPct: 30,
    maxTop10HolderPct: 45,
    requireRevokedAuthorities: true,
  },
  alpha: {
    goal: 'alpha',
    label: 'Active Alpha',
    summary: 'Smaller pools ($25K+), 24h+ age, up to 45% single-asset conviction, higher volatility tolerance.',
    minLiquidityUsd: 25_000,
    minPoolAgeHours: 24,
    maxSingleAssetPct: 45,
    maxTop10HolderPct: 55,
    requireRevokedAuthorities: false,
  },
};

export function loadFinancialProfile(): FinancialProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FinancialProfile;
      if (parsed && parsed.goal && GOAL_PRESETS[parsed.goal]) {
        return { ...GOAL_PRESETS[parsed.goal], ...parsed };
      }
    }
  } catch {
    // ignore storage errors
  }
  return GOAL_PRESETS.balanced;
}

export function saveFinancialProfile(profile: FinancialProfile): void {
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

export function appendDecisionEntry(entry: Omit<DecisionEntry, 'id' | 'timestamp'>): DecisionEntry[] {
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

export function evaluatePersonalFit(
  token: TokenCheckResult,
  profile: FinancialProfile,
  plannedSwapUsd: number,
  wallet: WalletDigestResult | null
): PersonalFitEvaluation {
  const checks: PersonalFitEvaluation['checks'] = [];

  // 1. Liquidity floor
  if (token.topPoolLiquidityUsd !== null) {
    const passed = token.topPoolLiquidityUsd >= profile.minLiquidityUsd;
    checks.push({
      label: 'Pool liquidity floor',
      passed,
      detail: passed
        ? `${formatUsd(token.topPoolLiquidityUsd, { compact: true })} clears your ${formatUsd(profile.minLiquidityUsd, { compact: true })} minimum.`
        : `${formatUsd(token.topPoolLiquidityUsd, { compact: true })} is below your ${formatUsd(profile.minLiquidityUsd, { compact: true })} minimum.`,
    });
  } else {
    checks.push({
      label: 'Pool liquidity floor',
      passed: false,
      detail: 'Pool liquidity could not be verified.',
    });
  }

  // 2. Pool track record
  if (token.topPoolAgeHours !== null) {
    const passed = token.topPoolAgeHours >= profile.minPoolAgeHours;
    checks.push({
      label: 'Pool track record',
      passed,
      detail: passed
        ? `${formatAge(token.topPoolAgeHours)} meets your ${formatAge(profile.minPoolAgeHours)} minimum.`
        : `${formatAge(token.topPoolAgeHours)} is younger than your ${formatAge(profile.minPoolAgeHours)} rule.`,
    });
  }

  // 3. Token authority rule
  const authIssue =
    token.mintAuthorityRevoked === false || token.freezeAuthorityRevoked === false;
  if (token.mintAuthorityRevoked !== null || token.freezeAuthorityRevoked !== null) {
    const passed = !authIssue || !profile.requireRevokedAuthorities;
    checks.push({
      label: 'Mint & freeze controls',
      passed,
      detail: !authIssue
        ? 'Both mint and freeze authorities are revoked.'
        : profile.requireRevokedAuthorities
          ? 'Active mint/freeze authority conflicts with your goal rules.'
          : 'Active authorities present — allowed only as high-risk alpha exposure.',
    });
  }

  // 4. Top-10 holder share
  if (token.top10HolderSharePct !== null) {
    const passed = token.top10HolderSharePct <= profile.maxTop10HolderPct;
    checks.push({
      label: 'Holder concentration',
      passed,
      detail: passed
        ? `Top 10 hold ${token.top10HolderSharePct.toFixed(1)}%, within your ${profile.maxTop10HolderPct}% cap.`
        : `Top 10 hold ${token.top10HolderSharePct.toFixed(1)}%, above your ${profile.maxTop10HolderPct}% cap.`,
    });
  }

  // 5. Slippage & portfolio concentration simulation
  const estimatedSlippagePct =
    token.topPoolLiquidityUsd && token.topPoolLiquidityUsd > 0
      ? Math.min(99, (plannedSwapUsd / token.topPoolLiquidityUsd) * 200)
      : null;

  let projectedWeightPct: number | null = null;
  if (wallet && wallet.totalValueUsd > 0) {
    const existing = wallet.holdings.find(
      (h) => h.symbol.toLowerCase() === token.symbol.toLowerCase()
    );
    const existingValue = existing ? existing.valueUsd : 0;
    projectedWeightPct =
      ((existingValue + plannedSwapUsd) / (wallet.totalValueUsd + plannedSwapUsd)) * 100;

    const withinCap = projectedWeightPct <= profile.maxSingleAssetPct;
    checks.push({
      label: 'Portfolio position cap',
      passed: withinCap,
      detail: withinCap
        ? `A ${formatUsd(plannedSwapUsd)} swap brings ${token.symbol} to ${projectedWeightPct.toFixed(1)}% of your wallet (cap ${profile.maxSingleAssetPct}%).`
        : `A ${formatUsd(plannedSwapUsd)} swap pushes ${token.symbol} to ${projectedWeightPct.toFixed(1)}%, exceeding your ${profile.maxSingleAssetPct}% cap.`,
    });
  }

  const failedCount = checks.filter((c) => !c.passed).length;
  const presetLabel = GOAL_PRESETS[profile.goal].label;

  if (token.verdict === 'red' || failedCount >= 2) {
    return {
      status: 'mismatch',
      headline: `Not aligned with your ${presetLabel} goal — ${failedCount} rule${failedCount === 1 ? '' : 's'} failed.`,
      estimatedSlippagePct,
      projectedWeightPct,
      checks,
      recommendedAction: `Skip ${token.symbol} swap`,
    };
  }

  if (token.verdict === 'yellow' || failedCount === 1) {
    return {
      status: 'caution',
      headline: `Borderline fit for ${presetLabel} — review the flagged item before approving.`,
      estimatedSlippagePct,
      projectedWeightPct,
      checks,
      recommendedAction: `Approve ${formatUsd(plannedSwapUsd)} ${token.symbol} swap with caution`,
    };
  }

  return {
    status: 'aligned',
    headline: `Aligned with your ${presetLabel} goal — all safety and sizing checks passed.`,
    estimatedSlippagePct,
    projectedWeightPct,
    checks,
    recommendedAction: `Approve ${formatUsd(plannedSwapUsd)} ${token.symbol} swap plan`,
  };
}

export function buildProactiveAlerts(
  digest: WalletDigestResult,
  profile: FinancialProfile,
  decisions: DecisionEntry[]
): AdvisorAlert[] {
  const alerts: AdvisorAlert[] = [];

  if (digest.totalValueUsd <= 0) {
    return alerts;
  }

  // 1. Single-asset concentration alert against goal cap
  for (const h of digest.holdings) {
    const weightPct = (h.valueUsd / digest.totalValueUsd) * 100;
    if (h.category === 'Stablecoin' || h.symbol === 'USDC' || h.symbol === 'USDT') continue;

    if (weightPct > profile.maxSingleAssetPct) {
      const excessUsd = h.valueUsd - (digest.totalValueUsd * profile.maxSingleAssetPct) / 100;
      alerts.push({
        id: `cap-${h.symbol}`,
        level: weightPct > profile.maxSingleAssetPct + 15 ? 'red' : 'yellow',
        title: `${h.symbol} exceeds your ${profile.maxSingleAssetPct}% position cap`,
        detail: `${h.name} (${h.symbol}) currently represents ${weightPct.toFixed(1)}% (${formatUsd(h.valueUsd)}) of your wallet. Trimming ~${formatUsd(Math.max(0, excessUsd))} into USDC or SOL restores your ${GOAL_PRESETS[profile.goal].label} target.`,
        suggestedAction: {
          label: `Approve rebalance plan for ${h.symbol}`,
          summary: `Rebalance ~${formatUsd(Math.max(0, excessUsd))} of ${h.symbol} back within ${profile.maxSingleAssetPct}% target cap.`,
          subject: h.symbol,
        },
      });
    }
  }

  // 2. Stablecoin liquidity buffer check
  const stableUsd = digest.holdings
    .filter((h) => h.category === 'Stablecoin' || h.symbol === 'USDC' || h.symbol === 'USDY')
    .reduce((sum, h) => sum + h.valueUsd, 0);
  const stablePct = (stableUsd / digest.totalValueUsd) * 100;

  if (profile.goal === 'preservation' && stablePct < 25) {
    alerts.push({
      id: 'buffer-low',
      level: 'yellow',
      title: `Cash buffer is ${stablePct.toFixed(1)}% (below 25% preservation target)`,
      detail: `You hold ${formatUsd(stableUsd)} in stable or treasury assets out of ${formatUsd(digest.totalValueUsd)}. Keeping at least 25% liquid cushions Solana volatility.`,
    });
  } else if (stablePct >= 25) {
    alerts.push({
      id: 'buffer-ok',
      level: 'green',
      title: `Healthy ${stablePct.toFixed(1)}% liquid reserve`,
      detail: `${formatUsd(stableUsd)} in stable/yield assets keeps you ready for dips without forced selling.`,
    });
  }

  // 3. Realized vs unrealized profit note
  if (digest.unrealizedPnlUsd > digest.totalValueUsd * 0.15) {
    alerts.push({
      id: 'unrealized-gains',
      level: 'green',
      title: `${formatUsd(digest.unrealizedPnlUsd)} in unrealized gains`,
      detail: `Unrealized profit makes up ${((digest.unrealizedPnlUsd / digest.totalValueUsd) * 100).toFixed(1)}% of your wallet. Consider setting mental take-profit tiers before volatility spikes.`,
    });
  }

  // 4. Context from recent decisions
  if (decisions.length > 0) {
    const latest = decisions[0];
    alerts.push({
      id: 'memory-latest',
      level: 'green',
      title: `Recent memory: ${latest.subject}`,
      detail: `Last recorded decision: "${latest.summary}" (${new Date(latest.timestamp).toLocaleDateString()}).`,
    });
  }

  return alerts;
}

export function answerWalletQuestion(
  rawQuestion: string,
  digest: WalletDigestResult,
  profile: FinancialProfile,
  decisions: DecisionEntry[]
): string {
  const q = rawQuestion.toLowerCase();
  const preset = GOAL_PRESETS[profile.goal];

  if (digest.totalValueUsd <= 0) {
    return (
      "I don't see active holdings on that address yet. Load one of the sample wallets or connect a live wallet with CoinGecko API data so I can inspect your exact balances and trades."
    );
  }

  // Question: Why did wallet move / what happened this week?
  if (q.includes('move') || q.includes('week') || q.includes('happen') || q.includes('why')) {
    const dir = digest.valueChangeWeekUsd >= 0 ? 'gained' : 'dropped';
    const mover = digest.biggestMover;
    const moverSentence = mover
      ? ` The biggest driver over the last 24 hours was ${mover.name} (${mover.symbol}), which moved ${formatPct(mover.change24hPct, { signed: true })} and sits at ${formatUsd(mover.valueUsd)} (${((mover.valueUsd / digest.totalValueUsd) * 100).toFixed(1)}% of your wallet).`
      : '';
    return `Over the past 7 days your wallet ${dir} ${formatUsd(Math.abs(digest.valueChangeWeekUsd))} (${formatPct(digest.valueChangeWeekPct, { signed: true })}), bringing your total to ${formatUsd(digest.totalValueUsd)}.${moverSentence} You executed ${digest.tradeCountWeek} trade${digest.tradeCountWeek === 1 ? '' : 's'} this week.`;
  }

  // Question: Over-concentrated / risk / rebalance?
  if (q.includes('concentrat') || q.includes('risk') || q.includes('rebalance') || q.includes('cap')) {
    const over = digest.holdings
      .filter((h) => h.symbol !== 'USDC' && h.symbol !== 'USDY')
      .map((h) => ({ ...h, weight: (h.valueUsd / digest.totalValueUsd) * 100 }))
      .filter((h) => h.weight > profile.maxSingleAssetPct);

    if (over.length === 0) {
      const largest = [...digest.holdings].sort((a, b) => b.valueUsd - a.valueUsd)[0];
      return `Under your ${preset.label} goal (max ${profile.maxSingleAssetPct}% per non-stable token), your allocation is balanced. Your largest position is ${largest.name} (${largest.symbol}) at ${((largest.valueUsd / digest.totalValueUsd) * 100).toFixed(1)}%.`;
    }

    const details = over
      .map(
        (h) =>
          `${h.symbol} is at ${h.weight.toFixed(1)}% (${formatUsd(h.valueUsd)}), ${formatUsd(h.valueUsd - (digest.totalValueUsd * profile.maxSingleAssetPct) / 100)} above your ${profile.maxSingleAssetPct}% cap`
      )
      .join('; ');
    return `Concentration warning for your ${preset.label} profile: ${details}. Trimming the excess into USDC or a yield asset like USDY would bring your portfolio back within target.`;
  }

  // Question: How much can I safely swap / position size?
  if (q.includes('swap') || q.includes('buy') || q.includes('afford') || q.includes('size')) {
    const maxNewPositionUsd = (digest.totalValueUsd * profile.maxSingleAssetPct) / 100;
    const stableUsd = digest.holdings
      .filter((h) => h.symbol === 'USDC' || h.symbol === 'USDT')
      .reduce((s, h) => s + h.valueUsd, 0);
    return `For a ${preset.label} wallet worth ${formatUsd(digest.totalValueUsd)}, a single non-stable token shouldn't exceed ${profile.maxSingleAssetPct}% (${formatUsd(maxNewPositionUsd)}). You currently have ${formatUsd(stableUsd)} in liquid USDC ready to deploy without selling existing positions—run any target token through Pre-Swap Check first to verify its ${formatUsd(profile.minLiquidityUsd, { compact: true })} pool depth floor.`;
  }

  // Question: Gains / PnL / taxes?
  if (q.includes('gain') || q.includes('pnl') || q.includes('profit') || q.includes('loss') || q.includes('tax')) {
    return `This week you banked ${formatUsd(digest.realizedPnlWeekUsd)} in realized ${digest.realizedPnlWeekUsd >= 0 ? 'gains' : 'losses'} across ${digest.tradeCountWeek} trades, and you are sitting on ${formatUsd(Math.abs(digest.unrealizedPnlUsd))} in unrealized ${digest.unrealizedPnlUsd >= 0 ? 'gains' : 'losses'} across your current holdings.`;
  }

  // Question: Past decisions / history?
  if (q.includes('decision') || q.includes('history') || q.includes('past')) {
    if (decisions.length === 0) {
      return 'You have not logged any approved or skipped swap decisions yet. Check a token or approve a rebalance plan to build your advisor memory.';
    }
    return `You have ${decisions.length} recorded decision${decisions.length === 1 ? '' : 's'}. Most recently: ${decisions[0].subject} — ${decisions[0].summary}.`;
  }

  // Default comprehensive synthesis
  const topHolding = [...digest.holdings].sort((a, b) => b.valueUsd - a.valueUsd)[0];
  return `Your ${formatUsd(digest.totalValueUsd)} wallet is ${formatPct(digest.valueChangeWeekPct, { signed: true })} over the past 7 days under a ${preset.label} profile. ${topHolding ? `Your largest holding is ${topHolding.name} (${topHolding.symbol}) at ${((topHolding.valueUsd / digest.totalValueUsd) * 100).toFixed(1)}%. ` : ''}Ask me about what moved your wallet, concentration risk, safe swap sizing, or realized gains.`;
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
