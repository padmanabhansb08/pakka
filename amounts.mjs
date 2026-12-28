// Reads the amounts in a promise or a question. Each amount is read as a signed value with its currency or percent sign, its scale,
// its length of time and its payment period, so "₹5k" equals "₹5,000" and "12 months"
// equals "one year", while "₹5", "-2%" or "every fortnight" cannot pass for "₹5k", "2%"
// or "per month". Anything that cannot be read with confidence must match as written.

const list = text => text.trim().split(/\s+/);
const phrase = text => text.replace(/_/g, '[\\s-]*');
// English words need a boundary on both sides. Indian words may carry an ending.
export const english = words => '(?<![a-z])(?:' + list(words).map(phrase).join('|') + ')(?![a-z])';
export const indian = words => '(?<![\\p{L}\\p{M}])(?:' + list(words.normalize('NFC')).map(phrase).join('|') + ')';
export const whole = words => indian(words) + '(?![\\p{L}\\p{M}])';

export const wordValues = {};
const addWords = (text, values) => list(text).forEach((w, i) => { wordValues[w.normalize('NFC')] = values[i]; });
addWords('nil zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty', [0, ...Array(21).keys()]);
addWords('thirty forty fifty sixty seventy eighty ninety hundred half dozen once twice thrice', [30,40,50,60,70,80,90,100,.5,12,1,2,3]);
addWords('शून्य एक दो तीन चार पांच पाँच छह छः सात आठ नौ दस ग्यारह बारह पंद्रह बीस पच्चीस तीस चालीस पचास साठ सौ आधा आधी डेढ़ ढाई', [0,1,2,3,4,5,5,6,6,7,8,9,10,11,12,15,20,25,30,40,50,60,100,.5,.5,1.5,2.5]);
addWords('பூஜ்ஜியம் ஒரு ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து பன்னிரண்டு இருபது முப்பது ஐம்பது நூறு அரை', [0,1,1,2,3,4,5,6,7,8,9,10,12,20,30,50,100,.5]);
addWords('जीरो ज़ीरो ஜீரோ பூஜ்ஜியமா பூஜ்யம் பூஜ்யமா சுழியம் సున్నానా జీరో జీరోనా', Array(9).fill(0));
addWords('సున్నా ఒక ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది పన్నెండు ఇరవై ముప్పై యాభై వంద అర', [0,1,1,2,3,4,5,6,7,8,9,10,12,20,30,50,100,.5]);
const names = Object.keys(wordValues), asciiWords = names.filter(w => /^[a-z]/.test(w)).join(' '), indianWords = names.filter(w => !/^[a-z]/.test(w)).join(' ');

// [kind, pattern, value]. Earlier entries win.
const months = n => ({ base:'mo', n }), days = n => ({ base:'d', n });
const lexicon = [
  ['bound', english('up_to upto at_most no_more_than not_more_than maximum max') + '|' + whole('अधिकतम तक அதிகபட்சம் వరకు గరిష్ఠంగా'), 'max'],
  ['bound', english('at_least no_less_than not_less_than minimum min') + '|' + whole('न्यूनतम कम_से_कम குறைந்தபட்சம் కనీసం'), 'min'],
  ['bound', english('more_than above over exceeding'), 'over'], ['bound', english('less_than below under'), 'under'],
  ['sign', english('minus negative') + '|' + whole('माइनस ऋणात्मक மைனஸ் మైనస్'), -1], ['sign', english('plus positive'), 1],
  ['direction', english('loss losses lose') + '|' + indian('नुकसान घाटा நஷ்ட నష్ట'), 'loss'],
  ['direction', english('gain gains profit profits') + '|' + indian('मुनाफा लाभ லாப లాభ'), 'gain'],
  ['often', english('half_yearly semi_annual semi_annually') + '|' + indian('छमाही अर्धवार्षिक அரையாண்டு అర్ధ_వార్షిక'), months(6)],
  ['often', english('quarterly') + '|' + indian('तिमाही त्रैमासिक காலாண்டு త్రైమాసిక'), months(3)],
  ['often', english('fortnightly') + '|' + indian('पाक्षिक'), days(14)],
  ['often', english('bi_monthly'), { base:'bimonthly', n:1 }], ['often', english('bi_weekly'), { base:'biweekly', n:1 }],
  ['often', english('yearly annual annually p\\.?a p\\.a\\.') + '|' + indian('सालाना वार्षिक வருடாந்திர வருடத்திற்கு ஆண்டுக்கு సంవత్సరానికి వార్షిక বার্ষিক ವಾರ್ಷಿಕ വാർഷിക વાર્ષિક ਸਾਲਾਨਾ ବାର୍ଷିକ'), months(12)],
  ['often', english('monthly p\\.?m p\\.m\\.') + '|' + indian('मासिक माहवार மாதாந்திர மாதத்திற்கு மாதத் నెలవారీ నెలకు মাসিক ಮಾಸಿಕ മാസ_തോറും માસિક ମାସିକ'), months(1)],
  ['often', english('weekly') + '|' + indian('साप्ताहिक வாராந்திர వారానికి'), days(7)],
  ['often', english('daily') + '|' + indian('दैनिक रोज़ाना रोजाना தினசரி రోజువారీ రోజుకు'), days(1)],
  ['unit', english('half_years? half_a_year'), months(6)], ['unit', english('quarters?'), months(3)],
  ['unit', english('years? yrs? annum') + '|' + indian('साल वर्ष ஆண்டு வருட సంవత్సర ఏడాది বছর বছৰ ವರ್ಷ വർഷ વર્ષ ਸਾਲ ବର୍ଷ'), months(12)],
  ['unit', english('months? mths? mos?') + '|' + indian('महीन महिन माह மாத నెల মাস মাহ ತಿಂಗಳ മാസ મહિન ਮਹੀਨ ମାସ'), months(1)],
  ['unit', english('fortnights?') + '|' + indian('पखवाड़'), days(14)],
  ['unit', english('weeks? wks?') + '|' + indian('सप्ताह हफ्त हफ़्त வார వార সপ্তাহ ವಾರ ആഴ്ച અઠવાડિ ਹਫ਼ਤ ਹਫਤ ସପ୍ତାହ'), days(7)],
  ['unit', english('days?') + '|' + indian('दिन நாள் நாட் దిన రోజు দিন ದಿನ ദിവസ દિવસ ਦਿਨ ଦିନ'), days(1)],
  ['unit', english('hours? hrs?') + '|' + indian('घंट மணி గంట'), { base:'h', n:1 }],
  ['per', english('per every each an? once_an? once_every') + '|' + whole('प्रति हर ஒவ்வொரு ప్రతి প্রতি ಪ್ರತಿ ഓരോ દર ਹਰ ପ୍ରତି') + '|/(?=\\s*\\p{L})'],
  ['scale', english('thousands?') + '|' + indian('हजार हज़ार ஆயிர వేల వెయ్యి হাজার হাজাৰ ಸಾವಿರ ആയിര હજાર ਹਜ਼ਾਰ ਹਜਾਰ ହଜାର'), 1e3],
  ['scale', english('lakhs? lacs?') + '|' + indian('लाख லட்ச இலட்ச లక్ష লাখ লক্ষ ಲಕ್ಷ ലക്ഷ લાખ ਲੱਖ ଲକ୍ଷ'), 1e5],
  ['scale', english('crores? cr') + '|' + indian('करोड़ கோடி కోటి కోట్ల কোটি ಕೋಟಿ കോടി કરોડ ਕਰੋੜ କୋଟି'), 1e7],
  ['scale', english('millions? mn'), 1e6], ['scale', english('billions? bn'), 1e9], ['scale', english('trillions? tn'), 1e12],
  ['percent', '%|' + english('percent per_cent percentage') + '|' + indian('प्रतिशत फीसदी फ़ीसदी சதவீத விழுக்காடு శాతం শতাংশ ಶೇಕಡಾ ശതമാന ટકા ਪ੍ਰਤੀਸ਼ਤ ପ୍ରତିଶତ'), '%'],
  ['percent', english('bps basis_points?'), 'bps'],
  ['currency', '₹|' + english('rs inr rupees? re') + '|' + indian('रुपय रुपए रुपये रु रू ரூபா ரூ రూపాయ రూ টাকা টকা ರೂಪಾಯಿ ರೂ രൂപ રૂપિય રૂ ਰੁਪ ਰੁ ଟଙ୍କା'), '₹'],
  ['currency', '\\$|' + english('usd dollars?') + '|' + indian('डॉलर டாலர் డాలర్'), '$'],
  ['currency', '€|' + english('eur euros?'), '€'], ['currency', '£|' + english('gbp pounds?'), '£'],
  ['currency', english('paise paisa') + '|' + indian('पैसे'), 'paise'], ['currency', '\\p{Sc}', null],
  ['ordinal', english('first second third fourth fifth sixth last') + '|' + indian('पहल दूसर तीसर முதல் இரண்டாவது మొదటి రెండవ'), null]
];
const NUMBER = '\\p{N}+(?:[.,]\\p{N}+)*', SHORT = /^\s?(k|l|m)(?![\p{L}\p{M}\p{N}])/u;
const pattern = new RegExp('(' + NUMBER + ')|(' + english(asciiWords) + '|' + whole(indianWords) + ')|' +
  lexicon.map(([, source]) => '(' + source + ')').join('|'), 'gu');

const zeros = ['०','০','੦','૦','୦','௦','౦','೦','൦'].map(c => c.codePointAt(0));
// An EMI is a monthly instalment, so "monthly" adds nothing there.
const MONTHLY_EMI = /(?:monthly|मासिक|నెలవారీ)\s+(?=(?:emi|instal|किस्त|किश्त|ईएमआई|వాయిదా|ఈఎంఐ))|மாதத்\s+(?=தவணை)|மாதாந்திர(?:த்)?\s+(?=தவணை)/gu;
export const plain = text => text.normalize('NFC').toLowerCase().replace(MONTHLY_EMI, '').replace(/\p{Nd}/gu, c => {
  const zero = zeros.find(z => c.codePointAt(0) >= z && c.codePointAt(0) <= z + 9);
  return zero ? String(c.codePointAt(0) - zero) : c;
});
// "8,885" and "1,00,000" are grouped numbers. "8.885" is a decimal. Other shapes stay as text.
function numberValue(text) {
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
  return /^\d{1,3}(?:,\d{2,3})*,\d{3}(?:\.\d+)?$/.test(text) ? Number(text.replace(/,/g, '')) : text;
}
const times = (a, b) => typeof a === 'number' ? Number((a * b).toPrecision(12)) : a + '×' + b;

// Rupees × percent gives paise. Multiply the decimal digits before rounding
// so a half-paisa tie (e.g. ₹50,050 at 0.29%) cannot slip below the midpoint.
export function percentagePaise(rupees, percent) {
  if (![rupees,percent].every(n=>Number.isFinite(n) && n>=0)) return NaN;
  let product = 1n, places = 0;
  for (const number of [rupees,percent]) {
    const [mantissa,exponent='0'] = String(number).split('e');
    const [whole,fraction=''] = mantissa.split('.');
    product *= BigInt(whole + fraction);
    places += fraction.length - Number(exponent);
  }
  const scale = 10n ** BigInt(Math.max(0,places));
  const rounded = (product * 10n ** BigInt(Math.max(0,-places)) + scale/2n) / scale;
  return rounded <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(rounded) : NaN;
}

export function lex(text) {
  const tokens = [];
  for (const match of text.matchAll(pattern)) {
    const i = match.slice(1).findIndex(x => x !== undefined), value = match[0];
    const token = { start:match.index, end:match.index + value.length };
    if (tokens.length && token.start < tokens.at(-1).end) continue;
    if (i === 0) {
      token.kind = 'number'; token.value = numberValue(value);
      const rest = text.slice(token.end), short = SHORT.exec(rest), letters = /^[\p{L}\p{M}]+/u.exec(rest)?.[0];
      if (short) { token.short = short[1]; token.end += short[0].length; }
      else if (/^(?:st|nd|rd|th)$/.test(letters)) { token.kind = 'ordinal'; token.value = value; token.end += 2; }
      // An unknown ending, as in "2x" or "5bhk", is part of the number.
      else if (letters && !lexicon.some(([, source]) => new RegExp('^(?:' + source + ')', 'u').test(letters))) { token.value += letters; token.end += letters.length; }
    } else if (i === 1) { token.kind = 'word'; token.value = wordValues[value]; token.text = value; }
    else { [token.kind, , token.value] = lexicon[i - 2]; token.value ??= value; }
    tokens.push(token);
  }
  return tokens;
}

// Reads "eight thousand eight hundred and eighty five", "2 lakh" or "two and a half lakh".
function readNumber(tokens, i, gap) {
  const first = tokens[i];
  let total = 0, part = first.value, last = i;
  let exact = typeof part === 'number';
  for (let j = i + 1; j < tokens.length; j++) {
    const token = tokens[j], between = gap(tokens[j-1], token);
    if (token.kind === 'per' && exact && part && /\band\s+$/.test(between) && tokens[j+1]?.value === .5) { part += .5; last = ++j; }
    else if (token.kind === 'scale' && /^[\s-]*$/.test(between)) {
      if (exact) { part = times(part || (total ? 0 : 1), token.value);
        // "2 lakh crore" multiplies. "5 lakh 20 thousand" adds.
        if (tokens[j-1].kind === 'scale' && !part) total = times(total, token.value);
        total += part; part = 0; } else part += '×' + token.value;
      last = j;
    } else if (token.kind === 'word' && exact && /^[\s-]*(?:and\s+)?(?:an?\s+)?$/.test(between) && (first.kind === 'word' || tokens[j-1].kind === 'scale' || token.value === .5)) {
      if (token.value === 100 && part && part < 100) part *= 100;
      else if (part && part < 100 && (token.value >= 10 && token.value !== 100 || part % 10 && token.value !== .5)) break;
      else part += token.value;
      last = j;
    } else if (token.kind === 'number' && exact && tokens[j-1].kind === 'scale' && /^\s*$/.test(between) && typeof token.value === 'number' && !token.short) { part = token.value; last = j; }
    else break;
  }
  return { value:exact ? Number((total + part).toPrecision(12)) : part, last };
}

const periodKey = ({ base, n }, count = 1) => typeof count === 'number' ? times(n, count) + base : count + '×' + n + base;
const EACH_STOP = /^(?:of|on|for|in|at|to|by|from|and|or|is|are|the|that|which|when|if|you|i|we|after|before|with|as|stated|written|shown|है|हैं|का|की|के|में|पर|से|ஆகும்|ఉంటుంది)$/;
const isSpace = gap => /^[\s-]*$/.test(gap);

// Returns the amounts in order, plus the periods, limits and directions stated elsewhere.
export function read(input) {
  const text = plain(input), tokens = lex(text), amounts = [], loose = new Set(), units = new Set();
  // Indian languages add endings to a word: "லட்சத்தில்". Skip them when measuring a gap.
  const gap = (a, b) => text.slice(a.end, b.start).replace(/^[\p{L}\p{M}]+/u, m => /[a-z]/.test(text[a.end - 1]) || /[a-z]/.test(m) || a.kind === 'number' ? m : '').replace(/^\./, a.kind === 'currency' ? '' : '.');
  let pending = {}, previous = null;
  const drop = () => { for (const [name, t] of Object.entries(pending)) if (t && ['bound','often','direction'].includes(name)) loose.add(name + ':' + (name === 'often' ? t.key : t.value)); pending = {}; };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i], next = tokens[i+1];
    if (previous && !/^[\s(:=-]*(?:(?:of|to|is|a|an|the)\s+)*$/.test(gap(previous, token)) ) drop();
    previous = token;
    if (token.kind === 'per') {
      // "per month", "every 3 months", "per customer"
      let period = null, end = i;
      if (next?.kind === 'unit' && isSpace(gap(token, next))) { period = periodKey(next.value); end = i + 1; }
      else if (next && ['number','word'].includes(next.kind) && isSpace(gap(token, next))) {
        const count = readNumber(tokens, i + 1, gap), unit = tokens[count.last + 1];
        if (unit?.kind === 'unit' && isSpace(gap(tokens[count.last], unit))) { period = periodKey(unit.value, count.value); end = count.last + 1; }
      } else if (!/^(?:an?|\/)/.test(text.slice(token.start, token.end))) {
        const each = /^[\s-]+((?:\p{L}[\p{L}\p{M}]*\s*){1,3})/u.exec(text.slice(token.end))?.[1].trim().split(/\s+/) ?? [], stop = each.findIndex(w => EACH_STOP.test(w));
        period = each.slice(0, stop < 0 ? 3 : stop).map(w => w.replace(/s$/, '')).join(' ') || null;
      }
      if (!period) continue;
      const article = /^(?:an?)$/.test(text.slice(token.start, token.end)), last = amounts.at(-1);
      const touching = last && !last.period && /^[\s-]*(?:(?:for|on|at)\s+)?$/.test(gap(last.last, token));
      i = end; previous = tokens[end];
      if (touching && (last.unit !== '' || last.times)) last.period = period, last.last = tokens[end];
      else if (article) amounts.push({ start:token.start, end:tokens[end].end, sign:1, value:0, unit:'', length:period, bound:null, period:null, last:tokens[end] });
      else pending.often = { key:period };
      continue;
    }
    if (token.kind === 'often') {
      const last = amounts.at(-1), key = periodKey(token.value);
      if (last && last.unit !== '' && !last.period && isSpace(gap(last.last, token))) { last.period = key; last.last = token; }
      else pending.often = { key };
      continue;
    }
    if (token.kind === 'unit') {
      const last = amounts.at(-1);
      // "₹500 / month" is read above. "₹500 month" still ties the period to the amount.
      if (last && last.unit !== '' && !last.period && isSpace(gap(last.last, token))) { last.period = periodKey(token.value); last.last = token; }
      else units.add(token.value.base + token.value.n);
      continue;
    }
    if (token.kind === 'bound') {
      const last = amounts.at(-1);
      if (/^(?:तक|వరకు)$/.test(text.slice(token.start, token.end)) && last && !last.bound) last.bound = 'max'; else pending.bound = token;
      continue;
    }
    if (token.kind === 'sign') { pending.sign = token; continue; }
    if (token.kind === 'direction') { pending.direction = token; continue; }
    if (token.kind === 'ordinal') { loose.add('ordinal:' + token.value); continue; }
    let currency = null, sign = pending.sign?.value ?? 1, start = token, at = i;
    if (token.kind === 'currency') {
      if (!next || !['number','word'].includes(next.kind) || !/^[\s.]*[-−–﹣－+]?\s*$/.test(gap(token, next))) continue;
      currency = token.value; at = i + 1;
      if (/[-−–﹣－]/.test(gap(token, next))) sign = -1;
    } else if (!['number','word'].includes(token.kind)) continue;
    // A minus sign touches the amount or follows a word such as "is". A dash between two
    // numbers is a range, and a spaced dash after a label is punctuation.
    const before = text.slice(0, start.start);
    if (/(?:^|[\s(:=])[-−–﹣－]$/.test(before) && !/[\d%][\s]*[-−–﹣－]$/.test(before) ||
        /−\s+$/.test(before) && !/[\d%]\s*−\s+$/.test(before) || /(?<![a-z])(?:is|are|was|be|of|at|by|return|returns)\s+[-–]\s+$/.test(before)) sign = -1;
    const number = readNumber(tokens, at, gap), core = tokens[at];
    let end = number.last, value = number.value, unit = currency, length = null;
    for (let j = end + 1; j < tokens.length && isSpace(gap(tokens[j-1], tokens[j])); j++) {
      const t = tokens[j];
      if (t.kind === 'currency' && !unit && !['number','word'].includes(tokens[j+1]?.kind)) unit = t.value;
      else if (t.kind === 'percent' && !unit) unit = t.value;
      else if (t.kind === 'unit' && !unit && length === null) { length = periodKey(t.value, value); units.add(t.value.base + t.value.n); }
      else break;
      end = j;
    }
    // "5L" is five lakh only for money. "5m" could be million or months, so keep it as written.
    if (core.short === 'k') value = times(value, 1e3);
    else if (core.short === 'l' && unit && unit !== '%') value = times(value, 1e5);
    else if (core.short) value += core.short;
    const lone = core.kind === 'word' && value === 1 && !unit && length === null;
    const count = core.kind === 'word' && /^(?:once|twice|thrice)$/.test(core.text);
    if (!lone || count) {
      amounts.push({ start:Math.min(start.start, ...Object.values(pending).map(t => t.start ?? Infinity)), end:tokens[end].end, sign:value === 0 ? 1 : sign, value:length === null ? value : 0, unit:unit ?? '', length, bound:pending.bound?.value ?? null,
        period:unit ? pending.often?.key ?? null : null, direction:pending.direction?.value ?? null, times:count || undefined, last:tokens[end] });
      if (!unit && pending.often) loose.add('often:' + pending.often.key);
      pending = {};
    }
    i = end; previous = tokens[end];
  }
  drop();
  return { amounts, loose, units };
}
