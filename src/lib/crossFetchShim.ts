// Browser-safe shim for `cross-fetch` that delegates directly to native
// `globalThis.fetch` without mutating or shadowing `window.fetch`.
const boundFetch: typeof globalThis.fetch = (...args) => globalThis.fetch(...args);

export const fetch = boundFetch;
export const Headers = globalThis.Headers;
export const Request = globalThis.Request;
export const Response = globalThis.Response;
export default boundFetch;
