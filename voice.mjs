// A practice call with a Sarvam Voice Agent. The server asks for a single-use address, so the
// key never reaches the browser. The agent is made in Sarvam's dashboard: see docs/voice-agent.md.
import { randomUUID } from 'node:crypto';
const RUNTIME = 'https://apps.sarvam.ai/api/app-runtime/';
const ID = /^[\w-]{1,150}$/;
// A call costs more than a check, so it has its own daily limit on top of the server's.
const DAILY = 40;

export const voiceFrom = env => ({ org:env.SARVAM_VOICE_ORG_ID?.trim(), workspace:env.SARVAM_VOICE_WORKSPACE_ID?.trim(),
  app:env.SARVAM_VOICE_APP_ID?.trim(), key:env.SARVAM_VOICE_KEY?.trim() });

export function caller({ voice = {}, key, send, Problem, now = Date.now }) {
  const { org, workspace, app } = voice;
  const ready = [org, workspace, app].every(x => ID.test(x || ''));
  let day = '', used = 0;
  async function call() {
    if (!ready) throw new Problem('Practice calls are not set up on this server.', 503);
    const today = new Date(now()).toISOString().slice(0, 10);
    if (day !== today) { day = today; used = 0; }
    if (used >= DAILY) throw new Problem('This demo has reached its daily limit for practice calls.', 429);
    used++;
    let response, session;
    try {
      response = await send(RUNTIME + 'orgs/' + org + '/workspaces/' + workspace + '/apps/' + app + '/url?interaction_type=call',
        { headers:{ 'X-API-Key':voice.key || key }, redirect:'error', signal:AbortSignal.timeout(20000) });
      if (response.ok) session = await response.json();
    } catch { throw new Problem('Could not reach Voice Agents. Please try later.', 502); }
    if (!response.ok) throw new Problem('Voice Agents returned ' + response.status + '. Please try later.', 502);
    let url;
    try { url = new URL(session.url); } catch { throw new Problem('Voice Agents gave no session. Please try later.', 502); }
    if (url.protocol !== 'wss:' || !(url.hostname === 'sarvam.ai' || url.hostname.endsWith('.sarvam.ai')))
      throw new Problem('Voice Agents gave an unexpected address. Please try later.', 502);
    for (const [name, value] of Object.entries({ user_identifier:'bareeki-' + randomUUID(), user_identifier_type:'custom',
      interaction_type:'call', input_sample_rate:16000, output_sample_rate:16000 })) url.searchParams.set(name, value);
    return { url:url.href };
  }
  return { call, ready };
}
