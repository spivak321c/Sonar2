// Sonar — Wallet Financial Advisor view (Solana Request for Startups core).
// Combines CoinGecko PnL/trade data, goal-based alerts, interactive Q&A,
// holdings allocation diagnostics, and approval-gated rebalance logging.

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { buildWeeklyDigest, fetchMarketPulse, type MarketPulseItem } from '../lib/digest';
import {
  answerWalletQuestion,
  buildProactiveAlerts,
  GOAL_PRESETS,
} from '../lib/advisor';
import { SAMPLE_WALLETS } from '../lib/demoData';
import { formatPct, formatUsd, shortAddress } from '../lib/format';
import type {
  DecisionEntry,
  FinancialProfile,
  WalletDigestResult,
} from '../lib/types';
import { WalletConnect } from './WalletConnect';
import { Attribution } from './Attribution';

interface Props {
  profile: FinancialProfile;
  activeWallet: WalletDigestResult | null;
  onWalletLoaded: (wallet: WalletDigestResult) => void;
  decisions: DecisionEntry[];
  walletVerified: boolean;
  onVerifiedChange: (verified: boolean) => void;
  onLogDecision: (entry: Omit<DecisionEntry, 'id' | 'timestamp'>) => void;
}

const QUICK_QUESTIONS = [
  'Why did my wallet move this week?',
  'Am I over-concentrated in any token?',
  'How much can I safely put into a new swap?',
  'Summarize my realized and unrealized gains',
];

export function WalletAdvisor({
  profile,
  activeWallet,
  onWalletLoaded,
  decisions,
  walletVerified,
  onVerifiedChange,
  onLogDecision,
}: Props) {
  const [address, setAddress] = useState(activeWallet?.address ?? SAMPLE_WALLETS[0].address);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);
  const [pulse, setPulse] = useState<MarketPulseItem[]>([]);
  const [approvedAlertIds, setApprovedAlertIds] = useState<Record<string, boolean>>({});

  async function loadWallet(addr: string) {
    const clean = addr.trim();
    if (!clean) return;
    setAddress(clean);
    setLoading(true);
    setError(null);
    try {
      const digest = await buildWeeklyDigest(clean);
      onWalletLoaded(digest);
      setQaHistory([]);
    } catch {
      setError('Could not analyze that wallet address. Verify the address and try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!activeWallet) {
      loadWallet(SAMPLE_WALLETS[0].address);
    }
    fetchMarketPulse().then((r) => setPulse(r.items));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleAsk(rawQ: string) {
    const cleanQ = rawQ.trim();
    if (!cleanQ || !activeWallet) return;
    const answer = answerWalletQuestion(cleanQ, activeWallet, profile, decisions);
    setQaHistory((prev) => [{ q: cleanQ, a: answer }, ...prev].slice(0, 6));
    setQuestion('');
  }

  const alerts = activeWallet
    ? buildProactiveAlerts(activeWallet, profile, decisions)
    : [];

  return (
    <div>
      {/* Address / Wallet Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Wallet financial advisor
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Connect your Solana wallet or inspect any public address. Sonar monitors your
              positions against your{' '}
              <span className="font-medium text-slate-900">
                {GOAL_PRESETS[profile.goal].label}
              </span>{' '}
              profile and explains movements in plain English.
            </p>
          </div>
        </div>

        <WalletConnect onUseAddress={loadWallet} onVerifiedChange={onVerifiedChange} />

        <form
          className="flex flex-col sm:flex-row gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            loadWallet(address);
          }}
        >
          <input
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:font-sans placeholder:text-slate-400"
            placeholder="Paste any public Solana wallet address…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-label="Solana wallet address"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Analyzing…' : 'Analyze wallet'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Samples:</span>
          {SAMPLE_WALLETS.map((w) => {
            const active = activeWallet?.address.toLowerCase() === w.address.toLowerCase();
            return (
              <button
                key={w.address}
                type="button"
                onClick={() => loadWallet(w.address)}
                className={`px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 font-medium'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {w.label}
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
        <div className="space-y-6 animate-pulse">
          <div className="h-24 bg-white border border-slate-200 rounded-xl" />
          <div className="h-64 bg-white border border-slate-200 rounded-xl" />
        </div>
      )}

      {!loading && activeWallet && (
        <div className="space-y-6">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs text-slate-500">Total wallet value</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {formatUsd(activeWallet.totalValueUsd)}
              </div>
              <div className="text-xs text-slate-500 font-mono mt-1">
                {shortAddress(activeWallet.address, 5)}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs text-slate-500">7-day net change</div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                  activeWallet.valueChangeWeekUsd >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                }`}
              >
                {activeWallet.valueChangeWeekUsd >= 0 ? '+' : '-'}
                {formatUsd(Math.abs(activeWallet.valueChangeWeekUsd))}
              </div>
              <div className="text-xs text-slate-600 font-mono tabular-nums mt-1">
                {formatPct(activeWallet.valueChangeWeekPct, { signed: true })}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs text-slate-500">Realized PnL (7d)</div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                  activeWallet.realizedPnlWeekUsd >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                }`}
              >
                {activeWallet.realizedPnlWeekUsd >= 0 ? '+' : '-'}
                {formatUsd(Math.abs(activeWallet.realizedPnlWeekUsd))}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                Across {activeWallet.tradeCountWeek} trade{activeWallet.tradeCountWeek === 1 ? '' : 's'}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs text-slate-500">Unrealized PnL</div>
              <div
                className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                  activeWallet.unrealizedPnlUsd >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                }`}
              >
                {activeWallet.unrealizedPnlUsd >= 0 ? '+' : '-'}
                {formatUsd(Math.abs(activeWallet.unrealizedPnlUsd))}
              </div>
              <div className="text-xs text-slate-500 mt-1">Open positions</div>
            </div>
          </div>

          {/* 2-Column Main Advisor Area */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Ask Sonar Interactive Advisor */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0f5132] mb-1">
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Interactive wallet advisor</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Ask anything about your holdings or goal rules
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {activeWallet.note}
              </p>

              <form
                className="mt-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAsk(question);
                }}
              >
                <input
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400"
                  placeholder="Ask e.g. “Am I over-concentrated in any token?”"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  aria-label="Ask Sonar a question about your wallet"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ask</span>
                </button>
              </form>

              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAsk(q)}
                    className="px-2.5 py-1 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {qaHistory.length > 0 && (
                <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
                  {qaHistory.map((item, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                      <div className="text-xs font-semibold text-slate-500 mb-1">
                        You asked: {item.q}
                      </div>
                      <p className="text-sm text-slate-900 leading-relaxed">{item.a}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Proactive Monitoring & Approval-Gated Rebalance Proposals */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs font-semibold text-slate-500 mb-1">
                Proactive monitoring · {GOAL_PRESETS[profile.goal].label}
              </div>
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                Alerts & recommended actions
              </h2>

              {alerts.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Load a wallet with active holdings to receive goal-based concentration and
                  reserve alerts.
                </p>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert) => {
                    const isRed = alert.level === 'red';
                    const isYellow = alert.level === 'yellow';
                    const Icon = isRed
                      ? ShieldAlert
                      : isYellow
                        ? AlertTriangle
                        : CheckCircle2;
                    const colorClass = isRed
                      ? 'bg-[#fef2f2] border-[#fecaca] text-[#7f1d1d]'
                      : isYellow
                        ? 'bg-[#fffbeb] border-[#fde68a] text-[#78350f]'
                        : 'bg-[#f0fdf4] border-[#bbf7d0] text-[#14532d]';

                    const approved = approvedAlertIds[alert.id];

                    return (
                      <div key={alert.id} className={`p-3.5 rounded-lg border text-sm ${colorClass}`}>
                        <div className="flex items-start gap-2.5">
                          <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="flex-1">
                            <div className="font-semibold">{alert.title}</div>
                            <p className="text-xs mt-1 leading-relaxed opacity-90">
                              {alert.detail}
                            </p>
                            {alert.suggestedAction && (
                              <div className="mt-2.5">
                                {approved ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    Rebalance plan approved & logged
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onLogDecision({
                                        type: 'rebalance_approved',
                                        subject: alert.suggestedAction!.subject,
                                        verdict: alert.level,
                                        goal: profile.goal,
                                        walletSigned: walletVerified,
                                        summary: alert.suggestedAction!.summary,
                                      });
                                      setApprovedAlertIds((prev) => ({
                                        ...prev,
                                        [alert.id]: true,
                                      }));
                                    }}
                                    className="px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                                  >
                                    {alert.suggestedAction.label}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Holdings Table */}
          {activeWallet.holdings.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Portfolio allocation</h2>
                <span className="text-xs text-slate-500">
                  Max non-stable single-asset target: {profile.maxSingleAssetPct}%
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-6">Asset</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Value</th>
                      <th className="py-3 px-4 text-right">Weight</th>
                      <th className="py-3 px-4 text-right">24h Change</th>
                      <th className="py-3 px-6 text-right">Goal status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeWallet.holdings.map((h) => {
                      const weight =
                        activeWallet.totalValueUsd > 0
                          ? (h.valueUsd / activeWallet.totalValueUsd) * 100
                          : 0;
                      const isStable =
                        h.category === 'Stablecoin' || h.symbol === 'USDC' || h.symbol === 'USDY';
                      const overCap = !isStable && weight > profile.maxSingleAssetPct;

                      return (
                        <tr key={h.symbol} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-6 font-medium text-slate-900">
                            {h.name}{' '}
                            <span className="text-slate-500 font-normal">({h.symbol})</span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">{h.category ?? 'Token'}</td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            {formatUsd(h.valueUsd)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {weight.toFixed(1)}%
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-mono tabular-nums ${
                              h.change24hPct > 0
                                ? 'text-[#15803d]'
                                : h.change24hPct < 0
                                  ? 'text-[#b91c1c]'
                                  : 'text-slate-500'
                            }`}
                          >
                            {formatPct(h.change24hPct, { signed: true })}
                          </td>
                          <td className="py-3.5 px-6 text-right text-xs font-medium">
                            {isStable ? (
                              <span className="text-slate-600">Reserve</span>
                            ) : overCap ? (
                              <span className="text-[#b45309]">Above {profile.maxSingleAssetPct}% cap</span>
                            ) : (
                              <span className="text-[#15803d]">Within target</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CoinGecko Market Pulse Reference Strip */}
          {pulse.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-semibold text-slate-500">
                Solana market reference
              </span>
              <div className="flex flex-wrap items-center gap-6 text-xs">
                {pulse.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 font-mono tabular-nums">
                    <span className="font-semibold text-slate-900">{item.symbol}</span>
                    <span className="text-slate-700">{formatUsd(item.priceUsd)}</span>
                    <span
                      className={
                        item.change24hPct >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                      }
                    >
                      {formatPct(item.change24hPct, { signed: true })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Attribution demo={activeWallet?.demo ?? true} />
    </div>
  );
}
