export const examples = {
  loan: {
    name: "Personal loan",
    pitch: "There’s no processing fee. Your EMI is ₹8,885. You get free insurance.",
    terms: "1.1 Loan amount: ₹1,00,000.\n2.1 A processing fee of ₹2,000 is deducted upfront.\n3.1 Repayment: 12 monthly instalments of ₹8,885.",
    numbers: [100000, 2000, 8885, 12],
    // What Sarvam 105B and Sarvam Prism returned for this pitch and these terms on 26 December 2026,
    // copied as it was. The page shows it before the first check. Run the check again if either changes.
    saved: [
      { claim:'There’s no processing fee', verdict:'contradicted', probability:0.9636899828910828, topChoice:'contradicted',
        question:'Is there a processing fee?', line:2, quote:'2.1 A processing fee of ₹2,000 is deducted upfront.' },
      { claim:'Your EMI is ₹8,885', verdict:'supported', probability:0.9466259479522705, topChoice:'supported',
        question:'What is your EMI?', line:3, quote:'3.1 Repayment: 12 monthly instalments of ₹8,885.' },
      { claim:'You get free insurance', verdict:'missing', probability:0.9674212336540222, topChoice:'missing',
        question:'Do you get free insurance?', quote:'' }
    ]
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
export const speechLanguages = ['en-IN', ...Object.keys(scripts), 'mr-IN', 'as-IN'];
// Bulbul has no Assamese voice, so an Assamese report is read on screen only.
export const voicedLanguages = speechLanguages.filter(id => id !== 'as-IN');
// Marathi shares Devanagari with Hindi. These words, and the letter ळ, tell it apart.
const marathi = /ळ|(?<![\p{L}\p{M}])(?:आहे|आहेत|आणि|नाही)(?![\p{L}\p{M}])/u;
// Assamese shares the Bengali script. The letters ৰ and ৱ, and these words, tell it apart.
const assamese = /[ৰৱ]|(?<![\p{L}\p{M}])(?:নালাগে|নহ(?:\u09DF|\u09AF\u09BC)|হৈছে|লাগিব|কিমান|মাচুল)(?![\p{L}\p{M}])/u;
const sharedScript = { 'mr-IN':'hi-IN', 'as-IN':'bn-IN' };
const scriptOf = id => scripts[sharedScript[id] || id];
// Use an Indian-language voice only when every promise is written in that script.
export function speechLanguage(claims) {
  const found = Object.keys(scripts).find(id => claims.length && claims.every(claim => scripts[id].test(claim))) || 'en-IN';
  if (found === 'bn-IN' && claims.some(claim => assamese.test(claim))) return 'as-IN';
  return found === 'hi-IN' && claims.some(claim => marathi.test(claim)) ? 'mr-IN' : found;
}

// A short Assamese promise may have neither letter, so the rest of the pitch is asked too.
export function claimLanguage(claim, pitch = claim) {
  const own = speechLanguage([claim]);
  return own === 'bn-IN' && assamese.test(pitch) ? 'as-IN' : own;
}

// The fallback question, in the language of the promise. A promise with no Indian script
// of its own ("EMI ₹8,885") follows the pitch around it.
export const reviewQuestions = {
  'as-IN':'কোনটো দফাত এই প্ৰতিশ্ৰুতি আৰু ইয়াৰ চৰ্তসমূহ উল্লেখ আছে?',
  'hi-IN':'यह वादा और इसकी शर्तें किस खंड में लिखी हैं?', 'ta-IN':'இந்த வாக்குறுதி எந்தப் பிரிவில் உள்ளது?',
  'te-IN':'ఈ హామీ, దాని షరతులు ఏ నిబంధనలో ఉన్నాయి?', 'bn-IN':'এই প্রতিশ্রুতি ও তার শর্তগুলি কোন ধারায় আছে?',
  'kn-IN':'ಈ ಭರವಸೆ ಮತ್ತು ಅದರ ಷರತ್ತುಗಳು ದಾಖಲೆಯ ಯಾವ ಭಾಗದಲ್ಲಿವೆ?', 'ml-IN':'ഈ വാഗ്ദാനവും അതിന്റെ വ്യവസ്ഥകളും രേഖയുടെ ഏത് ഭാഗത്താണ്?',
  'gu-IN':'આ વચન અને તેની શરતો કઈ કલમમાં છે?', 'pa-IN':'ਇਹ ਵਾਅਦਾ ਅਤੇ ਇਸ ਦੀਆਂ ਸ਼ਰਤਾਂ ਕਿਸ ਧਾਰਾ ਵਿੱਚ ਹਨ?',
  'od-IN':'ଏହି ପ୍ରତିଶ୍ରୁତି ଓ ଏହାର ସର୍ତ୍ତଗୁଡ଼ିକ କେଉଁ ଧାରାରେ ଅଛି?', 'mr-IN':'हे आश्वासन आणि त्याच्या अटी कोणत्या कलमात आहेत?'
};
function languageOf(claim, pitch) {
  const own = claimLanguage(claim, pitch);
  if (own !== 'en-IN') return own;
  const latin = (pitch.match(/\p{Script=Latin}/gu) || []).length, letters = (pitch.match(/\p{L}/gu) || []).length;
  return latin * 2 < letters ? speechLanguage([pitch]) : own;
}
export const reviewQuestion = (claim, pitch = claim) => reviewQuestions[languageOf(claim, pitch)] || questions.review;
// Mixed wording such as "क्या processing fee शून्य है?" is normal. An English question
// with one Hindi word is not a Hindi question.
// A usable question has words, not only symbols: at least two, with two letters or more.
export const hasWords = text => (text.match(/\p{L}[\p{L}\p{M}]+/gu) || []).length > 1;
export function sameLanguage(question, claim, pitch = claim) {
  const count = pattern => (question.match(pattern) || []).length;
  const script = scriptOf(languageOf(claim, pitch));
  const all = count(/[\p{L}\p{M}]/gu);
  return script ? all > 0 && count(new RegExp(script.source, 'gu')) >= all * .3 : all > 0 && count(/\p{Script=Latin}/gu) >= all * .7;
}

// Three minutes of speech measured at Bulbul's pace is 2,400 to 3,000 characters, and a fast
// talker says more. The pitch limit leaves room for that.
export const limits = { pitch: 5000, terms: 18000 };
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
export const pageOf = (terms, line) => terms.split(/\r?\n/).slice(0, line).reverse().map(s => /^\[Page (\d+)\]$/.exec(s)?.[1]).find(Boolean);

// The message is built from the checked promise and the document's own line. No model writes
// it, so an amount cannot change on the way to the agent.
const letters = {
  'en-IN':{ start:'Hello. Before I sign, please confirm these points in writing:', said:'You said', says:'The document says', page:'page', line:'line',
    contradicted:'Which one is correct?', missing:'I could not find this in the document. Please show me where it is written, or confirm it in writing.',
    review:'This is not clear to me in the document. Please explain it in writing.', end:'I will decide after I get your written reply. Thank you.' },
  'hi-IN':{ start:'नमस्ते। हस्ताक्षर करने से पहले कृपया ये बातें लिखित में पक्की कर दें:', said:'आपने कहा था', says:'दस्तावेज़ में लिखा है', page:'पेज', line:'लाइन',
    contradicted:'इनमें से सही क्या है?', missing:'यह मुझे दस्तावेज़ में नहीं मिला। कृपया दिखाएं कि यह कहाँ लिखा है, या इसे लिखित में पक्का करें।',
    review:'दस्तावेज़ में यह बात मुझे साफ़ नहीं है। कृपया लिखित में समझाएं।', end:'आपका लिखित जवाब मिलने के बाद ही फ़ैसला होगा। धन्यवाद।' },
  'ta-IN':{ start:'வணக்கம். கையெழுத்திடும் முன், இவற்றை எழுத்துப்பூர்வமாக உறுதிப்படுத்துங்கள்:', said:'நீங்கள் சொன்னது', says:'ஆவணத்தில் உள்ளது', page:'பக்கம்', line:'வரி',
    contradicted:'இவற்றில் எது சரி?', missing:'இது ஆவணத்தில் எனக்குக் கிடைக்கவில்லை. எங்கே எழுதப்பட்டுள்ளது என்று காட்டுங்கள், அல்லது எழுத்துப்பூர்வமாக உறுதிப்படுத்துங்கள்.',
    review:'ஆவணத்தில் இது எனக்குத் தெளிவாக இல்லை. எழுத்துப்பூர்வமாக விளக்குங்கள்.', end:'உங்கள் எழுத்துப்பூர்வமான பதிலுக்குப் பிறகே முடிவு செய்வேன். நன்றி.' },
  'te-IN':{ start:'నమస్తే. సంతకం చేసే ముందు, దయచేసి ఈ విషయాలను రాతపూర్వకంగా నిర్ధారించండి:', said:'మీరు చెప్పింది', says:'పత్రంలో ఉన్నది', page:'పేజీ', line:'లైన్',
    contradicted:'వీటిలో ఏది సరైనది?', missing:'ఇది నాకు పత్రంలో కనిపించలేదు. ఎక్కడ రాసి ఉందో చూపించండి, లేదా రాతపూర్వకంగా నిర్ధారించండి.',
    review:'పత్రంలో ఇది నాకు స్పష్టంగా లేదు. దయచేసి రాతపూర్వకంగా వివరించండి.', end:'మీ రాతపూర్వక సమాధానం తర్వాతే నిర్ణయం తీసుకుంటాను. ధన్యవాదాలు.' },
  'as-IN':{ start:'নমস্কাৰ। মই চহী কৰাৰ আগতে, অনুগ্ৰহ কৰি এই বিষয়বোৰ লিখিতভাৱে নিশ্চিত কৰক:', said:'আপুনি কৈছিল', says:'নথিপত্ৰখনত কোৱা হৈছে', page:'পৃষ্ঠা', line:'শাৰী', contradicted:'কোনটো শুদ্ধ?', missing:'মই এইটো নথিপত্ৰত বিচাৰি পোৱা নাই। অনুগ্ৰহ কৰি মোক দেখুৱাওক ই ক\'ত লিখা আছে, অথবা লিখিতভাৱে নিশ্চিত কৰক।', review:'এইটো মোৰ বাবে নথিপত্ৰখনত স্পষ্ট নহয়। অনুগ্ৰহ কৰি ইয়াক লিখিতভাৱে বুজাই দিয়ক।', end:'আপোনাৰ লিখিত উত্তৰ পোৱাৰ পিছত মই সিদ্ধান্ত ল\'ম। ধন্যবাদ।' },
  'bn-IN':{ start:'নমস্কার। স্বাক্ষর করার আগে, অনুগ্রহ করে এই বিষয়গুলি লিখিতভাবে নিশ্চিত করুন:', said:'আপনি বলেছিলেন', says:'দলিল বলে', page:'পৃষ্ঠা', line:'পংক্তি', contradicted:'কোনটি সঠিক?', missing:'আমি নথিতে এটি খুঁজে পাইনি। অনুগ্রহ করে আমাকে দেখান যে এটি কোথায় লেখা আছে, অথবা লিখিতভাবে নিশ্চিত করুন।', review:'আমি এই নথিতে এটি স্পষ্ট বুঝতে পারছি না। অনুগ্রহপূর্বক লিখিত আকারে ব্যাখ্যা করুন।', end:'আপনার লিখিত উত্তর পেলে আমি সিদ্ধান্ত নিচ্ছি। ধন্যবাদ।' },
  'mr-IN':{ start:'नमस्कार. मी सहमती देण्यापूर्वी, कृपया या मुद्द्यांची लेखी पुष्टी करा:', said:'तुम्ही म्हणालात', says:'दस्तऐवज म्हणतो', page:'पृष्ठ', line:'ओळी', contradicted:'कोणते योग्य आहे?', missing:'मला हे दस्तऐवजात सापडले नाही. ते कुठे लिहिले आहे ते कृपया मला दाखवा, किंवा लेखी स्वरूपात त्याची पुष्टी करा.', review:'मला या दस्तऐवजात ते स्पष्ट नाही. कृपया ते लेखी स्वरूपात स्पष्ट करा.', end:'तुमचा लेखी प्रतिसाद मिळाल्यावर मी निर्णय घेईन. धन्यवाद.' },
  'gu-IN':{ start:'નમસ્કાર. હસ્તાક્ષર કરતા પહેલા, કૃપા કરીને આ મુદ્દાઓને લેખિતમાં પુષ્ટિ કરો:', said:'તમે કહ્યું', says:'દસ્તાવેજ કહે છે', page:'પાનું', line:'પંક્તિ', contradicted:'કયું સાચું છે?', missing:'મને આ દસ્તાવેજમાં મળ્યું નહીં. મહેરબાની કરીને મને તે ક્યાં લખાયેલું છે તે બતાવો, અથવા લેખિતમાં તેની પુષ્ટિ કરો.', review:'મને આ દસ્તાવેજમાં સ્પષ્ટ નથી. મહેરબાની કરીને તેને લેખિતમાં સમજાવો.', end:'તમારો લેખિત જવાબ મળ્યા બાદ હું નિર્ણય લઈશ. આભાર.' },
  'kn-IN':{ start:'ನಮಸ್ಕಾರ. ಸಹಿ ಮಾಡುವ ಮೊದಲು, ದಯವಿಟ್ಟು ಈ ಅಂಶಗಳನ್ನು ಬರವಣಿಗೆಯಲ್ಲಿ ದೃಢೀಕರಿಸಿ:', said:'ನೀವು ಹೇಳಿದಿರಿ', says:'ದಾಖಲೆಯಲ್ಲಿ ಹೀಗೆ ಬರೆಯಲಾಗಿದೆ', page:'ಪುಟ', line:'ಸಾಲು', contradicted:'ಯಾವುದು ಸರಿ?', missing:'ದಸ್ತಾವೇಜಿನಲ್ಲಿ ಇದು ದೊರಕಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಅದು ಎಲ್ಲಿ ಬರೆಯಲಾಗಿದೆ ಎಂದು ತೋರಿಸಿ, ಅಥವಾ ಬರವಣಿಗೆಯಲ್ಲಿ ದೃಢೀಕರಿಸಿ.', review:'ನನಗೆ ಈ ದಾಖಲೆಯಲ್ಲಿ ಸ್ಪಷ್ಟತೆ ಇಲ್ಲ. ದಯವಿಟ್ಟು ಅದನ್ನು ಬರವಣಿಗೆಯಲ್ಲಿ ವಿವರಿಸಬೇಕು.', end:'ನಿಮ್ಮ ಲಿಖಿತ ಉತ್ತರ ಬಂದ ನಂತರ ನಾನು ನಿರ್ಧರಿಸುತ್ತೇನೆ. ಧನ್ಯವಾದಗಳು.' },
  'ml-IN':{ start:'നമസ്കാരം. ഒപ്പിടുന്നതിന് മുമ്പ്, ഈ കാര്യങ്ങൾ രേഖാമൂലം സ്ഥിരീകരിക്കുക:', said:'താങ്കൾ പറഞ്ഞു', says:'രേഖയിൽ പറയുന്നു', page:'പേജ്', line:'വരി', contradicted:'ഏതാണ് ശരിയായിട്ടുള്ളത്?', missing:'എനിക്ക് പ്രമാണത്തിൽ ഇത് കണ്ടെത്താൻ സാധിച്ചില്ല. അത് എവിടെയാണ് എഴുതിയിരിക്കുന്നതെന്ന് കാണിച്ചുതരാമോ? അല്ലെങ്കിൽ എഴുത്തിലൂടെ സ്ഥിരീകരിക്കാമോ?', review:'എനിക്ക് പ്രമാണത്തിൽ ഇത് വ്യക്തമല്ല. ദയവായി അത് എഴുത്തിലൂടെ വിശദീകരിക്കാമോ?', end:'താങ്കളുടെ രേഖാമൂലമുള്ള മറുപടി ലഭിച്ചതിനു ശേഷം ഞാൻ തീരുമാനിക്കാം. നന്ദി.' },
  'pa-IN':{ start:'ਨਮਸਕਾਰ। ਹਸਤਾਖਰ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ, ਕਿਰਪਾ ਕਰਕੇ ਇਹਨਾਂ ਬਿੰਦੂਆਂ ਨੂੰ ਲਿਖਤੀ ਰੂਪ ਵਿੱਚ ਪੁਸ਼ਟੀ ਕਰੋ:', said:'ਤੁਸੀਂ ਕਿਹਾ ਸੀ', says:'ਦਸਤਾਵੇਜ਼ ਕਹਿੰਦਾ ਹੈ', page:'ਪੰਨਾ', line:'ਲਾਈਨ', contradicted:'ਕਿਹੜਾ ਸਹੀ ਹੈ?', missing:'ਇਹ ਦਸਤਾਵੇਜ਼ ਵਿੱਚ ਨਹੀਂ ਮਿਲਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਮੈਨੂੰ ਦੱਸੋ ਕਿ ਇਹ ਕਿੱਥੇ ਲਿਖਿਆ ਗਿਆ ਹੈ, ਜਾਂ ਲਿਖਤੀ ਰੂਪ ਵਿੱਚ ਇਸਦੀ ਪੁਸ਼ਟੀ ਕਰੋ।', review:'ਮੈਨੂੰ ਇਸ ਦਸਤਾਵੇਜ਼ ਵਿੱਚ ਇਹ ਸਪੱਸ਼ਟ ਨਹੀਂ ਹੋਇਆ। ਕਿਰਪਾ ਕਰਕੇ ਇਸਨੂੰ ਲਿਖਤੀ ਰੂਪ ਵਿੱਚ ਸਮਝਾਓ।', end:'ਤੁਹਾਡਾ ਲਿਖਤੀ ਜਵਾਬ ਮਿਲਣ ਤੋਂ ਬਾਅਦ ਹੀ ਫ਼ੈਸਲਾ ਹੋਵੇਗਾ। ਧੰਨਵਾਦ।' },
  'od-IN':{ start:'ନମସ୍କାର। ମୁଁ ସ୍ୱାକ୍ଷର କରିବା ପୂର୍ବରୁ, ଦୟାକରି ଏହି ବିଷୟଗୁଡ଼ିକୁ ଲିଖିତ ଭାବରେ ନିଶ୍ଚିତ କରନ୍ତୁ।', said:'ଆପଣ କହିଲେ', says:'ଦସ୍ତାବିଜରେ ଲେଖାଅଛି', page:'ପୃଷ୍ଠା', line:'ଧାଡ଼ି', contradicted:'କେଉଁଟି ସଠିକ୍?', missing:'ମୁଁ ଦସ୍ତାବେଜ ଭିତରେ ଏହା ପାଇଲି ନାହିଁ। ଦୟାକରି ମୋତେ ଦେଖାନ୍ତୁ ଏହା କେଉଁଠାରେ ଲେଖାଯାଇଛି, କିମ୍ବା ଲିଖିତ ଭାବରେ ଏହାକୁ ନିଶ୍ଚିତ କରନ୍ତୁ।', review:'ମୋତେ ଏହି ଦସ୍ତାବିଜରେ ଏହା ସ୍ପଷ୍ଟ ଭାବରେ ବୁଝାପଡୁନାହିଁ। ଦୟାକରି ଏହାକୁ ଲିଖିତ ଭାବରେ ବୁଝାନ୍ତୁ।', end:'ଆପଣଙ୍କର ଲିଖିତ ଉତ୍ତର ପାଇବା ପରେ ମୁଁ ନିଷ୍ପତ୍ତି ନେବି। ଧନ୍ୟବାଦ।' }
};
export function writtenRequest(items, terms) {
  const open = items.filter(item => item.verdict !== 'supported');
  if (!open.length) return '';
  const t = letters[speechLanguage(items.map(item => item.claim))] || letters['en-IN'];
  return [t.start, ...open.map((item, i) => {
    const page = item.quote && pageOf(terms, item.line);
    return [(i + 1) + '. ' + t.said + ': “' + item.claim.replace(/\s+/g, ' ') + '”',
      ...(item.quote ? [t.says + ' (' + (page ? t.page + ' ' + page + ', ' : '') + t.line + ' ' + item.line + '): “' + item.quote.trim() + '”'] : []),
      t[item.verdict]].join('\n');
  }), t.end].join('\n\n');
}
// What Listen says before each question. Outside English, Hindi and Tamil these, and the
// letters for bn, mr, gu, kn, ml, pa and od, came from Sarvam Translate and are unreviewed.
export const spokenWords = {
  'en-IN':{ contradicted:'Contradicted', supported:'Supported', missing:'Not mentioned', review:'Needs review', ask:'Ask the agent' },
  'hi-IN':{ contradicted:'दस्तावेज़ इससे अलग बात कहता है', supported:'दस्तावेज़ इसकी पुष्टि करता है', missing:'दस्तावेज़ में इसका ज़िक्र नहीं है', review:'इसे खुद जाँच लें', ask:'एजेंट से पूछें' },
  'ta-IN':{ contradicted:'ஆவணத்துடன் முரண்படுகிறது', supported:'ஆவணம் உறுதிப்படுத்துகிறது', missing:'ஆவணத்தில் குறிப்பிடப்படவில்லை', review:'சரிபார்க்க வேண்டும்', ask:'முகவரிடம் கேளுங்கள்' },
  'bn-IN':{ contradicted:'নথিটি ভিন্ন কিছু বলে', supported:'দলিলটি এটি নিশ্চিত করে', missing:'নথিতে এর উল্লেখ নেই', review:'অনুগ্রহপূর্বক এটি নিজে দেখুন', ask:'প্রতিনিধিকে জিজ্ঞাসা করুন' },
  'mr-IN':{ contradicted:'दस्तऐवजात काहीतरी वेगळे म्हटले आहे', supported:'दस्तऐवजाद्वारे याची पुष्टी होते', missing:'दस्तऐवजात याचा उल्लेख नाही', review:'कृपया हे स्वतः तपासा', ask:'प्रतिनिधीला विचारा' },
  'gu-IN':{ contradicted:'દસ્તાવેજ કંઈક અલગ કહે છે', supported:'દસ્તાવેજ તેની પુષ્ટિ કરે છે', missing:'દસ્તાવેજમાં આનો ઉલ્લેખ નથી', review:'મહેરબાની કરીને તમે આ જાતે તપાસ કરજો', ask:'એજન્ટને પૂછો' },
  'kn-IN':{ contradicted:'ಆ ದಸ್ತಾವೇಜು ಬೇರೆಯೇ ಹೇಳುತ್ತದೆ', supported:'ಆ ದಸ್ತಾವೇಜು ಅದನ್ನು ದೃಢೀಕರಿಸುತ್ತದೆ', missing:'ಆ ದಸ್ತಾವೇಜಿನಲ್ಲಿ ಇದರ ಉಲ್ಲೇಖವಿಲ್ಲ', review:'ದಯವಿಟ್ಟು ಇದನ್ನು ನೀವೇ ಪರಿಶೀಲಿಸಿ', ask:'ಪ್ರತಿನಿಧಿಗೆ ಕೇಳಿ' },
  'ml-IN':{ contradicted:'രേഖ വ്യത്യസ്തമായ എന്തോ പറയുന്നു', supported:'ആ രേഖ അത് സ്ഥിരീകരിക്കുന്നു', missing:'രേഖയിൽ ഇത് പരാമർശിച്ചിട്ടില്ല', review:'ഇത് ഒന്ന് പരിശോധിച്ചു നോക്കാമോ?', ask:'ഏജന്റിനോട് ചോദിക്കൂ' },
  'pa-IN':{ contradicted:'ਦਸਤਾਵੇਜ਼ ਕੁਝ ਵੱਖਰਾ ਕਹਿੰਦਾ ਹੈ', supported:'ਦਸਤਾਵੇਜ਼ ਇਸ ਦੀ ਪੁਸ਼ਟੀ ਕਰਦਾ ਹੈ', missing:'ਦਸਤਾਵੇਜ਼ ਵਿੱਚ ਇਸ ਦਾ ਜ਼ਿਕਰ ਨਹੀਂ ਹੈ', review:'ਕਿਰਪਾ ਕਰਕੇ ਤੁਸੀਂ ਇਹ ਆਪਣੇ ਆਪ ਦੇਖ ਲਵੋ', ask:'ਏਜੰਟ ਨੂੰ ਪੁੱਛੋ' },
  'od-IN':{ contradicted:'ଦସ୍ତାବିଜରେ କିଛି ଭିନ୍ନ କଥା ଅଛି', supported:'ଦସ୍ତାବିଜ ଏହା ନିଶ୍ଚିତ କରେ', missing:'ଦସ୍ତାବିଜରେ ଏହାର ଉଲ୍ଲେଖ ନାହିଁ', review:'ଦୟାକରି ଆପଣ ନିଜେ ଯାଞ୍ଚ କରି ଦେଖନ୍ତୁ', ask:'ପ୍ରତିନିଧିଙ୍କୁ ପଚାରନ୍ତୁ' },
  'te-IN':{ contradicted:'ఆ పత్రం భిన్నమైన విషయాన్ని చెబుతుంది', supported:'ఆ పత్రం దానిని ధృవీకరిస్తుంది', missing:'ఆ పత్రంలో దీని గురించి ప్రస్తావన లేదు', review:'దయచేసి మీరు దీన్ని మీరే పరిశీలించండి', ask:'ప్రతినిధిని అడగండి' }
};
export function exampleFor(doc) {
  return Object.values(examples).find(sample => sample.terms === doc.trim());
}

const normalize = text => text.trim().toLowerCase().replace(/[’]/g, "'").replace(/[.!?।]+$/, "").replace(/\s+/g, " ");
const amount = s => Number(s.replace(/[₹,\s]/g, ""));
const moneyToken = /₹\s*(?:[1-9]\d{0,2}(?:,\d{2})*,\d{3}|\d+)/;
// A break separates two promises only if the text after it can stand alone. Text that opens
// with a condition, an adverb ("Exclusively"), a participle ("Limited to", "Payable from") or a
// word pointing back ("This", "It") depends on the promise before it. When unsure, the text
// stays together: a longer claim goes to review, while a lost condition can mislead.
const end = '(?![\\p{L}\\p{M}\\p{N}])';
const opens = words => new RegExp('^(?:' + words + ')' + end, 'iu');
const subordinate = opens("if|unless|until|till|when|while|whenever|once|after|before|as long as|so long as|provided|providing|because|since|though|although|but|except|where|which|who");
const preposition = opens('for|from|within|with|without|during|per|on|up ?to|in|at|to|by|of|under|over|above|below|through|between|and|or|plus|minus|less|then|than|as|not');
// "First month only" limits the promise before it. "First month free" is a promise of its own.
const period = opens('new|select|selected|existing|first|initial|introductory|promotional|special|trial|temporary');
const giveaway = /(?<![\p{L}])(?:free|zero|nil|no)(?![\p{L}])/iu;
const qualifier = opens('only|just|valid|subject|conditions?|terms|t&c|min|max|minimum|maximum|extra|additional|starting|thereafter|afterwards|later|केवल|सिर्फ\u093c?|लेकिन|अगर|यदि|बशर्ते|ஆனால்|மட்டும்|sirf|kewal|agar|lekin|pehle');
const adverb = /^(?!(?:month|year|quarter|week|dai|half-year|ear|fami|low-?est|on)ly)\p{L}{3,}ly(?![\p{L}])/iu;
const participle = /^(?!(?:guarante|unlimit|assur|includ|cover)ed)\p{L}{3,}(?:ed|ing|able|ible)(?![\p{L}])/iu;
const pointsBack = opens("it|its|that|this|these|those|such|same|the (?:same|above|offer|rate|amount|price|discount|benefit|deal)|offer|\\*");
const restricted = /(?<![\p{L}])(?:only|limited|restricted|exclusively|valid|applies|applicable|first|initial|introductory|until|till|expires?|ends?|subject|except|excludes?|excluding)(?![\p{L}])/iu;
const verb = /(?<![\p{L}])(?:is|are|was|were|am|will|would|can|cannot|could|may|must|shall|should|has|have|had|does|do|gets?|includes?|covers|pays|applies|applied|becomes|remains|stays|hai|hain|nahin?|milegi?a?|hogi?a?|lagegi?a?)(?![\p{L}])|(?:n|there|it|you|we|they)['’](?:t|s|re|ll|ve)(?![\p{L}])/iu;
const subject = /^(?:you|we|they|i)(?:['’]\p{L}+)?\s+\p{L}+/iu;
const money = /(?:₹|\$|(?<![\p{L}])(?:rs\.?|inr))\s*\p{N}|\p{N}\s*%/iu;
const product = /(?:fees?|charges?|penalt(?:y|ies)|insurance|cover|coverage|cashback|returns?|interest|emi|bonus|refunds?|treatment|warranty|cards?|gifts?|hospitals?|visits?|loans?)$/iu;
const unfinished = /(?<![\p{L}])(?:is|are|was|were|be|been|the|an?|of|to|for|with|and|or|not|no|never|your|our|my|by|in|on|at|from|than|any|some|every|each|this|that|only|about|if|when|has|have|had|gets?|gives?|charges?|pays?|offers?|includes?|provides?|needs?|wants?|takes?|promises?|receives?|covers?|means?|says?|will|can|do|does|did|cannot|[\p{L}]+n['’]t)$/iu;
const strip = text => text.trim().replace(/^(?:[•*▪‣·–—-]\s+|\p{N}+[.)]\s+|[([]\s*)+/u, '');
const sentence = text => strip(text).split(/[\n;।]|[.!?](?=\s|$)/u)[0].trim();
const clause = text => subject.test(text) || verb.test(text);
function dependent(text) {
  if (preposition.test(text) || subordinate.test(text) || qualifier.test(text) || adverb.test(text)) return true;
  if (period.test(text)) return !(giveaway.test(text) || clause(text)) || /(?<![\p{L}])(?:only|limited)(?![\p{L}])/iu.test(text);
  if (pointsBack.test(text)) return !/^(?:this|that|these|those|the|offer)\s+\p{L}+/iu.test(text) || restricted.test(text) || /^(?:this|that|these|those)\s+(?:is|are|was|will|can)(?![\p{L}])/iu.test(text);
  return participle.test(text) && !clause(text);
}
function independent(text) {
  if (dependent(text) || !/\s/.test(text)) return false;
  if (clause(text) || period.test(text) || /^(?:no|zero|nil|free|guaranteed|assured|unlimited)(?![\p{L}])/iu.test(text)) return true;
  if (/(?<![\p{L}])(?:for|from|after|to|till|until|per|on|with|customers?|employees?|members?|holders?)(?![\p{L}])/iu.test(text)) return false;
  return product.test(text) || money.test(text) && /^\p{L}/u.test(text) || /^(?:₹\s*)?[\d.,]+\s*%?\s+(?:returns?|interest|cashback|bonus|discount|refund)(?![\p{L}])/iu.test(text);
}
function finished(text) {
  const plain = strip(text);
  // "If you renew" still needs its main clause. "If you renew, insurance is free" has one.
  if (subordinate.test(plain) && !/,\s*\S+\s+\S+/.test(plain)) return false;
  if (preposition.test(plain) && !clause(plain)) return false;
  return !unfinished.test(plain) && !qualifier.test(plain);
}
const nouns = text => new Set((text.toLowerCase().match(/\p{L}{3,}/gu) || []).filter(w => !/^(?:the|you|your|our|and|for|only|first|month|months|year|years|can|are|will|have|has|get)$/.test(w)));
// A full stop in "Rs. 8,885", "12% p.a. for the first year" or a list number ("1. No fee")
// does not end the sentence.
function abbreviation(before, after) {
  return /^\s*\p{N}{1,2}$/u.test(before) && /^\s+\p{L}/u.test(after) ||
    /(?<![\p{L}\p{M}\p{N}])(?:rs|re|approx|max|min|रु|रू|ரூ|రూ|ರೂ|રૂ|രൂ|ਰੁ|টা|ଟ)$/iu.test(before) && /^\s*[₹\p{N}]/u.test(after) ||
    /(?<![\p{L}\p{N}])p\.\s?[amd]$/iu.test(before) && /^\s*[\p{Ll}(]/u.test(after);
}
// Indian scripts have no capital letters, so look at how each line ends. A line is complete
// if it ends with an amount or a common closing verb. When unsure, keep the lines together.
const complete = new RegExp('(?:\\p{N}%?|' + [
  'है','हैं','होगा','होगी','होंगे','मिलेगा','मिलेगी','मिलेंगे','लगेगा','लगेगी','सकते हैं','नहीं',
  'கிடையாது','இல்லை','உண்டு','உள்ளது','ஆகும்','கிடைக்கும்','தேவையில்லை','லாம்','இலவசம்',
  'లేదు','ఉంది','ఉంటుంది','తుంది','వచ్చు','ఉచితం','আছে','নেই','হবে','পাবেন','ಇಲ್ಲ','ಇದೆ','ತ್ತದೆ','ഇല്ല','ഉണ്ട്','ആണ്','ലഭിക്കും',
  'છે','નથી','મળશે','ਹੈ','ਹਨ','ਨਹੀਂ','ਮਿਲੇਗਾ','ਮਿਲੇਗੀ','ଅଛି','ନାହିଁ','ମିଳିବ'].join('|') + ')$', 'u');
const limiting = /सिर्फ|सिर्फ\u093c|केवल|पहले|पहली|लिए|अगर|यदि|बशर्ते|लेकिन|मगर|शर्त|மட்டும|முதல்|ஆனால்|நிபந்தனை|இருந்தால்|பிறகு|మాత్రమే|మొదటి|కానీ|అయితే|షరతు|শুধু|প্রথম|যদি|ಮಾತ್ರ|ಮೊದಲ|മാത്രം|ആദ്യ|ફક્ત|માત્ર|પ્રથમ|ਸਿਰਫ|ਪਹਿਲ|କେବଳ|ପ୍ରଥମ|কেৱল|মাথোন|প্ৰথম|কিন্তু|চৰ্ত/u;
const attached = /^(?:नहीं|न|प्रति|हर|இல்லை|கிடையாது|లేదు|নেই|না|ಇಲ್ಲ|ഇല്ല|નથી|ਨਹੀਂ|ନାହିଁ|নাই|নালাগে)(?![\p{L}\p{M}])/u;
function separateLines(before, after) {
  const next = after.trim().split(/[\n;।]|[.!?](?=\s|$)/u)[0].trim();
  return complete.test(before.trim()) && complete.test(next) && /\s/.test(next) && !attached.test(next) &&
    !limiting.test(next) && !/अगर|यदि|பிறகு|இருந்தால்|అయితే|যদি/u.test(before);
}
function carriesOn(before, separator, after) {
  const next = sentence(after), bullet = /^\s*(?:[•*▪‣·–—-]\s|\p{N}+[.)]\s)/u.test(after);
  if (/^\P{L}*\p{Lo}/u.test(next)) {
    if (qualifier.test(next)) return true;
    return !bullet && !separator.includes(';') && !separateLines(before, next);
  }
  if (dependent(next)) return true;
  if (separator.includes(';') || bullet) return false;
  // "The EMI is valid only for..." restricts the EMI promised on the line before.
  if (restricted.test(next) && [...nouns(next)].some(word => nouns(before).has(word))) return true;
  const last = strip(before);
  if (/\p{Lo}[\p{L}\p{M}]*$/u.test(last) ? !complete.test(last) : !finished(before)) return true;
  // Without a capital letter this may be one wrapped sentence, such as "You cannot claim / free
  // insurance". Separate it only when the line before has no such negation.
  if (!/^\P{L}*\p{Lu}/u.test(next) && (!/^(?:(?:no|free|zero|your?|there|we)(?![\p{L}])|\p{N})/iu.test(next) ||
      !independent(last) || /(?<![\p{L}])(?:not|never|cannot|without|nobody|\p{L}+n['’]t)(?![\p{L}])/iu.test(last))) return true;
  return !independent(next);
}
// "Limited to the first month." is a fragment even after a full stop.
function fragment(after) {
  const next = sentence(after);
  if (!next) return false;
  if (/^\P{L}*\p{Lo}/u.test(next)) return limiting.test(next) && !complete.test(next);
  return dependent(next) && !clause(next) && !money.test(next) && !/^(?:it|this|that)(?![\p{L}])/iu.test(next);
}
export function splitPitch(text) {
  const parts = [];
  let start = 0;
  for (const match of text.matchAll(/(?:[.!?।](?=\s|$)|[\n;])+/gu)) {
    const end = match.index + match[0].length, before = text.slice(start, match.index), after = text.slice(end);
    if (before.trim() && after.trim()) {
      const stop = match[0].match(/[.!?।]/g);
      if (stop ? !stop.includes('?') && (stop.join('') === '.' && abbreviation(before, after) || fragment(after)) : carriesOn(before, match[0], after)) continue;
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
