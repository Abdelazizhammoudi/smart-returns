import React,{useEffect,useState} from 'react';
import {api} from '../services/api';
import {Plans} from './billing/Plans';
import {Checkout} from './billing/Checkout';
import {Account,Payment,Pilot} from './billing/Account';
import {BusinessAnalytics} from './billing/BusinessAnalytics';
import {paths} from './billing/format';
import './pricing.css';

export function Pricing({route,onNavigate}) {
  const [plans,setPlans]=useState([]);
  const [sub,setSub]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState(null);
  const [loading,setLoading]=useState(true);
  const [retry,setRetry]=useState(0);
  const location=new URL(route,window.location.origin);
  const page=Object.keys(paths).find(key=>paths[key]===location.pathname)||'plans';
  useEffect(()=>{
    let cancelled=false;
    setLoading(true);setError('');
    api('billing').then(d=>{if(!cancelled){setPlans(d.plans);setSub(d.subscription)}}).catch(e=>{if(!cancelled)setError(e.message)}).finally(()=>{if(!cancelled)setLoading(false)});
    return ()=>{cancelled=true};
  },[retry]);

  function go(next) {setNotice(null);setError('');onNavigate(next)}
  async function act(action,extra={},options={}) {
    setBusy(true);setError('');setNotice(null);
    try {
      const result=await api('billing/action',{action,...extra});
      setSub(result.subscription);
      if(options.next)onNavigate(options.next);
      if(options.message)setNotice({text:options.message,failure:!!options.failure});
    } catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  const nav=[['plans','Plans'],['subscription','My subscription'],['analytics','Business analytics']];
  const activeTab=page==='checkout'||page==='pilot'?'plans':page==='payment'?'subscription':page;
  const props={plans,sub,go,act,busy};
  return <div className="pricing-page">
    <nav className="business-nav" aria-label="Business pages">{nav.map(([key,label])=><button key={key} className={activeTab===key?'active':''} aria-current={activeTab===key?'page':undefined} disabled={busy} onClick={()=>go(paths[key])}>{label}</button>)}</nav>
    <div className="demo-banner"><strong>DEMO MODE</strong> <span>University prototype. No real subscriptions, card details or charges.</span></div>
    {notice&&<div className={notice.failure?'alert':'billing-notice'} role="status">{notice.text}</div>}
    {error&&<div className="alert" role="alert">{error}</div>}
    {loading?<div className="panel loading-panel" role="status">Loading business demo…</div>:!plans.length?<div className="panel"><p>Unable to load subscription plans.</p><button className="bill-secondary" onClick={()=>setRetry(x=>x+1)}>Try again</button></div>:<>
      {page==='plans'&&<Plans {...props}/>}
      {page==='checkout'&&<Checkout {...props} query={location.searchParams}/>}
      {page==='subscription'&&<Account {...props}/>}
      {page==='payment'&&<Payment {...props}/>}
      {page==='pilot'&&<Pilot {...props}/>}
      {page==='analytics'&&<><div className="billing-intro"><div className="eyebrow">SMART RETURNS · BUSINESS ANALYTICS</div><h1>Understand the revenue model</h1><p>Explore projected subscription income and hypothetical retailer savings, independent of the payment demo.</p></div><BusinessAnalytics plans={plans}/></>}
    </>}
  </div>;
}
