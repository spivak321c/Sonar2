// Shared types for Sonar — plain-English Solana money friend for everyday users.

export type VerdictLevel = 'green' | 'yellow' | 'red';

export type ComfortLevel = 'safe' | 'steady' | 'explore';

export type MoneyBucket = 'cash' | 'core' | 'wildcard';

export interface UserComfortProfile {
  level: ComfortLevel;
  minLiquidityUsd: number;
  minPoolAgeHours: number;
  maxSingleCoinPct: number;
  maxWildcardPct: number;
  allowCreatorControls: boolean;
}

export interface VerdictReason {
  level: VerdictLevel;
  question: string;
  text: string;
  technicalDetail?: string;
}

export interface TokenCheckResult {
  address: string;
  name: string;
  symbol: string;
  plainSummary?: string;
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
  estimatedCoinsReceived: number | null;
  cashOutRiskNote: string;
  projectedWeightPct: number | null;
  needsSpeedBump: boolean;
  checks: Array<{
    question: string;
    passed: boolean;
    plainAnswer: string;
  }>;
}

export interface WalletHolding {
  symbol: string;
  name: string;
  valueUsd: number;
  change24hPct: number;
  bucket?: MoneyBucket;
  plainDescription?: string;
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

export interface AdvisorNudge {
  id: string;
  level: VerdictLevel;
  title: string;
  detail: string;
  action?: {
    label: string;
    summary: string;
    subject: string;
  };
}

export interface DecisionEntry {
  id: string;
  timestamp: string;
  type: 'buy_approved' | 'buy_skipped' | 'tidy_approved';
  subject: string;
  verdict: VerdictLevel;
  summary: string;
  amountUsd?: number;
  comfortLevel: ComfortLevel;
  walletSigned?: boolean;
}
