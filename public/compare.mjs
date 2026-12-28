import { limits } from './core.mjs';
import { loanStory } from './loan.mjs';
import { priceOffer, compareOffers } from './offers.mjs';

const fields = ['Loan amount (₹)','Upfront fee (₹)','Monthly EMI (₹)','Months'];
const cash = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const rate = value => (value*100).toFixed(2)+'%';
const metrics = [
  ['Loan amount',c=>cash.format(c.amount)], ['Upfront fee',c=>cash.format(c.fee)],
  ['Monthly EMI',c=>cash.format(c.emi)], ['Months',c=>String(c.months)],
  ['Amount received',c=>cash.format(c.received)], ['Total repaid',c=>cash.format(c.total)],
  ['Cost of borrowing',c=>cash.format(c.cost)], ['Effective annual rate',c=>rate(c.effective)]
];

// Offer editors exist only for the current document. Closing the dialog
// keeps edits in memory; replacing the terms or clearing offers removes them.
export function createComparison({$,node,button,live,readFile}) {
  const dialog = $('comparison'), editors = $('offerEditors'), table = $('comparisonTable');
  let offers = [], request;
  const label = i => 'Offer '+String.fromCharCode(65+i);
  function reset() {
    request?.abort();
    request = null;
    offers = [];
    $('addOffer').disabled = false;
    editors.replaceChildren();
    table.replaceChildren();
    $('comparisonNote').replaceChildren();
  }
  function evaluate(offer) {
    offer.error.textContent = '';
    if (offer.pending || offer.confirm.required && !offer.confirm.checked) return null;
    const inputs = offer.inputs;
    if (inputs.some(input=>input.value==='')) return null;
    if (inputs.some(input=>!input.validity.valid)) {
      offer.error.textContent = 'Enter valid amounts and 1 to 600 whole months.';
      return null;
    }
    try {
      return priceOffer(inputs.map(input=>input.valueAsNumber));
    } catch (error) { offer.error.textContent = error.message; return null; }
  }
  function refresh() {
    const note = $('comparisonNote');
    const values = offers.map(evaluate);
    const names = offers.map(o=>o.name.value.trim() ? o.name.placeholder+' · '+o.name.value.trim() : o.name.placeholder);
    table.replaceChildren();
    note.replaceChildren();
    $('addOffer').hidden = offers.length >= 3;
    const comparison = compareOffers(values,offers.map(offer=>offer.notes));
    if (values.some(c=>!c)) {
      note.textContent = offers.some(o=>o.pending) ? 'Finish or discard the pending import.'
        : offers.some(o=>o.confirm.required && !o.confirm.checked) ? 'Check the imported figures against each original before comparing.'
        : comparison.reason;
      return;
    }
    const {winners=[],differences,lowest,saving,feeSaving,paymentSaving,months,runnerUp} = comparison;
    const results = node('table');
    const row = results.createTHead().insertRow();
    for (const name of ['Loan comparison',...names]) {
      const cell = node('th','',name);
      cell.scope = 'col';
      if (row.cells.length) cell.translate = false;
      row.append(cell);
    }
    const body = results.createTBody();
    function addRow(title, format, emphasize=false) {
      const line = body.insertRow();
      const key = node('th','',title);
      key.scope = 'row';
      line.append(key);
      values.forEach((c,i)=>{
        const cell = line.insertCell();
        cell.textContent = format(c,i);
        if (emphasize && winners.includes(i)) cell.className = 'winner';
      });
    }
    for (const [title,format] of metrics) addRow(title,format,title==='Cost of borrowing');
    if (comparison.reason) {
      note.textContent = comparison.reason;
    } else {
      addRow('Above lowest cost',(_,i)=>cash.format(differences[i]),true);
      note.append(node('span','','Lowest calculated cost'));
      const name = node('strong','',winners.map(i=>names[i]).join(' · ')+'  '+cash.format(lowest));
      name.translate = false;
      note.append(name);
      if (winners.length === 1) {
        const other = node('strong','',names[runnerUp]);
        other.translate = false;
        note.append(node('span','',cash.format(saving)),node('span','','less than'),other);
        const breakdown = node('div','savingMath');
        const sign = paymentSaving<0 ? ' − ' : ' + ';
        breakdown.append(node('span','','Fee difference'),' '+cash.format(feeSaving)+sign,
          node('span','','EMI difference'),' ('+cash.format(Math.abs(paymentSaving))+' × '+months+') = ',
          node('strong','',cash.format(saving)));
        note.append(breakdown);
      }
    }
    table.append(results);
  }

  function add(values=[], sourceLabel='', notes=[]) {
    const index = offers.length;
    const box = node('fieldset','offer');
    const head = node('legend','',label(index));
    const name = node('input');
    name.type = 'text';
    name.maxLength = 42;
    name.placeholder = label(index);
    name.setAttribute('aria-label','Lender name');
    name.autocomplete = 'off';
    name.oninput = refresh;
    box.append(head,name);
    const inputs = [];
    const confirm = node('input');
    confirm.type = 'checkbox';
    confirm.onchange = refresh;
    const grid = node('div','offerFields');
    fields.forEach((title,i)=>{
      const field = node('label','',title), input = node('input');
      input.type = 'number';
      input.step = i===3 ? '1' : '0.01';
      input.min = i===3 ? '1' : i===1 ? '0' : '0.01';
      if (i===3) input.max = '600';
      input.value = values[i] ?? '';
      input.oninput = ()=>{
        if (confirm.required) confirm.checked = false;
        refresh();
      };
      field.append(input);
      inputs.push(input);
      grid.append(field);
    });
    const error = node('p','offerError');
    const origin = node('small','offerOrigin',sourceLabel);
    const warning = node('div','offerWarning');
    const accepted = node('label','confirmAmounts');
    accepted.append(confirm,node('span','','I’ve checked these'));
    accepted.hidden = true;
    const offer = {box,name,inputs,error,confirm,notes,pending:false};
    function showExclusions() {
      warning.replaceChildren();
      const messages = {gst:'GST on the fee is excluded.',other:'Other charges are excluded.',floating:'The rate can change.'};
      for (const note of offer.notes) warning.append(node('span','',messages[note]));
    }
    showExclusions();
    const details = node('details','offerImport');
    const summary = node('summary','','Import terms');
    const text = node('textarea');
    text.rows = 4;
    text.placeholder = 'Paste written terms';
    text.setAttribute('aria-label','Written terms');
    const file = node('input');
    file.type = 'file';
    file.setAttribute('aria-label','Select a document');
    const info = node('p','detailNote');
    const result = node('p','offerError');
    result.setAttribute('role','status');
    const discard = button('Discard import','mini',()=>{
      file.value = text.value = result.textContent = '';
      setPending(false);
      details.open = false;
      summary.focus();
    });
    discard.hidden = true;
    function setPending(pending) {
      offer.pending = pending;
      discard.hidden = !pending;
      refresh();
    }
    const language = node('select');
    language.setAttribute('aria-label','Document language');
    for (const [code,title] of [['en-IN','English'],['hi-IN','Hindi'],['ta-IN','Tamil'],['indic','Other Indian languages']])
      language.add(new Option(title,code));
    const settings = () => {
      language.hidden = !live();
      file.accept = live() ? '.txt,.pdf,.png,.jpg,.jpeg' : '.txt';
      info.textContent = live() ? 'PDF and images go to Sarvam. Redact private details first. Text stays local.' : 'Paste text or load a .txt file locally.';
    };
    settings();
    const load = button('Use these terms','mini',async ()=>{
      if (request) return;
      const mine = request = new AbortController();
      setPending(true);
      const selected = file.files[0];
      result.textContent = selected ? 'Reading document…' : '';
      for (const offer of offers) offer.box.disabled = true;
      $('addOffer').disabled = true;
      try {
        const terms = selected ? (await readFile(selected,language.value,mine)).text : text.value;
        if (mine.signal.aborted) return;
        if (!terms.trim() || terms.length > limits.terms) throw Error('Use 1 to 18,000 characters of written terms.');
        text.value = terms;
        file.value = '';
        const facts = loanStory(terms);
        if (!facts.story) {
          result.textContent = 'Discard the import to keep the current figures, or correct the terms and try again.';
          return;
        }
        inputs.forEach((field,i)=>field.value=facts.story.numbers[i]);
        offer.notes = facts.notes;
        showExclusions();
        confirm.required = true;
        confirm.checked = false;
        accepted.hidden = false;
        origin.textContent = 'Check these figures against the original.';
        result.textContent = '';
        details.open = false;
        setPending(false);
      } catch (err) {
        if (!mine.signal.aborted) result.textContent = err.message;
      } finally {
        if (request===mine) {
          request = null;
          for (const offer of offers) offer.box.disabled = false;
          $('addOffer').disabled = false;
        }
      }
    });
    text.oninput = ()=>{file.value='';result.textContent='';setPending(true);};
    file.onchange = ()=>{result.textContent=file.files[0]?.name || '';setPending(true);};
    details.append(summary,info,text,file,language,load,discard,result);
    box.append(grid,error,origin,warning,accepted,details);
    if (index===2) box.append(button('Remove offer','mini',()=>{
      offers.pop();
      box.remove();
      refresh();
      $('addOffer').focus();
    }));
    editors.append(box);
    offer.settings = settings;
    offers.push(offer);
    refresh();
    return name;
  }
  function open(facts,sample) {
    if (!offers.length) {
      add(facts?.story?.numbers,sample ? 'Fictional sample' : facts?.story ? 'Check these figures against the original.' : '',facts?.notes);
      add(sample ? [100000,500,8800,12] : [],sample ? 'Fictional sample' : '');
    }
    offers.forEach(offer=>offer.settings());
    dialog.showModal();
  }
  $('addOffer').onclick = ()=>{if (offers.length<3) add().focus();};
  $('clearOffers').onclick = ()=>{
    reset();
    add().focus();
    add();
  };
  $('exitCompare').onclick = ()=>dialog.close();
  dialog.onclose = ()=>{
    if (!request) return;
    request.abort();
    request = null;
    $('addOffer').disabled = false;
    for (const offer of offers) {
      offer.box.disabled = false;
      offer.box.querySelector('[role=status]').textContent = '';
    }
  };
  return {open,reset};
}
