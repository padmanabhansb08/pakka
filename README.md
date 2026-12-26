# Bareeki

**He said no fee. It really costs 17.06% a year.**

**[Try it live](https://pakka-0iod.onrender.com)** · **[Watch the demo](https://pakka-0iod.onrender.com/demo.mp4)** · Save More Money, [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)

*Bareeki* (बारीकी) means fine detail. Say what a loan or insurance agent promised, add the paper, and see the real cost, the lines that disagree, and a message asking the agent to confirm in writing before you sign.

<img src="docs/screens/cost-card.png" width="620" alt="Rupee card: real yearly rate 17.06%, quoted as 6.62% flat">

*A fictional loan of ₹1,00,000 with a ₹2,000 fee and 12 payments of ₹8,885. Code does this sum. No model is involved.*

## Try it in 30 seconds

1. Open [the site](https://pakka-0iod.onrender.com). It opens with a saved result from a real check of this fictional loan. Free hosting can take about 30 seconds to start.
2. Read the cost card, then the red card: the promise, the exact line against it, and what to ask.
3. Select **Check promises** to run it again on the real models.
4. Scroll to **Get it in writing** for the message to the agent.

Use fictional or redacted text only. Checks, files and recordings go to Sarvam.

![A Hindi pitch against an English loan photo: real rate 18.09%, "no processing fee" contradicted by a ₹3,000 fee](docs/screens/hindi.png)
*A Hindi pitch checked against a photo of a fictional loan sheet. Real Sarvam output.*

## What each Sarvam product does

| Product | Its job here | Code |
| --- | --- | --- |
| Saaras v4 | Writes down a spoken pitch | [sarvam.mjs](sarvam.mjs#L409) |
| Sarvam Dictate | Writes down a long recording, up to 3 minutes | [sarvam.mjs](sarvam.mjs#L383) |
| Document AI | Reads a photo or PDF of the terms, tables included | [sarvam.mjs](sarvam.mjs#L350) |
| Sarvam 105B | Lists each promise in the pitch | [sarvam.mjs](sarvam.mjs#L273) |
| Sarvam Prism | Picks each verdict and the line that decides it | [sarvam.mjs](sarvam.mjs#L312) |
| Clef | Checks that amounts read from a photo are really in it | [sarvam.mjs](sarvam.mjs#L245) |
| Bulbul v4 Flash | Reads the report aloud | [sarvam.mjs](sarvam.mjs#L419) |
| Sarvam Translate | Reads a quoted line in your language | [sarvam.mjs](sarvam.mjs#L431) |
| Token Factory (Gemma 4) | Explains a quoted line in everyday words | [sarvam.mjs](sarvam.mjs#L447) |
| Content Studio | Dubs a recorded pitch into your language, in a preset voice | [sarvam.mjs](sarvam.mjs#L464) |
| Cowork (Managed Agents) | An agent with no tools that answers from your written terms | [ask.mjs](ask.mjs#L54) |
| Voice Agents | Plays the salesperson so you can practise. [Needs setup](docs/voice-agent.md): not set up on the live site, so its button is hidden | [voice.mjs](voice.mjs#L16) |

Code copies the quoted line and builds the question, so neither can be invented. Weak evidence gives **Needs review**, not a guess. [How it works](docs/HOW-IT-WORKS.md) has the rules, what each product receives, privacy and hosting.

## Languages

Speak the promise in English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu. Assamese can be typed: speaking it has not been tried, **Listen** does not read it, and a short sentence with neither ৰ nor ৱ nor a common Assamese word is taken for Bengali. The paper can be in another language, such as English.

The page is in English, Hindi and Tamil. No fluent speaker has checked the Hindi and Tamil wording, or the message wording for the other languages, which came from Sarvam Translate.

## Results

All documents are fictional and the project wrote the labels. These results do not measure real-world accuracy.

**58 labelled promises** in English, Hindi, Tamil and Telugu, through the real API. Every recorded run:

| Setup | Correct of 58, per run | Wrong |
| --- | --- | --- |
| Prism alone | 57 | 0 |
| Clef also had to agree | 55, 56 | 0 |
| Clef checks photos only | 56, 57, 57, 57 | 0 |
| Current: code builds the questions | 57, 57, 57, 57 | 0 |

The rest went to review. As a second judge, Clef caught no wrong verdict and doubted true ones, so it now only checks photos.

**25 fictional loan sheets**, labelled before the cost reader saw them. First run: 19 right, 3 with no card where one was due, and 3 with a **wrong figure**. After fixing the causes, all 25 are right. The fixes were made against these sheets, so expect misses on new ones.

**Other checks:** one three-promise pitch in each of eleven Indian languages against English terms gave the expected verdicts and lines, through the real API. Thirty translated loan lines kept their amounts. `npm test` runs 165 tests offline.

## Limits

- Not tried on a real phone, in Safari or with a physical microphone. No real voice call has been made.
- Real lender papers, photographed paper and noisy rooms have not been tested.
- The cost card assumes one upfront fee and equal monthly payments. It does not add GST, other charges or rate changes. When money is held back another way, it shows no figure.
- A model can pick the wrong line and OCR can misread. Check the original.
- This is not legal or financial advice.

## Tried by real people

TODO (Shreekumar): who tried it, on what phone, in which language, and what confused them. Nothing to report yet.

## Setup

Needs [Node.js](https://nodejs.org) 22.13 or newer and nothing else.

```sh
cp -n .env.example .env
npm start
```

Open http://127.0.0.1:4173. Without a key the app runs in Demo mode. For the live AI, put a key from [Indus](https://indus.sarvam.ai/key-management) after `SARVAM_API_KEY=` in `.env`, restart, select **Demo mode**, then **Enable Sarvam mode**. Never commit `.env` or paste the key into a chat.

The project was first called Pakka?, so its links still use that word.
