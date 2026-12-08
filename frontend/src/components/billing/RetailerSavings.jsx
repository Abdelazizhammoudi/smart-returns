import React,{useState} from 'react';
import {euro,perMonth,safeNum} from './format';

/** Estimate hypothetical return-handling savings after the subscription cost. */
export function RetailerSavings({plans}) {
  const [avoided,setAvoided]=useState(3);
  const [cost,setCost]=useState(19);
  const [planId,setPlanId]=useState('standard');
  const [cohort,setCohort]=useState('2027');
  const [period,setPeriod]=useState('monthly');
  const plan=plans.find(p=>p.id===planId)||plans[0];
  const monthlyCost=perMonth(plan,cohort)*(period==='annual'?10/12:1);
  const savings=avoided*cost;
  const breakEven=cost>0?Math.ceil(monthlyCost/cost):null;
  return <section className="panel rev-panel">
    <div className="eyebrow">YOUR STORE · SAVINGS ESTIMATE</div>
    <h2>Retailer return-savings calculator</h2>
    <p>Estimate how many avoided returns would cover the subscription cost. Adjust the assumptions to match your store.</p>
    <div className="bill-grid">
      <label className="bill-field">Returns avoided per month<input type="number" min="0" max="100000" value={avoided} onChange={e=>setAvoided(safeNum(e.target.value))}/></label>
      <label className="bill-field">Cost per return (€)<input type="number" min="0" max="10000" step="0.01" value={cost} onChange={e=>setCost(Math.max(0,Math.min(10000,Number(e.target.value)||0)))}/></label>
      <label className="bill-field">Package<select value={planId} onChange={e=>setPlanId(e.target.value)}>{plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="bill-field">Pricing cohort<select value={cohort} onChange={e=>setCohort(e.target.value)}><option>2027</option><option>2028+</option></select></label>
      <label className="bill-field">Billing period<select value={period} onChange={e=>setPeriod(e.target.value)}><option value="monthly">Monthly</option><option value="annual">Annual · 2 months free</option></select></label>
    </div>
    <div className="bill-grid stats" style={{marginTop:20}}>
      <div><small>Estimated avoided return cost / month</small><strong>{euro(savings)}</strong></div>
      <div><small>Subscription cost / month</small><strong>{euro(monthlyCost)}</strong></div>
      <div><small>Estimated net savings / month</small><strong>{euro(savings-monthlyCost)}</strong></div>
      <div><small>Returns to cover subscription / month</small><strong>{breakEven===null?'Not applicable':breakEven}</strong></div>
    </div>
    <p className="bill-note">€19 is the approximate average loss per return in the project’s example store. These are hypothetical savings, not proven outcomes. Subscription tax and other business costs are excluded. Annual fees are spread over 12 months. This calculator does not change your subscription.</p>
    <button className="bill-secondary" onClick={()=>{setAvoided(3);setCost(19);setPlanId('standard');setCohort('2027');setPeriod('monthly')}}>Reset estimate</button>
  </section>;
}
