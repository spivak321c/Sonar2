// Sonar — Pre-swap Scam Check with dollar-first simulation and beginner speed-bump protection.

import { useEffect, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Share2, XCircle } from 'lucide-react';
import { checkToken } from '../lib/verdict';
import { COMFORT_PRESETS, evaluatePersonalFit } from '../lib/advisor';
import { SAMPLE_TOKENS } from '../lib/demoData';
import { formatUsd } from '../lib/format';
import type {
  DecisionEntry,
  TokenCheckResult,
  UserComfortProfile,
  WalletDigestResult,
} from '../lib/types';
import { VerdictCard } from './VerdictCard';
import { Attribution } from './Attribution';

interface Props {
  initialTokenAddress?: string;
  profile: UserComfortProfile;
  activeWallet: WalletDigestResult | null;
  walletVerified: boolean;
  onLogDecision: (entry: Omit<DecisionEntry, 'id' | 'timestamp'>) => void;
}

const DOLLAR_AMOUNTS = [20, 50, 100, 500];

export function PreSwapCheck({
  initialTokenAddress,
  profile,
  activeWallet,
  walletVerified,
  onLogDecision,
}: Props) {
  const [address, setAddress] = useState(initialTokenAddress ?? '');
  const [buyUsd, setBuyUsd] = useState<number>(50);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TokenCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speedBumpText, setSpeedBumpText] = useState('');
  const [safeConfirm, setSafeConfirm] = useState(false);
  const [decisionStatus, setDecisionStatus] = useState<'approved' | 'skipped' | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function runCheck(addr: string) {
    const clean = addr.trim();
    if (!clean) return;
    setAddress(clean);
    setLoading(true);
    setError(null);
    setResult(null);
    setSpeedBumpText('');
    setSafeConfirm(false);
    setDecisionStatus(null);
    try {
      const r = await checkToken(clean);
      setResult(r);
    } catch {
      setError('Could not inspect that address. Double check what you pasted and try again.');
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
    ? evaluatePersonalFit(result, profile, buyUsd, activeWallet)
    : null;

  const canApprove = personalFit
    ? personalFit.needsSpeedBump
      ? speedBumpText.trim().toUpperCase() === 'RISK'
      : safeConfirm
    : false;

  function handleShareLink() {
    if (!result) return;
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'check');
    url.searchParams.set('token', result.address);
    navigator.clipboard?.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function handleRecord(kind: 'buy_approved' | 'buy_skipped') {
    if (!result || !personalFit) return;
    onLogDecision({
      type: kind,
      subject: `${result.name} (${result.symbol})`,
      verdict: result.verdict,
      amountUsd: buyUsd,
      comfortLevel: profile.level,
      walletSigned: walletVerified,
      summary:
        kind === 'buy_approved'
          ? `Decided to buy ${formatUsd(buyUsd)} (${COMFORT_PRESETS[profile.level].label})`
          : `Skipped buying ${formatUsd(buyUsd)} — ${personalFit.headline}`,
    });
    setDecisionStatus(kind === 'buy_approved' ? 'approved' : 'skipped');
  }

  return (
    <div>
      <div className="bg-white border border-[#e5e4de] rounded-2xl p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#161816]">
              Scam & safety check
            </h1>
            <p className="text-sm text-[#575955] mt-1 max-w-2xl">
              Paste a coin link or address someone sent you, pick how many dollars you’re thinking
              of putting in, and get a straight answer before spending a cent.
            </p>
          </div>

          {result && (
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#161816] bg-[#f7f7f4] hover:bg-[#efeee8] border border-[#e5e4de] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Share check with a friend</span>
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
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono bg-white border border-[#d6d4cc] rounded-xl text-[#161816] placeholder:font-sans placeholder:text-[#7c7e78]"
            placeholder="Paste a Solana coin address…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-label="Solana coin address"
          />

          <div className="inline-flex items-center gap-1 p-1 bg-[#f2f1ec] rounded-xl shrink-0">
            {DOLLAR_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setBuyUsd(amt)}
                className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg transition-colors cursor-pointer ${
                  buyUsd === amt
                    ? 'bg-white text-[#161816] shadow-xs font-bold'
                    : 'text-[#575955] hover:text-[#161816]'
                }`}
              >
                ${amt}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Checking…' : 'Check this coin'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#575955]">
          <span>Try one:</span>
          {SAMPLE_TOKENS.map((s) => {
            const active = result?.address.toLowerCase() === s.address.toLowerCase();
            return (
              <button
                key={s.address}
                type="button"
                onClick={() => runCheck(s.address)}
                className={`px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#161816] text-white border-[#161816] font-medium'
                    : 'bg-white text-[#161816] border-[#e5e4de] hover:border-[#b8b6ad]'
                }`}
              >
                {s.label} · {s.hint}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#fef2f2] border border-[#fecaca] text-[#7f1d1d] rounded-2xl text-sm mb-6">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-7 h-72 bg-white border border-[#e5e4de] rounded-2xl" />
          <div className="lg:col-span-5 h-72 bg-white border border-[#e5e4de] rounded-2xl" />
        </div>
      )}

      {!loading && result && personalFit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <VerdictCard result={result} />
          </div>

          {/* Right column: Dollar-first sanity check + Protective Speed Bump */}
          <div className="lg:col-span-5 bg-white border border-[#e5e4de] rounded-2xl p-6">
            <div className="pb-4 border-b border-[#efeee8]">
              <div className="text-xs font-semibold text-[#1d4ed8]">
                If you put {formatUsd(buyUsd)} in · {COMFORT_PRESETS[profile.level].label}
              </div>
              <h2 className="text-lg font-bold text-[#161816] mt-1">{personalFit.headline}</h2>
            </div>

            {/* Dollar-to-coin sanity check */}
            <div className="my-4 py-3.5 px-4 bg-[#f7f7f4] border border-[#e5e4de] rounded-xl space-y-2 text-xs">
              {personalFit.estimatedCoinsReceived !== null && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#575955]">Your {formatUsd(buyUsd)} gets about</span>
                  <span className="font-mono tabular-nums font-bold text-[#161816]">
                    {personalFit.estimatedCoinsReceived >= 100
                      ? Math.round(personalFit.estimatedCoinsReceived).toLocaleString()
                      : personalFit.estimatedCoinsReceived.toFixed(2)}{' '}
                    {result.symbol}
                  </span>
                </div>
              )}
              <p className="text-[#454743] leading-relaxed">{personalFit.cashOutRiskNote}</p>
            </div>

            <ul className="space-y-3 mb-5">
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
                    <div className="font-semibold text-[#161816] text-xs">{c.question}</div>
                    <div className="text-xs text-[#575955] leading-relaxed mt-0.5">
                      {c.plainAnswer}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Protective Speed Bump / Decision Saver */}
            <div className="pt-4 border-t border-[#efeee8]">
              {decisionStatus ? (
                <div
                  className={`p-3.5 rounded-xl text-xs leading-relaxed flex items-center gap-2 ${
                    decisionStatus === 'approved'
                      ? 'bg-[#f0fdf4] border border-[#bbf7d0] text-[#14532d]'
                      : 'bg-[#f7f7f4] border border-[#e5e4de] text-[#161816]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {decisionStatus === 'approved'
                      ? `Saved your ${formatUsd(buyUsd)} buy choice for ${result.symbol} in Past Choices.`
                      : `Smart move—saved that you skipped ${result.symbol}.`}
                  </span>
                </div>
              ) : personalFit.needsSpeedBump ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-[#78350f] text-xs leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Protective speed bump:</strong> This coin failed safety checks for
                      your comfort level. To log a buy anyway, type <strong>RISK</strong> below.
                    </span>
                  </div>

                  <input
                    type="text"
                    value={speedBumpText}
                    onChange={(e) => setSpeedBumpText(e.target.value)}
                    placeholder='Type "RISK" to unlock buy log'
                    aria-label="Type RISK to confirm risky decision"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#d6d4cc] rounded-lg text-[#161816]"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleRecord('buy_skipped')}
                      className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#161816] hover:bg-black rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Skip this coin
                    </button>
                    <button
                      type="button"
                      disabled={!canApprove}
                      onClick={() => handleRecord('buy_approved')}
                      className="px-4 py-2.5 text-xs font-semibold text-[#b91c1c] bg-white border border-[#fecaca] hover:bg-[#fef2f2] rounded-xl transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      Log risky buy anyway
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="flex items-start gap-2.5 text-xs text-[#575955] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={safeConfirm}
                      onChange={(e) => setSafeConfirm(e.target.checked)}
                      className="mt-0.5 rounded border-[#d6d4cc] text-[#1d4ed8]"
                    />
                    <span>
                      I read the safety checks and want to save my {formatUsd(buyUsd)} buy plan
                      (read-only note; no transaction is sent).
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!canApprove}
                      onClick={() => handleRecord('buy_approved')}
                      className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      Save {formatUsd(buyUsd)} buy plan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRecord('buy_skipped')}
                      className="px-4 py-2.5 text-xs font-medium text-[#575955] bg-white border border-[#e5e4de] hover:bg-[#f7f7f4] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Skip for now
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Attribution demo={result?.demo ?? true} />
    </div>
  );
}
