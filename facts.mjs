// Reads a promise or question as facts: a subject, a value and the conditions around it.
// "The processing fee is ₹500 and insurance is free" holds two facts, so ₹500 cannot move to
// the insurance and "free" cannot make the fee zero. Whatever cannot be tied to a subject
// with confidence is treated as unknown, and an unknown never confirms a different subject.
import { english, indian, whole, plain, read, lex, wordValues } from './amounts.mjs';
import { basis, withoutBasis, wholeSum, denies, samePolarity, yesNo, presumes } from './meaning.mjs';

// [key, pattern]. A key names what an amount measures.
const heads = [
  ['downpayment', english('down_?payments?') + '|' + indian('डाउन_पेमेंट முன்பணம் డౌన్_పేమెంట్')],
  ['waiting', english('waiting_periods?') + '|' + indian('प्रतीक्षा_अवधि वेटिंग_पीरियड காத்திருப்பு வேயிட்டிங் వెయిటింగ్')],
  ['lockin', english('lock_?in(?:_period)? locked_in') + '|' + indian('लॉक_इन லாக்_இன் లాక్_ఇన్')],
  ['emi', english('emis? instal?ments? monthly_payments? repayments?') + '|' + indian('किस्त किश्त ईएमआई தவணை இஎம்ஐ ఈఎంఐ వాయిదా কিস্তি ಕಂತು  തവണ હપ્ત ਕਿਸ਼ਤ କିସ୍ତି')],
  ['interest', english('interest(?:_rates?)? rates?_of_interest roi apr') + '|' + indian('ब्याज வட்டி వడ్డీ সুদ ಬಡ್ಡಿ പലിശ વ્યાજ ਵਿਆਜ ସୁଧ')],
  ['cover', english('cover coverage sum_insured sum_assured insured_amount') + '|' + indian('कवर बीमा_राशि கவரேஜ் காப்பீட்டுத்_தொகை కవర్ కవరేజ్ কভার ಕವರ್ കവർ કવર ਕਵਰ')],
  ['premium', english('premiums?') + '|' + indian('प्रीमियम பிரீமிய ప్రీమియం প্রিমিয়াম ಪ್ರೀಮಿಯಂ പ്രീമിയം પ્રીમિયમ ਪ੍ਰੀਮੀਅਮ ପ୍ରିମିୟମ')],
  ['insurance', english('insurance') + '|' + indian('बीमा इंश्योरेंस காப்பீ இன்சூரன்ஸ் బీమా ఇన్సూరెన్స్ বীমা ವಿಮೆ ഇൻഷുറൻസ് વીમ ਬੀਮਾ ବୀମା')],
  ['penalty', english('penalty penalties penal fines?') + '|' + indian('जुर्मान पेनल्टी அபராத జరిమానా పెనాల్టీ')],
  ['fee', english('fees? charges? surcharges?') + '|' + indian('फीस फ़ीस शुल्क चार्ज கட்டண சார்ஜ் ஃபீஸ் ఫీజు రుసుము ఛార్జీ চার্জ ফি ಶುಲ್ಕ ಫೀಸ್ ഫീസ് ചാർജ് ફી શુલ્ક ચાર્જ ਫੀਸ ਚਾਰਜ ଫି ଶୁଳ୍କ')],
  ['principal', english('principal') + '|' + indian('मूलधन அசல் అసలు')],
  ['loan', english('loans?') + '|' + indian('लोन ऋण कर्ज கடன் లోన్ రుణ ঋণ লোন ಸಾಲ വായ്പ લોન ਲੋਨ ଋଣ')],
  ['maturity', english('maturity') + '|' + indian('परिपक्वता मैच्योरिटी முதிர்வு మెచ్యూరిటీ')],
  ['deposit', english('deposits?') + '|' + indian('जमा डिपॉजिट வைப்பு டெபாசிட் డిపాజిట్')],
  ['cashback', english('cash_?backs?') + '|' + indian('कैशबैक கேஷ்பேக் క్యాష్‌బ్యాక్ క్యాష్బ్యాక్')],
  ['refund', english('refunds?') + '|' + indian('रिफंड ரீஃபண்ட் రీఫండ్')],
  ['deductible', english('deductibles?') + '|' + indian('डिडक्टिबल கழிவுத்தொகை డిడక్టిబుల్')],
  ['tax', english('tax taxes gst vat tds stamp_duty duty') + '|' + indian('टैक्स कर_ जीएसटी வரி జీఎస్టీ పన్ను')],
  ['returns', english('returns? yields?') + '|' + indian('रिटर्न வருமான రాబడి')],
  ['discount', english('discounts?') + '|' + indian('छूट डिस्काउंट தள்ளுபடி డిస్కౌంట్ తగ్గింపు')],
  ['bonus', english('bonus bonuses') + '|' + indian('बोनस போனஸ் బోనస్')],
  ['tenure', english('tenures? tenors? loan_terms? policy_terms? loan_periods?') + '|' + indian('अवधि கடன்_காலம் காலாவதி కాలవ్యవధి')],
  ['price', english('prices?') + '|' + indian('कीमत दाम விலை ధర')],
  ['cost', english('costs?') + '|' + indian('लागत खर्च செலவு ఖర్చు')],
  ['balance', english('balances?') + '|' + indian('बैलेंस இருப்பு బ్యాలెన్స్')],
  ['limit', english('limits?') + '|' + indian('सीमा_ வரம்பு పరిమితి')],
  ['income', english('income salary salaries') + '|' + indian('आय वेतन வருவாய் சம்பள ఆదాయ జీత')],
  ['card', english('cards?') + '|' + indian('कार्ड கார்டு కార్డు')],
  ['rate', english('rates?') + '|' + indian('दर विकित விகித రేటు')],
  ['amount', english('amounts? sum') + '|' + indian('राशि रकम தொகை మొత్తం')]
];
// Words that say which fee is meant. All but the last few imply a fee when used alone.
const kinds = [
  ['processing', english('processing') + '|' + indian('प्रोसेसिंग प्रसंस्करण செயலாக்க ప్రాసెసింగ్ প্রসেসিং ಪ್ರೊಸೆಸಿಂಗ್ പ്രോസസ്സിംഗ് પ્રોસેસિંગ ਪ੍ਰੋਸੈਸਿੰਗ')],
  ['late', english('late(?:_payments?)? overdue delayed(?:_payments?)?') + '|' + indian('लेट विलंब தாமத ఆలస్య లేట్')],
  ['joining', english('joining') + '|' + indian('जॉइनिंग ज्वाइनिंग சேர்க்கை జాయినింగ్')],
  ['documentation', english('documentation documents?') + '|' + indian('दस्तावेज डॉक्यूमेंटेशन ஆவண డాక్యుమెంటేషన్')],
  ['foreclosure', english('foreclosures? pre_?closures? early_closure closing_early close_early') + '|' + indian('फोरक्लोजर முன்கூட்டிய ఫోర్‌క్లోజర్')],
  ['prepayment', english('pre_?payments? prepay part_payments?') + '|' + indian('प्रीपेमेंट முன்செலுத்த ప్రీపేమెంట్')],
  ['renewal', english('renewals?') + '|' + indian('नवीनीकरण रिन्यूअल புதுப்பித்த రెన్యువల్')],
  ['cancellation', english('cancellations?') + '|' + indian('रद्दीकरण கேன்சல் రద్దు')],
  ['transaction', english('transactions?'), 1], ['transfer', english('transfers?'), 1], ['service', english('service servicing'), 1], ['admin', english('admin administration administrative'), 1],
  ['convenience', english('convenience'), 1], ['platform', english('platform'), 1],
  ['annual', english('annual yearly') + '|' + indian('वार्षिक सालाना வருடாந்திர ஆண்டு వార్షిక'), 1]
];
const vocabulary = new RegExp([...heads, ...kinds].map(([, source]) => '(' + source.replace(/_\|/g, '|') + ')').join('|'), 'gu');
const costs = new Set(['fee','penalty','premium','interest','tax','price','cost','downpayment','deposit','emi']);
const isCost = key => costs.has(key) || key.startsWith('fee:');

const list = text => new Set(text.trim().split(/\s+/).map(w => w.normalize('NFC')));
const small = list(`a an the is are was were be been being am do does did will would can could may might must shall should has have had it its this that these those there here i you we they he she my your our their me us
  of on for in to at by from as with and or but if so than then not no yes any some each both either such just only also really truly actually exactly still already even about around how what which when where who why much many
  pay paid pays payable get gets getting got receive received give given take need needs charged charge applied apply applies applicable levied required mean means include includes included including exclude excludes excluded excluding inclusive exclusive long provided between range ranges say says said guaranteed total final exact actual current new overall per every payable due come comes stay stays remain remains set kept today
  up fixed sure right correct true confirmed ask know there's you're it's what's isn't aren't don't doesn't won't upfront one-time onetime flat amount amounts sum value worth
  है हैं था थी थे हो होगा होगी होंगे क्या कोई का की के को से में पर और या भी ही तो यह वह ये वे मेरा मेरी मेरे आपका आपकी आपके मुझे हमें कुल सच सही केवल सिर्फ लगेगा लगेगी मिलेगा मिलेगी मिलेंगे देना देनी होता होती रहेगा रहेगी लिए कितना कितनी पक्का पक्की मैं हूं हूँ कर सकता सकती सकते रद्द क्यों कब कहाँ कहां कैसे
  எப்போது எங்கே எங்கு ஏன் எப்படி ఎప్పుడు ఎక్కడ ఎందుకు ఎలా
  কি কী કે શું ખરેખર ਕੀ ਸੱਚਮੁੱਚ କି ସତରେ ನಿಜವಾಗಿ ശരിക്കും
  என்ன எவ்வளவு இது அது என் எனது உங்கள் மற்றும் அல்லது ஆகும் ஆகுமா ஆ உள்ளதா உண்டா உண்டு தானா மட்டும் மொத்த கிடைக்குமா உண்மையில் ఎంత ఇది అది నా మీ మరియు లేదా అవుతుందా ఉందా ఉంటుందా ఉంటుంది మాత్రమే నిజంగా`);
const words = text => (text.match(/[\p{L}][\p{L}\p{M}'’-]*/gu) || []).map(w => w.replace(/’/g, "'").replace(/'s$/, '').replace(/^non-?(?=\p{L}{4})/u, ''));
const alike = (a, b) => a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))));

// Finds noun phrases such as "late payment fee", "interest on the deposit" or "बीमा का प्रीमियम".
function phrases(text) {
  const parts = [];
  for (const match of text.matchAll(vocabulary)) {
    const i = match.slice(1).findIndex(x => x !== undefined), kind = i >= heads.length, entry = kind ? kinds[i - heads.length] : heads[i];
    const tail = /^[\p{L}\p{M}]*/u.exec(/[a-z]$/.test(match[0]) ? '' : text.slice(match.index + match[0].length))[0];
    parts.push({ key:entry[0], kind, weak:!!entry[2], start:match.index, end:match.index + match[0].length + tail.length });
  }
  const found = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], group = { key:p.kind ? null : p.key, kinds:p.kind ? [p.key] : [], weak:p.weak, also:new Set(), extra:new Set(), start:p.start, end:p.end };
    while (parts[i+1]) {
      const next = parts[i+1], gap = text.slice(group.end, next.start);
      // In "बिना फीस के लोन" the loan has no fee. It is not a kind of fee.
      const joined = /^[\s-]*$/.test(gap) || /^\s*(?:का|की|के)\s+$/.test(gap) && !/बिना\s[^,।]*$/.test(text.slice(0, group.end));
      const linked = /^\s+(?:of|on|for|in|under|towards)\s+(?:(?:the|your|my|an?|this|any)\s+)?$/.test(gap);
      if (!joined && !linked) break;
      // In "discount on the processing fee" the amount is the discount, not the fee.
      if (linked && group.key && !['fee','penalty'].includes(group.key)) group.object = true;
      if (group.object) { if (!next.kind) group.also.add(next.key); }
      else if (next.kind) {
        // "annual interest" states a period. "annual fee" names a fee.
        if (joined && group.key && group.key !== 'fee' && group.key !== 'penalty') break;
        group.kinds.push(next.key);
      } else if (['rate','amount','cost','price'].includes(next.key) && joined && group.key) {
        // "interest rate" and "loan amount" add nothing. "insurance cost" is the premium.
        // "The loan costs" uses a verb.
        if (['cost','price'].includes(next.key) && text.slice(next.start, next.end) !== 'costs' && !isCost(group.key) && !group.kinds.length) group.key = group.key === 'insurance' ? 'premium' : 'price of ' + group.key;
      }
      else if (group.key && linked) group.also.add(next.key);
      else { if (group.key) group.also.add(group.key); group.key = next.key; }
      group.end = next.end; i++;
    }
    if (!group.key) { if (group.weak || group.kinds.every(k => k === 'annual')) continue; group.key = 'fee'; group.implied = true; }
    if (group.key === 'fee' || (group.key === 'penalty' && group.kinds.some(k => k !== 'annual'))) group.key = ['fee', ...[...new Set(group.kinds)].sort()].join(':');
    // Up to three describing words before it: "accident cover", "locker charges".
    const lead = /((?:[\p{L}][\p{L}\p{M}'-]*[\s-]+){1,3})$/u.exec(text.slice(found.at(-1)?.end ?? 0, group.start))?.[1] ?? '';
    for (const word of words(lead).reverse()) { if (small.has(word) || described(word)) break; group.extra.add(word); }
    // In "EMI bounce is ₹500" the amount belongs to the bounce, not to the EMI.
    const follower = /^\s+([a-z][a-z-]+)(?=\s*(?:is|are|was|will|of|at|:|=|₹|\$|rs|\d)(?![a-z]))/.exec(text.slice(group.end))?.[1];
    if (follower && open(follower) && !/(?:ed|ing|s|able|out|due|paid)$/.test(follower)) { group.extra = new Set([...words(text.slice(group.start, group.end)), follower]); group.also.add(group.key); group.key = 'other'; group.end += text.slice(group.end).indexOf(follower) + follower.length; }
    group.inside = /(?:^|\s)(?:of|on|for|in|under|with|from|to|by)\s+(?:(?:the|your|my|an?|this)\s+)?$/.test(text.slice(0, group.start).replace(/[\p{L}\p{M}'-]+[\s-]+$/u, w => group.extra.has(w.trim()) ? '' : w)) ||
      /^\s*(?:पर|के\s+लिए|में)(?![\p{L}\p{M}])/u.test(text.slice(group.end)) || /(?:க்கு|க்கான|யில்|ின்|కు|కి|పై|లో)$/u.test(text.slice(group.start, group.end));
    found.push(group);
  }
  return found;
}
// Words that ask about a promise without changing it.
const NEUTRAL = list(`excluding exclude excludes exclusive inclusive incl plus extra additional written stated state mentioned mention shown show listed list printed print clause clauses section page document documents agreement contract policy paper papers letter email writing confirm confirmed confirming explain reason calculated calculate collected collect
  charged deducted deduct payable paid due start starts begin begins end ends proof detail details breakup find see applied decided set works work exactly please tell prove receipt schedule terms applicable levied customer customers bank lender insurer agent company`);
const VALUE_WORD = new RegExp('^(?:' + english('annum rs inr usd now times? later afterwards subsequently initially introductory within before free zero nil waived exempt first initial after thereafter next minimum maximum monthly annual annually yearly weekly daily quarterly day days week weeks month months year years rupees? lakhs? crores? thousand percent') + '|' +
  indian('मासिक सालाना वार्षिक साप्ताहिक दैनिक प्रति मुफ्त मुफ़्त शून्य महीन महिन साल वर्ष दिन रुपय रुपए लाख करोड़ हजार हज़ार इलवस இலவச பூஜ்ஜிய மாத வருட ஆண்டு நாட்கள் ரூபா லட்ச கோடி ఉచిత సున్నా నెల సంవత్సర రోజు రూపాయ లక్ష కోట్ల') + ')', 'u');
const described = word => VALUE_WORD.test(word);
const open = word => word.length > 1 && !small.has(word) && !described(word) && !Object.hasOwn(wordValues, word);

// Where one statement ends and the next begins. "eight hundred and five" is one number.
const BREAK = /[;\n।()]|,(?=\s)|(?<!(?:^|[^\p{L}])(?:rs|re|no|p\.[amd]|approx|रु|ரூ|రూ))\.(?=\s|$)|[?!]|(?<![\p{L}\p{M}])(?:and|or|but|while|whereas|with|plus|और|तथा|एवं|या|लेकिन|जबकि|aur|மற்றும்|அல்லது|ஆனால்|మరియు|లేదా(?=\s+[\p{L}\p{N}₹])|కానీ|এবং|ಮತ್ತು|കൂടാതെ|અને|ਅਤੇ|ଏବଂ)(?![\p{L}\p{M}])|&/gu;
function statements(text) {
  const tokens = lex(text), out = [];
  let start = 0;
  for (const match of text.matchAll(BREAK)) {
    const before = tokens.findLast(t => t.end <= match.index), after = tokens.find(t => t.start >= match.index + match[0].length);
    if (match[0] === 'and' && ['word','scale'].includes(before?.kind) && after?.kind === 'word' && !text.slice(before.end, match.index).trim() && !text.slice(match.index + 3, after.start).replace(/\ban?\b/, '').trim()) continue;
    if (match[0] === 'and' && ['word','scale'].includes(before?.kind) && /^\s+an?\s+half/.test(text.slice(match.index + 3))) continue;
    out.push({ start, end:match.index, joiner:match[0].trim() });
    start = match.index + match[0].length;
  }
  out.push({ start, end:text.length, joiner:'' });
  return out.map(s => ({ ...s, text:text.slice(s.start, s.end) })).filter(s => s.text.trim());
}

const compiled = new Map();
const has = (pattern, text) => { if (!compiled.has(pattern)) compiled.set(pattern, new RegExp(pattern, 'u')); return compiled.get(pattern).test(text); };
const LATER = english('thereafter afterwards subsequently after later') + '|' + english('from') + '(?=\\s+(?:the\\s+)?(?:second|third|fourth|month|year|next))|' + indian('बाद இதன்_பிறகு பிறகு அப்புறம் తర్వాత');
const START = english('first initial initially introductory') + '|' + indian('पहल प्रथम शुरुआत முதல் ஆரம்ப మొదటి');
const ALWAYS = english('entire whole full throughout lifetime always forever permanent permanently') + '|' + english('life') + '(?!\\s+(?:insurance|cover|assured))|' + indian('पूर हमेशा आजीवन முழு எப்போதும் வாழ்நாள் ఎల్లప్పుడూ జీవితాంత');
const EVERYONE = english('everyone everybody anyone all') + '|' + indian('सभी सबके அனைவ எல்லா అందరి');
const GROUPS = [['new',english('new')],['existing',english('existing')],['women',english('women female') + '|' + indian('महिला பெண்க మహిళ')],['men',english('men male') + '|' + indian('पुरुष ஆண்களு పురుష')],['senior',english('seniors? senior_citizens? elderly') + '|' + indian('वरिष्ठ மூத்த సీనియర్')],
  ['student',english('students?') + '|' + indian('छात्र विद्यार्थी மாணவ విద్యార్థ')],['salaried',english('salaried employees?') + '|' + indian('कर्मचार वेतनभोगी ஊழிய ఉద్యోగ')],['selfemployed',english('self_employed')],['farmer',english('farmers?') + '|' + indian('किसान விவசாயி రైతు')],['member',english('members?') + '|' + indian('सदस्य உறுப்பின సభ్య')]];
const CONDITION = english('if unless provided subject_to as_long_as so_long_as') + '|' + whole('अगर यदि बशर्ते தால் ஆனால்_மட்டுமே అయితే') + '|\\p{L}[\\p{L}\\p{M}]*(?:ந்தால்|த்தால்|தால்|స్తే|ితే)(?![\\p{L}\\p{M}])';
// "You save ₹500" and "₹500 more than last year" state a difference, not a price.
const CHANGE = english('drop drops dropped fall falls fell jump jumps grow grows save saves saved saving savings off extra additional more less higher lower cheaper costlier increase increases increased decrease decreased reduce reduces reduced reduction rise rises cut hike') + '|' + indian('बचत छूट ज्यादा ज़्यादा कम अधिक बढ़ घट சேமி அதிக குறை கூடுதல் ఆదా ఎక్కువ తక్కువ అదన');
function scope(text) {
  return { change:has(CHANGE, withoutBasis(text)), phase:has(LATER, text) ? 'later' : has(START, text) ? 'start' : has(ALWAYS, text) ? 'always' : '',
    groups:[...GROUPS.filter(([, p]) => has(p, text)).map(([name]) => name), ...(has(EVERYONE, text) ? ['everyone'] : [])].join(' ') };
}
// "only ₹500" means merely. "only online" is a restriction.
const restriction = text => /(?<![\p{L}])only(?![\p{L}])(?!\s*(?:₹|\$|rs|inr|\d|an?\s))/u.test(text);

const FREE = english('free waived exempt exempted complimentary') + '|' + indian('मुफ्त मुफ़्त निःशुल्क माफ இலவச ఉచిత বিনামূল্যে ಉಚಿತ സൗജന്യ મફત ਮੁਫ਼ਤ ਮੁਫਤ ମାଗଣା');
const NONE = english('no nil without') + '|' + whole('बिना');
const every = pattern => { if (!compiled.has('g' + pattern)) compiled.set('g' + pattern, new RegExp(pattern, 'gu')); return compiled.get('g' + pattern); };
const ABSENT = whole('नहीं இல்லை இல்லையா கிடையாது கிடையாதா லேது లేదు లేదా নেই ಇಲ್ಲ ഇല്ല નથી ਨਹੀਂ ନାହିଁ');
// Zero values stated in words, each tied to the thing it describes. A "no" that cannot be
// tied to anything is reported as loose.
function zeros(text, groups) {
  const out = [];
  out.loose = '';
  for (const match of text.matchAll(every(FREE))) {
    const end = match.index + match[0].length + (/^[\p{L}\p{M}]*/u.exec(/[a-z]$/.test(match[0]) ? '' : text.slice(match.index + match[0].length))[0].length);
    const before = text.slice(0, match.index), after = text.slice(end);
    const denied = /(?:(?<![\p{L}])(?:not|never|isn't|aren't|no longer)\s+(?:\p{L}+\s+)?)$/u.test(before) || has('^\\s*(?:' + ABSENT + ')', after);
    const next = groups.find(g => g.start >= end), last = groups.findLast(g => g.end <= match.index);
    // "interest-free", "free insurance", "free of charges", then "insurance is free".
    let target = last && /^\s?-$|^\s$/.test(text.slice(last.end, match.index)) && match[0] === 'free' && isCost(last.key) ? last : null;
    if (!target && next && [...next.extra].length + 1 >= words(text.slice(end, next.start)).filter(w => !small.has(w)).length && !/(?<![\p{L}])(?:is|are|if|for|on)(?![\p{L}])/u.test(text.slice(end, next.start)) && !(last && /(?<![\p{L}])(?:is|are|was)\s*$/u.test(before))) target = next;
    target ??= groups.find(g => g.end <= match.index && !g.inside) ?? last ?? null;
    // A benefit outside the word lists, such as "free home delivery", is known by its own words.
    if (!target) {
      const near = words(after), stop = near.findIndex(w => !open(w));
      const item = near.slice(0, stop < 0 ? 3 : Math.min(stop, 3));
      const named = item.length ? item : words(before).filter(open);
      if (named.length && named.length < 4) target = { key:'item', also:new Set(), extra:new Set(named) };
    }
    out.push({ start:match.index, end, target, denied, free:true });
  }
  for (const match of text.matchAll(every(NONE))) {
    const end = match.index + match[0].length, target = groups.find(g => g.start >= end);
    if (!target || words(text.slice(end, target.start)).some(w => !small.has(w) && !target.extra.has(w) && w !== 'hidden')) { out.loose = groups.length ? 'unclear' : out.loose || 'unknown'; continue; }
    // "No processing fee is refundable" is about refunds.
    const then = /^\s*(?:is|are|will\s+be|gets?)\s+(\p{L}+)/u.exec(text.slice(target.end))?.[1];
    if (then && !/^(?:charged|applicable|payable|levied|required|there|applied|collected|due|added|needed|taken|imposed)$/.test(then)) { out.loose = 'unclear'; continue; }
    out.push({ start:match.index, end:target.end, target, free:false, mark:[match.index, end] });
  }
  for (const match of text.matchAll(every(ABSENT))) {
    const target = groups.findLast(g => g.end <= match.index), rest = text.slice(match.index + match[0].length);
    if (!target || text.slice(target.end, match.index).trim() || !/^\s*(?:$|[?.।]|(?:है|हैं|लगेगा|लगेगी|लगता|लगती|देना|देनी|होगा|होगी|ஆ|என|అని)(?![\p{L}\p{M}]))/u.test(rest)) { out.loose = 'unclear'; continue; }
    out.push({ start:match.index, end:match.index + match[0].length, target, free:false, mark:[match.index, match.index + match[0].length] });
  }
  return out;
}

// Free insurance means its premium is zero. A free card means the card costs nothing.
const priced = group => !group ? null : isCost(group.key) ? group : { ...group, key:['insurance','cover'].includes(group.key) ? 'premium' : 'price of ' + group.key };

function subjectOf(text, groups, start, end, percent) {
  const before = groups.filter(g => g.end <= start), after = groups.find(g => g.start >= end), last = before.at(-1);
  const link = last && text.slice(last.end, start);
  if (last && /^\s*(?:of|at|:|=)\s*(?:only\s+)?$/.test(link)) return last;
  if (last && !(last.inside && before.some(g => !g.inside)) && /^[\s:=–-]*$/.test(link)) return last;
  const gap = after && [...after.extra].reduce((rest, w) => rest.replace(w, ''), text.slice(end, after.start));
  const lead = after && [...after.extra].length;
  const tight = after && (/^[\s-]*$/.test(gap) || (lead && !words(gap).length));
  if (tight && !after.inside) return after;
  const main = before.find(g => !g.inside) ?? before[0];
  // "Cashback on a minimum spend of ₹20,000": the amount belongs to the spend.
  const object = last && /(?<![a-z])(?:on|for|with|in|to|from)\s+(?:(?:a|an|the|your)\s+)?(?:\p{L}+\s+){0,2}?(\p{L}+)\s+(?:of|at)\s*$/u.exec(link)?.[1];
  if (object && open(object)) return { key:'other', extra:new Set([object]), also:new Set() };
  // "The exit load on your deposit is 1%" is about the exit load.
  const named = main?.inside ? words(text.slice(0, main.start)).filter(open) : [];
  if (named.length) return { key:'other', extra:new Set(named), also:new Set([main.key, ...main.also]) };
  if (main) return main;
  // In "covers ₹5 lakh for a premium of ₹6,000" the premium has its own amount.
  const taken = after && /^\s*(?:of|is|at|:)\s*(?:₹|\$|rs|inr|\d)/.test(text.slice(after.end));
  if (after && !taken && new RegExp('^\\s*(?:is|as|for|towards|in' + (percent ? '' : '|of') + ')?\\s*(?:(?:the|your|my|an?)\\s+)?$').test(gap)) return after;
  // One subject after the amount counts only if nothing else stands between them.
  if (groups.length === 1 && !(groups[0].inside && words(text.slice(0, start)).some(open)) && !(after && (/\d/.test(gap) || words(gap).some(open)))) return groups[0];
  // A subject outside the word lists, such as "exit load", is known by its own words.
  const own = words(text.slice(0, start)).filter(w => open(w) && !has(CHANGE, w));
  const following = own.length ? [] : words(/^\s+((?:\p{L}[\p{L}\p{M}'-]*\s*){1,3})/u.exec(text.slice(end))?.[1] ?? '').slice(0, 3);
  const stop = following.findIndex(w => !open(w) || /(?:able|ible|ed|ing|ly)$/.test(w)), nouns = own.length ? own : following.slice(0, stop < 0 ? 3 : stop);
  return nouns.length ? { key:'other', extra:new Set(nouns), also:new Set() } : null;
}

// "Processing and late fees are ₹500" lists two subjects. "Tax is included, but..." is finished.
const bare = (text, groups) => words(groups.reduceRight((rest, g) => rest.slice(0, g.start) + ' ' + rest.slice(g.end), text)).every(w => /^(?:the|an?|your|my|our|both|all|any|no)$/.test(w) || groups.some(g => g.extra.has(w)));

export function facts(input) {
  const text = plain(input), out = [], parts = statements(text);
  const conditional = has(CONDITION, text), wide = parts.map(p => phrases(p.text)), stated = new Set(wide.flat().flatMap(g => [g.key, ...g.also]));
  let carried = [], waiting = [], unclear = '', masked = text;
  parts.forEach((part, index) => {
    const groups = wide[index], { amounts, loose, units } = read(part.text), zero = zeros(part.text, groups), place = { ...scope(part.text), only:restriction(part.text), keys:new Set(groups.flatMap(g => [g.key, ...g.also])), words:words(part.text) };
    // "The bonus is taxable at 10%": the words in between say what the 10% is.
    const between = (group, start) => !group || !(group.end <= start) ? [] :
      words(groups.filter(g => g.start >= group.end && g.end <= start).reduceRight((rest, g) => rest.slice(0, g.start) + ' ' + rest.slice(g.end), part.text.slice(0, start)).slice(group.end)).filter((w, i, all) => /[a-z]/.test(w) && (open(w) || i === all.length - 1 && /^(?:on|by|against|from|to|under)$/.test(w)));
    const lengths = amounts.filter(a => a.length !== null).map(a => a.length), money = amounts.some(a => a.length === null) || zero.length > 0;
    const leading = from => words(part.text.slice(0, from)).filter(w => !small.has(w) && !described(w) && !groups.some(g => words(part.text.slice(g.start, g.end)).includes(w)));
    // Words after the amount narrow it: "₹500 for adults".
    const after = (end, group) => amounts.some(a => a.start >= end) ? [] : words(groups.filter(g => g.start >= end).reduceRight((rest, g) => rest.slice(0, g.start) + ' ' + rest.slice(g.end), part.text).slice(end)).filter(w => /[a-z]/.test(w) && open(w) && !NEUTRAL.has(w) && !lex(w).length && !group?.extra.has(w));
    // "is not ₹500" and "do not charge ₹500" deny the amount. "won't my ₹500 deposit" does not.
    const denied = (start, end) => denies((/(?:\S+\s+){0,2}\S+\s*$/.exec(part.text.slice(0, start))?.[0] ?? '').replace(/^.*(?<![a-z])(?:my|the|an?|your|our|this|that)(?![a-z])/, ' ').replace(/[^\x00-\x7f’]+/g, ' ')) || denies(part.text.slice(end).trim().split(/\s+/).slice(0, 2).join(' ').replace(/[a-z]+/g, ' '));
    const before = out.length;
    unclear ||= zero.loose;
    for (const { mark } of zero) if (mark) masked = masked.slice(0, part.start + mark[0]) + ' '.repeat(mark[1] - mark[0]) + masked.slice(part.start + mark[1]);
    const push = (group, value, from) => {
      const subjects = group ? [group, ...(group === groups[0] || value.shared ? waiting : [])] : carried.length ? carried : waiting.length ? waiting : [null];
      for (const g of subjects) out.push({ ...value, key:g?.key ?? null, also:g?.also ?? new Set(), extra:g?.extra ?? new Set(), lead:group ? [] : leading(from), via:between(group, from), tail:value.zero && value.start === undefined ? [] : after(value.end ?? from, group), refused:value.start !== undefined && denied(value.start, value.end), index, place, loose, units, lengths, side:lengths.length > 0 && money && value.length != null });
      return subjects;
    };
    let used = [];
    for (const a of amounts) {
      let group = subjectOf(part.text, groups, a.start, a.end, a.unit === '%');
      // An insurance price of zero is a zero premium.
      if (a.value === 0 && a.length === null && group?.key === 'insurance') group = { ...group, key:'premium' };
      const zeroValue = a.value === 0 && a.length === null;
      used = push(group, { ...a, zero:zeroValue, kind:a.length !== null ? 'length' : a.unit === '%' ? '%' : a.unit ? 'money' : 'count' }, a.start);
    }
    for (const z of zero) {
      if (z.denied) { out.push({ denied:true, index, key:priced(z.target)?.key ?? null }); continue; }
      const target = z.free ? priced(z.target) : z.target;
      const kind = z.free || isCost(target.key) ? 'money' : 'none';
      used = push(target, { sign:1, value:0, unit:'', length:null, bound:null, period:null, direction:null, zero:kind === 'money', kind, free:z.free }, z.start);
      // "No processing fee or late fee" covers both.
      const next = parts[index + 1];
      if (!z.free && /^(?:or|या|அல்லது|లేదా)$/.test(part.joiner) && next && !read(next.text).amounts.length && !zeros(next.text, wide[index + 1]).length)
        for (const g of wide[index + 1].slice(0, 1)) out.push({ ...out.at(-1), key:g.key, also:g.also, extra:g.extra });
    }
    if (out.length > before && used.some(Boolean)) { carried = used.filter(Boolean); waiting = []; }
    else if (groups.length) { const main = groups.find(g => !g.inside) ?? groups[0]; if (/^(?:and|or|&|,|और|या|तथा|மற்றும்|அல்லது|మరియు|లేదా)$/.test(part.joiner) && bare(part.text, groups)) waiting.push(main); carried = bare(part.text, groups) ? [main] : []; }
    if (/^[.।;\n?!]$/.test(part.joiner)) waiting = [];
  });
  // "plus GST" may stand in the statement after the amount.
  for (const f of out) {
    if (f.denied) continue;
    let last = f.index;
    while (parts[last + 1] && !out.some(x => x.index === last + 1)) last++;
    const span = text.slice(parts[f.index].start, parts[last].end);
    f.basis = basis(span); f.whole = wholeSum(span);
  }
  return { masked, facts:out.filter(f => !f.denied), denied:out.filter(f => f.denied).map(f => f.key), conditional, stated, unclear, text };
}

const implied = { premium:['insurance','policy'], cover:['insurance','policy'], emi:['loan'], interest:['loan','deposit','card'], fee:['loan','card'], tenure:['loan'] };
const linkedAlike = (q, c, asked) => (c.via ?? []).every(w => asked.some(x => alike(x, w))) && (q.via ?? []).every(w => c.place.words.some(x => alike(x, w)));
const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
// Nothing that qualifies the amount may be dropped, added or denied.
const sameLimits = (q, c, asked) => q.refused === c.refused && q.whole === c.whole && sameSet(q.basis, c.basis) && c.tail.every(w => asked.some(x => alike(x.replace(/^non-?/, ''), w.replace(/^non-?/, ''))));
const generic = {
  fee:c => c.key?.startsWith('fee:'), rate:c => c.kind === '%', amount:c => c.kind === 'money', cost:c => c.key && isCost(c.key) && c.key !== 'emi', price:c => c.key?.startsWith('price of ') || c.key === 'cost',
  insurance:c => ['premium','cover'].includes(c.key) && !c.zero
};
// 2: the same subject. 1: a wider word for it. 0: a different or unproven subject.
function sameSubject(q, c, claim, asked) {
  const claimWords = words(claim.text), known = w => claimWords.some(x => alike(x, w));
  if ([...q.also].some(k => !claim.stated.has(k) && !(implied[(q.key ?? '').split(':')[0]] ?? []).includes(k))) return 0;
  if (q.key === 'other' && c.key === 'other') return [...q.extra].every(w => [...c.extra].some(x => alike(x, w))) ? 2 : 0;
  if (q.key === null && c.key === 'other' && !/(?<![a-z])(?:it|this|that)(?![a-z])/.test(asked.text) && [...c.extra].some(w => /[a-z]/.test(w) && !words(asked.text).some(x => alike(x, w)))) return 0;
  if (q.key === null || q.key === 'other') return [...q.lead, ...q.extra].every(w => c.place.words.some(x => alike(x, w))) && new Set(claim.facts.filter(f => f.kind !== 'length' || !f.side).map(f => f.key)).size <= 1 ? 1 : 0;
  if (c.key === null || c.key === 'other') return c.place.keys.has(q.key) && c.key === null || q.key === 'amount' || (q.key === 'rate' && c.kind === '%') ? 1 : 0;
  const extra = [...q.extra].filter(w => ![...c.extra].some(x => alike(x, w)));
  if (extra.some(w => !known(w) || claim.facts.some(f => f !== c && f.extra && [...f.extra].some(x => alike(x, w))))) return 0;
  if (q.key === 'price of item') return c.key === q.key && !extra.length ? 2 : 0;
  if (q.key === c.key) return 2;
  return generic[q.key]?.(c) ? 1 : 0;
}
const sameValue = (q, c) => q.kind === 'none' || c.kind === 'none' ? q.kind === c.kind : q.zero && c.zero ? true :
  q.sign === c.sign && q.value === c.value && q.unit === c.unit && q.length === c.length;
const agrees = (q, c, name, field) => (q[field] ?? null) === (c[field] ?? null) ||
  ((c[field] ?? null) === null ? c.loose.has(name + ':' + q[field]) : (q[field] ?? null) === null && q.loose.has(name + ':' + c[field]));
const often = f => new Set([...(f.period ? ['often:' + f.period] : []), ...[...f.loose].filter(x => x.startsWith('often:'))]);

// True when every value the question states belongs to the same subject in the promise,
// for the same period and under the same conditions.
export function sameFacts(question, claimText) {
  const asked = facts(question), claim = facts(claimText);
  const claimed = words(claim.text), inClaim = w => claimed.some(x => alike(x, w));
  const topics = words(asked.text).filter(w => !small.has(w));
  if ((asked.unclear && asked.unclear !== 'unknown' || asked.unclear && topics.some(inClaim)) && !(claim.unclear && topics.every(inClaim))) return false;
  const taken = presumes(asked.text), strict = asked.facts.length > 0 || taken;
  if (strict && !samePolarity(asked.masked, claim.masked, w => small.has(w) && !/^(?:(?:in|ex)clu|guarant|requir|fixed)/.test(w))) return false;
  // "When do I pay the late fee?" assumes there is one.
  if (taken && claim.facts.some(c => c.zero && c.key && asked.stated.has(c.key) && !asked.facts.some(q => q.key === c.key))) return false;
  if (taken && !yesNo(asked.text) && words(asked.text).some(w => /[a-z]/.test(w) && open(w) && !NEUTRAL.has(w) && !inClaim(w) && !phrases(asked.text).some(g => words(asked.text.slice(g.start, g.end)).includes(w)))) return false;
  if (!asked.facts.length) return true;
  const inquiry = /^\s*what\s+(?:if|happens)/.test(asked.text);
  if (!inquiry && asked.facts.some(f => f.kind !== 'length') && asked.conditional !== claim.conditional) return false;
  if (asked.conditional && !inquiry) {
    const tail = asked.text.slice(asked.text.search(new RegExp(CONDITION, 'u')));
    if (words(tail).some(w => !small.has(w) && !described(w) && !inClaim(w))) return false;
  }
  let at = 0;
  return asked.facts.every(q => {
    // "Are the visits free?" asks about something the promise mentions without a price.
    if (q.free && !/waive|exempt/.test(asked.text) && q.key?.startsWith('price of ') !== false && !claim.denied.length) {
      const about = q.key === 'price of item' ? [...q.extra].every(inClaim) : q.key ? claim.stated.has(q.key.slice(9)) : q.lead.length > 0 && q.lead.every(w => words(claim.text).some(x => alike(x, w)));
      if (about && !claim.facts.some(c => c.zero || ['money','%'].includes(c.kind))) return true;
    }
    let near = claim.facts.map((c, i) => ({ c, i, level:sameSubject(q, c, claim, asked) })).filter(x => x.level);
    if (!near.length) return false;
    const askedWords = words(asked.text);
    if (near.some(x => x.level === 2)) near = near.filter(x => x.level === 2);
    const everyPhase = near.filter(({ c }) => c.place.groups === q.place.groups);
    if (q.kind !== 'length') {
      near = near.filter(({ c }) => c.kind !== 'length' && q.place.change === c.place.change && q.place.phase === c.place.phase && q.place.groups === c.place.groups && (!c.place.only || q.place.only || c.place.phase || c.place.groups));
      const linked = near.filter(({ c }) => q.lengths.every(l => c.lengths.includes(l)));
      if (linked.length) near = linked;
    }
    // Compare like with like: a monthly amount with monthly amounts, money with money.
    // Without a stated phase or length, a value that applies only for a while is not the answer.
    const rival = (q.place.phase || q.lengths.length || q.kind === 'length' ? near : everyPhase).filter(({ c }) => (c.kind === q.kind || (q.zero || c.zero) && c.kind !== 'length' && c.kind !== 'none') && (![...often(q)].length || ![...often(c)].length || [...often(q)].some(p => often(c).has(p))));
    const match = near.filter(({ c }) => sameValue(q, c) && linkedAlike(q, c, askedWords) && sameLimits(q, c, askedWords) && (q.zero || agrees(q, c, 'bound', 'bound') && agrees(q, c, 'direction', 'direction')) && (q.zero && !q.period && !c.period || agrees(q, c, 'often', 'period')));
    const ordered = q.key === null ? match.filter(x => x.i >= at) : match;
    if (!ordered.length) return false;
    // Two different values for one subject: the question must state them all to be clear.
    if (!q.side && rival.some(({ c }) => c.refused === q.refused && !asked.facts.some(other => other.key === q.key && sameValue(other, c)))) return false;
    if (q.key === null) at = ordered[0].i;
    return true;
  });
}
