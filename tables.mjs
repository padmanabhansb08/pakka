// Document AI returns each table as an HTML string. Turn it into plain lines, one
// per row, so every row can be numbered, read and cited separately.
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
// A superscript or subscript, up to its closing tag or the end of the cell.
const MARKER = /(?:<su[bp]\b[^>]*>\s*)+((?:(?!<\/?(?:su[bp]|t[dhr]|table)\b)[\s\S])*)(?:(?:<\/su[bp]>)+|(?=<\/?(?:t[dhr]|table)\b)|$)/gi;
const INLINE = new Set(['a','b','em','font','i','mark','small','span','strong','sub','sup','u']);
const ENTITIES = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', ndash:'–', mdash:'—', lsquo:'‘', rsquo:'’', ldquo:'“', rdquo:'”', times:'×', bull:'•', hellip:'…' };

function decode(text) {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (all, dec, hex, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}
const clean = text => decode(text).replace(/\s+/g, ' ').trim();
function span(attrs, name) {
  const n = Number(new RegExp('\\b' + name + '\\s*=\\s*["\']?\\s*(\\d+)', 'i').exec(attrs)?.[1] ?? 1);
  return Math.min(Math.max(n, 1), 200);
}

export function tableText(text) {
  if (!/<table\b/i.test(text)) return text;
  // Keep footnote markers apart from the amount they follow: ₹2,000 [1], not ₹2,0001.
  const html = text.replace(MARKER, (all, inner) => {
    const note = clean(inner.replace(TAG, ''));
    if (/^(?:st|nd|rd|th)$/i.test(note)) return note;
    const marks = note.split(/[\s,()[\]]+/).filter(Boolean);
    return (marks.every(m => /^(?:\d+|[a-z]|[*†‡§¶#]+)$/i.test(m)) ? marks : [note]).map(m => ' [' + m + ']').join('');
  });
  const lines = [];
  let depth = 0, row = null, cell = null, loose = '', held = [];

  const flush = () => {
    const line = depth ? clean(loose) : loose.trim();
    if (line) lines.push(line);
    loose = '';
  };
  const endCell = () => {
    if (cell) row.push({ ...cell, text: clean(cell.text) });
    cell = null;
  };
  const endRow = () => {
    endCell();
    if (!row) return;
    const out = [];
    let col = 0;
    // A merged cell applies to every row it covers, so repeat its text there.
    const carry = () => {
      while (held[col]?.rows > 0) {
        if (held[col].text !== null) out.push(held[col].text);
        held[col++].rows--;
      }
    };
    for (const { text, rows, cols } of row) {
      carry();
      out.push(text);
      for (let i = 0; i < cols; i++) held[col++] = { text: i ? null : text, rows: rows - 1 };
    }
    for (; col < held.length; col++) carry();
    if (row.some(c => c.text)) lines.push(out.join(' | ').replace(/ {2,}/g, ' ').trim());
    row = null;
  };
  const add = s => { if (cell) cell.text += s; else loose += s; };

  let last = 0;
  for (const match of html.matchAll(TAG)) {
    add(html.slice(last, match.index));
    last = match.index + match[0].length;
    const [raw, close, tag = '', attrs = ''] = match;
    const name = tag.toLowerCase();
    if (name === 'table') {
      if (!close) {
        if (!depth) { flush(); held = []; } else add(' ');
        depth++;
      } else if (depth === 1) { endRow(); flush(); depth = 0; }
      else if (depth) { depth--; add(' '); }
    } else if (!depth) add(raw);
    else if (depth === 1 && name === 'tr') {
      endRow();
      flush();
      if (!close) row = [];
    } else if (depth === 1 && (name === 'td' || name === 'th')) {
      endCell();
      if (!close) {
        flush();
        row ??= [];
        cell = { text: '', rows: span(attrs, 'rowspan'), cols: span(attrs, 'colspan') };
      }
    } else if (!INLINE.has(name)) add(' ');
  }
  add(html.slice(last));
  endRow();
  flush();
  return lines.join('\n');
}
