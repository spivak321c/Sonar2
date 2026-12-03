// Sonar — CoinGecko API attribution.
// Required on every screen displaying data fetched from CoinGecko.

interface Props {
  demo?: boolean;
}

export function Attribution({ demo }: Props) {
  return (
    <div className="mt-8 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
      <div className="flex items-center gap-2">
        <span>
          Data by{' '}
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noreferrer"
            className="text-slate-700 underline underline-offset-2 hover:text-slate-900"
          >
            CoinGecko API
          </a>
        </span>
        {demo && (
          <>
            <span aria-hidden="true">·</span>
            <span>Demo fixtures active (configure COINGECKO_API_KEY on server for live calls)</span>
          </>
        )}
      </div>
      <span>Read-only · Zero custody</span>
    </div>
  );
}
