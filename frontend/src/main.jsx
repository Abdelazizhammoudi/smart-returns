import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';
import {api} from './services/api';
import {Pricing} from './components/Pricing';
import {RoleWorkspace} from './components/RoleWorkspace';
import {Header} from './components/Header';
import {ShopperDemo} from './components/prototype/ShopperDemo';
function App(){
 const [route,setRoute]=useState(window.location.pathname+window.location.search);
 const [products,setProducts]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const pathname=route.split('?')[0];
 const view=pathname==='/pricing/analytics/'||pathname.startsWith('/management/')?'management':pathname.startsWith('/retailer/')||['/pricing/subscription/','/pricing/payment/'].includes(pathname)?'retailer':pathname.startsWith('/pricing')?'pricing':'shopper';
 const billingFlow=pathname.startsWith('/pricing/')&&pathname!=='/pricing/analytics/';
 useEffect(()=>{const pop=()=>setRoute(window.location.pathname+window.location.search);window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop)},[]);
 useEffect(()=>{api('products').then(d=>setProducts(d.products)).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[]);
 function go(next){if(next!==window.location.pathname+window.location.search){window.history.pushState(null,'',next);setRoute(next);window.scrollTo(0,0)}}
 const navigate=next=>go(next==='pricing'?'/pricing/':next==='retailer'?'/retailer/':next==='management'?'/management/revenue/':'/');
 return <><Header view={view} onViewChange={navigate}/><main>{billingFlow?<Pricing route={route} onNavigate={go}/>:view==='retailer'||view==='management'?<RoleWorkspace view={view} pathname={pathname} products={products} onNavigate={go}/>:error?<div className="alert">{error}</div>:loading?<p>Loading fitting room…</p>:<ShopperDemo products={products} go={go}/>}<footer><span>SMART RETURNS © Prototype</span><span>Synthetic reviews and scenarios · Estimated fit · No real payment</span></footer></main></>;
}
createRoot(document.getElementById('root')).render(<App/>);
