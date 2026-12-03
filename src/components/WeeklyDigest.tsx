// Sonar — Weekly digest note & persistent financial decision log.

import { useState } from 'react';
import { Check, CheckCircle2, Copy, Trash2 } from 'lucide-react';
import { GOAL_PRESETS } from '../lib/advisor';
import { formatPct, formatUsd, shortAddress } from '../lib/format';
import type { DecisionEntry, FinancialProfile, WalletDigestResult } from '../lib/types';
import { Attribution } from './Attribution';

interface Props {
  activeWallet: WalletDigestResult | null;
  profile: FinancialProfile;
  decisions: DecisionEntry[];
  onClearDecisions: () => void;
  onGoToAdvisor: () => void;
}

export function WeeklyDigest({
  activeWallet,
  profile,
  decisions,
  onClearDecisions,
  onGoToAdvisor,
}: Props) {
  const [copied, setCopied] = useState(false);

  function copyDigestNote() {
    if (!activeWallet) return;
    const text = [
      `Sonar Weekly Digest — ${shortAddress(activeWallet.address, 6)}`,
      `Goal: ${GOAL_PRESETS[profile.goal].label}`,
      '',
      activeWallet.note,
      '',
      'Data by CoinGecko API',
    ].join('\n');
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Weekly Note */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-semibold text-[#0f5132]">
              Sunday-morning wallet note
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Your weekly digest
            </h1>
            {activeWallet && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono">{shortAddress(activeWallet.address, 6)}</span>
                <span aria-hidden="true">·</span>
                <span>Profile: {GOAL_PRESETS[profile.goal].label}</span>
              </div>
            )}
          </div>

          {activeWallet && (
            <button
              type="button"
              onClick={copyDigestNote}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
                  <span>Copied note</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy note</span>
                </>
              )}
            </button>
          )}
        </div>

        {activeWallet ? (
          <div className="mt-6">
            <p className="text-base sm:text-lg text-slate-800 leading-relaxed max-w-3xl">
              {activeWallet.note}
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-100 text-sm">
              <div>
                <div className="text-xs text-slate-500">Ending value</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {formatUsd(activeWallet.totalValueUsd)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">7-day move</div>
                <div
                  className={`font-mono tabular-nums font-semibold mt-0.5 ${
                    activeWallet.valueChangeWeekPct >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {formatPct(activeWallet.valueChangeWeekPct, { signed: true })}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Realized PnL</div>
                <div
                  className={`font-mono tabular-nums font-semibold mt-0.5 ${
                    activeWallet.realizedPnlWeekUsd >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {formatUsd(activeWallet.realizedPnlWeekUsd)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Unrealized PnL</div>
                <div
                  className={`font-mono tabular-nums font-semibold mt-0.5 ${
                    activeWallet.unrealizedPnlUsd >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {formatUsd(activeWallet.unrealizedPnlUsd)}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-slate-600 mb-4">
              No wallet has been loaded yet. Analyze your wallet or pick a sample address first.
            </p>
            <button
              type="button"
              onClick={onGoToAdvisor}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors cursor-pointer"
            >
              Open Wallet Advisor
            </button>
          </div>
        )}
      </div>

      {/* Persistent Decision Memory Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Persistent decision log</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved locally across sessions so Sonar remembers every approved or skipped trade.
            </p>
          </div>
          {decisions.length > 0 && (
            <button
              type="button"
              onClick={onClearDecisions}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear log</span>
            </button>
          )}
        </div>

        {decisions.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            No decisions recorded yet. Approve or skip a swap in Token Check, or approve a
            rebalance suggestion in Wallet Advisor.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {decisions.map((d) => (
              <li
                key={d.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{d.subject}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-600">
                      {d.type === 'swap_approved'
                        ? 'Swap approved'
                        : d.type === 'rebalance_approved'
                          ? 'Rebalance approved'
                          : 'Swap skipped'}
                    </span>
                    {d.walletSigned && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#15803d]">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Wallet verified
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{d.summary}</p>
                </div>

                <div className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {new Date(d.timestamp).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Attribution demo={activeWallet?.demo ?? true} />
    </div>
  );
}
