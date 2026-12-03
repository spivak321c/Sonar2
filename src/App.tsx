// Sonar — plain-English money friend for Solana newcomers.

import { useEffect, useState } from 'react';
import { SolanaWalletProvider } from './providers/SolanaWalletProvider';
import { Header, type AppView } from './components/Header';
import { Landing } from './components/Landing';
import { GoalProfileBar } from './components/GoalProfileBar';
import { PreSwapCheck } from './components/PreSwapCheck';
import { WalletAdvisor } from './components/WalletAdvisor';
import { WeeklyDigest } from './components/WeeklyDigest';
import {
  appendDecisionEntry,
  clearDecisionLog,
  COMFORT_PRESETS,
  loadComfortProfile,
  loadDecisionLog,
  saveComfortProfile,
} from './lib/advisor';
import { buildWeeklyDigest } from './lib/digest';
import { SAMPLE_WALLETS } from './lib/demoData';
import type {
  ComfortLevel,
  DecisionEntry,
  UserComfortProfile,
  WalletDigestResult,
} from './lib/types';

function readInitialRoute(): { view: AppView; tokenAddress?: string } {
  const params = new URLSearchParams(window.location.search);
  const v = params.get('view');
  const token = params.get('token') ?? undefined;
  if (v === 'check' || v === 'advisor' || v === 'digest') {
    return { view: v, tokenAddress: token };
  }
  if (token) {
    return { view: 'check', tokenAddress: token };
  }
  return { view: 'landing' };
}

export default function App() {
  const initial = readInitialRoute();
  const [view, setView] = useState<AppView>(initial.view);
  const [selectedTokenAddress, setSelectedTokenAddress] = useState<string | undefined>(
    initial.tokenAddress
  );
  const [profile, setProfile] = useState<UserComfortProfile>(() => loadComfortProfile());
  const [decisions, setDecisions] = useState<DecisionEntry[]>(() => loadDecisionLog());
  const [activeWallet, setActiveWallet] = useState<WalletDigestResult | null>(null);
  const [walletVerified, setWalletVerified] = useState(false);

  useEffect(() => {
    if (!activeWallet) {
      buildWeeklyDigest(SAMPLE_WALLETS[0].address).then(setActiveWallet).catch(() => {});
    }
  }, [activeWallet]);

  function handleSelectComfort(level: ComfortLevel) {
    const next = COMFORT_PRESETS[level];
    setProfile(next);
    saveComfortProfile(next);
  }

  function handleNavigate(nextView: AppView, opts?: { tokenAddress?: string }) {
    if (opts?.tokenAddress) {
      setSelectedTokenAddress(opts.tokenAddress);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogDecision(entry: Omit<DecisionEntry, 'id' | 'timestamp'>) {
    const updated = appendDecisionEntry(entry);
    setDecisions(updated);
  }

  function handleClearDecisions() {
    setDecisions(clearDecisionLog());
  }

  return (
    <SolanaWalletProvider>
      <div className="min-h-screen flex flex-col bg-[#f7f7f4]">
        <Header view={view} onNavigate={(v) => handleNavigate(v)} />

        {view === 'landing' ? (
          <main className="flex-1">
            <Landing onNavigate={handleNavigate} />
          </main>
        ) : (
          <main className="flex-1 w-full max-w-[1160px] mx-auto px-6 py-8">
            <GoalProfileBar profile={profile} onSelectLevel={handleSelectComfort} />

            {view === 'check' && (
              <PreSwapCheck
                initialTokenAddress={selectedTokenAddress}
                profile={profile}
                activeWallet={activeWallet}
                walletVerified={walletVerified}
                onLogDecision={handleLogDecision}
              />
            )}

            {view === 'advisor' && (
              <WalletAdvisor
                profile={profile}
                activeWallet={activeWallet}
                onWalletLoaded={setActiveWallet}
                decisions={decisions}
                walletVerified={walletVerified}
                onVerifiedChange={setWalletVerified}
                onLogDecision={handleLogDecision}
              />
            )}

            {view === 'digest' && (
              <WeeklyDigest
                activeWallet={activeWallet}
                profile={profile}
                decisions={decisions}
                onClearDecisions={handleClearDecisions}
                onGoToAdvisor={() => handleNavigate('advisor')}
              />
            )}
          </main>
        )}
      </div>
    </SolanaWalletProvider>
  );
}
