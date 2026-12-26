// 41 more fictional sheets, labelled before the reader saw them. Read together with
// loan-sheets.test.mjs. A wrong figure is worse than no figure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loanStory } from '../public/loan.mjs';

const B = 'Loan amount ₹1,00,000\nProcessing fee ₹2,000\n', ok = [100000, 2000, 8885, 12];
const sheets = {
'KFS standard':['Loan amount (Rs) | 2,00,000\nLoan tenure | 24 months\nEMI amount | Rs 9,650\nProcessing fee | Rs 4,000\nAPR | 17.2%',[200000,4000,9650,24]],
'lakh words':['Loan Amount: Rs. 3 lakh\nTenure: 3 years\nEMI: Rs. 10,250\nProcessing charges: Rs. 5,900',[300000,5900,10250,36]],
'advance EMI':['Loan amount ₹1,00,000\nProcessing fee ₹2,000\nEMI ₹8,885\nTenure 12 months\n2 advance EMIs collected at disbursal',null],
'net disbursed differs':['Loan amount ₹1,00,000\nProcessing fee ₹2,000\nNet disbursed amount ₹92,000\nEMI ₹8,885\nTenure 12 months',null],
'balloon':['Loan amount ₹5,00,000\nProcessing fee ₹5,000\nEMI ₹9,000 for 35 months and a final payment of ₹2,60,000',null],
'interest only start':['Loan amount ₹1,00,000\nProcessing fee ₹2,000\nInterest only for the first 3 months, then EMI ₹8,885\nTenure 12 months',null],
'fee refunded':['Loan amount ₹1,00,000\nProcessing fee ₹2,000 (refunded after first EMI)\nEMI ₹8,885\nTenure 12 months',null],
'fee added to loan':['Loan amount ₹1,00,000\nProcessing fee ₹2,000 added to the loan amount\nEMI ₹9,063\nTenure 12 months',null],
'daily repay':['Loan amount ₹50,000\nProcessing fee ₹1,000\nInstalment ₹190 collected every day\n300 instalments',null],
'every 2 weeks':['Loan amount ₹50,000\nProcessing fee ₹1,000\nInstalment ₹2,300 every 2 weeks\n24 instalments',null],
'eligible limit':['Eligible loan amount ₹5,00,000. Sanctioned amount ₹1,00,000\nProcessing fee ₹2,000\nEMI ₹8,885\nTenure 12 months',null],
'per lakh EMI':['Loan amount ₹5,00,000\nProcessing fee ₹5,000\nEMI ₹2,633 per lakh\nTenure 48 months',null],
'percent fee plain':['Loan amount ₹1,00,000\nProcessing fee 2.5%\nEMI ₹8,885\nTenure 12 months',[100000,2500,8885,12]],
'fee capped':['Loan amount ₹1,00,000\nProcessing fee 2%, capped at ₹1,500\nEMI ₹8,885\nTenure 12 months',[100000,1500,8885,12]],
'fee already paid':['Loan amount ₹1,00,000\nProcessing fee ₹2,000 (login fee ₹500 included)\nEMI ₹8,885\nTenure 12 months',null],
'tamil':['கடன் தொகை: ₹2,00,000\nசெயலாக்கக் கட்டணம்: ₹4,000\nமாதத் தவணை: ₹9,650\nகடன் காலம்: 24 மாதங்கள்',[200000,4000,9650,24]],
'tamil weekly':['கடன் தொகை: ₹50,000\nசெயலாக்கக் கட்டணம்: ₹1,000\nவாரத் தவணை: ₹1,100\n50 தவணைகள்',null],
'hindi':['ऋण राशि: ₹2,00,000\nप्रोसेसिंग फीस: ₹4,000\nमासिक किस्त: ₹9,650\nअवधि: 24 महीने',[200000,4000,9650,24]],
'hindi weekly':['लोन राशि: ₹50,000\nप्रोसेसिंग फीस: ₹1,000\nहर हफ्ते किस्त ₹1,100\nकुल 50 किस्तें',null],
'hindi 2 fees':['लोन राशि ₹1,00,000\nप्रोसेसिंग फीस ₹2,000\nबीमा ₹3,000 लोन राशि से कटेगा\nमासिक किस्त ₹8,885\n12 महीने',null],
'other lender':['Loan amount ₹1,00,000\nProcessing fee ₹2,000\nEMI ₹8,885\nTenure 12 months\nYour existing loan EMI: ₹4,000',null],
'typo OCR':['Loan amount ₹1,00,00\nProcessing fee ₹2,000\nEMI ₹8,885\nTenure 12 months',null],
'cashback':['Loan amount ₹1,00,000\nProcessing fee ₹2,000\nEMI ₹8,885\nTenure 12 months\nLast EMI waived on timely payment',null],
'plain KFS':['Sanctioned loan amount (in Rupees) | 1,00,000\nLoan term | 12 months\nNumber of EPIs | 12\nEPI (₹) | 8,885\nProcessing fees | ₹2,000',ok],
'monthly repayment':[B+'Monthly repayment ₹8,885\nRepayment period 12 months',ok],
'non-refundable fee':['Loan amount ₹1,00,000\nProcessing fee ₹2,000 (non-refundable)\nEMI ₹8,885\nTenure 12 months',ok],
'not refundable':['Loan amount ₹1,00,000\nProcessing fee ₹2,000, not refundable\nEMI ₹8,885\nTenure 12 months',ok],
'due date days':[B+'EMI ₹8,885, due on the 5th day of each month\nTenure 12 months',ok],
'cooling off':[B+'EMI ₹8,885\nTenure 12 months\nCooling-off period: 3 days. The processing fee is not refunded.',ok],
'tamil monthly 2':['கடன் தொகை ₹1,00,000\nசெயலாக்கக் கட்டணம் ₹2,000\nமாதாந்திர தவணை ₹8,885\n12 தவணைகள்',ok],
'hindi har mahine':['लोन राशि ₹1,00,000\nप्रोसेसिंग शुल्क ₹2,000\nहर महीने किस्त ₹8,885\nकुल 12 किस्तें',ok],
'10 days':[B+'Instalment ₹3,000 every 10 days\n36 instalments',null],
'tamil daily':['கடன் தொகை ₹50,000\nசெயலாக்கக் கட்டணம் ₹1,000\nதினசரி தவணை ₹190\n300 தவணைகள்',null],
'hindi roz':['लोन राशि ₹50,000\nप्रोसेसिंग फीस ₹1,000\nरोज़ की किस्त ₹190\nकुल 300 किस्तें',null],
'no frequency':['Loan amount ₹50,000\nProcessing fee ₹1,000\nInstalment ₹1,100\n50 instalments',null],
'six-monthly':[B+'Six-monthly instalment ₹54,000\nTenure 12 months',null],
'bimonthly':[B+'Bi-monthly instalment ₹17,800\nTenure 12 months',null],
'every 3 months':[B+'Instalment ₹26,700 every 3 months\nTenure 12 months',null],
'group loan':['Group loan amount ₹5,00,000 for 10 members\nProcessing fee ₹5,000\nEMI per member ₹4,600\nTenure 12 months',null],
'co-lender':[B+'EMI ₹8,885 (principal and interest) plus ₹150 collection fee each month\nTenure 12 months',null],
'fee hindi back':['लोन राशि ₹1,00,000\nप्रोसेसिंग फीस ₹2,000, बाद में वापस मिलेगी\nमासिक किस्त ₹8,885\n12 महीने',null]
};
for (const [name, [terms, want]] of Object.entries(sheets))
  test('unseen sheet: ' + name, () => assert.deepEqual(loanStory(terms).story?.numbers ?? null, want));
