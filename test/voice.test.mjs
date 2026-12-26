import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';
import { voiceFrom } from '../voice.mjs';
import { downsampler, pcmBase64, pcmSamples, startCall } from '../public/call.mjs';

const voice = { org:'o', workspace:'w', app:'a', key:'voice-key' };
const none = async () => {};
const gives = (url, seen = []) => async (address, init) => { seen.push([address, init]); return new Response(JSON.stringify({ url, reference_id:'r' })); };

test('a practice call gets a single-use address, and no key is in it', async () => {
  const seen = [];
  const { url } = await sarvam('main-key', gives('wss://apps.sarvam.ai/call?sig=1', seen), none, { voice }).call();
  assert.match(url, /^wss:\/\/apps\.sarvam\.ai\/call\?sig=1&user_identifier=bareeki-.*&input_sample_rate=16000&output_sample_rate=16000$/);
  assert.ok(!url.includes('key'));
  assert.equal(seen[0][0], 'https://apps.sarvam.ai/api/app-runtime/orgs/o/workspaces/w/apps/a/url?interaction_type=call');
  assert.equal(seen[0][1].headers['X-API-Key'], 'voice-key');
});
test('the main key is used when there is no separate one', async () => {
  const seen = [];
  await sarvam('main-key', gives('wss://apps.sarvam.ai/c', seen), none, { voice:{ ...voice, key:'' } }).call();
  assert.equal(seen[0][1].headers['X-API-Key'], 'main-key');
});
test('strange addresses, errors and a missing setup are refused', async () => {
  for (const url of ['wss://evil.example/', 'wss://sarvam.ai.evil.example/', 'https://apps.sarvam.ai/c'])
    await assert.rejects(sarvam('k', gives(url), none, { voice }).call(), /unexpected address/);
  await assert.rejects(sarvam('k', async () => new Response('', { status:404 }), none, { voice }).call(), /returned 404/);
  for (const bad of [undefined, { org:'o' }, { ...voice, app:'../x' }])
    await assert.rejects(sarvam('k', gives('wss://apps.sarvam.ai/c'), none, { voice:bad }).call(), /not set up/);
});
test('calls stop at the daily limit', async () => {
  const service = sarvam('k', gives('wss://apps.sarvam.ai/c'), none, { voice });
  for (let i = 0; i < 40; i++) await service.call();
  await assert.rejects(service.call(), /daily limit/);
});
test('settings come from the environment', () => {
  assert.deepEqual(voiceFrom({ SARVAM_VOICE_ORG_ID:' o ', SARVAM_VOICE_APP_ID:'a' }), { org:'o', workspace:undefined, app:'a', key:undefined });
});
test('microphone audio is resampled without changing its length or level', () => {
  const shrink = downsampler(48000), tone = Array.from({ length:4800 }, () => .5);
  assert.equal([...shrink(tone.slice(0, 1000)), ...shrink(tone.slice(1000))].length, 1600);
  assert.ok(Math.abs(pcmSamples(pcmBase64([.5, -1, 1]))[0] - .5) < .001);
});
test('the voice socket is offered and allowed only when calls are set up', async () => {
  for (const setup of [undefined, voice]) {
    const server = makeServer('k', sarvam('k', fetch, none, { voice:setup }));
    await new Promise(ready => server.listen(0, '127.0.0.1', ready));
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/status');
    assert.equal((await response.json()).canCall, setup ? true : undefined);
    assert.equal(response.headers.get('content-security-policy').includes('wss://*.sarvam.ai'), !!setup);
    server.close();
  }
});

// Sarvam sends "interaction_connected" only once the caller's audio arrives. Waiting for it
// before sending any audio left every call stuck on "Connecting".
test('the caller is sent as soon as the socket opens, without waiting to be told it is connected', async () => {
  const sent = [], states = [];
  let socket, mic;
  const node = () => ({ gain:{}, connect:next => next });
  globalThis.AudioContext = class { sampleRate = 16000; currentTime = 0; destination = {}; audioWorklet = { addModule:async () => {} };
    async resume() {} async close() {} createGain() { return node(); } createMediaStreamSource() { return node(); } };
  globalThis.AudioWorkletNode = class { port = {}; constructor() { mic = this; } connect(next) { return next; } };
  globalThis.WebSocket = class { readyState = 0; constructor() { socket = this; } send(text) { sent.push(JSON.parse(text)); } close() { this.readyState = 3; } };
  const end = await startCall({ url:'wss://apps.sarvam.ai/c', variables:{ open_points:'p' }, stream:{ getTracks:() => [] },
    on:{ state:name => states.push(name), said() {}, ended() {} } });
  const speak = () => mic.port.onmessage({ data:new Array(480).fill(0) });
  speak();
  assert.equal(sent.length, 0, 'nothing before the socket opens');
  socket.readyState = 1; socket.onopen(); speak();
  assert.deepEqual(sent.map(m => m.type), ['client.action.interaction_start', 'client.media.audio_chunk']);
  assert.deepEqual(states, []);
  socket.onmessage({ data:JSON.stringify({ type:'server.action.interaction_connected' }) });
  assert.deepEqual(states, ['live']);
  end(); speak();
  assert.equal(sent.at(-1).type, 'client.action.interaction_end');
});
