import React from 'react';
import {amount,euro,isCurrent,paths} from './format';

/** Review the legacy plan selection and submit a simulated checkout. */
export function Checkout({plans,sub,query,go,act,busy}) {
  const locked=isCurrent(sub);
  const plan=plans.find(p=>p.id===query.get('plan'));
  const cohort=locked?sub.cohort:query.get('cohort');
  const interval=query.get('interval');
  if(!plan||!['2027','2028+'].includes(cohort)||!['monthly','annual'].includes(interval)||sub?.status==='pilot')return <section className="panel flow-panel"><h1>Choose a package first</h1><p>Choose a plan to open checkout. Reset an active pilot before purchasing.</p><button className="primary" onClick={()=>go(paths.plans)}>View plans →</button></section>;
  const price=amount(plan,cohort,interval);
  const same=sub?.status==='active'&&sub.plan===plan.id&&sub.interval===interval;
  const args={plan:plan.id,cohort,interval};
  return <>
    <div className="billing-intro"><div className="eyebrow">SECURE DEMO CHECKOUT</div><h1>{sub?.status==='active'?'Change your package':'Activate your package'}</h1><p>Preview the subscription and simulate a successful payment. No real money is charged.</p></div>
    <div className="checkout-layout"><section className="panel flow-panel"><h2>{plan.name} includes</h2><ul className="flow-list">{plan.features.map(f=><li key={f}>{f}</li>)}</ul><hr/><h2>Payment simulation</h2><p>Click Pay to unlock the selected features immediately. A 14-day free trial is part of our business model; for this presentation, paid features remain locked until the simulated payment succeeds. Upgrades start a fresh billing cycle without proration.</p><p className="bill-note">Fictional retailer account. No card details, real charge or automatic renewal.</p></section>
    <aside className="panel order-summary"><div className="eyebrow">ORDER SUMMARY</div><h2>{plan.name}</h2><p>{cohort} pricing · {interval==='annual'?'Annual billing':'Monthly billing'}</p><div className="summary-row"><span>Subscription price</span><strong>{euro(price)} / {interval==='annual'?'year':'month'}</strong></div>{interval==='annual'&&<div className="summary-row"><span>Annual savings</span><strong>{euro(price/5)}</strong></div>}<div className="summary-total"><small>Simulated payment amount</small><strong>{euro(price)}</strong></div><button className="primary" disabled={busy||same} onClick={()=>act('purchase',args,{next:paths.subscription,message:'Payment simulation successful. Your package is unlocked.'})}>{same?'Already active':'Pay '+euro(price)+' · demo'} →</button>{!locked&&<button className="bill-secondary full" disabled={busy} onClick={()=>act('trial',args,{next:paths.subscription,message:'Trial recorded. Paid features remain locked until payment.'})}>Start 14-day trial instead</button>}<button className="bill-secondary full" onClick={()=>go(paths.plans)}>Back to plans</button><small>Tax excluded. No actual payment provider.</small></aside></div>
  </>;
}
