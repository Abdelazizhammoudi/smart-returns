import React from 'react';
import {euro} from './shared';

// Monetary return rate uses order value, not the number of returns or net financial loss.
export const valueRate = r => r.total_value_cents ? (100*r.returned_value_cents/r.total_value_cents).toFixed(1)+'%' : '—';
// Average order value includes every tracked order; missing denominators display a dash.
export const averageOrder = r => r.orders ? euro(r.total_value_cents/r.orders) : '—';
const statuses=[
  ['kept_value_cents','Kept','#40826e'],
  ['returned_value_cents','Returned','#bf6b53'],
  ['pending_value_cents','Pending','#b5b9b6']
];

/** Draw an outcome-value bar against a common monetary scale. */
export function ValueBar({record,maximum=record.total_value_cents}){
 return <div className="chart-track" style={{display:'flex',height:14}} role="img" aria-label={statuses.map(([k,label])=>label+': '+euro(record[k])).join(', ')}>
  {statuses.map(([k,label,color])=><span key={k} title={label+': '+euro(record[k])} style={{width:(maximum?100*record[k]/maximum:0)+'%',background:color,borderRadius:0,flexShrink:0}}/>)}
 </div>;
}

/** Display monetary totals calculated from the recorded order ledger. */
export function OrderValueSummary({record,scope}){
 if(!record)return null;
 return <section className="panel"><div className="tool-heading"><h2>Financial performance</h2><small>{scope}</small></div>
  <div className="bill-grid stats">
   <div><small>Total order value</small><strong>{euro(record.total_value_cents)}</strong></div>
   <div><small>Kept order value</small><strong style={{color:'#40826e'}}>{euro(record.kept_value_cents)}</strong></div>
   <div><small>Returned order value</small><strong style={{color:'#bf6b53'}}>{euro(record.returned_value_cents)}</strong></div>
   <div><small>Pending order value</small><strong>{euro(record.pending_value_cents)}</strong></div>
   <div><small>Value return rate</small><strong>{valueRate(record)}</strong></div>
   <div><small>Average order value</small><strong>{averageOrder(record)}</strong></div>
  </div>
  <ValueBar record={record}/>
  <div style={{display:'flex',gap:'8px 18px',flexWrap:'wrap',marginTop:10}}>
   {statuses.map(([key,label,color])=><small key={key}><i className="chart-dot" style={{background:color}}/>{label} · {record.total_value_cents?(100*record[key]/record.total_value_cents).toFixed(1)+'%':'—'}</small>)}
  </div>
  <p className="bill-note">Total = kept + returned + pending. Value return rate = returned value ÷ total recorded value. Returned order value is not actual financial loss, net revenue or return-handling cost.</p>
 </section>;
}
