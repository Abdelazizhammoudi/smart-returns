import React,{useState} from 'react';
import {useData,Message,Table,euro} from './shared';
import {OrderValueSummary,ValueBar,valueRate,averageOrder} from './OrderValueSummary';

/** Display recorded monthly returns, financial trends and Max store comparisons. */
export function MerchantAnalytics(){
 const {data,error,loading,reload}=useData('saas/analytics');
 const [cost,setCost]=useState('');
 if(!data)return <section className="panel"><h2>Advanced analytics</h2><Message error={error}/>{loading?<p>Loading recorded orders…</p>:<button className="bill-secondary" onClick={reload}>Retry</button>}</section>;
 const s=data.summary;
 const rate=r=>r.orders?(100*r.returned/r.orders).toFixed(1)+'%':'—';
 const maximum=Math.max(0,...data.months.map(r=>r.total_value_cents));
 const costValid=cost.trim()!==''&&Number.isFinite(Number(cost))&&Number(cost)>=0&&Number(cost)<=1000000;
 const costCents=costValid?Math.round(Number(cost)*100):0;
 /** Export the monthly outcome rows and financial totals as a local CSV. */
 function download(){
  const csv=['month,orders,kept,returned,pending,returned_order_value_eur,total_order_value_eur,kept_order_value_eur,pending_order_value_eur,value_return_rate_percent,average_order_value_eur',...data.months.map(r=>[String(r.month).slice(0,7),r.orders,r.kept,r.returned,r.pending,...['returned_value_cents','total_value_cents','kept_value_cents','pending_value_cents'].map(k=>(r[k]/100).toFixed(2)),r.total_value_cents?(100*r.returned_value_cents/r.total_value_cents).toFixed(2):'',r.orders?(r.total_value_cents/r.orders/100).toFixed(2):''].join(','))].join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='smart-returns-order-outcomes.csv';a.click();URL.revokeObjectURL(url);
 }
 return <>
  <section className="panel"><div className="tool-heading"><h2>Return analytics</h2>{data.report_enabled&&<button className="bill-secondary" onClick={download}>Download monthly report</button>}</div><div className="bill-grid stats"><div><small>Recorded orders</small><strong>{s.orders}</strong></div><div><small>Returned / all orders</small><strong>{rate(s)}</strong></div><div><small>Returned order value</small><strong>{euro(s.returned_value_cents)}</strong></div></div><p className="bill-note">{data.notice}</p></section>
  <OrderValueSummary record={s} scope={data.report_enabled?'All owned stores · all recorded dates':'Primary store · all recorded dates'}/>
  <section className="panel"><h2>Monthly return rates</h2>{data.months.length?data.months.map(r=><div className="chart-bar-row" key={r.month}><div><span>{String(r.month).slice(0,7)} · {r.orders} orders</span><strong>{rate(r)}</strong></div><div className="chart-track"><span style={{width:(r.orders?100*r.returned/r.orders:0)+'%',background:'#bf6b53'}}/></div></div>):<p>No order records yet. Import or record orders to see monthly trends.</p>}<Table headers={['Month','Orders','Kept','Returns','Pending','Returned value']} rows={data.months.map(r=>[String(r.month).slice(0,7),r.orders,r.kept,r.returned,r.pending,euro(r.returned_value_cents)])}/></section>
  <section className="panel"><h2>Monthly order value</h2><p className="bill-note">Up to 24 recorded months · common monetary scale · green = kept, terracotta = returned, grey = pending.</p>
   {data.months.length?[...data.months].reverse().map(r=><div className="chart-bar-row" key={r.month}><div><span>{String(r.month).slice(0,7)}</span><strong>{euro(r.total_value_cents)}</strong></div><ValueBar record={r} maximum={maximum}/></div>):<p>No recorded orders yet.</p>}
   <Table headers={['Month','Total value','Kept value','Returned value','Pending value','Value return rate','Avg. order value']} rows={data.months.map(r=>[String(r.month).slice(0,7),euro(r.total_value_cents),euro(r.kept_value_cents),euro(r.returned_value_cents),euro(r.pending_value_cents),valueRate(r),averageOrder(r)])}/>
  </section>
  <section className="panel"><h2>Estimated return-handling cost</h2><p>Enter your own average handling cost per returned order to estimate the cost of the recorded returns.</p><label className="bill-field">Cost per returned order (€)<input type="number" min="0" max="1000000" step=".01" value={cost} onChange={e=>setCost(e.target.value)} placeholder="Enter your estimate"/></label>
   <div className="bill-grid stats"><div><small>Returned orders</small><strong>{s.returned}</strong></div><div><small>Estimated handling cost</small><strong>{costValid?euro(s.returned*costCents):'—'}</strong></div></div><p className="bill-note">Scenario = returned order count × your entered cost. This input is not saved and does not measure actual losses or savings.</p>
  </section>
  {data.stores&&<section className="panel"><h2>Store comparison</h2><Table headers={['Store','Orders','Returns','Return rate','Total value','Kept value','Returned value','Pending value','Value return rate']} rows={data.stores.map(r=>[r.store__name,r.orders,r.returned,rate(r),euro(r.total_value_cents),euro(r.kept_value_cents),euro(r.returned_value_cents),euro(r.pending_value_cents),valueRate(r)])}/></section>}
 </>;
}
