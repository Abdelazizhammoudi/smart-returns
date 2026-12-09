import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';
import './components/saas/saas.css';
import {api} from './services/api';
import {StoreWidget} from './components/saas/StoreWidget';
import {ShopperDemo} from './components/prototype/ShopperDemo';
import {AuthPage,RetailerDashboard,AdminDashboard,AccountPage,PricingPage} from './components/saas/Platform';
/** Own the session, route selection and role-specific application shell. */
function App(){
 const [route,setRoute]=useState(window.location.pathname),[user,setUser]=useState(null),[ready,setReady]=useState(false),[error,setError]=useState(''),[products,setProducts]=useState([]),[loaded,setLoaded]=useState(false);
 const [authVersion,setAuthVersion]=useState(0),[registrationEnabled,setRegistrationEnabled]=useState(false);
 useEffect(()=>{const pop=()=>setRoute(window.location.pathname);window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop)},[]);
 useEffect(()=>{api('saas/me').then(d=>{setUser(d.user);setRegistrationEnabled(d.registration_enabled);setReady(true)}).catch(e=>{setError(e.message);setReady(true)});api('products').then(d=>setProducts(d.products)).catch(e=>setError(e.message)).finally(()=>setLoaded(true))},[]);
 /** Navigate within the SPA and reset the scroll position. */
 function go(next){if(next!==window.location.pathname){window.history.pushState(null,'',next);setRoute(next);window.scrollTo(0,0)}}
 /** Refresh the account state and route to the appropriate workspace after login. */
 function signed(u){setUser(u);setAuthVersion(x=>x+1);go(u.role==='retailer'?'/dashboard/':u.role==='admin'?'/staff/':'/account/')}
 /** End the server session, refresh CSRF and return to the public fitting room. */
 async function signout(){try{await api('saas/logout',{});setUser(null);setAuthVersion(x=>x+1);await api('saas/me');go('/')}catch(e){setError(e.message)}}
 // Public product URLs bypass sign-in; protected routes below require the correct role.
 const widget=route.match(/^\/widget\/(\d+)\/(\d+)\/$/);
 const isAuth=['/login/','/register/','/register/retailer/'].includes(route);
 const isStaff=route.startsWith('/staff/')||route.startsWith('/management/');
 const isRetail=route.startsWith('/dashboard/')||route.startsWith('/retailer/')||route.startsWith('/pricing/subscription/')||route.startsWith('/pricing/payment/');
 const isPricing=route.startsWith('/pricing/')&&!isRetail;
 // Client routing controls presentation only; backend endpoints also enforce authorization.
 let page;
 if(widget) page=<StoreWidget key={route} storeId={widget[1]} productId={widget[2]}/>;
 else if(!ready) page=<p role="status">Loading your workspace…</p>;
 else if(isAuth)page=user?<AccountPage user={user} go={go}/>:<AuthPage key={route} route={route} go={go} signed={signed} registrationEnabled={registrationEnabled}/>;
 else if(isStaff)page=user?.role==='admin'?<AdminDashboard/>:<Access role="administrator" go={go}/>;
 else if(isRetail)page=user?.role==='retailer'?<RetailerDashboard user={user} go={go}/>:<Access role="retailer" go={go}/>;
 else if(isPricing)page=user?.role==='retailer'?<RetailerDashboard user={user} go={go} initialTab="billing"/>:<PricingPage go={go}/>;
 else if(route==='/account/')page=user?<AccountPage user={user} go={go}/>:<Access role="account" go={go}/>;
 else page=loaded?<ShopperDemo key={authVersion} products={products} go={go} user={user}/>:<p>Loading fitting room…</p>;
 return <><header className="saas-header"><button className="brand brand-button" onClick={()=>go('/')}><span className="logo">S↗</span><span>smart<span className="brandAccent">returns.</span><small>FIT INTELLIGENCE</small></span></button><nav aria-label="Main navigation"><button className={route==='/'?'active':''} onClick={()=>go('/')}>Fitting room</button>{(!user||user.role==='retailer')&&<button className={isPricing?'active':''} onClick={()=>go('/pricing/')}>Plans</button>}{user?.role==='retailer'&&<button className={isRetail?'active':''} onClick={()=>go('/dashboard/')}>Retailer workspace</button>}{user?.role==='admin'&&<button className={isStaff?'active':''} onClick={()=>go('/staff/')}>Administration</button>}{user?<><button onClick={()=>go('/account/')}>{user.name}</button><button onClick={signout}>Sign out</button></>:<><button onClick={()=>go('/login/')}>Log in</button><button className="active" onClick={()=>go('/register/retailer/')}>Get started</button></>}</nav></header><main className="saas-main">{error&&<div className="alert" role="alert">{error}</div>}{page}<footer><span>Smart Returns · SaaS beta 1.6</span><span>Sandbox only · No live charges · Fit estimates require validation</span></footer></main></>;
}
/** Render a sign-in or access-restricted screen for protected routes. */
function Access({role,go}){return <section className="panel auth-card"><h1>{role==='account'?'Sign in to your account':'Access restricted'}</h1><p>{role==='administrator'?'Administrator privileges are required.':role==='retailer'?'Sign in using a retailer account.':'Continue with your email and password.'}</p><button className="primary" onClick={()=>go('/login/')}>Log in →</button>{role==='retailer'&&<button className="bill-secondary full" onClick={()=>go('/register/retailer/')}>Create retailer account</button>}</section>}
createRoot(document.getElementById('root')).render(<App/>);
