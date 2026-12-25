export const examples = {
  loan: {
    name: "Personal loan",
    pitch: "There’s no processing fee. Your EMI is ₹8,885. You get free insurance.",
    terms: "1.1 Loan amount: ₹1,00,000.\n2.1 A processing fee of ₹2,000 is deducted upfront.\n3.1 Repayment: 12 monthly instalments of ₹8,885.",
    numbers: [100000, 2000, 8885, 12]
  },
  policy: {
    name: "Life insurance",
    pitch: "You’re guaranteed 12% returns. You can withdraw anytime. You have 30 days to cancel.",
    terms: "1.1 Returns depend on market performance and are not guaranteed.\n2.1 Withdrawals are allowed only after five years.\n3.1 You may cancel within 30 days of receiving the policy."
  },
  tamil: {
    name: "Loan in Tamil",
    pitch: "செயலாக்கக் கட்டணம் கிடையாது. மாதத் தவணை ₹8,885. இலவசக் காப்பீடு உண்டு.",
    terms: "1.1 கடன் தொகை ₹1,00,000.\n2.1 செயலாக்கக் கட்டணமாக ₹2,000 முன்கூட்டியே பிடித்தம் செய்யப்படும்.\n3.1 மாதத் தவணை ₹8,885. மொத்தம் 12 தவணைகள்.",
    numbers: [100000, 2000, 8885, 12]
  }
};

export const labels = { contradicted: "Contradicted", supported: "Supported", missing: "Not mentioned", review: "Needs review" };
export const questions = {
  fee: "How much will I receive after all deductions?",
  emi: "Can I get the full repayment schedule in writing?",
  free: "Where does the agreement say insurance is free?",
  rate: "Which part of the return is guaranteed in writing?",
  access: "When can I first withdraw, and what will it cost?",
  cancel: "When does the cancellation window start?",
  review: "Which clause covers this promise and its conditions?"
};

const scripts = { 'hi-IN':/\p{Script=Devanagari}/u, 'ta-IN':/\p{Script=Tamil}/u, 'te-IN':/\p{Script=Telugu}/u, 'bn-IN':/\p{Script=Bengali}/u,
  'kn-IN':/\p{Script=Kannada}/u, 'ml-IN':/\p{Script=Malayalam}/u, 'gu-IN':/\p{Script=Gujarati}/u, 'pa-IN':/\p{Script=Gurmukhi}/u, 'od-IN':/\p{Script=Oriya}/u };
export const speechLanguages = ['en-IN', ...Object.keys(scripts)];
// Use an Indian-language voice only when every promise is written in that script.
export function speechLanguage(claims) {
  return Object.keys(scripts).find(id => claims.length && claims.every(claim => scripts[id].test(claim))) || 'en-IN';
}

// The fallback question, in the language of the promise. A promise with no Indian script
// of its own ("EMI ₹8,885") follows the pitch around it.
export const reviewQuestions = {
  'hi-IN':'यह वादा और इसकी शर्तें किस खंड में लिखी हैं?', 'ta-IN':'இந்த வாக்குறுதி எந்தப் பிரிவில் உள்ளது?',
  'te-IN':'ఈ హామీ, దాని షరతులు ఏ నిబంధనలో ఉన్నాయి?', 'bn-IN':'এই প্রতিশ্রুতি ও তার শর্তগুলি কোন ধারায় আছে?',
  'kn-IN':'ಈ ಭರವಸೆ ಮತ್ತು ಅದರ ಷರತ್ತುಗಳು ದಾಖಲೆಯ ಯಾವ ಭಾಗದಲ್ಲಿವೆ?', 'ml-IN':'ഈ വാഗ്ദാനവും അതിന്റെ വ്യവസ്ഥകളും രേഖയുടെ ഏത് ഭാഗത്താണ്?',
  'gu-IN':'આ વચન અને તેની શરતો કઈ કલમમાં છે?', 'pa-IN':'ਇਹ ਵਾਅਦਾ ਅਤੇ ਇਸ ਦੀਆਂ ਸ਼ਰਤਾਂ ਕਿਸ ਧਾਰਾ ਵਿੱਚ ਹਨ?',
  'od-IN':'ଏହି ପ୍ରତିଶ୍ରୁତି ଓ ଏହାର ସର୍ତ୍ତଗୁଡ଼ିକ କେଉଁ ଧାରାରେ ଅଛି?'
};
export function reviewQuestion(claim, pitch = claim) {
  const latin = (pitch.match(/\p{Script=Latin}/gu) || []).length, letters = (pitch.match(/\p{L}/gu) || []).length;
  return reviewQuestions[speechLanguage([claim])] || (latin * 2 < letters && reviewQuestions[speechLanguage([pitch])]) || questions.review;
}

export const limits = { pitch: 1600, terms: 18000 };
// Text over the limit stays in the box. Cutting it could remove a condition.
export function lengthProblem(pitch, terms) {
  return [['sales pitch', pitch.length - limits.pitch, limits.pitch], ['written terms', terms.length - limits.terms, limits.terms]]
    .filter(([, over]) => over > 0)
    .map(([name, over, max]) => 'The ' + name + ' ' + (name === 'written terms' ? 'are ' : 'is ') + over.toLocaleString('en-IN') + ' characters over the ' + max.toLocaleString('en-IN') +
      ' limit. Nothing was removed. Shorten the text yourself, and keep every condition with its promise or clause.').join(' ');
}

export function linesOf(text) {
  return text.split(/\r?\n/).map((text, index) => ({ line: index + 1, text })).filter(row => row.text.trim());
}
export function exampleFor(doc) {
  return Object.values(examples).find(sample => sample.terms === doc.trim());
}

const normalize = text => text.trim().toLowerCase().replace(/[’]/g, "'").replace(/[.!?।]+$/, "").replace(/\s+/g, " ");
const amount = s => Number(s.replace(/[₹,\s]/g, ""));
const moneyToken = /₹\s*(?:[1-9]\d{0,2}(?:,\d{2})*,\d{3}|\d+)/;
// Words that carry on the previous statement: "₹8,885 / only for the first three months".
const condition = /^[(*[\s]*(?:only|just|but|if|unless|until|till|when|while|after|before|during|for|from|within|with|without|except|excluding|including|provided|providing|subject|as long as|and|or|per|on|up ?to|in|at|to|then|which|where|because|plus|starting|valid|applicable|conditions|t&c|केवल|सिर्फ\u093c?|लेकिन|अगर|यदि|बशर्ते|ஆனால்|மட்டும்)(?![\p{L}\p{M}\p{N}])/iu;
// A full stop in "Rs. 8,885" or "12% p.a. for the first year" does not end the sentence.
function abbreviation(before, after) {
  return /(?<![\p{L}\p{M}\p{N}])(?:rs|re|approx|max|min|रु|रू|ரூ|రూ|ರೂ|રૂ|രൂ|ਰੁ|টা|ଟ)$/iu.test(before) && /^\s*[₹\p{N}]/u.test(after) ||
    /(?<![\p{L}\p{N}])p\.\s?[amd]$/iu.test(before) && /^\s*[\p{Ll}(]/u.test(after);
}
// Lines are often wrapped mid-sentence. Break at a line only before a clear new statement.
function carriesOn(before, separator, after) {
  if (condition.test(after) || condition.test(before)) return true;
  return !separator.includes(';') && !/^\s*(?:\p{Lu}|[•*▪‣·–—-]\s|\p{N}+[.)]\s)/u.test(after);
}
export function splitPitch(text) {
  const parts = [];
  let start = 0;
  for (const match of text.matchAll(/(?:[.!?।](?=\s|$)|[\n;])+/gu)) {
    const end = match.index + match[0].length, before = text.slice(start, match.index), after = text.slice(end);
    if (before.trim() && after.trim()) {
      const stop = match[0].match(/[.!?।]/g);
      if (stop ? stop.join('') === '.' && abbreviation(before, after) : carriesOn(before, match[0], after)) continue;
    }
    parts.push(before);
    start = end;
  }
  return [...parts, text.slice(start)].map(s => s.trim()).filter(Boolean);
}

// Local comparisons are confined to reviewed templates. A changed document
// never inherits a result just because it contains a familiar phrase.
function topic(claim) {
  const t = normalize(claim);
  if (/^(?:(?:there's|there is) )?(?:no|zero) processing fee(?:s)?$|^செயலாக்கக் கட்டணம் கிடையாது$/.test(t)) return "fee";
  if (/^(?:(?:your|the|my) )?emi (?:is )?(?:(?:₹|rs\.?|inr) ?)?[\d,]+$|^மாதத் தவணை ₹[\d,]+$/.test(t)) return "emi";
  if (/^(?:you get )?free insurance$|^இலவசக் காப்பீடு உண்டு$/.test(t)) return "free";
  if (/^(?:(?:you're|you are) )?guaranteed \d+(?:\.\d+)?% returns?$/.test(t)) return "rate";
  if (/^(?:you can )?withdraw (?:anytime|at any time)$/.test(t)) return "access";
  if (t === "you have 30 days to cancel") return "cancel";
  return "review";
}

export function localCheck(pitch, terms) {
  const rows = linesOf(terms);
  const sample = exampleFor(terms);
  const clauses = sample === examples.policy ? { rate: 0, access: 1, cancel: 2 } :
    sample ? { fee: 1, emi: 2, free: -1 } : {};
  return splitPitch(pitch).map(claim => {
    const key = topic(claim);
    let question = questions[key];
    let verdict = "review";
    let row = null;
    if (key in clauses) {
      row = rows[clauses[key]];
      if (key === "free") verdict = "missing";
      else if (key === "emi") {
        const x = claim.match(/[\d,]+/)?.[0];
        if (x && /^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3})$/.test(x))
          verdict = amount(x) === amount(row.text.match(moneyToken)[0]) ? "supported" : "contradicted";
      } else verdict = key === "cancel" ? "supported" : "contradicted";
    } else {
      // Only suggest a passage for manual inspection on a custom document.
      const words = normalize(claim).match(/[\p{L}\p{M}\p{N}]+/gu) || [];
      const relevant = [...new Set(words.filter(w => w.length >= 3 && !/^(the|you|your|are|there|has|with|and|can|this|have|will)$/.test(w)))];
      let score = 0;
      for (const line of rows) {
        const hits = relevant.filter(w => normalize(line.text).includes(w)).length;
        if (hits > score) { score = hits; row = line; }
      }
      question = reviewQuestion(claim, pitch);
    }
    if (/[\u0b80-\u0bff]/.test(claim)) {
      const tamil = { fee:"பிடித்தம் போக என் கையில் எவ்வளவு கிடைக்கும்?", emi:"முழுத் தவணை அட்டவணையை எழுத்தில் தர முடியுமா?", free:"காப்பீடு இலவசம் என்று எந்தப் பிரிவில் உள்ளது?" };
      question = (verdict!=="review" && tamil[key]) || reviewQuestions['ta-IN'];
    }
    return { claim, verdict, line: row?.line, quote: row?.text || "", question };
  });
}

// Equal payments at month-end. Net disbursement at t=0. No other cash flows.
export function loanCost(principal, fee, payment, months) {
  if (![principal, fee, payment, months].every(Number.isFinite) ||
      principal <= 0 || principal > 1e10 || fee < 0 || fee >= principal ||
      payment <= 0 || payment > 1e10 || !Number.isInteger(months) || months < 1 || months > 600)
    throw Error("Check the amounts. The fee must be below the loan amount. Use 1 to 600 whole months.");
  const net = Math.round(principal * 100) - Math.round(fee * 100);
  const emi = Math.round(payment * 100);
  const total = emi * months;
  if (net <= 0 || emi <= 0 || total < net) throw Error("Payments must cover the amount received. Check the fee, EMI and term.");
  const value = r => emi * -Math.expm1(-months * Math.log1p(r)) / r;
  let low = 0, high = emi / net;
  if (total === net) high = 0;
  else for (let i = 0; i < 100; i++) {
    const mid = (high + low) / 2;
    if (value(mid) > net) low = mid;
    else high = mid;
  }
  const effective = Math.expm1(12 * Math.log1p(high));
  if (effective > 1000) throw Error("The calculated rate is unusually high. Verify the inputs.");
  return { received: net / 100, total: total / 100, cost: (total - net) / 100, effective };
}
