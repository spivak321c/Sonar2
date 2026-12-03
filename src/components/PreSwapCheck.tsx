// Sonar — Pre-swap check view with goal-fit analysis, swap sizing simulation, and approval gate.

import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Share2, XCircle } from 'lucide-react';
import { checkToken } from '../lib/verdict';
import { evaluatePersonalFit, GOAL_PRESETS } from '../lib/advisor';
import { SAMPLE_TOKENS } from '../lib/demoData';
import { formatUsd } from '../lib/format';
import type {
  DecisionEntry,
  FinancialProfile,
  TokenCheckResult,
  WalletDigestResult,
} from '../lib/types';
import { VerdictCard } from './VerdictCard';
import { Attribution } from './Attribution';

interface Props {
  initialTokenAddress?: string;
  profile: FinancialProfile;
  activeWallet: WalletDigestResult | null;
  walletVerified: boolean;
  onLogDecision: (entry: Omit<DecisionEntry, 'id' | 'timestamp'>) => void;
}

const SWAP_AMOUNTS = [100, 250, 1000, 2500];

export function PreSwapCheck({
  initialTokenAddress,
  profile,
  activeWallet,
  walletVerified,
  onLogDecision,
}: Props) {
  const [address, setAddress] = useState(initialTokenAddress ?? '');
  const [swapUsd, setSwapUsd] = useState<number>(250);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TokenCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [decisionStatus, setDecisionStatus] = useState<'approved' | 'skipped' | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function runCheck(addr: string) {
    const clean = addr.trim();
    if (!clean) return;
    setAddress(clean);
    setLoading(true);
    setError(null);
    setResult(null);
    setConsentChecked(false);
    setDecisionStatus(null);
    try {
      const r = await checkToken(clean);
      setResult(r);
    } catch {
      setError('Could not inspect that token address. Check the address format and try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialTokenAddress) {
      runCheck(initialTokenAddress);
    } else {
      runCheck(SAMPLE_TOKENS[0].address);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTokenAddress]);

  const personalFit = result
    ? evaluatePersonalFit(result, profile, swapUsd, activeWallet)
    : null;

  function handleShareLink() {
    if (!result) return;
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'check');
    url.searchParams.set('token', result.address);
    navigator.clipboard?.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function handleApproveOrSkip(kind: 'swap_approved' | 'swap_skipped') {
    if (!result || !personalFit) return;
    onLogDecision({
      type: kind,
      subject: `${result.name} (${result.symbol})`,
      verdict: result.verdict,
      amountUsd: swapUsd,
      goal: profile.goal,
      walletSigned: walletVerified,
      summary:
        kind === 'swap_approved'
          ? `Approved ${formatUsd(swapUsd)} swap plan under ${GOAL_PRESETS[profile.goal].label}`
          : `Skipped ${formatUsd(swapUsd)} swap (${personalFit.headline})`,
    });
    setDecisionStatus(kind === 'swap_approved' ? 'approved' : 'skipped');
  }

  return (
    <div>
      <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Pre-swap safety & goal check
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Paste any Solana SPL token or tokenized RWA address. Sonar inspects mint/freeze
              authorities, pool depth, age, holder concentration, and 24h trade flow against your{' '}
              <span className="font-medium text-slate-900">
                {GOAL_PRESETS[profile.goal].label}
              </span>{' '}
              rules.
            </p>
          </div>

          {result && (
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Share check link</span>
                </>
              )}
            </button>
          )}
        </div>

        <form
          className="flex flex-col sm:flex-row gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            runCheck(address);
          }}
        >
          <input
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:font-sans placeholder:text-slate-400"
            placeholder="Paste a Solana token mint address…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-label="Solana token address"
          />

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            {SWAP_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setSwapUsd(amt)}
                className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                  swapUsd === amt
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ${amt}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Inspecting…' : 'Check token'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Samples:</span>
          {SAMPLE_TOKENS.map((s) => {
            const active = result?.address.toLowerCase() === s.address.toLowerCase();
            return (
              <button
                key={s.address}
                type="button"
                onClick={() => runCheck(s.address)}
                className={`px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 font-medium'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#fef2f2] border border-[#fecaca] text-[#7f1d1d] rounded-xl text-sm mb-6">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-7 h-72 bg-white border border-slate-200 rounded-xl" />
          <div className="lg:col-span-5 h-72 bg-white border border-slate-200 rounded-xl" />
        </div>
      )}

      {!loading && result && personalFit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <VerdictCard result={result} />
          </div>

          {/* Right column: Goal Fit + Explicit Approval Gate */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <div className="pb-4 border-b border-slate-100">
              <div className="text-xs font-semibold text-[#0f5132]">
                Personal fit · {GOAL_PRESETS[profile.goal].label}
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                {formatUsd(swapUsd)} swap impact analysis
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{personalFit.headline}</p>
            </div>

            {/* Simulated sizing metrics */}
            <div className="grid grid-cols-2 gap-3 my-4 py-3 px-3.5 bg-slate-50 border border-slate-200/80 rounded-lg text-xs">
              <div>
                <div className="text-slate-500">Est. price impact</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {personalFit.estimatedSlippagePct !== null
                    ? `${personalFit.estimatedSlippagePct < 0.01 ? '<0.01' : personalFit.estimatedSlippagePct.toFixed(2)}%`
                    : '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Post-swap wallet weight</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {personalFit.projectedWeightPct !== null
                    ? `${personalFit.projectedWeightPct.toFixed(1)}% (cap ${profile.maxSingleAssetPct}%)`
                    : `Load wallet to calculate`}
                </div>
              </div>
            </div>

            <ul className="space-y-2.5 mb-5">
              {personalFit.checks.map((c, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm">
                  {c.passed ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="w-4 h-4 text-[#b91c1c] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <div className="font-medium text-slate-900">{c.label}</div>
                    <div className="text-xs text-slate-600 leading-relaxed">{c.detail}</div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Explicit approval gate */}
            <div className="pt-4 border-t border-slate-100">
              {decisionStatus ? (
                <div
                  className={`p-3.5 rounded-lg text-sm flex items-center gap-2 ${
                    decisionStatus === 'approved'
                      ? 'bg-[#f0fdf4] border border-[#bbf7d0] text-[#14532d]'
                      : 'bg-slate-50 border border-slate-200 text-slate-700'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {decisionStatus === 'approved'
                      ? `Approved ${formatUsd(swapUsd)} swap plan recorded in your Decision Log.`
                      : `Logged skipped swap for ${result.symbol} in your Decision Log.`}
                  </span>
                </div>
              ) : (
                <>
                  <label className="flex items-start gap-2.5 text-xs text-slate-600 mb-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#0f5132] focus:ring-[#0f5132]"
                    />
                    <span>
                      I reviewed these onchain signals and explicitly approve logging this swap
                      decision (read-only simulation; no funds move).
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!consentChecked}
                      onClick={() => handleApproveOrSkip('swap_approved')}
                      className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      Approve swap plan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveOrSkip('swap_skipped')}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Skip swap
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <Attribution demo={result?.demo ?? true} />
    </div>
  );
}
