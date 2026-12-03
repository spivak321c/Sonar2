// Sonar — YC-style startup landing page with an interactive live advisor preview.

import { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DEMO_TOKEN_CHECKS, SAMPLE_TOKENS } from '../lib/demoData';
import { GOAL_PRESETS } from '../lib/advisor';
import { formatAge, formatUsd } from '../lib/format';
import type { FinancialGoal } from '../lib/types';
import type { AppView } from './Header';

interface Props {
  onNavigate: (view: AppView, opts?: { tokenAddress?: string; goal?: FinancialGoal }) => void;
}

export function Landing({ onNavigate }: Props) {
  const [previewTokenKey, setPreviewTokenKey] = useState<'jup' | 'mpump'>('jup');
  const [previewGoal, setPreviewGoal] = useState<FinancialGoal>('balanced');

  const token =
    previewTokenKey === 'jup'
      ? DEMO_TOKEN_CHECKS[SAMPLE_TOKENS[0].address.toLowerCase()]
      : DEMO_TOKEN_CHECKS[SAMPLE_TOKENS[3].address.toLowerCase()];

  const goalPreset = GOAL_PRESETS[previewGoal];
  const isSafe = token.verdict === 'green';
  const meetsLiquidity = (token.topPoolLiquidityUsd ?? 0) >= goalPreset.minLiquidityUsd;

  return (
    <div className="bg-[#f8fafc] text-slate-900">
      {/* 1. Asymmetric 2-Column Hero */}
      <section className="max-w-[1200px] mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-2 mb-4">
              <span className="text-[#0f5132] font-semibold">Solana Wallet Advisor</span>
              <span aria-hidden="true">·</span>
              <span>Data by CoinGecko API</span>
            </div>

            <h1
              className="font-bold tracking-tight text-slate-900 leading-[1.08] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.4rem)' }}
            >
              Know what you’re buying, and what moved your wallet.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[54ch] mb-8">
              Sonar is a plain-English financial advisor that sits next to your Solana wallet.
              Check any token before you swap, get portfolio guidance calibrated to your risk
              goal, and read a clear weekly note on your money.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-8">
              <button
                type="button"
                onClick={() => onNavigate('check')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Check a token before swapping</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Wallet Advisor
              </button>
            </div>

            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>Read-only by default</span>
              <span aria-hidden="true">·</span>
              <span>Zero custody</span>
              <span aria-hidden="true">·</span>
              <span>Explicit approval required before logging any action</span>
            </div>
          </div>

          {/* Right Column: Interactive Live Product Preview */}
          <div className="lg:col-span-6 flex">
            <div className="w-full bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPreviewTokenKey('jup')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        previewTokenKey === 'jup'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Jupiter (JUP)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTokenKey('mpump')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        previewTokenKey === 'mpump'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      MoonPump (MPUMP)
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPreviewGoal('preservation')}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        previewGoal === 'preservation'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Preservation
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewGoal('balanced')}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        previewGoal === 'balanced'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Balanced
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isSafe ? 'text-[#15803d]' : 'text-[#b91c1c]'
                      }`}
                    >
                      {isSafe ? (
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{isSafe ? 'Looks okay' : 'High risk'}</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">
                      {token.name} ({token.symbol})
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Pool depth</div>
                    <div className="text-base font-semibold font-mono tabular-nums text-slate-900">
                      {formatUsd(token.topPoolLiquidityUsd, { compact: true })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 py-3 px-3.5 bg-slate-50 border border-slate-200/70 rounded-lg text-xs">
                  <div>
                    <div className="text-slate-500">Authorities</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {token.mintAuthorityRevoked ? 'Revoked' : 'Active'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Pool age</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {formatAge(token.topPoolAgeHours)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Top 10 share</div>
                    <div className="font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                      {token.top10HolderSharePct?.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {token.reasons.slice(0, 2).map((r, i) => (
                    <div
                      key={i}
                      className={`px-3 py-2 rounded-lg text-xs leading-relaxed ${
                        r.level === 'green'
                          ? 'bg-[#f0fdf4] text-[#14532d] border border-[#bbf7d0]'
                          : 'bg-[#fef2f2] text-[#7f1d1d] border border-[#fecaca]'
                      }`}
                    >
                      {r.text}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600 flex items-center gap-1.5">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSafe && meetsLiquidity ? 'text-[#15803d]' : 'text-[#b91c1c]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {isSafe && meetsLiquidity
                      ? `Fits ${goalPreset.label} (max ${goalPreset.maxSingleAssetPct}% position)`
                      : `Blocked under ${goalPreset.label} rules`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('check', { tokenAddress: token.address, goal: previewGoal })
                  }
                  className="text-xs font-semibold text-[#0f5132] hover:text-[#0a3622] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect full check</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Capabilities Bento Grid */}
      <section className="bg-white border-y border-slate-200 py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-3">
              Four steps from raw onchain noise to a calm decision
            </h2>
            <p className="text-slate-600 text-base leading-relaxed">
              Most Solana tools give beginners four separate tabs of charts and holder tables.
              Sonar connects CoinGecko onchain signals directly to your portfolio rules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-[#f8fafc] border border-slate-200 rounded-xl p-7">
              <div className="text-xs font-semibold text-[#0f5132] mb-2">
                01. Pre-swap safety engine
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Mint, freeze, liquidity depth, and holder concentration in one verdict
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                Paste any Solana token or tokenized RWA address. Sonar queries CoinGecko’s onchain
                token, pool, top-holder, and trade endpoints, flags hidden supply or freeze risks,
                and calculates expected swap impact against pool depth.
              </p>
            </div>

            <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-7">
              <div className="text-xs font-semibold text-[#0f5132] mb-2">
                02. Goal-aware wallet advisor
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Advice anchored to your risk rules
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Choose Capital Preservation, Balanced Growth, or Active Alpha. Sonar flags
                over-concentrated positions and tells you why your wallet moved.
              </p>
            </div>

            <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-7">
              <div className="text-xs font-semibold text-[#0f5132] mb-2">
                03. Plain-English weekly digest
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                One Sunday note, zero spreadsheets
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                See what your portfolio is worth today, what moved it most over the last 7 days, and
                your realized versus unrealized gains.
              </p>
            </div>

            <div className="md:col-span-2 bg-[#f8fafc] border border-slate-200 rounded-xl p-7">
              <div className="text-xs font-semibold text-[#0f5132] mb-2">
                04. Approval-gated execution & memory
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Explicit sign-off before any trade, with persistent decision history
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                Sonar never initiates transactions behind your back. Every swap check or rebalance
                proposal requires your explicit review and confirmation, building an auditable log
                of past financial decisions across sessions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Solana RFS & CoinGecko Track Alignment */}
      <section className="max-w-[1200px] mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-3">
              Built for Solana’s wallet advisor thesis
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Designed directly around Solana’s Request for Startups (“An AI financial advisor in
              your wallet”) and the CoinGecko Long Tail Consumer Apps track.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors cursor-pointer"
            >
              <span>Try the Wallet Advisor</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5">Requirement</th>
                  <th className="py-3 px-5">How Sonar satisfies it</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Persistent context & memory
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Remembers your financial goal rules, wallet holdings, and every approved or
                    skipped swap decision across sessions.
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Goal-based portfolio management
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Evaluates liquidity floors, holder caps, and position weights dynamically
                    against your Preservation, Balanced, or Alpha profile.
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Proactive monitoring & Q&A
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Surfaces concentration alerts and answers natural-language portfolio questions
                    using live CoinGecko PnL and trade data.
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-medium text-slate-900">
                    Long-tail CoinGecko + Solana integration
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    Server-side CoinGecko proxy covering SPL tokens & RWAs, plus Phantom/Solflare
                    wallet connect, RPC SOL balance, and read-only ownership proof.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-900 text-sm">Sonar</span>
            <span aria-hidden="true">·</span>
            <span>Plain-English Solana Financial Advisor</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('check')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Token Check
            </button>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Wallet Advisor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('digest')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Weekly Digest
            </button>
            <span>
              Data by{' '}
              <a
                href="https://www.coingecko.com/en/api"
                target="_blank"
                rel="noreferrer"
                className="text-slate-700 underline underline-offset-2 hover:text-slate-900"
              >
                CoinGecko API
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
