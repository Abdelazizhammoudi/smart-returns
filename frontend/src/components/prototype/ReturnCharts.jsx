import React from 'react';
/** Visualize fictional baseline and comparison order outcomes for the original demo. */
export function ReturnCharts({stats:s}){
 const before=s.before/s.orders*100,after=s.after/s.orders*100;
 return <div className="return-charts">
 <div className="return-chart"><h3>Order outcomes · baseline</h3><div className="donut-wrap"><svg viewBox="0 0 120 120" role="img" aria-label={before.toFixed(1)+' percent returned'}><circle cx="60" cy="60" r="44" fill="none" stroke="#d6e8de" strokeWidth="17"/><circle cx="60" cy="60" r="44" fill="none" stroke="#bf6b53" strokeWidth="17" pathLength="100" strokeDasharray={before+' '+(100-before)} transform="rotate(-90 60 60)"/><text x="60" y="58" textAnchor="middle" fontSize="21" fontWeight="bold" fill="#203a32">{before.toFixed(0)}%</text><text x="60" y="73" textAnchor="middle" fontSize="10" fill="#61776d">returned</text></svg><div><p><i className="chart-dot returned"/> {s.before} returned</p><p><i className="chart-dot kept"/> {s.orders-s.before} kept</p></div></div></div>
 <div className="return-chart"><h3>Illustrative return rate</h3>{[['Baseline',before,'#bf6b53'],['Scenario',after,'#40826e']].map(([label,v,c])=><div className="chart-bar-row" key={label}><div><span>{label}</span><strong>{v.toFixed(1)}%</strong></div><div className="chart-track"><span style={{width:v+'%',background:c}}/></div></div>)}<p className="bill-note">{s.avoided} fewer returns in this hypothetical scenario.</p></div>
 <div className="return-chart"><h3>Order comparison</h3><table><thead><tr><th>Metric</th><th>Baseline</th><th>Scenario</th></tr></thead><tbody><tr><td>Orders</td><td>{s.orders}</td><td>{s.orders}</td></tr><tr><td>Returned</td><td>{s.before}</td><td>{s.after}</td></tr><tr><td>Kept</td><td>{s.orders-s.before}</td><td>{s.orders-s.after}</td></tr></tbody></table></div>
 </div>;
}
