/** Format a value already expressed in euros. */
export const euro = n => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
/** Select the package's monthly price for the chosen pricing cohort. */
export const perMonth = (plan, cohort) => cohort === '2027' ? plan.launch : plan.future;
/** Calculate monthly or discounted annual billing totals. */
export const amount = (plan, cohort, period) => perMonth(plan,cohort)*(period==='annual'?10:1);
/** Normalize a simulator input to a bounded nonnegative integer. */
export const safeNum = v => Math.max(0, Math.min(100000, Math.floor(Number(v)||0)));
/** Check whether the legacy session subscription is current. */
export const isCurrent = sub => !!sub && ['trial','active','pilot'].includes(sub.status);
export const paths = {plans:'/pricing/',checkout:'/pricing/checkout/',subscription:'/pricing/subscription/',payment:'/pricing/payment/',pilot:'/pricing/pilot/',catalog:'/retailer/',savings:'/retailer/savings/',management:'/management/revenue/'};
export const labels = {trial:'Trial active',active:'Demo subscription active',pilot:'Simulated pilot approved',cancelled:'Cancelled'};
/** Construct the legacy checkout URL from the selected package and options. */
export function checkoutPath(plan,cohort,interval,orders) {
  return paths.checkout+'?'+new URLSearchParams({plan,cohort,interval,orders}).toString();
}
