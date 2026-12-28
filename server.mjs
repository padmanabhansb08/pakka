import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { sarvam, Problem } from './sarvam.mjs';
import { voiceFrom } from './voice.mjs';

const assets = new Map([['/', 'index.html'], ['/index.html','index.html'], ['/app.mjs','app.mjs'],
  ...['insights','viewer','compare','dashboard','client','verification','offers'].map(name => ['/'+name+'.mjs', name+'.mjs']),
  ['/pdf.mjs','../node_modules/pdfjs-dist/legacy/build/pdf.min.mjs'],
  ['/pdf.worker.mjs','../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs'],
  ['/core.mjs','core.mjs'], ['/style.css','style.css'],
  ['/loan.mjs','loan.mjs'], ['/i18n.mjs','i18n.mjs'], ['/call.mjs','call.mjs'], ['/mic.js','mic.js'], ['/amounts.mjs','../amounts.mjs']]);
const formats = {
  document: { 'application/pdf':'pdf', 'image/jpeg':'jpg', 'image/png':'png' },
  transcribe: { 'audio/webm':'webm', 'audio/mp4':'mp4', 'audio/ogg':'ogg', 'audio/wav':'wav', 'audio/mpeg':'mp3' },
  dub: { 'audio/webm':'webm', 'audio/mp4':'mp4', 'audio/ogg':'ogg', 'audio/wav':'wav', 'audio/mpeg':'mp3' }
};

// GitHub only offers the demo video as a download, so the app serves it. Phones ask for parts.
async function video(req, res) {
  const body = await readFile(new URL('./docs/demo.mp4',import.meta.url));
  const last = body.length - 1;
  const [, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '') || [];
  let start = 0, end = last;
  const headers = {'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
  if (from || to) {
    start = from ? Number(from) : Math.max(0, body.length - Number(to));
    if (from && to) end = Math.min(Number(to), last);
    if (start > end) { res.writeHead(416,{'Content-Range':'bytes */'+body.length}); return res.end(); }
    headers['Content-Range'] = 'bytes '+start+'-'+end+'/'+body.length;
  }
  res.writeHead(headers['Content-Range']?206:200,{...headers,'Content-Length':end-start+1});
  res.end(body.subarray(start,end+1));
}

async function bodyOf(req, max) {
  let size = 0;
  const parts = [];
  for await (const part of req) {
    size += part.length;
    if (size > max) throw new Problem('Input exceeds the size limit.',413);
    parts.push(part);
  }
  if (!size) throw new Problem('The input is empty.');
  return Buffer.concat(parts);
}

// In-memory limits for a public host, to protect the owner's credits. A restart clears them.
function limiter({perVisitor, perDay, windowMs=10*60*1000, now=Date.now}) {
  const visitors = new Map();
  let day = '', used = 0;
  return visitor => {
    const time = now(), today = new Date(time).toISOString().slice(0,10);
    if (today !== day) { day = today; used = 0; }
    for (const [id,times] of visitors) if (time - times.at(-1) >= windowMs) visitors.delete(id);
    const recent = (visitors.get(visitor) || []).filter(t => time - t < windowMs);
    if (recent.length >= perVisitor) throw new Problem('Too many requests from you, so wait a few minutes and try again.',429);
    if (used >= perDay) throw new Problem('This demo has reached its daily limit, so switch to Demo mode or try again tomorrow.',429);
    used++;
    visitors.set(visitor,[...recent,time]);
  };
}

// publicHost: the hostname visitors use over HTTPS. Leave it out to accept this computer only.
export function makeServer(key, service=sarvam(key), {publicHost='', perVisitor=30, perDay=300, now}={}) {
  const admit = publicHost ? limiter({perVisitor,perDay,now}) : () => {};
  // Asking whether a dub is ready costs nothing, and takes many requests, so it is counted apart.
  const admitStatus = publicHost ? limiter({perVisitor:perVisitor*10,perDay:perDay*30,now}) : () => {};
  const slots = publicHost ? 4 : 1;
  let active = 0;
  return createServer(async (req,res) => {
    const json = (code, obj) => {
      res.writeHead(code, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(obj));
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'"+(service.canCall?' wss://*.sarvam.ai':'')+"; media-src 'self' blob: data:; img-src 'self' data:; font-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Permissions-Policy','microphone=(self),camera=()');
    try {
      if (!publicHost && !['127.0.0.1:'+req.socket.localPort,'localhost:'+req.socket.localPort].includes(req.headers.host))
        throw new Problem('Open the app on localhost.',403);
      const path = req.url.split('?')[0];
      if (req.method === 'GET' && assets.has(path)) {
        const file = assets.get(path);
        const body = await readFile(new URL('./public/'+file,import.meta.url));
        const type = /\.m?js$/.test(file) ? 'text/javascript' : file.endsWith('css') ? 'text/css' : 'text/html';
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
        return res.end(body);
      }
      if (req.method === 'GET' && path === '/demo.mp4') return await video(req,res);
      if (req.method === 'GET' && path === '/api/status') return json(200,{configured:!!key,...(publicHost && key ? {startLive:true} : {}),...(key && service.canCall ? {canCall:true} : {})});
      const id = /^\/api\/(check|document|transcribe|speak|translate|explain|dub|dubbed|ask|call)$/.exec(path)?.[1];
      if (req.method !== 'POST' || !id) throw new Problem('Not found.',404);
      if (req.headers.origin !== (publicHost ? 'https://'+publicHost : 'http://'+req.headers.host) || req.headers['x-pakka-consent'] !== 'yes')
        throw new Problem('Enable Sarvam mode in this app before submitting.',403);
      if (!key) throw new Problem('No API key configured. Add it to .env and restart.',503);
      if (active >= slots) throw new Problem('Another request is still running, so try again in a few seconds.',429);
      (id === 'dubbed' ? admitStatus : admit)(req.headers['cf-connecting-ip'] || req.socket.remoteAddress);
      active++;
      try {
        const mime = (req.headers['content-type'] || '').split(';')[0];
        if (Object.hasOwn(formats,id)) {
          const format = formats[id];
          if (!Object.hasOwn(format,mime)) throw new Problem('Unsupported file type.',415);
          const data = await bodyOf(req,8*1024*1024);
          const file = new File([data],'input.'+format[mime],{type:mime});
          // The page says how long it recorded, which decides between Saaras and Dictate.
          return json(200,await service[id](file,req.headers['x-pakka-language'],Number(req.headers['x-pakka-seconds'])||0));
        }
        if (mime !== 'application/json') throw new Problem('Expected JSON.',415);
        // A check can carry a photo of the terms.
        const raw = await bodyOf(req,id === 'check' ? 3*1024*1024 : 128*1024);
        let data;
        try { data = JSON.parse(raw.toString('utf8')); } catch { throw new Problem('Invalid JSON.'); }
        if (id !== 'check') return json(200,await service[id](data));
        // A user can edit the pitch or cancel a check while Prism is running.
        // Stop issuing work for the old document as soon as the tab disconnects.
        const cancelled = new AbortController();
        const stop = () => cancelled.abort();
        res.once('close',stop);
        try {
          if (res.destroyed) return;
          const result = await service.check(data,{signal:cancelled.signal});
          if (!res.destroyed) json(200,result);
        } finally { res.off('close',stop); }
      } finally { active--; }
    } catch(err) {
      if (res.destroyed) return;
      if (err instanceof Problem) return json(err.status,{error:err.message});
      json(500,{error:'Could not complete this operation. No result was assumed. Try again.'});
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.loadEnvFile(new URL('./.env',import.meta.url)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const port = Number(process.env.PORT || 4173);
  const key = process.env.SARVAM_API_KEY?.trim();
  const publicHost = process.env.PUBLIC_HOST || process.env.RENDER_EXTERNAL_HOSTNAME || '';
  const server = makeServer(key,sarvam(key,undefined,undefined,{voice:voiceFrom(process.env)}),{publicHost});
  if (publicHost) server.requestTimeout = 60000;
  server.listen(port,publicHost?'0.0.0.0':'127.0.0.1',() => console.log('Bareeki at '+(publicHost?'https://'+publicHost:'http://127.0.0.1:'+server.address().port)+'  |  '+(key?'Key configured':'Local demo')));
}
