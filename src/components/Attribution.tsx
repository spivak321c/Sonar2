// Sonar — CoinGecko API attribution shown on every data view.

interface Props {
  demo?: boolean;
}

export function Attribution({ demo }: Props) {
  return (
    <div className="mt-8 pt-4 border-t border-[#e5e4de] flex flex-wrap items-center justify-between gap-2 text-xs text-[#666863]">
      <div className="flex flex-wrap items-center gap-2">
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
        {demo && (
          <>
            <span aria-hidden="true">·</span>
            <span>Using sample data (add COINGECKO_API_KEY in Settings &gt; Secrets for live lookups)</span>
          </>
        )}
      </div>
      <span>Read-only · Never touches your funds</span>
    </div>
  );
}
