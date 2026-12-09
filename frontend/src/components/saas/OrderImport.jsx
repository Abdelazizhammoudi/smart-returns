import React,{useState} from 'react';
import {api} from '../../services/api';
import {localDate,Message} from './shared';
/** Preview a CSV and submit a validated batch to the selected store. */
export function OrderImport({stores,onImported}){
 const [store,setStore]=useState(''),[raw,setRaw]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const selected=stores.some(s=>String(s.id)===store)?store:String(stores[0]?.id||'');
 /** Import the entered CSV and refresh the retailer's order records. */
 async function submit(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{const d=await api('saas/orders/import',{store_id:Number(selected),csv:raw});setNotice(d.created+' orders imported; '+d.skipped_existing+' existing references skipped.');await onImported()}catch(e){setError(e.message)}finally{setBusy(false)}}
 /** Download an example CSV with the exact import column headers. */
 function template(){const text='external_ref,buyer_ref,amount_eur,ordered_at,status\nORDER-001,CUST-001,49.90,'+localDate()+',kept\n';const url=URL.createObjectURL(new Blob([text],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='smart-returns-order-template.csv';a.click();URL.revokeObjectURL(url)}
 return <section className="panel"><div className="tool-heading"><h2>Import orders from CSV</h2><button className="bill-secondary" onClick={template}>Download template</button></div><p>Import up to 200 orders at once. Existing references in the same store are skipped; invalid rows reject the entire batch. Use pseudonymous buyer references.</p><Message error={error} notice={notice}/>{stores.length?<form onSubmit={submit}><label className="bill-field">Store<select value={selected} onChange={e=>setStore(e.target.value)}>{stores.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label className="bill-field">Choose CSV file<input type="file" accept=".csv,text/csv" onChange={async e=>{try{const file=e.target.files?.[0];if(file){if(file.size>30000)throw Error('CSV file must be at most 30 KB.');setRaw(await file.text())}}catch(e){setError(e.message)}}}/></label><label className="bill-field">CSV preview<textarea rows="5" maxLength="30000" required value={raw} onChange={e=>setRaw(e.target.value)} placeholder="external_ref,buyer_ref,amount_eur,ordered_at,status"/></label><button className="primary" disabled={busy}>{busy?'Importing…':'Import orders'} →</button></form>:<p>Create a store before importing orders.</p>}</section>;
}
