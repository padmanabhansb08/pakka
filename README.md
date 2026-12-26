# Bareeki

**The agent says "no fee". The paper says ₹2,000. Bareeki shows you the line, and helps you get the truth in writing.**

*Bareeki* (बारीकी) means fine detail. Say or type what a loan or insurance agent promised, add a photo of the paper, and see which promises are really there. Then send the agent a message asking them to confirm the rest in writing, before you sign. The pitch can be in Hindi and the paper in English.

**[Try it live](https://pakka-0iod.onrender.com)** · **[Watch the demo (under a minute)](https://pakka-0iod.onrender.com/demo.mp4)** · Save More Money track · [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)

<img src="docs/screens/cost-card.png" width="620" alt="What this loan really costs: you receive ₹1,47,000, you repay ₹1,74,000, a real rate of 18.09% a year. The same loan without the fee can be quoted as 8.00% flat.">

*The agent said there was no fee. Code worked this out from a photo of a fictional loan sheet.*

![A Hindi sales pitch checked against a scanned English loan sheet. "No processing fee" is marked Contradicted, with the line that says Processing fee, upfront, ₹2,000. The EMI is Supported, free insurance is Not mentioned, and closing the loan free of charge is Contradicted.](docs/screens/hindi.png)
*A Hindi pitch checked against a scanned English loan sheet. The lender is fictional. The results are real Sarvam output.*

## Try it in 30 seconds

1. Open [the site](https://pakka-0iod.onrender.com). On free hosting, the first visit can take up to a minute.
2. The page opens with a saved result from a real check of a fictional loan. Select **Check promises** to run it again on the real Sarvam models.
3. Open the red card to see the exact line that contradicts the agent, and a question to ask.
4. Scroll to **Get it in writing** for a ready message to the agent.
5. Choose **Loan in Tamil** from the list, or select **Record** and repeat a pitch in your own language.

Use fictional or redacted text only. Checks, files and recordings go to Sarvam.

| On a phone, in Tamil | What the loan really costs |
| --- | --- |
| <img src="docs/screens/tamil-phone.png" width="280" alt="The Tamil sample on a phone: one promise contradicted, one supported and one not mentioned"> | <img src="docs/screens/calculator.png" width="520" alt="A loan of ₹1,00,000 with a ₹2,000 fee and 12 payments of ₹8,885 has an effective annual rate of 17.06%"> |

## What the loan really costs

When the terms state the loan amount, fee, EMI and number of months, the report opens with what you receive, what you repay and the real yearly rate. For the sample: receive ₹98,000, repay ₹1,06,620, 17.06% a year. Leave out the fee, and the same loan can be quoted as "6.62% flat".

Code reads these figures and does the sum. No model is involved. If a figure is missing, conditional, or stated two ways, Bareeki says so and gives no number. GST, other charges and floating rates are pointed out, not added in.

## Your language

Speak or type the promise in Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu, while the paper stays in English. Or type it in Assamese: speech in Assamese has not been tried, **Listen** does not read it, and a short Assamese sentence with neither ৰ nor ৱ nor a common Assamese word is taken for Bengali. Under a quoted line, **Translate this line** reads it in your language. The original line stays the evidence, and a translation that changes or loses an amount is not shown.

The page is available in English, Hindi and Tamil. The Hindi and Tamil wording has not yet been checked by a fluent speaker.

## Get it in writing

<img src="docs/screens/in-writing.png" width="560" alt="A Hindi message to the agent. It lists three promises, quotes the lines of the document that contradict two of them, asks where the third is written, and says the decision will follow the written reply. Buttons: Open in WhatsApp, Copy message.">

A verdict alone does not protect anyone. Bareeki turns every contradicted, missing or unclear promise into one polite message, with the exact promise and the exact line. It is written in the language of the pitch: English or one of the eleven above. The wording for Assamese, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia and Punjabi came from Sarvam Translate, and no fluent speaker has checked it.

Code builds the message from checked text. No model writes it, so an amount cannot change on the way. You can edit it, and only you can send it.

## What each Sarvam product does

| Product | Its job here |
| --- | --- |
| Saaras v4 | Turns a spoken pitch into text |
| Sarvam Dictate | Turns a long recording, up to 3 minutes, into text |
| Document AI | Reads a photo or PDF of the terms, including tables |
| Sarvam 105B | Lists each promise and suggests a question for the agent |
| Sarvam Prism | Picks the verdict and the line that decides it, with a probability |
| Clef | When the terms came from a photo, checks that the amounts in a contradicted or supported line are really in the photo |
| Bulbul v4 Flash | Reads the report aloud |
| Sarvam Translate | Reads a quoted line in your language, on request |
| Token Factory (Gemma 4) | Explains a quoted line in everyday words, on request |
| Content Studio | Dubs a recorded pitch into your language, in a preset voice, on request |
| Cowork (Managed Agents) | An agent with no tools that answers a question from the written terms, and points to the lines |
| Voice Agents | Plays the salesperson, so you can practise asking for each point in writing. Needs [a short setup](docs/voice-agent.md), and stays hidden without it |

```mermaid
flowchart TB
    V([Spoken pitch]) --> S[Saaras writes it down]
    D([Photo or PDF]) --> O[Document AI reads the lines]
    S --> L[Sarvam 105B lists the promises]
    L --> C[Code restores any changed wording]
    C --> R[Sarvam Prism picks a verdict and a line]
    O --> R
    R --> G{Confident, with a matching line?}
    G -->|yes| X{Contradicted or supported, with an amount read from a photo?}
    X -->|no| K[Report with the exact line]
    X -->|yes| J{Clef finds the amount in the photo?}
    J -->|yes| K
    J -->|no| N
    G -->|no| N[Needs review]
    K --> T[Sarvam Translate reads a quoted line, on request]
    K --> W[Message asking the agent to confirm in writing]
    N --> W
```

**The models are never the last word.** Code copies the quoted line from the document, so it cannot be invented. If 105B changes an amount or drops a word like "no", the original sentence is checked instead. A suggested question is replaced if it changes an amount, or drops something like "plus GST" or "non-refundable".

## How well it works

| Check | Result |
| --- | --- |
| 58 labelled promises in English, Hindi, Tamil and Telugu, through the real API | Four runs: 56, 57, 57 and 57 of 58 correct, the rest sent to review, 0 wrong |
| One three-promise pitch in each of ten Indian languages, against the same English terms, through the real API | All ten gave the expected verdicts and lines |
| Three English loan lines translated into each of those ten languages | All 30 kept their amounts |
| Two typed Assamese pitches, five promises, against English terms, through the real API | All five gave the expected verdicts and lines |
| Project tests, offline | 184 passing |

Three runs were made when Clef was first limited to photos, and the fourth after supported lines joined the photo check. The evaluation uses no photo, so Clef is not called in any of them.

Clef was tried as a second judge that had to agree before a promise was marked contradicted. On these 58 it caught no wrong verdict and sent true contradictions to review, so it now only compares amounts with a photo. Some tests that already existed were changed for this, because they expected Clef to overrule Prism. If Clef does not answer, the verdict stays and the report says the amount was not checked.

On one photo of a fictional loan sheet, Clef found the right amounts, and sent the EMI line to review each of the three times one digit of the EMI was changed in the text (₹7,250 to ₹7,350, ₹7,260 and ₹1,250). The cost card does not use this check, so compare its figures with your document.

The 16 documents are made up, and the labels were written by the project, so this does not measure real-world accuracy. The language rows are one short example each, and check verdicts and amounts, not how natural the wording is. Real policies, photographed paper and noisy rooms have not been tested yet.

## Run it yourself

1. Install [Node.js](https://nodejs.org) version 22.13 or newer. There is nothing else to install.
2. Download this repository and open a terminal in its folder.
3. To use the live AI, create a key on [Indus](https://indus.sarvam.ai/key-management), copy `.env.example` to `.env` next to `server.mjs`, and put the key after `SARVAM_API_KEY=`. Never commit `.env` or paste the key into a chat. Without a key, the app still runs in Demo mode. In PowerShell you can create the file once like this:

```powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

On macOS or Linux:

```sh
cp -n .env.example .env
```

4. Start the app:

```sh
npm start
```

5. Open http://127.0.0.1:4173. Run this way, the server only accepts connections from this computer.

The app opens in **Demo mode** even if a key is available. For the live AI, select **Demo mode**, then **Enable Sarvam mode**. The switch alone sends no user content. A configured key only establishes that a value is present, so try a fictional example first to confirm account access and billing.

### Walk through the examples in Demo mode

1. Open the first contradiction. The sample loan deducts ₹2,000 despite a promise of no fee.
2. Open the calculator. The borrower receives ₹98,000 and pays 12 instalments of ₹8,885. The total repayment is ₹1,06,620 and the cost is ₹8,620.
3. Change the promised EMI to ₹7,000 and press **Check promises**. Open the second contradiction to see the promised and written amounts.
4. Switch to **Life insurance** for a guaranteed return that the policy disclaims, or **Loan in Tamil** for a Tamil pitch and questions. Print the full report with the printer icon.

These are fictional examples. In Demo mode the local checker recognises a small set of phrases against the included documents. For unfamiliar text, it only proposes possible lines for manual review. It cannot establish a custom document's meaning. Local playback requires a matching on-device browser voice.

Run `npm test` for the offline test suite. The rest of this README explains how evidence, the calculator, privacy and hosting work.

| Action | Sarvam product | Data sent when enabled |
| --- | --- | --- |
| Record, up to 25 seconds | [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | The audio, after you confirm permission |
| Record, up to 3 minutes | [Sarvam Dictate](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/long-recordings) | The audio. The job is deleted once it is read |
| Upload a scan | [Document AI Parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) | One PNG, JPEG or PDF up to 8 MB |
| Check promises | [Sarvam 105B](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) | Pitch, to list its promises and suggest questions |
| Check promises | [Sarvam Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) | Each promise and all supplied terms, to choose a verdict and a line |
| Check promises | [Clef](https://docs.sarvam.ai/api/token-factory/models/clef) | Only if the terms came from a photo and a contradicted or supported line has an amount: those lines, all supplied terms and a smaller copy of the photo |
| Listen | [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | Report text, verdicts and questions |
| Translate this line | [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) | One quoted line of the document |
| Explain in plain words | [Gemma 4 on Token Factory](https://docs.sarvam.ai/api/token-factory/chat-completions) | One quoted line of the document |
| Dub recording | [Content Studio dubbing](https://docs.sarvam.ai/creative/api/dubbing/overview) | A recording of up to a minute. Sarvam keeps the job and its audio. The speaker's voice is not cloned |
| Ask about your terms | [Managed Agents](https://docs.sarvam.ai/managed-agents/overview) | The written terms and the question. The session is deleted after the answer |
| Practise this call | [Voice Agents](https://docs.sarvam.ai/voice-agents/deploy/deploy-with-code) | Your voice, and the open promises with their lines |

Text imports use your browser. Checks are limited to 5,000 pitch characters and 18,000 document characters, and live checks to 100 statements. Longer text stays in the box, with a warning, and cannot be checked until you shorten it. Review transcribed amounts and OCR before checking. The service may charge for processing a file even if the result is too long or takes too long to return.

## How evidence works

Sarvam 105B lists the promises. In testing it sometimes changed an amount while copying or returned cut-off output, so its text is never trusted: unless a promise is an exact copy of the whole sentence, the original sentence is checked instead. Even one dropped word, such as "no", could reverse it. A sentence is split only when English promises joined by commas or "and" can each stand alone. Suggested questions that repeat the promise, have no words, switch language, or change an amount, sign, currency, scale (lakh, crore), unit or period (month, year) are replaced. Each amount must also stay with its own subject, period, condition and customer group: from "The processing fee is ₹500 and insurance is free", a question may not ask whether the insurance is ₹500 or the fee is zero. Words that change what an amount means must survive too: "not", "non-refundable", "plus GST", "for each missed payment" and "total" may not be reversed, dropped or added. When Bareeki cannot tie an amount to a subject, it does not use the question. Rejected questions are replaced with a neutral one in the language of the pitch. Amounts are compared by value, so "₹5k" matches "₹5,000" and "12 months" matches "one year". Ambiguous forms such as "₹5m" must match as written. A line break, semicolon or full stop does not separate a promise from a fragment that limits it, such as "Limited to the first month". Lines become separate promises only when each reads as a complete statement; otherwise they are checked together. These are wording rules, not full grammar, so unusual phrasing can still be split or joined wrongly. Prism then compares each promise with the whole document and picks a verdict and a line number. Documents over 200 lines are searched in groups. If several groups offer a line but the final choice rejects them all, the promise goes to review. The server copies the original line into the report. Claims must appear in the pitch. Differences in quote marks, dashes, spacing or letter case are accepted, and the report shows the original wording. Changed words or amounts, and cut-off numbers, are not. Invalid or missing evidence, inconsistent answers, line choices below 0.5 and verdicts below 0.85 trigger review. Prism does not see neighbouring sentences, so a condition stated in a separate sentence is judged on its own. A contradiction is then put to Clef, a different model, with the same document and choices. It is shown only if Clef's top choice is also contradicted, with at least half its probability. For terms read from a photo, Clef also gets the photo and is asked whether it shows the same amounts as the cited line, so that an OCR misread does not become an accusation. It must give that at least 0.85. If Clef disagrees or fails, the promise goes to review and the report says why. A missing verdict requires no citation. It means no match was found in the supplied excerpt. It says nothing about omitted pages. The threshold is an initial heuristic. A displayed probability represents Prism's preference among four choices, not the probability that the salesperson is telling the truth.

A scan is accepted only if the job, and every page, has the status `completed` that [Sarvam documents](https://docs.sarvam.ai/doc-ai/parse/response-format). A missing or malformed status is rejected. Scanned tables are converted to one line per row, with cells separated by `|`, so a single fee or EMI row can be cited. Merged cells are repeated on each row they cover. OCR may misread numbers or tables. Multiple clauses can interact. A model can miss part of a sentence, select the wrong passage or be influenced by instructions inside the text. Generated follow-up questions can also be wrong. Verify the original. This is a document-reading aid and does not recommend products or establish legal rights.

The calculator uses principal less the upfront deduction as the initial inflow. It solves for the monthly rate that discounts equal month-end payments to that amount, then computes `(1 + monthly rate)^12 - 1`. This estimate assumes no other payments, taxes, fees, refunds, delays or rate changes. The lender's disclosed APR may use different conventions. For your own text, the figures are filled from the written terms when each is stated once and plainly, and you can type them yourself. If the written terms change, amounts you typed stay, with a warning until each one is changed or confirmed.

## Verification

- `npm test` runs offline tests covering all three examples, altered inputs, missing citations, uncertain responses, service failures, incomplete pages, scanned tables, reworded or altered claims, long documents, API request formats, HTTP boundaries, scoring and the cash-flow calculation.
- `npm run demo` produces `artifacts/Bareeki.html`, a single-file offline build. It contains no server or secret. Open the HTML in a browser.
- `node association-check.mjs` tests random subjects, amounts, languages and conditions, and counts wrong pairings accepted and right ones refused.
- `node browser-check.cjs` checks the calculator warning and line breaks in the web app and the offline build. It needs Playwright and Chrome, which this project does not install.
- `npm run evaluate` is optional and **uses live credits**. It sends only the 16 fictional documents in `cases.mjs`, about 50 calls, and compares 58 hand-labelled promises by verdict and cited line. It fails on a wrong, omitted or extra finding or an unchecked document. Results sent to review are counted separately, along with citations, altered text, follow-up questions, fallbacks and response times. Add `--questions` to list every question. Use `npm run evaluate -- tuning` while changing prompts or thresholds, and `held-out` only to confirm a finished change. This is a small synthetic check, not a real-world accuracy benchmark.

The project was first called Pakka?, so its links and some internal names still use that word.

## Privacy and deployment

The server does not persist inputs or log request bodies. Enabling Sarvam sends data to a third party. Remove names, identifiers, account details and signatures first. Record only with consent. Sarvam documents an [eight-day retention window for Document AI](https://docs.sarvam.ai/doc-ai/parse/response-format). Closing the app cannot erase third-party records or printed copies.

To host it, run `npm start` on a service that provides HTTPS and set `SARVAM_API_KEY` in that service's environment settings, never in the repository. Set `PUBLIC_HOST` to the public hostname. Render sets its own hostname automatically. In this mode the site opens in Sarvam mode if a key is set, and sends nothing until the visitor selects a button. The server accepts live calls only from its own page and allows 30 per visitor every 10 minutes, 300 a day in total and 4 at once. These limits are held in memory, so a restart clears them. They reduce the risk of a stranger spending your credits but do not remove it. There are no accounts, so use a hosted copy for demonstrations with fictional documents, not real customer papers.

Publish only source and synthetic samples. Check the [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) for eligibility, dates and submission steps.
