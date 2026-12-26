import test from 'node:test';
import assert from 'node:assert/strict';
import { speechLanguage, speechLanguages, reviewQuestion, sameLanguage, spokenWords, writtenRequest } from '../public/core.mjs';
import { questionProblem, sarvam } from '../sarvam.mjs';

const promises = {
  'hi-IN':'कोई प्रोसेसिंग फीस नहीं है', 'bn-IN':'কোনো প্রসেসিং ফি নেই', 'te-IN':'ప్రాసెసింగ్ ఫీజు లేదు',
  'mr-IN':'कोणतेही प्रक्रिया शुल्क नाही', 'gu-IN':'કોઈ પ્રોસેસિંગ ફી નથી', 'kn-IN':'ಯಾವುದೇ ಪ್ರೊಸೆಸಿಂಗ್ ಶುಲ್ಕ ಇಲ್ಲ',
  'ml-IN':'പ്രോസസ്സിംഗ് ഫീസ് ഇല്ല', 'pa-IN':'ਕੋਈ ਪ੍ਰੋਸੈਸਿੰਗ ਫੀਸ ਨਹੀਂ ਹੈ', 'od-IN':'କୌଣସି ପ୍ରୋସେସିଂ ଫି ନାହିଁ',
  'ta-IN':'செயலாக்கக் கட்டணம் கிடையாது'
};

test('each of ten Indian languages is recognised and answered in its own words', () => {
  const messages = new Set();
  for (const [language, claim] of Object.entries(promises)) {
    assert.equal(speechLanguage([claim]), language, claim);
    assert.ok(speechLanguages.includes(language));
    assert.ok(sameLanguage(reviewQuestion(claim), claim), language);
    assert.equal(Object.keys(spokenWords[language]).length, 5, language);
    const message = writtenRequest([{ claim, verdict:'missing' }], '');
    assert.doesNotMatch(message, /Before I sign/, language);
    messages.add(message.split('\n')[0]);
  }
  assert.equal(messages.size, 10);
});
test('Hindi is not mistaken for Marathi', () => {
  for (const claim of ['आपको मुफ्त बीमा मिलेगा', 'कोई शुल्क नहीं है', 'ना ही कोई शुल्क लगेगा'])
    assert.equal(speechLanguage([claim]), 'hi-IN', claim);
});
test('a question with English letters stuck inside an Indian word is rejected', () => {
  const claim = promises['kn-IN'];
  assert.equal(questionProblem('ಯಾವುದೇ ಪ್ರೊಸೆಸಿing ಶುಲ್ಕ ಇದೆಯೇ?', claim), 'garbled');
  assert.equal(questionProblem('ಯಾವುದೇ ಪ್ರೊಸೆಸಿಂಗ್ ಶುಲ್ಕ ಇದೆಯೇ?', claim), '');
  assert.notEqual(questionProblem('EMIக்கு கட்டணம் உள்ளதா?', promises['ta-IN']), 'garbled');
});

test('an unusable claim list is asked for once more, and only once', async () => {
  const claim = 'કોઈ પ્રોસેસિંગ ફી નથી.', question = 'શું કોઈ પ્રોસેસિંગ ફી છે?';
  const run = async lists => {
    let asked = 0;
    const service = sarvam('k', async url => new Response(JSON.stringify(url.includes('chat') ?
      { choices:[{ message:{ content:lists[asked++] } }] } : { answers:{} }), { status:200 }));
    const out = await service.check({ pitch:claim, terms:'Fee ₹5' });
    return { asked, question:out[0].question };
  };
  const good = JSON.stringify({ claims:[{ claim, question }] });
  const english = JSON.stringify({ claims:[{ claim:'No processing fee.', question:'Is there a fee?' }] });
  assert.equal((await run([good])).asked, 1);
  assert.equal((await run([english, good])).asked, 2);
  assert.equal((await run(['999999', '{"claims":'])).asked, 2);
});
