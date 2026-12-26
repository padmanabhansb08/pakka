// 25 fictional loan sheets. Each answer was written before loan.mjs read the sheet.
// "card" is [loan amount, upfront fee, monthly payment, months]. "notes" must be shown with it.
// card:null means no cost may be shown, because any figure would be wrong or a guess.
const sheet = (name, card, lines, notes = []) => ({ name, card, notes, terms:lines.join('\n') });
export const sheets = [
  sheet('plain personal loan', [100000, 2000, 8885, 12], ['Loan amount: ₹1,00,000.', 'A processing fee of ₹2,000 is deducted upfront.', 'Repayment: 12 monthly instalments of ₹8,885.']),
  sheet('key facts table', [200000, 4000, 9730, 24], ['Loan amount (₹) | 2,00,000', 'Loan term (months) | 24', 'Type of instalment | Monthly', 'EPI (₹) | 9,730', 'Number of EPIs | 24', 'Processing fees (₹) | 4,000']),
  sheet('percentage fee plus GST', [150000, 3000, 7250, 24], ['Loan amount: ₹1,50,000', 'Processing fee: 2% of the loan amount plus GST', 'EMI: ₹7,250', 'Tenure: 24 months'], ['gst']),
  sheet('Hindi sheet', [50000, 1000, 4500, 12], ['लोन राशि: ₹50,000', 'प्रोसेसिंग फीस: ₹1,000', 'मासिक किस्त: ₹4,500', 'अवधि: 12 महीने']),
  sheet('Tamil sheet', [75000, 1500, 6800, 12], ['கடன் தொகை: ₹75,000', 'செயலாக்கக் கட்டணம்: ₹1,500', 'மாதத் தவணை: ₹6,800', 'கடன் காலம்: 12 மாதங்கள்']),
  sheet('step-up in one line', null, ['Loan amount: ₹2,00,000', 'Processing fee: ₹4,000', 'EMI: ₹5,000 for the first 12 months and ₹7,000 for the next 24 months', 'Tenure: 36 months']),
  sheet('GST on its own line', [100000, 2000, 8885, 12], ['Loan amount: ₹1,00,000', 'Processing fee: ₹2,000', 'GST on processing fee: ₹360', 'EMI: ₹8,885', 'Tenure: 12 months'], ['gst']),
  sheet('two fees', [100000, 2000, 8885, 12], ['Loan amount: ₹1,00,000', 'Processing fee: ₹2,000', 'Documentation charges: ₹500', 'EMI: ₹8,885', 'Tenure: 12 months'], ['other']),
  sheet('insurance premium taken from the loan', [300000, 6000, 10100, 36], ['Loan amount: ₹3,00,000', 'Processing fee: ₹6,000', 'Credit life insurance premium of ₹3,500 is deducted from the loan', 'EMI: ₹10,100', 'Tenure: 36 months'], ['other']),
  sheet('weekly instalments', null, ['Loan amount: ₹25,000', 'Processing fee: ₹500', 'Weekly instalment: ₹600 for 50 weeks']),
  sheet('first EMI kept back at disbursal', null, ['Loan amount: ₹1,00,000', 'Processing fee: ₹2,000', 'EMI: ₹8,885', 'Tenure: 12 months', 'The first EMI of ₹8,885 is collected in advance from the disbursal amount.']),
  sheet('large last payment', null, ['Loan amount: ₹1,50,000', 'Processing fee: ₹3,000', '23 EMIs of ₹4,000', 'Final balloon payment of ₹90,000 with the 24th instalment', 'Tenure: 24 months']),
  sheet('floating home loan', [2000000, 10000, 17995, 240], ['Loan amount: ₹20,00,000', 'Processing fee: ₹10,000', 'EMI: ₹17,995', 'Tenure: 240 months', 'The rate of interest is floating and linked to the repo rate.'], ['floating']),
  sheet('amounts in lakh, GST included', [300000, 5900, 10100, 36], ['Sanctioned amount: Rs. 3 lakh', 'Processing charges: Rs 5,900 (inclusive of GST)', 'EMI: Rs 10,100', 'Tenure: 36 months']),
  sheet('tenure in years', [100000, 1500, 4900, 24], ['Loan amount: ₹1,00,000', 'Processing fee: ₹1,500', 'EMI: ₹4,900', 'Tenure: 2 years']),
  sheet('nil fee', [100000, 0, 8885, 12], ['Loan amount: ₹1,00,000', 'Processing fee: Nil', 'EMI: ₹8,885', 'Tenure: 12 months']),
  sheet('fee waived only on a condition', null, ['Loan amount: ₹1,00,000', 'Processing fee: ₹2,000, waived if you open a salary account', 'EMI: ₹8,885', 'Tenure: 12 months']),
  sheet('no-cost EMI with a fee', [60000, 1999, 10000, 6], ['Product price: ₹60,000', 'Loan amount: ₹60,000', 'Processing fee: ₹1,999 plus GST', '6 EMIs of ₹10,000'], ['gst']),
  sheet('vehicle loan with a down payment', [120000, 2400, 4100, 36], ['Vehicle price: ₹1,50,000', 'Down payment: ₹30,000', 'Loan amount: ₹1,20,000', 'Processing fee: ₹2,400', 'EMI: ₹4,100', 'Tenure: 36 months']),
  sheet('less disbursed than the fee explains', null, ['Loan amount: ₹1,00,000', 'Processing fee: ₹2,000', 'Net amount disbursed: ₹93,000', 'EMI: ₹8,885', 'Tenure: 12 months']),
  sheet('one sentence', [100000, 2000, 8885, 12], ['Your loan of ₹1,00,000 is repayable in 12 EMIs of ₹8,885, after a processing fee of ₹2,000.']),
  sheet('ranges from a brochure', null, ['Loan amount up to ₹5,00,000', 'Processing fee 1% to 3% of the loan amount', 'EMI starting from ₹2,100', 'Tenure 12 to 60 months']),
  sheet('top-up that closes an old loan', null, ['Top-up loan amount: ₹2,00,000', 'Processing fee: ₹4,000', '₹80,000 will be adjusted against your existing loan.', 'EMI: ₹9,500', 'Tenure: 24 months']),
  sheet('gold loan repaid at the end', null, ['Loan amount: ₹50,000', 'Processing fee: ₹500', 'Interest of ₹625 is payable every month.', 'The principal is repayable in one payment at the end of 12 months.']),
  sheet('interest taken before the first EMI', [100000, 2000, 8885, 12], ['Loan amount: ₹1,00,000', 'Processing fee: ₹2,000', 'Pre-EMI interest of ₹1,200 is deducted from the disbursal.', 'EMI: ₹8,885', 'Tenure: 12 months'], ['other'])
];
