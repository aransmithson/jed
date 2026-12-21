const bindings = Object.freeze({ club: 'PUZZLE_CLUB_SEQUENCE', passage: 'PUZZLE_PASSAGE_SEQUENCE' });
const limit = 256;
const itemOK = item => item === 'can' || (Number.isInteger(item) && item >= 0 && item <= 31);

function reply(status, body, extra = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', ...extra } });
}

async function readAttempt(request) {
  const reader = request.body?.getReader();
  if (!reader) return {};
  let raw = '', bytes = 0;
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((bytes += value.byteLength) > limit) {
      await reader.cancel();
      return { oversized: true };
    }
    raw += decoder.decode(value, { stream: true });
  }
  try { return { data: JSON.parse(raw + decoder.decode()) }; } catch { return {}; }
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return reply(405, { error: 'method' }, { Allow: 'POST' });
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { error: 'origin' });
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    return reply(415, { error: 'type' });
  }
  if (Number(request.headers.get('Content-Length')) > limit) return reply(413, { error: 'length' });
  const { data, oversized } = await readAttempt(request);
  if (oversized) return reply(413, { error: 'length' });
  const { door, previous, item } = data ?? {};
  if (typeof door !== 'string' || !Object.hasOwn(bindings, door) || !itemOK(item) ||
    (previous !== null && !itemOK(previous))) return reply(400, { error: 'attempt' });
  let pair;
  try { pair = JSON.parse(env[bindings[door]]); } catch { /* Missing or invalid binding. */ }
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(itemOK) || pair[0] === pair[1]) {
    return reply(503, { error: 'unavailable' });
  }
  const progress = item === pair[0] ? 1 : previous === pair[0] && item === pair[1] ? 2 : 0;
  return reply(200, { progress });
}
