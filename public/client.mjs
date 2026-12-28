const unreachable = 'Could not reach the server, so check your connection and try again; nothing you typed was lost.';
const timedOut = 'Request timed out. Check your connection and try again.';
const timeout = (ms, signal) => signal ? AbortSignal.any([signal,AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms);

function pause(ms,signal) {
  return new Promise((resolve,reject)=>{
    const timer = setTimeout(()=>{
      signal?.removeEventListener('abort',abort);
      resolve();
    },ms);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal?.addEventListener('abort',abort,{once:true});
  });
}

export function createClient({live,waking}) {
  let waiting = 0;
  async function status(signal) {
    const response = await fetch('/api/status',{cache:'no-store',signal:timeout(4000,signal)});
    if (!response.ok) throw Error(unreachable);
    const info = await response.json();
    if (typeof info?.configured !== 'boolean') throw Error(unreachable);
    return info;
  }
  // Retry only the free status probe on a sleeping host. A cancelled request
  // must never proceed to a paid upload when the host comes back.
  async function awake(signal) {
    let shown = false;
    try {
      for (let tries=0;tries<12;tries++) {
        signal?.throwIfAborted();
        try { return await status(signal); } catch { signal?.throwIfAborted(); }
        if (!navigator.onLine) break;
        if (!shown) { shown = true; waiting++; waking.hidden = false; }
        await pause(3000,signal);
      }
      throw Error(unreachable);
    } finally {
      if (shown) {
        waiting--;
        waking.hidden = waiting===0;
      }
    }
  }
  async function api(id,data,language='',seconds=0,request) {
    if (!live()) throw Error('Choose Sarvam mode to use this feature.');
    const headers = {'X-Pakka-Consent':'yes'};
    if (language) headers['X-Pakka-Language'] = language;
    if (seconds) headers['X-Pakka-Seconds'] = String(seconds);
    if (!(data instanceof Blob)) {
      headers['Content-Type'] = 'application/json';
      data = JSON.stringify(data);
    }
    await awake(request?.signal);
    if (!live()) throw Error('Choose Sarvam mode to use this feature.');
    const signal = timeout(120000,request?.signal);
    let response, body;
    try {
      response = await fetch('/api/'+id,{method:'POST',headers,body:data,signal});
      body = await response.json();
    } catch {
      if (signal.aborted) throw Error(timedOut);
      if (response?.status>=500) throw Error('The server was restarting, so wait half a minute and try again; nothing you typed was lost.');
      throw Error(unreachable);
    }
    if (!response.ok) throw Error(body?.error || 'Unable to complete your request. Try again.');
    return body;
  }
  return {status,awake,api};
}
