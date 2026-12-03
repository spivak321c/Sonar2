// Sonar — plain-English safety receipt with progressive disclosure for technical details.

import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { TokenCheckResult, VerdictLevel } from '../lib/types';
import { formatAge, formatUsd, shortAddress } from '../lib/format';

const VERDICT_META: Record<
  VerdictLevel,
  {
    label: string;
    headline: string;
    badgeTextClass: string;
    boxClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  green: {
    label: 'Good to go',
    headline: 'No major red flags found—this is an established, liquid coin.',
    badgeTextClass: 'text-[#15803d]',
    boxClass: 'bg-[#f0fdf4] border border-[#bbf7d0] text-[#14532d]',
    Icon: ShieldCheck,
  },
  yellow: {
    label: 'Wait & check',
    headline: 'Not an obvious scam, but there are a couple of things to understand first.',
    badgeTextClass: 'text-[#b45309]',
    boxClass: 'bg-[#fffbeb] border border-[#fde68a] text-[#78350f]',
    Icon: AlertTriangle,
  },
  red: {
    label: "Don't touch this",
    headline: 'Strong scam or rug-pull warning signs—keep your money out of this.',
    badgeTextClass: 'text-[#b91c1c]',
    boxClass: 'bg-[#fef2f2] border border-[#fecaca] text-[#7f1d1d]',
    Icon: ShieldAlert,
  },
};

export function VerdictCard({ result }: { result: TokenCheckResult }) {
  const [showTech, setShowTech] = useState(false);
  const meta = VERDICT_META[result.verdict];
  const Icon = meta.Icon;

  return (
    <div className="bg-white border border-[#e5e4de] rounded-2xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#efeee8]">
        <div>
          <div className={`inline-flex items-center gap-1.5 text-sm font-bold ${meta.badgeTextClass}`}>
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{meta.label}</span>
          </div>
          <h3 className="text-2xl font-bold text-[#161816] mt-1">
            {result.name}{' '}
            <span className="text-[#666863] font-medium text-lg">({result.symbol})</span>
          </h3>
          {result.plainSummary && (
            <p className="text-sm text-[#575955] mt-1">{result.plainSummary}</p>
          )}
        </div>

        <div className="text-right">
          <div className="text-xs text-[#666863]">Price per coin</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[#161816] mt-0.5">
            {formatUsd(result.priceUsd)}
          </div>
        </div>
      </div>

      <p className="text-base font-medium text-[#161816] mt-4 mb-4">{meta.headline}</p>

      {/* Plain-English Q&A checklist */}
      <ul className="space-y-3" aria-label="Plain-English safety answers">
        {result.reasons.map((r, i) => {
          const rMeta = VERDICT_META[r.level];
          const ReasonIcon = rMeta.Icon;
          return (
            <li key={i} className={`rounded-xl px-4 py-3 ${rMeta.boxClass}`}>
              <div className="flex items-start gap-2.5">
                <ReasonIcon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1">
                  <div className="text-xs font-bold opacity-90">{r.question}</div>
                  <p className="text-sm mt-0.5 leading-relaxed">{r.text}</p>
                  {showTech && r.technicalDetail && (
                    <p className="text-xs font-mono mt-1.5 opacity-80">{r.technicalDetail}</p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Progressive disclosure toggle for curious learners / advanced users */}
      <div className="mt-5 pt-4 border-t border-[#efeee8]">
        <button
          type="button"
          onClick={() => setShowTech((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575955] hover:text-[#161816] cursor-pointer"
        >
          {showTech ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide crypto numbers</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show crypto numbers (for curious learners)</span>
            </>
          )}
        </button>

        {showTech && (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 px-4 bg-[#f7f7f4] border border-[#e5e4de] rounded-xl text-xs">
            <div>
              <div className="text-[#666863]">Pool liquidity</div>
              <div className="font-mono tabular-nums font-bold text-[#161816] mt-0.5">
                {formatUsd(result.topPoolLiquidityUsd, { compact: true })}
              </div>
            </div>
            <div>
              <div className="text-[#666863]">Pool age</div>
              <div className="font-semibold text-[#161816] mt-0.5">
                {formatAge(result.topPoolAgeHours)}
              </div>
            </div>
            <div>
              <div className="text-[#666863]">Top 10 wallets</div>
              <div className="font-mono tabular-nums font-bold text-[#161816] mt-0.5">
                {result.top10HolderSharePct !== null
                  ? `${result.top10HolderSharePct.toFixed(1)}%`
                  : '—'}
              </div>
            </div>
            <div>
              <div className="text-[#666863]">Address</div>
              <div className="font-mono text-[#161816] mt-0.5">
                {shortAddress(result.address, 4)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
