// Sonar — CoinGecko proxy (Vercel serverless function).
//
// The browser never sees the CoinGecko API key. It calls this function with
// a `path` query param naming the CoinGecko endpoint; this function attaches
// the Analyst-plan key from the server environment and forwards the request.
//
// Example (from the client): /api/coingecko?path=onchain/networks/solana/tokens/<address>/info
//
// Deploy target: Vercel (Node serverless function). Works unmodified on any
// host that supports a Node fetch-based handler (Netlify Functions, Cloudflare
// Pages Functions with small adaptation, etc.).

interface VercelRequest {
  query: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

const ALLOWED_PREFIXES = ['onchain/', 'simple/', 'coins/'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { path, ...rest } = req.query;
  const pathStr = Array.isArray(path) ? path[0] : path;

  if (!pathStr) {
    res.status(400).json({ error: 'Missing required "path" query parameter.' });
    return;
  }

  // Guardrail: only ever forward to the CoinGecko endpoint families Sonar
  // actually uses. Prevents this proxy from being used as an open relay.
  if (!ALLOWED_PREFIXES.some((p) => pathStr.startsWith(p))) {
    res.status(400).json({ error: `Path "${pathStr}" is not an allowed CoinGecko endpoint.` });
    return;
  }

  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'COINGECKO_API_KEY is not configured on the server. Running in demo-data mode.',
    });
    return;
  }

  const base = process.env.COINGECKO_API_BASE || 'https://pro-api.coingecko.com/api/v3';
  const keyHeader = base.includes('pro-api') ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(rest)) {
    if (typeof value === 'string') query.set(key, value);
    else if (Array.isArray(value) && value[0]) query.set(key, value[0]);
  }
  const qs = query.toString();
  const url = `${base}/${pathStr}${qs ? `?${qs}` : ''}`;

  try {
    const upstream = await fetch(url, {
      headers: {
        [keyHeader]: apiKey,
        accept: 'application/json',
      },
    });
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: 'Upstream request to CoinGecko failed.' });
  }
}
