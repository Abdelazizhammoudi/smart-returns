import React,{useEffect,useState} from 'react';
import {api} from '../../services/api';
/** Format an integer cent amount in euros. */
export const euro=c=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(c/100);
/** Display the date portion of a server timestamp. */
export const date=d=>d?String(d).slice(0,10):'—';
/** Return the current local calendar date for date inputs. */
export const localDate=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
/** Format a plan identifier for display. */
export const fmtPlan=p=>p?p[0].toUpperCase()+p.slice(1):'None';
/** Load an API resource with reusable loading, error and refresh state. */
export function useData(path){
 const [data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 /** Refresh the resource and expose any API error. */
 async function reload(){setLoading(true);setError('');try{setData(await api(path))}catch(e){setError(e.message)}finally{setLoading(false)}}
 useEffect(()=>{reload()},[path]);return {data,error,loading,reload,setError};
}
/** Show accessible error and success messages. */
export function Message({error,notice}){return <>{error&&<div className="alert" role="alert">{error}</div>}{notice&&<div className="billing-notice" role="status">{notice}</div>}</>}
/** Render a scrollable semantic table or an empty state. */
export function Table({headers,rows,empty='No records yet.'}){return rows.length?<div className="table-scroll"><table><thead><tr>{headers.map((h,i)=><th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>:<p className="empty-data">{empty}</p>}
/** Render a consistent section title and supporting description. */
export function PageTitle({label,title,desc}){return <div className="billing-intro"><div className="eyebrow">{label}</div><h1>{title}</h1><p>{desc}</p></div>}
