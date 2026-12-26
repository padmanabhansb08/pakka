// Shows the interface in Hindi or Tamil. English stays in the page and in app.mjs, and this file
// swaps each known sentence. Anything unknown, such as the user's own text, is left alone.
// Text inside [translate=no], a text box or a quoted line is never touched.
const table = [
  ['Check the', 'साइन करने से पहले', 'கையெழுத்துக்கு முன்'],
  ['fine print.', 'बारीकी जाँचें।', 'கவனமாகப் பாருங்கள்.'],
  ['Compare what you were told with what’s in writing.', 'जो आपसे कहा गया, उसे लिखे हुए से मिलाइए।', 'உங்களிடம் சொன்னதை, எழுதியிருப்பதுடன் ஒப்பிடுங்கள்.'],
  ['Demo mode', 'डेमो मोड', 'டெமோ முறை'],
  ['Sarvam mode', 'Sarvam मोड', 'Sarvam முறை'],
  ['How it works', 'यह कैसे काम करता है', 'இது எப்படி வேலை செய்கிறது'],
  ['New check', 'नई जाँच', 'புதிய சோதனை'],
  ['Saved result from a real check', 'असली जाँच का सहेजा हुआ नतीजा', 'உண்மையான சோதனையின் சேமித்த முடிவு'],
  ['Translate this line', 'इस लाइन का अनुवाद', 'இந்த வரியை மொழிபெயர்'],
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
  ['What happens if I close the loan early?', 'लोन जल्दी बंद करने पर क्या होता है?', 'கடனை முன்கூட்டியே முடித்தால் என்ன ஆகும்?'],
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
  ['Could not start the microphone. Check permissions or type the sales pitch.', 'माइक्रोफ़ोन शुरू नहीं हुआ। अनुमति जाँचें या एजेंट की बात टाइप करें।', 'மைக்ரோஃபோனைத் தொடங்க முடியவில்லை. அனுமதியைச் சரிபார்க்கவும் அல்லது தட்டச்சு செய்யவும்.'],
  ['Upload written terms', 'लिखी शर्तें अपलोड करें', 'விதிகளைப் பதிவேற்று'],
  ['Use a PDF, JPG or PNG up to 8 MB. Sarvam processes and may retain files. Redact personal details first. A photo is also sent with each check, so its amounts can be compared. Plain text files load locally.', '8 MB तक की PDF, JPG या PNG चुनें। फ़ाइल Sarvam को जाती है और वहाँ कुछ समय रह सकती है। पहले निजी जानकारी छिपाएँ। टेक्स्ट फ़ाइल इसी डिवाइस पर खुलती है। हर जाँच के साथ फ़ोटो भी भेजी जाती है, ताकि उसकी रकमें मिलाई जा सकें।', '8 MB வரையிலான PDF, JPG அல்லது PNG-ஐத் தேர்ந்தெடுக்கவும். கோப்பு Sarvam-க்குச் செல்லும், அங்கே சேமிக்கப்படலாம். முதலில் தனிப்பட்ட விவரங்களை மறைக்கவும். உரைக் கோப்புகள் இந்தச் சாதனத்திலேயே திறக்கும். தொகைகளை ஒப்பிட, ஒவ்வொரு சரிபார்ப்புடனும் புகைப்படமும் அனுப்பப்படும்.'],
  ['Clef, the second judge, agreed.', 'दूसरे जज Clef ने भी यही माना।', 'இரண்டாவது நடுவரான Clef-ம் இதையே சொன்னது.'],
  ['Prism read this as contradicted, but Clef, the second judge, did not agree.', 'Prism के अनुसार दस्तावेज़ अलग बात कहता है, पर दूसरे जज Clef ने यह नहीं माना।', 'ஆவணம் முரண்படுகிறது என்று Prism கூறியது, ஆனால் இரண்டாவது நடுவரான Clef ஒப்புக்கொள்ளவில்லை.'],
  ['Clef, the second judge, gave no usable answer, so this contradiction is not confirmed.', 'दूसरे जज Clef से काम का जवाब नहीं मिला, इसलिए इस विरोध की पुष्टि नहीं हुई है।', 'இரண்டாவது நடுவரான Clef-இடமிருந்து பயனுள்ள பதில் கிடைக்கவில்லை, எனவே இந்த முரண்பாடு உறுதி செய்யப்படவில்லை.'],
  ['The amount in this line could not be matched to your photo. Check the line against the photo.', 'इस लाइन की रकम आपकी फ़ोटो से मेल खाती हुई साबित नहीं हुई। लाइन को फ़ोटो से मिलाएँ।', 'இந்த வரியில் உள்ள தொகையை உங்கள் புகைப்படத்துடன் பொருத்த முடியவில்லை. வரியைப் புகைப்படத்துடன் ஒப்பிடுங்கள்.'],
  ['This replaces the written terms. Review the text before running a check.', 'यह मौजूदा शर्तों की जगह ले लेगा। जाँचने से पहले टेक्स्ट पढ़ें।', 'இது தற்போதைய விதிகளை மாற்றிவிடும். சரிபார்க்கும் முன் உரையைப் படியுங்கள்.'],
  ['Document language', 'दस्तावेज़ की भाषा', 'ஆவணத்தின் மொழி'],
  ['Listen is not available for Assamese yet. Read the report below.', 'असमिया के लिए सुनने की सुविधा अभी नहीं है। नीचे रिपोर्ट पढ़ें।', 'அசாமியத்தில் கேட்கும் வசதி இன்னும் இல்லை. கீழே உள்ள அறிக்கையைப் படியுங்கள்.'],
  ['Load written terms', 'शर्तें लोड करें', 'விதிகளை ஏற்று'],
  ['Replace your inputs?', 'मौजूदा जानकारी बदलें?', 'தற்போதைய தகவலை மாற்றவா?'],
  ['Replace inputs', 'बदलें', 'மாற்று'],
  ['Keep editing', 'रहने दें', 'அப்படியே இருக்கட்டும்'],
  ['Type exactly what the agent promised…', 'एजेंट ने जो वादा किया, वही लिखें…', 'முகவர் சொன்னதை அப்படியே எழுதுங்கள்…'],
  ['Paste the relevant clauses from your loan or insurance document…', 'अपने लोन या बीमा दस्तावेज़ की शर्तें यहाँ पेस्ट करें…', 'உங்கள் கடன் அல்லது காப்பீட்டு ஆவணத்தின் விதிகளை இங்கே ஒட்டுங்கள்…'],
  ['Too many requests. Wait a few minutes and try again.', 'बहुत ज़्यादा अनुरोध हो गए। कुछ मिनट बाद फिर कोशिश करें।', 'அதிகமான கோரிக்கைகள். சில நிமிடங்கள் கழித்து முயற்சிக்கவும்.'],
  ['Sarvam rate limit reached. Wait a minute before trying again.', 'Sarvam की सीमा पूरी हो गई। एक मिनट बाद फिर कोशिश करें।', 'Sarvam வரம்பு எட்டப்பட்டது. ஒரு நிமிடம் கழித்து முயற்சிக்கவும்.'],
  ['Could not reach Sarvam or read its response. No result was assumed.', 'Sarvam से जवाब नहीं मिला। कोई नतीजा नहीं माना गया।', 'Sarvam-இலிருந்து பதில் கிடைக்கவில்லை. எந்த முடிவும் ஊகிக்கப்படவில்லை.']
];
// Sentences with a value inside. The value is copied as it is.
const templates = [
  [/^Stop · (\d+)s$/, 'रोकें · $1 से.', 'நிறுத்து · $1 வி.'],
  [/^Written terms · Line (\d+)$/, 'दस्तावेज़ · लाइन $1', 'ஆவணம் · வரி $1'],
  [/^Written terms · Page (\d+) · Line (\d+)$/, 'दस्तावेज़ · पेज $1 · लाइन $2', 'ஆவணம் · பக்கம் $1 · வரி $2'],
  [/^Possible match · Line (\d+)$/, 'शायद यह लाइन · लाइन $1', 'பொருந்தக்கூடிய வரி · வரி $1'],
  [/^Possible match · Page (\d+) · Line (\d+)$/, 'शायद यह लाइन · पेज $1 · लाइन $2', 'பொருந்தக்கூடிய வரி · பக்கம் $1 · வரி $2'],
  [/^(₹[\d,.]+) cost of borrowing$/, 'लागत $1', 'செலவு $1'],
  [/^Worked out by code from line ([\d, ]+)\. Check them against the original\.$/, 'यह हिसाब कोड ने लाइन $1 से किया है। असली दस्तावेज़ से मिला लें।', 'வரி $1-இலிருந்து நிரல் கணக்கிட்டது. மூல ஆவணத்துடன் ஒப்பிடுங்கள்.'],
  [/^Checked by Sarvam 105B, Sarvam Prism and Clef in ([\d.]+) seconds\. AI can miss a promise or a condition\. Compare each line with the original\.$/,
    'Sarvam 105B, Sarvam Prism और Clef ने $1 सेकंड में जाँचा। AI से कोई वादा या शर्त छूट सकती है। हर लाइन को असली दस्तावेज़ से मिलाएँ।',
    'Sarvam 105B, Sarvam Prism, Clef $1 விநாடிகளில் சரிபார்த்தன. AI ஒரு வாக்குறுதியையோ நிபந்தனையையோ தவறவிடலாம். ஒவ்வொரு வரியையும் மூல ஆவணத்துடன் ஒப்பிடுங்கள்.'],
  [/^Checked by Sarvam 105B and Sarvam Prism in ([\d.]+) seconds\. AI can miss a promise or a condition\. Compare each line with the original\.$/,
    'Sarvam 105B और Sarvam Prism ने $1 सेकंड में जाँचा। AI से कोई वादा या शर्त छूट सकती है। हर लाइन को असली दस्तावेज़ से मिलाएँ।',
    'Sarvam 105B, Sarvam Prism $1 விநாடிகளில் சரிபார்த்தன. AI ஒரு வாக்குறுதியையோ நிபந்தனையையோ தவறவிடலாம். ஒவ்வொரு வரியையும் மூல ஆவணத்துடன் ஒப்பிடுங்கள்.']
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
    out = key.replace(found[0], found[at]);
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
