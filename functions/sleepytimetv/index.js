const PREFIX = "/sleepytimetv";
const ORIGIN = "https://sleepytime-tv.pages.dev";
const ASSETS = new Set(["/", "/app.js", "/catalog.js", "/styles.css", "/games.json", "/videos.json", "/api/videos"]);

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + "/")) return next();
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const path = url.pathname.slice(PREFIX.length) || "/";
  if (!ASSETS.has(path)) return new Response("Not found", { status: 404 });
  // Only fixed, public catalogue paths are forwarded. Do not forward Jedin cookies or authorization.
  let upstream;
  try {
    upstream = await fetch(ORIGIN + path, { method: "GET", redirect: "manual" });
  } catch {
    return new Response("Sleepytime TV temporarily unavailable", { status: 502 });
  }
  if (upstream.status >= 300 && upstream.status < 400) {
    return new Response("Unexpected upstream redirect", { status: 502 });
  }
  const headers = new Headers();
  for (const name of ["content-type", "cache-control", "content-language"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("X-Content-Type-Options", "nosniff");
  let body = upstream.body;
  if (upstream.ok && path === "/") {
    body = (await upstream.text()).replace(/\b(href|src)=(["'])\/(?!\/)/g, "$1=$2" + PREFIX + "/");
    headers.set("cache-control", "no-cache");
  } else if (upstream.ok && path === "/app.js") {
    body = (await upstream.text()).replace(/\bfetch\((["'])\/(?!\/)/g, "fetch($1" + PREFIX + "/");
    headers.set("cache-control", "no-cache");
  }
  return new Response(request.method === "HEAD" ? null : body, { status: upstream.status, headers });
}
