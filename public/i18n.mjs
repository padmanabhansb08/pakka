// Shows the interface in Hindi or Tamil. English stays in the page and in app.mjs, and this file
// swaps each known sentence. Anything unknown, such as the user's own text, is left alone.
// Text inside [translate=no], a text box or a quoted line is never touched.
const table = [
  ['Back to promise','वादे पर लौटें','வாக்குறுதிக்குத் திரும்பு'],
  ['Expand message','पूरा संदेश दिखाएँ','செய்தியை விரிவாக்கு'],
  ['Collapse message','संदेश छोटा करें','செய்தியைச் சுருக்கு'],
  ['Copied','कॉपी हो गया','நகலெடுக்கப்பட்டது'],
  ['Start my check','जाँच शुरू करें','சோதிக்கவும்'],
  ['Working…','काम जारी है…','செயல்படுகிறது…'],
  ['Check the fine print','शर्तें ध्यान से जाँचें','விதிகளைச் சரிபாருங்கள்'],
  ['Compare the sales pitch with the written terms before you sign.','हस्ताक्षर से पहले वादों को लिखित शर्तों से मिलाएँ।','கையெழுத்திடும் முன் வாக்குறுதிகளை எழுத்து விதிகளுடன் ஒப்பிடுங்கள்.'],
  ['Fictional sample','काल्पनिक उदाहरण','கற்பனை உதாரணம்'],
  ['Photo for this check','जाँच की फ़ोटो','சோதனைக்கான படம்'],
  ['Remove photo','फ़ोटो हटाएँ','படத்தை அகற்று'],
  ['Edit inputs','जानकारी बदलें','திருத்து'],
  ['Calculator','कैलकुलेटर','கணிப்பான்'],
  ['Regenerate message','संदेश फिर बनाएँ','செய்தியை மீண்டும் உருவாக்கு'],
  ['Evidence changed. Review your draft before sharing.','सबूत बदल गए हैं। भेजने से पहले संदेश जाँचें।','ஆதாரம் மாறியுள்ளது. பகிரும் முன் செய்தியைச் சரிபாருங்கள்.'],
  ['Enter the sales pitch.','एजेंट का वादा लिखें।','முகவர் சொன்னதை எழுதுங்கள்.'],
  ['Enter the written terms.','लिखित शर्तें डालें।','எழுத்து விதிகளை உள்ளிடுங்கள்.'],
  ['Request timed out. Check your connection and try again.','समय समाप्त हुआ। कनेक्शन जाँचकर फिर कोशिश करें।','நேரம் முடிந்தது. இணைப்பைச் சரிபார்த்து மீண்டும் முயலுங்கள்.'],
  ['Select Check promises to compare this pitch with the document.','दस्तावेज़ से मिलाने के लिए वादे जाँचें चुनें।','ஆவணத்துடன் ஒப்பிட வாக்குறுதிகளைச் சரிபார்க்கவும்.'],
  ['Type or paste the pitch in demo mode. Switch to Sarvam mode to record.','डेमो में वादा लिखें या पेस्ट करें। रिकॉर्ड करने के लिए Sarvam मोड चुनें।','டெமோவில் வாக்குறுதியை எழுதுங்கள் அல்லது ஒட்டுங்கள். பதிவுக்கு Sarvam முறையைத் தேர்ந்தெடுங்கள்.'],
  ['Starting up, about 30 seconds', 'सर्वर चालू हो रहा है, क़रीब 30 सेकंड', 'தொடங்குகிறது, சுமார் 30 விநாடிகள்'],
  ['The server was restarting, so wait half a minute and try again; nothing you typed was lost.', 'सर्वर दोबारा चालू हो रहा था, इसलिए आधा मिनट रुककर फिर कोशिश करें; आपका लिखा हुआ सुरक्षित है।', 'சர்வர் மீண்டும் தொடங்கிக்கொண்டிருந்தது, எனவே அரை நிமிடம் கழித்து முயலுங்கள்; நீங்கள் உள்ளிட்டது பத்திரமாக உள்ளது.'],
  ['Nothing was recorded, so record again closer to the microphone, or type the pitch.', 'कुछ रिकॉर्ड नहीं हुआ, इसलिए माइक के पास आकर दोबारा रिकॉर्ड करें, या बात टाइप करें।', 'எதுவும் பதிவாகவில்லை, எனவே மைக்ரோஃபோன் அருகே மீண்டும் பதிவு செய்யுங்கள், அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['No text could be read, so take a sharper photo or paste the text.', 'कोई टेक्स्ट पढ़ा नहीं गया, इसलिए ज़्यादा साफ़ फ़ोटो लें या टेक्स्ट चिपकाएँ।', 'எந்த உரையும் படிக்கப்படவில்லை, எனவே தெளிவான படம் எடுங்கள் அல்லது உரையை ஒட்டுங்கள்.'],
  ['Allow the microphone in your browser settings, then start the call again.', 'ब्राउज़र की सेटिंग में माइक्रोफ़ोन की अनुमति दें, फिर कॉल दोबारा शुरू करें।', 'உலாவி அமைப்புகளில் மைக்ரோஃபோனை அனுமதித்து, அழைப்பை மீண்டும் தொடங்குங்கள்.'],
  ['What will this loan', 'यह लोन आपको असल में', 'இந்தக் கடன் உண்மையில்'],
  ['really cost you?', 'कितने का पड़ेगा?', 'எவ்வளவு செலவாகும்?'],
  ['Say what the agent promised. Add the paper. See the real cost before you sign.', 'एजेंट ने जो वादा किया, वह बताइए। काग़ज़ जोड़िए। साइन करने से पहले असली लागत देखिए।', 'முகவர் என்ன உறுதியளித்தார் என்று சொல்லுங்கள். ஆவணத்தைச் சேருங்கள். கையெழுத்திடும் முன் உண்மையான செலவைப் பாருங்கள்.'],
  ['Demo mode', 'डेमो मोड', 'டெமோ முறை'],
  ['Sarvam mode', 'Sarvam मोड', 'Sarvam முறை'],
  ['How it works', 'यह कैसे काम करता है', 'இது எப்படி வேலை செய்கிறது'],
  ['New check', 'नई जाँच', 'புதிய சோதனை'],
  ['Saved result from a real check', 'असली जाँच का सहेजा हुआ नतीजा', 'உண்மையான சோதனையின் சேமித்த முடிவு'],
  ['Translate this line', 'इस लाइन का अनुवाद', 'இந்த வரியை மொழிபெயர்'],
  ['How this was checked', 'यह कैसे जाँचा गया', 'இது எப்படிச் சரிபார்க்கப்பட்டது'],
  ['How this was checked · read the warning', 'यह कैसे जाँचा गया · चेतावनी पढ़ें', 'இது எப்படிச் சரிபார்க்கப்பட்டது · எச்சரிக்கையைப் படியுங்கள்'],
  ['Explain in plain words', 'आसान शब्दों में समझाएँ', 'எளிய சொற்களில் விளக்கு'],
  ['Plain words by Gemma 4, an AI. The original line above is the evidence.', 'Gemma 4 AI ने आसान शब्दों में लिखा है। सबूत ऊपर की मूल लाइन है।', 'Gemma 4 AI எளிய சொற்களில் எழுதியது. மேலே உள்ள மூல வரியே ஆதாரம்.'],
  ['A plain explanation could not be trusted with this line, so it is not shown. Read the original line.', 'इस लाइन की आसान व्याख्या पर भरोसा नहीं किया जा सका, इसलिए नहीं दिखाई गई। मूल लाइन पढ़ें।', 'இந்த வரியின் எளிய விளக்கத்தை நம்ப முடியவில்லை, எனவே காட்டப்படவில்லை. மூல வரியைப் படியுங்கள்.'],
  ['Hear this recording in', 'यह रिकॉर्डिंग इस भाषा में सुनें', 'இந்தப் பதிவை இந்த மொழியில் கேளுங்கள்'],
  ['Dub recording', 'डब करें', 'டப் செய்'],
  ['Dubbing with Content Studio. This takes about a minute. Sarvam keeps dubbing jobs and their audio.', 'Content Studio डब कर रहा है। इसमें क़रीब एक मिनट लगता है। Sarvam डबिंग का काम और उसकी आवाज़ अपने पास रखता है।', 'Content Studio டப் செய்கிறது. சுமார் ஒரு நிமிடம் ஆகும். Sarvam டப்பிங் பணிகளையும் அவற்றின் ஒலியையும் வைத்திருக்கும்.'],
  ['Dubbed by Content Studio in a preset voice. It is a translation, so check amounts against the transcript.', 'Content Studio ने एक तय आवाज़ में डब किया है। यह अनुवाद है, इसलिए रकमें लिखी हुई बात से मिला लें।', 'Content Studio ஒரு முன்னமைந்த குரலில் டப் செய்தது. இது மொழிபெயர்ப்பு, எனவே தொகைகளை எழுத்துப் படியுடன் ஒப்பிடுங்கள்.'],
  ['Dubbing is taking too long. It was not sent again.', 'डबिंग में बहुत समय लग रहा है। इसे दोबारा नहीं भेजा गया।', 'டப்பிங் அதிக நேரம் எடுக்கிறது. மீண்டும் அனுப்பப்படவில்லை.'],
  ['The recording could not be dubbed. Try again.', 'रिकॉर्डिंग डब नहीं हो सकी। फिर कोशिश करें।', 'பதிவை டப் செய்ய முடியவில்லை. மீண்டும் முயலுங்கள்.'],
  ['Ask about your terms', 'अपनी शर्तों के बारे में पूछें', 'உங்கள் விதிகளைப் பற்றி கேளுங்கள்'],
  ['A Sarvam agent answers from your written terms. It gets the terms and your question, and the session is deleted afterwards.', 'Sarvam का एजेंट आपकी लिखी शर्तों से जवाब देता है। उसे शर्तें और आपका सवाल मिलता है, और बाद में बातचीत मिटा दी जाती है।', 'Sarvam முகவர் உங்கள் எழுத்து விதிகளில் இருந்து பதிலளிக்கிறார். விதிகளும் உங்கள் கேள்வியும் அவருக்குச் செல்லும், பின்னர் அந்த அமர்வு நீக்கப்படும்.'],
  ['Your question', 'आपका सवाल', 'உங்கள் கேள்வி'],
  ['Can I close the loan early?', 'क्या लोन जल्दी बंद कर सकते हैं?', 'கடனை முன்பே முடிக்கலாமா?'],
  ['Ask', 'पूछें', 'கேள்'],
  ['Asking the agent…', 'एजेंट से पूछा जा रहा है…', 'முகவரிடம் கேட்கப்படுகிறது…'],
  ['Answered by a Sarvam agent. The lines below are the evidence.', 'Sarvam एजेंट का जवाब। सबूत नीचे की लाइनें हैं।', 'Sarvam முகவரின் பதில். கீழே உள்ள வரிகளே ஆதாரம்.'],
  ['The written terms you supplied do not answer this.', 'आपकी दी हुई लिखी शर्तों में इसका जवाब नहीं है।', 'நீங்கள் கொடுத்த எழுத்து விதிகளில் இதற்குப் பதில் இல்லை.'],
  ['The answer could not be checked against the amounts, so only the lines are shown.', 'जवाब की रकमें जाँची नहीं जा सकीं, इसलिए सिर्फ़ लाइनें दिखाई गई हैं।', 'பதிலில் உள்ள தொகைகளைச் சரிபார்க்க முடியவில்லை, எனவே வரிகள் மட்டும் காட்டப்படுகின்றன.'],
  ['Practise this call', 'इस बातचीत का अभ्यास करें', 'இந்தப் பேச்சைப் பயிற்சி செய்யுங்கள்'],
  ['Start the practice call', 'अभ्यास कॉल शुरू करें', 'பயிற்சி அழைப்பைத் தொடங்கு'],
  ['End call', 'कॉल खत्म करें', 'அழைப்பை முடி'],
  ['Connecting…', 'जुड़ रहा है…', 'இணைக்கிறது…'],
  ['Connected. Ask the agent to put each point in writing.', 'जुड़ गया। एजेंट से हर बात लिखित में माँगें।', 'இணைந்தது. ஒவ்வொன்றையும் எழுத்தில் தரும்படி முகவரிடம் கேளுங்கள்.'],
  ['Call ended. Your real message is ready to send.', 'कॉल खत्म हुई। आपका असली संदेश भेजने के लिए तैयार है।', 'அழைப்பு முடிந்தது. உங்கள் செய்தி அனுப்பத் தயாராக உள்ளது.'],
  ['Your voice goes to a Sarvam voice agent that plays the salesperson. It gets the open promises and the lines they were checked against. Use a quiet place. The call ends after 3 minutes.', 'आपकी आवाज़ Sarvam के वॉइस एजेंट को जाती है, जो विक्रेता की भूमिका निभाता है। उसे खुले वादे और उनसे जुड़ी लाइनें मिलती हैं। शांत जगह चुनें। कॉल 3 मिनट बाद खत्म हो जाती है।', 'உங்கள் குரல், விற்பனையாளராக நடிக்கும் Sarvam குரல் முகவருக்குச் செல்லும். நிலுவையில் உள்ள வாக்குறுதிகளும் அவற்றுக்கான வரிகளும் அதற்குக் கிடைக்கும். அமைதியான இடத்தில் பேசுங்கள். 3 நிமிடங்களில் அழைப்பு முடியும்.'],
  ['You', 'आप', 'நீங்கள்'],
  ['Agent', 'एजेंट', 'முகவர்'],
  ['Machine translation by Sarvam. The original line above is the evidence.', 'यह Sarvam का मशीनी अनुवाद है। सबूत ऊपर वाली मूल लाइन ही है।', 'இது Sarvam இன் இயந்திர மொழிபெயர்ப்பு. மேலே உள்ள மூல வரியே ஆதாரம்.'],
  ['Your inputs', 'आपकी जानकारी', 'உங்கள் தகவல்'],
  ['Custom input', 'अपना लिखें', 'சொந்த உரை'],
  ['Personal loan', 'पर्सनल लोन', 'தனிநபர் கடன்'],
  ['Life insurance', 'जीवन बीमा', 'ஆயுள் காப்பீடு'],
  ['Loan in Tamil', 'तमिल में लोन', 'தமிழில் கடன்'],
  ['Sales pitch', 'एजेंट ने क्या कहा', 'முகவர் சொன்னது'],
  ['Written terms', 'दस्तावेज़ में क्या लिखा है', 'ஆவணத்தில் உள்ளது'],
  ['Record', 'बोलिए', 'பேசுங்கள்'],
  ['Upload', 'अपलोड', 'பதிவேற்று'],
  ['Listen', 'सुनिए', 'கேளுங்கள்'],
  ['Stop', 'रोकें', 'நிறுத்து'],
  ['Check promises', 'वादे जाँचें', 'வாக்குறுதிகளைச் சரிபார்'],
  ['Checking promises…', 'वादे जाँचे जा रहे हैं…', 'சரிபார்க்கிறது…'],
  ['Reading document…', 'दस्तावेज़ पढ़ा जा रहा है…', 'ஆவணத்தைப் படிக்கிறது…'],
  ['Waiting for microphone…', 'माइक्रोफ़ोन का इंतज़ार…', 'மைக்ரோஃபோனுக்குக் காத்திருக்கிறது…'],
  ['Recording…', 'रिकॉर्डिंग चल रही है…', 'பதிவாகிறது…'],
  ['Transcribing…', 'आवाज़ लिखी जा रही है…', 'உரையாக மாற்றுகிறது…'],
  ['Preparing audio…', 'ऑडियो तैयार हो रहा है…', 'ஒலி தயாராகிறது…'],
  ['Demo checks stay on this device', 'डेमो की जाँच इसी डिवाइस पर रहती है', 'டெமோ சோதனை இந்தச் சாதனத்திலேயே இருக்கும்'],
  ['Checks, files and recordings go to Sarvam. Leave out personal details.', 'जाँच, फ़ाइलें और रिकॉर्डिंग Sarvam को जाती हैं। निजी जानकारी न डालें।', 'உரை, கோப்புகள், பதிவுகள் Sarvam-க்குச் செல்லும். தனிப்பட்ட விவரங்களைச் சேர்க்க வேண்டாம்.'],
  ['Promise report', 'वादों की रिपोर्ट', 'வாக்குறுதி அறிக்கை'],
  ['All', 'सभी', 'அனைத்தும்'],
  ['Contradicted', 'उलटा लिखा है', 'முரண்படுகிறது'],
  ['Supported', 'लिखा है', 'உறுதியானது'],
  ['Not mentioned', 'ज़िक्र नहीं है', 'குறிப்பிடப்படவில்லை'],
  ['Needs review', 'खुद जाँचें', 'நீங்கள் சரிபார்க்கவும்'],
  ['Ask the agent', 'एजेंट से पूछें', 'முகவரிடம் கேளுங்கள்'],
  ['No matching clause was found in the supplied text. Check the complete document.', 'दिए गए टेक्स्ट में ऐसी कोई शर्त नहीं मिली। पूरा दस्तावेज़ देखें।', 'கொடுத்த உரையில் இது பற்றி எதுவும் இல்லை. முழு ஆவணத்தையும் பாருங்கள்.'],
  ['No verifiable clause was identified. Read the full terms and ask for clarification.', 'कोई पक्की शर्त नहीं मिली। पूरी शर्तें पढ़ें और एजेंट से पूछें।', 'உறுதியான விதி எதுவும் கிடைக்கவில்லை. முழு விதிகளையும் படித்து, விளக்கம் கேளுங்கள்.'],
  ['The evidence or model result could not be confirmed. Review the original wording.', 'यह नतीजा पक्का नहीं हो सका। असली शब्द खुद देखें।', 'இந்த முடிவை உறுதிப்படுத்த முடியவில்லை. மூல வரிகளைப் பாருங்கள்.'],
  ['AI can miss a promise or a condition. Compare each line with the original.', 'AI से कोई वादा या शर्त छूट सकती है। हर लाइन को असली दस्तावेज़ से मिलाएँ।', 'AI ஒரு வாக்குறுதியையோ நிபந்தனையையோ தவறவிடலாம். ஒவ்வொரு வரியையும் மூல ஆவணத்துடன் ஒப்பிடுங்கள்.'],
  ['Local demo only. Possible matches are for manual review. Enable Sarvam mode for custom checks.', 'यह सिर्फ़ डेमो है। मिलती-जुलती लाइनें खुद जाँचें। अपने दस्तावेज़ के लिए Sarvam मोड चालू करें।', 'இது டெமோ மட்டுமே. பொருந்தக்கூடிய வரிகளை நீங்களே சரிபார்க்கவும். உங்கள் ஆவணத்திற்கு Sarvam முறையை இயக்குங்கள்.'],
  ['Ready when you are', 'शुरू करने के लिए तैयार', 'தொடங்கத் தயார்'],
  ['Add the pitch and terms, then select Check promises.', 'एजेंट की बात और लिखी शर्तें डालें, फिर “वादे जाँचें” दबाएँ।', 'முகவர் சொன்னதையும் விதிகளையும் சேர்த்து, “வாக்குறுதிகளைச் சரிபார்” என்பதை அழுத்துங்கள்.'],
  ['Try this fictional example', 'यह काल्पनिक उदाहरण आज़माएँ', 'இந்தக் கற்பனை உதாரணத்தை முயற்சிக்கவும்'],
  ['Select Check promises. Sarvam 105B lists each promise and Sarvam Prism checks it against the written terms.', '“वादे जाँचें” दबाएँ। Sarvam 105B हर वादा निकालता है और Sarvam Prism उसे लिखी शर्तों से मिलाता है।', '“வாக்குறுதிகளைச் சரிபார்” என்பதை அழுத்துங்கள். Sarvam 105B வாக்குறுதிகளைப் பட்டியலிடும். Sarvam Prism அவற்றை விதிகளுடன் ஒப்பிடும்.'],
  ['Get it in writing', 'लिखित में माँगें', 'எழுத்தில் கேளுங்கள்'],
  ['Ask the agent to confirm these points before you sign. You can edit the message.', 'साइन करने से पहले एजेंट से इन बातों की लिखित पुष्टि माँगें। आप संदेश बदल सकते हैं।', 'கையெழுத்திடும் முன் இவற்றை எழுத்தில் உறுதிப்படுத்தக் கேளுங்கள். செய்தியை நீங்கள் மாற்றலாம்.'],
  ['Open in WhatsApp', 'WhatsApp में खोलें', 'WhatsApp-இல் திற'],
  ['Copy message', 'संदेश कॉपी करें', 'செய்தியை நகலெடு'],
  ['This opens WhatsApp with your message filled in. The agent gets nothing until you choose a contact and send it.', 'WhatsApp में आपका संदेश लिखा हुआ खुलेगा। जब तक आप खुद नहीं भेजते, एजेंट को कुछ नहीं जाता।', 'உங்கள் செய்தியுடன் WhatsApp திறக்கும். நீங்கள் அனுப்பும் வரை முகவருக்கு எதுவும் செல்லாது.'],
  ['This message is too long to open in WhatsApp. Copy it instead.', 'यह संदेश WhatsApp के लिए बहुत लंबा है। इसे कॉपी करें।', 'இந்தச் செய்தி WhatsApp-க்கு மிக நீளமானது. நகலெடுத்துப் பயன்படுத்துங்கள்.'],
  ['Copied. Paste it into a message to the agent.', 'कॉपी हो गया। इसे एजेंट को भेजे जाने वाले संदेश में पेस्ट करें।', 'நகலெடுக்கப்பட்டது. முகவருக்கான செய்தியில் ஒட்டுங்கள்.'],
  ['What this loan really costs', 'इस लोन की असली लागत', 'இந்தக் கடனின் உண்மையான செலவு'],
  ['You receive', 'आपको मिलेंगे', 'உங்களுக்குக் கிடைப்பது'],
  ['You repay', 'आप लौटाएँगे', 'திருப்பிச் செலுத்துவது'],
  ['Real rate a year', 'असली सालाना दर', 'உண்மையான ஆண்டு வட்டி'],
  ['An agent could quote', 'एजेंट बता सकता है', 'முகவர் சொல்லக்கூடியது'],
  ['Real cost not worked out', 'असली लागत नहीं निकल सकी', 'உண்மையான செலவைக் கணக்கிட முடியவில்லை'],
  ['The fee, EMI, loan amount or number of months is missing or unclear in these terms. Enter the amounts yourself in the loan cost calculator.', 'इन शर्तों में फीस, EMI, लोन राशि या महीनों की संख्या नहीं है या साफ़ नहीं है। लोन लागत कैलकुलेटर में रकम खुद भरें।', 'இந்த விதிகளில் கட்டணம், EMI, கடன் தொகை அல்லது மாதங்களின் எண்ணிக்கை இல்லை அல்லது தெளிவாக இல்லை. கடன் செலவுக் கணிப்பானில் தொகைகளை நீங்களே உள்ளிடுங்கள்.'],
  ['Open calculator', 'कैलकुलेटर खोलें', 'கணிப்பானைத் திற'],
  ['Loan cost calculator', 'लोन लागत कैलकुलेटर', 'கடன் செலவுக் கணிப்பான்'],
  ['Enter the actual cash flows. Assumes a single upfront deduction and equal month-end payments. Excludes other fees, taxes and irregular dates.', 'असली रकम भरें। माना गया है कि फीस शुरू में एक बार कटती है और हर महीने के अंत में बराबर किस्त जाती है। दूसरे शुल्क, टैक्स और अलग तारीखें शामिल नहीं हैं।', 'உண்மையான தொகைகளை உள்ளிடுங்கள். கட்டணம் தொடக்கத்தில் ஒருமுறை பிடிக்கப்படும், ஒவ்வொரு மாத இறுதியிலும் சமமான தவணை என்று கொள்ளப்படுகிறது. பிற கட்டணங்கள், வரிகள், மாறும் தேதிகள் சேர்க்கப்படவில்லை.'],
  ['Loan amount (₹)', 'लोन राशि (₹)', 'கடன் தொகை (₹)'],
  ['Upfront fee (₹)', 'शुरुआती फीस (₹)', 'முன்கட்டணம் (₹)'],
  ['Monthly EMI (₹)', 'मासिक EMI (₹)', 'மாத EMI (₹)'],
  ['Months', 'महीने', 'மாதங்கள்'],
  ['I’ve checked these', 'मैंने इन्हें जाँच लिया', 'இவற்றைச் சரிபார்த்தேன்'],
  ['Amount received', 'मिली रकम', 'கிடைத்த தொகை'],
  ['Total repaid', 'कुल भुगतान', 'மொத்தத் திருப்பிச் செலுத்தல்'],
  ['Cost of borrowing', 'लोन की लागत', 'கடனின் செலவு'],
  ['Effective annual rate', 'प्रभावी सालाना दर', 'பயனுறு ஆண்டு விகிதம்'],
  ['Check the amounts', 'रकम जाँचें', 'தொகைகளைச் சரிபார்க்கவும்'],
  ['Fill in all four amounts and terms to calculate the cost.', 'लागत निकालने के लिए चारों खाने भरें।', 'செலவைக் கணக்கிட நான்கு கட்டங்களையும் நிரப்புங்கள்.'],
  ['Effective annual rate compounds the monthly cash-flow rate over 12 months. The lender’s disclosed APR may differ.', 'प्रभावी सालाना दर में मासिक दर को 12 महीनों पर चक्रवृद्धि किया गया है। लोन देने वाले की बताई APR अलग हो सकती है।', 'பயனுறு ஆண்டு விகிதம், மாத விகிதத்தை 12 மாதங்களுக்குக் கூட்டு வட்டியாகக் கணக்கிடுகிறது. கடன் நிறுவனம் சொல்லும் APR வேறுபடலாம்.'],
  ['For document review only. Verify the original before signing.', 'यह सिर्फ़ दस्तावेज़ समझने के लिए है। साइन करने से पहले असली दस्तावेज़ देखें।', 'ஆவணத்தைப் புரிந்துகொள்ள மட்டுமே. கையெழுத்திடும் முன் மூல ஆவணத்தைப் பாருங்கள்.'],
  ['Bareeki   /   Sample data', 'Bareeki / नमूना', 'Bareeki / மாதிரி'],
  ['Fictional example · Demo mode', 'काल्पनिक उदाहरण · डेमो मोड', 'கற்பனை உதாரணம் · டெமோ முறை'],
  ['Local demo · Manual review', 'डेमो · खुद जाँचें', 'டெமோ · நீங்களே சரிபார்க்கவும்'],
  ['Check complete. Review each cited line.', 'जाँच पूरी हुई। हर लाइन खुद देखें।', 'சோதனை முடிந்தது. ஒவ்வொரு வரியையும் பாருங்கள்.'],
  ['Local check complete. Open a promise to see the evidence.', 'डेमो जाँच पूरी हुई। सबूत देखने के लिए कोई वादा खोलें।', 'டெமோ சோதனை முடிந்தது. ஆதாரத்தைப் பார்க்க ஒரு வாக்குறுதியைத் திறக்கவும்.'],
  ['Enter both the sales pitch and the written terms.', 'एजेंट की बात और लिखी शर्तें, दोनों भरें।', 'முகவர் சொன்னதையும் விதிகளையும் உள்ளிடுங்கள்.'],
  ['Check the extracted terms against the original, especially numbers and exclusions, before continuing.', 'आगे बढ़ने से पहले पढ़ी गई शर्तों को असली दस्तावेज़ से मिलाएँ, खासकर रकम और छूटें।', 'தொடரும் முன், படித்த விதிகளை மூல ஆவணத்துடன் ஒப்பிடுங்கள். குறிப்பாக எண்களையும் விலக்குகளையும்.'],
  ['Review the transcript and correct any misheard amounts before checking.', 'जाँचने से पहले लिखा हुआ पढ़ें और गलत सुनी गई रकम ठीक करें।', 'சரிபார்க்கும் முன் உரையைப் படித்து, தவறாகக் கேட்ட தொகைகளைத் திருத்துங்கள்.'],
  ['Record up to 3 minutes', '3 मिनट तक रिकॉर्ड करें', '3 நிமிடங்கள் வரை பதிவு செய்யுங்கள்'],
  ['Transcribing a long recording…', 'लंबी रिकॉर्डिंग लिखी जा रही है…', 'நீண்ட பதிவு எழுதப்படுகிறது…'],
  ['Repeat the sales pitch in your own voice, or get permission from everyone speaking. When you stop, the recording goes to Sarvam and the transcript replaces the pitch. A recording over 25 seconds takes a little longer.', 'एजेंट की बात अपनी आवाज़ में दोहराएँ, या बोलने वाले सभी लोगों से अनुमति लें। रोकने पर रिकॉर्डिंग Sarvam को जाती है और लिखा हुआ टेक्स्ट एजेंट की बात की जगह आ जाता है। 25 सेकंड से लंबी रिकॉर्डिंग में थोड़ा ज़्यादा समय लगता है।', 'முகவர் சொன்னதை உங்கள் குரலில் சொல்லுங்கள், அல்லது பேசும் அனைவரிடமும் அனுமதி பெறுங்கள். நிறுத்தியதும் பதிவு Sarvam-க்குச் செல்லும். அதன் உரை இங்கே சேர்க்கப்படும். 25 விநாடிகளுக்கு மேலான பதிவுக்கு சற்று அதிக நேரம் ஆகும்.'],
  ['I have permission · Start recording', 'अनुमति है · रिकॉर्डिंग शुरू करें', 'அனுமதி உள்ளது · பதிவைத் தொடங்கு'],
  ['Allow the microphone in your browser settings, or type the pitch instead.', 'ब्राउज़र की सेटिंग में माइक्रोफ़ोन की अनुमति दें, या बात टाइप करें।', 'உலாவி அமைப்புகளில் மைக்ரோஃபோனை அனுமதியுங்கள், அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['Upload written terms', 'लिखी शर्तें अपलोड करें', 'விதிகளைப் பதிவேற்று'],
  ['Use a PDF, JPG or PNG up to 8 MB. Sarvam processes and may retain files. Redact personal details first. A photo is also sent with each check, so its amounts can be compared. Plain text files load locally.', '8 MB तक की PDF, JPG या PNG चुनें। फ़ाइल Sarvam को जाती है और वहाँ कुछ समय रह सकती है। पहले निजी जानकारी छिपाएँ। टेक्स्ट फ़ाइल इसी डिवाइस पर खुलती है। हर जाँच के साथ फ़ोटो भी भेजी जाती है, ताकि उसकी रकमें मिलाई जा सकें।', '8 MB வரையிலான PDF, JPG அல்லது PNG-ஐத் தேர்ந்தெடுக்கவும். கோப்பு Sarvam-க்குச் செல்லும், அங்கே சேமிக்கப்படலாம். முதலில் தனிப்பட்ட விவரங்களை மறைக்கவும். உரைக் கோப்புகள் இந்தச் சாதனத்திலேயே திறக்கும். தொகைகளை ஒப்பிட, ஒவ்வொரு சரிபார்ப்புடனும் புகைப்படமும் அனுப்பப்படும்.'],
  ['Clef found this line’s amounts in your photo.', 'Clef को इस लाइन की रकम आपकी फ़ोटो में मिली।', 'இந்த வரியின் தொகையை Clef உங்கள் புகைப்படத்தில் கண்டது.'],
  ['The amount in this line was not checked against your photo. Compare the two yourself.', 'इस लाइन की रकम आपकी फ़ोटो से मिलाकर जाँची नहीं गई। दोनों को खुद मिलाएँ।', 'இந்த வரியில் உள்ள தொகை உங்கள் புகைப்படத்துடன் சரிபார்க்கப்படவில்லை. இரண்டையும் நீங்களே ஒப்பிடுங்கள்.'],
  ['The amount in this line may have been misread from your photo. Check the line against the photo.', 'हो सकता है इस लाइन की रकम आपकी फ़ोटो से गलत पढ़ी गई हो। लाइन को फ़ोटो से मिलाएँ।', 'இந்த வரியில் உள்ள தொகை உங்கள் புகைப்படத்திலிருந்து தவறாகப் படிக்கப்பட்டிருக்கலாம். வரியைப் புகைப்படத்துடன் ஒப்பிடுங்கள்.'],
  ['This replaces the written terms. Review the text before running a check.', 'यह मौजूदा शर्तों की जगह ले लेगा। जाँचने से पहले टेक्स्ट पढ़ें।', 'இது தற்போதைய விதிகளை மாற்றிவிடும். சரிபார்க்கும் முன் உரையைப் படியுங்கள்.'],
  ['Document language', 'दस्तावेज़ की भाषा', 'ஆவணத்தின் மொழி'],
  ['Listen is not available for Assamese yet. Read the report below.', 'असमिया के लिए सुनने की सुविधा अभी नहीं है। नीचे रिपोर्ट पढ़ें।', 'அசாமியத்தில் கேட்கும் வசதி இன்னும் இல்லை. கீழே உள்ள அறிக்கையைப் படியுங்கள்.'],
  ['Load written terms', 'शर्तें लोड करें', 'விதிகளை ஏற்று'],
  ['Replace your inputs?', 'मौजूदा जानकारी बदलें?', 'தற்போதைய தகவலை மாற்றவா?'],
  ['Replace inputs', 'बदलें', 'மாற்று'],
  ['Keep editing', 'रहने दें', 'அப்படியே இருக்கட்டும்'],
  ['Type exactly what the agent promised…', 'एजेंट ने जो वादा किया, वही लिखें…', 'முகவர் சொன்னதை அப்படியே எழுதுங்கள்…'],
  ['Paste the relevant clauses from your loan or insurance document…', 'अपने लोन या बीमा दस्तावेज़ की शर्तें यहाँ पेस्ट करें…', 'உங்கள் கடன் அல்லது காப்பீட்டு ஆவணத்தின் விதிகளை இங்கே ஒட்டுங்கள்…'],
  ['Too many requests from you, so wait a few minutes and try again.', 'आपकी ओर से बहुत अनुरोध हो गए हैं, इसलिए कुछ मिनट रुककर फिर कोशिश करें।', 'உங்களிடமிருந்து அதிகக் கோரிக்கைகள் வந்துள்ளன, எனவே சில நிமிடங்கள் கழித்து மீண்டும் முயலுங்கள்.'],
  ['Sarvam rate limit reached, so wait a minute and try again.', 'Sarvam की सीमा पूरी हो गई है, इसलिए एक मिनट बाद फिर कोशिश करें।', 'Sarvam வரம்பு எட்டப்பட்டது, எனவே ஒரு நிமிடம் கழித்து மீண்டும் முயலுங்கள்.'],
  ['Could not reach Sarvam or read its response. No result was assumed.', 'Sarvam से जवाब नहीं मिला। कोई नतीजा नहीं माना गया।', 'Sarvam-இலிருந்து பதில் கிடைக்கவில்லை. எந்த முடிவும் ஊகிக்கப்படவில்லை.'],
  ['Choose a sample or paste a sales pitch and the relevant written terms. Put each clause on its own line.', 'कोई उदाहरण चुनें, या एजेंट की बात और उससे जुड़ी लिखी शर्तें पेस्ट करें। हर शर्त अलग लाइन पर रखें।', 'ஒரு உதாரணத்தைத் தேர்ந்தெடுங்கள், அல்லது முகவர் சொன்னதையும் எழுத்து விதிகளையும் ஒட்டுங்கள். ஒவ்வொரு விதியையும் தனி வரியில் வையுங்கள்.'],
  ['Open a promise to see the exact text and, unless the terms support it, a question to ask. “Not mentioned” only covers the text you supplied. “Needs review” means there isn’t enough reliable evidence for a verdict.', 'सही लाइन देखने के लिए कोई वादा खोलें। दस्तावेज़ पुष्टि न करे तो पूछने लायक सवाल भी दिखेगा। “ज़िक्र नहीं है” सिर्फ़ आपके दिए टेक्स्ट के लिए है। “खुद जाँचें” का मतलब है कि फ़ैसले के लिए पक्का सबूत नहीं है।', 'சரியான வரியைப் பார்க்க ஒரு வாக்குறுதியைத் திறக்கவும். ஆவணம் உறுதிப்படுத்தாவிட்டால், கேட்க வேண்டிய கேள்வியும் தெரியும். “குறிப்பிடப்படவில்லை” என்பது நீங்கள் கொடுத்த உரைக்கு மட்டுமே. “நீங்கள் சரிபார்க்கவும்” என்றால் தீர்ப்புக்குப் போதுமான நம்பகமான ஆதாரம் இல்லை.'],
  ['Demo mode recognises a few sample phrases. Custom documents get possible line matches for you to review. With a server key, Sarvam mode can analyse your own text, voice clips and scans.', 'डेमो मोड कुछ नमूना वाक्य पहचानता है। आपके अपने दस्तावेज़ में वह मिलती-जुलती लाइनें दिखाता है, जिन्हें आप जाँचें। सर्वर में key हो तो Sarvam मोड आपका टेक्स्ट, आवाज़ और स्कैन पढ़ सकता है।', 'டெமோ முறை சில மாதிரி சொற்றொடர்களை அறியும். சொந்த ஆவணங்களில் பொருந்தக்கூடிய வரிகளைக் காட்டும், அவற்றை நீங்கள் சரிபார்க்கவும். சர்வரில் key இருந்தால் Sarvam முறை உங்கள் உரை, குரல், ஸ்கேன்களை ஆராயும்.'],
  ['Check amounts and conditions against the original. The report may miss promises or misunderstand a clause. This is a reading aid, not financial advice.', 'रकम और शर्तें असली दस्तावेज़ से मिलाएँ। रिपोर्ट से कोई वादा छूट सकता है या कोई शर्त गलत समझी जा सकती है। यह पढ़ने में मदद है, वित्तीय सलाह नहीं।', 'தொகைகளையும் நிபந்தனைகளையும் மூல ஆவணத்துடன் ஒப்பிடுங்கள். அறிக்கை சில வாக்குறுதிகளைத் தவறவிடலாம் அல்லது ஒரு விதியைத் தவறாகப் புரிந்துகொள்ளலாம். இது படிக்க உதவும் கருவி, நிதி ஆலோசனை அல்ல.'],
  ['Analysis settings', 'जाँच की सेटिंग', 'சோதனை அமைப்புகள்'],
  ['Demo mode uses local sample rules. You can type or import a plain text file without sending it anywhere.', 'डेमो मोड इसी डिवाइस पर नमूना नियमों से चलता है। आप लिख सकते हैं या टेक्स्ट फ़ाइल खोल सकते हैं, कुछ भी कहीं नहीं भेजा जाता।', 'டெமோ முறை இந்தச் சாதனத்திலுள்ள மாதிரி விதிகளைப் பயன்படுத்தும். நீங்கள் தட்டச்சு செய்யலாம் அல்லது உரைக் கோப்பைத் திறக்கலாம், எதுவும் எங்கும் அனுப்பப்படாது.'],
  ['In Sarvam mode, checks send both text fields to Sarvam. Recording sends audio, scanning sends your file, Listen sends the report text, Translate and Explain send one quoted line, Ask sends the terms and your question, Dub sends your recording and a practice call sends your voice. Each operation can use API credits. Remove private information first.', 'Sarvam मोड में जाँच के समय दोनों टेक्स्ट Sarvam को जाते हैं। रिकॉर्डिंग से आवाज़, स्कैन से आपकी फ़ाइल, “सुनिए” से रिपोर्ट का टेक्स्ट, अनुवाद और आसान शब्दों से एक लाइन, सवाल पूछने से शर्तें और आपका सवाल, डब से आपकी रिकॉर्डिंग और अभ्यास कॉल से आपकी आवाज़ भेजी जाती है। हर काम में API क्रेडिट लग सकते हैं। पहले निजी जानकारी हटाएँ।', 'Sarvam முறையில், சரிபார்க்கும்போது இரண்டு உரைகளும் Sarvam-க்குச் செல்லும். பதிவில் ஒலி, ஸ்கேனில் உங்கள் கோப்பு, “கேளுங்கள்” அறிக்கை உரை, மொழிபெயர்ப்பும் விளக்கமும் ஒரு வரி, கேள்வி கேட்பதில் விதிகளும் உங்கள் கேள்வியும், டப்பில் உங்கள் பதிவு, பயிற்சி அழைப்பில் உங்கள் குரல் அனுப்பப்படும். ஒவ்வொன்றும் API கிரெடிட்களைப் பயன்படுத்தலாம். முதலில் தனிப்பட்ட விவரங்களை நீக்குங்கள்.'],
  ['This standalone demo runs offline. To enable Sarvam, open the project, set SARVAM_API_KEY in .env and run npm start.', 'यह डेमो इंटरनेट के बिना चलता है। Sarvam चालू करने के लिए प्रोजेक्ट खोलें, .env में SARVAM_API_KEY डालें और npm start चलाएँ।', 'இந்த டெமோ இணையம் இல்லாமல் இயங்கும். Sarvam-ஐ இயக்க, திட்டத்தைத் திறந்து .env-இல் SARVAM_API_KEY அமைத்து npm start இயக்குங்கள்.'],
  ['Create a .env file next to server.mjs, set SARVAM_API_KEY there, restart the server and refresh this page. Keep the key private.', 'server.mjs के पास .env फ़ाइल बनाएँ, उसमें SARVAM_API_KEY डालें, सर्वर दोबारा चलाएँ और यह पेज रीफ़्रेश करें। key किसी को न दें।', 'server.mjs-க்கு அருகில் .env கோப்பை உருவாக்கி, அதில் SARVAM_API_KEY அமைத்து, சர்வரை மீண்டும் தொடங்கி, இந்தப் பக்கத்தைப் புதுப்பியுங்கள். key-ஐ ரகசியமாக வையுங்கள்.'],
  ['Use demo mode', 'डेमो मोड इस्तेमाल करें', 'டெமோ முறையைப் பயன்படுத்து'],
  ['Enable Sarvam mode', 'Sarvam मोड चालू करें', 'Sarvam முறையை இயக்கு'],
  ['Record a pitch', 'एजेंट की बात रिकॉर्ड करें', 'முகவர் சொன்னதைப் பதிவு செய்'],
  ['Voice transcription uses Saaras v4, or Sarvam Dictate for a long recording, in Sarvam mode. In the local demo, type or paste what you heard.', 'Sarvam मोड में आवाज़ को Saaras v4, और लंबी रिकॉर्डिंग को Sarvam Dictate, लिखता है। डेमो में आपने जो सुना उसे लिखें या पेस्ट करें।', 'Sarvam முறையில் Saaras v4, நீண்ட பதிவுகளுக்கு Sarvam Dictate, குரலை எழுத்தாக்கும். டெமோவில் நீங்கள் கேட்டதைத் தட்டச்சு செய்யுங்கள் அல்லது ஒட்டுங்கள்.'],
  ['Type the pitch', 'खुद लिखें', 'தட்டச்சு செய்'],
  ['Load a .txt file locally. To read a photo or PDF, use Sarvam mode.', '.txt फ़ाइल इसी डिवाइस पर खोलें। फ़ोटो या PDF पढ़ने के लिए Sarvam मोड चालू करें।', '.txt கோப்பை இந்தச் சாதனத்திலேயே திறக்கவும். புகைப்படம் அல்லது PDF படிக்க Sarvam முறையைப் பயன்படுத்துங்கள்.'],
  ['Use a .txt file in demo mode.', 'डेमो मोड में .txt फ़ाइल चुनें।', 'டெமோ முறையில் .txt கோப்பைப் பயன்படுத்துங்கள்.'],
  ['English', 'अंग्रेज़ी', 'ஆங்கிலம்'],
  ['Tamil', 'तमिल', 'தமிழ்'],
  ['Hindi', 'हिन्दी', 'இந்தி'],
  ['Other Indian languages', 'दूसरी भारतीय भाषाएँ', 'பிற இந்திய மொழிகள்'],
  ['Choose a non-empty file up to 8 MB, or a text file up to 18,000 characters.', '8 MB तक की फ़ाइल चुनें जो खाली न हो, या 18,000 अक्षरों तक की टेक्स्ट फ़ाइल।', '8 MB வரையிலான காலியல்லாத கோப்பை, அல்லது 18,000 எழுத்துகள் வரையிலான உரைக் கோப்பைத் தேர்ந்தெடுக்கவும்.'],
  ['Paste a readable excerpt of up to 18,000 characters.', '18,000 अक्षरों तक का पढ़ने लायक हिस्सा पेस्ट करें।', '18,000 எழுத்துகள் வரையிலான படிக்கக்கூடிய பகுதியை ஒட்டுங்கள்.'],
  ['Choose Sarvam mode to use this feature.', 'इसके लिए Sarvam मोड चालू करें।', 'இதைப் பயன்படுத்த Sarvam முறையைத் தேர்ந்தெடுக்கவும்.'],
  ['Type a complete promise to check.', 'जाँचने के लिए पूरा वादा लिखें।', 'சரிபார்க்க ஒரு முழு வாக்குறுதியை எழுதுங்கள்.'],
  ['This clears the current pitch, terms and results on this device.', 'इससे इस डिवाइस पर मौजूदा बात, शर्तें और नतीजे हट जाएँगे।', 'இது இந்தச் சாதனத்திலுள்ள தற்போதைய உரை, விதிகள், முடிவுகளை அழிக்கும்.'],
  ['This clears the current pitch, terms and results on this device, and the amounts you entered in the loan cost calculator.', 'इससे इस डिवाइस पर मौजूदा बात, शर्तें, नतीजे और लोन कैलकुलेटर में भरी रकम हट जाएँगी।', 'இது தற்போதைய உரை, விதிகள், முடிவுகள் மற்றும் கடன் கணிப்பானில் நீங்கள் உள்ளிட்ட தொகைகளை அழிக்கும்.'],
  ['The recording failed. Try typing your pitch instead.', 'रिकॉर्डिंग नहीं हो सकी। बात लिखकर डालें।', 'பதிவு தோல்வியடைந்தது. தட்டச்சு செய்து பாருங்கள்.'],
  ['This report is too long to read aloud. Check a shorter pitch.', 'यह रिपोर्ट पढ़कर सुनाने के लिए बहुत लंबी है। छोटी बात जाँचें।', 'இந்த அறிக்கை வாசித்துக் காட்ட மிக நீளமானது. சுருக்கமான உரையைச் சரிபார்க்கவும்.'],
  ['Audio playback is unavailable. You can still expand each promise to read it.', 'आवाज़ नहीं चल सकी। हर वादा खोलकर पढ़ सकते हैं।', 'ஒலியை இயக்க முடியவில்லை. ஒவ்வொரு வாக்குறுதியையும் திறந்து படிக்கலாம்.'],
  ['No local voice is available for this language. Enable Sarvam mode to use Bulbul or read the report below.', 'इस भाषा की आवाज़ इस डिवाइस में नहीं है। Bulbul के लिए Sarvam मोड चालू करें या नीचे रिपोर्ट पढ़ें।', 'இந்த மொழிக்கான குரல் இந்தச் சாதனத்தில் இல்லை. Bulbul-க்கு Sarvam முறையை இயக்குங்கள் அல்லது கீழே அறிக்கையைப் படியுங்கள்.'],
  ['Could not copy. Select the text and copy it yourself.', 'कॉपी नहीं हो सका। टेक्स्ट चुनकर खुद कॉपी करें।', 'நகலெடுக்க முடியவில்லை. உரையைத் தேர்ந்தெடுத்து நீங்களே நகலெடுங்கள்.'],
  ['Use up to two decimal places and a whole number of months.', 'दशमलव के बाद दो अंक तक और महीने पूरी संख्या में लिखें।', 'இரண்டு தசம இடங்கள் வரையும், முழு எண்ணில் மாதங்களையும் உள்ளிடுங்கள்.'],
  ['Check the amounts. The fee must be below the loan amount. Use 1 to 600 whole months.', 'रकम जाँचें। फीस लोन राशि से कम हो और महीने 1 से 600 के बीच पूरी संख्या हों।', 'தொகைகளைச் சரிபார்க்கவும். கட்டணம் கடன் தொகையை விடக் குறைவாக இருக்க வேண்டும். 1 முதல் 600 முழு மாதங்கள்.'],
  ['Payments must cover the amount received. Check the fee, EMI and term.', 'कुल किस्तें मिली रकम से कम नहीं हो सकतीं। फीस, EMI और अवधि जाँचें।', 'செலுத்தும் தொகை பெற்ற தொகையை ஈடுகட்ட வேண்டும். கட்டணம், EMI, காலத்தைச் சரிபார்க்கவும்.'],
  ['The calculated rate is unusually high. Verify the inputs.', 'निकली हुई दर असामान्य रूप से ज़्यादा है। भरी रकम जाँचें।', 'கணக்கிட்ட விகிதம் வழக்கத்துக்கு மாறாக அதிகம். உள்ளீடுகளைச் சரிபார்க்கவும்.'],
  ['loan amount', 'लोन राशि', 'கடன் தொகை'],
  ['upfront fee', 'शुरुआती फीस', 'முன்கட்டணம்'],
  ['monthly EMI', 'मासिक EMI', 'மாத EMI'],
  ['number of months', 'महीनों की संख्या', 'மாதங்களின் எண்ணிக்கை'],
  ['and', 'और', 'மற்றும்'],
  ['Main', 'मुख्य', 'முதன்மை'],
  ['Change analysis mode', 'जाँच का तरीका बदलें', 'சோதனை முறையை மாற்று'],
  ['Check a pitch', 'एजेंट की बात जाँचें', 'முகவர் சொன்னதைச் சரிபார்'],
  ['Load an example', 'कोई उदाहरण खोलें', 'ஓர் உதாரணத்தை ஏற்று'],
  ['Print or save report as PDF', 'रिपोर्ट प्रिंट करें या PDF में सहेजें', 'அறிக்கையை அச்சிடு அல்லது PDF-ஆகச் சேமி'],
  ['Print or save as PDF', 'प्रिंट करें या PDF में सहेजें', 'அச்சிடு அல்லது PDF-ஆகச் சேமி'],
  ['Filter promises', 'वादे छाँटें', 'வாக்குறுதிகளை வடிகட்டு'],
  ['Close', 'बंद करें', 'மூடு'],
  ['Select a document', 'दस्तावेज़ चुनें', 'ஆவணத்தைத் தேர்ந்தெடு'],
  ['Message to the agent', 'एजेंट के लिए संदेश', 'முகவருக்கான செய்தி'],
  ['Try again', 'फिर कोशिश करें', 'மீண்டும் முயல்'],
  ['Your file is still selected.', 'आपकी फ़ाइल अभी चुनी हुई है।', 'உங்கள் கோப்பு இன்னும் தேர்வில் உள்ளது.'],
  ['Try the file again', 'फ़ाइल फिर भेजें', 'கோப்பை மீண்டும் அனுப்பு'],
  ['Your recording is kept on this page.', 'आपकी रिकॉर्डिंग इस पेज पर रखी है।', 'உங்கள் பதிவு இந்தப் பக்கத்தில் உள்ளது.'],
  ['Try the recording again', 'रिकॉर्डिंग फिर भेजें', 'பதிவை மீண்டும் அனுப்பு'],
  ['Could not reach the server, so check your connection and try again; nothing you typed was lost.', 'सर्वर से संपर्क नहीं हुआ, इसलिए अपना इंटरनेट जाँचकर फिर कोशिश करें; आपका लिखा हुआ सुरक्षित है।', 'சர்வரை அணுக முடியவில்லை, எனவே இணைய இணைப்பைப் பார்த்து மீண்டும் முயலுங்கள்; நீங்கள் உள்ளிட்டது பத்திரமாக உள்ளது.'],
  ['Unable to complete your request. Try again.', 'काम पूरा नहीं हो सका। फिर कोशिश करें।', 'உங்கள் கோரிக்கையை நிறைவேற்ற முடியவில்லை. மீண்டும் முயலுங்கள்.'],
  ['Input exceeds the size limit.', 'फ़ाइल या टेक्स्ट तय सीमा से बड़ा है।', 'உள்ளீடு அளவு வரம்பைத் தாண்டியது.'],
  ['The input is empty.', 'कुछ भेजा नहीं गया।', 'எதுவும் அனுப்பப்படவில்லை.'],
  ['This demo has reached its daily limit, so switch to Demo mode or try again tomorrow.', 'इस डेमो की आज की सीमा पूरी हो गई है, इसलिए डेमो मोड चुनें या कल फिर कोशिश करें।', 'இந்த டெமோவின் இன்றைய வரம்பு முடிந்தது, எனவே டெமோ முறைக்கு மாறுங்கள் அல்லது நாளை முயலுங்கள்.'],
  ['Open the app on localhost.', 'ऐप को localhost पर खोलें।', 'செயலியை localhost-இல் திறக்கவும்.'],
  ['Enable Sarvam mode in this app before submitting.', 'भेजने से पहले Sarvam मोड चालू करें।', 'அனுப்பும் முன் Sarvam முறையை இயக்குங்கள்.'],
  ['No API key configured. Add it to .env and restart.', 'API key नहीं है। उसे .env में डालकर सर्वर दोबारा चलाएँ।', 'API key அமைக்கப்படவில்லை. .env-இல் சேர்த்து மீண்டும் தொடங்குங்கள்.'],
  ['Another request is still running, so try again in a few seconds.', 'एक अनुरोध अभी चल रहा है, इसलिए कुछ सेकंड बाद फिर कोशिश करें।', 'இன்னொரு கோரிக்கை இன்னும் நடக்கிறது, எனவே சில விநாடிகள் கழித்து முயலுங்கள்.'],
  ['Unsupported file type.', 'यह फ़ाइल प्रकार नहीं चलता।', 'இந்தக் கோப்பு வகை ஆதரிக்கப்படவில்லை.'],
  ['Could not complete this operation. No result was assumed. Try again.', 'काम पूरा नहीं हो सका। कोई नतीजा नहीं माना गया। फिर कोशिश करें।', 'செயலை முடிக்க முடியவில்லை. எந்த முடிவும் ஊகிக்கப்படவில்லை. மீண்டும் முயலுங்கள்.'],
  ['Some pages were unreadable, so take a sharper photo or paste the complete text.', 'कुछ पेज पढ़े नहीं गए, इसलिए ज़्यादा साफ़ फ़ोटो लें या पूरा टेक्स्ट चिपकाएँ।', 'சில பக்கங்களைப் படிக்க முடியவில்லை, எனவே தெளிவான படம் எடுங்கள் அல்லது முழு உரையையும் ஒட்டுங்கள்.'],
  ['Too much text to check safely. Paste an excerpt up to 18,000 characters.', 'टेक्स्ट बहुत ज़्यादा है। 18,000 अक्षरों तक का हिस्सा पेस्ट करें।', 'பாதுகாப்பாகச் சரிபார்க்க உரை மிக அதிகம். 18,000 எழுத்துகள் வரையிலான பகுதியை ஒட்டுங்கள்.'],
  ['Sarvam is not connected. Add the key to .env and restart.', 'Sarvam जुड़ा नहीं है। key को .env में डालकर सर्वर दोबारा चलाएँ।', 'Sarvam இணைக்கப்படவில்லை. key-ஐ .env-இல் சேர்த்து மீண்டும் தொடங்குங்கள்.'],
  ['Sarvam rejected the key. Demo mode still works. If this is your server, check .env and restart.', 'Sarvam ने key नहीं मानी। डेमो मोड अब भी चलता है। अगर सर्वर आपका है तो .env जाँचकर दोबारा चलाएँ।', 'Sarvam key-ஐ ஏற்கவில்லை. டெமோ முறை இன்னும் இயங்கும். இது உங்கள் சர்வர் என்றால் .env-ஐச் சரிபார்த்து மீண்டும் தொடங்குங்கள்.'],
  ['Could not reach Sarvam, so try again in a moment; no result was assumed.', 'Sarvam से जवाब नहीं आया, इसलिए थोड़ी देर में फिर कोशिश करें; कोई नतीजा नहीं माना गया।', 'Sarvam பதிலளிக்கவில்லை, எனவே சற்று நேரத்தில் மீண்டும் முயலுங்கள்; எந்த முடிவும் ஊகிக்கப்படவில்லை.'],
  ['The photo could not be read, so upload it again.', 'फ़ोटो पढ़ी नहीं जा सकी, इसलिए उसे दोबारा अपलोड करें।', 'படத்தைப் படிக்க முடியவில்லை, எனவே மீண்டும் பதிவேற்றுங்கள்.'],
  ['Too many statements to check at once. Try a shorter pitch.', 'एक बार में बहुत सारी बातें हैं। छोटी बात जाँचें।', 'ஒரே நேரத்தில் சரிபார்க்க அதிகமான கூற்றுகள். சுருக்கமான உரையை முயலுங்கள்.'],
  ['No promises found. Enter a specific statement from the pitch.', 'कोई वादा नहीं मिला। एजेंट की कोई साफ़ बात लिखें।', 'வாக்குறுதி எதுவும் இல்லை. முகவர் சொன்ன ஒரு குறிப்பான கூற்றை உள்ளிடுங்கள்.'],
  ['Sarvam did not start reading the file. Try again, or paste the text.', 'Sarvam ने फ़ाइल पढ़ना शुरू नहीं किया। फिर कोशिश करें या टेक्स्ट पेस्ट करें।', 'Sarvam கோப்பைப் படிக்கத் தொடங்கவில்லை. மீண்டும் முயலுங்கள் அல்லது உரையை ஒட்டுங்கள்.'],
  ['Document AI did not read the whole document, so take a sharper photo or paste the text.', 'Document AI पूरा दस्तावेज़ नहीं पढ़ सका, इसलिए ज़्यादा साफ़ फ़ोटो लें या टेक्स्ट चिपकाएँ।', 'Document AI முழு ஆவணத்தையும் படிக்கவில்லை, எனவே தெளிவான படம் எடுங்கள் அல்லது உரையை ஒட்டுங்கள்.'],
  ['Reading took too long, and the file was not sent again. Try once more in a few minutes, or paste the text.', 'पढ़ने में बहुत समय लगा और फ़ाइल दोबारा नहीं भेजी गई। कुछ मिनट बाद फिर कोशिश करें या टेक्स्ट पेस्ट करें।', 'படிக்க அதிக நேரம் ஆனது, கோப்பு மீண்டும் அனுப்பப்படவில்லை. சில நிமிடங்கள் கழித்து முயலுங்கள் அல்லது உரையை ஒட்டுங்கள்.'],
  ['This recording is too large. Record up to 3 minutes.', 'रिकॉर्डिंग बहुत बड़ी है। 3 मिनट तक ही रिकॉर्ड करें।', 'பதிவு மிகப் பெரியது. 3 நிமிடங்கள் வரை பதிவு செய்யுங்கள்.'],
  ['Sarvam did not start the transcription. Try again, or type the pitch.', 'Sarvam ने लिखना शुरू नहीं किया। फिर कोशिश करें या बात लिखें।', 'Sarvam எழுத்தாக்கத்தைத் தொடங்கவில்லை. மீண்டும் முயலுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['The transcription is taking too long. It was not sent again. Record a shorter clip or type the pitch.', 'लिखने में बहुत समय लग रहा है। इसे दोबारा नहीं भेजा गया। छोटी रिकॉर्डिंग करें या बात लिखें।', 'எழுத்தாக்கம் அதிக நேரம் எடுக்கிறது. மீண்டும் அனுப்பப்படவில்லை. சிறிய பதிவைச் செய்யுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['Part of the recording could not be heard, so none of it is used. Record again or type the pitch.', 'रिकॉर्डिंग का कुछ हिस्सा सुनाई नहीं दिया, इसलिए पूरी नहीं ली गई। फिर रिकॉर्ड करें या लिखें।', 'பதிவின் ஒரு பகுதி கேட்கவில்லை, எனவே எதுவும் பயன்படுத்தப்படவில்லை. மீண்டும் பதிவு செய்யுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['Dictate could not transcribe this recording. Try again or type the pitch.', 'Dictate इस रिकॉर्डिंग को लिख नहीं सका। फिर कोशिश करें या बात लिखें।', 'Dictate இந்தப் பதிவை எழுத்தாக்க முடியவில்லை. மீண்டும் முயலுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['Nothing clear was heard, so record again closer to the microphone, or type the pitch.', 'कुछ साफ़ सुनाई नहीं दिया, इसलिए माइक के पास आकर दोबारा रिकॉर्ड करें, या बात टाइप करें।', 'தெளிவாக எதுவும் கேட்கவில்லை, எனவே மைக்ரோஃபோன் அருகே மீண்டும் பதிவு செய்யுங்கள், அல்லது தட்டச்சு செய்யுங்கள்.'],
  ['The recording holds too much to check at once. Record a shorter pitch.', 'रिकॉर्डिंग में एक बार में जाँचने के लिए बहुत कुछ है। छोटी रिकॉर्डिंग करें।', 'ஒரே நேரத்தில் சரிபார்க்க பதிவில் அதிகம் உள்ளது. சிறிய பதிவைச் செய்யுங்கள்.'],
  ['Speech was unavailable. Read the report below.', 'आवाज़ नहीं बन सकी। नीचे रिपोर्ट पढ़ें।', 'ஒலி கிடைக்கவில்லை. கீழே அறிக்கையைப் படியுங்கள்.'],
  ['Choose a supported language.', 'सूची में से कोई भाषा चुनें।', 'பட்டியலில் உள்ள ஒரு மொழியைத் தேர்ந்தெடுக்கவும்.'],
  ['The translation could not be trusted with the amounts, so it is not shown. Read the original line.', 'अनुवाद की रकमों पर भरोसा नहीं किया जा सका, इसलिए नहीं दिखाया गया। मूल लाइन पढ़ें।', 'மொழிபெயர்ப்பின் தொகைகளை நம்ப முடியவில்லை, எனவே காட்டப்படவில்லை. மூல வரியைப் படியுங்கள்.'],
  ['This recording is too large to dub. Record a shorter one.', 'यह रिकॉर्डिंग डब के लिए बहुत बड़ी है। छोटी रिकॉर्डिंग करें।', 'இந்தப் பதிவு டப் செய்ய மிகப் பெரியது. சிறிய பதிவைச் செய்யுங்கள்.'],
  ['Content Studio did not start the dubbing. Try again.', 'Content Studio ने डब शुरू नहीं किया। फिर कोशिश करें।', 'Content Studio டப்பிங்கைத் தொடங்கவில்லை. மீண்டும் முயலுங்கள்.'],
  ['The recording could not be uploaded for dubbing. Try again.', 'डब के लिए रिकॉर्डिंग अपलोड नहीं हो सकी। फिर कोशिश करें।', 'டப்பிங்கிற்குப் பதிவைப் பதிவேற்ற முடியவில்லை. மீண்டும் முயலுங்கள்.'],
  ['The dubbed audio could not be downloaded. Try again.', 'डब की हुई आवाज़ डाउनलोड नहीं हो सकी। फिर कोशिश करें।', 'டப் செய்த ஒலியைப் பதிவிறக்க முடியவில்லை. மீண்டும் முயலுங்கள்.'],
  ['Could not reach the Sarvam agent. No answer was assumed. Ask again.', 'Sarvam एजेंट से संपर्क नहीं हो सका। कोई जवाब नहीं माना गया। दोबारा पूछें।', 'Sarvam முகவரை அணுக முடியவில்லை. எந்தப் பதிலும் ஊகிக்கப்படவில்லை. மீண்டும் கேளுங்கள்.'],
  ['The Sarvam agent could not be created. Try again later.', 'Sarvam एजेंट नहीं बन सका। बाद में कोशिश करें।', 'Sarvam முகவரை உருவாக்க முடியவில்லை. பின்னர் முயலுங்கள்.'],
  ['The Sarvam agent could not start a session. Ask again.', 'Sarvam एजेंट बातचीत शुरू नहीं कर सका। दोबारा पूछें।', 'Sarvam முகவர் அமர்வைத் தொடங்க முடியவில்லை. மீண்டும் கேளுங்கள்.'],
  ['The agent gave no usable answer. Ask again.', 'एजेंट से काम का जवाब नहीं मिला। दोबारा पूछें।', 'முகவரிடமிருந்து பயனுள்ள பதில் கிடைக்கவில்லை. மீண்டும் கேளுங்கள்.'],
  ['Practice calls are not set up on this server.', 'इस सर्वर पर अभ्यास कॉल चालू नहीं है।', 'இந்த சர்வரில் பயிற்சி அழைப்புகள் அமைக்கப்படவில்லை.'],
  ['This demo has reached its daily limit for practice calls.', 'आज की अभ्यास कॉल की सीमा पूरी हो गई।', 'பயிற்சி அழைப்புகளுக்கான இன்றைய வரம்பு முடிந்தது.'],
  ['Could not reach Voice Agents. Please try later.', 'Voice Agents से संपर्क नहीं हो सका। बाद में कोशिश करें।', 'Voice Agents-ஐ அணுக முடியவில்லை. பின்னர் முயலுங்கள்.'],
  ['Voice Agents gave no session. Please try later.', 'Voice Agents से कॉल शुरू नहीं हुई। बाद में कोशिश करें।', 'Voice Agents அமர்வைத் தரவில்லை. பின்னர் முயலுங்கள்.'],
  ['Voice Agents gave an unexpected address. Please try later.', 'Voice Agents से गलत पता मिला। बाद में कोशिश करें।', 'Voice Agents எதிர்பாராத முகவரியைத் தந்தது. பின்னர் முயலுங்கள்.'],
  ['The call could not start. Check your microphone and try again.', 'कॉल शुरू नहीं हुई। माइक्रोफ़ोन जाँचकर फिर कोशिश करें।', 'அழைப்பைத் தொடங்க முடியவில்லை. மைக்ரோஃபோனைச் சரிபார்த்து மீண்டும் முயலுங்கள்.'],
  ['The call could not connect. Please try later.', 'कॉल जुड़ नहीं सकी। बाद में कोशिश करें।', 'அழைப்பை இணைக்க முடியவில்லை. பின்னர் முயலுங்கள்.']
];
// Sentences with a value inside. The value is copied as it is.
const templates = [
  [/^([\d.]+)% flat$/, '$1% फ्लैट', '$1% ஃபிளாட்'],
  [/^Stop · (\d+)s$/, 'रोकें · $1 से.', 'நிறுத்து · $1 வி.'],
  [/^Written terms · Line (\d+)$/, 'दस्तावेज़ · लाइन $1', 'ஆவணம் · வரி $1'],
  [/^Written terms · Page (\d+) · Line (\d+)$/, 'दस्तावेज़ · पेज $1 · लाइन $2', 'ஆவணம் · பக்கம் $1 · வரி $2'],
  [/^Possible match · Line (\d+)$/, 'शायद यह लाइन · लाइन $1', 'பொருந்தக்கூடிய வரி · வரி $1'],
  [/^Possible match · Page (\d+) · Line (\d+)$/, 'शायद यह लाइन · पेज $1 · लाइन $2', 'பொருந்தக்கூடிய வரி · பக்கம் $1 · வரி $2'],
  [/^(₹[\d,.]+) cost of borrowing$/, 'लागत $1', 'செலவு $1'],
  [/^Worked out by code from lines? ([\d, ]+)\. Check them against the original\.$/, 'यह हिसाब कोड ने लाइन $1 से किया है। असली दस्तावेज़ से मिला लें।', 'வரி $1-இலிருந்து நிரல் கணக்கிட்டது. மூல ஆவணத்துடன் ஒப்பிடுங்கள்.'],
  [/^Checked by Sarvam 105B, Sarvam Prism and Clef in ([\d.]+) seconds\. AI can miss a promise or a condition\. Compare each line with the original\.$/,
    'Sarvam 105B, Sarvam Prism और Clef ने $1 सेकंड में जाँचा। AI से कोई वादा या शर्त छूट सकती है। हर लाइन को असली दस्तावेज़ से मिलाएँ।',
    'Sarvam 105B, Sarvam Prism, Clef $1 விநாடிகளில் சரிபார்த்தன. AI ஒரு வாக்குறுதியையோ நிபந்தனையையோ தவறவிடலாம். ஒவ்வொரு வரியையும் மூல ஆவணத்துடன் ஒப்பிடுங்கள்.'],
  [/^Checked by Sarvam 105B and Sarvam Prism in ([\d.]+) seconds\. AI can miss a promise or a condition\. Compare each line with the original\.$/,
    'Sarvam 105B और Sarvam Prism ने $1 सेकंड में जाँचा। AI से कोई वादा या शर्त छूट सकती है। हर लाइन को असली दस्तावेज़ से मिलाएँ।',
    'Sarvam 105B, Sarvam Prism $1 விநாடிகளில் சரிபார்த்தன. AI ஒரு வாக்குறுதியையோ நிபந்தனையையோ தவறவிடலாம். ஒவ்வொரு வரியையும் மூல ஆவணத்துடன் ஒப்பிடுங்கள்.'],
  [/^Prism’s top choice was “(.+)” \(([\d.]+)% model probability\)\. This is not a measure of accuracy\.$/,
    'Prism की पहली पसंद “$1” थी (मॉडल संभावना $2%)। यह सटीकता का माप नहीं है।',
    'Prism-இன் முதல் தேர்வு “$1” (மாடல் சாத்தியக்கூறு $2%). இது துல்லியத்தின் அளவு அல்ல.'],
  [/^The written terms changed\. Still using the (.+) you entered\. Check against the new terms\.$/,
    'लिखी शर्तें बदल गई हैं। आपकी भरी $1 अभी इस्तेमाल हो रही है। नई शर्तों से मिलाएँ।',
    'எழுத்து விதிகள் மாறிவிட்டன. நீங்கள் உள்ளிட்ட $1 இன்னும் பயன்படுத்தப்படுகிறது. புதிய விதிகளுடன் ஒப்பிடுங்கள்.'],
  [/^Sarvam returned (\d+) on ([\w-]+), so try again in a minute; nothing you typed was lost\.$/,
    'Sarvam ने $2 पर $1 लौटाया, इसलिए एक मिनट बाद फिर कोशिश करें; आपका लिखा हुआ सुरक्षित है।',
    'Sarvam $2-இல் $1 என்று பதிலளித்தது, எனவே ஒரு நிமிடம் கழித்து முயலுங்கள்; நீங்கள் உள்ளிட்டது பத்திரமாக உள்ளது.'],
  [/^The Sarvam agent returned (\d+)\. Try again later\.$/,
    'Sarvam एजेंट ने $1 लौटाया। बाद में कोशिश करें।',
    'Sarvam முகவர் $1 என்று பதிலளித்தார். பின்னர் முயலுங்கள்.'],
  [/^Voice Agents returned (\d+)\. Please try later\.$/,
    'Voice Agents ने $1 लौटाया। बाद में कोशिश करें।',
    'Voice Agents $1 என்று பதிலளித்தது. பின்னர் முயலுங்கள்.'],
  [/^The sales pitch is ([\d,]+) characters over the ([\d,]+) limit\. Nothing was removed\. Shorten the text yourself, and keep every condition with its promise or clause\.$/,
    'एजेंट की बात $2 अक्षरों की सीमा से $1 अक्षर ज़्यादा है। कुछ हटाया नहीं गया। टेक्स्ट खुद छोटा करें और हर शर्त को उसके वादे या क्लॉज़ के साथ रखें।',
    'முகவர் சொன்னது $2 எழுத்து வரம்பை விட $1 அதிகம். எதுவும் நீக்கப்படவில்லை. நீங்களே சுருக்குங்கள், ஒவ்வொரு நிபந்தனையையும் அதன் விதியுடன் வையுங்கள்.'],
  [/^The written terms are ([\d,]+) characters over the ([\d,]+) limit\. Nothing was removed\. Shorten the text yourself, and keep every condition with its promise or clause\.$/,
    'लिखी शर्तें $2 अक्षरों की सीमा से $1 अक्षर ज़्यादा है। कुछ हटाया नहीं गया। टेक्स्ट खुद छोटा करें और हर शर्त को उसके वादे या क्लॉज़ के साथ रखें।',
    'எழுத்து விதிகள் $2 எழுத்து வரம்பை விட $1 அதிகம். எதுவும் நீக்கப்படவில்லை. நீங்களே சுருக்குங்கள், ஒவ்வொரு நிபந்தனையையும் அதன் விதியுடன் வையுங்கள்.']
];
const column = { hi:1, ta:2 };
const squash = text => text.replace(/\s+/g, ' ').trim();
const known = new Map(table.map(row => [squash(row[0]), row]));

export function translate(text, lang) {
  const at = column[lang], key = squash(text);
  if (!at || !key) return text;
  let out = known.get(key)?.[at];
  if (!out) {
    const found = templates.find(([pattern]) => pattern.test(key));
    if (!found) return text;
    // A captured label such as “Contradicted”, or a list of field names, is translated too.
    const word = bit => bit === ' and ' ? ' ' + known.get('and')[at] + ' ' : known.get(bit)?.[at] ?? bit;
    const value = part => part.split(/(, | and )/).map(word).join('');
    out = key.replace(found[0], (...groups) => found[at].replace(/\$(\d)/g, (_, n) => value(groups[n])));
  }
  return /^\s*/.exec(text)[0] + out + /\s*$/.exec(text)[0];
}

const SKIP = 'textarea,script,style,blockquote,.claim,[translate=no]';
const attributes = ['placeholder', 'aria-label', 'title'];

// Returns a function that gives the chosen language. The choice is kept for the next visit.
export function startLanguage(picker, changed) {
  const seen = new WeakMap();
  let lang = 'en';
  // "seen" holds the English text and what was shown, so a new value set by the app is noticed.
  function swap(owner, name, get, set) {
    const now = get(), all = seen.get(owner) || {};
    const english = all[name] && all[name].shown === now ? all[name].english : now;
    const shown = translate(english, lang);
    all[name] = { english, shown };
    seen.set(owner, all);
    if (shown !== now) set(shown);
  }
  function apply(root) {
    if (root.nodeType === 3) { if (root.parentElement && !root.parentElement.closest(SKIP)) swap(root, 'text', () => root.data, v => { root.data = v; }); return; }
    if (root.nodeType !== 1) return;
    for (const el of [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')])
      if (!el.closest('[translate=no]')) for (const a of attributes) if (el.hasAttribute(a)) swap(el, a, () => el.getAttribute(a), v => el.setAttribute(a, v));
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) apply(walk.currentNode);
  }
  function use(next) {
    lang = column[next] ? next : 'en';
    picker.value = lang;
    document.documentElement.lang = lang === 'en' ? 'en-IN' : lang + '-IN';
    apply(document.body);
  }
  new MutationObserver(list => {
    if (lang === 'en') return;
    for (const m of list) if (m.type === 'characterData') apply(m.target); else m.addedNodes.forEach(apply);
  }).observe(document.body, { childList:true, characterData:true, subtree:true });
  picker.onchange = () => {
    use(picker.value);
    try { localStorage.setItem('bareeki-language', lang); } catch {}
    changed();
  };
  let saved = '';
  try { saved = localStorage.getItem('bareeki-language') || ''; } catch {}
  use(saved || navigator.language?.slice(0, 2));
  return () => lang;
}
