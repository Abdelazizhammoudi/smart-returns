import React,{useEffect,useState} from 'react';
import {api} from '../services/api';
import {RetailerTools} from './prototype/RetailerTools';
import {RetailerSavings} from './billing/RetailerSavings';
import {BusinessAnalytics} from './billing/BusinessAnalytics';
import './pricing.css';

/** Load the legacy plan catalog for a simulated business workspace. */
function PlanData({children}) {
  const [plans,setPlans]=useState(null);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let live=true;
    setError('');setPlans(null);
    api('billing').then(d=>{if(live)setPlans(d.plans)}).catch(e=>{if(live)setError(e.message)});
    return ()=>{live=false};
  },[retry]);
  if(error)return <section className="panel"><div role="alert" className="alert">{error}</div><button className="bill-secondary" onClick={()=>setRetry(x=>x+1)}>Try again</button></section>;
  if(!plans?.length)return <section className="panel" role="status">Loading plan information…</section>;
  return children(plans);
}

/** Render the previous demo's retailer or management workspace. */
export function RoleWorkspace({view,pathname,products,onNavigate}) {
  const management=view==='management';
  const savings=pathname==='/retailer/savings/';
  const retailerNav=[['/retailer/','Workspace'],['/pricing/subscription/','My subscription'],['/retailer/savings/','Return savings']];
  return <div className="pricing-page role-workspace">
    {!management&&<nav className="business-nav role-nav" aria-label="Retailer pages">{retailerNav.map(([path,label])=><button key={path} className={pathname===path?'active':''} aria-current={pathname===path?'page':undefined} onClick={()=>onNavigate(path)}>{label}</button>)}</nav>}
    <div className="demo-banner"><strong>{management?'MANAGEMENT DEMO':'RETAILER DEMO'}</strong><span>{management?'Public presentation simulator. No actual company revenue or customer records; staff access controls are not implemented for this demo.':'University prototype. Fictional catalog and estimates; no real retailer account or charges.'}</span></div>
    <div className="billing-intro">
      <div className="eyebrow">{management?'SMART RETURNS · INTERNAL BUSINESS ROLE':'SMART RETURNS · RETAILER WORKSPACE'}</div>
      <h1>{management?'Subscription revenue':savings?'What could your store save?':'Your retailer workspace'}</h1>
      <p>{management?'Model the company’s recurring income and contribution margin. This is separate from the retailer’s financial benefit.':savings?'Calculate the potential value of avoiding fit-related returns before or after selecting a package.':'Use the features included in your active package, review your subscription or estimate savings.'}</p>
    </div>
    {management?<PlanData>{plans=><BusinessAnalytics plans={plans}/>}</PlanData>:savings?<><PlanData>{plans=><RetailerSavings plans={plans}/>}</PlanData><div className="role-actions"><button className="primary" onClick={()=>onNavigate('/pricing/')}>Compare subscription plans →</button><button className="bill-secondary" onClick={()=>onNavigate('/pricing/subscription/')}>My subscription</button></div></>:<RetailerTools products={products} go={onNavigate}/>}
  </div>;
}
