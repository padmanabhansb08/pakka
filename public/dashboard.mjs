import { scanCharges, impactFor } from './insights.mjs';
import { labels } from './core.mjs';
import { loanAnnotations } from './verification.mjs';

export function createDashboard({$,node,button,rupees,viewer}) {
  let annotations = [], impacts = new Map();
  const open = line => viewer.open(annotations,line);
  $('viewTerms').onclick = ()=>open();
  function impact(item) {
    const data = impacts.get(item);
    if (!data) return;
    const {key,promised,actual,delta,months,total} = data;
    const block = node('div','impact');
    const value = node('strong','',rupees.format(Math.abs(delta)));
    const description = key === 'fee'
      ? (delta>0 ? 'more in processing fees' : 'less in processing fees')
      : (delta>0 ? 'more per month' : 'less per month');
    block.append(value,node('span','',description));
    const math = node('div');
    math.append(node('span','','Promised'), ' '+rupees.format(promised)+'  →  ',node('span','','Written terms'),' '+rupees.format(actual));
    block.append(math);
    if (total !== null) {
      const duration = node('div');
      duration.append(node('span','','At the same term'), ' · '+months+' × '+rupees.format(Math.abs(delta))+' = '+rupees.format(Math.abs(total)));
      block.append(duration);
    }
    return block;
  }

  function render(terms,pitch,report,facts,scanOnly,needsReview) {
    const overview = $('overview'), charges = $('charges'), list = $('chargeList');
    annotations = [];
    impacts.clear();
    list.replaceChildren();
    overview.replaceChildren();
    charges.hidden = overview.hidden = !report.length && !scanOnly;
    if (charges.hidden) return;
    const rows = scanCharges(terms,scanOnly ? '' : pitch);
    annotations.push(...loanAnnotations(facts));
    for (const row of rows) {
      annotations.push({line:row.line,kind:'charge',label:row.labels.join(' · ')});
    }
    for (const item of report) {
      if (item.line && item.quote) annotations.push({line:item.line,kind:item.verdict,label:labels[item.verdict],claim:item.claim});
      const difference = !needsReview && impactFor(item,facts);
      if (difference) impacts.set(item,difference);
    }
    // Multiple promises may quote one fee. Never sum them or mix a periodic
    // EMI change with a one-off charge.
    const badge = (name, count, cls) => {
      const stat = node('div',cls);
      stat.append(node('strong','',count),node('span','',name));
      overview.append(stat);
    };
    if (scanOnly) {
      overview.append(node('strong','','Document scan'),node('span','','No promises checked'));
    } else {
      const count = verdict => report.filter(item=>item.verdict===verdict).length;
      badge('Contradicted',count('contradicted'),'contradicted');
      badge('Open questions',count('missing')+count('review'),'missing');
      badge('Supported',count('supported'),'supported');
    }
    $('chargeCount').textContent = rows.length;
    if (scanOnly) charges.open = true;
    const hint = rows.length ? 'These clauses may affect your cost. Some apply only in certain situations.'
      : 'No matching clauses found. Check the complete document for other wording.';
    list.append(node('p','scanHint',hint));
    for (const row of rows.sort((a,b)=>Number(b.unmentioned)-Number(a.unmentioned))) {
      const action = button('','chargeRow',()=>open(row.line));
      const heading = node('span','chargeHeading');
      for (const name of row.labels) heading.append(node('strong','',name));
      heading.append(node('span','',row.status));
      if (row.unmentioned) heading.append(node('span','extraTopic','No matching pitch keyword'));
      const quote = node('span','chargeText',row.quote);
      quote.translate = false;
      action.append(heading,quote,node('span','chargeLink','L'+row.line+' ↗'));
      const fee = facts?.found.fee;
      if (!needsReview && fee?.line===row.line && fee.percent != null && facts.found.principal &&
          !facts.unclear.some(field=>['principal','fee'].includes(field.name))) {
        const amount = node('span','feeMath');
        amount.append(fee.percent+'% × '+rupees.format(facts.found.principal.value)+' = '+rupees.format(fee.uncapped));
        if (fee.cap != null) amount.append(' · ',node('span','','Fee cap'),' '+rupees.format(fee.cap));
        amount.append(' · ',node('strong','','Processing fee'),' '+rupees.format(fee.value));
        action.append(amount);
      }
      list.append(action);
    }
    list.append(node('p','scanHint','Keyword scan in English, Hindi and Tamil. Verify each clause before relying on it.'));
  }
  return {render,impact,open};
}
