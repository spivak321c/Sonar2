// Sonar — Solana wallet context.
//
// Wraps the app with wallet-adapter's connection + wallet providers so any
// component can read the connected public key or ask the user to sign a
// message to prove ownership of it. Defaults to the public mainnet-beta RPC;
// override with VITE_SOLANA_RPC for a dedicated endpoint.

import { useMemo, type ReactNode } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import '@solana/wallet-adapter-react-ui/styles.css';

const RPC_ENDPOINT = (import.meta as any).env?.VITE_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';

export function SolanaWalletProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={RPC_ENDPOINT}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
