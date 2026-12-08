import React,{useState} from 'react';
// Parametric 3D geometry projected to SVG, not physical garment simulation.
const palette={good:'#27836d',tight:'#c74d43',loose:'#c38a31',short:'#c74d43',long:'#c38a31'};
export function Widget3D({body,category,zones}){
 const [angle,setAngle]=useState(15);
 const yaw=angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),faces=[];
 const zone=k=>palette[zones?.find(z=>z.zone===k)?.status]||'#91a79c';
 const skin='#d5b9a2',dark='#526761',b=body||{};
 const chest=(b.chest||94)/94,waist=(b.waist||84)/84,hips=(b.hips||98)/98,shoulder=(b.shoulder||44)/44;
 const tall=Math.max(.82,Math.min(1.15,(b.height||175)/175));
 function mesh(x,y,z,rx,ry,rz,color){
  const n=20,m=12;
  const point=(i,j)=>{const a=i/n*2*Math.PI,t=j/m*Math.PI;const px=x+rx*Math.sin(t)*Math.cos(a),py=(y+ry*Math.cos(t))*tall,pz=z+rz*Math.sin(t)*Math.sin(a);return [150+px*c+pz*s,177+py,-px*s+pz*c]};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const v=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];faces.push({points:v.map(p=>p.slice(0,2).map(x=>x.toFixed(1)).join(',')).join(' '),depth:v.reduce((sum,p)=>sum+p[2],0)/4,color,opacity:.78+.22*(1+Math.cos(i/n*2*Math.PI+yaw))/2});}
 }
 mesh(0,-125,0,20,25,19,skin);mesh(0,-98,0,10,14,10,skin);
 mesh(0,-71,0,42*shoulder,28,21*chest,category==='tee'?zone('shoulder'):dark);
 mesh(0,-41,0,39*chest,35,23*chest,category==='tee'?zone('chest'):dark);
 mesh(0,-7,0,33*waist,25,20*waist,zone('waist'));
 mesh(0,17,0,37*hips,23,23*hips,category==='trousers'?zone('hips'):dark);
 for(const side of [-1,1]){
  mesh(side*49*shoulder,-51,0,13,35,13,category==='tee'?zone('shoulder'):skin);
  mesh(side*56*shoulder,1,0,10,33,10,skin);
  mesh(side*56*shoulder,31,0,9,13,8,skin);
  mesh(side*19*hips,54,0,17*(b.thigh||56)/56,43,17,category==='trousers'?zone('thigh'):dark);
  mesh(side*19*hips,112,0,13,36*(b.inseam||78)/78,13,category==='trousers'?zone('inseam'):dark);
  mesh(side*19*hips,151,7,15,8,23,'#33423b');
 }
 faces.sort((a,b)=>a.depth-b.depth);
 return <div className="mesh-stage"><svg viewBox="-25 -35 350 430" role="img" aria-label="Rotatable schematic 3D avatar"><ellipse cx="150" cy="370" rx="76" ry="8" fill="#dbe4dc"/>{faces.map((f,i)=><polygon key={i} points={f.points} fill={f.color} opacity={f.opacity} stroke={f.color} strokeWidth=".35"/>)}</svg><label className="bill-field">Rotate avatar · {angle}°<input type="range" min="0" max="360" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label><small>Geometric 3D approximation · no cloth physics</small></div>;
}
