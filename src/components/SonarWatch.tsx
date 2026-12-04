import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Activity,
  Bell,
  Check,
  CircleAlert,
  Clock3,
  Droplets,
  Eye,
  Fingerprint,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { checkToken } from '../lib/verdict';
import { SAMPLE_TOKENS } from '../lib/demoData';
import {
  createWatchItem,
  getAllWatchEvents,
  getWatchHealth,
  loadWatchlist,
  refreshWatchItem,
  saveWatchlist,
  type WatchEvent,
  type WatchHealth,
  type WatchItem,
  type WatchSeverity,
} from '../lib/watchMonitor';
import { formatAge, formatUsd, shortAddress } from '../lib/format';

type View = 'watchlist' | 'activity';
type Filter = 'all' | 'attention';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_SAMPLES = SAMPLE_TOKENS.slice(0, 3);

function formatPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'Not available';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value >= 1 ? 2 : value >= 0.01 ? 4 : 8,
  }).format(value);
}

function timeAgo(value: string | undefined): string {
  if (!value) return 'Not checked yet';
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'Not checked yet';
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return `${Math.floor(seconds / 86400)} days ago`;
}

function getInitials(symbol: string): string {
  return (symbol || '?').slice(0, 2).toUpperCase();
}

function getHealthClass(health: WatchHealth): string {
  if (health === 'critical') return 'health-critical';
  if (health === 'warning') return 'health-warning';
  return 'health-healthy';
}

function getStatusLabel(item: WatchItem): string {
  const health = getWatchHealth(item);
  const hasChange = item.events.length > 0;
  if (hasChange && health === 'critical') return 'Critical change';
  if (hasChange && health === 'warning') return 'Change to review';
  if (health === 'critical') return 'Risk flagged';
  if (health === 'warning') return 'Review baseline';
  return 'No signal flagged';
}

function signalValue(value: boolean | null): { label: string; tone: 'good' | 'bad' | 'unknown' } {
  if (value === null) return { label: 'Not available', tone: 'unknown' };
  return value
    ? { label: 'Revoked', tone: 'good' }
    : { label: 'Active', tone: 'bad' };
}

function SignalRow({
  icon,
  label,
  value,
  note,
  tone = 'neutral',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note?: string;
  tone?: 'good' | 'bad' | 'neutral' | 'unknown';
}) {
  return (
    <div className="signal-row">
      <div className="signal-row-icon">{icon}</div>
      <div className="signal-row-copy">
        <span>{label}</span>
        {note && <small>{note}</small>}
      </div>
      <strong className={`signal-${tone}`}>{value}</strong>
    </div>
  );
}

function EventRow({ event, index }: { event: WatchEvent; index: number }) {
  const icon = event.severity === 'critical'
    ? <CircleAlert size={16} />
    : event.severity === 'warning'
      ? <Eye size={16} />
      : <Activity size={16} />;

  return (
    <article className="change-row">
      <div className="change-index">{String(index + 1).padStart(2, '0')}</div>
      <div className={`change-symbol change-${event.severity}`}>{icon}</div>
      <div className="change-copy">
        <div className="change-title-line">
          <h3>{event.title}</h3>
          <span className={`severity severity-${event.severity}`}>{event.severity}</span>
        </div>
        <p>{event.detail}</p>
        <div className="change-meta">{event.tokenName} · {event.symbol} · {timeAgo(event.createdAt)}</div>
      </div>
      {event.metric && <div className="change-metric">{event.metric}</div>}
    </article>
  );
}

function TokenMark({ symbol }: { symbol: string }) {
  return <div className="token-mark" aria-hidden="true">{getInitials(symbol)}</div>;
}

function WatchlistRow({
  item,
  selected,
  onSelect,
}: {
  item: WatchItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const health = getWatchHealth(item);
  return (
    <button
      type="button"
      className={`asset-row ${selected ? 'asset-row-selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className="asset-identity">
        <TokenMark symbol={item.symbol} />
        <span className="asset-name">
          <strong>{item.name}</strong>
          <small>{item.symbol} <span>·</span> {shortAddress(item.address, 4)}</small>
        </span>
      </span>
      <span className="asset-price">
        <strong>{formatPrice(item.snapshot.priceUsd)}</strong>
        <small>latest price</small>
      </span>
      <span className="asset-liquidity">
        <strong>{formatUsd(item.snapshot.topPoolLiquidityUsd, { compact: true })}</strong>
        <small>top pool</small>
      </span>
      <span className="asset-status">
        <span className={`health-label ${getHealthClass(health)}`}>
          <i />
          {getStatusLabel(item)}
        </span>
        <small>{timeAgo(item.lastCheckedAt)}</small>
      </span>
    </button>
  );
}

function TokenDetail({
  item,
  onRemove,
}: {
  item: WatchItem;
  onRemove: (item: WatchItem) => void;
}) {
  const health = getWatchHealth(item);
  const mint = signalValue(item.snapshot.mintAuthorityRevoked);
  const freeze = signalValue(item.snapshot.freezeAuthorityRevoked);

  return (
    <aside className="asset-inspector" aria-label={`Details for ${item.name}`}>
      <div className="inspector-heading">
        <span>Selected asset</span>
        <span className="inspector-timestamp"><Clock3 size={13} /> {timeAgo(item.lastCheckedAt)}</span>
      </div>

      <div className="inspector-identity">
        <TokenMark symbol={item.symbol} />
        <div>
          <h2>{item.name}</h2>
          <p>{item.symbol} <span>·</span> {shortAddress(item.address, 5)}</p>
        </div>
      </div>

      <div className="inspector-value">
        <div>
          <span>Latest price</span>
          <strong>{formatPrice(item.snapshot.priceUsd)}</strong>
        </div>
        <span className={`health-label ${getHealthClass(health)}`}>
          <i />
          {getStatusLabel(item)}
        </span>
      </div>

      <div className="inspector-section-title">
        <h3>What the latest check found</h3>
        <span>CoinGecko data</span>
      </div>

      <div className="signal-list">
        <SignalRow
          icon={<Fingerprint size={15} />}
          label="Mint authority"
          value={mint.label}
          note="Can new tokens be created?"
          tone={mint.tone}
        />
        <SignalRow
          icon={<ShieldCheck size={15} />}
          label="Freeze authority"
          value={freeze.label}
          note="Can token accounts be frozen?"
          tone={freeze.tone}
        />
        <SignalRow
          icon={<Droplets size={15} />}
          label="Top-pool liquidity"
          value={formatUsd(item.snapshot.topPoolLiquidityUsd, { compact: true })}
          note="Liquidity in the largest tracked pool"
        />
        <SignalRow
          icon={<Clock3 size={15} />}
          label="Pool age"
          value={formatAge(item.snapshot.topPoolAgeHours)}
        />
        <SignalRow
          icon={<Users size={15} />}
          label="Top ten holders"
          value={item.snapshot.top10HolderSharePct === null ? 'Not available' : `${item.snapshot.top10HolderSharePct.toFixed(1)}%`}
          note="Combined share of the ten largest wallets"
        />
        <SignalRow
          icon={<Activity size={15} />}
          label="Buy / sell trade count"
          value={item.snapshot.buyVsSellRatio24h === null ? 'Not available' : `${item.snapshot.buyVsSellRatio24h.toFixed(2)}×`}
          note="Trade count ratio, not trade volume"
        />
      </div>

      {item.snapshot.reasons.length > 0 && (
        <div className="inspector-reading">
          <h3>Plain-English reading</h3>
          {item.snapshot.reasons.slice(0, 2).map((reason, index) => (
            <div className="reading-line" key={`${reason.question}-${index}`}>
              <span className={`reading-dot reading-${reason.level}`} />
              <p>{reason.text}</p>
            </div>
          ))}
        </div>
      )}

      <div className="inspector-foot">
        <span>{item.snapshot.demo ? 'Sample snapshot' : 'Live API snapshot'}</span>
        <button type="button" onClick={() => onRemove(item)}><Trash2 size={14} /> Remove</button>
      </div>
      <p className="inspector-disclaimer">Unavailable data is not a pass. A healthy reading is not a guarantee that a token is safe.</p>
    </aside>
  );
}

function EmptyWatchlist({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-watchlist">
      <div className="empty-mark"><Eye size={21} /></div>
      <h3>Nothing on your watchlist yet.</h3>
      <p>Add a Solana token to take its first snapshot. Sonar will compare future checks with that starting point.</p>
      <button type="button" className="button button-primary" onClick={onAdd}><Plus size={16} /> Watch a token</button>
    </div>
  );
}

function EmptyActivity({ onGoToWatchlist }: { onGoToWatchlist: () => void }) {
  return (
    <div className="empty-activity">
      <div className="empty-mark"><Activity size={21} /></div>
      <h3>No changes recorded yet.</h3>
      <p>This log fills when a later check differs enough from the first snapshot to warrant your attention. Demo snapshots never invent change alerts.</p>
      <button type="button" className="text-action" onClick={onGoToWatchlist}>Back to your watchlist</button>
    </div>
  );
}

export function SonarWatch() {
  const { connected } = useWallet();
  const [items, setItems] = useState<WatchItem[]>([]);
  const [view, setView] = useState<View>('watchlist');
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [draftAddress, setDraftAddress] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  );
  const events = useMemo(() => getAllWatchEvents(items), [items]);
  const attentionCount = items.filter((item) => getWatchHealth(item) !== 'healthy').length;
  const criticalCount = items.filter((item) => getWatchHealth(item) === 'critical').length;
  const demoCount = items.filter((item) => item.snapshot.demo).length;
  const demoMode = items.length > 0 && demoCount === items.length;
  const mixedDemoMode = demoCount > 0 && demoCount < items.length;
  const visibleItems = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesFilter = filter === 'all' || getWatchHealth(item) !== 'healthy';
      const matchesSearch =
        !needle ||
        item.name.toLowerCase().includes(needle) ||
        item.symbol.toLowerCase().includes(needle) ||
        item.address.toLowerCase().includes(needle);
      return matchesFilter && matchesSearch;
    });
  }, [filter, items, search]);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      const saved = loadWatchlist();
      if (saved.length) {
        if (!cancelled) {
          setItems(saved);
          setSelectedId(saved[0]?.id ?? null);
          const latest = saved.reduce<string | null>((current, item) => {
            if (!current) return item.lastCheckedAt;
            return new Date(item.lastCheckedAt).getTime() > new Date(current).getTime()
              ? item.lastCheckedAt
              : current;
          }, null);
          setLastSync(latest);
          setHydrated(true);
        }
        return;
      }
      const seeded = await Promise.all(
        DEFAULT_SAMPLES.map(async (sample) => {
          try {
            return createWatchItem(await checkToken(sample.address));
          } catch {
            return null;
          }
        })
      );
      const initial = seeded.filter((item): item is WatchItem => item !== null);
      if (!cancelled) {
        setItems(initial);
        setSelectedId(initial[0]?.id ?? null);
        setLastSync(new Date().toISOString());
        setHydrated(true);
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (hydrated) saveWatchlist(items);
  }, [hydrated, items]);

  const refreshAll = useCallback(async () => {
    if (!items.length || refreshing) return;
    setRefreshing(true);
    setError(null);
    try {
      const updated = await Promise.all(
        items.map(async (item) => {
          try {
            return refreshWatchItem(item, await checkToken(item.address));
          } catch {
            return item;
          }
        })
      );
      setItems(updated);
      setLastSync(new Date().toISOString());
    } catch {
      setError('Sonar could not refresh the watchlist. Check your connection and try again.');
    } finally {
      setRefreshing(false);
    }
  }, [items, refreshing]);

  useEffect(() => {
    if (!hydrated || !autoRefresh || items.length === 0) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshAll();
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [autoRefresh, hydrated, items.length, refreshAll]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function addToken(address: string) {
    const clean = address.trim();
    if (!clean) return;
    if (items.some((item) => item.address.toLowerCase() === clean.toLowerCase())) {
      setError('That token is already on your watchlist.');
      return;
    }
    setAdding(true);
    setError(null);
    try {
      const result = await checkToken(clean);
      if (result.demo && result.symbol === '?') {
        throw new Error('This address could not be checked in demo mode. Configure a server-side CoinGecko key to inspect custom tokens.');
      }
      const next = createWatchItem(result);
      setItems((current) => [next, ...current]);
      setSelectedId(next.id);
      setDraftAddress('');
      setShowAdd(false);
      setView('watchlist');
      setToast(`${result.symbol} added to your watchlist`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not inspect that token address.');
    } finally {
      setAdding(false);
    }
  }

  function removeToken(item: WatchItem) {
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    if (selectedId === item.id) {
      const next = items.find((entry) => entry.id !== item.id);
      setSelectedId(next?.id ?? null);
    }
    setToast(`${item.symbol} removed from your watchlist`);
  }

  return (
    <div className="sonar-app">
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="Sonar home">
          <span className="wordmark-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>sonar</span>
        </a>

        <nav className="primary-nav" aria-label="Main navigation">
          <button type="button" className={view === 'watchlist' ? 'nav-active' : ''} onClick={() => setView('watchlist')}>Watchlist</button>
          <button type="button" className={view === 'activity' ? 'nav-active' : ''} onClick={() => setView('activity')}>
            Signal log{events.length > 0 && <span className="nav-total">{events.length}</span>}
          </button>
        </nav>

        <div className="header-actions">
          <span className={`connection-state ${connected ? 'connection-connected' : ''}`}>
            <i /> {connected ? 'Wallet connected' : 'Wallet optional'}
          </span>
          <WalletMultiButton />
        </div>
      </header>

      <main className="page-wrap">
        <section className="intro">
          <div className="intro-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> SOLANA / TOKEN MONITORING</div>
            <h1>Know when the<br className="desktop-break" /> picture changes.</h1>
            <p>Sonar keeps an eye on the tokens you hold and brings meaningful changes to the surface, in plain English.</p>
          </div>
          <div className="intro-action">
            <div className="monitoring-tools">
              <div className="monitoring-note"><span className={`signal-led ${autoRefresh ? '' : 'signal-led-paused'}`} /> {autoRefresh ? 'Checks on while this tab is open' : 'Automatic checks paused'}</div>
              <button
                type="button"
                className="monitor-toggle"
                onClick={() => setAutoRefresh((value) => !value)}
                aria-pressed={autoRefresh}
              >
                {autoRefresh ? 'Pause checks' : 'Resume checks'}
              </button>
            </div>
            <button type="button" className="button button-primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Watch a token</button>
          </div>
        </section>

        {(demoMode || mixedDemoMode) && (
          <div className="demo-note">
            <span className="demo-note-mark">i</span>
            <p><strong>{mixedDemoMode ? 'Sample and live snapshots are mixed.' : 'This is a sample watchlist.'}</strong> The readings below are illustrative, not live measurements. Custom tokens need a server-side CoinGecko API key.</p>
            <span className="demo-note-label">DEMO</span>
          </div>
        )}

        {error && (
          <div className="error-note" role="alert">
            <CircleAlert size={16} /><span>{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Dismiss error"><X size={15} /></button>
          </div>
        )}

        <section className="status-ledger" aria-label="Monitoring summary">
          <div className="ledger-item">
            <strong>{String(items.length).padStart(2, '0')}</strong>
            <span>Tokens watched</span>
          </div>
          <div className="ledger-item ledger-attention">
            <strong>{String(attentionCount).padStart(2, '0')}</strong>
            <span>Need a closer look</span>
          </div>
          <div className="ledger-item">
            <strong>{String(events.length).padStart(2, '0')}</strong>
            <span>New changes</span>
          </div>
          <div className="ledger-updated">
            <span>Last checked</span>
            <strong>{lastSync ? timeAgo(lastSync) : 'Waiting for first check'}</strong>
            <button type="button" onClick={refreshAll} disabled={refreshing || items.length === 0} aria-label="Refresh watchlist">
              <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
            </button>
          </div>
        </section>

        {view === 'watchlist' ? (
          <section className="work-area">
            <div className="watchlist-column">
              <div className="section-heading">
                <div>
                  <span className="section-index">01 / WATCHLIST</span>
                  <h2>Your tokens</h2>
                  <p>Each token gets a baseline. Future checks are compared against it.</p>
                </div>
                <button type="button" className="quiet-button" onClick={refreshAll} disabled={refreshing || items.length === 0}>
                  <RefreshCw size={14} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Checking' : 'Check now'}
                </button>
              </div>

              <div className="list-controls">
                <div className="filter-tabs" role="group" aria-label="Filter watchlist">
                  <button type="button" className={filter === 'all' ? 'filter-active' : ''} onClick={() => setFilter('all')}>All <span>{items.length}</span></button>
                  <button type="button" className={filter === 'attention' ? 'filter-active' : ''} onClick={() => setFilter('attention')}>Review <span>{attentionCount}</span></button>
                </div>
                <label className="search-box">
                  <Search size={15} />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a token" aria-label="Search tokens" />
                </label>
              </div>

              <div className="asset-list">
                <div className="asset-list-head">
                  <span>Asset</span>
                  <span>Price</span>
                  <span>Liquidity</span>
                  <span>Latest check</span>
                </div>
                {visibleItems.map((item) => (
                  <WatchlistRow
                    key={item.id}
                    item={item}
                    selected={selectedItem?.id === item.id}
                    onSelect={() => setSelectedId(item.id)}
                  />
                ))}
                {visibleItems.length === 0 && (
                  items.length === 0
                    ? <EmptyWatchlist onAdd={() => setShowAdd(true)} />
                    : <div className="list-empty"><Search size={18} /><span>No tokens match that search.</span></div>
                )}
              </div>

              <div className="list-footnote">
                <span>Showing {visibleItems.length} of {items.length} tokens</span>
                <span>{demoMode ? 'Sample observations' : 'CoinGecko observations'}</span>
              </div>
            </div>

            {selectedItem ? (
              <TokenDetail item={selectedItem} onRemove={removeToken} />
            ) : (
              <aside className="inspector-placeholder">
                <Eye size={21} />
                <p>Select a token to inspect its latest snapshot.</p>
              </aside>
            )}
          </section>
        ) : (
          <section className="activity-page">
            <div className="section-heading">
              <div>
                <span className="section-index">02 / SIGNAL LOG</span>
                <h2>What changed</h2>
                <p>A record of meaningful differences between successful checks.</p>
              </div>
              <button type="button" className="quiet-button" onClick={refreshAll} disabled={refreshing || items.length === 0}>
                <RefreshCw size={14} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Checking' : 'Check now'}
              </button>
            </div>
            {events.length > 0 ? (
              <div className="change-list">
                {events.map((event, index) => <EventRow key={event.id} event={event} index={index} />)}
              </div>
            ) : (
              <EmptyActivity onGoToWatchlist={() => setView('watchlist')} />
            )}
          </section>
        )}

        <footer className="page-footer">
          <div className="footer-brand"><span className="wordmark-symbol"><i /><i /><i /></span> SONAR</div>
          <p>Market observations, not guarantees. Always verify before trading.</p>
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Market data by CoinGecko</a>
        </footer>
      </main>

      {showAdd && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAdd(false); }}>
          <section className="add-modal" role="dialog" aria-modal="true" aria-labelledby="add-modal-title">
            <div className="modal-top">
              <span className="section-index">ADD TO WATCHLIST</span>
              <button type="button" className="modal-close" onClick={() => setShowAdd(false)} aria-label="Close dialog"><X size={18} /></button>
            </div>
            <h2 id="add-modal-title">Keep an eye on a token.</h2>
            <p>Paste a Solana token mint address. Sonar will take its first snapshot and use it as the reference for future checks.</p>
            <form onSubmit={(event) => { event.preventDefault(); addToken(draftAddress); }}>
              <label htmlFor="token-address">Token mint address</label>
              <input id="token-address" className="address-input" value={draftAddress} onChange={(event) => setDraftAddress(event.target.value)} placeholder="Paste a Solana address" autoFocus />
              <div className="sample-picks">
                <span>Try a known token</span>
                {DEFAULT_SAMPLES.map((sample) => (
                  <button key={sample.address} type="button" onClick={() => setDraftAddress(sample.address)}>{sample.label.split(' ')[0]}</button>
                ))}
              </div>
              <div className="modal-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={!draftAddress.trim() || adding}>
                  {adding ? <><RefreshCw size={15} className="spin" /> Checking token</> : <><Eye size={15} /> Start watching</>}
                </button>
              </div>
            </form>
            <div className="modal-assurance"><ShieldCheck size={15} /> Read-only check. No transaction or signature required.</div>
          </section>
        </div>
      )}

      {toast && <div className="sonar-toast"><Check size={15} /> {toast}</div>}
    </div>
  );
}
