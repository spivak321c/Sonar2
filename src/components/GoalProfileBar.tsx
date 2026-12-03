// Sonar — persistent Financial Goal & Risk Profile selector inside the workspace.

import { GOAL_PRESETS } from '../lib/advisor';
import { formatUsd } from '../lib/format';
import type { FinancialGoal, FinancialProfile } from '../lib/types';

interface Props {
  profile: FinancialProfile;
  onSelectGoal: (goal: FinancialGoal) => void;
}

const GOALS: FinancialGoal[] = ['preservation', 'balanced', 'alpha'];

export function GoalProfileBar({ profile, onSelectGoal }: Props) {
  const activePreset = GOAL_PRESETS[profile.goal];

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
          Your financial goal
        </span>
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {GOALS.map((g) => {
            const selected = profile.goal === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onSelectGoal(g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {GOAL_PRESETS[g].label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
        <span>Min pool {formatUsd(activePreset.minLiquidityUsd, { compact: true })}</span>
        <span aria-hidden="true">·</span>
        <span>Max single asset {activePreset.maxSingleAssetPct}%</span>
        <span aria-hidden="true">·</span>
        <span>
          {activePreset.requireRevokedAuthorities
            ? 'Revoked mint & freeze required'
            : 'Allows unrevoked alpha pools'}
        </span>
      </div>
    </div>
  );
}
