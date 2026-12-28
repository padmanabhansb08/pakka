# Bareeki (बारीकी)

**Check what a loan or insurance agent promised against what the paperwork says.**

[Try Bareeki](https://pakka-0iod.onrender.com) · [Watch the demo](https://pakka-0iod.onrender.com/demo.mp4) · [Run locally](#run-locally) · [See the results](#evaluation)

Speak or type the pitch, then add the written terms as text, a photo, or a PDF. Bareeki checks each promise, shows the passage behind its verdict, and drafts a message you can send to the agent for written confirmation. For loans with enough information, it also calculates the yearly cost.

**Save More Money · Try the ₹2,520 example** — Open [Bareeki](https://pakka-0iod.onrender.com) and select **Compare loans**. The two fictional offers have the same loan amount and term. The second saves ₹1,500 upfront and ₹85 a month for 12 months. Change either fee or EMI to see where that difference comes from. No login, upload or API key is needed for this example.

## How a 6.62% flat quote becomes 17.06% a year

Imagine an agent offers you a ₹1,00,000 loan at **6.62% flat** and says there’s no fee. The loan sheet lists a ₹2,000 upfront fee and 12 monthly payments of ₹8,885.

| Cash flow | Amount |
| --- | ---: |
| Amount you receive after the fee | ₹98,000 |
| Total you repay over 12 months | ₹1,06,620 |
| Total cost to you (interest + fee) | **₹8,620** |

The flat quote divides ₹6,620 in interest by the original ₹1,00,000. It leaves out the fee and ignores how your balance falls with each payment. Bareeki calculates **17.06% a year** from the ₹98,000 you receive and the timing of the 12 repayments. The calculation runs entirely in code.

<img src="docs/screens/cost-card.png" width="620" alt="Bareeki’s cost card compares the quoted 6.62% flat rate with the calculated yearly rate of 17.06%.">

Here’s one way to follow up with the agent.

> You said there was no fee, but the loan sheet lists a ₹2,000 charge. Can you confirm in writing how much will reach my account?

## Try the example

1. [Open the live app](https://pakka-0iod.onrender.com). It starts with a saved result from a Sarvam check of this fictional loan. The free host can take about 30 seconds to wake up.
2. Read the cost card, then compare the promise with the exact wording from the loan sheet on the red card.
3. Select **Check promises** to run the example again with Sarvam.
4. Scroll to **Get it in writing** to see the message for the agent.

> **Privacy** — Use fictional or redacted material only. Sarvam receives the content you submit for live checks, including uploaded files and recordings.

The pitch and the document can be in different languages. In this second example, the agent speaks Hindi and the English loan sheet lists a ₹3,000 fee.

![Sarvam’s result for a Hindi pitch and an English loan sheet. The promise of no processing fee conflicts with a ₹3,000 charge. The yearly rate is 18.09%.](docs/screens/hindi.png)

## Explore the dashboard

The summary counts contradictions, supported promises, and open questions. Open questions include both missing evidence and items that need review. Use the filters to inspect individual verdicts.

| Action | What to look for |
| --- | --- |
| **Scan charges only** | Paste written terms without a pitch. A local keyword scan marks fees, taxes, insurance, penalties, and conditions such as lock-ins. Open a row to check its wording. |
| **Check promises** | For a clear processing fee or EMI contradiction, the card compares the promised and written amounts in rupees. A monthly difference can also be shown over the written term. |
| **View evidence** | Search all pages for a word or amount. Press **Enter** or **Shift+Enter** to move between matching lines. Clear the search to return to the flagged clauses. Zoom the original up to 300% and use **Edit text** to correct a line. |
| **Compare loans** | Compare up to three offers using editable figures, pasted terms, or uploaded files. Open **View evidence** on an offer to check its own document. The personal loan example includes a second fictional offer. |

The two sample offers cost ₹8,620 and ₹6,100 to borrow. Compare the cash received as well as the total cost. You can review the [comparison arithmetic](public/offers.mjs) and [loan calculator](public/core.mjs#L305) independently of Sarvam.

The comparison pauses while you import an offer. Review the four figures against the original and confirm them. If the app finds conflicting figures, select a line number to inspect the wording. **Discard import** restores the previous figures and document. **Clear offers** starts a blank comparison.

If principal or term differs, or the reader flags a variable rate or excluded costs, you’ll see the figures without a lowest-cost label. Comparison entries and imported documents stay in memory until you clear them, change the main written terms, or leave the page.

For a processing fee of 2% capped at ₹1,500, the app calculates ₹1,000 on a ₹50,000 loan and ₹1,500 on a ₹1,00,000 loan. Open **Scan charges only** to see the calculation. A recurring fee or conflicting caps require review before the app can estimate the loan cost.

The charge scan recognises common wording in English, Hindi and Tamil. A highlighted clause may include a waiver or apply only in certain situations. The scan can miss other wording. Its findings are separate from the loan total, which already includes the upfront fee.

PDF and image imports require Sarvam mode. The evidence viewer renders the original locally. When the scan provides page coordinates, it highlights the source block, which may be an entire table. Edited text and scans without coordinates still have numbered text highlights.

For a photo, **Check promises** asks Clef to verify the loan figures against the image. When a figure is uncertain, open its row to compare it with the original. PDFs and local charge scans also need manual confirmation of extracted figures. Correcting the text resets that confirmation.

## Run locally

You’ll need [Node.js](https://nodejs.org) **22.13 or later**. Run the commands for your shell from the repository root.

**Bash or Zsh**

```sh
cp -n .env.example .env
npm ci --omit=optional
npm start
```

**PowerShell**

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci --omit=optional
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). You can explore **Demo mode** without an API key.

The install step supplies PDF.js for the original PDF preview and esbuild for the demo. Run `npm run demo` to create `artifacts/Bareeki.html`. Open the file directly to try text evidence, charge scans, and comparisons without a server or key.

### Enable live checks

1. Create a key in [Sarvam Indus](https://indus.sarvam.ai/key-management).
2. In `.env`, paste the key after `SARVAM_API_KEY=`. Keep the file out of Git and the key out of chat.
3. Restart the server with `npm start`.
4. In the app, select **Demo mode** → **Enable Sarvam mode**.

### Automated checks

Run `npm run check` after installing dependencies. It runs the Node suite, rebuilds the standalone demo, and checks both the web app and the demo in headless Chrome. GitHub Actions runs the same command for pushes and pull requests to `main`.

| Command | Coverage |
| --- | --- |
| `npm test` | Loan calculations, fee caps, offer rankings, language support, evidence checks, and server behavior |
| `npm run test:browser` | Mobile layouts, document search, PDF page rendering and zoom, offer imports, printing, and error recovery |

Browser checks use Playwright with an installed copy of Google Chrome. To use Chromium instead, run `npx playwright install chromium` and set `BROWSER_CHANNEL` to `chromium`. The tests use local fixtures and simulated Sarvam responses. They require no API key or paid calls.

## How Bareeki checks a promise

Bareeki transcribes the pitch, reads the document, and separates the pitch into individual promises. For each promise, Prism selects a verdict and the passage that supports it. The app copies the quotation from the document text and builds the follow-up question in code. If the evidence is weak, the result is **Needs review**.

### Sarvam integrations

| Step | Product | What it does |
| --- | --- | --- |
| Capture a pitch | [Saaras v4](sarvam.mjs#L483) | Transcribes a spoken pitch. |
| Upload a recording | [Sarvam Dictate](sarvam.mjs#L457) | Transcribes recordings up to three minutes long. |
| Read the terms | [Document AI](sarvam.mjs#L420) | Extracts text, tables and source regions from photos and PDFs. |
| Check amounts | [Clef](sarvam.mjs#L284) | Compares amounts on cited lines and calculator inputs with the original photo. |
| Identify promises | [Sarvam 105B](sarvam.mjs#L340) | Lists the individual claims in the pitch. |
| Compare each claim | [Sarvam Prism](sarvam.mjs#L381) | Selects a verdict and the relevant line from the terms. |
| Listen to the report | [Bulbul v4 Flash](sarvam.mjs#L493) | Reads the findings aloud. |
| Translate a quote | [Sarvam Translate](sarvam.mjs#L505) | Translates the selected passage into your language. |
| Explain a quote | [Token Factory (Gemma 4)](sarvam.mjs#L521) | Explains the passage in everyday language. |
| Dub a pitch | [Content Studio](sarvam.mjs#L538) | Revoices a recording in your language using a preset voice. |
| Ask a question | [Cowork (Managed Agents)](ask.mjs#L65) | Answers from the written terms without access to tools. |
| Practise a conversation | [Voice Agents](voice.mjs#L16) | Plays the salesperson. This requires [separate setup](docs/voice-agent.md), so the live site hides the button. |

Read [How it works](docs/HOW-IT-WORKS.md) for the decision rules, the data each service receives, privacy, and hosting.

## Languages

- **Spoken pitches** work in Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, and Telugu.
- **Typed Assamese** is supported. Short text without ৰ, ৱ, or a common Assamese word may be identified as Bengali. Spoken Assamese is untested, and **Listen** cannot read it aloud.
- **The interface** is available in English, Hindi, and Tamil. The Hindi and Tamil interface text and the translated messages in other languages came from Sarvam Translate and have yet to be reviewed by fluent speakers.

## Evaluation

The project team wrote the fictional documents and assigned the expected answers. These results describe those examples only. They don’t establish accuracy on real loan or insurance documents.

### Promise checks

Each run used the live API to check the same **58 labelled promises** in English, Hindi, Tamil, and Telugu. Each number below represents one run. Every promise outside the correct count went to **Needs review**.

| Configuration | Correct out of 58, by run | Incorrect verdicts |
| --- | --- | ---: |
| Prism alone | 57 | 0 |
| Prism and Clef had to agree | 55, 56 | 0 |
| Clef checked photos only | 56, 57, 57, 57 | 0 |
| Current version, with questions built in code | 57, 57, 57, 57 | 0 |

Requiring Clef to agree sent more correct answers to review and caught no incorrect verdicts. Bareeki now uses Clef only to check amounts in photos.

### Loan calculations

| Fictional loan sheets | First pass | After fixes on the same sheets |
| --- | --- | --- |
| 25 labelled in advance | 19 correct, 3 missing cards, 3 incorrect figures | 25 correct |
| 41 new examples | 13 incorrect figures, including weekly payments treated as monthly | 41 correct |

The second set exposed a payment frequency problem. Bareeki now requires evidence that payments are monthly before showing a rate. Unfamiliar wording can still lead to errors.

### Language checks

The live API returned the expected verdicts and passages for one three-promise pitch in each of 11 Indian languages against English terms. A separate translation check preserved the amounts in all 30 loan passages.

## Limits

- **Loan costs** assume one upfront fee and equal monthly payments. The calculation excludes GST, other charges, and rate changes. If money is withheld in another way, Bareeki leaves the rate blank.
- **Evidence** can be wrong. Text recognition can misread a document, and a model can select the wrong passage. Compare quoted lines and amounts with the original before relying on them.
- **Browser coverage** includes phone-sized Chrome viewports and a generated two-page PDF. Physical phones, Safari, real lender paperwork, microphones, noisy rooms, and live voice calls still need separate checks.

Bareeki does not provide legal or financial advice.

---

*Bareeki* (बारीकी) means “fine detail.” The project began as *Pakka?*, which is why the repository and demo URLs still use that name.

Built for the **Save More Money** track of the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon).
