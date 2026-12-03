// Sonar — strict 3-zone top navigation bar.

import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

export type AppView = 'landing' | 'check' | 'advisor' | 'digest';

interface Props {
  view: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'landing', label: 'Home' },
  { id: 'check', label: 'Scam Check' },
  { id: 'advisor', label: 'My Money' },
  { id: 'digest', label: 'Weekly Note' },
];

export function Header({ view, onNavigate }: Props) {
  return (
    <header className="sticky top-0 z-30 bg-[#f7f7f4]/95 backdrop-blur-sm border-b border-[#e5e4de]">
      <div className="max-w-[1160px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-[var(--font-display)] text-xl font-bold tracking-tight text-[#161816] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sonar
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1d4ed8] font-semibold border-b-2 border-[#1d4ed8]'
                    : 'text-[#575955] hover:text-[#161816] border-b-2 border-transparent'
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
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Check a coin
            </button>
          ) : (
            <WalletMultiButton />
          )}
        </div>
      </div>

      <nav
        className="md:hidden border-t border-[#e5e4de] px-4 py-2 flex items-center gap-5 overflow-x-auto"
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
                active ? 'text-[#1d4ed8] font-semibold' : 'text-[#575955]'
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
