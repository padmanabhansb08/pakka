import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';

const clip = () => new File(['x'], 'input.webm', { type:'audio/webm' });
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
function service({ state = 'completed', exports = [{ status:'completed', download_url:'https://files.example/a.wav' }], upload = 200 } = {}) {
  const calls = [];
  const client = sarvam('secret', async (url, options) => {
    calls.push({ url, method:options.method || 'GET', key:options.headers?.['api-subscription-key'], body:options.body });
    if (url.endsWith('/dubbing/jobs')) return reply({ data:{ job_id:'abc-123', upload_url:'https://files.example/put' } });
    if (url === 'https://files.example/put') return new Response('', { status:upload });
    if (url.endsWith('/start')) return reply({ data:{ status:'queued' } });
    if (url.endsWith('/live-status')) return reply({ data:{ status:state } });
    if (url.endsWith('/export-status')) return reply({ data:{ exports } });
    return new Response('audio');
  }, async () => {});
  return { client, calls };
}

test('a recording is dubbed in a preset voice, and the key never goes to the file addresses', async () => {
  const { client, calls } = service();
  assert.deepEqual(await client.dub(clip(), 'od-IN'), { job:'abc-123' });
  const job = JSON.parse(calls[0].body);
  assert.deepEqual([job.voice_cloning, job.voice_id, job.target_langs], [false, 'shubh', ['or-IN']]);
  assert.deepEqual(await client.dubbed({ job:'abc-123' }), { done:true, audio:Buffer.from('audio').toString('base64') });
  for (const call of calls.filter(c => c.url.startsWith('https://files.example'))) assert.equal(call.key, undefined, call.url);
  assert.equal(calls.filter(c => c.url.endsWith('/dubbing/jobs')).length, 1);
});
test('a dub that is not ready says so, and a failed one is reported', async () => {
  for (const setup of [{ state:'queued' }, { state:'in_progress' }, { exports:[] }, { exports:[{ status:'in_progress' }] }])
    assert.deepEqual(await service(setup).client.dubbed({ job:'abc-123' }), { done:false });
  for (const state of ['failed', 'partial_failure', 'deleted'])
    await assert.rejects(service({ state }).client.dubbed({ job:'abc-123' }), /could not be dubbed/);
});
test('bad input and a failed upload stop before a job is started', async () => {
  const { client, calls } = service();
  await assert.rejects(client.dub(clip(), 'fr-FR'), /supported language/);
  await assert.rejects(client.dubbed({ job:'../../secrets' }), /dubbing job/);
  assert.equal(calls.length, 0);
  const broken = service({ upload:403 });
  await assert.rejects(broken.client.dub(clip(), 'hi-IN'), /could not be uploaded/);
  assert.ok(!broken.calls.some(c => c.url.endsWith('/start')));
});
test('asking whether a dub is ready does not use up a visitor’s checks', async () => {
  const server = makeServer('k', { dubbed:async () => ({ done:false }), speak:async () => ({}) }, { publicHost:'bareeki.example', perVisitor:2 });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const send = async id => (await fetch('http://127.0.0.1:' + server.address().port + '/api/' + id, { method:'POST',
    headers:{ origin:'https://bareeki.example', 'x-pakka-consent':'yes', 'content-type':'application/json' }, body:'{}' })).status;
  for (let i = 0; i < 10; i++) assert.equal(await send('dubbed'), 200);
  assert.deepEqual([await send('speak'), await send('speak'), await send('speak')], [200, 200, 429]);
  server.close();
});
