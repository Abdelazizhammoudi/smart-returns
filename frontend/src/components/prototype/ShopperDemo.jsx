import React,{useEffect,useState} from 'react';
import {api} from '../../services/api';
import {Widget3D,estimateBody} from './Widget3D';
import {labels,guidance,statusLabel,colors} from '../../config/fit';
import './prototype.css';
import {UpgradeInvite} from '../saas/UpgradeInvite';
const words={
 en:['Find your best fit','Height (cm)','Weight (kg)','Get my recommendation','Recommended size','Free for shoppers'],
 it:['Trova la taglia giusta','Altezza (cm)','Peso (kg)','Consiglia la taglia','Taglia consigliata','Gratuito per i clienti'],
 fr:['Trouvez votre taille','Taille (cm)','Poids (kg)','Recommander ma taille','Taille recommandée','Gratuit pour les clients'],
 es:['Encuentra tu talla','Altura (cm)','Peso (kg)','Recomendar talla','Talla recomendada','Gratis para compradores'],
 de:['Finde deine Größe','Größe (cm)','Gewicht (kg)','Größe empfehlen','Empfohlene Größe','Kostenlos für Käufer'],
 pt:['Encontre seu tamanho','Altura (cm)','Peso (kg)','Recomendar tamanho','Tamanho recomendado','Grátis para clientes'],
 ar:['اعثر على مقاسك','الطول (سم)','الوزن (كغ)','اقترح المقاس','المقاس المقترح','مجاني للمتسوقين']
};
/** Render the explicitly synthetic sample-catalog fitting preview and gated avatar. */
export function ShopperDemo({products,go,user}){
 const [profile,setProfile]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 // Presentation profile from slide 39. M is calculated by the API, never hard-coded.
 const [id,setId]=useState(products[0]?.id),[height,setHeight]=useState(180),[weight,setWeight]=useState(75);
 const [details,setDetails]=useState(false),[values,setValues]=useState({}),[preference,setPreference]=useState('regular');
 const [result,setResult]=useState(null),[selected,setSelected]=useState(null),[feedback,setFeedback]=useState('');
 useEffect(()=>{api('prototype/profile').then(setProfile).catch(e=>setError(e.message))},[]);
 const product=products.find(p=>p.id===id)||products[0];
 // Entitlements determine whether advanced measurements and the avatar are visible.
 const pro=profile?.entitlement.features.includes('avatar');
 const basic=pro;
 // The avatar reacts locally; the server computes the authoritative size advice on submit.
 const liveBody=estimateBody(height,weight,pro&&details?values:{});
 const lang=profile?.workspace.language||'en',t=words[lang]||words.en;
 const chosen=result?.variants?.find(v=>v.variant_id===selected);
 /** Remove the previous recommendation, selected variant and feedback status. */
 function clear(){setResult(null);setSelected(null);setFeedback('')}
 /** Request an explained sample recommendation using the current allowed measurements. */
 async function calculate(e){e.preventDefault();setBusy(true);setError('');clear();try{const measurements=pro&&details?Object.fromEntries(Object.entries(values).filter(([k,v])=>product.required_measurements.includes(k)&&v!=='').map(([k,v])=>[k,Number(v)])):{};const r=await api('prototype/advise',{product_id:product.id,height:Number(height),weight:Number(weight),measurements,preference});setResult(r);setSelected(r.variant_id)}catch(e){setError(e.message)}finally{setBusy(false)}}
 /** Save the selected sample size's anonymous fit feedback. */
 async function send(outcome){try{await api('feedback',{variant_id:selected,outcome});setFeedback('Fit feedback recorded.')}catch(e){setFeedback(e.message)}}
 if(!product)return <p>No demo products available.</p>;
 return <div className="prototype-shell" style={{'--widget-color':profile?.workspace.color||'#245943'}}>
 <div className="billing-intro"><div className="eyebrow">SHOPPER EXPERIENCE · {profile?.entitlement.plan?.toUpperCase()||'FREE PREVIEW'}</div><div className="tool-heading"><h1>{t[0]}</h1>{basic&&<details className="language-menu"><summary>🌐 {({en:'English',it:'Italiano',fr:'Français',es:'Español',de:'Deutsch',pt:'Português',ar:'العربية'})[lang]}</summary><div>{profile.entitlement.languages.map(l=><button key={l} className="bill-secondary" disabled={busy} onClick={async()=>{try{const d=await api('prototype/tools',{action:'language',value:l});setProfile(d)}catch(e){setError(e.message)}}}>{({en:'English',it:'Italiano',fr:'Français',es:'Español',de:'Deutsch',pt:'Português',ar:'العربية'})[l]} {l===lang?'✓':''}</button>)}</div></details>}</div><p>{t[5]}. The retailer's package determines widget capabilities. The fitting preview uses clearly labelled fictional kept-size examples until verified review ingestion is available.</p></div>
 {error&&<div className="alert" role="alert">{error}</div>}
 {profile&&!pro&&(!user||user.role==='retailer')&&<UpgradeInvite plan={profile.entitlement.plan} onPlans={()=>go('/pricing/')}/>}
 <div className={"proto-layout "+(!basic?"proto-two":"")}><section className="panel"><div className="eyebrow">01 · PRODUCT & BODY</div><h2>{product.name}</h2><p>{product.fabric}</p><form onSubmit={calculate} dir={lang==='ar'?'rtl':'ltr'}>
 <label className="bill-field">Product<select value={product.id} disabled={busy} onChange={e=>{setId(Number(e.target.value));setValues({});clear()}}>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <div className="proto-inputs"><label className="bill-field">{t[1]}<input required type="number" min="100" max="230" value={height} disabled={busy} onChange={e=>{setHeight(e.target.value);clear()}}/></label><label className="bill-field">{t[2]}<input required type="number" min="30" max="250" value={weight} disabled={busy} onChange={e=>{setWeight(e.target.value);clear()}}/></label></div>
 {pro&&<><label className="extra-toggle"><input type="checkbox" checked={details} disabled={busy} onChange={e=>{setDetails(e.target.checked);clear()}}/> Refine with optional measurements</label>{details&&<div className="proto-inputs">{product.required_measurements.filter(k=>k!=='height').map(k=><label key={k} className="bill-field">{labels[k]} (cm)<input type="number" min="1" max="300" step=".1" value={values[k]??''} placeholder="Optional" disabled={busy} onChange={e=>{setValues(v=>({...v,[k]:e.target.value}));clear()}}/><small>{guidance[k]}</small></label>)}</div>}<label className="bill-field">Preferred fit<select value={preference} disabled={busy} onChange={e=>{setPreference(e.target.value);clear()}}><option value="regular">Regular</option><option value="slim">Slim</option><option value="relaxed">Relaxed</option></select></label></>}
 <button className="primary widget-button" disabled={busy||!profile}>{busy?'Calculating…':t[3]} →</button></form><p className="bill-note">Height and weight are used for this calculation, not stored as shopper profiles.</p></section>
 <section className="panel"><div className="eyebrow">02 · SIZE ADVICE</div>{result?<><div className="recommendation"><small>{t[4]}</small><strong>{result.recommended_size}</strong><p>{result.reason_type==='measurements'?'Refined using the supplied measurements and category-specific garment ease rules.':result.matching_count+' of '+result.similar_count+' nearest fictional kept-size examples selected this size.'}</p></div><p className="bill-note">Sample evidence only, not verified buyer reviews or validated confidence.</p><details><summary>Inspect similar sample profiles</summary><table><thead><tr><th>Height</th><th>Weight</th><th>Kept size</th></tr></thead><tbody>{result.nearby_examples.map((r,i)=><tr key={i}><td>{r.height} cm</td><td>{r.weight} kg</td><td>{r.size}</td></tr>)}</tbody></table></details><h3>Fit feedback · size {chosen?.size||result.recommended_size}</h3><div className="segments">{['good','tight','loose'].map(x=><button key={x} onClick={()=>send(x)}>{x==='good'?'Fit well':x}</button>)}</div><small>{feedback}</small></>:<div className="empty"><p>Enter height and weight to get an explained recommendation.</p></div>}</section>
 {pro&&<section className="panel"><div className="eyebrow">03 · LIVE BODY PREVIEW</div><h2>3D fit map</h2><Widget3D body={liveBody} category={product.category} zones={pro?chosen?.zones:undefined} basic={false}/><p className="bill-note">Dimensions update as you edit height, weight or optional measurements. Submit for a fresh size recommendation and fit colours.</p>{pro&&result?.advanced?<><div className="segments">{result.variants.map(v=><button key={v.variant_id} className={selected===v.variant_id?'chosen':''} onClick={()=>{setSelected(v.variant_id);setFeedback('')}}>{v.size}</button>)}</div>{chosen?.zones.map(z=><div className="zone" key={z.zone}><span>{labels[z.zone]}</span><span style={{color:colors[z.status]}}>{statusLabel[z.status]} · {z.ease_cm} cm</span></div>)}<p className="bill-note">Fit zones use estimated body dimensions unless supplied. {result.has_good_match?'Recommended size meets modeled ranges.':'The recommended size may not meet every modeled range.'}</p></>:null}</section>}</div></div>;
}
