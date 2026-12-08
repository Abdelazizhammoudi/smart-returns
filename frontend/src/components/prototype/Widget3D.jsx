import React,{useEffect,useRef,useState} from 'react';

// Continuous tapered meshes with a shared coordinate frame, overlapping garment seams,
// smooth ring interpolation, orthographic projection and normal-based diffuse lighting.
const fitColors={good:'#39866e',tight:'#bc5351',loose:'#c38b3b',short:'#bc5351',long:'#c38b3b'};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export function estimateBody(height,weight,values={}){
 const h=clamp(Number(height)||175,100,230),w=clamp(Number(weight)||70,30,250);
 const scale=Math.sqrt(w/75)*Math.pow(h/180,.25);
 const raw={height:h,chest:94*scale,waist:88*scale,shoulder:44*Math.sqrt(h/180)*Math.pow(w/75,.15),hips:98*scale,thigh:56*scale,inseam:78*h/175};
 const limits={chest:[45,200],waist:[40,200],shoulder:[25,75],hips:[45,210],thigh:[25,120],inseam:[40,115]};
 for(const k of Object.keys(limits)){const [l,u]=limits[k];const v=values[k];raw[k]=clamp(v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):raw[k],l,u)}
 return raw;
}
function makeMesh(b,category,zones){
 const faces=[],skin='#c9a88b',shirt='#657f77',pants='#374650',shoes='#303a3e';
 const color=(key,fallback)=>fitColors[zones?.find(z=>z.zone===key)?.status]||fallback;
 const h=clamp(b.height/175,.60,1.31),ch=clamp(b.chest/94,.55,2.1),wa=clamp(b.waist/88,.50,2.2),hi=clamp(b.hips/98,.55,2.1),sh=clamp(b.shoulder/44,.57,1.70),th=clamp(b.thigh/56,.45,2.1),leg=clamp(b.inseam/78,.52,1.47);
 const y=v=>v*h;
 const top=-104,hip=24,knee=hip+57*leg,ankle=hip+117*leg;
 // Each ring is [y, center x, center z, half-width, depth, material].
 function tube(rings){
  const n=28,rs=[];
  for(let i=0;i<rings.length-1;i++){
   const a=rings[i],b=rings[i+1];
   const steps=Math.max(2,Math.ceil(Math.abs(b[0]-a[0])/7));
   for(let j=0;j<steps;j++){const t=j/steps;rs.push([...a.slice(0,5).map((v,k)=>lerp(v,b[k],t)),a[5]])}
  }
  rs.push(rings[rings.length-1]);
  const p=(r,i)=>{const a=i/n*2*Math.PI;return [r[1]+r[3]*Math.cos(a),y(r[0]),r[2]+r[4]*Math.sin(a)]};
  for(let j=0;j<rs.length-1;j++)for(let i=0;i<n;i++){
   const a=p(rs[j],i),b=p(rs[j],i+1),c=p(rs[j+1],i+1),d=p(rs[j+1],i);
   faces.push({v:[a,b,c,d],color:rs[j][5]});
  }
 }
 // The head is a shaped, neck-connected surface, not a floating sphere.
 tube([[-168,0,0,.1,.1,skin],[-164,0,0,8,7,skin],[-153,0,0,13,11,skin],[-139,0,2,13,12,skin],[-129,0,3,10,9,skin],[-123,0,1,7,7,skin],[-112,0,0,7,7,skin],[-105,0,0,12,10,skin]]);
 const cs=category==='tee'?color('shoulder',shirt):shirt,cc=category==='tee'?color('chest',shirt):shirt,cw=category==='tee'?color('waist',shirt):shirt;
 // Neck opening, sloped shoulders, chest, tapered waist and hips in one torso surface.
 tube([[-110,0,0,11,9,shirt],[-105,0,0,17*sh,11,cs],[-96,0,0,28*sh,14*ch,cs],[-88,0,0,29*sh,15*ch,cc],[-71,0,0,25*ch,15*ch,cc],[-48,0,0,22*ch,13*ch,cw],[-25,0,0,20*wa,12*wa,cw],[-7,0,0,23*hi,14*hi,cw],[5,0,0,24*hi,14*hi,cw]]);
 const wp=category==='trousers'?color('waist',pants):pants,hp=category==='trousers'?color('hips',pants):pants,tt=category==='trousers'?color('thigh',pants):pants,il=category==='trousers'?color('inseam',pants):pants;
 tube([[1,0,0,24*hi,14*hi,wp],[13,0,0,25*hi,15*hi,hp],[hip,0,0,24*hi,14*hi,hp],[hip+9,0,0,20*hi,12*hi,hp]]);
 for(const side of [-1,1]){
  const arm=clamp(7.5*Math.sqrt(ch),5,12),sx=side*26*sh,ex=side*(31*sh+5),hand=side*(32*sh+8);
  tube([[-96,sx,0,arm*1.12,arm*1.12,cs],[-86,sx+side*2,0,arm*1.12,arm*1.12,cs],[-69,ex,0,arm,arm,cs],[-62,ex,0,arm*.91,arm*.91,skin],[-40,ex+side*2,0,arm*.74,arm*.74,skin],[-20,hand,0,arm*.80,arm*.74,skin],[7,hand,0,arm*.52,arm*.55,skin],[16,hand,1,arm*.75,arm*.55,skin],[26,hand,1,arm*.63,arm*.45,skin],[32,hand,0,.2,.2,skin]]);
  const lx=side*12*hi,kw=clamp(7.3*Math.sqrt(th),5,12),tw=clamp(11*th,6,22);
  tube([[hip-3,lx,0,tw,12*hi,hp],[hip+13,lx,0,tw,12*hi,tt],[hip+34*leg,lx,0,tw*.84,9.5*th,tt],[knee,lx,0,kw,kw,il],[knee+22*leg,lx,0,kw*.91,kw,il],[ankle-6,lx,0,kw*.74,kw*.72,il],[ankle,lx,0,kw*.72,kw*.72,il]]);
  tube([[ankle-2,lx,1,kw*.76,kw*.79,shoes],[ankle+5,lx,4,kw*.91,kw*1.55,shoes],[ankle+9,lx,5,kw*.95,kw*1.6,shoes],[ankle+10,lx,5,.1,.1,shoes]]);
 }
 return {faces,bottom:y(ankle+10),top:y(-168)};
}
function shade(hex,k){const v=parseInt(hex.slice(1),16);return 'rgb('+[v>>16&255,v>>8&255,v&255].map(n=>Math.round(clamp(n*k,0,255))).join(',')+')'}
export function Widget3D({body,category,zones,basic=false}){
 const canvas=useRef(null),target=useRef(body),actual=useRef({...body}),angleRef=useRef(0),frame=useRef(0);
 const [angle,setAngle]=useState(0);
 target.current=body;angleRef.current=basic?0:angle;
 useEffect(()=>{
  let last=0;
  function paint(now){
   const el=canvas.current;if(!el)return;
   const ctx=el.getContext('2d');if(!ctx)return;
   const b=actual.current,t=target.current;
   let changed=last!==angleRef.current;
   for(const k of Object.keys(t)){const old=b[k]??t[k],next=lerp(old,t[k],.25);if(Math.abs(old-t[k])>.005)changed=true;b[k]=Math.abs(next-t[k])<.005?t[k]:next}
   if(changed||!frame.current){
    last=angleRef.current;const W=420,H=520,mesh=makeMesh(b,category,basic?[]:zones);
    const yaw=last*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
    const scale=1.28,center=(mesh.top+mesh.bottom)/2;
    const project=p=>[W/2+(p[0]*c+p[2]*s)*scale,H/2+(p[1]-center)*scale,-p[0]*s+p[2]*c];
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#d9e3dd';ctx.beginPath();ctx.ellipse(W/2,Math.min(H-14,H/2+(mesh.bottom-center)*scale+8),70,8,0,0,Math.PI*2);ctx.fill();
    const polys=mesh.faces.map(f=>{const v=f.v.map(project);return {v,color:f.color,z:v.reduce((a,p)=>a+p[2],0)/4}}).sort((a,b)=>a.z-b.z);
    for(const f of polys){const n=cross(sub(f.v[1],f.v[0]),sub(f.v[2],f.v[0])),len=Math.hypot(...n)||1;
     const lighting=.58+.42*Math.max(0,(-n[0]*.35-n[1]*.40+Math.abs(n[2])*.85)/len);
     ctx.fillStyle=shade(f.color,lighting);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.beginPath();f.v.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.stroke();
    }
   }
   frame.current=requestAnimationFrame(paint);
  }
  frame.current=0;paint(0);
  return()=>{cancelAnimationFrame(frame.current);frame.current=0};
 },[category,zones,basic]);
 return <div className="mesh-stage"><canvas ref={canvas} width="420" height="520" role="img" aria-label="Live human-shaped body preview"/>{!basic&&<label className="bill-field">Rotate model · {angle}°<input type="range" min="-180" max="180" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label>}<small>{basic?'Live front-view body preview':'Rotatable 3D geometry · estimated fit, not cloth simulation'}</small></div>;
}
