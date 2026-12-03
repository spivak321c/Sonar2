// Sonar — Solana wallet connection, ownership verification, and live RPC balance check.

import { useCallback, useEffect, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { CheckCircle2, Shield } from 'lucide-react';
import { shortAddress } from '../lib/format';
import { fetchLiveSolBalance } from '../lib/advisor';

interface Props {
  onUseAddress: (address: string) => void;
  onVerifiedChange?: (verified: boolean) => void;
}

export function WalletConnect({ onUseAddress, onVerifiedChange }: Props) {
  const { publicKey, signMessage, connected } = useWallet();
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setVerified(false);
    onVerifiedChange?.(false);
    if (!connected || !publicKey) {
      setSolBalance(null);
      return;
    }
    let cancelled = false;
    fetchLiveSolBalance(publicKey.toBase58()).then((bal) => {
      if (!cancelled) setSolBalance(bal);
    });
    return () => {
      cancelled = true;
    };
  }, [connected, publicKey, onVerifiedChange]);

  const handleVerify = useCallback(async () => {
    if (!publicKey || !signMessage) {
      setError('This wallet does not support off-chain message signing.');
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      const message = new TextEncoder().encode(
        `Sonar read-only ownership proof — zero funds move, no transaction sent.\nWallet: ${publicKey.toBase58()}\nTimestamp: ${new Date().toISOString()}`
      );
      await signMessage(message);
      setVerified(true);
      onVerifiedChange?.(true);
    } catch {
      setError('Signature request was declined or failed.');
    } finally {
      setVerifying(false);
    }
  }, [publicKey, signMessage, onVerifiedChange]);

  if (!connected || !publicKey) {
    return null;
  }

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-mono text-slate-900 font-medium">
          {shortAddress(publicKey.toBase58(), 6)}
        </span>
        {solBalance !== null && (
          <>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-600">
              {solBalance.toFixed(3)} SOL onchain
            </span>
          </>
        )}
        {verified && (
          <>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#15803d] font-medium text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Ownership verified
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onUseAddress(publicKey.toBase58())}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0f5132] hover:bg-[#0a3622] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Analyze my wallet
        </button>
        <button
          type="button"
          onClick={handleVerify}
          disabled={verifying || verified}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
          {verified ? 'Verified' : verifying ? 'Signing…' : "Prove it's mine"}
        </button>
      </div>

      {error && <p className="w-full text-xs text-[#b91c1c] mt-1">{error}</p>}
    </div>
  );
}
