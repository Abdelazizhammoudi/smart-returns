import React,{useEffect,useState} from 'react';
import {api} from '../../services/api';
import {Message} from './shared';
import {languageNames,widgetWords} from './widgetLocale';

/** Edit and preview the persistent branding and language settings for one store. */
function StoreSettings({store}){
 const endpoint='saas/store/'+store.id+'/widget';
 const [data,setData]=useState(null),[color,setColor]=useState('#245943'),[language,setLanguage]=useState('en'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{let live=true;api(endpoint).then(d=>{if(live){setData(d);setColor(d.color);setLanguage(d.language)}}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[endpoint]);
 /** Validate and save the selected store preferences through the backend. */
 async function save(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{const d=await api(endpoint,{color,language});setData(d);setColor(d.color);setLanguage(d.language);setNotice('Saved. New visits to your published widgets use these settings.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const t=widgetWords[language]||widgetWords.en;
 return <><Message error={error} notice={notice}/>{data?<div className="bill-grid"><section className="panel"><h2>Widget appearance</h2><form onSubmit={save}><label className="bill-field">Accent color<select value={color} onChange={e=>setColor(e.target.value)}>{data.colors.map((c,i)=><option key={c} value={c}>{['Forest green','Navy','Plum','Warm brown','Charcoal'][i]}</option>)}</select></label><div style={{display:'flex',gap:8,margin:'12px 0'}}>{data.colors.map(c=><button type="button" key={c} aria-label={'Color '+c} aria-pressed={color===c} onClick={()=>setColor(c)} style={{background:c,width:38,height:38,borderRadius:8,border:color===c?'3px solid #222':'1px solid #bbb',color:'#fff'}}>{color===c?'✓':''}</button>)}</div><label className="bill-field">Default widget language<select value={language} onChange={e=>setLanguage(e.target.value)}>{data.languages.map(l=><option key={l} value={l}>{languageNames[l]}</option>)}</select></label><button className="primary" disabled={busy}>Save widget settings</button></form><p className="bill-note">Colors are selected for readable white button text. Core fitting labels are translated; detailed explanations still use English.</p></section><section className="panel" dir={language==='ar'?'rtl':'ltr'}><div className="tool-heading"><h2>{t.about}</h2><small>🌐 {languageNames[language]}</small></div><label className="bill-field">{t.height}<input readOnly value="175"/></label><label className="bill-field">{t.weight}<input readOnly value="70"/></label><div style={{background:color,color:'#fff',borderRadius:8,padding:12,textAlign:'center'}}>{t.submit} →</div><p className="bill-note">Appearance preview only.</p></section></div>:!error?<p>Loading settings…</p>:null}</>;
}
/** Choose an eligible store and display its configuration form. */
export function WidgetSettings({stores,plan}){
 const eligible=plan==='max'?stores:stores.slice(0,1);
 const [id,setId]=useState('');
 const store=eligible.find(s=>String(s.id)===id)||eligible[0];
 return <><section className="panel"><h2>Customize your fitting widget</h2><p>Choose the store whose public widget you want to brand.</p>{store?<label className="bill-field">Store<select value={store.id} onChange={e=>setId(e.target.value)}>{eligible.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>:<p>Create a store first.</p>}</section>{store&&<StoreSettings key={store.id} store={store}/>}</>;
}
