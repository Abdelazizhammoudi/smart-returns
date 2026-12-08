import React from 'react';
import './support.css';
/** Invite free and Standard retailers to compare paid plans without granting access. */
export function UpgradeInvite({plan,onPlans}){
 if(plan==='pro'||plan==='max')return null;
 return <aside className="upgrade-invite" aria-label="Retailer upgrade options"><div className="upgrade-copy"><span className="eyebrow">FOR RETAILERS · PRO & MAX</span><h2>Go beyond a size recommendation.</h2><p>Give shoppers a clearer picture of how clothes may fit with a live 3D avatar, detailed fit zones and optional measurements. Pro adds advanced analytics and branded widgets; Max adds multiple stores and downloadable reports.</p></div><div className="upgrade-action"><button type="button" className="primary" onClick={onPlans}>Explore Pro & Max →</button><small>Compare plans before choosing. Shoppers always use the widget for free.</small></div></aside>;
}
