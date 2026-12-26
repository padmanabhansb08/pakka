import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';
import { lengthProblem } from '../public/core.mjs';

const clip = () => new File(['x'], 'input.webm', { type:'audio/webm' });
const reply = (body, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status });
const done = (result = {}) => ({ job_state:'Completed', result:{ transcript:'There is no processing fee.', degraded:null, sections:[{ degraded:null }], ...result } });
// "polls" are the job states returned by one read after another. The last one repeats.
function service(polls, { create = () => reply({ job_id:'job-1' }, 202) } = {}) {
  const calls = [], waits = [];
  let read = 0;
  const client = sarvam('k', async (url, options) => {
    const path = url.replace('https://api.sarvam.ai', '');
    calls.push(options.method + ' ' + path);
    if (path === '/speech-to-text') return reply({ transcript:'short clip' });
    if (options.method === 'POST') return create();
    if (options.method === 'DELETE') return reply(null, 204);
    const next = polls[Math.min(read++, polls.length - 1)];
    return next instanceof Response ? next : reply(next);
  }, async ms => { waits.push(ms); });
  return { client, calls, waits };
}

test('a clip up to 25 seconds goes to Saaras and a longer one to a Dictate job', async () => {
  const short = service([]);
  assert.deepEqual(await short.client.transcribe(clip(), '', 25), { text:'short clip' });
  assert.deepEqual(short.calls, ['POST /speech-to-text']);
  const long = service([{ job_state:'Running' }, done()]);
  assert.deepEqual(await long.client.transcribe(clip(), '', 26), { text:'There is no processing fee.' });
  assert.deepEqual(long.calls, ['POST /v2/dictate/jobs', 'GET /v2/dictate/jobs/job-1', 'GET /v2/dictate/jobs/job-1', 'DELETE /v2/dictate/jobs/job-1']);
  assert.ok(long.waits.length === 2 && long.waits.every(ms => ms >= 5000));
});
test('a job is never created a second time', async () => {
  for (const create of [() => reply({}, 503), () => reply({}, 429), () => reply({}, 500), () => { throw Error('network'); }]) {
    const { client, calls } = service([done()], { create });
    await assert.rejects(client.transcribe(clip(), '', 60));
    assert.deepEqual(calls, ['POST /v2/dictate/jobs']);
  }
});
test('a busy read waits again, and a failed job is still deleted', async () => {
  const busy = service([reply({}, 429), done()]);
  assert.equal((await busy.client.transcribe(clip(), '', 60)).text, 'There is no processing fee.');
  assert.equal(busy.calls.filter(c => c.startsWith('GET')).length, 2);
  assert.ok(busy.waits.every(ms => ms >= 5000));
  const failed = service([{ job_state:'Failed', error:{ code:'invalid_audio' } }]);
  await assert.rejects(failed.client.transcribe(clip(), '', 60), /could not transcribe/);
  assert.equal(failed.calls.at(-1), 'DELETE /v2/dictate/jobs/job-1');
});
test('a recording with a stretch that was not heard gives no text', async () => {
  for (const result of [{ degraded:'asr_error' }, { degraded:'llm_timeout', sections:[{ degraded:'llm_timeout' }, { degraded:'asr_timeout' }] }]) {
    const { client, calls } = service([done(result)]);
    await assert.rejects(client.transcribe(clip(), '', 60), /none of it is used/);
    assert.equal(calls.at(-1), 'DELETE /v2/dictate/jobs/job-1');
  }
  // Only the tidied text failed here, and that is not the text used.
  const tidy = service([done({ degraded:'llm_timeout' })]);
  assert.equal((await tidy.client.transcribe(clip(), '', 60)).text, 'There is no processing fee.');
});
test('a slow job is reported, not sent again, and deleted when it ends', async () => {
  const slow = service([...Array(20).fill({ job_state:'Running' }), done()]);
  await assert.rejects(slow.client.transcribe(clip(), '', 60), /not sent again/);
  for (let i = 0; i < 200 && !slow.calls.at(-1).startsWith('DELETE'); i++) await new Promise(setImmediate);
  assert.equal(slow.calls.at(-1), 'DELETE /v2/dictate/jobs/job-1');
  assert.equal(slow.calls.filter(c => c.startsWith('POST')).length, 1);
});
test('a long transcript comes back whole, and the page says it is over the limit', async () => {
  const text = 'There is no fee. '.repeat(400).trim();
  const { client } = service([done({ transcript:text })]);
  assert.equal((await client.transcribe(clip(), '', 180)).text, text);
  assert.match(lengthProblem(text, 'x'), /Nothing was removed/);
});
test('three minutes of promises are all checked, in pieces', async () => {
  const pitch = Array.from({ length:80 }, (_, i) => 'You get free benefit number ' + i + ' with this loan.').join(' ');
  assert.equal(lengthProblem(pitch, 'x'), '');
  const sent = [], asked = [];
  const client = sarvam('k', async (url, options) => {
    const body = JSON.parse(options.body);
    if (url.includes('chat')) {
      const piece = JSON.parse(body.messages[1].content).pitch;
      sent.push(piece);
      return reply({ choices:[{ message:{ content:JSON.stringify({ claims:piece.split(/(?<=\.) /).map(claim => ({ claim, question:'Is it free?' })) }) } }] });
    }
    asked.push(Object.keys(body.questions).length);
    return reply({ answers:{} });
  });
  const results = await client.check({ pitch, terms:'Fee ₹5' });
  assert.equal(results.length, 80);
  assert.ok(sent.length > 1 && sent.every(piece => piece.length <= 1200));
  // Nothing is lost or repeated between the pieces.
  assert.equal(sent.join(' '), pitch);
  assert.ok(asked.length > 1 && asked.every(n => n <= 100));
});
test('the server passes on how long the page recorded', async () => {
  const seen = [];
  const server = makeServer('k', { transcribe:async (file, language, seconds) => { seen.push(seconds); return { text:'ok' }; } });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const extra of [{ 'x-pakka-seconds':'42.5' }, {}, { 'x-pakka-seconds':'junk' }])
    await fetch(base + '/api/transcribe', { method:'POST', headers:{ origin:base, 'x-pakka-consent':'yes', 'content-type':'audio/webm', ...extra }, body:'x' });
  assert.deepEqual(seen, [42.5, 0, 0]);
  server.close();
});
