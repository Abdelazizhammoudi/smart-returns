import React,{useEffect,useRef,useState} from 'react';
import {decodeAsset,deform,normalsFor,vertexColors} from './bodyMorph';
import {createRenderer} from './renderer';
import './avatar.css';

let cached;
/** Fetch and decode the pinned anatomical asset once; allow retry after failure. */
function loadMesh(){
 if(!cached)cached=fetch('/avatars/human-hm08-v1.json').then(r=>{if(!r.ok)throw Error('Human model unavailable.');return r.json()}).then(decodeAsset).catch(e=>{cached=null;throw e});
 return cached;
}
/** Render a live, rotatable mannequin with WebGL and accessible controls. */
export function HumanAvatar({body,category,zones}){
 const canvas=useRef(null),renderer=useRef(null),current=useRef({...body}),latest=useRef({body,category,zones}),drag=useRef(null),raf=useRef(0),repaint=useRef(()=>{});
 const [ready,setReady]=useState(false),[error,setError]=useState(''),[angle,setAngle]=useState(0),[zoom,setZoom]=useState(1);
 const camera=useRef({angle,zoom});camera.current={angle,zoom};latest.current={body,category,zones};
 useEffect(()=>{
  let live=true,ro,contextLost,contextRestored;
  const el=canvas.current;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  loadMesh().then(asset=>{
   if(!live)return;
   /** Initialize or restore graphics resources and configure on-demand animation. */
   function setup(){
    renderer.current?.dispose();
    const r=createRenderer(el,asset.indices);renderer.current=r;
    let lastShape='',lastColor='',height=1.75;
    /** Interpolate body shape, update changed geometry/colors and draw the latest view. */
    function frame(){
     raf.current=0;
     if(!live)return;
     const b=current.current,t=latest.current.body;
     let moving=false;
     for(const k of Object.keys(t)){
      const old=Number(b[k]??t[k]),goal=Number(t[k]);
      b[k]=reduced||Math.abs(old-goal)<.02?goal:old+(goal-old)*.24;
      if(Math.abs(b[k]-goal)>.02)moving=true;
     }
     const shape=Object.values(b).map(v=>Number(v).toFixed(3)).join(',');
     if(shape!==lastShape){const m=deform(asset,b);height=m.height;r.geometry(m.positions,normalsFor(m.positions,asset.indices));lastShape=shape}
     const color=latest.current.category+JSON.stringify(latest.current.zones||[]);
     if(color!==lastColor){r.colors(vertexColors(asset,latest.current.category,latest.current.zones));lastColor=color}
     r.draw(camera.current.angle,camera.current.zoom,height);
     if(moving)raf.current=requestAnimationFrame(frame);
    }
    repaint.current=()=>{if(!raf.current)raf.current=requestAnimationFrame(frame)};
    repaint.current();setError('');setReady(true);
   }
   setup();
   contextLost=e=>{e.preventDefault();cancelAnimationFrame(raf.current);raf.current=0;repaint.current=()=>{};setReady(false);setError('3D graphics interrupted. The size recommendation is still available.')};
   contextRestored=()=>{try{setup()}catch{setError('3D rendering unavailable. Use the fit-zone table.')}};
   el.addEventListener('webglcontextlost',contextLost);el.addEventListener('webglcontextrestored',contextRestored);
   if(typeof ResizeObserver!=='undefined'){ro=new ResizeObserver(()=>repaint.current());ro.observe(el)}
  }).catch(()=>{if(live)setError('3D preview unavailable on this device. You can still use the recommendation and fit-zone table.')});
  return()=>{live=false;cancelAnimationFrame(raf.current);raf.current=0;repaint.current=()=>{};ro?.disconnect();if(contextLost)el.removeEventListener('webglcontextlost',contextLost);if(contextRestored)el.removeEventListener('webglcontextrestored',contextRestored);renderer.current?.dispose();renderer.current=null};
 },[]);
 useEffect(()=>{repaint.current()},[body,category,zones,angle,zoom,ready]);
 /** Rotate the view by a relative angle and wrap it to the supported range. */
 function turn(delta){setAngle(a=>((a+delta+540)%360)-180)}
 return <div className="human-avatar">
  <div className="avatar-stage"><div className="avatar-axis"><span>LIVE MODEL</span><span>{Math.round(body.height)} cm</span></div>
   <canvas ref={canvas} width="420" height="540" role="img" aria-label="Interactive anatomical fitting mannequin. Fit-zone results are listed in text." style={{visibility:error?'hidden':'visible'}} onPointerDown={e=>{drag.current={x:e.clientX,angle};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current)setAngle(((drag.current.angle+(e.clientX-drag.current.x)*.8+540)%360)-180)}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}/>
   {!ready&&!error&&<p className="avatar-overlay" role="status">Loading anatomical model…</p>}{error&&<p className="avatar-overlay" role="status">{error}</p>}
  </div>
  {ready&&<><div className="avatar-views"><button type="button" className="bill-secondary" onClick={()=>setAngle(0)} aria-pressed={angle===0}>Front</button><button type="button" className="bill-secondary" onClick={()=>setAngle(90)} aria-pressed={angle===90}>Side</button><button type="button" className="bill-secondary" onClick={()=>setAngle(180)} aria-pressed={angle===180}>Back</button><button type="button" className="bill-secondary" onClick={()=>{setAngle(0);setZoom(1)}}>Reset view</button></div><label className="bill-field">Rotation · {Math.round(angle)}°<input type="range" min="-180" max="180" step="1" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label><label className="bill-field">Zoom<input type="range" min=".75" max="1.25" step=".05" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label></>}
  <div className="avatar-legend"><span><i style={{background:'#39866e'}}/> Good</span><span><i style={{background:'#bc5351'}}/> Tight / short</span><span><i style={{background:'#c38b3b'}}/> Loose / long</span></div>
  <small>MakeHuman anatomical mesh · live approximate measurement morphs. The fitted shell is a visual guide, not a simulation of the actual garment.</small>
 </div>;
}
