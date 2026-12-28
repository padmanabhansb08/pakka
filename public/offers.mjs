import { loanCost } from './core.mjs';

// All offer comparisons use integer paise. Rates use the same cash flows as
// the main cost card. A valid individual calculation need not be comparable.
const paise = value => Math.round(value * 100);

export function priceOffer([amount,fee,emi,months]) {
  return {...loanCost(amount,fee,emi,months),amount,fee,emi,months};
}

export function compareOffers(values, exclusions=[]) {
  if (values.length < 2 || values.some(value=>!value))
    return {reason:'Complete each offer to see the comparison.'};
  if (exclusions.some(notes=>notes.length))
    return {reason:'An offer has costs or rate changes outside the calculation. The figures are estimates, so no winner is shown.'};
  if (values.some(c=>c.amount!==values[0].amount || c.months!==values[0].months))
    return {reason:'Loan amounts or terms differ. Compare the annual rates and cash received before choosing.'};

  const ranked = values.map((offer,index)=>({index,cost:paise(offer.cost)}))
    .sort((a,b)=>a.cost-b.cost);
  const [first,second] = ranked;
  const winners = ranked.filter(v=>v.cost===first.cost).map(v=>v.index);
  const differences = values.map(c=>(paise(c.cost)-first.cost)/100);
  const best = values[first.index], next = values[second.index];
  return {
    winners, differences, lowest:first.cost/100,
    saving:(second.cost-first.cost)/100,
    feeSaving:(paise(next.fee)-paise(best.fee))/100,
    paymentSaving:(paise(next.emi)-paise(best.emi))/100,
    months:best.months,
    runnerUp:second.index
  };
}
