// Sonar — strict 3-zone top bar navigation.

import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

export type AppView = 'landing' | 'check' | 'advisor' | 'digest';

interface Props {
  view: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'landing', label: 'Overview' },
  { id: 'check', label: 'Token Check' },
  { id: 'advisor', label: 'Wallet Advisor' },
  { id: 'digest', label: 'Weekly Digest' },
];

export function Header({ view, onNavigate }: Props) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-[var(--font-display)] text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sonar
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-900 border-b-2 border-[#0f5132]'
                    : 'text-slate-600 hover:text-slate-900 border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {view === 'landing' ? (
            <button
              type="button"
              onClick={() => onNavigate('check')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Advisor
            </button>
          ) : (
            <WalletMultiButton />
          )}
        </div>
      </div>

      {/* Compact mobile nav row */}
      <nav
        className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 ${
                active ? 'text-[#0f5132] font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
