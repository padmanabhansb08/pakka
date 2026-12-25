// Compares the money, time and scale words of a suggested question with its promise.
const units = {
  half: ['half[ -]?year','छमाही'],
  quarter: ['quarter','तिमाही','காலாண்டு','త్రైమాసిక'],
  year: ['years?\\b','yearly','annual','annum','yrs?\\b','p\\.?a\\b','साल','वर्ष','वार्षिक','ஆண்டு','வருட','ఏడాది','సంవత్సర','వార్షిక','বছর','বার্ষিক','ವರ್ಷ','ವಾರ್ಷಿಕ','വർഷ','വാർഷിക','વર્ષ','વાર્ષિક','ਸਾਲ','ବର୍ଷ','ବାର୍ଷିକ'],
  month: ['month','p\\.?m\\b','महीन','महिन','माह','मासिक','மாத','నెల','মাস','ತಿಂಗಳ','ಮಾಸಿಕ','മാസ','મહિન','માસિક','ਮਹੀਨ','ମାସ'],
  week: ['week','सप्ताह','हफ\u093c?्त','வார','వారం','সপ্তাহ','ವಾರದ','ആഴ്ച','અઠવાડિ','ਹਫ\u0a3c?ਤ','ସପ୍ତାହ'],
  day: ['days?\\b','daily','दिन','दैनिक','நாள்','நாட்','దిన','రోజు','দিন','ದಿನ','ദിവസ','દિવસ','ਦਿਨ','ଦିନ'],
  thousand: ['thousand','हज\u093c?ार','ஆயிர','వేల','వెయ్యి','হাজার','ಸಾವಿರ','ആയിര','હજાર','ਹਜ\u0a3c?ਾਰ','ହଜାର'],
  lakh: ['lakhs?\\b','lacs?\\b','लाख','லட்ச','లక్ష','লাখ','লক্ষ','ಲಕ್ಷ','ലക്ഷ','લાખ','ਲੱਖ','ଲକ୍ଷ'],
  crore: ['crores?\\b','cr\\b','करोड','கோடி','కోటి','కోట్ల','কোটি','ಕೋಟಿ','കോടി','કરોડ','ਕਰੋੜ','କୋଟି'],
  million: ['million','mn\\b'],
  billion: ['billion','bn\\b'],
  percent: ['%','per ?cent','प्रतिशत','फ\u093c?ीसदी','சதவீத','விழுக்காடு','శాతం']
};
const normal = text => text.normalize('NFC').toLowerCase();
// English words must start at a word boundary, so "today" is not a day and "2cr" still counts.
const pattern = new RegExp('(?<number>\\p{N}+(?:[.,]\\p{N}+)*)|' + Object.entries(units).map(([name, words]) =>
  '(?<' + name + '>' + words.map(w => /^[a-z]/.test(w) ? '(?<![a-z])' + w : normal(w)).join('|') + ')').join('|'), 'gu');

export function termsIn(text) {
  return [...normal(text).matchAll(pattern)].map(({ groups }) => {
    const [name, value] = Object.entries(groups).find(([, v]) => v !== undefined);
    return name === 'number' ? value.replace(/,/g, '') : name;
  });
}
// True when the question uses only terms from the promise, in the same order.
export function sameTerms(question, claim) {
  const known = termsIn(claim);
  let at = 0;
  return termsIn(question).every(term => (at = known.indexOf(term, at) + 1) > 0);
}
