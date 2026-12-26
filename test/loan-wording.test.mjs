// Ordinary ways of saying "monthly" must keep the card, and the rules that read them must not
// give a figure to a loan that is paid some other way. Labelled before the reader was changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loanStory } from '../public/loan.mjs';

const B = 'Loan amount ₹1,00,000\nProcessing fee ₹2,000\n', T = '\nTenure 12 months', ok = [100000, 2000, 8885, 12];
const hindi = 'लोन राशि ₹1,00,000\nप्रोसेसिंग फीस ₹2,000\n', tamil = 'கடன் தொகை ₹1,00,000\nசெயலாக்கக் கட்டணம் ₹2,000\n';
const monthly = {
  'p.m.': B + 'Instalment ₹8,885 p.m.' + T,
  'rupee-slash p.m.': B + 'Instalment Rs. 8,885/- p.m.' + T,
  '/month': B + 'Instalment ₹8,885/month' + T,
  'month-wise': B + 'Month-wise instalment ₹8,885' + T,
  'frequency on its own row': B + 'Instalment amount ₹8,885\nRepayment frequency: Monthly' + T,
  'periodicity in a table': B + 'Instalment amount ₹8,885\nPeriodicity of repayment | Monthly' + T,
  'as many instalments as months, one row': B + 'Repayment: 12 instalments of ₹8,885 over 12 months',
  'as many instalments as months, two rows': B + 'Instalment amount ₹8,885\nNumber of instalments: 12' + T,
  'hindi महीने की किस्त': hindi + 'महीने की किस्त ₹8,885\nअवधि 12 महीने',
  'tamil மாதம் before the instalment': tamil + 'மாதம் செலுத்த வேண்டிய தவணை ₹8,885\nகடன் காலம் 12 மாதங்கள்',
  'no refund': B + 'EMI ₹8,885' + T + '\nNo refund of processing fee.',
  'hindi no refund': hindi + 'मासिक किस्त ₹8,885\nअवधि 12 महीने\nप्रोसेसिंग फीस की वापसी नहीं होगी।'
};
const L = 'Loan amount ₹50,000\nProcessing fee ₹1,000\nInstalment ₹1,100';
const other = {
  'a time of day': L + ' collected by 5 p.m.\n50 instalments',
  'interest frequency': L + '\nInterest payment frequency: Monthly\n50 instalments',
  'statement frequency': L + '\nStatement frequency: Monthly\n50 instalments',
  'repayment frequency weekly': L + '\nRepayment frequency: Weekly\nStatement sent monthly',
  'more instalments than months': L.replace('Instalment ₹1,100', '50 instalments of ₹1,100 over 12 months'),
  'fewer instalments than months': B + '4 instalments of ₹26,700 over 12 months',
  'lock-in is not the tenure': L + '\n12 instalments\nLock-in period 12 months',
  'per day, with a monthly total': L + '/day, about ₹5,700/month\n300 instalments\nTenure 10 months',
  'per week': B + 'Instalment ₹2,100/week, ₹8,885/month' + T,
  'every 3 months': B + '4 instalments of ₹26,700, one every 3 months' + T,
  'three months in words, hindi': hindi + 'तीन महीने की किस्त ₹26,700\nअवधि 12 महीने',
  'three months, tamil': tamil + '3 மாதம் ஒரு தவணை ₹26,700\nகடன் காலம் 12 மாதங்கள்',
  'another charge per month, same row': L + ', SMS charge ₹10/month\n50 instalments',
  'another charge p.m., same row': L + ', service charge ₹50 p.m.\n50 instalments',
  'a month-wise statement': L + ', month-wise statement enclosed\n50 instalments',
  'insurance premium frequency': L + '\nPremium payment frequency: Monthly\n50 instalments',
  'five months in words, hindi': hindi + 'पाँच महीने की किस्त ₹44,000\nकुल 3 किस्तें',
  'every other month, hindi': hindi + 'हर दूसरे महीने की किस्त ₹17,800\nकुल 6 किस्तें',
  'half month, tamil': tamil + 'அரை மாதம் செலுத்த வேண்டிய தவணை ₹4,400\n24 தவணைகள்',
  'count matches a closing window': B + 'Instalment ₹9,000\n12 instalments\nYou can close the account in 12 months',
  'per week with a slash and a monthly figure': L + '/week (₹4,400/month)\n50 instalments',
  'a monthly statement about a weekly instalment': L + '\n50 instalments\nAn instalment statement is sent every month.',
  'fee given back': B + 'EMI ₹8,885' + T + '\nProcessing fee is refunded after the last EMI.',
  'fee given back, hindi': hindi + 'मासिक किस्त ₹8,885\nअवधि 12 महीने\nप्रोसेसिंग फीस वापस मिलेगी।'
};
for (const [name, terms] of Object.entries(monthly))
  test('monthly wording keeps the card: ' + name, () => assert.deepEqual(loanStory(terms).story?.numbers, ok));
for (const [name, terms] of Object.entries(other))
  test('no figure for: ' + name, () => assert.equal(loanStory(terms).story, null));
