// Protects the words around an amount that change what it means: "non-refundable", "not",
// "plus GST", "for each missed payment", "total". It applies when a question states a value
// or takes something for granted ("When will the fee be refunded?"). An open question such as
// "Is the fee refundable?" claims nothing, so it is left alone.
import { english, indian, whole, plain } from './amounts.mjs';

const regex = source => new RegExp(source, 'u');
const NEGATOR = english("not never neither nor cannot can't won't isn't aren't wasn't don't doesn't didn't hasn't haven't shouldn't wouldn't nobody none without hardly");
const NEGATED_AFTER = whole('नहीं मत இல்லை இல்லையா அல்ல கிடையாது மாட்டோம் முடியாது கூடாது లేదు లేదా కాదు లేరు নেই নয় ಇಲ್ಲ ಅಲ್ಲ ഇല്ല അല്ല નથી ਨਹੀਂ ନାହିଁ') +
  // Tamil and Telugu can put "will not" in the verb ending.
  '|(?<![\\p{L}\\p{M}])(?:\\p{Script=Tamil}+(?:ாது|மாட்டார்கள்)|\\p{Script=Telugu}*(?:వ్వరు|యరు|డదు|రాదు|వ్వబడదు))(?![\\p{L}\\p{M}])';
// These contain a negative word but state a limit, not a denial.
const LIMITS = /(?<![a-z])(?:no|not) (?:more|less) than|(?<![a-z])not only|(?<![a-z])why not/gu;
const OPPOSITES = [['included','excluded'],['mandatory','optional'],['compulsory','optional'],['required','optional'],['fixed','variable'],['fixed','floating'],['allowed','prohibited'],['allowed','banned'],['simple','compound'],
  ['before','after'],['credit','debit'],['taxable','tax-free'],['increase','decrease'],['rise','fall'],['higher','lower'],['gross','net'],['अनिवार्य','वैकल्पिक'],['शामिल','अलग']].map(pair => pair.map(w => w.normalize('NFC')));
const PREFIX = /^(?:non-?|un|in|ir|im|dis)(?=\p{L}{4,})/u;

const TAX = english('gst vat tax taxes tds cess duty') + '|' + indian('जीएसटी टैक्स कर வரி ஜிஎஸ்டி జీఎస్టీ పన్ను');
const PART = '(?:' + TAX + '|' + english('delivery installation shipping handling insurance maintenance charges fees taxes extras registration service') + '|' + indian('डिलीवरी शुल्क बीमा டெலிவரி கட்டண డెలివరీ') + ')';
const gap = '\\s+(?:(?:the|all|any|applicable|other|18%|\\d+%)\\s+){0,2}';
const APART = [regex('(?:' + english('plus excluding exclude excludes exclusive_of not_including without before besides') + '|\\+)' + gap.replace('\\s+', '\\s*') + '(' + PART + ')'),
  regex('(' + PART + ')\\s+(?:(?:is|are|will be|charged|payable|also)\\s+){0,2}' + english('extra additional separate separately excluded not_included on_top over_and_above')),
  regex('(' + PART + ')\\s*' + whole('अलग अतिरिक्त छोड़कर के_अलावा கூடுதல் தவிர தனி அதிகம் అదనం అదనంగా మినహా')), regex('(?:\\+|' + whole('अलग_से अतिरिक्त கூடுதல் అదనపు') + ')\\s*(' + PART + ')')];
const TOGETHER = [regex('(?<!not )' + english('including includes include included inclusive_of incl inclusive') + '\\.?' + gap.replace('\\s+', '\\s*') + '(' + PART + ')'), regex(english('with') + gap + '(' + TAX + ')'),
  regex('(' + PART + ')\\s*(?:(?:is|are|will be|already)\\s+){0,2}(?<!not )' + english('included inclusive covered')), regex('(' + PART + ')\\s*' + indian('सहित समेत शामिल मिलाकर உட்பட சேர்த்து அடங்கும் సహా కలిపి చేర్చి కలుపుకొని'))];
// "tax: apart" or "tax: together", so ₹500 plus GST never becomes ₹500 including GST.
export function basis(raw) {
  const text = raw.replace(/n['’]t(?![a-z])/g, ' not');
  const out = new Set(), name = part => new RegExp('^(?:' + TAX + ')', 'u').test(part) ? 'tax' : part;
  for (const [mode, patterns] of [['apart', APART], ['together', TOGETHER]]) for (const p of patterns) {
    const found = p.exec(text);
    if (found && !(mode === 'together' && out.has(name(found[1]) + ': apart') && /^with/.test(found[0]))) out.add(name(found[1]) + ': ' + mode);
  }
  return out;
}

// The text without those phrases, so "GST is extra" is not also read as a price difference.
export const withoutBasis = text => APART.reduce((rest, p) => rest.replace(new RegExp(p.source, 'gu'), m => ' '.repeat(m.length)), text);

const TOTAL = english('total totals altogether in_all in_total overall lump_sum one_time onetime single_payment all_inclusive only_once') + '|' + indian('कुल एकमुश्त மொத்த') + '|' + whole('మొత్తంగా మొత్తం_మీద');
export const wholeSum = text => regex(TOTAL).test(text);

const wordsOf = text => [...text.matchAll(/[\p{L}][\p{L}\p{M}'’-]*/gu)].map(m => ({ word:m[0].replace(/’/g, "'"), start:m.index, end:m.index + m[0].length }));
// Each word with whether it is denied: "not refundable", "non-refundable", "वापस नहीं".
export function polarity(text) {
  const clean = plain(text).replace(LIMITS, m => ' '.repeat(m.length)), all = wordsOf(clean), out = [];
  // Clauses are judged apart: "the deposit is not refundable but the fee is".
  const clause = at => (clean.slice(0, at).match(/[,;।\n]|\.(?=\s)|(?<![\p{L}\p{M}])(?:and|but|while|और|लेकिन|மற்றும்|ஆனால்|మరియు|కానీ)(?![\p{L}\p{M}])/gu) ?? []).length;
  all.forEach(({ word, start, end }) => {
    // "not" covers the rest of its clause.
    const ahead = clean.slice(0, start).split(/[;।\n?!]|[,.](?=\s)|(?<![a-z])(?:and|but|or|if|because|when)(?![a-z])/u).at(-1);
    const behind = clean.slice(end).split(/[,;.।\n]/u)[0].trim().split(/\s+/).slice(0, 2).join(' ');
    let denied = regex(NEGATOR).test(ahead) !== (/[^a-z\s\p{N}\p{P}]/u.test(word) && regex(NEGATED_AFTER).test(behind));
    const base = word.replace(/^(?:non-|नॉन-?|गैर-?|நான்-?|నాన్-?)/u, '').replace(PREFIX, m => m.startsWith('non') ? '' : m);
    if (/^(?:non|नॉन|गैर|நான்|నాన్)/u.test(word) && base !== word) denied = !denied;
    out.push([base, denied, clause(start)]);
  });
  return out;
}
export const denies = text => { const clean = plain(text).replace(LIMITS, ' '); return regex(NEGATOR).test(clean) || regex(NEGATED_AFTER).test(clean); };

const stem = w => w.replace(/(?:ability|able|ible|ing|ed|es|s|ment)$/, '').slice(0, Math.max(4, w.length - 5));
const related = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && /^[a-z]/.test(a) === /^[a-z]/.test(b) && (stem(a).startsWith(stem(b)) || stem(b).startsWith(stem(a))));
// True when every word the promise denies is still denied, and a "not" in the question
// answers to one in the promise.
export function samePolarity(question, claim, skip) {
  const asked = polarity(question), known = polarity(claim);
  const near = matches => {
    if (new Set(matches.map(m => m[1])).size < 2) return matches;
    // The word is used both ways. Take the clause that shares most with the question.
    const shared = c => asked.filter(([w]) => !skip(w) && known.some(k => k[2] === c && related(k[0], w))).length, best = Math.max(...matches.map(m => shared(m[2])));
    return matches.filter(m => shared(m[2]) === best);
  };
  let added = false, answered = false;
  for (const [w, denied] of asked) {
    if (skip(w)) continue;
    const matches = near(known.filter(([k]) => related(k, w) && !skip(k)));
    if (new Set(matches.map(m => m[1])).size > 1) return false;
    if (matches.length && !denied && matches.every(([, d]) => d)) return false;
    if (matches.length && denied) { if (matches.some(([, d]) => d)) answered = true; else added = true; }
    for (const pair of OPPOSITES) for (const [here, there] of [pair, [...pair].reverse()])
      if (related(w, here) && !matches.length && known.some(([k, d]) => related(k, there) && d === denied)) return false;
  }
  return !added || answered;
}
const OPEN = /^\s*(?:(?:so|and|also|then|please)\s*,?\s*)?(?:is|are|was|were|am|do|does|did|can|could|will|would|shall|should|may|might|has|have|had|isn't|aren't|क्या|কি|શું|ਕੀ)(?![\p{L}\p{M}])/u;
export const yesNo = text => OPEN.test(plain(text)) || /(?:\p{Script=Tamil}[ாோே]|[\p{Script=Telugu}][ాె]|\u0020ஆ)\s*\?\s*$/u.test(plain(text));
export const presumes = text => /(?<![a-z])(?:when|where|why|who|whom|how (?:do|does|can|will|soon|long|often|is|are))(?![a-z])|(?<![\p{L}\p{M}])(?:कब|कहाँ|कहां|क्यों|कैसे|எப்போது|எங்கே|எங்கு|ஏன்|எப்படி|ఎప్పుడు|ఎక్కడ|ఎందుకు|ఎలా)/u.test(plain(text));
