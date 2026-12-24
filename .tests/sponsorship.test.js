import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequest } from '../functions/api/sponsorship.js';

function fixture() {
  const saved = [], mail = [];
  const env = {
    SPONSORSHIP_INBOX: { put: async (id, item) => saved.push(JSON.parse(item)) },
    ENQUIRY_EMAIL: { send: async message => { mail.push(message); return { messageId: 'test' }; } },
    ENQUIRY_LIMIT: { limit: async () => ({ success: true }) },
  };
  const submit = (overrides = {}, origin = 'https://jedin.space') => onRequest({
    request: new Request('https://jedin.space/api/sponsorship', {
      method: 'POST', headers: { origin, accept: 'application/json' },
      body: new URLSearchParams({ name: 'Sam', email: 'sam@example.org', topic: 'advertising',
        company: 'A & B', message: 'Test <script>\nSecond line', ...overrides }),
    }), env,
  });
  return { submit, env, saved, mail };
}

test('valid JEDIN enquiries reach the fixed mailbox, with a KV backup and a safe reply address', async () => {
  const { submit, saved, mail } = fixture();
  const response = await submit({ to: 'not-the-recipient@example.org' });
  assert.equal(response.status, 201);
  assert.equal(saved.length, 1);
  assert.equal(mail.length, 1);
  assert.equal(mail[0].to, 'jed@peakballz.space');
  assert.equal(mail[0].replyTo, 'sam@example.org');
  assert.match(mail[0].from, /@peakballz\.space$/);
  assert.match(mail[0].text, /Sam[\s\S]*sam@example.org[\s\S]*A & B[\s\S]*Test <script>\nSecond line/);
  assert.match(mail[0].html, /&lt;script&gt;/);
  assert.doesNotMatch(mail[0].html, /<script>/);
  assert.doesNotMatch(await response.text(), /@peakballz/);
});

test('spam, forged origins, invalid addresses and rate-limited requests do not send', async () => {
  const { submit, env, saved, mail } = fixture();
  assert.equal((await submit({ website: 'spam' })).status, 201);
  assert.equal((await submit({}, 'https://example.com')).status, 403);
  assert.equal((await submit({email: 'a@example.org\r\nBcc: spam@example.com'})).status, 422);
  assert.equal((await submit({email: 'foo,bar@company.com'})).status, 422);
  env.ENQUIRY_LIMIT.limit = async () => ({ success: false });
  assert.equal((await submit()).status, 429);
  assert.deepEqual([mail.length, saved.length], [0, 0]);
});

test('a mail error leaves an inbox copy but does not report delivery', async () => {
  const { submit, env, saved } = fixture();
  env.ENQUIRY_EMAIL.send = async () => { throw new Error('test'); };
  assert.equal((await submit()).status, 503);
  assert.equal(saved.length, 1);
});
