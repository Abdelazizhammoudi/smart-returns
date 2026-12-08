import React, {useEffect, useState} from 'react';
import {api} from '../services/api';
import './pricing.css';

const euro = n => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
const labels = {trial:'Trial active',active:'Demo subscription active',pilot:'Simulated pilot approved',cancelled:'Cancelled'};
const perMonth = (p, cohort) => cohort === '2027' ? p.launch : p.future;
const amount = (p, cohort, period) => perMonth(p,cohort)*(period==='annual'?10:1);
const cap = p => p.max_orders.toLocaleString('en-IE');
const safeNum = v => Math.max(0, Math.min(100000, Math.floor(Number(v)||0)));

function Revenue({plans}) {
  const [counts,setCounts]=useState([70,25,5]);
  const [cohort,setCohort]=useState('2027');
  const [annual,setAnnual]=useState(false);
  const [avoided,setAvoided]=useState(3);
  const [cost,setCost]=useState(19);
  const [roiPlan,setRoiPlan]=useState('standard');
  const total=counts.reduce((a,b)=>a+b,0);
  const listRevenue=plans.reduce((a,p,i)=>a+counts[i]*perMonth(p,cohort),0);
  const mrr=listRevenue*(annual?10/12:1);
  const fees=mrr*.015+total*.25/(annual?12:1);
  const margin=mrr-total*3-fees;
  const monthlyCost=perMonth(plans.find(p=>p.id===roiPlan)||plans[0],cohort)*(annual?10/12:1);
  return <section className="panel rev-panel">
    <div className="eyebrow">BUSINESS MODEL · FINANCIAL SIMULATION</div>
    <h2>Revenue strategy simulator</h2>
    <p>Scenario only — not actual customer or payment data. Source: Stage 2 report and slides 27–32.</p>
    <div className="bill-options"><label>Pricing cohort <select value={cohort} onChange={e=>setCohort(e.target.value)}><option>2027</option><option>2028+</option></select></label><label><input type="checkbox" checked={annual} onChange={e=>setAnnual(e.target.checked)}/> All subscribers pay annually</label></div>
    <div className="bill-grid">{plans.map((p,i)=><label className="bill-field" key={p.id}>{p.name} subscribers<input type="number" min="0" max="100000" value={counts[i]} onChange={e=>setCounts(a=>a.map((x,j)=>j===i?safeNum(e.target.value):x))}/></label>)}</div>
    <div className="mixbar" aria-label="Plan distribution">{counts.map((n,i)=><span key={i} style={{width:total?(100*n/total)+'%':'0%',background:['#245943','#689e8b','#d4a25a'][i]}}/>)}</div>
    <div className="bill-grid stats">
      <div><small>Paying stores</small><strong>{total}</strong></div><div><small>Monthly recurring revenue</small><strong>{euro(mrr)}</strong></div><div><small>Annualized recurring revenue</small><strong>{euro(mrr*12)}</strong></div>
      <div><small>Average monthly revenue / store</small><strong>{euro(total?mrr/total:0)}</strong></div><div><small>Monthly contribution before fixed costs</small><strong>{euro(margin)}</strong></div><div><small>Estimated payment fees / month</small><strong>{euro(fees)}</strong></div>
    </div>
    <p className="bill-note">Assumptions: €3 per store/month; 1.5% + €0.25 per payment; annual subscriptions recognized across 12 months. Taxes, salaries, hosting and acquisition costs excluded. No churn assumed in this snapshot.</p>
    <button className="bill-secondary" onClick={()=>{setCounts([70,25,5]);setCohort('2027');setAnnual(false)}}>Reset scenario (70 / 25 / 5)</button>
    <hr/><h2>Retailer return-savings calculator</h2>
    <div className="bill-grid"><label className="bill-field">Returns avoided per month<input type="number" min="0" value={avoided} onChange={e=>setAvoided(safeNum(e.target.value))}/></label><label className="bill-field">Cost per return (€)<input type="number" min="0" value={cost} onChange={e=>setCost(Math.max(0,Math.min(10000,Number(e.target.value)||0)))}/></label><label className="bill-field">Package<select value={roiPlan} onChange={e=>setRoiPlan(e.target.value)}>{plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div>
    <div className="bill-grid stats"><div><small>Estimated avoided return cost</small><strong>{euro(avoided*cost)}</strong></div><div><small>Subscription cost / month</small><strong>{euro(monthlyCost)}</strong></div><div><small>Estimated net savings / month</small><strong>{euro(avoided*cost-monthlyCost)}</strong></div></div>
    <p className="bill-note">€19 is the approximate return loss in the project’s example store. These are hypothetical savings, not proven outcomes.</p>
  </section>;
}
export function Pricing() {
  const [plans,setPlans]=useState([]);
  const [cohort,setCohort]=useState('2027');
  const [period,setPeriod]=useState('monthly');
  const [selected,setSelected]=useState(null);
  const [sub,setSub]=useState(null);
  const [orders,setOrders]=useState(300);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{api('billing').then(d=>{setPlans(d.plans);setSub(d.subscription);if(d.subscription){setCohort(d.subscription.cohort);setPeriod(d.subscription.interval)}}).catch(e=>setError(e.message))},[]);
  const locked=sub&&['trial','active','pilot'].includes(sub.status);
  const chosen=plans.find(p=>p.id===selected);
  const suggested=plans.find(p=>orders>=p.min_orders&&orders<=p.max_orders);
  async function act(action, extra={}) {
    setBusy(true);setError('');
    try {const d=await api('billing/action',{action,...extra});setSub(d.subscription);setSelected(null);if(d.subscription){setCohort(d.subscription.cohort);setPeriod(d.subscription.interval)}}
    catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  return <div className="pricing-page">
    <section className="hero"><div className="eyebrow">SMART RETURNS FOR BUSINESS · MVP 02</div><h1>Better fit. <em>Predictable pricing.</em></h1><p>Three flat-rate packages for retailers. Shoppers always use the widget for free.</p><div className="demo-banner">University demonstration · No real payment, card details, or actual subscription. Listed features describe the planned product; advanced capabilities are not all available in this MVP.</div></section>
    {error&&<div className="alert" role="alert">{error}</div>}
    {!plans.length?<p>{error?'Unable to load plans. Refresh to retry.':'Loading plans…'}</p>:<>
      <section className="bill-options"><label>Joining cohort <select value={cohort} disabled={!!locked||busy} onChange={e=>{setCohort(e.target.value);setSelected(null)}}><option value="2027">2027 launch pricing</option><option value="2028+">2028+ new retailers</option></select></label><div className="segments"><button className={period==='monthly'?'chosen':''} onClick={()=>setPeriod('monthly')}>Monthly</button><button className={period==='annual'?'chosen':''} onClick={()=>setPeriod('annual')}>Annual · 2 months free</button></div></section>
      <div className="bill-volume"><label>Demo store orders per month <input type="number" min="0" max="100000" value={orders} onChange={e=>setOrders(safeNum(e.target.value))}/></label><span>{suggested?'Suggested package: '+suggested.name:'Over 5,000 orders — contact us for a future arrangement.'}</span></div>
      <div className="bill-grid plans">{plans.map(p=><article className={'panel plan-card '+(p.id==='pro'?'featured':'')} key={p.id}><div className="eyebrow">{p.id==='pro'?'RECOMMENDED':'RETAILER PLAN'}</div><h2>{p.name}</h2><div className="plan-price">€{amount(p,cohort,period)}<small> / {period==='annual'?'year':'month'}</small></div><p>{p.min_orders<=300?'Up to '+cap(p):p.min_orders.toLocaleString('en-IE')+'–'+cap(p)} orders/month</p>{period==='annual'&&<small>Save €{perMonth(p,cohort)*2} per year</small>}<ul>{p.features.map(f=><li key={f}>{f}</li>)}</ul><button className="primary" disabled={busy||sub?.status==='pilot'} onClick={()=>setSelected(p.id)}>{locked?'Compare / change plan':'Start 14-day demo trial'} <span>→</span></button></article>)}</div>
      {chosen&&<section className="panel checkout" aria-label="Simulated checkout"><div className="eyebrow">SIMULATED CHECKOUT</div><h2>{chosen.name} · {period==='annual'?'Annual':'Monthly'}</h2><div className="bill-grid stats"><div><small>Due now {locked&&sub.status==='active'?'(simulated)':'(trial)'}</small><strong>{euro(locked&&sub.status==='active'?amount(chosen,cohort,period):0)}</strong></div><div><small>Subscription price</small><strong>{euro(amount(chosen,cohort,period))}</strong></div><div><small>Billing period</small><strong>{period}</strong></div></div><p>{locked?'Plan changes are simulated; paid changes start a new billing cycle without proration.':'No card required. The demo starts a 14-day trial; you can simulate its first payment immediately below.'} Tax not included. No money changes hands.</p>{suggested?.id!==chosen.id&&<p className="bill-note">This plan differs from your demo order-volume recommendation. No actual usage limit is enforced.</p>}<div className="bill-actions"><button className="primary" disabled={busy} onClick={()=>act(locked?'change':'trial',{plan:chosen.id,cohort,interval:period})}>{locked?'Confirm demo change':'Confirm free trial'}</button><button className="bill-secondary" onClick={()=>setSelected(null)}>Back</button></div></section>}
      <section className="panel subscription"><div className="eyebrow">RETAILER SUBSCRIPTION · DEMO ACCOUNT</div><h2>Your subscription</h2>{sub?<><p className="status-pill">{labels[sub.status]}</p><div className="bill-grid stats"><div><small>Package</small><strong>{sub.name}</strong></div><div><small>Price cohort</small><strong>{sub.cohort}</strong></div><div><small>{sub.status==='trial'?'Trial ends':'Next simulated billing date'}</small><strong>{sub.next_date||'—'}</strong></div></div><p>{sub.status==='pilot'?'Pilot fee: €0.':euro(sub.amount_eur)+' / '+(sub.interval==='annual'?'year':'month')+' · '+(sub.status==='trial'?'Trial is free until simulated payment.':'Demo only.')}</p><div className="bill-actions">{sub.status==='trial'&&<><button className="primary" disabled={busy} onClick={()=>act('pay')}>Simulate successful payment</button><button className="bill-secondary" disabled={busy} onClick={()=>act('decline')}>Simulate declined payment</button></>}{locked&&<button className="bill-secondary" disabled={busy} onClick={()=>act('cancel')}>Cancel demo immediately</button>}<button className="bill-secondary" disabled={busy} onClick={()=>act('reset')}>Reset demo</button></div><h3>Simulated payment & subscription history</h3><div className="table-scroll"><table><thead><tr><th>Date</th><th>Event</th><th>Demo amount</th></tr></thead><tbody>{sub.history.map((h,i)=><tr key={i}><td>{h.date}</td><td>{h.event}</td><td>{euro(h.amount_eur)}</td></tr>)}</tbody></table></div></>:<p>Select a package to demonstrate the subscription lifecycle. This browser session acts as a fictional retailer; no real signup or payment information is collected.</p>}</section>
      <section className="panel pilot"><div className="eyebrow">EARLY ACCESS · 4 PILOT STORES</div><h2>Become a pilot partner</h2><p>The first four approved stores receive free access in exchange for review data, a testimonial and a published case study. This button simulates an approval; it does not reserve a real seat or collect data.</p><button className="bill-secondary" disabled={busy||!!locked} onClick={()=>act('pilot',{plan:'standard',cohort,interval:'monthly'})}>Demonstrate free pilot approval</button></section>
      <Revenue plans={plans}/>
    </>}
  </div>;
}
