// Finds the four figures the loan calculator needs in the written terms, and states the real
// cost in one sentence. No model is involved. Every figure keeps the line it came from, and
// a figure that is missing, conditional or stated two ways is reported, never guessed.
import { percentagePaise, read, plain } from '../amounts.mjs';
import { linesOf, loanCost } from './core.mjs';

// Charges for something going wrong or ending early are not part of the normal repayment.
const aside = /late|overdue|bounc|missed|default|penal|foreclos|prepa|pre-pay|part.?payment|outstanding|cancel|swap|जुर्माना|विलंब|देरी|समय से पहले|बकाया|தாமத|அபராத|முன்கூட்டியே கடனை|நிலுவை/u;
const fields = {
  principal: /(?:loan|sanction(?:ed)?|principal|financed?)\s*(?:loan\s*)?amount|amount\s*(?:of\s*loan|sanctioned|financed)|(?:लोन|ऋण|कर्ज|क़र्ज़)\s*(?:की\s*)?(?:राशि|रकम)|கடன்\s*தொகை/u,
  fee: /process(?:ing)?\s*(?:fees?|charges?)|(?:प्रोसेसिंग|प्रक्रिया|प्रसंस्करण)\s*(?:फीस|फ़ीस|शुल्क|चार्ज)|செயலாக்க(?:க்)?\s*கட்டண/u,
  payment: /(?<![a-z])e[mp]is?(?![a-z])|instal?lments?|monthly\s*(?:re)?payment|किस्त|किश्त|ईएमआई|தவணை/u,
  months: /tenure|tenor|repayment\s*(?:period|term)|loan\s*(?:period|term)|instal?lments?|(?<![a-z])e[mp]is?(?![a-z])|अवधि|किस्त|किश्त|கடன்\s*காலம்|தவணை/u
};
// "A fee of ₹2,000 is deducted from the loan amount" names the loan amount without stating it.
// It does state it when an amount follows, as in "from the loan amount of ₹1,00,000".
const takenFrom = /(?<![a-z])(?:from|against|out\s+of)\s+(?:(?:the|your|this)\s+)?(?:(?:sanctioned|approved|disbursed)\s+)?(?:loan|sanction(?:ed)?|principal|financed?)\s*(?:loan\s*)?amount(?!\s*(?:(?:of|is)\s*|[=(]\s*)?(?:₹|rs\.?|inr|rupees|\d))|(?:लोन|ऋण|कर्ज|क़र्ज़)\s*(?:की\s*)?(?:राशि|रकम)\s*(?:में\s*)?से(?![\p{L}\p{M}])|கடன்\s*தொகையில(?:ி|்\s*இ)ருந்து/gu;
// "Your loan of ₹1,00,000 is repayable in 12 EMIs" states the loan amount. It counts only when
// the repayment follows at once, and never for an old, existing or top-up loan.
const loanOf = /(?<!(?:old|previous|earlier|existing|current|another|other|second|up)\s)(?<![a-z])loan\s+of(?=\s*(?:₹|rs\.?|inr)\s*\d+(?:,\d+)*(?:\.\d+)?(?:\s*(?:lakhs?|lacs?))?\s+(?:(?:is|will\s+be|shall\s+be)\s+)?(?:repayable|repaid|to\s+be\s+repaid)\s+(?:in|over|through)\s)/u;
// "Total interest paid through EMIs: ₹12,000" is not the EMI. "Total 12 instalments" is a count.
const totalled = /(?:(?<![a-z])(?:total|sum|aggregate|interest\s+(?:paid|payable|component))(?![a-z])|कुल|மொத்த)[^\d₹;।.,:|]*?(?:(?<![a-z])(?:e[mp]is?|instal?lments?)(?![a-z])|किस्त|किश्त|தவணை)/u;
const otherCharge = /(?:document(?:ation)?|login|stamp|insurance|valuation|legal|administrative|admin|convenience|application|file)\s*(?:\w+\s*)?(?:fees?|charges?|premium|duty)|insurance\s*(?:of|[:|=–-])\s*(?:₹|rs\.?|inr)/u;
const COUNT = /(?<![\p{L}\p{N}.,₹])(\d{1,3})\s*(?:equal\s*|equated\s*)?(?:monthly\s*)?(?:instal|emis?(?![a-z])|मासिक\s*किस्त|किस्त|किश्त|தவணை|மாதத்\s*தவணை)|[x×]\s*(\d{1,3})(?!\s*[%\d.,])|(?:number|no\.?)\s*of\s*(?:instal?lments|e[mp]is)\s*[:|=-]?\s*(\d{1,3})(?![\d.,])/u;
// "Nil" must be the whole answer. "Will not be waived" and "वापस नहीं होगा" are not free.
const nil = /(?:^\s*(?:no|zero|nil)\s+process\p{L}*\s+(?:fees?|charges?)|(?:[:|=–-]|\bis|\bare)\s*(?:nil|zero|waived|शून्य)|(?:शुल्क|फीस|फ़ीस|चार्ज)\s+(?:शून्य|नहीं)(?:\s+है)?|(?:கிடையாது|இல்லை))\s*[.।]?\s*$/u;
// A figure with a condition, a choice or a range is not the figure for this loan.
const conditional = /(?<![\p{L}\p{M}])(?:if|unless|else|otherwise|or|whichever|higher|lower|minimum|maximum|min|max|up\s*to|between|existing|select(?:ed)?|new customers?|only for|revis\p{L}*|example|e\.g|illustrat\p{L}*|holiday|moratorium|may|subject to|starting|onwards|अगर|यदि|या|अधिकतम|न्यूनतम|उदाहरण|அல்லது|அதிகபட்ச\p{L}*|குறைந்தபட்ச\p{L}*|உதாரண\p{L}*)(?![\p{L}\p{M}])|\d\s*(?:to|-|–|से)\s*\d+\s*(?:months?|years?|महीन|माह|साल)/u;
// The calculator assumes one payment a month.
const after = String.raw`(?:₹|rs\.?|inr)\s*\d[\d,]*(?:\.\d+)?\s*(?:\/-\s*)?`;
const notMonthly = /(?<![a-z])(?:weekly|fortnight\p{L}*|bi-?weekly|quarterly|half[\s-]?yearly|yearly|annually|daily|bullet|(?:per|a|every|each)\s+(?:\d+\s+)?(?:weeks?|fortnights?|quarters?|days?))(?![a-z])|साप्ताहिक|तिमाही|दैनिक|हफ्त|हफ़्त|सप्ताह|रोज़ाना|रोजाना|வார(?:த்|ம்|ா)|காலாண்டு|தினசரி|நாள்தோறும்/u;
const otherRate = new RegExp(after + String.raw`\/\s*(?:day|week|wk|fortnight|quarter|year|yr|annum)(?![a-z])|(?<![a-z])every\s+(?:[2-9]|\d{2}|two|three|four|six)\s+months`, 'u');
// Nor may it be assumed. Some row about the instalment must say that it is monthly, as "EMI" does.
const monthly = /(?<![a-z])(?:e[mp]is?|monthly|(?:per|a|every|each)\s+month)(?![a-z])|मासिक|माहवार|(?:हर|प्रति)\s*(?:माह|महीन)|ईएमआई|மாத(?:த்|ாந்த|\s*தவணை|ந்தோறும்)|ஒவ்வொரு\s*மாத|இஎம்ஐ|ஈஎம்ஐ/u;
// "/month", "p.m." after an amount, "month-wise", and "महीने की किस्त" when no count of months is in front.
const alsoMonthly = new RegExp(after + String.raw`(?:\/\s*(?:month|mo)|p\.\s?m\.|pm)(?![a-z])|(?<![a-z])month[\s-]?wise\s+(?:instal?lments?|e[mp]is?|(?:re)?payments?(?!\s*schedule))|(?<!(?:\d|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ|दस|बारह|दूसरे|आधे)\s*)(?:महीने|माह)\s*की\s*(?:किस्त|किश्त)|(?<!(?:\d|இரண்டு|மூன்று|நான்கு|ஐந்து|ஆறு|அரை|ஒன்றரை)\s*)மாதம்\s*(?:செலுத்த|₹|ரூ|தவணை)|மாதாமாதம்|மாதம்\s*தோறும்`, 'u');
// A row of its own, as in "Repayment frequency: Monthly". How often interest or a statement comes says nothing.
const statedMonthly = /(?:(?:repayment|instal?ments?|payment|e[mp]is?)\s+(?:frequency|periodicity|interval|cycle|schedule|mode)|(?:frequency|periodicity)\s+of\s+(?:the\s+)?(?:repayments?|instal?ments?|payments?|e[mp]is?))\s*(?:is\s+)?[:|=–—-]*\s*monthly(?![a-z])|(?:भुगतान|चुकौती)\s*(?:की\s*)?(?:आवृत्ति|अवधि|तरीका)?\s*[:|=–—-]\s*(?:मासिक|हर महीने)|திருப்பிச்\s*செலுத்(?:தும்|தல்)\s*(?:முறை|இடைவெளி)?\s*[:|=–—-]\s*(?:மாதந்தோறும்|மாதாந்திர)/u;
const interestOnly = /interest|statement|premium|insurance|ब्याज|बीमा|வட்டி|காப்பீட/u;
const sentMonthly = /statement[^.;]*?(?:sent|issued|generated|enclosed|emailed)/u;
const everyFewMonths = /(?<![a-z])(?:bi-?|(?:two|three|four|six|\d{1,2})-)monthly/u;
// A fee that comes back, or is added to the loan, is not a fee deducted at the start.
const feeMoves = /(?<!non[\s-]?)(?<!not\s)(?<!not\s+be\s)(?<!\bno\s)refund(?:ed|able)?(?![a-z])|(?<!\bno\s)cash\s?back|(?:added|add|included)\s+(?:to|in)\s+(?:the\s+|your\s+)?(?:loan|principal|emi)|capitali[sz]ed|(?:लोन|ऋण|कर्ज)[^।]*?(?:जोड़|शामिल)|(?:वापस|लौटा)(?!ी?\s*नहीं)|கடன[^.]*?சேர்க்கப்படும்|திருப்பித்\s*தரப்படும்/u;
const paymentMoves = /waive[ds]?(?![a-z])|cash\s?back|माफ|தள்ளுபடி/u;
// The RBI key facts format puts the unit in the label: "EPI (₹) | 8,885".
const labelUnit = /\((?:in\s+)?(?:₹|rs\.?|inr|rupees)\)/u;

// "2.1 A fee of ₹2,000": the clause number is not an amount. "6 EMIs of ₹10,000" starts with a count.
const body = text => plain(text).replace(/^\s*(?:\(?\d{1,2}(?:\.\d{1,2})*[.)]?|[•*–-])\s+(?=\p{L})(?!(?:(?:equal|equated|monthly)\s+)*(?:e[mp]is?(?![a-z])|instal|months?|मासिक|महीन|किस्त|किश्त|மாத|தவணை))/u, '');

// Tax on the fee, on its own line, is not a second fee.
const gstLine = /^\s*(?:gst|tax|जीएसटी|ஜிஎஸ்டி)(?![a-z])|(?:शुल्क|फीस|फ़ीस)\s*पर\s*(?:gst|जीएसटी)|கட்டணத்தின்\s*மீதான\s*(?:gst|ஜிஎஸ்டி)/u;
// Interest for the days before the first instalment is a charge, not the instalment.
const preEmi = /(?<![a-z])pre[\s-]?e[mp]i|broken[\s-]period/u;
// The calculator takes one deduction, the fee, and payments at each month's end. Money held
// back in any other way would make its answer too low, so no answer is given.
const advance = /advance\s+(?:e[mp]is?|instal?lments?)(?![a-z])|(?:e[mp]is?|instal?lments?)(?:\s+of\s+(?:₹|rs\.?|inr)\s*[\d,.]+)?\s+(?:(?:is|are|will\s+be|shall\s+be)\s+)?(?:collected|deducted|payable|paid|taken|recovered|adjusted)\s+(?:in\s+advance|upfront|at\s+(?:the\s+time\s+of\s+)?disbursal|from\s+the\s+(?:disburs\p{L}*|loan\s+amount))|(?:अग्रिम)\s*(?:किस्त|किश्त|ईएमआई)|(?:किस्त|किश्त|ईएमआई)[^।]*?अग्रिम|முன்பண(?:த்)?\s*தவணை|தவணை[^.]*?முன்பணமாக/u;
const oldLoan = /(?:adjust\p{L}*|set[\s-]?off|deduct\p{L}*|used|utili[sz]ed|appropriated)[^.;]*?(?:against|towards|to\s+(?:close|clear|repay|settle))\s+(?:(?:your|the|an?)\s+)?(?:existing|previous|old|earlier)\s+(?:\p{L}+\s+)?loan|(?:close|clear|settle|foreclose)s?\s+(?:your|the)\s+(?:existing|previous|old|earlier)\s+(?:\p{L}+\s+)?loan|पुराने?\s*(?:लोन|ऋण|कर्ज)[^।]*?(?:समायोजित|काट|चुका)|பழைய\s*கடன[^.]*?(?:பிடித்தம்|ஈடு|சரிசெய்|அடைக்)/u;
// What the borrower is said to get in hand. "Net" and "you receive" mean after deductions.
const handed = /(?<![a-z])(?:net\s+(?:loan\s+)?(?:amount\s+)?(?:disburs\p{L}*|credit\p{L}*|payable\s+to\s+(?:you|the\s+borrower))|amount\s+in\s+hand|you\s+(?:will\s+)?(?:receive|get)\s+(?:only\s+)?(?=(?:₹|rs\.?|inr)))|हाथ\s*में|கையில்/u;
const disbursed = /(?:amount\s+disbursed|disbursed\s+amount|disbursement\s+amount)|वितरित\s*राशि|வழங்கப்பட்ட\s*தொகை/u;

// Only these may stand between a label and its own amount, as in "EMI of ₹8,885".
const joins = /^\s*(?:\([^()\d]*\)\s*)?(?:(?:amount|of|is|at|be|will|है|की|का)(?![\p{L}\p{M}])\s*|[:|=–—-]\s*)*$/u;
const money = ['principal', 'fee', 'payment'];

// For a row naming two or more figures, returns the row as each one should see it: with every
// amount that is not its own blanked out. Returns null unless every rupee amount has exactly
// one label directly in front of it.
function placed(row) {
  const labels = money.flatMap(name => [...row.matchAll(new RegExp(fields[name].source + '[\\p{L}\\p{M}]*', 'gu'))]
    .map(m => ({ name, start:m.index, end:m.index + m[0].length })));
  if (new Set(labels.map(l => l.name)).size < 2) return null;
  const amounts = read(row).amounts.filter(a => a.unit === '₹' || a.unit === '%' || !a.unit && !a.length && a.value > 0 && labelUnit.test(row));
  if (!amounts.some(a => a.unit !== '%')) return null;
  for (const a of amounts) {
    const near = labels.filter(l => l.end <= a.start && joins.test(row.slice(l.end, a.start)));
    // In "EMI on loan amount: ₹8,885" the colon belongs to the whole phrase, not the last label.
    const phrase = near.some(l => /(?:^|\s)(?:on|for)\s+(?:(?:a|the|your)\s+)?$/.test(row.slice(0, l.start)) && /[:|=–—-]/.test(row.slice(l.end, a.start)));
    const names = new Set(near.map(l => l.name));
    if (names.size === 1 && !phrase) a.owner = near[0].name;
    else if (a.unit !== '%') return null;
  }
  return Object.fromEntries(money.map(name => [name, amounts.filter(a => a.owner !== name)
    .reduce((text, a) => text.slice(0, a.start) + ' '.repeat(a.end - a.start) + text.slice(a.end), row)]));
}

const includesTax = text => /inclu|सहित|உட்பட/u.test(text) && !/\bnot\s+inclu/u.test(text);

// One upfront deduction is all the calculator can represent. A percentage
// followed by a ceiling needs both numbers until we know the principal.
function feeCandidates(text, amounts, loose, money, doubtful) {
  const tax = /gst|tax|जीएसटी|ஜிஎஸ்டி/u;
  const gst = tax.test(text) && !includesTax(text);
  const rates = amounts.filter(a => a.unit === '%' && !(
    /^\s*(?:gst|tax|जीएसटी|ஜிஎஸ்டி)/u.test(text.slice(a.end)) ||
    /(?:gst|tax|जीएसटी|ஜிஎஸ்டி)\s*(?:@|at|of|:)?\s*$/u.test(text.slice(0,a.start))
  ));
  const recurring = /\b(?:daily|weekly|monthly|quarterly|annual|yearly|recurring)\s+process|मासिक\s+प्रोसेसिंग|மாதாந்திர\s+செயலாக்க/u;
  // "Collected weekly" can be separated from the amount. A frequency
  // attached to an EMI elsewhere in the same row belongs to the payment.
  const repeats = !fields.payment.test(text) &&
    ([...loose].some(key=>key.startsWith('often:')) || amounts.some(a=>a.period));
  const deferred = /\b(?:recurring|(?:with|from)\s+(?:the\s+)?(?:first|last|each)\s+(?:emi|instalment|installment)|after\s+\d+\s+(?:days?|weeks?|months?|years?))\b/u;
  const uncertain = doubtful || recurring.test(text) || repeats || deferred.test(text) ||
    rates.length>1 || money.length>1 ||
    [...rates,...money].some(a => a.period || a.bound);
  const mentionsCap = /\bcap(?:ped)?\b/u.test(text);
  if (rates.length) {
    const wrongBase = /outstanding|unpaid|remaining balance|of (?:the )?emi\b/u.test(text);
    const rate = rates[0], limit = money[0];
    const capped = rates.length === 1 && money.length === 1 && limit.unit === '₹' &&
      /^[\s,(]*capped\s+at\s*$/u.test(text.slice(rate.end,limit.start));
    if (capped) return [{percent:rate.value, cap:limit.value, gst, vague:uncertain || wrongBase}];
    // An unexplained mix of percentages and currency could be an extra
    // charge, an alternative, or a minimum. Do not choose either figure.
    return rates.map(a => ({percent:a.value, gst,
      vague:uncertain || wrongBase || money.length > 0 || mentionsCap}));
  }
  if (money.length) return money.map(a => ({value:a.value, gst, vague:uncertain || mentionsCap}));
  return nil.test(text) ? [{value:0, vague:uncertain}] : [];
}

function candidates(name, text, row) {
  const { amounts, loose } = read(text), money = amounts.filter(a => a.unit === '₹' || !a.unit && !a.length && a.value > 0 && labelUnit.test(text));
  // The whole row, so a split never drops a condition.
  const doubtful = conditional.test(row) || name === 'payment' && totalled.test(row)
    || amounts.some(amount => amount.sign < 0);
  if (name === 'months') {
    const counted = COUNT.exec(text), lengths = amounts.map(a => /^(\d+)mo$/.exec(a.length || '')?.[1]).filter(Boolean).map(Number);
    return [...new Set([...(counted ? [Number(counted[1] ?? counted[2] ?? counted[3])] : []), ...lengths])].map(value => ({ value, vague:doubtful }));
  }
  if (name === 'fee') return feeCandidates(text, amounts, loose, money, doubtful);
  return money.map(a => ({ value:a.value, vague:doubtful || !!a.bound }));
}

// Returns { found, missing, unclear, notes }. "found" is complete only if the other lists are empty.
export function loanFacts(terms) {
  const found = {}, missing = [], unclear = [], notes = [];
  const all = linesOf(terms);
  const rows = all.map(row => ({ ...row, clean:body(row.text) })).filter(row => !aside.test(row.clean))
    .map(row => {
      // "2% of the loan amount, capped at ₹1,500" states no principal.
      const clean = row.clean.replace(takenFrom, ' ').replace(loanOf, 'loan amount of')
        .replace(/%\s+of\s+(?:the\s+)?(?:sanctioned\s+)?loan\s+amount(?=\s*(?:[,;(]|capped|$))/gu, '%');
      return { ...row, clean, own:placed(clean) };
    });
  for (const name of Object.keys(fields)) {
    const other = Object.keys(fields).filter(x => x !== name && x !== 'months');
    const hits = rows.filter(row => fields[name].test(row.clean) && !(name === 'fee' && gstLine.test(row.clean)) &&
      !((name === 'payment' || name === 'months') && preEmi.test(row.clean))).flatMap(row => {
      // One row may state two figures, as in "Loan amount ₹1,00,000, processing fee ₹2,000".
      const parts = row.clean.split(/(?:[;।]|[,.](?=\s))(?!\s*capped\b)\s*/u);
      const own = parts.filter(p => fields[name].test(p));
      const scope = row.own?.[name] ?? (name !== 'months' && other.some(x => fields[x].test(row.clean)) && own.length ? own.join(' ; ') : row.clean);
      return candidates(name, scope, row.clean).map(c => ({ ...c, line:row.line, quote:row.text.trim() }));
    });
    if (!hits.length) { missing.push(name); continue; }
    const keys = new Set(hits.map(h => h.value ?? h.percent + '%' + (h.cap ?? '')));
    if (keys.size > 1 || hits.some(h => h.vague || !Number.isFinite(h.value ?? h.percent) || !Number.isFinite(h.cap ?? 0))) {
      unclear.push({ name, lines:[...new Set(hits.map(h => h.line))] });
      continue;
    }
    found[name] = hits[0];
    if (name === 'fee' && hits.some(h=>h.gst)) found.fee.gst = true;
  }
  const odd = rows.filter(row => (fields.payment.test(row.clean) || /repay/u.test(row.clean)) && (notMonthly.test(row.clean) || otherRate.test(row.text.toLowerCase())));
  if (odd.length) {
    delete found.payment;
    if (!unclear.some(u => u.name === 'payment')) unclear.push({ name:'payment', lines:odd.map(row => row.line) });
  }
  if (found.fee?.percent !== undefined) {
    if (found.principal) {
      const uncapped = percentagePaise(found.principal.value,found.fee.percent) / 100;
      if (Number.isFinite(uncapped)) {
        found.fee = {...found.fee, uncapped, value:Math.min(uncapped, found.fee.cap ?? Infinity)};
      } else {
        unclear.push({name:'fee', lines:[found.fee.line]});
        delete found.fee;
      }
    } else { delete found.fee; missing.push('fee'); }
  }
  const rupeesOn = row => read(row.clean).amounts.filter(a => a.unit === '₹' && a.value > 0);
  const separateTax = rows.some(({clean})=>gstLine.test(clean) && !includesTax(clean) &&
    read(clean).amounts.some(a=>(a.unit==='₹' || a.unit==='%') && a.value>0));
  if (found.fee?.gst || separateTax) notes.push('gst');
  // Every line is read for these, including ones set aside above as not part of repayment.
  const doubt = (name, lines) => { if (lines.length && !unclear.some(u => u.name === name)) unclear.push({ name, lines:lines.map(row => row.line) }); };
  const lowered = all.map(row => ({ ...row, clean:body(row.text) }));
  doubt('payment', lowered.filter(row => advance.test(row.clean)));
  doubt('principal', lowered.filter(row => oldLoan.test(row.clean)));
  if (found.principal && found.fee) {
    const { value:loan } = found.principal, { value:fee } = found.fee;
    const near = wanted => a => Math.abs(a.value - wanted) <= 1;
    doubt('principal', lowered.filter(row => {
      const after = handed.test(row.clean), stated = after || disbursed.test(row.clean) ? rupeesOn(row) : [];
      return stated.length && !stated.some(a => near(loan - fee)(a) || notes.includes('gst') && near(loan - fee * 1.18)(a) || !after && near(loan)(a));
    }));
  }
  const extra = rows.filter(row => (otherCharge.test(row.clean) || preEmi.test(row.clean)) && rupeesOn(row).length);
  if (extra.length) notes.push('other');
  const pays = lowered.filter(row => !aside.test(row.clean) && fields.payment.test(row.clean));
  const said = row => row.text.normalize('NFC').toLowerCase();
  const provedMonthly = pays.some(row => !sentMonthly.test(said(row)) && (monthly.test(said(row)) || alsoMonthly.test(said(row)))) ||
    lowered.some(row => statedMonthly.test(said(row)) && !interestOnly.test(said(row))) || onePerMonth(rows, found.months?.value);
  if (found.payment && !provedMonthly) { delete found.payment; doubt('payment', pays); }
  doubt('payment', pays.filter(row => paymentMoves.test(row.clean) || everyFewMonths.test(row.text.toLowerCase())));
  doubt('fee', lowered.filter(row => fields.fee.test(row.clean) && feeMoves.test(row.clean)));
  if (rows.some(row => /floating|variable|repo rate|फ्लोटिंग|step.?up/u.test(row.clean))) notes.push('floating');
  return { found, missing, unclear, notes, extra:extra.map(({ line, text }) => ({ line, quote:text.trim() })) };
}

// "12 instalments over 12 months" is one a month. The months must be written as time, on the
// same row or a tenure row, so that a lock-in period or a count of instalments is not taken for it.
const tenureRow = /tenure|tenor|(?:repayment|loan)\s*(?:period|term)|अवधि|கடன்\s*காலம்/u;
const spread = /(?:over|in|across)\s+\d+\s*months/u;
function onePerMonth(rows, months) {
  if (!months) return false;
  const counted = row => { const m = COUNT.exec(row.clean); return !!m && Number(m[1] ?? m[2] ?? m[3]) === months; };
  const timed = row => (tenureRow.test(row.clean) || counted(row) && spread.test(row.clean)) && read(row.clean).amounts.some(a => a.length === months + 'mo');
  return rows.some(counted) && rows.some(timed);
}

const rupees = new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', minimumFractionDigits:0, maximumFractionDigits:2 });
const words = {
  'en-IN': { main:c => `You receive ${c.received}. You repay ${c.total}. The loan costs you ${c.cost}, a real rate of ${c.rate}% a year.`,
    cost:c => `This loan costs you ${c}.`,
    flat:r => `Leave out the fee, and the same loan can be quoted as “${r}% flat”.`,
    gst:'GST on the fee is not included, so the real cost is higher.', other:'Other charges in the document are not included.', floating:'The rate can change, so this may not stay the same.' },
  'hi-IN': { main:c => `आपको ${c.received} मिलेंगे। आप ${c.total} लौटाएँगे। इस लोन की लागत ${c.cost} है, यानी असली दर ${c.rate}% सालाना।`,
    cost:c => `इस लोन की लागत ${c} है।`,
    flat:r => `फीस छिपाकर इसी लोन को “${r}% फ्लैट” बताया जा सकता है।`,
    gst:'शुल्क पर GST इसमें शामिल नहीं है, इसलिए असली लागत ज़्यादा होगी।', other:'दस्तावेज़ के दूसरे शुल्क इसमें शामिल नहीं हैं।', floating:'ब्याज दर बदल सकती है, इसलिए यह लागत भी बदल सकती है।' },
  'ta-IN': { main:c => `உங்களுக்குக் கிடைப்பது ${c.received}. நீங்கள் திருப்பிச் செலுத்துவது ${c.total}. கடனின் செலவு ${c.cost}, அதாவது உண்மையான வட்டி ஆண்டுக்கு ${c.rate}%.`,
    cost:c => `இந்தக் கடனின் செலவு ${c}.`,
    flat:r => `கட்டணத்தைச் சொல்லாமல், இதே கடனை “${r}% ஃபிளாட்” என்று சொல்ல முடியும்.`,
    gst:'கட்டணத்தின் மீதான GST இதில் சேர்க்கப்படவில்லை. எனவே உண்மையான செலவு அதிகமாக இருக்கும்.', other:'ஆவணத்தில் உள்ள பிற கட்டணங்கள் இதில் சேர்க்கப்படவில்லை.', floating:'வட்டி விகிதம் மாறலாம். எனவே இந்தச் செலவும் மாறலாம்.' }
};

// Returns null unless all four figures were read. The caller shows "missing" and "unclear" instead.
export function loanStory(terms, language = 'en-IN') {
  const facts = loanFacts(terms), { principal, fee, payment, months } = facts.found;
  if (facts.missing.length || facts.unclear.length) return { ...facts, story:null };
  let cost;
  try { cost = loanCost(principal.value, fee.value, payment.value, months.value); }
  catch (err) { return { ...facts, story:null, problem:err.message }; }
  const t = words[language] || words['en-IN'];
  // What the same loan looks like when quoted as a "flat" rate, with the fee left out.
  const flat = (cost.total - principal.value) / principal.value / (months.value / 12);
  const text = [t.main({ received:rupees.format(cost.received), total:rupees.format(cost.total), cost:rupees.format(cost.cost), rate:(cost.effective * 100).toFixed(2) }),
    ...facts.notes.map(n => t[n])].join(' ');
  const flatText = fee.value > 0 && flat > 0 ? t.flat((flat * 100).toFixed(2)) : '';
  return { ...facts, story:{ ...cost, flat, text, summary:[t.cost(rupees.format(cost.cost)), flatText, ...facts.notes.map(n => t[n])].filter(Boolean).join(' '), numbers:[principal.value, fee.value, payment.value, months.value],
    lines:[...new Set([principal, fee, payment, months].map(f => f.line))].sort((a, b) => a - b) } };
}
