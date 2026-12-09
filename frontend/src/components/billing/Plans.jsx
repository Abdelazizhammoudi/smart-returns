import React,{useState} from 'react';
import {amount,perMonth,safeNum,isCurrent,checkoutPath,paths} from './format';

/** Compare legacy packages, billing intervals and suggested order-volume tiers. */
export function Plans({plans,sub,go,busy}) {
  const locked=isCurrent(sub);
  const [cohort,setCohort]=useState(locked?sub.cohort:'2027');
  const [period,setPeriod]=useState(locked?sub.interval:'monthly');
  const [orders,setOrders]=useState(300);
  const effectiveCohort=locked?sub.cohort:cohort;
  const suggested=plans.find(p=>orders>=p.min_orders&&orders<=p.max_orders);
  return <>
    <div className="billing-intro">
      <div className="eyebrow">SMART RETURNS FOR BUSINESS</div><h1>Better fit. Predictable pricing.</h1>
      <p>One flat subscription per store, selected by order volume. Shoppers always use Smart Returns for free.</p>
    </div>
    <div className="plan-controls panel">
      <label className="bill-field">Monthly store orders<input type="number" min="0" max="100000" value={orders} onChange={e=>setOrders(safeNum(e.target.value))}/></label>
      <div className="suggestion"><small>Suggested package</small><strong>{suggested?.name||'Contact us'}</strong><small>{suggested?'Based on order volume':'For more than 5,000 orders'}</small></div>
      <label className="bill-field">Joining cohort<select value={effectiveCohort} disabled={locked||busy} onChange={e=>setCohort(e.target.value)}><option value="2027">2027 · launch prices</option><option value="2028+">2028+ · new retailers</option></select></label>
    </div>
    <div className="period-switch segments" aria-label="Billing period"><button className={period==='monthly'?'chosen':''} aria-pressed={period==='monthly'} onClick={()=>setPeriod('monthly')}>Monthly billing</button><button className={period==='annual'?'chosen':''} aria-pressed={period==='annual'} onClick={()=>setPeriod('annual')}>Annual billing · 2 months free</button></div>
    <div className="bill-grid plans">
      {plans.map(p=>{
        const same=sub?.status==='active'&&sub.plan===p.id&&sub.interval===period;
        return <article className={'panel plan-card '+(p.id==='pro'?'featured':'')} key={p.id}>
          <div className="eyebrow">{p.id==='pro'?'RECOMMENDED':'RETAILER PLAN'}</div>
          <h2>{p.name}</h2><div className="plan-price">€{amount(p,effectiveCohort,period)}<small> / {period==='annual'?'year':'month'}</small></div>
          <p>Up to {p.max_orders.toLocaleString('en-IE')} orders/month</p>
          {period==='annual'&&<small>Save €{perMonth(p,effectiveCohort)*2} per year</small>}
          <button className="primary" disabled={busy||same||sub?.status==='pilot'} onClick={()=>go(checkoutPath(p.id,effectiveCohort,period,orders))}>{same?'Current package':locked?'Select package':'Choose plan'}<span>→</span></button>
          <div className="features-heading">PACKAGE DEMO FEATURES</div><ul>{p.features.map(x=><li key={x}>{x}</li>)}</ul>
        </article>;
      })}
    </div>
    <p className="bill-note">All standard subscriptions include a 14-day free trial. Prices exclude tax. Only simulated successful payment unlocks the selected feature set; approved pilot access is the free exception. Reviews, analytics, support and integrations use demo data; the avatar is a simplified 3D model.</p>
    <div className="panel pilot-inline"><div><div className="eyebrow">EARLY ACCESS</div><h3>First four pilot stores: free</h3><p>In exchange for review data, a testimonial and a case study.</p></div><button className="bill-secondary" onClick={()=>go(paths.pilot)}>View pilot programme →</button></div>
  </>;
}
