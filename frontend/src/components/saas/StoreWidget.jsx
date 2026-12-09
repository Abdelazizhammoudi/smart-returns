import React,{useEffect,useState} from 'react';
import {api} from '../../services/api';
import {Widget3D,estimateBody} from '../prototype/Widget3D';
import {widgetWords,languageNames} from './widgetLocale';
import {labels,guidance,statusLabel,colors} from '../../config/fit';
import '../prototype/prototype.css';

/** Render a published product's free fitting widget using the merchant's effective capabilities. */
export function StoreWidget({storeId,productId}){
 const endpoint='widget/'+storeId+'/'+productId;
 const [info,setInfo]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 // Same initial profile as the presentation preview; actual sizes depend on the merchant chart.
 const [height,setHeight]=useState('180'),[weight,setWeight]=useState('75'),[optional,setOptional]=useState(false),[values,setValues]=useState({}),[preference,setPreference]=useState('regular'),[result,setResult]=useState(null),[selected,setSelected]=useState(null);
 useEffect(()=>{let mounted=true;api(endpoint).then(d=>{if(mounted)setInfo(d)}).catch(e=>{if(mounted)setError(e.message)}).finally(()=>{if(mounted)setLoading(false)});return()=>{mounted=false}},[endpoint]);
 const [language,setLanguage]=useState(null);
 // Public shoppers receive only features enabled by this retailer's active plan.
 const advanced=info?.advanced===true && info?.settings?.avatar===true;
 const settings=info?.settings||{language:'en',languages:['en'],color:'#245943'};
 const locale=settings.languages.includes(language)?language:settings.language;
 const t=widgetWords[locale]||widgetWords.en;
 const body=estimateBody(height,weight,advanced&&optional?values:{});
 const chosen=result?.variants?.find(v=>v.variant_id===selected);
 /** Update an input and clear the previous recommendation to avoid stale results. */
 function change(set,value){set(value);setResult(null);setSelected(null)}
 /** Request a chart-based recommendation and refresh capabilities after a downgrade. */
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');setResult(null);
  try{
   const measurements=advanced&&optional?Object.fromEntries(Object.entries(values).filter(([k,v])=>info.product.required_measurements.includes(k)&&v!=='').map(([k,v])=>[k,Number(v)])):{};
   const r=await api(endpoint+'/advice',{height:Number(height),weight:Number(weight),measurements,preference});
   if(!r.advanced&&advanced){const latest=await api(endpoint);setInfo(latest)}
   setResult(r);setSelected(r.variant_id);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 if(loading)return <p role="status">Loading fitting widget…</p>;
 if(!info)return <section className="panel"><h1>Fitting widget unavailable</h1><p role="alert">{error||'This product is no longer available.'}</p></section>;
 const p=info.product;
 return <div className="prototype-shell" style={{'--widget-color':settings.color}} dir={locale==='ar'?'rtl':'ltr'}><div className="billing-intro"><div className="eyebrow">{info.store} · FREE SIZE ADVICE</div><div className="tool-heading"><h1>{p.name}</h1>{settings.languages.length>1&&<details className="language-menu"><summary>🌐 {languageNames[locale]}</summary><div>{settings.languages.map(l=><button key={l} className="bill-secondary" onClick={()=>setLanguage(l)}>{languageNames[l]} {l===locale?'✓':''}</button>)}</div></details>}</div><p>Find an estimated fit using this retailer’s own garment measurements.</p></div>{error&&<div className="alert" role="alert">{error}</div>}<div className={"proto-layout "+(!advanced?"proto-two":"")}><section className="panel"><h2>{t.about}</h2><p>{p.fabric}</p><form onSubmit={submit}><div className="proto-inputs"><label className="bill-field">{t.height}<input type="number" min="100" max="230" step=".1" required disabled={busy} value={height} onChange={e=>change(setHeight,e.target.value)}/></label><label className="bill-field">{t.weight}<input type="number" min="30" max="250" step=".1" required disabled={busy} value={weight} onChange={e=>change(setWeight,e.target.value)}/></label></div>{advanced&&<><label className="extra-toggle"><input type="checkbox" checked={optional} disabled={busy} onChange={e=>change(setOptional,e.target.checked)}/>Refine with optional measurements</label>{optional&&p.required_measurements.map(k=><label className="bill-field" key={k}>{labels[k]} (cm)<input type="number" min="1" max="300" step=".1" disabled={busy} value={values[k]??''} onChange={e=>change(setValues,{...values,[k]:e.target.value})}/><small>{guidance[k]}</small></label>)}<label className="bill-field">Fit preference<select disabled={busy} value={preference} onChange={e=>change(setPreference,e.target.value)}><option value="regular">Regular</option><option value="slim">Slim</option><option value="relaxed">Relaxed</option></select></label></>}<button className="primary widget-button" disabled={busy}>{busy?t.wait:t.submit} →</button></form><p className="bill-note">No shopper account or payment required. Body measurements are not saved by this endpoint.</p></section><section className="panel"><h2>{t.recommendation}</h2>{result?<div role="status"><div className="recommendation"><small>{t.closest}</small><strong>{result.recommended_size}</strong><p>{result.reason}</p></div>{!result.has_good_match&&<p className="alert">No size meets every modeled fit range. Check the retailer’s size chart before purchasing.</p>}<p>{result.notice}</p>{advanced&&<div className="segments">{result.variants.map(v=><button key={v.variant_id} className={selected===v.variant_id?'chosen':''} onClick={()=>setSelected(v.variant_id)}>{v.size}</button>)}</div>}{chosen?.zones.map(z=><div className="zone" key={z.zone}><span>{labels[z.zone]}</span><span style={{color:colors[z.status]}}>{statusLabel[z.status]} · {z.ease_cm} cm</span></div>)}</div>:<p>Enter your height and weight to calculate the closest available size.</p>}<details><summary>Retailer size chart (cm)</summary><div className="table-scroll"><table><thead><tr><th>Size</th>{p.required_measurements.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead><tbody>{p.sizes.map(s=><tr key={s.id}><td>{s.label}</td>{p.required_measurements.map(k=><td key={k}>{s.measurements[k]}</td>)}</tr>)}</tbody></table></div></details></section>{advanced&&<section className="panel"><h2>{t.avatar}</h2><Widget3D body={body} category={p.category} zones={chosen?.zones} basic={false}/><p className="bill-note">Body shape updates immediately as measurements change. Recalculate to update fit-zone colors.</p></section>}</div></div>;
}
