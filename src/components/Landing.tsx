// Sonar — warm, everyday beginner-first home page with live jargon translator.

import { useState } from 'react';
import { ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DEMO_TOKEN_CHECKS, SAMPLE_TOKENS } from '../lib/demoData';
import type { AppView } from './Header';

interface Props {
  onNavigate: (view: AppView, opts?: { tokenAddress?: string }) => void;
}

export function Landing({ onNavigate }: Props) {
  const [scenario, setScenario] = useState<'scam' | 'safe'>('scam');

  const token =
    scenario === 'scam'
      ? DEMO_TOKEN_CHECKS[SAMPLE_TOKENS[3].address.toLowerCase()]
      : DEMO_TOKEN_CHECKS[SAMPLE_TOKENS[0].address.toLowerCase()];

  return (
    <div className="bg-[#f7f7f4] text-[#161816]">
      {/* 1. Asymmetric 2-Column Editorial Hero */}
      <section className="max-w-[1160px] mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="text-xs font-medium text-[#575955] flex flex-wrap items-center gap-2 mb-4">
              <span className="text-[#1d4ed8] font-semibold">For everyday Solana newcomers</span>
              <span aria-hidden="true">·</span>
              <span>Data by CoinGecko API</span>
            </div>

            <h1
              className="font-bold tracking-tight text-[#161816] leading-[1.08] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
            >
              Someone texted you a Solana coin. Is it safe?
            </h1>

            <p className="text-base sm:text-lg text-[#454743] leading-relaxed max-w-[52ch] mb-8">
              Crypto apps expect you to read charts, block explorers, and jargon like “mint
              authority.” Sonar is the honest friend next to your wallet—checking any coin before
              you spend $50 and explaining your money in plain English.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-8">
              <button
                type="button"
                onClick={() => onNavigate('check')}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Check a coin before you buy</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-[#161816] hover:text-[#1d4ed8] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                See how a wallet looks
              </button>
            </div>

            <div className="text-xs text-[#666863] flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>No jargon</span>
              <span aria-hidden="true">·</span>
              <span>No wallet required to try</span>
              <span aria-hidden="true">·</span>
              <span>Never touches your money</span>
            </div>
          </div>

          {/* Right Column: Interactive Jargon-to-Human Translator */}
          <div className="lg:col-span-6 flex">
            <div className="w-full bg-white border border-[#e5e4de] rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#efeee8]">
                  <span className="text-xs font-semibold text-[#575955]">
                    Try translating a real scenario
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#f2f1ec] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setScenario('scam')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        scenario === 'scam'
                          ? 'bg-white text-[#161816] shadow-xs font-semibold'
                          : 'text-[#575955] hover:text-[#161816]'
                      }`}
                    >
                      Texted "MoonPump"
                    </button>
                    <button
                      type="button"
                      onClick={() => setScenario('safe')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        scenario === 'safe'
                          ? 'bg-white text-[#161816] shadow-xs font-semibold'
                          : 'text-[#575955] hover:text-[#161816]'
                      }`}
                    >
                      Buying "Jupiter"
                    </button>
                  </div>
                </div>

                {/* Before vs After translation */}
                <div className="mt-5 grid grid-cols-1 gap-4">
                  <div className="bg-[#f7f7f4] border border-[#e5e4de] rounded-xl p-4">
                    <div className="text-xs font-semibold text-[#666863] mb-1.5">
                      What normal crypto sites show you
                    </div>
                    <p className="text-xs font-mono text-[#454743] leading-relaxed">
                      {scenario === 'scam'
                        ? 'Mint Auth: Active · Freeze Auth: Active · LP Reserve: $3,200 · Age: 6h · Top10: 71.4% · 24h B/S: 0.41'
                        : 'Mint Auth: Null · Freeze Auth: Null · LP Reserve: $18.4M · Age: 14,200h · Top10: 22.5% · 24h B/S: 1.08'}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl p-4 border ${
                      scenario === 'scam'
                        ? 'bg-[#fef2f2] border-[#fecaca] text-[#7f1d1d]'
                        : 'bg-[#f0fdf4] border-[#bbf7d0] text-[#14532d]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold mb-1.5">
                      {scenario === 'scam' ? (
                        <>
                          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>What Sonar tells you: Don't touch this</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>What Sonar tells you: Good to go</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed">
                      {scenario === 'scam'
                        ? '“The creator can print unlimited coins, lock your wallet from selling, and owns 71% of supply with 10 wallets. If you put $50 in, you likely cannot cash back out.”'
                        : '“Nobody can print surprise coins or freeze your wallet, and there is $18.4M waiting in the pool so your $50 swap is easy to sell back into dollars anytime.”'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#efeee8] flex items-center justify-between gap-3">
                <span className="text-xs text-[#666863]">
                  Inspecting {token.name} ({token.symbol})
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('check', { tokenAddress: token.address })}
                  className="text-xs font-semibold text-[#1d4ed8] hover:text-[#1e40af] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Try this full check</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Three Everyday Moments (Editorial Narrative, Zero SaaS Clutter) */}
      <section className="bg-white border-y border-[#e5e4de] py-20">
        <div className="max-w-[1160px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#161816] mb-3">
              Built for your first $100 on Solana, not Wall Street traders
            </h2>
            <p className="text-[#575955] text-base leading-relaxed">
              You shouldn’t need a finance degree to avoid scams or know where your money went.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t-2 border-[#161816] pt-5">
              <div className="text-xs font-semibold text-[#1d4ed8] mb-2">
                01. Before you spend $50
              </div>
              <h3 className="text-lg font-bold text-[#161816] mb-2">
                A plain-English scam detector
              </h3>
              <p className="text-sm text-[#575955] leading-relaxed">
                Paste any coin address. Sonar checks whether the creator can trap your money, how
                much real cash is in the pool, and puts up a protective speed-bump if it looks
                fishy.
              </p>
            </div>

            <div className="border-t-2 border-[#161816] pt-5">
              <div className="text-xs font-semibold text-[#1d4ed8] mb-2">
                02. Inside your wallet
              </div>
              <h3 className="text-lg font-bold text-[#161816] mb-2">
                Three simple money buckets
              </h3>
              <p className="text-sm text-[#575955] leading-relaxed">
                Instead of confusing percentages, Sonar sorts your wallet into Digital Dollars
                (steady cash), Mainstream Solana, and Wildcards—plus tells you which coin to use for
                a $50 purchase.
              </p>
            </div>

            <div className="border-t-2 border-[#161816] pt-5">
              <div className="text-xs font-semibold text-[#1d4ed8] mb-2">
                03. Every Sunday morning
              </div>
              <h3 className="text-lg font-bold text-[#161816] mb-2">
                A 30-second weekly note
              </h3>
              <p className="text-sm text-[#575955] leading-relaxed">
                One short paragraph telling you what changed, why it moved, and remembering every
                coin you decided to buy or skip—without a single spreadsheet.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Quiet Footer */}
      <footer className="bg-[#f7f7f4]">
        <div className="max-w-[1160px] mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#666863]">
          <div className="flex items-center gap-3">
            <span className="font-[var(--font-display)] font-bold text-[#161816] text-base">
              Sonar
            </span>
            <span aria-hidden="true">·</span>
            <span>Plain-English Money Friend for Solana</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('check')}
              className="hover:text-[#161816] cursor-pointer"
            >
              Scam Check
            </button>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="hover:text-[#161816] cursor-pointer"
            >
              My Money
            </button>
            <button
              type="button"
              onClick={() => onNavigate('digest')}
              className="hover:text-[#161816] cursor-pointer"
            >
              Weekly Note
            </button>
            <span>
              Data by{' '}
              <a
                href="https://www.coingecko.com/en/api"
                target="_blank"
                rel="noreferrer"
                className="text-[#161816] underline underline-offset-2 hover:text-[#1d4ed8]"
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
