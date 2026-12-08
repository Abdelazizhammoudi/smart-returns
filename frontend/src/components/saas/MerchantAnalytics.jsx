import React from 'react';
import {useData,Message,Table,euro} from './shared';
/** Display observed monthly return outcomes and Max store comparisons. */
export function MerchantAnalytics(){
 const {data,error,loading,reload}=useData('saas/analytics');
 if(!data)return <section className="panel"><h2>Advanced analytics</h2><Message error={error}/>{loading?<p>Loading recorded orders…</p>:<button className="bill-secondary" onClick={reload}>Retry</button>}</section>;
 const s=data.summary;
 const rate=r=>r.orders?(100*r.returned/r.orders).toFixed(1)+'%':'—';
 /** Export the monthly outcome rows as a local CSV file. */
 function download(){
  const csv=['month,orders,kept,returned,pending,returned_order_value_eur',...data.months.map(r=>[String(r.month).slice(0,7),r.orders,r.kept,r.returned,r.pending,(r.returned_value_cents/100).toFixed(2)].join(','))].join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='smart-returns-order-outcomes.csv';a.click();URL.revokeObjectURL(url);
 }
 return <><section className="panel"><div className="tool-heading"><h2>Return analytics</h2>{data.report_enabled&&<button className="bill-secondary" onClick={download}>Download monthly report</button>}</div><div className="bill-grid stats"><div><small>Recorded orders</small><strong>{s.orders}</strong></div><div><small>Returned / all orders</small><strong>{rate(s)}</strong></div><div><small>Returned order value</small><strong>{euro(s.returned_value_cents)}</strong></div></div><p className="bill-note">{data.notice}</p></section><section className="panel"><h2>Monthly return rates</h2>{data.months.length?data.months.map(r=><div className="chart-bar-row" key={r.month}><div><span>{String(r.month).slice(0,7)} · {r.orders} orders</span><strong>{rate(r)}</strong></div><div className="chart-track"><span style={{width:(r.orders?100*r.returned/r.orders:0)+'%',background:'#bf6b53'}}/></div></div>):<p>No order records yet. Import or record orders to see monthly trends.</p>}<Table headers={['Month','Orders','Kept','Returns','Pending','Returned value']} rows={data.months.map(r=>[String(r.month).slice(0,7),r.orders,r.kept,r.returned,r.pending,euro(r.returned_value_cents)])}/></section>{data.stores&&<section className="panel"><h2>Store comparison</h2><Table headers={['Store','Orders','Returns','Return rate']} rows={data.stores.map(r=>[r.store__name,r.orders,r.returned,rate(r)])}/></section>}</>;
}
