// Shared types for Sonar — plain-English Solana wallet advisor.

export type VerdictLevel = 'green' | 'yellow' | 'red';

export type FinancialGoal = 'preservation' | 'balanced' | 'alpha';

export interface FinancialProfile {
  goal: FinancialGoal;
  minLiquidityUsd: number;
  minPoolAgeHours: number;
  maxSingleAssetPct: number;
  maxTop10HolderPct: number;
  requireRevokedAuthorities: boolean;
}

export interface VerdictReason {
  level: VerdictLevel;
  text: string;
}

export interface TokenCheckResult {
  address: string;
  name: string;
  symbol: string;
  category?: string;
  priceUsd: number | null;
  mintAuthorityRevoked: boolean | null;
  freezeAuthorityRevoked: boolean | null;
  topPoolLiquidityUsd: number | null;
  topPoolAgeHours: number | null;
  top10HolderSharePct: number | null;
  buyVsSellRatio24h: number | null;
  verdict: VerdictLevel;
  reasons: VerdictReason[];
  demo: boolean;
}

export interface PersonalFitEvaluation {
  status: 'aligned' | 'caution' | 'mismatch';
  headline: string;
  estimatedSlippagePct: number | null;
  projectedWeightPct: number | null;
  checks: Array<{
    label: string;
    passed: boolean;
    detail: string;
  }>;
  recommendedAction: string;
}

export interface WalletHolding {
  symbol: string;
  name: string;
  valueUsd: number;
  change24hPct: number;
  category?: 'Core' | 'DeFi' | 'Stablecoin' | 'RWA' | 'Long Tail';
}

export interface WalletDigestResult {
  address: string;
  totalValueUsd: number;
  valueChangeWeekUsd: number;
  valueChangeWeekPct: number;
  realizedPnlWeekUsd: number;
  unrealizedPnlUsd: number;
  biggestMover: WalletHolding | null;
  tradeCountWeek: number;
  holdings: WalletHolding[];
  note: string;
  demo: boolean;
}

export interface AdvisorAlert {
  id: string;
  level: VerdictLevel;
  title: string;
  detail: string;
  suggestedAction?: {
    label: string;
    summary: string;
    subject: string;
  };
}

export interface DecisionEntry {
  id: string;
  timestamp: string;
  type: 'swap_approved' | 'swap_skipped' | 'rebalance_approved';
  subject: string;
  verdict: VerdictLevel;
  summary: string;
  amountUsd?: number;
  goal: FinancialGoal;
  walletSigned?: boolean;
}
