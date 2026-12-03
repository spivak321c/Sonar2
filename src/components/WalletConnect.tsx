// Sonar — optional Solana wallet connection & read-only ownership proof.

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
      setError('This wallet app does not support message signing.');
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      const message = new TextEncoder().encode(
        `Sonar read-only check — zero money moves, no fees.\nWallet: ${publicKey.toBase58()}\nTime: ${new Date().toISOString()}`
      );
      await signMessage(message);
      setVerified(true);
      onVerifiedChange?.(true);
    } catch {
      setError('Signature cancelled.');
    } finally {
      setVerifying(false);
    }
  }, [publicKey, signMessage, onVerifiedChange]);

  if (!connected || !publicKey) {
    return null;
  }

  return (
    <div className="bg-[#f7f7f4] border border-[#e5e4de] rounded-xl px-4 py-3 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-mono text-[#161816] font-medium">
          {shortAddress(publicKey.toBase58(), 5)}
        </span>
        {solBalance !== null && (
          <>
            <span className="text-[#d6d4cc]" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#575955]">
              {solBalance.toFixed(3)} SOL
            </span>
          </>
        )}
        {verified && (
          <>
            <span className="text-[#d6d4cc]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#15803d] font-medium text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Verified yours
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onUseAddress(publicKey.toBase58())}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Check my wallet
        </button>
        <button
          type="button"
          onClick={handleVerify}
          disabled={verifying || verified}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#161816] bg-white border border-[#d6d4cc] hover:bg-[#f2f1ec] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
          {verified ? 'Verified' : verifying ? 'Signing…' : "Prove it's mine"}
        </button>
      </div>

      {error && <p className="w-full text-xs text-[#b91c1c] mt-1">{error}</p>}
    </div>
  );
}
