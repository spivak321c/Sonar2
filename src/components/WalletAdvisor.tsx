// Sonar — "My Money" view for Solana newcomers.
// Sorts coins into 3 plain buckets (Digital Dollars, Mainstream Crypto, Wildcards),
// recommends which coin to spend for everyday purchases, and answers normal questions.

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  buildWeeklyDigest,
  classifyBucket,
  fetchMarketPulse,
  type MarketPulseItem,
} from '../lib/digest';
import {
  answerBeginnerQuestion,
  buildWalletNudges,
  COMFORT_PRESETS,
  recommendWhatToSpend,
  summarizeBuckets,
} from '../lib/advisor';
import { SAMPLE_WALLETS } from '../lib/demoData';
import { formatPct, formatUsd, shortAddress } from '../lib/format';
import type {
  DecisionEntry,
  MoneyBucket,
  UserComfortProfile,
  WalletDigestResult,
} from '../lib/types';
import { WalletConnect } from './WalletConnect';
import { Attribution } from './Attribution';

interface Props {
  profile: UserComfortProfile;
  activeWallet: WalletDigestResult | null;
  onWalletLoaded: (wallet: WalletDigestResult) => void;
  decisions: DecisionEntry[];
  walletVerified: boolean;
  onVerifiedChange: (verified: boolean) => void;
  onLogDecision: (entry: Omit<DecisionEntry, 'id' | 'timestamp'>) => void;
}

const BUCKET_INFO: Record<
  MoneyBucket,
  { title: string; subtitle: string; barColor: string; dotColor: string }
> = {
  cash: {
    title: 'Digital Dollars (Safe & Steady)',
    subtitle: 'Stays close to $1.00 — great for everyday spending or waiting calmly.',
    barColor: 'bg-[#0d9488]',
    dotColor: 'text-[#0d9488]',
  },
  core: {
    title: 'Mainstream Solana Coins',
    subtitle: 'Established coins people use across Solana every day.',
    barColor: 'bg-[#1d4ed8]',
    dotColor: 'text-[#1d4ed8]',
  },
  wildcard: {
    title: 'Wildcard Coins (Fast Swings)',
    subtitle: 'Meme or smaller coins that can jump or drop quickly.',
    barColor: 'bg-[#d97706]',
    dotColor: 'text-[#b45309]',
  },
};

const QUICK_QUESTIONS = [
  'Why did my money move this week?',
  'Do I have too much in risky coins?',
  'Which coin should I spend for a $50 coffee or bill?',
  'How much safe cash do I have right now?',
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
  const [spendTestUsd, setSpendTestUsd] = useState<number>(50);
  const [pulse, setPulse] = useState<MarketPulseItem[]>([]);
  const [approvedNudges, setApprovedNudges] = useState<Record<string, boolean>>({});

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
      setError('Could not load that wallet address. Check what you pasted and try again.');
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
    const answer = answerBeginnerQuestion(cleanQ, activeWallet, profile, decisions);
    setQaHistory((prev) => [{ q: cleanQ, a: answer }, ...prev].slice(0, 5));
    setQuestion('');
  }

  const buckets = activeWallet ? summarizeBuckets(activeWallet) : null;
  const nudges = activeWallet ? buildWalletNudges(activeWallet, profile, decisions) : [];

  return (
    <div>
      {/* Top Wallet Picker */}
      <div className="bg-white border border-[#e5e4de] rounded-2xl p-6 mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#161816]">
          My money in plain English
        </h1>
        <p className="text-sm text-[#575955] mt-1 max-w-2xl mb-4">
          Connect Phantom or Solflare, or try a sample wallet. Sonar sorts everything into safe
          spending cash, mainstream crypto, and risky wildcards.
        </p>

        <WalletConnect onUseAddress={loadWallet} onVerifiedChange={onVerifiedChange} />

        <form
          className="flex flex-col sm:flex-row gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            loadWallet(address);
          }}
        >
          <input
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono bg-white border border-[#d6d4cc] rounded-xl text-[#161816] placeholder:font-sans placeholder:text-[#7c7e78]"
            placeholder="Paste any public Solana wallet address…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-label="Solana wallet address"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Reading wallet…' : 'Show my money'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#575955]">
          <span>Try a sample wallet:</span>
          {SAMPLE_WALLETS.map((w) => {
            const active = activeWallet?.address.toLowerCase() === w.address.toLowerCase();
            return (
              <button
                key={w.address}
                type="button"
                onClick={() => loadWallet(w.address)}
                className={`px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#161816] text-white border-[#161816] font-medium'
                    : 'bg-white text-[#161816] border-[#e5e4de] hover:border-[#b8b6ad]'
                }`}
              >
                {w.label}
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
        <div className="space-y-6 animate-pulse">
          <div className="h-36 bg-white border border-[#e5e4de] rounded-2xl" />
          <div className="h-64 bg-white border border-[#e5e4de] rounded-2xl" />
        </div>
      )}

      {!loading && activeWallet && buckets && (
        <div className="space-y-6">
          {/* 1. Big Friendly Wallet Total + 3-Bucket Visual Money Map */}
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
              <div>
                <div className="text-xs font-medium text-[#575955]">
                  Total in wallet ·{' '}
                  <span className="font-mono">{shortAddress(activeWallet.address, 5)}</span>
                </div>
                <div className="text-4xl font-bold font-mono tabular-nums text-[#161816] mt-1">
                  {formatUsd(activeWallet.totalValueUsd)}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-xs text-[#575955]">This week’s change</div>
                <div
                  className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                    activeWallet.valueChangeWeekUsd >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {activeWallet.valueChangeWeekUsd >= 0 ? '+' : '-'}
                  {formatUsd(Math.abs(activeWallet.valueChangeWeekUsd))} (
                  {formatPct(activeWallet.valueChangeWeekPct, { signed: true })})
                </div>
              </div>
            </div>

            {activeWallet.totalValueUsd > 0 && (
              <>
                {/* Tangible Horizontal Split Bar */}
                <div
                  className="h-3.5 w-full rounded-full overflow-hidden flex bg-[#f2f1ec] mb-4"
                  aria-label="Wallet split across three buckets"
                >
                  {buckets.cashPct > 0 && (
                    <div
                      className="bg-[#0d9488] h-full"
                      style={{ width: `${buckets.cashPct}%` }}
                    />
                  )}
                  {buckets.corePct > 0 && (
                    <div
                      className="bg-[#1d4ed8] h-full"
                      style={{ width: `${buckets.corePct}%` }}
                    />
                  )}
                  {buckets.wildcardPct > 0 && (
                    <div
                      className="bg-[#d97706] h-full"
                      style={{ width: `${buckets.wildcardPct}%` }}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div className="p-3.5 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
                    <div className="text-xs font-semibold text-[#0d9488]">
                      Digital Dollars · {buckets.cashPct.toFixed(0)}%
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#161816] mt-0.5">
                      {formatUsd(buckets.cashUsd)}
                    </div>
                    <div className="text-xs text-[#575955] mt-0.5">
                      Steady spending & savings cash
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
                    <div className="text-xs font-semibold text-[#1d4ed8]">
                      Mainstream Crypto · {buckets.corePct.toFixed(0)}%
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#161816] mt-0.5">
                      {formatUsd(buckets.coreUsd)}
                    </div>
                    <div className="text-xs text-[#575955] mt-0.5">
                      Everyday Solana apps & SOL
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
                    <div className="text-xs font-semibold text-[#b45309]">
                      Wildcards · {buckets.wildcardPct.toFixed(0)}%
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#161816] mt-0.5">
                      {formatUsd(buckets.wildcardUsd)}
                    </div>
                    <div className="text-xs text-[#575955] mt-0.5">
                      Fast-moving or meme coins
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 2. Ask Your Wallet Friend + Helpful Nudges */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#e5e4de] rounded-2xl p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1d4ed8] mb-1">
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ask your wallet friend</span>
              </div>
              <h2 className="text-lg font-bold text-[#161816]">
                Plain-English answers about your money
              </h2>
              <p className="text-sm text-[#454743] mt-1 leading-relaxed">{activeWallet.note}</p>

              <form
                className="mt-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAsk(question);
                }}
              >
                <input
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-white border border-[#d6d4cc] rounded-xl text-[#161816] placeholder:text-[#7c7e78]"
                  placeholder="Ask e.g. “Do I have too much in risky coins?”"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  aria-label="Ask a plain-English question about your wallet"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors shrink-0 cursor-pointer"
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
                    className="px-3 py-1.5 text-xs text-[#161816] bg-[#f7f7f4] hover:bg-[#efeee8] border border-[#e5e4de] rounded-lg transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {qaHistory.length > 0 && (
                <div className="mt-5 pt-5 border-t border-[#efeee8] space-y-3">
                  {qaHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-[#f7f7f4] border border-[#e5e4de] rounded-xl p-4"
                    >
                      <div className="text-xs font-semibold text-[#666863] mb-1">
                        You asked: {item.q}
                      </div>
                      <p className="text-sm text-[#161816] leading-relaxed">{item.a}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Friendly Nudges + Everyday Spend Helper */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-[#e5e4de] rounded-2xl p-6">
                <div className="text-xs font-semibold text-[#575955] mb-1">
                  Helpful check-in · {COMFORT_PRESETS[profile.level].label}
                </div>
                <h2 className="text-lg font-bold text-[#161816] mb-4">Things to notice</h2>

                {nudges.length === 0 ? (
                  <p className="text-sm text-[#575955]">
                    Load a wallet with coins to see tailored tips here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {nudges.map((n) => {
                      const isRed = n.level === 'red';
                      const isYellow = n.level === 'yellow';
                      const Icon = isRed
                        ? ShieldAlert
                        : isYellow
                          ? AlertTriangle
                          : CheckCircle2;
                      const boxClass = isRed
                        ? 'bg-[#fef2f2] border-[#fecaca] text-[#7f1d1d]'
                        : isYellow
                          ? 'bg-[#fffbeb] border-[#fde68a] text-[#78350f]'
                          : 'bg-[#f0fdf4] border-[#bbf7d0] text-[#14532d]';

                      const done = approvedNudges[n.id];

                      return (
                        <div key={n.id} className={`p-3.5 rounded-xl border text-sm ${boxClass}`}>
                          <div className="flex items-start gap-2.5">
                            <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                            <div className="flex-1">
                              <div className="font-bold text-xs">{n.title}</div>
                              <p className="text-xs mt-1 leading-relaxed opacity-90">{n.detail}</p>
                              {n.action && (
                                <div className="mt-2.5">
                                  {done ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      Saved to Past Choices
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onLogDecision({
                                          type: 'tidy_approved',
                                          subject: n.action!.subject,
                                          verdict: n.level,
                                          comfortLevel: profile.level,
                                          walletSigned: walletVerified,
                                          summary: n.action!.summary,
                                        });
                                        setApprovedNudges((prev) => ({ ...prev, [n.id]: true }));
                                      }}
                                      className="px-3 py-1.5 text-xs font-semibold bg-white text-[#161816] border border-[#d6d4cc] hover:bg-[#f7f7f4] rounded-lg transition-colors cursor-pointer"
                                    >
                                      {n.action.label}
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

              {/* Everyday Spend Sanity Check */}
              <div className="bg-white border border-[#e5e4de] rounded-2xl p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2 className="text-base font-bold text-[#161816]">
                    Need to spend money today?
                  </h2>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#f2f1ec] rounded-lg">
                    {[25, 50, 200].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setSpendTestUsd(amt)}
                        className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md cursor-pointer ${
                          spendTestUsd === amt
                            ? 'bg-white text-[#161816] font-bold shadow-xs'
                            : 'text-[#575955]'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#454743] leading-relaxed">
                  {recommendWhatToSpend(activeWallet, spendTestUsd)}
                </p>
              </div>
            </div>
          </div>

          {/* 3. Coins Grouped by Human Money Bucket */}
          {activeWallet.holdings.length > 0 && (
            <div className="bg-white border border-[#e5e4de] rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#161816] mb-5">What’s inside your buckets</h2>
              <div className="space-y-6">
                {(['cash', 'core', 'wildcard'] as MoneyBucket[]).map((bucketKey) => {
                  const items = activeWallet.holdings.filter(
                    (h) => (h.bucket ?? classifyBucket(h.symbol)) === bucketKey
                  );
                  if (items.length === 0) return null;
                  const meta = BUCKET_INFO[bucketKey];

                  return (
                    <div key={bucketKey} className="pt-4 first:pt-0 border-t first:border-t-0 border-[#efeee8]">
                      <div className="mb-3">
                        <div className={`text-sm font-bold ${meta.dotColor}`}>{meta.title}</div>
                        <p className="text-xs text-[#575955]">{meta.subtitle}</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {items.map((h) => (
                          <div
                            key={h.symbol}
                            className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]"
                          >
                            <div>
                              <div className="text-sm font-bold text-[#161816]">
                                {h.name}{' '}
                                <span className="font-normal text-[#575955]">({h.symbol})</span>
                              </div>
                              {h.plainDescription && (
                                <div className="text-xs text-[#575955] mt-0.5">
                                  {h.plainDescription}
                                </div>
                              )}
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-sm font-bold font-mono tabular-nums text-[#161816]">
                                {formatUsd(h.valueUsd)}
                              </div>
                              <div
                                className={`text-xs font-mono tabular-nums mt-0.5 ${
                                  h.change24hPct > 0
                                    ? 'text-[#15803d]'
                                    : h.change24hPct < 0
                                      ? 'text-[#b91c1c]'
                                      : 'text-[#666863]'
                                }`}
                              >
                                {h.change24hPct === 0
                                  ? 'Steady'
                                  : `${formatPct(h.change24hPct, { signed: true })} today`}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Everyday Coin Prices Strip */}
          {pulse.length > 0 && (
            <div className="bg-white border border-[#e5e4de] rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-semibold text-[#575955]">Today’s coin prices</span>
              <div className="flex flex-wrap items-center gap-6 text-xs">
                {pulse.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 font-mono tabular-nums">
                    <span className="font-bold text-[#161816]">{item.label}</span>
                    <span className="text-[#454743]">{formatUsd(item.priceUsd)}</span>
                    <span
                      className={item.change24hPct >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'}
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
