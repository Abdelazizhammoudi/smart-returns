import React,{useState} from 'react';
import {euro,perMonth,safeNum} from './format';
export function BusinessAnalytics({plans}) {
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
    <div className="eyebrow">FINANCIAL SIMULATION</div>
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
