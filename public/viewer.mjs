import { linesOf } from './core.mjs';

// Use a local canvas and a local worker. No file URL, text or preview is sent
// to a PDF viewer service. The offline demo can always use the text pane.
export function createViewer({$,node,inspect}) {
  const dialog = $('reader'), original = $('original'), lines = $('documentLines');
  const picker = $('readerPage');
  let source, pages, matches, selected, generation = 0, pdfTask, pdf, rendering;
  const setSource = next => { source = next; };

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
    original.hidden = !source;
    if (!source) return;
    original.textContent = 'Loading page…';
    try {
      const canvas = await draw(page.number,epoch);
      if (!canvas || epoch !== generation) return;
      const paper = node('div','paper');
      paper.append(canvas);
      original.replaceChildren(paper);
      if (source.text !== $('terms').value) return;
      const regions = source.regions.filter(region => region.page === page.number);
      for (const {box,start,end} of regions) {
        const hits = page.rows.filter(row => row.line >= start && row.line <= end && row.kind);
        if (!hits.length) continue;
        const mark = node('button','region ' + hits[0].kind);
        mark.setAttribute('aria-label',hits[0].text);
        mark.translate = false;
        const [left,top,right,bottom] = box;
        Object.assign(mark.style,{ left:left*100+'%', top:top*100+'%', width:(right-left)*100+'%', height:(bottom-top)*100+'%' });
        mark.dataset.start = start;
        mark.dataset.end = end;
        mark.onclick = () => {
          const i = hits.findIndex(row => row.line === selected?.line);
          select(hits[(i+1)%hits.length]);
        };
        paper.append(mark);
      }
      highlight();
    } catch {
      if (epoch === generation) original.textContent = 'Preview unavailable. Compare the highlighted text with your original file.';
    }
  }
  function highlight() {
    for (const mark of original.querySelectorAll('.region')) {
      const active = selected?.line >= Number(mark.dataset.start) && selected?.line <= Number(mark.dataset.end);
      mark.classList.toggle('active',active);
      if (active) mark.scrollIntoView({block:'nearest'});
    }
  }
  function select(row) {
    if (!row) return;
    selected = row;
    if (picker.value !== String(row.page)) showPage(row.page);
    const index = matches.indexOf(row);
    $('position').textContent = index < 0 ? 'L' + row.line : (index+1) + ' / ' + matches.length;
    $('readerNote').replaceChildren();
    for (const annotation of row.notes) {
      if (annotation.claim) $('readerNote').append(node('strong','claim',annotation.claim));
      $('readerNote').append(node('span','',annotation.label));
    }
    if (!row.notes.length) $('readerNote').append(node('span','','Written terms'));
    if (source && source.text !== $('terms').value)
      $('readerNote').append(node('span','','Text edited. Original highlights are unavailable.'));
    else if (source && !source.regions.some(box => row.line >= box.start && row.line <= box.end))
      $('readerNote').append(node('span','','No original coordinates for this line.'));
    lines.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const active = lines.querySelector('[data-line="'+row.line+'"]');
    active?.setAttribute('aria-current','true');
    active?.scrollIntoView({block:'nearest'});
    highlight();
  }
  function showPage(index) {
    const page = pages[index];
    picker.value = String(index);
    lines.replaceChildren();
    for (const row of page.rows) {
      const line = node('button','readerLine '+(row.kind || ''));
      line.translate = false;
      line.dataset.line = row.line;
      line.append(node('span','','L'+row.line),node('span','',row.text));
      line.onclick = () => select(row);
      lines.append(line);
    }
    preview(page,++generation);
  }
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
    select(page.rows.find(row=>row.kind) || page.rows[0]);
  };
  $('exitReader').onclick = () => dialog.close();
  $('editLine').onclick = () => {
    const line = selected.line;
    dialog.close();
    inspect(line);
  };
  dialog.onclose = () => {
    ++generation;
    rendering?.cancel();
    pdfTask?.destroy().catch(()=>{});
    pdfTask = pdf = rendering = selected = pages = matches = null;
    lines.replaceChildren();
    original.replaceChildren();
    $('readerNote').replaceChildren();
  };
  function open(annotations, target) {
    // A table row can support multiple promises, a cost input and a fee alert.
    const byLine = new Map();
    for (const annotation of annotations) {
      if (!byLine.has(annotation.line)) byLine.set(annotation.line,[]);
      const notes = byLine.get(annotation.line);
      if (!notes.some(n=>n.label===annotation.label && n.claim===annotation.claim)) notes.push(annotation);
    }
    pages = [];
    let current;
    for (const row of linesOf($('terms').value)) {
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
    if (!pages.length) return;
    picker.replaceChildren();
    pages.forEach((page,index)=>{
      picker.add(new Option('Page '+page.number,String(index)));
      page.rows.forEach(row=>row.page=index);
    });
    matches = pages.flatMap(page=>page.rows.filter(row=>row.kind));
    $('prevMatch').disabled = $('nextMatch').disabled = !matches.length;
    picker.selectedIndex = -1;
    dialog.showModal();
    select(pages.flatMap(page=>page.rows).find(row=>row.line===target) || matches[0] || pages[0].rows[0]);
  }
  return {setSource,open};
}
