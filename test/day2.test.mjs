import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { sarvam } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';
import { translate } from '../public/i18n.mjs';

const reply = (status, body = {}, headers = {}) => new Response(JSON.stringify(body), { status, headers });

test('a rate limit or a busy service is retried, then succeeds', async () => {
  const waits = [], answers = [reply(429, {}, { 'retry-after':'3' }), reply(503), reply(200, { audios:['ok'] })];
  const got = await sarvam('k', async () => answers.shift(), async ms => { waits.push(ms); }).speak({ text:'hello' });
  assert.equal(got.audio, 'ok');
  assert.deepEqual(waits, [3000, 4000]);
});
test('retries stop after three attempts, and other failures are never repeated', async () => {
  for (const [status, expected, message] of [[429, 3, /rate limit/], [500, 1, /500/], [401, 1, /key/]]) {
    let calls = 0;
    await assert.rejects(sarvam('k', async () => { calls++; return reply(status); }, async () => {}).speak({ text:'hello' }), message);
    assert.equal(calls, expected);
  }
  let calls = 0;
  await assert.rejects(sarvam('k', async () => { calls++; throw Error('network'); }, async () => {}).speak({ text:'hello' }), /Could not reach/);
  assert.equal(calls, 1);
});
test('every script the page imports is served', async () => {
  const server = makeServer('', {});
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = 'http://127.0.0.1:' + server.address().port;
  const seen = new Set(), queue = ['/app.mjs'];
  while (queue.length) {
    const path = queue.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    for (const [, next] of (await response.text()).matchAll(/^import .*? from '(.+?)';/gm)) queue.push(new URL(next, base + path).pathname);
  }
  server.close();
  assert.ok(seen.has('/amounts.mjs'));
});
test('all visible text in the page has Hindi and Tamil', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const body = html.slice(html.indexOf('<body>')).replace(/<svg[\s\S]*?<\/svg>|<script[\s\S]*?<\/script>|<select id="lang"[\s\S]*?<\/select>/g, '');
  const texts = body.replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').split('\n').map(s => s.trim()).filter(s => /\p{L}/u.test(s) && s !== 'Bareeki');
  assert.ok(texts.length > 30);
  for (const text of texts) for (const lang of ['hi', 'ta']) assert.notEqual(translate(text, lang), text, lang + ': ' + text);
});
test('translation keeps values and leaves unknown text alone', () => {
  assert.match(translate('Written terms · Page 3 · Line 12', 'ta'), /3.*12/);
  assert.match(translate('₹8,620 cost of borrowing', 'hi'), /₹8,620/);
  for (const text of ['“There’s no processing fee.”', '2.1 A processing fee of ₹2,000']) assert.equal(translate(text, 'hi'), text);
  assert.equal(translate('Listen', 'en'), 'Listen');
});
