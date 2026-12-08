import React from 'react';
import {amount,euro,isCurrent,paths} from './format';

export function Checkout({plans,sub,query,go,act,busy}) {
  const locked=isCurrent(sub);
  const plan=plans.find(p=>p.id===query.get('plan'));
  const cohort=locked?sub.cohort:query.get('cohort');
  const interval=query.get('interval');
  if (!plan||!['2027','2028+'].includes(cohort)||!['monthly','annual'].includes(interval)||sub?.status==='pilot') return <section className="panel flow-panel"><h1>Choose a package first</h1><p>Start from the pricing page to open a valid checkout. An active pilot must be reset before starting a paid demo.</p><button className="primary" onClick={()=>go(paths.plans)}>View plans →</button></section>;
  const price=amount(plan,cohort,interval);
  const paidChange=locked&&sub.status==='active';
  const noChange=locked&&sub.plan===plan.id&&sub.interval===interval;
  const orders=Number(query.get('orders'));
  return <>
    <div className="billing-intro"><div className="eyebrow">STEP 2 · REVIEW ORDER</div><h1>{locked?'Review plan change':'Start your free trial'}</h1><p>Confirm the package before activating your fictional retailer account.</p></div>
    <div className="checkout-layout">
      <section className="panel flow-panel"><div className="eyebrow">YOUR DEMO ACCOUNT</div><h2>Retailer information</h2><div className="account-preview"><div className="account-icon">SR</div><div><strong>Demo retail store</strong><small>Fictional browser-session account</small></div></div><p>No personal information or payment details are required for this university demo.</p><hr/><h2>{locked?'Plan change terms':'How the trial works'}</h2>{locked?<p>{paidChange?'A paid demo change starts a fresh billing cycle at the new price, without proration.':'Your trial end date stays the same when you change packages.'}</p>:<ol className="flow-list"><li>Activate the 14-day trial today for €0.</li><li>Open your subscription dashboard.</li><li>Simulate the end of the trial and the first payment.</li></ol>}
      {query.has('orders')&&Number.isFinite(orders)&&(orders<plan.min_orders||orders>plan.max_orders)&&<p className="bill-note">The selected package differs from the suggested order-volume tier. No usage limit is enforced in this demo.</p>}
      <p className="bill-note">No real charges, no card details, no automatic renewals.</p></section>
      <aside className="panel order-summary"><div className="eyebrow">ORDER SUMMARY</div><h2>{plan.name}</h2><p>{cohort} pricing · {interval==='annual'?'Annual billing':'Monthly billing'}</p><div className="summary-row"><span>Subscription price</span><strong>{euro(price)} / {interval==='annual'?'year':'month'}</strong></div>{interval==='annual'&&<div className="summary-row"><span>Annual savings</span><strong>{euro(price/5)}</strong></div>}<div className="summary-row"><span>{locked?'Demo charge today':'14-day free trial'}</span><strong>{euro(paidChange?price:0)}</strong></div><div className="summary-total"><small>Due now · simulated</small><strong>{euro(paidChange?price:0)}</strong></div><button className="primary" disabled={busy||noChange} onClick={()=>act(locked?'change':'trial',{plan:plan.id,cohort,interval},{next:paths.subscription,message:locked?'Demo plan updated.':'Your 14-day demo trial is active.'})}>{noChange?'Already selected':locked?'Confirm plan change':'Activate free trial'} <span>→</span></button><button className="bill-secondary full" onClick={()=>go(paths.plans)}>Back to plans</button><small>Taxes are excluded. This is a simulation.</small></aside>
    </div>
  </>;
}
