import { linesOf } from './core.mjs';
import { percentagePaise, plain, read } from '../amounts.mjs';

// A match is a reason to read a clause, never proof that a fee is payable.
// Keep the original line number even when there are blank lines or identical fees.
const topics = [
  ['Processing fee', /process(?:ing)?[\s-]*(?:fee|charge)|(?:प्रोसेसिंग|प्रसंस्करण|प्रक्रिया)\s*(?:फीस|फ़ीस|शुल्क|चार्ज)|செயலாக்க(?:க்)?\s*கட்டண/u],
  ['Administration', /(?:admin(?:istrati(?:on|ve))?|documentation|valuation|legal|convenience|application|file|service|maintenance|login|platform|handling|inspection|disbursement)[\s-]*(?:fees?|charges?|costs?)|stamp duty|प्रशासनिक शुल्क|நிர்வாகக் கட்டண/u],
  ['Tax', /\b(?:gst|cgst|sgst|igst|tax(?:es)?)\b|जीएसटी|ஜிஎஸ்டி/u],
  ['Early repayment', /foreclos|pre[\s-]?(?:pay|clos)|part[\s-]?payment|early (?:closure|repayment|settlement)|समय से पहले|पूर्व भुगतान|முன்கூட்டியே கடனை/u],
  ['Late payment', /late (?:payment|fee|charge)|overdue|bounce|missed payment|penal(?:ty|ties| interest| charge)|default charge|जुर्माना|विलंब|देरी|தாமத|அபராத/u],
  ['Insurance', /insurance|premium|बीमा|प्रीमियम|காப்பீட|பிரீமியம்/u],
  ['Renewal', /auto[\s-]?renew|automatically renew|renewal (?:fee|charge)|स्वतः नवीनीकरण|தானியங்கி புதுப்பி/u],
  ['Variable rate', /floating|variable (?:interest|rate)|repo rate|rate reset|step[\s-]?up|फ्लोटिंग|மாறும் வட்டி/u],
  ['Lock-in', /lock[\s-]?in|withdrawals? (?:are )?(?:allowed )?only after|लॉक[\s-]?इन|லாக்[\s-]?இன்/u],
  ['Cancellation', /cancel(?:lation)?|surrender (?:fee|charge|value)|termination (?:fee|charge)|रद्द|ரத்து/u],
  ['Irregular payment', /balloon|bullet payment|advance (?:emi|instal)|pre[\s-]?emi|broken[\s-]?period|अग्रिम किस्त|முன்பண/u]
];
const otherFee = /\b(?:fees?|charges?|surcharges?)\b|शुल्क|கட்டண/u;
const conditional = /\b(?:if|unless|after|before|only|until|may|when|subject to|up to|minimum|maximum|whichever|per|each|every|depending|from year|or)\b|यदि|अगर|तक|அல்லது|வரை/u;
const waived = /^(?:no|nil|zero)\s+(?:(?:processing|admin|administrative|documentation|late payment|foreclosure|prepayment|cancellation)\s+)?(?:fees?|charges?)$|(?:fees?|charges?)\s*(?:[:|=-]|is|are)?\s*(?:nil|zero|waived|₹\s*0(?:\.00)?)$|(?:शुल्क|फीस|फ़ीस)\s*(?:शून्य|नहीं है)$|கட்டணம் கிடையாது$/u;
const strip = text => plain(text).trim().replace(/^\d+(?:\.\d+)*[.)]?\s+/,'').replace(/[.!।]+$/u,'').trim();

export function scanCharges(terms, pitch = '') {
  const spoken = plain(pitch);
  const rows = [];
  for (const {line,text} of linesOf(terms)) {
    const body = strip(text);
    const matches = topics.filter(([,pattern]) => pattern.test(body));
    if (!matches.length && otherFee.test(body)) matches.push(['Other fee',otherFee]);
    if (!matches.length) continue;
    const labels = matches.map(([label]) => label);
    const status = conditional.test(body) || /\bcap(?:ped)?\b/u.test(body) ? 'Check conditions'
      : matches.length === 1 && waived.test(body) ? 'Waiver stated' : 'Check terms';
    const unmentioned = !!pitch.trim() && matches.some(([,pattern]) => !pattern.test(spoken));
    rows.push({line, quote:text, labels, status, unmentioned});
  }
  return rows;
}

// Only calculate a difference when the pitch names one unambiguous amount,
// the document reader linked the same field to this citation, and the
// verdict is a contradiction. Don't add a processing fee to the total twice.
const zeroFee = /^(?:(?:there['’]s|there is|you pay|we charge) )?(?:no|zero) processing (?:fees?|charges?)$|^(?:the )?processing (?:fee|charge) (?:is )?(?:zero|nil|waived)$|^प्रोसेसिंग (?:फीस|फ़ीस|शुल्क) नहीं(?: है)?$|^செயலாக்கக் கட்டணம் கிடையாது$/u;
const statedFee = /^(?:(?:the|your) )?processing (?:fee|charge)\s*(?:is|of|:)?\s*(?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d{1,2})?\s*(?:%|percent)?$/u;
const statedEMI = /^(?:(?:the|your|my) )?(?:emi|monthly payment|ईएमआई|किस्त|தவணை)\s*(?:is|of|:)?\s*(?:₹|rs\.?|inr)?\s*\d[\d,]*(?:\.\d{1,2})?$/u;
const paise = value => Math.round(value * 100);
export function impactFor(item, facts) {
  if (!facts || item.verdict !== 'contradicted' || !item.quote || item.photoUnchecked || item.reason) return null;
  const text = strip(item.claim), free = zeroFee.test(text);
  const key = free || statedFee.test(text) ? 'fee' : statedEMI.test(text) ? 'payment' : null;
  const actual = facts.found[key];
  if (!actual || actual.line !== item.line || actual.quote !== item.quote.trim() ||
      facts.unclear.some(f => f.name === key || f.name === 'principal') ||
      conditional.test(strip(item.quote)) && key === 'fee') return null;
  let promised = 0;
  if (!free) {
    const figures = read(text).amounts;
    if (figures.length !== 1 || !Number.isFinite(figures[0].value) || figures[0].sign < 0) return null;
    const {unit,value} = figures[0];
    if (unit === '%') {
      if (key !== 'fee' || !facts.found.principal) return null;
      promised = percentagePaise(facts.found.principal.value,value);
    } else {
      if (!unit && (key !== 'payment' || /%|percent/.test(text))) return null;
      promised = paise(value);
    }
  }
  const delta = paise(actual.value) - promised;
  if (!delta || !Number.isSafeInteger(delta)) return null;
  const months = key === 'payment' && facts.story && !facts.notes.includes('floating') ? facts.found.months.value : null;
  return { key, delta:delta / 100, promised:promised / 100, actual:actual.value, months,
    total:months && Number.isSafeInteger(months * delta) ? delta * months / 100 : null };
}
