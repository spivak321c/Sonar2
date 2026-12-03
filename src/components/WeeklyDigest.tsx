// Sonar — Weekly Note & Past Choices memory log.

import { useState } from 'react';
import { Check, CheckCircle2, Copy, Trash2 } from 'lucide-react';
import { COMFORT_PRESETS } from '../lib/advisor';
import { formatPct, formatUsd, shortAddress } from '../lib/format';
import type { DecisionEntry, UserComfortProfile, WalletDigestResult } from '../lib/types';
import { Attribution } from './Attribution';

interface Props {
  activeWallet: WalletDigestResult | null;
  profile: UserComfortProfile;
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

  function copyNote() {
    if (!activeWallet) return;
    const text = [
      `Sonar Weekly Note — ${shortAddress(activeWallet.address, 5)}`,
      `Comfort level: ${COMFORT_PRESETS[profile.level].label}`,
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
      <div className="bg-white border border-[#e5e4de] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#efeee8]">
          <div>
            <div className="text-xs font-semibold text-[#1d4ed8]">Your Sunday summary</div>
            <h1 className="text-2xl font-bold tracking-tight text-[#161816] mt-1">
              What happened to your money this week
            </h1>
            {activeWallet && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#575955]">
                <span className="font-mono">{shortAddress(activeWallet.address, 5)}</span>
                <span aria-hidden="true">·</span>
                <span>{COMFORT_PRESETS[profile.level].label}</span>
              </div>
            )}
          </div>

          {activeWallet && (
            <button
              type="button"
              onClick={copyNote}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#161816] bg-[#f7f7f4] hover:bg-[#efeee8] border border-[#e5e4de] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
                  <span>Note copied</span>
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
            <p className="text-base sm:text-lg text-[#161816] leading-relaxed max-w-3xl">
              {activeWallet.note}
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-[#efeee8] text-sm">
              <div>
                <div className="text-xs text-[#666863]">Total today</div>
                <div className="font-mono tabular-nums font-bold text-[#161816] mt-0.5">
                  {formatUsd(activeWallet.totalValueUsd)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#666863]">7-day change</div>
                <div
                  className={`font-mono tabular-nums font-bold mt-0.5 ${
                    activeWallet.valueChangeWeekPct >= 0 ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {formatPct(activeWallet.valueChangeWeekPct, { signed: true })}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#666863]">Swaps made</div>
                <div className="font-mono tabular-nums font-bold text-[#161816] mt-0.5">
                  {activeWallet.tradeCountWeek} this week
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-[#575955] mb-4">
              Open My Money first to load your wallet or pick a sample wallet.
            </p>
            <button
              type="button"
              onClick={onGoToAdvisor}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors cursor-pointer"
            >
              Go to My Money
            </button>
          </div>
        )}
      </div>

      {/* Past Choices Memory */}
      <div className="bg-white border border-[#e5e4de] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e5e4de] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#161816]">Your past choices</h2>
            <p className="text-xs text-[#575955] mt-0.5">
              Sonar remembers every coin you chose to skip or buy so you can learn over time.
            </p>
          </div>
          {decisions.length > 0 && (
            <button
              type="button"
              onClick={onClearDecisions}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#575955] hover:text-[#161816] border border-[#e5e4de] rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear history</span>
            </button>
          )}
        </div>

        {decisions.length === 0 ? (
          <div className="p-6 text-sm text-[#575955]">
            No saved choices yet. Run a coin check on Scam Check to record your first decision.
          </div>
        ) : (
          <ul className="divide-y divide-[#efeee8]">
            {decisions.map((d) => (
              <li
                key={d.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#161816]">{d.subject}</span>
                    <span className="text-[#d6d4cc]" aria-hidden="true">·</span>
                    <span className="text-xs text-[#575955]">
                      {d.type === 'buy_approved'
                        ? 'Buy plan saved'
                        : d.type === 'tidy_approved'
                          ? 'Tidy-up plan saved'
                          : 'Skipped coin'}
                    </span>
                    {d.walletSigned && (
                      <>
                        <span className="text-[#d6d4cc]" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#15803d]">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Verified wallet
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-[#575955] mt-1">{d.summary}</p>
                </div>

                <div className="text-xs font-mono tabular-nums text-[#666863] shrink-0">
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
