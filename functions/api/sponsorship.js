const maxBytes = 16 * 1024;
const topics = new Set(['sponsorship', 'advertising', 'other']);

function notification({ name, email, company, topic, message, receivedAt }) {
  const text = [
    'Name: ' + name,
    'Email: ' + email,
    'Company: ' + (company || 'Not supplied'),
    'Topic: ' + topic,
    'Received: ' + receivedAt,
    '',
    message,
  ].join('\n');
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return {
    from: 'enquiries@peakballz.space',
    to: 'jed@peakballz.space',
    replyTo: email,
    subject: 'JEDIN partnership enquiry: ' + topic,
    text,
    html: '<pre style="white-space:pre-wrap;font:16px/1.5 sans-serif">' + escaped + '</pre>',
  };
}

function reply(request, status, message, reference) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.headers.get('Accept')?.includes('application/json')) {
    return Response.json({ message, reference }, { status, headers });
  }
  headers['Content-Type'] = 'text/html; charset=utf-8';
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>JEDIN partnerships</title><h1>JEDIN partnerships</h1><p>${message}</p><p><a href="/home#partnerships">Back to the arcade</a></p></html>`, { status, headers });
}

async function readFields(request) {
  if (Number(request.headers.get('Content-Length')) > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return new URLSearchParams();

  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return new URLSearchParams(text + decoder.decode());
}

export async function onRequest({ request, env }) {
  const respond = (status, message, reference) => reply(request, status, message, reference);
  if (request.method !== 'POST') {
    const response = respond(405, 'Use the partnership form to send an enquiry.');
    response.headers.set('Allow', 'POST');
    return response;
  }
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return respond(403, 'Please submit the form from the JEDIN arcade.');
  }
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return respond(415, 'Please submit the enquiry using the partnership form.');
  }

  let fields;
  try {
    fields = await readFields(request);
  } catch {
    return respond(400, 'The enquiry could not be read. Please try again.');
  }
  if (!fields) return respond(413, 'This enquiry is too long.');
  const field = name => (fields.get(name) || '').trim();
  const success = 'Thanks for getting in touch. Your enquiry has been received.';
  if (field('website')) return respond(201, success);

  const name = field('name');
  const email = field('email');
  const company = field('company');
  const topic = field('topic');
  const message = field('message');
  if (!name || name.length > 80 || email.length > 254 || !/^[^\s@,;<>\x00-\x1f]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
    || company.length > 120 || !topics.has(topic) || !message || message.length > 2400) {
    return respond(422, 'Enter your name, a valid email address, an enquiry type, and a message.');
  }

  if (env.ENQUIRY_LIMIT) {
    const { success } = await env.ENQUIRY_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
    if (!success) return respond(429, 'Please wait a minute before sending another enquiry.');
  }
  const receivedAt = new Date().toISOString();
  const reference = `enquiry:${receivedAt}:${crypto.randomUUID()}`;
  const enquiry = { name, email, company, topic, message, receivedAt };
  try {
    await env.SPONSORSHIP_INBOX.put(reference, JSON.stringify(enquiry));
  } catch {
    // A backup failure must not prevent the email reaching the team.
    console.error('Enquiry backup failed', reference);
  }
  try {
    await env.ENQUIRY_EMAIL.send(notification(enquiry));
  } catch (error) {
    console.error('Enquiry email failed', reference, error?.code || 'unavailable');
    return respond(503, 'Email delivery is unavailable. Please try again shortly.');
  }
  return respond(201, success, reference);
}

// The custom domain uses a Worker so the mail binding stays server-side.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/sponsorship') return fetch(request);
    return onRequest({ request, env });
  },
};
