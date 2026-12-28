/* Front door (Dec 27, 2026): everything on this site routes to the app.
 *
 * Jon's call: no landing or marketing pages served to visitors anymore.
 * Every path on this Pages site 302-redirects to /app/ at the edge,
 * instantly, before any page is downloaded — the root, the calculator
 * pages, the guides, pricing, all of it.
 *
 * The only pages kept live are the three the app itself links to in its
 * public payload (src/api.ts: privacyUrl, termsUrl, supportUrl) — the
 * app stores also require a live privacy-policy address:
 *   /privacy.html (and /privacy), /terms.html (and /terms),
 *   /support.html (and /support)
 * Those serve exactly as before. The pages are self-contained (inline
 * styles, data-URI favicon, Google Fonts), so no asset exemptions are
 * needed.
 *
 * 302, not 301, on purpose: browsers and crawlers cache 301s hard, and
 * a 302 keeps this front-door layout reversible. Query strings ride
 * along so campaign tags (utm_*) survive the hop into the app.
 */
const KEEP_LIVE = new Set([
  "/privacy", "/privacy.html",
  "/terms", "/terms.html",
  "/support", "/support.html",
]);

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (KEEP_LIVE.has(url.pathname)) {
    return context.next();
  }
  // /app belongs to the app Worker, never to this site. On the real
  // domain those requests never reach Pages (the Worker route takes
  // them first); passing them through here only matters on the
  // *.pages.dev preview host, where it keeps the redirect from
  // looping onto itself.
  if (url.pathname === "/app" || url.pathname.startsWith("/app/")) {
    return context.next();
  }
  const target = new URL("/app/", url.origin);
  for (const [key, value] of url.searchParams) {
    target.searchParams.append(key, value);
  }
  return Response.redirect(target.toString(), 302);
}
