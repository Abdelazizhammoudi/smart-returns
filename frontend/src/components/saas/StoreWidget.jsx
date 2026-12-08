import React,{useEffect,useState} from 'react';
import {api} from '../../services/api';
import {Widget3D,estimateBody} from '../prototype/Widget3D';
import {labels,guidance,statusLabel,colors} from '../../config/fit';
import '../prototype/prototype.css';

export function StoreWidget({storeId,productId}){
 const endpoint='widget/'+storeId+'/'+productId;
 const [info,setInfo]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [height,setHeight]=useState('175'),[weight,setWeight]=useState('70'),[optional,setOptional]=useState(false),[values,setValues]=useState({}),[preference,setPreference]=useState('regular'),[result,setResult]=useState(null),[selected,setSelected]=useState(null);
 useEffect(()=>{let mounted=true;api(endpoint).then(d=>{if(mounted)setInfo(d)}).catch(e=>{if(mounted)setError(e.message)}).finally(()=>{if(mounted)setLoading(false)});return()=>{mounted=false}},[endpoint]);
 const advanced=info?.advanced;
 const body=estimateBody(height,weight,advanced&&optional?values:{});
 const chosen=result?.variants?.find(v=>v.variant_id===selected);
 function change(set,value){set(value);setResult(null);setSelected(null)}
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');setResult(null);
  try{
   const measurements=advanced&&optional?Object.fromEntries(Object.entries(values).filter(([k,v])=>info.product.required_measurements.includes(k)&&v!=='').map(([k,v])=>[k,Number(v)])):{};
   const r=await api(endpoint+'/advice',{height:Number(height),weight:Number(weight),measurements,preference});
   setResult(r);setSelected(r.variant_id);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 if(loading)return <p role="status">Loading fitting widget…</p>;
 if(!info)return <section className="panel"><h1>Fitting widget unavailable</h1><p role="alert">{error||'This product is no longer available.'}</p></section>;
 const p=info.product;
 return <div className="prototype-shell"><div className="billing-intro"><div className="eyebrow">{info.store} · FREE SIZE ADVICE</div><h1>{p.name}</h1><p>Find an estimated fit using this retailer’s own garment measurements.</p></div>{error&&<div className="alert" role="alert">{error}</div>}<div className="proto-layout"><section className="panel"><h2>About your fit</h2><p>{p.fabric}</p><form onSubmit={submit}><div className="proto-inputs"><label className="bill-field">Height (cm)<input type="number" min="100" max="230" step=".1" required disabled={busy} value={height} onChange={e=>change(setHeight,e.target.value)}/></label><label className="bill-field">Weight (kg)<input type="number" min="30" max="250" step=".1" required disabled={busy} value={weight} onChange={e=>change(setWeight,e.target.value)}/></label></div>{advanced&&<><label className="extra-toggle"><input type="checkbox" checked={optional} disabled={busy} onChange={e=>change(setOptional,e.target.checked)}/>Refine with optional measurements</label>{optional&&p.required_measurements.map(k=><label className="bill-field" key={k}>{labels[k]} (cm)<input type="number" min="1" max="300" step=".1" disabled={busy} value={values[k]??''} onChange={e=>change(setValues,{...values,[k]:e.target.value})}/><small>{guidance[k]}</small></label>)}<label className="bill-field">Fit preference<select disabled={busy} value={preference} onChange={e=>change(setPreference,e.target.value)}><option value="regular">Regular</option><option value="slim">Slim</option><option value="relaxed">Relaxed</option></select></label></>}<button className="primary" disabled={busy}>{busy?'Calculating…':'Find my size'} →</button></form><p className="bill-note">No shopper account or payment required. Body measurements are not saved by this endpoint.</p></section><section className="panel"><h2>Size recommendation</h2>{result?<div role="status"><div className="recommendation"><small>Closest size</small><strong>{result.recommended_size}</strong><p>{result.reason}</p></div>{!result.has_good_match&&<p className="alert">No size meets every modeled fit range. Check the retailer’s size chart before purchasing.</p>}<p>{result.notice}</p>{advanced&&<div className="segments">{result.variants.map(v=><button key={v.variant_id} className={selected===v.variant_id?'chosen':''} onClick={()=>setSelected(v.variant_id)}>{v.size}</button>)}</div>}{chosen?.zones.map(z=><div className="zone" key={z.zone}><span>{labels[z.zone]}</span><span style={{color:colors[z.status]}}>{statusLabel[z.status]} · {z.ease_cm} cm</span></div>)}</div>:<p>Enter your height and weight to calculate the closest available size.</p>}<details><summary>Retailer size chart (cm)</summary><div className="table-scroll"><table><thead><tr><th>Size</th>{p.required_measurements.map(k=><th key={k}>{labels[k]}</th>)}</tr></thead><tbody>{p.sizes.map(s=><tr key={s.id}><td>{s.label}</td>{p.required_measurements.map(k=><td key={k}>{s.measurements[k]}</td>)}</tr>)}</tbody></table></div></details></section><section className="panel"><h2>{advanced?'Live 3D fit preview':'Live body preview'}</h2><Widget3D body={body} category={p.category} zones={advanced?chosen?.zones:undefined} basic={!advanced}/><p className="bill-note">Geometric body estimate, not a physical clothing simulation. Fit colours update after calculating a size.</p></section></div></div>;
}
