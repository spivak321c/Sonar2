import { SolanaWalletProvider } from './providers/SolanaWalletProvider';
import { SonarWatch } from './components/SonarWatch';

export default function App() {
  return (
    <SolanaWalletProvider>
      <SonarWatch />
    </SolanaWalletProvider>
  );
}
