# How Bareeki works

[Back to the README](../README.md)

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

## How evidence works

**Listing the promises.** Sarvam 105B lists them. In testing it sometimes changed an amount while copying or returned cut-off output, so its text is never trusted: unless a promise is an exact copy of the whole sentence, the original sentence is checked instead. Even one dropped word, such as "no", could reverse it. A sentence is split only when English promises joined by commas or "and" can each stand alone. A line break, semicolon or full stop does not separate a promise from a fragment that limits it, such as "Limited to the first month". These are wording rules, not full grammar, so unusual phrasing can still be split or joined wrongly.

**Verdicts.** Prism compares each promise with the whole document and picks a verdict and a line number. Documents over 200 lines are searched in groups. If several groups offer a line but the final choice rejects them all, the promise goes to review. The server copies the original line into the report. Claims must appear in the pitch: differences in quote marks, dashes, spacing or letter case are accepted, and the report shows the original wording, but changed words or amounts and cut-off numbers are not. Invalid or missing evidence, inconsistent answers, line choices below 0.5 and verdicts below 0.85 trigger review. Prism does not see neighbouring sentences, so a condition stated in a separate sentence is judged on its own. The threshold is an initial heuristic. A displayed probability is Prism's preference among four choices, not the probability that the salesperson is telling the truth.

**Not mentioned** needs no citation. It means no match was found in the supplied excerpt. It says nothing about omitted pages.

**Photos.** During a live check, Clef compares the original image with amounts on supported and contradicted lines, plus the source rows for the loan amount, processing fee, instalment and term. A row used twice is checked once. A score below 0.85 sends the corresponding promise to review. If Clef is unavailable, the claim retains its verdict with a warning. A missing, invalid or low score on a calculator input pauses the cost card, spoken amount, rupee differences and comparison until you check the figures. Editing the document invalidates those checks. PDF imports use manual confirmation.

**Scans.** A scan is accepted only if the job, and every page, has the status `completed` that [Sarvam documents](https://docs.sarvam.ai/doc-ai/parse/response-format). A missing or malformed status is rejected. Scanned tables are converted to one line per row, with cells separated by `|`, so a single fee or EMI row can be cited. Merged cells are repeated on each row they cover. OCR may misread numbers or tables. Multiple clauses can interact. A model can miss part of a sentence, select the wrong passage or be influenced by instructions inside the text. Verify the original. This is a document-reading aid and does not recommend products or establish legal rights.

**Questions and messages.** Code builds them from the verdict, the promise and the copied line, in the language of the pitch. No model writes them, so an amount cannot change on the way. A supported promise gets no question. You can edit the message, and only you can send it. If the evidence changes, review the draft or regenerate it before copying or opening WhatsApp. A translation of a quoted line is shown only if its amounts survive, and the original line stays the evidence.

## The loan cost

Code reads the loan amount, upfront fee, EMI and number of months from the written terms, when each is stated once and plainly. No model is involved. If a figure is missing, conditional or stated two ways, Bareeki says so and gives no number. The terms must also show that payments are monthly, with words such as "EMI", "monthly" or "p.m.", or as many instalments as months. A fee that is refunded or added to the loan gives no number either. It also gives no number when money is held back another way: instalments taken in advance, part of the loan used to close an old one, or a paid-out amount that the fee does not explain. GST, other charges and floating rates are pointed out, not added in.

The calculator uses the principal less the upfront deduction as the first inflow. It solves for the monthly rate that discounts equal month-end payments to that amount, then computes `(1 + monthly rate)^12 - 1`. This estimate assumes no other payments, taxes, fees, refunds, delays or rate changes. The lender's disclosed APR may use different conventions. You can type the figures yourself. If the written terms change, amounts you typed stay, with a warning until each one is changed or confirmed.

## What each product receives

| Action | Sarvam product | Data sent |
| --- | --- | --- |
| Record, up to 25 seconds | [Saaras v4](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | The audio, after you confirm permission |
| Record, up to 3 minutes | [Sarvam Dictate](https://docs.sarvam.ai/api/api-guides-tutorials/dictate/how-to/long-recordings) | The audio. Bareeki requests job deletion after reading it |
| Upload a scan | [Document AI Parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) | One PNG, JPEG or PDF up to 8 MB |
| Check promises | [Sarvam 105B](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) | The pitch, to list its promises |
| Check promises | [Sarvam Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) | Each promise and all supplied terms |
| Check promises | [Clef](https://docs.sarvam.ai/api/token-factory/models/clef) | For photo checks with relevant figures, the written terms, the cited and calculation lines, and a smaller copy of the photo |
| Listen | [Bulbul v4 Flash](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | Report text: verdicts, promises, quoted lines and questions |
| Translate this line | [Sarvam Translate](https://docs.sarvam.ai/api-reference/text/translate-text) | One quoted line of the document |
| Explain in plain words | [Gemma 4 on Token Factory](https://docs.sarvam.ai/api/token-factory/chat-completions) | One quoted line of the document |
| Dub recording | [Content Studio dubbing](https://docs.sarvam.ai/creative/api/dubbing/overview) | A recording of up to a minute. Sarvam keeps the job and its audio. The speaker's voice is not cloned |
| Ask about your terms | [Managed Agents](https://docs.sarvam.ai/managed-agents/overview) | The written terms and the question. Bareeki requests session deletion, retries once on failure, and flags unconfirmed deletion |
| Practise this call | [Voice Agents](https://docs.sarvam.ai/voice-agents/deploy/deploy-with-code) | Your voice, and the open promises with their lines |

Text imports use your browser. Checks are limited to 5,000 pitch characters and 18,000 document characters, and live checks to 100 statements. Longer text stays in the box, with a warning, and cannot be checked until you shorten it. Review transcribed amounts and OCR before checking. The service may charge for processing a file even if the result is too long or takes too long to return.

## Privacy

The server does not persist inputs or log request bodies. Enabling Sarvam sends data to a third party. Remove names, identifiers, account details and signatures first. Record only with consent. Sarvam documents an [eight-day retention window for Document AI](https://docs.sarvam.ai/doc-ai/parse/response-format). Closing the app cannot erase third-party records or printed copies.

## Request handling

A check runs at most three parallel calls per extraction or verdict stage. Cancelling a check or editing its inputs aborts the browser request. Once the server sees the disconnect, it stops scheduling the remaining calls and signals in-flight requests to abort. Work already accepted by the provider may still be billed.

## Hosting

Use Node.js 22.13 or later and run `npm ci --omit=optional` before starting the server. The PDF viewer and its worker are served from the pinned PDF.js package on the same host. The app maps the [normalized Sarvam block coordinates](https://docs.sarvam.ai/doc-ai/parse/response-format) to the original page in the browser. Editing extracted text disables the overlay to avoid pointing at the wrong line.

Run `npm start` on a service that provides HTTPS and set `SARVAM_API_KEY` in that service's environment settings, never in the repository. Set `PUBLIC_HOST` to the public hostname. Render sets its own hostname automatically. In this mode the site opens in Sarvam mode if a key is set, and sends nothing you have typed until you select a button. The server accepts live calls only from its own page and allows 30 per visitor every 10 minutes, 300 a day in total and 4 at once. These limits are held in memory, so a restart clears them. They reduce the risk of a stranger spending your credits but do not remove it. There are no accounts, so use a hosted copy for demonstrations with fictional documents, not real customer papers.

Publish only source and synthetic samples. Check the [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) for eligibility, dates and submission steps.

## Demo mode

Without a key, or before you enable Sarvam mode, the app runs on this device only.

1. Choose **Compare loans** to see the ₹2,520 gap. Close the comparison and open the first contradiction. The sample loan deducts ₹2,000 despite a promise of no fee.
2. Open the calculator. The borrower receives ₹98,000 and pays 12 instalments of ₹8,885. The total repayment is ₹1,06,620 and the cost is ₹8,620.
3. Change the promised EMI to ₹7,000 and select **Check promises**. Open the second contradiction to see the promised and written amounts.
4. Switch to **Loan in Tamil** for a Tamil pitch, or **Life insurance** for a guaranteed return that the policy disclaims. Print the report with the printer icon.

These are fictional examples. The local checker recognises a small set of phrases against the included documents. For unfamiliar text it only proposes possible lines for manual review. It cannot establish a custom document's meaning. Local playback requires a matching on-device browser voice.

## Checks

- `npm test` runs the offline tests.
- `npm run demo` produces `artifacts/Bareeki.html`, a single-file offline build with no server or secret.
- `node browser-check.cjs` checks the web app and the offline build in a browser. It needs Playwright and Chrome, which this project does not install.
- `npm run evaluate` **uses live credits**. It sends only the 16 fictional documents in `cases.mjs`, about 50 calls, and compares 58 hand-labelled promises by verdict and cited line. It fails on a wrong, omitted or extra finding or an unchecked document. Use `npm run evaluate -- tuning` while changing prompts or thresholds, and `held-out` only to confirm a finished change.
