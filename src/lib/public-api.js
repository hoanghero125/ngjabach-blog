// Helpers for the public, unauthenticated GET endpoints, so a script cannot make every request
// reach the database:
// 1. one address per resource: unknown query parameters, repeated ones and unexpected values are
//    redirected away, so they cannot dodge the CDN cache;
// 2. a short shared CDN cache;
// 3. a small in-process memo, a last line of defence when a request still reaches the function
//    (for example through query keys the framework strips before the handler sees them).

/**
 * Redirects (308) to the same path with only the allowed, well-formed query parameters.
 * `allowed` maps each key to its accepted values, e.g. { lang: ['en', 'vi'], raw: ['1'] }.
 * Returns true if it redirected.
 */
function redirectToCanonical(req, res, allowed = {}) {
  const url = new URL(req.url, 'http://local');
  const params = url.searchParams;
  const keys = [...params.keys()];
  const clean = keys.every((k, i) => keys.indexOf(k) === i && (allowed[k] || []).includes(params.get(k)));
  if (clean) return false;
  const kept = new URLSearchParams();
  for (const [k, values] of Object.entries(allowed)) {
    const v = params.get(k);
    if (v !== null && values.includes(v)) kept.set(k, v);
  }
  const q = kept.toString();
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.redirect(308, url.pathname + (q ? `?${q}` : ''));
  return true;
}

/**
 * Lets the CDN serve the same answer for `seconds`. `stale` also lets it serve an older copy while it
 * refreshes; leave it off for posts, so an unpublished post disappears within a minute.
 */
function sharedCache(res, seconds = 60, { stale = true } = {}) {
  res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${seconds}${stale ? `, stale-while-revalidate=${seconds * 5}` : ''}`);
}

/** A tiny time-limited memo per function instance: repeated reads within `ttlMs` skip the database. */
function createMemo({ ttlMs, maxEntries = 32 }) {
  const store = new Map();
  return {
    async get(key, load) {
      const hit = store.get(key);
      if (hit && hit.until > Date.now()) return hit.value;
      const value = await load();
      if (store.size >= maxEntries) store.delete(store.keys().next().value);
      store.set(key, { value, until: Date.now() + ttlMs });
      return value;
    },
    clear(key) {
      if (key === undefined) store.clear();
      else store.delete(key);
    },
  };
}

module.exports = { redirectToCanonical, sharedCache, createMemo };
