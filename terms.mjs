// Decides whether a suggested question keeps the amounts of the promise it is about.
import { plain, lex, read } from './amounts.mjs';
import { sameFacts } from './facts.mjs';

// Written numbers are read in English, Hindi, Tamil and Telugu. In Indian scripts, a word this
// file does not know before "years" or "lakh" may be a number, so it must be in the promise too.
function unreadCounts(input) {
  const text = plain(input), tokens = lex(text), found = new Set();
  tokens.forEach((token, i) => {
    if (!['unit','scale'].includes(token.kind) || /^[a-z]/.test(text.slice(token.start)) || (i && /^[\s-]*$/.test(text.slice(tokens[i-1].end, token.start)))) return;
    const word = /([\p{L}\p{M}]+)[\s-]*$/u.exec(text.slice(i ? tokens[i-1].end : 0, token.start))?.[1];
    if (word) found.add(word + ' ' + (token.value.base ? token.value.n + token.value.base : token.value));
  });
  return found;
}

// True when every amount, period and limit in the question is also in the promise.
export function sameTerms(question, claim) {
  const counted = unreadCounts(claim);
  if ([...unreadCounts(question)].some(x => !counted.has(x))) return false;
  const asked = read(question), known = read(claim);
  // Periods, limits and time units mentioned on their own must be in the promise too.
  const stated = new Set(known.loose), units = new Set(known.units);
  for (const k of known.amounts) for (const [name, value] of [['bound',k.bound],['often',k.period],['direction',k.direction]]) if (value) stated.add(name + ':' + value);
  for (const item of stated) { const period = /^often:(\d+)(mo|d)$/.exec(item); if (period) units.add(period[2] + period[1]); }
  return [...asked.loose].every(x => stated.has(x)) && [...asked.units].every(x => units.has(x) || asked.amounts.some(a => a.length !== null)) &&
    sameFacts(question, claim);
}
