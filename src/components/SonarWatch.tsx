import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Droplets,
  Eye,
  Fingerprint,
  Plus,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
  Zap,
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

type View = 'overview' | 'watchlist' | 'activity';
type Filter = 'all' | 'attention';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_SAMPLES = SAMPLE_TOKENS.slice(0, 3);

function formatPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value >= 1 ? 2 : value >= 0.01 ? 4 : 8,
  }).format(value);
}

function timeAgo(value: string | undefined): string {
  if (!value) return 'Not checked yet';
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function statusLabel(health: WatchHealth): string {
  if (health === 'critical') return 'High risk';
  if (health === 'warning') return 'Review';
  return 'No new issues';
}

function severityLabel(severity: WatchSeverity): string {
  if (severity === 'critical') return 'Critical';
  if (severity === 'warning') return 'Watch';
  return 'Update';
}

function getEventStyle(severity: WatchSeverity): string {
  if (severity === 'critical') return 'event-critical';
  if (severity === 'warning') return 'event-warning';
  return 'event-info';
}

function signalValue(value: boolean | null): { label: string; kind: 'good' | 'bad' | 'unknown' } {
  if (value === null) return { label: 'Not available', kind: 'unknown' };
  return value
    ? { label: 'Revoked', kind: 'good' }
    : { label: 'Still active', kind: 'bad' };
}

function getHealthClass(health: WatchHealth): string {
  if (health === 'critical') return 'health-critical';
  if (health === 'warning') return 'health-warning';
  return 'health-healthy';
}

function getInitials(symbol: string): string {
  return (symbol || '?').slice(0, 2).toUpperCase();
}

function SignalRow({
  icon,
  label,
  value,
  detail,
  tone = 'neutral',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail?: string;
  tone?: 'good' | 'warning' | 'bad' | 'neutral';
}) {
  return (
    <div className="signal-row">
      <div className="signal-icon">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="signal-label">{label}</div>
        {detail && <div className="signal-detail">{detail}</div>}
      </div>
      <span className={`signal-value signal-${tone}`}>{value}</span>
    </div>
  );
}

function EventRow({ event }: { event: WatchEvent }) {
  const Icon = event.severity === 'critical'
    ? ShieldAlert
    : event.severity === 'warning'
      ? CircleAlert
      : Activity;
  return (
    <div className="event-row">
      <div className={`event-icon ${getEventStyle(event.severity)}`}>
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="event-title">{event.title}</span>
          <span className={`event-tag ${getEventStyle(event.severity)}`}>
            {severityLabel(event.severity)}
          </span>
        </div>
        <p className="event-detail">{event.detail}</p>
        <p className="event-meta">{event.symbol} · {timeAgo(event.createdAt)}</p>
      </div>
      {event.metric && <div className="event-metric">{event.metric}</div>}
    </div>
  );
}

function TokenMark({ symbol }: { symbol: string }) {
  return <div className="token-mark">{getInitials(symbol)}</div>;
}

export function SonarWatch() {
  const { connected, publicKey } = useWallet();
  const [items, setItems] = useState<WatchItem[]>([]);
  const [view, setView] = useState<View>('overview');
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
    return items.filter((item) => {
      const matchesFilter = filter === 'all' || getWatchHealth(item) !== 'healthy';
      const needle = search.trim().toLowerCase();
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
            const snapshot = await checkToken(item.address);
            return refreshWatchItem(item, snapshot);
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
    const timeout = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function addToken(address: string) {
    const clean = address.trim();
    if (!clean) return;
    if (items.some((item) => item.address.toLowerCase() === clean.toLowerCase())) {
      setError('That token is already in your watchlist.');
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
      setToast(`${result.symbol} added to Sonar Watch`);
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

  const navItems: Array<{ id: View; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <Activity size={17} /> },
    { id: 'watchlist', label: 'My watchlist', icon: <Eye size={17} /> },
    { id: 'activity', label: 'Signal history', icon: <Bell size={17} /> },
  ];

  return (
    <div className="sonar-app">
      <aside className="sonar-sidebar">
        <div className="brand-lockup">
          <div className="brand-symbol"><Radio size={20} strokeWidth={2.4} /></div>
          <div>
            <div className="brand-name">sonar<span>.</span></div>
            <div className="brand-caption">SOLANA WATCH</div>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`sidebar-link ${view === item.id ? 'sidebar-link-active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'activity' && events.length > 0 && (
                <span className="nav-count">{events.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="sidebar-note-icon"><ShieldCheck size={17} /></div>
            <div>
              <strong>Read-only protection</strong>
              <p>Sonar never asks to move your funds.</p>
            </div>
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" />
            <span>{autoRefresh ? 'Monitoring enabled' : 'Monitoring paused'}</span>
          </div>
        </div>
      </aside>

      <div className="sonar-main">
        <header className="topbar">
          <div className="topbar-breadcrumb">
            <span>SONAR</span><ChevronRight size={13} /><strong>{view === 'overview' ? 'Overview' : view === 'watchlist' ? 'My watchlist' : 'Signal history'}</strong>
          </div>
          <div className="topbar-actions">
            <div className={`data-mode-pill ${demoMode ? 'data-mode-demo' : 'data-mode-live'}`}>
              <span className="status-dot" />
              {demoMode ? 'Demo environment' : mixedDemoMode ? 'Mixed data' : 'Live market data'}
            </div>
            <WalletMultiButton />
          </div>
        </header>

        <main className="page-content">
          {(demoMode || mixedDemoMode) && (
            <div className="demo-notice">
              <CircleAlert size={16} />
              <span><strong>{mixedDemoMode ? 'Some sample data is active.' : 'Demo data is active.'}</strong> Sample readings are not live market measurements. Add a rotated CoinGecko API key to Vercel's server-side environment to inspect custom tokens with live data.</span>
            </div>
          )}

          {error && (
            <div className="error-notice" role="alert">
              <CircleAlert size={16} /><span>{error}</span>
              <button type="button" onClick={() => setError(null)} aria-label="Dismiss error"><X size={15} /></button>
            </div>
          )}

          {view === 'overview' && (
            <>
              <section className="page-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> POST-PURCHASE SECURITY</div>
                  <h1>Stay ahead of what changes.</h1>
                  <p>Sonar watches the tokens you own and explains the signals that deserve your attention.</p>
                </div>
                <div className="heading-actions">
                  <button type="button" className="button button-secondary" onClick={() => setAutoRefresh((value) => !value)}>
                    <Radio size={16} /> {autoRefresh ? 'Pause checks' : 'Resume checks'}
                  </button>
                  <button type="button" className="button button-primary" onClick={() => setShowAdd(true)}>
                    <Plus size={17} /> Add a token
                  </button>
                </div>
              </section>

              <section className="watch-hero">
                <div className="hero-orbit hero-orbit-one" />
                <div className="hero-orbit hero-orbit-two" />
                <div className="hero-copy">
                  <div className="hero-overline"><span className="hero-pulse" /> PROTECTION STATUS</div>
                  <h2>Your watchlist is<br /><em>in view.</em></h2>
                  <p>Small changes can become expensive surprises. Sonar compares each check with the last one, so you can see what actually moved.</p>
                  <div className="hero-footnote"><Clock3 size={13} /> Checks every 5 minutes while this page is open</div>
                </div>
                <div className="hero-summary">
                  <div className="hero-summary-label">MONITORED ASSETS</div>
                  <div className="hero-summary-number">{String(items.length).padStart(2, '0')}</div>
                  <div className="hero-summary-divider" />
                  <div className="hero-summary-stats">
                    <div><span className="hero-stat-dot dot-warning" /><strong>{String(attentionCount).padStart(2, '0')}</strong><small>Need a look</small></div>
                    <div><span className="hero-stat-dot dot-good" /><strong>{String(Math.max(items.length - attentionCount, 0)).padStart(2, '0')}</strong><small>Looking steady</small></div>
                  </div>
                  <div className="hero-sync">
                    <span>LAST CHECK</span>
                    <strong>{lastSync ? timeAgo(lastSync) : 'Waiting for first check'}</strong>
                    <button type="button" onClick={refreshAll} disabled={refreshing || items.length === 0} aria-label="Refresh all watched tokens">
                      <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
                    </button>
                  </div>
                </div>
              </section>

              <section className="stat-grid">
                <div className="stat-card">
                  <div className="stat-card-top"><span>ASSETS WATCHED</span><Eye size={16} /></div>
                  <div className="stat-number">{items.length.toString().padStart(2, '0')}</div>
                  <div className="stat-caption">Tokens in your personal watchlist</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-top"><span>NEEDS ATTENTION</span><CircleAlert size={16} /></div>
                  <div className={`stat-number ${attentionCount ? 'stat-number-warning' : ''}`}>{attentionCount.toString().padStart(2, '0')}</div>
                  <div className="stat-caption">{criticalCount} high-risk · {Math.max(attentionCount - criticalCount, 0)} worth reviewing</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-top"><span>NEW SIGNALS</span><Activity size={16} /></div>
                  <div className="stat-number">{events.length.toString().padStart(2, '0')}</div>
                  <div className="stat-caption">Changes found across your saved checks</div>
                </div>
              </section>

              <section className="content-grid">
                <div className="panel watchlist-panel">
                  <div className="panel-heading">
                    <div>
                      <div className="panel-kicker">YOUR ASSETS</div>
                      <h2>Watchlist</h2>
                      <p>Latest observations, at a glance.</p>
                    </div>
                    <button type="button" className="text-link" onClick={() => setView('watchlist')}>View all <ChevronRight size={15} /></button>
                  </div>
                  <WatchlistTable
                    items={visibleItems.slice(0, 5)}
                    selectedId={selectedItem?.id ?? null}
                    onSelect={(item) => { setSelectedId(item.id); setView('watchlist'); }}
                    onRemove={removeToken}
                  />
                  {items.length === 0 && <EmptyState onAdd={() => setShowAdd(true)} />}
                </div>

                <div className="panel signals-panel">
                  <div className="panel-heading">
                    <div>
                      <div className="panel-kicker">WHAT CHANGED</div>
                      <h2>Recent signals</h2>
                      <p>New findings from your latest checks.</p>
                    </div>
                    <span className="signal-count">{events.length}</span>
                  </div>
                  {events.length ? (
                    <div className="event-list compact-event-list">
                      {events.slice(0, 4).map((event) => <EventRow key={event.id} event={event} />)}
                    </div>
                  ) : (
                    <div className="quiet-state">
                      <div className="quiet-state-icon"><ShieldCheck size={21} /></div>
                      <strong>No new changes yet</strong>
                      <p>When a monitored signal moves beyond its threshold, you'll see what changed and why it matters here.</p>
                    </div>
                  )}
                  <div className="panel-footnote"><span className="tiny-live-dot" /> {autoRefresh ? 'Automatic checks are on' : 'Automatic checks are paused'}</div>
                </div>
              </section>
            </>
          )}

          {view === 'watchlist' && (
            <>
              <section className="page-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL MONITOR</div>
                  <h1>My watchlist.</h1>
                  <p>Every token gets a baseline. New observations are compared against it.</p>
                </div>
                <div className="heading-actions">
                  <button type="button" className="button button-secondary" onClick={refreshAll} disabled={refreshing}>
                    <RefreshCw size={16} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Checking…' : 'Check now'}
                  </button>
                  <button type="button" className="button button-primary" onClick={() => setShowAdd(true)}>
                    <Plus size={17} /> Add a token
                  </button>
                </div>
              </section>
              <div className="watchlist-toolbar">
                <div className="filter-tabs">
                  <button type="button" className={filter === 'all' ? 'filter-active' : ''} onClick={() => setFilter('all')}>All assets <span>{items.length}</span></button>
                  <button type="button" className={filter === 'attention' ? 'filter-active' : ''} onClick={() => setFilter('attention')}>Needs attention <span>{attentionCount}</span></button>
                </div>
                <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tokens or addresses" /></label>
              </div>
              <section className="content-grid watchlist-detail-grid">
                <div className="panel full-watchlist-panel">
                  <WatchlistTable
                    items={visibleItems}
                    selectedId={selectedItem?.id ?? null}
                    onSelect={(item) => setSelectedId(item.id)}
                    onRemove={removeToken}
                  />
                  {visibleItems.length === 0 && (
                    <div className="quiet-state">
                      <Search size={22} />
                      <strong>No matching assets</strong>
                      <p>Try another search or switch the filter.</p>
                    </div>
                  )}
                </div>
                <div className="panel detail-panel">
                  {selectedItem ? (
                    <TokenDetail item={selectedItem} onRemove={removeToken} />
                  ) : (
                    <EmptyState onAdd={() => setShowAdd(true)} />
                  )}
                </div>
              </section>
            </>
          )}

          {view === 'activity' && (
            <>
              <section className="page-heading">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line" /> MONITORING HISTORY</div>
                  <h1>Signal history.</h1>
                  <p>A running record of changes detected between your saved observations.</p>
                </div>
                <div className="heading-actions">
                  <button type="button" className="button button-secondary" onClick={refreshAll} disabled={refreshing}>
                    <RefreshCw size={16} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Checking…' : 'Check now'}
                  </button>
                </div>
              </section>
              <section className="panel activity-panel">
                <div className="panel-heading">
                  <div><div className="panel-kicker">ALL MONITORED ASSETS</div><h2>Recent observations</h2><p>Signals are created when a change crosses a defined threshold.</p></div>
                  <span className="signal-count">{events.length}</span>
                </div>
                {events.length ? (
                  <div className="event-list">
                    {events.map((event) => <EventRow key={event.id} event={event} />)}
                  </div>
                ) : (
                  <div className="quiet-state activity-quiet">
                    <div className="quiet-state-icon"><Activity size={21} /></div>
                    <strong>Your signal history starts here</strong>
                    <p>Once a token has been checked more than once, Sonar can compare its price, pool liquidity, holder concentration and authority settings.</p>
                    <button type="button" className="button button-secondary" onClick={() => setView('watchlist')}>Open watchlist <ChevronRight size={15} /></button>
                  </div>
                )}
              </section>
            </>
          )}

          <footer className="app-footer">
            <div className="footer-brand"><span className="footer-mark"><Radio size={14} /></span> SONAR WATCH</div>
            <div className="footer-disclaimer">Market observations, not guarantees. Always verify before trading.</div>
            <div className="footer-attribution">Data by <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a></div>
          </footer>
        </main>
      </div>

      {showAdd && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAdd(false); }}>
          <section className="add-modal" role="dialog" aria-modal="true" aria-labelledby="add-modal-title">
            <div className="modal-topline"><div className="modal-icon"><Plus size={19} /></div><button type="button" className="icon-button" onClick={() => setShowAdd(false)} aria-label="Close dialog"><X size={18} /></button></div>
            <div className="panel-kicker">EXPAND YOUR COVERAGE</div>
            <h2 id="add-modal-title">Add a token to watch.</h2>
            <p>Paste a Solana token mint address. Sonar will create a baseline from the latest available on-chain market signals.</p>
            <form onSubmit={(event) => { event.preventDefault(); addToken(draftAddress); }}>
              <label className="form-label" htmlFor="token-address">TOKEN MINT ADDRESS</label>
              <input id="token-address" className="modal-input" value={draftAddress} onChange={(event) => setDraftAddress(event.target.value)} placeholder="Paste Solana token address" autoFocus />
              <div className="sample-row">
                <span>Try a known token:</span>
                {DEFAULT_SAMPLES.map((sample) => (
                  <button key={sample.address} type="button" onClick={() => setDraftAddress(sample.address)}>{sample.label.split(' ')[0]}</button>
                ))}
              </div>
              <div className="modal-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={!draftAddress.trim() || adding}>
                  {adding ? <><RefreshCw size={15} className="spin" /> Checking token…</> : <><Eye size={15} /> Start watching</>}
                </button>
              </div>
            </form>
            <div className="modal-security"><ShieldCheck size={15} /> Read-only inspection. No transaction or wallet signature required.</div>
          </section>
        </div>
      )}

      {toast && <div className="sonar-toast"><Check size={16} /> {toast}</div>}
    </div>
  );
}

function WatchlistTable({
  items,
  selectedId,
  onSelect,
  onRemove,
}: {
  items: WatchItem[];
  selectedId: string | null;
  onSelect: (item: WatchItem) => void;
  onRemove: (item: WatchItem) => void;
}) {
  if (!items.length) return null;
  return (
    <div className="watch-table">
      <div className="watch-table-head">
        <span>ASSET</span><span>PRICE</span><span>POOL LIQUIDITY</span><span>STATUS</span>
      </div>
      {items.map((item) => {
        const health = getWatchHealth(item);
        return (
          <div key={item.id} className={`watch-row ${selectedId === item.id ? 'watch-row-selected' : ''}`}>
            <button type="button" className="watch-row-main" onClick={() => onSelect(item)}>
              <TokenMark symbol={item.symbol} />
              <span className="watch-token-copy">
                <strong>{item.name}</strong>
                <small>{item.symbol} · {shortAddress(item.address, 4)}</small>
              </span>
            </button>
            <button type="button" className="watch-cell-button" onClick={() => onSelect(item)}>
              <strong>{formatPrice(item.snapshot.priceUsd)}</strong>
              <small>Market price</small>
            </button>
            <button type="button" className="watch-cell-button liquidity-cell" onClick={() => onSelect(item)}>
              <strong>{formatUsd(item.snapshot.topPoolLiquidityUsd, { compact: true })}</strong>
              <small>Top pool</small>
            </button>
            <div className="watch-row-status">
              <span className={`health-pill ${getHealthClass(health)}`}><span />{statusLabel(health)}</span>
              <small>{timeAgo(item.lastCheckedAt)}</small>
            </div>
            <div className="watch-row-action">
              <button type="button" onClick={() => onSelect(item)} aria-label={`Inspect ${item.symbol}`}><ChevronRight size={17} /></button>
              <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${item.symbol}`}><Trash2 size={15} /></button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TokenDetail({ item, onRemove }: { item: WatchItem; onRemove: (item: WatchItem) => void }) {
  const health = getWatchHealth(item);
  const mint = signalValue(item.snapshot.mintAuthorityRevoked);
  const freeze = signalValue(item.snapshot.freezeAuthorityRevoked);
  return (
    <div>
      <div className="detail-asset-head">
        <TokenMark symbol={item.symbol} />
        <div className="min-w-0 flex-1">
          <h2>{item.name}</h2>
          <p>{item.symbol} · {shortAddress(item.address, 5)}</p>
        </div>
        <span className={`health-pill ${getHealthClass(health)}`}><span />{statusLabel(health)}</span>
      </div>
      <div className="detail-price-block">
        <div className="detail-price-label">LATEST MARKET PRICE</div>
        <div className="detail-price">{formatPrice(item.snapshot.priceUsd)}</div>
        <div className="detail-price-meta"><Clock3 size={13} /> Checked {timeAgo(item.lastCheckedAt)}</div>
      </div>
      <div className="detail-section-heading"><span>SECURITY & LIQUIDITY</span><span>COINGECKO DATA</span></div>
      <div className="signal-list">
        <SignalRow icon={<Fingerprint size={15} />} label="Mint authority" value={mint.label} tone={mint.kind === 'good' ? 'good' : mint.kind === 'bad' ? 'bad' : 'neutral'} detail="Can new tokens be created?" />
        <SignalRow icon={<ShieldCheck size={15} />} label="Freeze authority" value={freeze.label} tone={freeze.kind === 'good' ? 'good' : freeze.kind === 'bad' ? 'bad' : 'neutral'} detail="Can token accounts be frozen?" />
        <SignalRow icon={<Droplets size={15} />} label="Top pool liquidity" value={formatUsd(item.snapshot.topPoolLiquidityUsd, { compact: true })} tone="neutral" detail="Liquidity in the largest tracked pool" />
        <SignalRow icon={<Clock3 size={15} />} label="Pool age" value={formatAge(item.snapshot.topPoolAgeHours)} tone="neutral" detail="Time since the top pool was created" />
        <SignalRow icon={<Users size={15} />} label="Top 10 holders" value={item.snapshot.top10HolderSharePct === null ? 'Not available' : `${item.snapshot.top10HolderSharePct.toFixed(1)}%`} tone={item.snapshot.top10HolderSharePct !== null && item.snapshot.top10HolderSharePct > 50 ? 'bad' : 'neutral'} detail="Share of supply held by the ten largest wallets" />
        <SignalRow icon={<Activity size={15} />} label="Buy / sell trade count" value={item.snapshot.buyVsSellRatio24h === null ? 'Not available' : `${item.snapshot.buyVsSellRatio24h.toFixed(2)}×`} tone="neutral" detail="Trade count ratio, not USD volume" />
      </div>
      <div className="detail-disclaimer"><CircleAlert size={15} /> Missing data is shown as unavailable, not as a clean bill of health. A healthy reading is not a safety guarantee.</div>
      <div className="detail-lower">
        <div><span>ADDED</span><strong>{new Date(item.addedAt).toLocaleDateString()}</strong></div>
        <div><span>DATA MODE</span><strong>{item.snapshot.demo ? 'Sample data' : 'Live API'}</strong></div>
      </div>
      <button type="button" className="remove-watch-button" onClick={() => onRemove(item)}><Trash2 size={14} /> Remove from watchlist</button>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-mark"><Radio size={24} /></div>
      <h3>Your watchlist is waiting.</h3>
      <p>Add a Solana token to create its first observation. Sonar compares future checks against that baseline.</p>
      <button type="button" className="button button-primary" onClick={onAdd}><Plus size={16} /> Add your first token</button>
    </div>
  );
}
