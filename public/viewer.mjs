import { linesOf } from './core.mjs';

// Select the cited line even if the same wording occurs elsewhere.
export function focusLine(field, number) {
  const lines = field.value.split('\n');
  const line = lines[number-1];
  if (!line || field.disabled) return false;
  const start = field.value.length - lines.slice(number-1).join('\n').length;
  field.focus({preventScroll:true});
  field.setSelectionRange(start,start + line.length);
  field.scrollIntoView({block:'center'});
  return true;
}

// Keep an original for small transcription corrections, never a replacement.
export function sharesContext(before,after) {
  let start=0, end=0;
  const size=Math.min(before.length,after.length);
  while (start<size && before[start]===after[start]) start++;
  while (end<size-start && before.at(-end-1)===after.at(-end-1)) end++;
  return start+end>=Math.max(before.length,after.length)*0.7;
}

// Use a local canvas and a local worker. No file URL, text or preview is sent
// to a PDF viewer service. The offline demo can always use the text pane.
export function createViewer({$,node,inspect}) {
  const dialog = $('reader'), original = $('original'), lines = $('documentLines');
  const picker = $('readerPage'), search = $('findLine'), zoom = $('readerZoom');
  const rendered = new Map();
  let attached, source, text, edit, pages, rows, matches, selected, displayed, generation = 0;
  let pdfTask, pdf, rendering, query;
  const setSource = next => { attached = next; };
  const currentDocument = () => ({source:attached, text:$('terms').value});

  async function draw(number, epoch) {
    if (source.file.type.startsWith('image/')) {
      const image = await createImageBitmap(source.file);
      try {
        if (epoch !== generation) return;
        const scale = Math.min(1, 2100 / Math.max(image.width,image.height));
        const canvas = node('canvas');
        canvas.width = Math.max(1,Math.round(image.width * scale));
        canvas.height = Math.max(1,Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        return canvas;
      } finally { image.close(); }
    }
    if (typeof offlineOnly !== 'undefined') return;
    if (!pdf) {
      const file = source.file;
      const lib = await import('./pdf.mjs');
      lib.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.mjs',location.href).href;
      const data = await file.arrayBuffer();
      if (epoch !== generation) return;
      pdfTask = lib.getDocument({data, useWasm:false, isEvalSupported:false});
      pdf = pdfTask.promise;
    }
    const page = await (await pdf).getPage(number);
    if (epoch !== generation) return;
    const size = page.getViewport({scale:1});
    const viewport = page.getViewport({scale:2100 / Math.max(size.width,size.height)});
    const canvas = node('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    rendering = page.render({canvas, viewport});
    await rendering.promise;
    return canvas;
  }

  async function preview(page, epoch) {
    rendering?.cancel();
    rendering = null;
    original.replaceChildren();
    original.scrollTo(0,0);
    original.hidden = !source;
    zoom.hidden = !source;
    if (!source) return;
    original.textContent = 'Loading page…';
    try {
      const canvas = await draw(page.number,epoch);
      if (!canvas || epoch !== generation) return;
      const paper = node('div','paper');
      paper.append(canvas);
      original.replaceChildren(paper);
      if (source.text !== text) return;
      const regions = source.regions.filter(region => region.page === page.number);
      const byLine = new Map(page.rows.map(row=>[row.line,row]));
      for (const {box,start,end} of regions) {
        const hits = [];
        for (let n=start; n<=end && n<=page.rows.at(-1).line; n++) {
          if (byLine.has(n)) hits.push(byLine.get(n));
        }
        if (!hits.length) continue;
        const mark = node('button','region');
        mark.rows = hits;
        mark.setAttribute('aria-label',hits[0].text);
        mark.translate = false;
        const [left,top,right,bottom] = box;
        Object.assign(mark.style,{ left:left*100+'%', top:top*100+'%', width:(right-left)*100+'%', height:(bottom-top)*100+'%' });
        mark.onclick = () => {
          const visible = hits.filter(isMatch);
          const targets = visible.length ? visible : hits;
          select(targets[(targets.indexOf(selected)+1)%targets.length]);
        };
        paper.append(mark);
      }
      highlight();
    } catch {
      if (epoch === generation) {
        zoom.hidden = true;
        original.textContent = 'Preview unavailable. Compare the highlighted text with your original file.';
      }
    }
  }
  function highlight() {
    for (const mark of original.querySelectorAll('.region')) {
      const active = mark.rows.includes(selected);
      const first = active ? selected : mark.rows.find(isMatch);
      mark.hidden = !first;
      if (!first) continue;
      mark.className = 'region ' + (first.kind || 'charge');
      mark.setAttribute('aria-label',first.text);
      mark.classList.toggle('active',active);
      if (active) mark.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  function select(row) {
    if (!row) return;
    selected = row;
    // A native select updates its value before firing change. Track what is
    // actually on screen separately from the page requested by the user.
    if (displayed !== row.page) showPage(row.page);
    const index = matches.indexOf(row);
    $('position').textContent = query && !matches.length ? 'No matches' :
      index < 0 ? 'L' + row.line : (index+1) + ' / ' + matches.length;
    $('readerNote').replaceChildren();
    for (const annotation of row.notes) {
      if (annotation.claim) $('readerNote').append(node('strong','claim',annotation.claim));
      $('readerNote').append(node('span','',annotation.label));
    }
    if (!row.notes.length) $('readerNote').append(node('span','','Written terms'));
    if (source && source.text !== text)
      $('readerNote').append(node('span','','Text edited. Original highlights are unavailable.'));
    else if (source && !source.regions.some(box => box.page === pages[row.page].number && row.line >= box.start && row.line <= box.end))
      $('readerNote').append(node('span','','No original coordinates for this line.'));
    lines.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const active = rendered.get(row);
    active?.setAttribute('aria-current','true');
    active?.scrollIntoView({block:'nearest'});
    highlight();
  }
  function paintText(row,content) {
    content.replaceChildren();
    let start = 0;
    if (row.hit) for (const match of row.text.matchAll(query)) {
      content.append(row.text.slice(start,match.index),node('mark','',match[0]));
      start = match.index + match[0].length;
    }
    content.append(row.text.slice(start));
  }
  function paintLines(page) {
    rendered.clear();
    const fragment = document.createDocumentFragment();
    for (const row of page.rows) {
      const line = node('button','readerLine '+(row.kind || ''));
      line.translate = false;
      line.dataset.line = row.line;
      const content = node('span');
      paintText(row,content);
      line.append(node('span','','L'+row.line),content);
      line.onclick = () => select(row);
      rendered.set(row,line);
      fragment.append(line);
    }
    lines.replaceChildren(fragment);
  }
  function showPage(index) {
    displayed = index;
    const page = pages[index];
    picker.value = String(index);
    paintLines(page);
    preview(page,++generation);
  }
  const isMatch = row => query ? row.hit : !!row.kind;
  function findMatches() {
    // The query is literal, including punctuation in currency amounts.
    const value = search.value.trim();
    // A paste longer than the document cannot match. Avoid compiling it.
    const literal = value.length > text.length ? '(?!)' : value.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&');
    query = literal ? new RegExp(literal,'giu') : null;
    // Only refresh visible lines gaining, changing or losing a highlight.
    for (const row of rows) {
      const previous = row.hit;
      row.hit = query && row.text.search(query)>=0;
      if ((previous || row.hit) && rendered.has(row)) paintText(row,rendered.get(row).lastElementChild);
    }
    matches = rows.filter(isMatch);
    $('prevMatch').disabled = $('nextMatch').disabled = !matches.length;
  }
  search.oninput = ()=>{
    findMatches();
    const next = matches.includes(selected) ? selected : matches[0] || selected;
    select(next);
  };
  search.onkeydown = event=>{
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    if (matches.length) navigate(event.shiftKey ? -1 : 1);
  };
  zoom.onchange = ()=>{
    original.style.setProperty('--zoom',zoom.value);
    highlight();
  };
  function navigate(delta) {
    const index = matches.indexOf(selected);
    if (index >= 0) select(matches[(index + delta + matches.length) % matches.length]);
    else select(delta > 0 ? matches.find(m=>m.line>selected.line) || matches[0]
      : matches.findLast(m=>m.line<selected.line) || matches.at(-1));
  }
  $('prevMatch').onclick = () => navigate(-1);
  $('nextMatch').onclick = () => navigate(1);
  picker.onchange = () => {
    const page = pages[Number(picker.value)];
    select(page.rows.find(isMatch) || page.rows[0]);
  };
  $('exitReader').onclick = () => dialog.close();
  $('editLine').onclick = () => {
    const line = selected.line;
    dialog.close();
    edit(line);
  };
  function release() {
    ++generation;
    rendering?.cancel();
    pdfTask?.destroy().catch(()=>{});
    pdfTask = pdf = rendering = selected = pages = matches = rows = displayed = null;
    text = source = query = edit = null;
    rendered.clear();
    search.value = '';
    lines.replaceChildren();
    original.replaceChildren();
    $('readerNote').replaceChildren();
  }
  dialog.onclose = () => { if (!dialog.open) release(); };
  function open(annotations, target, context = currentDocument()) {
    // A queued close event may still belong to the previous document.
    if (pages) release();
    ({source,text,edit=inspect} = context);
    zoom.value = '1';
    original.style.removeProperty('--zoom');
    search.value = '';
    // A table row can support multiple promises, a cost input and a fee alert.
    const byLine = new Map();
    for (const annotation of annotations) {
      if (!byLine.has(annotation.line)) byLine.set(annotation.line,[]);
      const notes = byLine.get(annotation.line);
      if (!notes.some(n=>n.label===annotation.label && n.claim===annotation.claim)) notes.push(annotation);
    }
    pages = [];
    let current;
    for (const row of linesOf(text)) {
      const marker = /^\[Page (\d+)\]$/.exec(row.text);
      if (marker || !current) {
        current = {number:marker ? Number(marker[1]) : 1,rows:[]};
        pages.push(current);
      }
      if (!marker) {
        const notes = byLine.get(row.line) || [];
        const kind = ['contradicted','review','supported','charge','amount'].find(k=>notes.some(n=>n.kind===k));
        current.rows.push({...row,notes,kind});
      }
    }
    pages = pages.filter(page=>page.rows.length);
    if (!pages.length) return release();
    picker.replaceChildren();
    pages.forEach((page,index)=>{
      picker.add(new Option('Page '+page.number,String(index)));
      page.rows.forEach(row=>row.page=index);
    });
    rows = pages.flatMap(page=>page.rows);
    findMatches();
    picker.selectedIndex = -1;
    dialog.showModal();
    select(rows.find(row=>row.line===target) || matches[0] || rows[0]);
  }
  return {setSource,currentDocument,open};
}
