// An OCR result can supply calculator inputs even when none of the
// salesperson's promises mention them. Bind approval to this document only.
const labels = {
  principal:'Loan amount', fee:'Processing fee', payment:'Monthly EMI', months:'Months'
};

export function loanAnnotations(facts) {
  if (!facts) return [];
  const amounts = Object.entries(facts.found).map(([name,field])=>({
    line:field.line, kind:'amount', label:labels[name]
  }));
  const conflicts = facts.unclear.flatMap(({name,lines})=>
    lines.map(line=>({line, kind:'review', label:labels[name]})));
  return [...conflicts,...amounts];
}

// The scan and offer import should point to the same lines when a loan
// cannot be priced. Missing values have no source to link to.
export function loanIssues(facts,open,{node,button}) {
  const issues = node('div','loanIssues');
  if (facts.problem) issues.append(node('span','',facts.problem));
  for (const [key,label] of Object.entries(labels)) {
    const conflict = facts.unclear.find(field=>field.name===key);
    if (!conflict && !facts.missing.includes(key)) continue;
    const row = node('div');
    row.append(node('strong','',label),node('span','',conflict ? 'Needs review' : 'Couldn’t identify'));
    for (const line of conflict?.lines || []) {
      row.append(button('L'+line+' ↗','issueLine',()=>open(line)));
    }
    issues.append(row);
  }
  return issues;
}

export function createVerification({node,button,rupees,open}) {
  let scanned = false, confirmed = false, checks = [];
  function reset(fromFile=false) {
    scanned = fromFile;
    confirmed = false;
    checks = [];
  }
  function edited() {
    reset(scanned);
  }
  function record(figures) {
    if (!scanned) return;
    checks = Array.isArray(figures) ? figures : [];
    confirmed = false;
  }
  function status(name,field) {
    const results = checks.filter(check=>check?.name===name && check.line===field.line);
    if (results.some(check=>check.status==='mismatch')) return 'mismatch';
    return results.length===1 && results[0].status==='matched' ? 'matched' : 'unchecked';
  }
  function pending(facts) {
    return scanned && !confirmed && Object.entries(facts?.found || {}).some(([name,field])=>status(name,field)!=='matched');
  }
  function draw(box,facts,finish) {
    box.append(node('p','','Compare the highlighted amounts with your original. Correct any errors before confirming.'));
    const list = node('div','verifyFields');
    for (const [name,field] of Object.entries(facts.found)) {
      const row = button('','verifyRow',()=>open(field.line));
      const value = name==='months' ? String(field.value) : rupees.format(field.value);
      const check = status(name,field);
      const state = check==='matched' ? 'Photo match' : check==='mismatch' ? 'Possible misread' : 'Check original';
      row.append(node('span','',labels[name]),node('strong','',value),node('small','',state),'L'+field.line+' ↗');
      list.append(row);
    }
    box.append(list,button('I’ve checked these','black',()=>{
      confirmed = true;
      finish();
    }));
  }
  return {reset,edited,record,pending,draw};
}
