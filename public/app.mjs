import { examples, labels, localCheck, exampleFor, loanCost, speechLanguage, limits, lengthProblem, pageOf, writtenRequest, spokenReport, agentQuestion, languageOf, voicedLanguages, claimLanguage } from './core.mjs';
import { loanStory } from './loan.mjs';
import { startLanguage } from './i18n.mjs';
import { startCall } from './call.mjs';
import { createComparison } from './compare.mjs';
import { createViewer } from './viewer.mjs';
import { createDashboard } from './dashboard.mjs';
const $ = id => document.getElementById(id);
const icons = {
  back:'M20 12H4m7-7-7 7 7 7',
  copy:'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 5V3H4a1 1 0 0 0-1 1v12h1',

  down:'M6 9l6 6 6-6', add:'M12 5v14M5 12h14', close:'M6 6l12 12M18 6 6 18',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.3c-1.4 1-2 1.5-2 2.7m0 3h.01',
  chat:'M20 14a4 4 0 0 1-4 4H9l-6 4V7a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4zM8 9h8m-8 4h4',
  layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  file:'M6 2h8l5 5v14H5V2zM14 2v6h5M9 12h6m-6 4h5',
  mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM5 10v1a7 7 0 1 0 14 0v-1M12 18v4m-3 0h6',
  upload:'M4 15v5h16v-5M12 15V3M7 8l5-5 5 5',
  scan:'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4m5-4 3 3 5-6',
  arrow:'M4 12h15m-6-6 6 6-6 6',
  lock:'M7 10V8a5 5 0 0 1 10 0v2M5 10h14v11H5zM12 14v3',
  volume:'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h.3',
  supported:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7.5 12l3 3 6-6',
  contradicted:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8.5 8.5l7 7m0-7-7 7',
  missing:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 12h8',
  calc:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2zM8 6h8M8 11h.1m3.9 0h.1m3.9 0h.1M8 15h.1m3.9 0h.1m3.9 0v4M8 19h.1m3.9 0h.1'
};
function node(tag, cls='', value='') {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = value;
  return e;
}
function icon(name, e=node('b')) {
  e.dataset.icon = name;
  e.setAttribute('aria-hidden','true');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  for (const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round'}))
    svg.setAttribute(k,v);
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name] || icons.help);
  svg.append(path);
  e.replaceChildren(svg);
  return e;
}
document.querySelectorAll('[data-icon]').forEach(e=>icon(e.dataset.icon,e));
const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const bundled = typeof offlineOnly !== 'undefined' || location.protocol === 'file:';
let configured = false, live = false, report = [], filter = 'all';
let canCall = false, endCall = null, callNumber = 0;
let recorder = null, playback = null, dirty = false, sampleCost = [], unchecked = new Set(), current = 'custom', ran = '';
const dialog = $('dialog');
function button(title,cls,fn) {
  const e=node('button',cls,title);
  e.onclick=fn;
  return e;
}
function modal(title,...children) {
  $('dialogTitle').textContent = title;
  $('dialogBody').replaceChildren(...children.map(c=>typeof c==='string'?node('p','',c):c));
  if (!dialog.open) dialog.showModal();
}
$('close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) dialog.close();
});
function notify(message='') {
  $('notice').hidden=!message;
  $('notice').textContent=message;
  if (message && $('notice').getBoundingClientRect().top<0) $('notice').scrollIntoView({block:'center'});
}
let pendingControl, activeCheck, scanOnly = false, disputedLine = null;
const viewer = createViewer({$,node,inspect:line=>inspectClause({line},$('viewTerms'))});
const dashboard = createDashboard({$,node,button,rupees,viewer});
const comparison = createComparison({$,node,button,live:()=>live,readFile:readTermsFile});
function busy(flag, text='', control='check') {
  if (pendingControl) {
    pendingControl.removeAttribute('aria-busy');
    $('progress').remove();
    pendingControl=null;
  }
  for (const id of ['example','reset','own','mode','pitch','terms','record','upload','check','speak','print','retryButton','detach','scanOnly','compare','compareReport','viewTerms'])
    $(id).disabled = flag || (id==='speak' && !report.length) || (id==='print' && !report.length && !scanOnly);
  if (flag) {
    notify();
    pendingControl=$(control);
    if (control==='check') $('pitch').disabled=$('terms').disabled=false;
    pendingControl.setAttribute('aria-busy','true');
    const progress=node('span','progress',text);
    progress.id='progress';
    progress.setAttribute('role','status');
    pendingControl.after(progress);
  }
}
const UNREACHABLE='Could not reach the server, so check your connection and try again; nothing you typed was lost.';
const status=async()=>(await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(4000)})).json();
// A free host sleeps when nobody visits. Asking how it is costs nothing, so it is woken before
// anything is sent, and a request that uses credits is never sent twice.
async function awake() {
  try {
    for(let tries=0;tries<12;tries++) {
      try {return await status();} catch {}
      if(!navigator.onLine) break;
      $('waking').hidden=false;
      await new Promise(next=>setTimeout(next,3000));
    }
    throw Error(UNREACHABLE);
  } finally {$('waking').hidden=true;}
}
async function api(id,data,language='',seconds=0,request) {
  if (!live || bundled) throw Error('Choose Sarvam mode to use this feature.');
  const headers={'X-Pakka-Consent':'yes'};
  if (language) headers['X-Pakka-Language']=language;
  if (seconds) headers['X-Pakka-Seconds']=String(seconds);
  if (!(data instanceof Blob)) {
    headers['Content-Type']='application/json';
    data=JSON.stringify(data);
  }
  await awake();
  let r, body;
  const timeout=AbortSignal.timeout(120000);
  const signal=request ? AbortSignal.any([request.signal,timeout]) : timeout;
  try {r=await fetch('/api/'+id,{method:'POST',headers,body:data,signal});}
  catch {throw Error(signal.aborted?'Request timed out. Check your connection and try again.':UNREACHABLE);}
  // A host's own error page, sent while it restarts, is not JSON.
  try {body=await r.json();}
  catch {throw Error(r.status>=500?'The server was restarting, so wait half a minute and try again; nothing you typed was lost.':UNREACHABLE);}
  if(!r.ok) throw Error(body.error || 'Unable to complete your request. Try again.');
  return body;
}
function about() {
  modal('How it works',
    'Scan charges only looks for fees and conditions on this device. You can leave the pitch blank. Select a finding to see its source.',
    'Choose a sample or paste a sales pitch and the relevant written terms. Put each clause on its own line.',
    'Open a promise to see the exact text and, unless the terms support it, a question to ask. “Not mentioned” only covers the text you supplied. “Needs review” means there isn’t enough reliable evidence for a verdict.',
    'Demo mode recognises a few sample phrases. Custom documents get possible line matches for you to review. With a server key, Sarvam mode can analyse your own text, voice clips and scans.',
    'Check amounts and conditions against the original. The report may miss promises or misunderstand a clause. This is a reading aid, not financial advice.',
    button('Analysis settings','black',modeDialog));
}
function setLive(on) {
  live=on;
  $('mode').classList.toggle('live',live);
  $('mode').querySelector('span').textContent=live?'Sarvam mode':'Demo mode';
  $('privacy').textContent=live?'Checks, files and recordings go to Sarvam. Leave out personal details.':'Demo checks stay on this device';
}
function modeDialog() {
  const action=button(live?'Use demo mode':'Enable Sarvam mode','black',()=>{
    dialog.close();
    stopAudio();
    setLive(!live);
    notify();
    if (!live && $('pitch').value.trim() && $('terms').value.trim()) show(localCheck($('pitch').value,$('terms').value));
    else show([]);
  });
  const setup = bundled ? 'This standalone demo runs offline. To enable Sarvam, open the project, set SARVAM_API_KEY in .env and run npm start.' :
    'Create a .env file next to server.mjs, set SARVAM_API_KEY there, restart the server and refresh this page. Keep the key private.';
  modal('Analysis settings','Demo mode uses local sample rules. You can type or import a plain text file without sending it anywhere.',
    configured ? 'In Sarvam mode, checks send both text fields to Sarvam. Recording sends audio, scanning sends your file, Listen sends the report text, Translate and Explain send one quoted line, Ask sends the terms and your question, Dub sends your recording and a practice call sends your voice. Each operation can use API credits. Remove private information first.' : setup,
    ...(configured ? [action] : []),button('How it works','mini',about));
}
$('mode').onclick=modeDialog;
$('help').onclick=about;
// A recording or a file whose request failed stays here, so it can be sent again without redoing it.
// Typing into the box it would fill drops it, so that typed text is never overwritten.
let retryInto='';
function offerRetry(into='',note='',label='',again=null) {
  retryInto=into;
  $('retry').hidden=!again;
  $('retry').querySelector('span').textContent=note;
  $('retryButton').textContent=label;
  $('retryButton').onclick=again;
}
// The cited line in the customer's language, on request. A Hindi pitch is often checked against
// an English document that the customer cannot read.
function translation(item) {
  const own=claimLanguage(item.claim,report.map(x=>x.claim).join(' ')), to=own==='en-IN'?voices[lang()]:own;
  if(!live || item.quote.length>2000 || speechLanguage([item.quote])===to) return null;
  const box=node('div','translation');
  const done=()=>{
    const text=node('p','',item.translated.text);
    text.translate=false;
    text.lang=to;
    box.replaceChildren(text,node('small','','Machine translation by Sarvam. The original line above is the evidence.'));
  };
  if(item.translated?.to===to) {done();return box;}
  // Browsers carry no Assamese names, so that one is written out.
  const name=node('span','',to==='as-IN'?'অসমীয়া':new Intl.DisplayNames([to.replace('od-','or-')],{type:'language'}).of(to.replace('od-','or-').slice(0,2)));
  name.translate=false;
  const note=node('p','detailNote');
  const ask=button('','mini',async ()=>{
    ask.disabled=true;
    note.setAttribute('role','status');
    note.textContent='Working…';
    try {
      const {text}=await api('translate',{text:item.quote,language:to});
      item.translated={to,text};
      done();
    } catch(e) {note.textContent=e.message;ask.disabled=false;}
  });
  ask.append(node('span','','Translate this line'),name);
  box.append(ask,note);
  return box;
}
function explanation(item) {
  const own=claimLanguage(item.claim,report.map(x=>x.claim).join(' ')), to=own==='en-IN'?voices[lang()]:own;
  if(!live || item.quote.length>2000) return null;
  const box=node('div','translation');
  const done=()=>{
    const text=node('p','',item.explained.text);
    text.translate=false;
    text.lang=to;
    box.replaceChildren(text,node('small','','Plain words by Gemma 4, an AI. The original line above is the evidence.'));
  };
  if(item.explained?.to===to) {done();return box;}
  const note=node('p','detailNote');
  const ask=button('','mini',async ()=>{
    ask.disabled=true;
    note.setAttribute('role','status');
    note.textContent='Working…';
    try {
      const {text}=await api('explain',{text:item.quote,language:to});
      item.explained={to,text};
      done();
    } catch(e) {note.textContent=e.message;ask.disabled=false;}
  });
  ask.append(node('span','','Explain in plain words'));
  box.append(ask,note);
  return box;
}
// What the models did for one card, kept closed. A warning is announced on the closed line.
function checkedHow(item) {
  const notes=[];
  const note=text=>notes.push(node('p','detailNote',text));
  if (Number.isFinite(item.probability))
    note('Prism’s top choice was “'+labels[item.topChoice]+'” ('+(item.probability*100).toFixed(1)+'% model probability). This is not a measure of accuracy.');
  if (item.photoChecked) note('Clef found this line’s amounts in your photo.');
  if (item.photoUnchecked) note('The amount in this line was not checked against your photo. Compare the two yourself.');
  if (item.verdict==='review' && live) note(item.reason || 'The evidence or model result could not be confirmed. Review the original wording.');
  if (!notes.length) return null;
  const warned=item.photoUnchecked || item.verdict==='review';
  const how=node('details',warned?'how warned':'how'), title=node('summary');
  title.append(node('span','',warned?'How this was checked · read the warning':'How this was checked'),icon('down'));
  how.append(title,...notes);
  return how;
}
// Use the cited line number even when the document repeats a clause.
function inspectClause(item,link) {
  const field=$('terms');
  const lines=field.value.split('\n');
  const line=lines[item.line-1];
  if (!line || field.disabled) return;
  const start=field.value.length-lines.slice(item.line-1).join('\n').length;
  const back=$('returnToClaim');
  back.hidden=false;
  back.onclick=()=>{
    back.hidden=true;
    reveal(link.isConnected ? link : $('reportTitle'));
  };
  field.focus({preventScroll:true});
  field.setSelectionRange(start,start+line.length);
  field.scrollIntoView({block:'center'});
}
function renderItem(item,open) {
  const details=node('details','result '+item.verdict);
  details.open=open;
  const summary=node('summary');
  const tag=node('span','tag');
  tag.append(icon(item.verdict),labels[item.verdict]);
  summary.append(tag,node('span','claim','“'+item.claim+'”'),icon('down'));
  const evidence=node('div','evidence');
  if(item.quote) {
    const block=node('div','excerpt');
    const title=node('a','lineTitle');
    title.href='#terms';
    title.onclick=event=>{
      event.preventDefault();
      inspectClause(item,title);
    };
    const prefix=item.verdict==='review'?'Possible match':'Written terms';
    const page = pageOf($('terms').value,item.line);
    title.append(icon('file'),prefix+(page?' · Page '+page:'')+' · Line '+item.line);
    const quote=node('blockquote');
    const match=live || item.verdict==='review' ? null :
      /₹[\d,]+|not guaranteed|only after five years|within 30 days/.exec(item.quote);
    if(match) quote.append(item.quote.slice(0,match.index),node('mark','',match[0]),item.quote.slice(match.index+match[0].length));
    else quote.textContent=item.quote;
    const view = node('a','viewLink','View evidence');
    view.href = '#reader';
    view.onclick = event=>{event.preventDefault();dashboard.open(item.line);};
    block.append(title,view,quote);
    evidence.append(block);
  } else evidence.append(node('p','excerpt',item.verdict==='missing'?'No matching clause was found in the supplied text. Check the complete document.':'No verifiable clause was identified. Read the full terms and ask for clarification.'));
  const impact = dashboard.impact(item);
  if (impact) evidence.append(impact);
  const question=agentQuestion(item,languageOf(item.claim,$('pitch').value),$('terms').value);
  if(question) {
    const ask=node('div','ask'), line=node('span'), words=node('span','question',question);
    words.translate=false;
    line.append(node('strong','','Ask the agent'),words);
    ask.append(icon('chat'),line);
    evidence.append(ask);
  }
  const actions=node('div','cardActions');
  if(item.quote) for(const box of [translation(item),explanation(item)]) if(box) actions.append(box);
  if(actions.children.length) evidence.append(actions);
  const how=checkedHow(item);
  if(how) evidence.append(how);
  details.append(summary,evidence);
  return details;
}
const expanded=new Map();
function render() {
  for (const card of $('results').children) {
    if (card.matches('.result')) expanded.set(card.item,card.open);
  }
  const cards=$('results'), bar=$('filters');
  $('returnToClaim').hidden=true;
  cards.replaceChildren();
  bar.replaceChildren();
  $('reportNote').textContent='';
  bar.hidden = !report.length;
  if (scanOnly) {
    $('footer').textContent='Document scan';
    $('reportNote').textContent='This scan uses the written terms only.';
    return;
  }
  $('footer').textContent=live?'Sarvam mode':exampleFor($('terms').value)?'Fictional example · Demo mode':'Local demo · Manual review';
  if(!report.length) {
    const empty=node('div','empty');
    if(live && exampleFor($('terms').value)) empty.append(icon('scan'),node('strong','','Try this fictional example'), 'Select Check promises to compare this pitch with the document.');
    else empty.append(icon('scan'),node('strong','','Ready when you are'), 'Add the pitch and terms, then select Check promises.');
    cards.append(empty);
    return;
  }
  // Three cards need no filter on a small screen.
  bar.classList.toggle('few',report.length<=3 && filter==='all');
  for (const [id,label] of Object.entries({all:'All',...labels})) {
    const count=report.filter(item=>id==='all'||item.verdict===id).length;
    if(!count) continue;
    const chip=button('',id,()=>{filter=id;render();bar.querySelector('[aria-pressed=true]').focus({preventScroll:true});});
    if(id!=='all') chip.append(node('i'));
    chip.append(label,node('strong','',String(count)));
    chip.setAttribute('aria-pressed',String(filter===id));
    bar.append(chip);
  }
  // A contradicted promise is listed first. The others keep the order they were said in.
  report.filter(item=>filter==='all'||item.verdict===filter).sort((x,y)=>(y.verdict==='contradicted')-(x.verdict==='contradicted'))
    .forEach((item,i)=>{
      const card=renderItem(item,expanded.get(item) ?? i===0);
      card.item=item;
      cards.append(card);
    });
  if(live) $('reportNote').textContent=ran+'AI can miss a promise or a condition. Compare each line with the original.';
  else if(report.some(item=>item.verdict==='review')) $('reportNote').textContent='Local demo only. Possible matches are for manual review. Enable Sarvam mode for custom checks.';
}
// Each report starts with an empty question box. An answer for an earlier document is dropped.
let asked=0;
function resetAsk(shown) {
  asked++;
  $('askBox').hidden=!shown;
  $('askAnswer').replaceChildren();
  $('question').value='';
  $('askButton').disabled=false;
}
$('askButton').onclick=async ()=>{
  const question=$('question').value.trim(), box=$('askAnswer');
  if (!question) return $('question').focus();
  const mine=++asked;
  $('askButton').disabled=true;
  box.replaceChildren(node('p','detailNote','Asking the agent…'));
  try {
    const got=await api('ask',{terms:$('terms').value,question});
    if (mine!==asked) return;
    const parts=[];
    if (got.answer) {
      const text=node('p','',got.answer);
      text.translate=false;
      parts.push(text,node('p','detailNote','Answered by a Sarvam agent. The lines below are the evidence.'));
    } else parts.push(node('p','detailNote',got.note));
    for (const q of got.quotes) {
      const quote=node('blockquote','',q.text);
      quote.translate=false;
      parts.push(button('Written terms · Line '+q.line,'lineTitle',()=>viewer.open([{line:q.line,kind:'amount',label:'Written terms'}],q.line)),quote);
    }
    box.replaceChildren(...parts);
  } catch(e) {if (mine===asked) box.replaceChildren(node('p','detailNote',e.message));}
  finally {if (mine===asked) $('askButton').disabled=false;}
};
$('question').onkeydown=e=>{if(e.key==='Enter') $('askButton').click();};
// On a phone the answer comes first: once there is a report, it moves above the inputs. The
// page itself is reordered, so reading and keyboard order match what is seen.
const narrow=matchMedia('(max-width:840px)');
function arrange() {
  const right=document.querySelector('.right'), left=document.querySelector('.left');
  const first=narrow.matches && (report.length>0 || scanOnly);
  if(first===(right.nextElementSibling===left)) return;
  left[first?'before':'after'](right);
}
// Whatever the visitor is using in the inputs stays where it is on screen while the report
// above it changes. Returns the step that puts it back.
function holdStill() {
  const at=document.activeElement;
  if(!narrow.matches || !document.querySelector('.left').contains(at)) return ()=>{};
  const was=at.getBoundingClientRect().top;
  return ()=>scrollBy(0,at.getBoundingClientRect().top-was);
}
narrow.addEventListener('change',arrange);
function show(items,note='',saved=false,documentOnly=false) {
  const putBack=holdStill();
  scanOnly = documentOnly;
  const checked = items.length || scanOnly;
  resetAsk(live && items.length);
  stopAudio();
  $('savedNote').hidden=!saved;
  const sample=exampleFor($('terms').value);
  $('sample').hidden=!checked || !sample;
  $('loanHeading').hidden=!sample || sample===examples.policy;
  $('generalHeading').hidden=!$('loanHeading').hidden;
  $('shortcuts').hidden=!checked;
  $('compareReport').hidden=sample===examples.policy;
  $('jumpCalc').hidden=sample===examples.policy;
  $('calculator').hidden=sample===examples.policy && !typedCost().length;
  expanded.clear();
  $('results').replaceChildren();
  $('own').hidden=!checked;
  report=items;
  const flagged = items.find(item=>item.photoUnchecked || item.reason);
  if (flagged) {
    disputedLine = flagged.line;
    comparison.reset();
    numbers([],typedCost());
  } else if (items.some(item=>item.photoChecked && item.line===disputedLine)) {
    disputedLine = null;
  }
  ran=note;
  filter='all';
  $('charges').open=false;
  const facts = costOf();
  dashboard.render($('terms').value,$('pitch').value,report,unverifiedPhoto() ? null : facts,scanOnly);
  render();
  const request=writtenRequest(items,$('terms').value);
  evidence=items.length ? JSON.stringify([$('pitch').value,$('terms').value,request]) : '';
  renderCost(true,facts);
  arrange();
  $('writing').hidden=!request;
  $('jumpWriting').hidden=$('writing').hidden;
  $('practise').hidden=!live || !canCall || !request;
  suggested=request;
  if (!draftEdited) $('message').value=request;
  linkMessage();
  busy(false);
  putBack();
}
// The real cost, worked out by code from the written terms. Nothing here comes from a model.
const voices={en:'en-IN',hi:'hi-IN',ta:'ta-IN'};
const unverifiedPhoto=()=>disputedLine != null;
const costOf=()=>report.length || scanOnly ? loanStory($('terms').value,voices[lang()]) : null;
function renderCost(fill,got=costOf()) {
  const box=$('loanCost');
  box.replaceChildren();
  box.hidden=!got || !got.story && !(got.found.principal && got.found.payment);
  if(box.hidden) return;
  const blocked = unverifiedPhoto();
  const title=node('h3','',blocked?'Verify the amounts':got.story?'What this loan really costs':'Real cost not worked out');
  title.id='loanCostTitle';
  box.append(title);
  box.classList.toggle('partial',blocked || !got.story);
  if (blocked) {
    box.append(node('p','','A photo amount could not be verified. Check the original before calculating.'),
      button('View evidence','mini',()=>dashboard.open(disputedLine)));
    return;
  }
  if(!got.story) {
    box.append(node('p','','The fee, EMI, loan amount or number of months is missing or unclear in these terms. Enter the amounts yourself in the loan cost calculator.'),
      button('Open calculator','mini',openCalculator));
    return;
  }
  const {story}=got;
  const figure=(label,value)=>{const f=node('span','',label);f.append(node('strong','',value));return f;};
  // The yearly rate is the answer, so it is the largest thing on the card. The "flat" rate
  // beside it is how the same loan can be made to sound cheap.
  const rates=node('div','rates');
  rates.append(figure('Real rate a year',(story.effective*100).toFixed(2)+'%'));
  if(story.numbers[1]>0 && story.flat>0) rates.append(figure('An agent could quote',(story.flat*100).toFixed(2)+'% flat'));
  const figures=node('div','figures');
  figures.append(figure('You receive',rupees.format(story.received)),figure('You repay',rupees.format(story.total)));
  figures.append(figure('Cost of borrowing',rupees.format(story.cost)));
  const text=node('p','',story.summary);
  text.translate=false;
  box.append(rates);
  if (story.total>0 && story.cost>0 && story.received>0) {
    const breakdown=node('div','breakdown');
    breakdown.setAttribute('aria-hidden','true');
    breakdown.style.setProperty('--received',100*story.received/story.total+'%');
    box.append(breakdown);
  }
  box.append(figures,text,node('small','','Worked out by code from '+(story.lines.length>1?'lines ':'line ')+story.lines.join(', ')+'. Check them against the original.'));
  const explain=button('View source lines','costLink',()=>dashboard.open(story.lines[0]));
  box.append(explain);
  if(fill && !typedCost().length) numbers(story.numbers);
}
const lang=startLanguage($('lang'),()=>{
  renderCost(false);
  if(report.length) render();
});
function reveal(element) {
  element.focus({preventScroll:true});
  element.scrollIntoView({block:'start'});
}
function openCalculator() {
  $('calculator').open=true;
  reveal($('calculator').querySelector('summary'));
}
$('jumpCalc').onclick=openCalculator;
$('compare').onclick=$('compareReport').onclick=()=>{
  const sample=exampleFor($('terms').value);
  const loan = !unverifiedPhoto() && $('terms').value.length<=limits.terms && loanStory($('terms').value).story;
  comparison.open(loan?.numbers || [],!!sample && !!loan);
};
$('editInputs').onclick=()=>reveal($('pitch'));
$('jumpWriting').onclick=()=>reveal($('writingTitle'));
let draftEdited=false, draftSource='', suggested='', evidence='';
$('regenerate').onclick=()=>{
  $('message').value=suggested;
  draftEdited=false;
  linkMessage();
  $('message').focus();
};
// Opening WhatsApp only fills in the text. The user picks the contact and sends it.
function expandDraft(expand) {
  $('expandDraft').setAttribute('aria-expanded',String(expand));
  $('expandDraft').querySelector('span').textContent=expand?'Collapse message':'Expand message';
  $('message').classList.toggle('expanded',expand);
}
$('expandDraft').onclick=()=>expandDraft(!$('message').classList.contains('expanded'));
let copyTimer;
function copyFeedback(copied) {
  clearTimeout(copyTimer);
  copyTimer=null;
  const control=$('copy');
  control.classList.toggle('copied',copied);
  icon(copied?'supported':'copy',control.querySelector('b'));
  control.querySelector('span').textContent=copied?'Copied':'Copy message';
  if (copied) copyTimer=setTimeout(()=>copyFeedback(false),2200);
}
function linkMessage() {
  if(copyTimer) copyFeedback(false);
  $('draftWarning').hidden=!draftEdited || draftSource===evidence;
  $('regenerate').hidden=!draftEdited || !suggested;
  const url='https://wa.me/?text='+encodeURIComponent($('message').value);
  const fits=url.length<8000;
  $('whatsapp').hidden=!fits;
  if(fits) $('whatsapp').href=url; else $('whatsapp').removeAttribute('href');
  $('writingNote').textContent=fits?'This opens WhatsApp with your message filled in. The agent gets nothing until you choose a contact and send it.':'This message is too long to open in WhatsApp. Copy it instead.';
}
$('message').oninput=()=>{
  if (!draftEdited) draftSource=evidence;
  draftEdited=$('message').value!==suggested;
  linkMessage();
};
$('copy').onclick=async ()=>{
  try {await navigator.clipboard.writeText($('message').value);}
  catch {$('message').select();if(!document.execCommand('copy')) {$('writingNote').textContent='Could not copy. Select the text and copy it yourself.';return;}}
  copyFeedback(true);
  $('writingNote').textContent='Copied. Paste it into a message to the agent.';
};
function validate(submit=false) {
  let first;
  for (const id of ['pitch','terms']) {
    const field=$(id), error=$(id+'Error');
    const missing=id==='pitch'?'Enter the sales pitch.':'Enter the written terms.';
    const problem=submit && !field.value.trim() ? missing :
      lengthProblem(id==='pitch'?field.value:'',id==='terms'?field.value:'');
    error.hidden=!problem;
    error.textContent=problem;
    field.setAttribute('aria-invalid',String(!!problem));
    if (problem && !first) first=field;
  }
  return first;
}
function updateInputs() {
  activeCheck?.abort();
  activeCheck=null;
  dirty=true;
  current=$('example').value='custom';
  notify();
  validate();
  show([]);
}
const costFields=()=>[...$('fields').querySelectorAll('input')];
const typedCost=()=>costFields().filter((el,i)=>el.value!==String(sampleCost[i]??''));
function numbers(values=[],keep=[]) {
  costFields().forEach((el,i)=>{if(!keep.includes(el)) el.value=values[i]??'';});
  sampleCost=values;
  unchecked=new Set(keep.filter(el=>el.value!==''));
  calculate();
}
// Amounts typed for an earlier document stay listed until each is changed or confirmed.
function showUnchecked() {
  const names=['loan amount','upfront fee','monthly EMI','number of months'];
  const kept=costFields().map((el,i)=>unchecked.has(el)?names[i]:'').filter(Boolean);
  $('costNote').hidden=!kept.length;
  $('costNote').firstElementChild.textContent=kept.length?'The written terms changed. Still using the '+kept.join(', ').replace(/, ([^,]*)$/,' and $1')+' you entered. Check against the new terms.':'';
}
$('pitch').oninput=()=>{if(retryInto==='pitch') offerRetry();updateInputs();};
// The photo the written terms were read from. Edits to the text keep it, so that a corrected
// amount is still compared with the original.
let termsPhoto='', previousTerms='';
function attachPhoto(photo='',name='') {
  disputedLine=null;
  termsPhoto=photo;
  $('attachment').hidden=!photo;
  $('attachment').querySelector('strong').textContent=photo?name:'';
}
$('detach').onclick=()=>{
  attachPhoto();
  viewer.setSource(null);
  updateInputs();
  $('terms').focus();
};
// A smaller copy of a photo, small enough to send with a check.
async function photoCopy(file) {
  const image=await createImageBitmap(file);
  const scale=Math.min(1,1800/Math.max(image.width,image.height));
  const canvas=node('canvas');
  canvas.width=Math.round(image.width*scale);
  canvas.height=Math.round(image.height*scale);
  const draw=canvas.getContext('2d');
  draw.fillStyle='#fff';
  draw.fillRect(0,0,canvas.width,canvas.height);
  draw.drawImage(image,0,0,canvas.width,canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg',.85);
}
// Keep the image for local OCR corrections only. A full replacement starts a new document.
function sharesContext(before,after) {
  let start=0, end=0;
  const size=Math.min(before.length,after.length);
  while (start<size && before[start]===after[start]) start++;
  while (end<size-start && before.at(-end-1)===after.at(-end-1)) end++;
  return start+end>=Math.max(before.length,after.length)*0.7;
}
$('terms').onbeforeinput=()=>{
  const field=$('terms');
  if (field.selectionStart===0 && field.selectionEnd===field.value.length) {
    attachPhoto();
    viewer.setSource(null);
  }
};
$('terms').oninput=()=>{
  comparison.reset();
  if (retryInto==='terms') offerRetry();
  const next=$('terms').value;
  if (!next.trim() || !sharesContext(previousTerms,next)) {
    attachPhoto();
    viewer.setSource(null);
  } else if (next!==previousTerms) disputedLine = null;
  previousTerms=next;
  updateInputs();
  // Keep only the amounts the user typed. Sample amounts belong to the sample document.
  numbers(exampleFor($('terms').value)?.numbers,typedCost());
};
function loadExample(id) {
  comparison.reset();
  viewer.setSource(null);
  const sample=examples[id];
  current=$('example').value=id;
  $('pitch').value=sample?.pitch||'';
  $('terms').value=sample?.terms||'';
  attachPhoto();
  previousTerms=$('terms').value;
  draftEdited=false;
  expandDraft(false);
  keepRecording(null);
  offerRetry();
  dirty=false;
  notify();
  validate();
  numbers(sample?.numbers);
  $('calculator').open=false;
  // In Sarvam mode the sample opens with a saved real result, so no check is spent to see one.
  if (live && sample?.saved) show(sample.saved.map(item=>({...item})),'',true);
  else show(sample && !live ? localCheck(sample.pitch,sample.terms):[]);
  if (!sample) $('pitch').focus();
}
function switchExample(id) {
  const typed=dirty && ($('pitch').value || $('terms').value);
  const cost=typedCost().some(e=>e.value!=='');
  if (typed || cost || draftEdited) {
    $('example').value=current;
    modal('Replace your inputs?', 'This clears the current pitch, terms and results on this device'+(cost?', and the amounts you entered in the loan cost calculator.':'.'),
      button('Replace inputs','black',()=>{dialog.close();loadExample(id);}),
      button('Keep editing','mini',()=>dialog.close()));
  } else loadExample(id);
}
$('example').onchange=e=>switchExample(e.target.value);
// On a phone the inputs are far below a report.
$('reset').onclick=$('own').onclick=()=>switchExample('custom');
$('scanOnly').onclick=()=>{
  const terms=$('terms').value;
  const problem=terms.trim() ? lengthProblem('',terms) : 'Enter the written terms.';
  $('termsError').textContent=problem;
  $('termsError').hidden=!problem;
  $('terms').setAttribute('aria-invalid',String(!!problem));
  if (problem) return $('terms').focus();
  $('pitchError').hidden=true;
  $('pitch').setAttribute('aria-invalid','false');
  notify();
  show([],'',false,true);
  reveal($('reportTitle'));
};
$('check').onclick=async ()=>{
  const pitch=$('pitch').value,terms=$('terms').value;
  const invalid=validate(true);
  if (invalid) return invalid.focus();
  const request=new AbortController();
  activeCheck=request;
  busy(true,'Checking promises…');
  const start=performance.now();
  try {
    const items=live ? await api('check',{pitch,terms,...(termsPhoto?{photo:termsPhoto}:{})},'',0,request) : localCheck(pitch,terms);
    if(request.signal.aborted) return;
    if(!items.length) throw Error('Type a complete promise to check.');
    const judges=items.some(item=>item.photoChecked||item.reason)?'Sarvam 105B, Sarvam Prism and Clef':'Sarvam 105B and Sarvam Prism';
    show(items,live?'Checked by '+judges+' in '+((performance.now()-start)/1000).toFixed(1)+' seconds. ':'');
    reveal($('reportTitle'));
  } catch(e) {
    if(!request.signal.aborted) notify(e.message);
  } finally {
    if(activeCheck===request) {
      activeCheck=null;
      busy(false);
    }
  }
};
function calculate() {
  const out=$('cost');
  out.replaceChildren();
  out.className='warning';
  showUnchecked();
  $('costTeaser').textContent=unchecked.size?'Check the amounts':'';
  const inputs=[...$('fields').querySelectorAll('input')];
  if (inputs.some(e=>e.value==='')) {
    out.textContent='Fill in all four amounts and terms to calculate the cost.';
    return;
  }
  try {
    if (inputs.some(e=>!e.validity.valid)) throw Error('Use up to two decimal places and a whole number of months.');
    const c=loanCost(...inputs.map(e=>e.valueAsNumber));
    out.className='';
    for(const [label,num] of [['Amount received',c.received],['Total repaid',c.total],['Cost of borrowing',c.cost],['Effective annual rate',null]]){
      const s=node('span','',label);
      s.append(node('strong','',num===null?(c.effective*100).toFixed(2)+'%':rupees.format(num)));
      out.append(s);
    }
    if(!unchecked.size) $('costTeaser').textContent=rupees.format(c.cost)+' cost of borrowing';
  } catch(e) {out.textContent=e.message;}
}
$('fields').oninput=e=>{unchecked.delete(e.target);calculate();};
$('costChecked').onclick=()=>{unchecked.clear();calculate();$('calculator').querySelector('summary').focus({preventScroll:true});};

async function readTermsFile(file,language,request) {
  const txt=/\.txt$/i.test(file.name);
  if (!file.size || file.size>(txt?80000:8*1024*1024)) throw Error('Choose a non-empty file up to 8 MB, or a text file up to 18,000 characters.');
  if (!live && !txt) throw Error('Use a .txt file in demo mode.');
  const result=txt ? {text:await file.text()} : await api('document',file,language,0,request);
  if (!result.text.trim()) throw Error('No text could be read, so take a sharper photo or paste the text.');
  if (result.text.length>limits.terms) throw Error('Paste a readable excerpt of up to 18,000 characters.');
  return {...result,txt};
}
$('upload').onclick=()=>{
  const input=node('input');
  input.type='file';
  input.accept=live?'.pdf,.png,.jpg,.jpeg,.txt':'.txt';
  input.setAttribute('aria-label','Select a document');
  const language=node('select');
  for(const [id,name] of [['en-IN','English'],['ta-IN','Tamil'],['hi-IN','Hindi'],['indic','Other Indian languages']])
    language.add(new Option(name,id));
  const label=node('label','','Document language');
  label.append(language);
  const load=async file=>{
    offerRetry();
    stopAudio();
    busy(true,'Reading document…','upload');
    let sent=false;
    try {
      sent=live && !/\.txt$/i.test(file.name);
      const {text,regions=[],txt}=await readTermsFile(file,language.value);
      const photo=/^image\/(jpeg|png)$/.test(file.type)?await photoCopy(file).catch(()=>{throw Error('The photo could not be read, so upload it again.');}):'';
      $('terms').value=text;
      $('terms').oninput();
      attachPhoto(photo,file.name);
      viewer.setSource(txt ? null : {file,regions,text:$('terms').value});
      notify('Check the extracted terms against the original, especially numbers and exclusions, before continuing.');
    } catch(e) {
      notify(e.message);
      if(sent) offerRetry('terms','Your file is still selected.','Try the file again',()=>load(file));
    }
    finally {busy(false);}
  };
  const action=button('Load written terms','black',()=>{
    const file=input.files[0];
    if(!file) return;
    dialog.close();
    load(file);
  });
  action.disabled=true;
  input.onchange=()=>action.disabled=!input.files.length;
  modal('Upload written terms',live?'Use a PDF, JPG or PNG up to 8 MB. Sarvam processes and may retain files. Redact personal details first. A photo is also sent with each check, so its amounts can be compared. Plain text files load locally.':'Load a .txt file locally. To read a photo or PDF, use Sarvam mode.',
    'This replaces the written terms. Review the text before running a check.',input,...(live?[label]:[]),action,
    ...(!live?[button('Analysis settings','mini',modeDialog)]:[]));
};

$('record').onclick=()=>{
  if(recorder?.state==='recording') { recorder.stop();return; }
  if(!live) return modal('Record a pitch','Type or paste the pitch in demo mode. Switch to Sarvam mode to record.',
    button('Analysis settings','black',modeDialog),button('Type the pitch','mini',()=>{dialog.close();$('pitch').focus();}));
  modal('Record up to 3 minutes','Repeat the sales pitch in your own voice, or get permission from everyone speaking. When you stop, the recording goes to Sarvam and the transcript replaces the pitch. A recording over 25 seconds takes a little longer.',
    button('I have permission · Start recording','black',startRecording));
};
// The last recording made here, kept in memory only, so that it can be dubbed.
let spoken=null;
for (const [id,name] of [['hi-IN','हिन्दी'],['en-IN','English'],['ta-IN','தமிழ்'],['te-IN','తెలుగు'],['bn-IN','বাংলা'],['mr-IN','मराठी'],['gu-IN','ગુજરાતી'],['kn-IN','ಕನ್ನಡ'],['ml-IN','മലയാളം'],['pa-IN','ਪੰਜਾਬੀ'],['od-IN','ଓଡ଼ିଆ']])
  $('dubLang').add(new Option(name,id));
function keepRecording(blob,text) {
  spoken=blob&&{blob};
  $('dubBox').hidden=!blob;
  $('dubNote').textContent='';
  $('dubAudio').hidden=true;
  $('dubAudio').removeAttribute('src');
  $('dub').disabled=false;
  if (!blob) return;
  const said=speechLanguage([text]), own=voices[lang()];
  $('dubLang').value=own!==said?own:said==='en-IN'?'hi-IN':'en-IN';
}
$('dub').onclick=async ()=>{
  const job=spoken;
  if (!job) return;
  // A new recording or a cleared form makes this answer stale.
  const stale=()=>spoken!==job;
  $('dub').disabled=true;
  $('dubAudio').hidden=true;
  $('dubNote').textContent='Dubbing with Content Studio. This takes about a minute. Sarvam keeps dubbing jobs and their audio.';
  try {
    const made=await api('dub',job.blob,$('dubLang').value);
    for (let i=0, missed=0;i<40;i++) {
      await new Promise(next=>setTimeout(next,5000));
      if (stale()) return;
      let got;
      // One lost status check must not abandon a job that was already paid for.
      try {got=await api('dubbed',{job:made.job});missed=0;}
      catch(e) {if (++missed>2) throw e;continue;}
      if (stale()) return;
      if (got.done) {
        $('dubAudio').src='data:audio/wav;base64,'+got.audio;
        $('dubAudio').hidden=false;
        $('dubNote').textContent='Dubbed by Content Studio in a preset voice. It is a translation, so check amounts against the transcript.';
        return;
      }
    }
    throw Error('Dubbing is taking too long. It was not sent again.');
  } catch(e) {if (!stale()) $('dubNote').textContent=e.message;}
  finally {if (!stale()) $('dub').disabled=false;}
};
async function startRecording() {
  dialog.close();
  offerRetry();
  stopAudio();
  busy(true,'Waiting for microphone…','record');
  let stream, timer, counter, started;
  const control=$('record'), label=control.querySelector('span');
  const finish=()=>{
    clearTimeout(timer);
    clearInterval(counter);
    stream?.getTracks().forEach(t=>t.stop());
    recorder=null;
    control.classList.remove('recording');
    label.textContent='Record';
  };
  try {
    if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error();
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const pieces=[];
    const type=['audio/webm','audio/mp4','audio/ogg'].find(m=>MediaRecorder.isTypeSupported(m));
    if(!type) throw Error();
    // 32 kbps is clear for speech and keeps 3 minutes under 1 MB.
    recorder=new MediaRecorder(stream,{mimeType:type,audioBitsPerSecond:32000});
    recorder.ondataavailable=e=>pieces.push(e.data);
    recorder.onerror=()=>{
      recorder.onstop=null;
      finish();busy(false);notify('The recording failed. Try typing your pitch instead.');
    };
    recorder.onstop=()=>{
      const seconds=(performance.now()-started)/1000;
      finish();
      const blob=new Blob(pieces,{type});
      if(!blob.size) {busy(false);return notify('Nothing was recorded, so record again closer to the microphone, or type the pitch.');}
      transcribe(blob,seconds);
    };
    const transcribe=async (blob,seconds)=>{
      offerRetry();
      busy(true,seconds>25?'Transcribing a long recording…':'Transcribing…','record');
      try {
        const res=await api('transcribe',blob,'',seconds);
        $('pitch').value=res.text;
        updateInputs();
        // Dubbing is billed by the minute, so it is offered for recordings of up to a minute.
        keepRecording(seconds<=60?blob:null,res.text);
        notify('Review the transcript and correct any misheard amounts before checking.');
      } catch(e) {
        notify(e.message);
        offerRetry('pitch','Your recording is kept on this page.','Try the recording again',()=>transcribe(blob,seconds));
      }
      finally {busy(false);}
    };
    recorder.start();
    started=performance.now();
    let seconds=180;
    busy(true,'Recording…','record');
    control.disabled=false;
    control.classList.add('recording');
    label.textContent='Stop · 180s';
    counter=setInterval(()=>label.textContent='Stop · '+Math.max(0,--seconds)+'s',1000);
    timer=setTimeout(()=>{if(recorder?.state==='recording') recorder.stop();},180000);
  } catch {
    finish();busy(false);notify('Allow the microphone in your browser settings, or type the pitch instead.');
  }
}
// The agent plays the salesperson. The customer practises asking for each point in writing.
$('practise').onclick=()=>{
  const status=node('p','detailNote','Your voice goes to a Sarvam voice agent that plays the salesperson. It gets the open promises and the lines they were checked against. Use a quiet place. The call ends after 3 minutes.');
  status.setAttribute('role','status');
  const talk=node('div','talk');
  const go=button('Start the practice call','black',async ()=>{
    if(endCall) return endCall();
    // The number changes when the pop-up closes, so a call that is still connecting is dropped.
    const mine=++callNumber;
    let stream, timer, over=false;
    const drop=()=>stream?.getTracks().forEach(t=>t.stop());
    const finished=message=>{
      over=true;clearTimeout(timer);endCall=null;
      go.textContent='Start the practice call';go.disabled=false;
      status.textContent=message||'Call ended. Your real message is ready to send.';
    };
    go.disabled=true;
    status.textContent='Connecting…';
    try {
      stopAudio();
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
      if(mine!==callNumber) return drop();
      const {url}=await api('call',{});
      if(mine!==callNumber) return drop();
      const points=report.filter(x=>x.verdict!=='supported').map((x,i)=>(i+1)+'. Promised: '+x.claim+(x.quote?' | Document: '+x.quote.trim():' | Document: nothing found')).join('\n').slice(0,3000);
      const end=await startCall({url,variables:{open_points:points},stream,on:{
        state:()=>{status.textContent='Connected. Ask the agent to put each point in writing.';},
        said:(who,text)=>{
          const line=node('p',who), words=node('span','',text);
          words.translate=false;
          line.append(node('strong','',who==='user'?'You':'Agent'),words);
          talk.append(line);line.scrollIntoView({block:'nearest'});
        },
        ended:finished
      }});
      if(mine!==callNumber) return end();
      if(over) return;
      endCall=end;
      go.textContent='End call';go.disabled=false;
      timer=setTimeout(end,180000);
    } catch(e) {
      drop();
      if(mine===callNumber) finished(['NotAllowedError','NotFoundError'].includes(e.name)?'Allow the microphone in your browser settings, then start the call again.':e.message);
    }
  });
  modal('Practise this call',status,talk,go);
};
dialog.addEventListener('close',()=>{callNumber++;endCall?.();});
function stopAudio() {
  const player=playback;
  playback=null;
  if (player instanceof HTMLAudioElement) {player.pause();player.removeAttribute('src');}
  else if(player) window.speechSynthesis?.cancel();
  $('speak').querySelector('span').textContent='Listen';
}
$('speak').onclick=async ()=>{
  if(playback) return stopAudio();
  const language=speechLanguage(report.map(x=>x.claim));
  if (!voicedLanguages.includes(language)) return notify('Listen is not available for Assamese yet. Read the report below.');
  const cost=!unverifiedPhoto() && loanStory($('terms').value,language).story;
  const story=cost&&['en-IN','hi-IN','ta-IN'].includes(language)?cost.text+' ':'';
  const text=story+spokenReport(report,language,$('terms').value,2500-story.length);
  if (text.length>2500) return notify('This report is too long to read aloud. Check a shorter pitch.');
  notify();
  const fail=()=>{stopAudio();notify('Audio playback is unavailable. You can still expand each promise to read it.');};
  try {
    if (live) {
      busy(true,'Preparing audio…','speak');
      const data=await api('speak',{text,language});
      const audio=new Audio('data:audio/wav;base64,'+data.audio);
      playback=audio;
      audio.onended=()=>{if(playback===audio)stopAudio();};
      audio.onerror=()=>{if(playback===audio)fail();};
      await audio.play();
    } else {
      const synth=window.speechSynthesis;
      const voice=synth?.getVoices().find(v=>v.localService && v.lang.startsWith(language.slice(0,2)));
      if (!voice) return notify('No local voice is available for this language. Enable Sarvam mode to use Bulbul or read the report below.');
      const utterance=new SpeechSynthesisUtterance(text);
      utterance.voice=voice;
      utterance.lang=language;
      playback=utterance;
      utterance.onend=()=>{if(playback===utterance)stopAudio();};
      utterance.onerror=()=>{if(playback===utterance)fail();};
      synth.speak(utterance);
    }
    $('speak').querySelector('span').textContent='Stop';
  } catch(e) { stopAudio();notify(e.message); }
  finally {busy(false);}
};
let printState=null;
window.addEventListener('beforeprint',()=>{
  if(printState) return;
  printState={filter,charges:$('charges').open,open:[...document.querySelectorAll('.result')].map(e=>e.open)};
  filter='all';render();
  $('charges').open=true;
  document.querySelectorAll('.result, .result details').forEach(e=>e.open=true);
});
window.addEventListener('afterprint',()=>{
  if(!printState)return;
  filter=printState.filter;render();
  $('charges').open=printState.charges;
  document.querySelectorAll('.result').forEach((e,i)=>e.open=printState.open[i]);
  printState=null;
});
$('print').onclick=()=>window.print();
window.addEventListener('pagehide',()=>{
  stopAudio();
  endCall?.();
  if(recorder) {
    recorder.onstop=null;
    recorder.stream.getTracks().forEach(t=>t.stop());
  }
});
window.speechSynthesis?.getVoices();
loadExample('loan');
if(!bundled) {
// The hosted site starts with Sarvam on. Nothing is sent until the visitor selects a button.
  let interacted=false;
  for(const name of ['input','click','change']) {
    document.addEventListener(name,()=>{interacted=true;},{once:true});
  }
  const use=info=>{
    configured=info.configured===true;
    canCall=info.canCall===true;
    if(configured && info.startLive===true && !interacted) {
      setLive(true);
      loadExample('loan');
    }
  };
  status().then(use)
    .catch(()=>awake().then(use))
    .catch(()=>{});
}
