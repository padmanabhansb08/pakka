// A practice call with a Sarvam Voice Agent. It speaks the same WebSocket messages as Sarvam's
// sarvam-conv-ai-sdk, so the app needs no package. The server supplies a single-use address, and no key reaches the browser.
const RATE = 16000;

// Averages the samples that fall into each output step. Keeps the remainder for the next block.
export function downsampler(from, to = RATE) {
  let sum = 0, count = 0, position = 0;
  const step = to / from;
  return samples => {
    const out = [];
    for (const s of samples) {
      sum += s; count++; position += step;
      if (position >= 1) { out.push(sum / count); sum = count = 0; position -= 1; }
    }
    return out;
  };
}
export function pcmBase64(samples) {
  const view = new DataView(new ArrayBuffer(samples.length * 2));
  samples.forEach((s, i) => { const v = Math.max(-1, Math.min(1, s)); view.setInt16(i * 2, Math.round(v < 0 ? v * 32768 : v * 32767), true); });
  let text = '';
  for (const byte of new Uint8Array(view.buffer)) text += String.fromCharCode(byte);
  return btoa(text);
}
export function pcmSamples(base64) {
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0)), view = new DataView(bytes.buffer);
  return Float32Array.from({ length:bytes.length >> 1 }, (_, i) => view.getInt16(i * 2, true) / 32768);
}
// on: { state(name), said(who, text), ended(message) }
export async function startCall({ url, variables, stream, on }) {
  const context = new AudioContext(), playing = new Set();
  let socket, next = 0, started = false, ready = false, over = false, pending = [];
  const send = message => { if (socket?.readyState === 1) socket.send(JSON.stringify({ origin:'client', timestamp:Date.now() / 1000, ...message })); };
  const hush = () => { for (const s of playing) try { s.stop(); } catch {} playing.clear(); next = 0; };
  const end = (message = '') => {
    if (over) return;
    over = true;
    send({ type:'client.action.interaction_end' });
    try { socket?.close(); } catch {}
    hush();
    stream.getTracks().forEach(t => t.stop());
    context.close().catch(() => {});
    on.ended(message);
  };
  const play = (base64, rate = RATE) => {
    const samples = pcmSamples(base64);
    if (!samples.length) return;
    const buffer = context.createBuffer(1, samples.length, rate), source = context.createBufferSource();
    buffer.copyToChannel(samples, 0);
    source.buffer = buffer; source.connect(context.destination);
    next = Math.max(next, context.currentTime + .05);
    source.start(next); next += buffer.duration;
    playing.add(source);
    source.onended = () => playing.delete(source);
  };
  try {
    await context.resume();
    await context.audioWorklet.addModule('mic.js');
    const mic = new AudioWorkletNode(context, 'mic'), silent = context.createGain(), shrink = downsampler(context.sampleRate);
    silent.gain.value = 0;
    context.createMediaStreamSource(stream).connect(mic).connect(silent).connect(context.destination);
    mic.port.onmessage = event => {
      // Sarvam says it is connected only after it starts hearing the caller, so audio cannot wait for that.
      if (!started || over) return;
      pending.push(...shrink(event.data));
      while (pending.length >= 480) send({ type:'client.media.audio_chunk', audio_base64:pcmBase64(pending.splice(0, 480)), format:'audio/wav', sample_rate:RATE });
    };
    socket = new WebSocket(url);
  } catch (err) { end('The call could not start. Check your microphone and try again.'); return () => {}; }
  socket.onopen = () => { send({ type:'client.action.interaction_start', agent_variables:variables }); started = true; };
  socket.onmessage = event => {
    let m;
    try { m = JSON.parse(event.data); } catch { return; }
    if (m.type === 'server.action.interaction_connected') { ready = true; on.state('live'); }
    else if (m.type === 'server.media.audio_chunk' && m.audio_base64) play(m.audio_base64, m.sample_rate);
    else if (m.type === 'server.event.user_interrupt') hush();
    else if (m.type === 'server.event.transcription' && m.content) on.said(m.role === 'user' ? 'user' : 'agent', m.content);
    else if (m.type === 'server.system.ping') send({ type:'client.system.pong', event_id:m.event_id });
    else if (m.type === 'server.action.interaction_end') setTimeout(end, Math.max(0, next - context.currentTime) * 1000);
  };
  socket.onclose = () => end(ready ? '' : 'The call could not connect. Please try later.');
  return end;
}
