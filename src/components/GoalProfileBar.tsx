// Sonar — everyday comfort-level selector (no finance jargon).

import { COMFORT_PRESETS } from '../lib/advisor';
import type { ComfortLevel, UserComfortProfile } from '../lib/types';

interface Props {
  profile: UserComfortProfile;
  onSelectLevel: (level: ComfortLevel) => void;
}

const LEVELS: ComfortLevel[] = ['safe', 'steady', 'explore'];

export function GoalProfileBar({ profile, onSelectLevel }: Props) {
  const active = COMFORT_PRESETS[profile.level];

  return (
    <div className="bg-white border border-[#e5e4de] rounded-2xl px-5 py-3.5 mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="text-xs font-semibold text-[#575955] whitespace-nowrap shrink-0">
          Your comfort level
        </span>
        <div className="inline-flex items-center gap-1 p-1 bg-[#f2f1ec] rounded-xl self-start">
          {LEVELS.map((lvl) => {
            const selected = profile.level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-white text-[#161816] shadow-xs font-semibold'
                    : 'text-[#575955] hover:text-[#161816]'
                }`}
              >
                {COMFORT_PRESETS[lvl].label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-[#575955] leading-relaxed">{active.tagline}</p>
    </div>
  );
}
