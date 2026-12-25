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

export function linesOf(text) {
  return text.split(/\r?\n/).map((text, index) => ({ line: index + 1, text })).filter(row => row.text.trim());
}
export function exampleFor(doc) {
  return Object.values(examples).find(sample => sample.terms === doc.trim());
}

const normalize = text => text.trim().toLowerCase().replace(/[’]/g, "'").replace(/[.!?।]+$/, "").replace(/\s+/g, " ");
const amount = s => Number(s.replace(/[₹,\s]/g, ""));
const moneyToken = /₹\s*(?:[1-9]\d{0,2}(?:,\d{2})*,\d{3}|\d+)/;
export function splitPitch(text) {
  return text.split(/(?:[.!?।](?=\s|$)|[\n;])+/u).map(s => s.trim()).filter(Boolean);
}

// Local comparisons are confined to reviewed templates. A changed document
// never inherits a result just because it contains a familiar phrase.
function topic(claim) {
  const t = normalize(claim);
  if (/^(?:(?:there's|there is) )?(?:no|zero) processing fee(?:s)?$|^செயலாக்கக் கட்டணம் கிடையாது$/.test(t)) return "fee";
  if (/^(?:(?:your|the|my) )?emi (?:is )?₹?[\d,]+$|^மாதத் தவணை ₹[\d,]+$/.test(t)) return "emi";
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
      question = questions.review;
    }
    if (/[\u0b80-\u0bff]/.test(claim)) {
      const tamil = { fee:"பிடித்தம் போக என் கையில் எவ்வளவு கிடைக்கும்?", emi:"முழுத் தவணை அட்டவணையை எழுத்தில் தர முடியுமா?", free:"காப்பீடு இலவசம் என்று எந்தப் பிரிவில் உள்ளது?" };
      question = (verdict!=="review" && tamil[key]) || "இந்த வாக்குறுதி எந்தப் பிரிவில் உள்ளது?";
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
