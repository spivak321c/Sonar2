// Sonar — Pre-swap safety verdict display.
// Pairs every semantic color with an explicit icon and plain-English label.

import { ShieldCheck, AlertTriangle, ShieldAlert } from 'lucide-react';
import type { TokenCheckResult, VerdictLevel } from '../lib/types';
import { formatAge, formatUsd, shortAddress } from '../lib/format';

const LEVEL_META: Record<
  VerdictLevel,
  {
    label: string;
    headline: string;
    surfaceClass: string;
    badgeTextClass: string;
    reasonSurfaceClass: string;
    Icon: typeof ShieldCheck;
  }
> = {
  green: {
    label: 'Looks okay',
    headline: 'Onchain safety fundamentals look healthy for normal swaps.',
    surfaceClass: 'bg-white border-slate-200',
    badgeTextClass: 'text-[#15803d]',
    reasonSurfaceClass: 'bg-[#f0fdf4] border border-[#bbf7d0] text-[#14532d]',
    Icon: ShieldCheck,
  },
  yellow: {
    label: 'Be careful',
    headline: 'A few signals here warrant closer attention before buying.',
    surfaceClass: 'bg-white border-slate-200',
    badgeTextClass: 'text-[#b45309]',
    reasonSurfaceClass: 'bg-[#fffbeb] border border-[#fde68a] text-[#78350f]',
    Icon: AlertTriangle,
  },
  red: {
    label: 'High risk',
    headline: 'Multiple critical red flags — we recommend skipping this swap.',
    surfaceClass: 'bg-white border-slate-200',
    badgeTextClass: 'text-[#b91c1c]',
    reasonSurfaceClass: 'bg-[#fef2f2] border border-[#fecaca] text-[#7f1d1d]',
    Icon: ShieldAlert,
  },
};

export function VerdictCard({ result }: { result: TokenCheckResult }) {
  const meta = LEVEL_META[result.verdict];
  const Icon = meta.Icon;

  return (
    <div className={`border rounded-xl p-6 ${meta.surfaceClass}`}>
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className={`inline-flex items-center gap-1.5 text-sm font-semibold ${meta.badgeTextClass}`}>
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{meta.label}</span>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">
            {result.name}{' '}
            <span className="text-slate-500 font-medium text-lg">({result.symbol})</span>
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {result.category && (
              <>
                <span>{result.category}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-mono">{shortAddress(result.address, 6)}</span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs text-slate-500">Current price</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatUsd(result.priceUsd)}
          </div>
        </div>
      </div>

      <p className="text-base text-slate-800 font-medium mt-4 mb-4">{meta.headline}</p>

      {/* Key onchain signals grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 py-3.5 px-4 bg-slate-50 border border-slate-200/80 rounded-lg">
        <div>
          <div className="text-xs text-slate-500">Pool liquidity</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatUsd(result.topPoolLiquidityUsd, { compact: true })}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Pool age</div>
          <div className="text-sm font-semibold text-slate-900 mt-0.5">
            {formatAge(result.topPoolAgeHours)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Top 10 holders</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {result.top10HolderSharePct !== null
              ? `${result.top10HolderSharePct.toFixed(1)}%`
              : '—'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">24h buy/sell</div>
          <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {result.buyVsSellRatio24h !== null ? `${result.buyVsSellRatio24h.toFixed(2)}x` : '—'}
          </div>
        </div>
      </div>

      <ul className="space-y-2.5" aria-label="Safety reasons">
        {result.reasons.map((r, i) => {
          const rMeta = LEVEL_META[r.level];
          const ReasonIcon = rMeta.Icon;
          return (
            <li
              key={i}
              className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg text-sm leading-relaxed ${rMeta.reasonSurfaceClass}`}
            >
              <ReasonIcon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{r.text}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
