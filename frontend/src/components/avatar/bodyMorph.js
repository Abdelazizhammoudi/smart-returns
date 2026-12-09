// Artist-created HM08 geometry and measurement targets; approximate coefficients, not calibrated anthropometry.
export const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
/** Estimate approximate body dimensions and clamp optional measurements to limits. */
export function estimateBody(height,weight,values={}){
 const h=clamp(Number(height)||180,100,230),w=clamp(Number(weight)||75,30,250);
 // Scale reference circumferences by weight and height; this is a heuristic, not a body scan.
 const scale=Math.sqrt(w/75)*Math.pow(h/180,.25);
 const raw={height:h,chest:94*scale,waist:88*scale,shoulder:44*Math.sqrt(h/180)*Math.pow(w/75,.15),hips:98*scale,thigh:56*scale,inseam:78*h/175};
 const limits={chest:[45,200],waist:[40,200],shoulder:[25,75],hips:[45,210],thigh:[25,120],inseam:[40,115]};
 for(const k of Object.keys(limits)){const [l,u]=limits[k];const v=values[k];raw[k]=clamp(v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):raw[k],l,u)}
 return raw;
}

export const reference={chest:94,waist:88,hips:98,shoulder:44,thigh:56,inseam:78};
/** Validate mesh and sparse morph data before converting it to typed arrays. */
export function decodeAsset(a){
 if(a.version!==1||a.positions.length%3||a.materials.length!==a.positions.length/3||a.triangles.length%3||a.materials.length>=65536)throw Error('Invalid avatar asset.');
 const positions=Float32Array.from(a.positions,v=>v/a.positionScale);
 const indices=Uint16Array.from(a.triangles);
 for(const i of a.triangles)if(!Number.isInteger(i)||i<0||i>=a.materials.length)throw Error('Invalid mesh index.');
 if(!positions.every(Number.isFinite))throw Error('Invalid vertex.');
 for(const k of ['chest','waist','hips','shoulder','thigh','upperleg','lowerleg']){
  if(!Array.isArray(a.targets[k])||a.targets[k].length!==2)throw Error('Missing morph '+k);
  for(const rows of a.targets[k]){
   if(rows.length%4)throw Error('Invalid target length.');
   for(let j=0;j<rows.length;j+=4)if(!Number.isInteger(rows[j])||rows[j]<0||rows[j]>=a.materials.length||!rows.slice(j+1,j+4).every(Number.isFinite))throw Error('Invalid target.');
  }
 }
 return {positions,indices,materials:a.materials,targets:a.targets,deltaScale:a.deltaScale};
}
/** Map approximate measurements onto bounded anatomical target weights. */
export function morphWeights(body){
 const w={};for(const k of ['chest','waist','hips','shoulder','thigh'])w[k]=clamp(((Number(body[k])||reference[k])/reference[k]-1)*3,-1.3,1.3);
 // The 175 cm denominator is a geometry reference, not the shopper input default.
 const relative=(Number(body.inseam)||78)/78 / ((Number(body.height)||175)/175)-1;
 w.upperleg=clamp(relative*1.6,-1,1);w.lowerleg=w.upperleg;
 return w;
}
/** Apply the sparse targets and normalize the model to the requested height. */
export function deform(asset,body){
 // Clone the original mesh so every recalculation starts from undeformed geometry.
 const pos=new Float32Array(asset.positions),weights=morphWeights(body);
 for(const [key,value] of Object.entries(weights)){
  const rows=asset.targets[key][value>=0?0:1],amount=Math.abs(value)/asset.deltaScale;
  for(let i=0;i<rows.length;i+=4){const j=rows[i]*3;pos[j]+=rows[i+1]*amount;pos[j+1]+=rows[i+2]*amount;pos[j+2]+=rows[i+3]*amount}
 }
 let bottom=Infinity,top=-Infinity;
 for(let i=1;i<pos.length;i+=3){bottom=Math.min(bottom,pos[i]);top=Math.max(top,pos[i])}
 const height=clamp(Number(body.height)||175,100,230)/100;
 const scale=height/Math.max(.01,top-bottom);
 for(let i=0;i<pos.length;i+=3){pos[i]*=scale;pos[i+1]=(pos[i+1]-bottom)*scale;pos[i+2]=(pos[i+2]-.5)*scale}
 return {positions:pos,height};
}
/** Accumulate triangle normals to produce smooth per-vertex shading. */
export function normalsFor(positions,indices){
 const n=new Float32Array(positions.length);
 for(let t=0;t<indices.length;t+=3){
  const a=indices[t]*3,b=indices[t+1]*3,c=indices[t+2]*3;
  const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
  const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const i of [a,b,c]){n[i]+=x;n[i+1]+=y;n[i+2]+=z}
 }
 for(let i=0;i<n.length;i+=3){const len=Math.hypot(n[i],n[i+1],n[i+2]);if(len>1e-10){n[i]/=len;n[i+1]/=len;n[i+2]/=len}else n[i+2]=1}
 return n;
}
const rgb=hex=>[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255];
const fit={good:'#39866e',tight:'#bc5351',loose:'#c38b3b',short:'#bc5351',long:'#c38b3b'};
/** Assign base clothing and fit-zone colors using the reference mesh. */
export function vertexColors(asset,category,zones=[]){
 const colors=new Float32Array(asset.positions.length),byZone=Object.fromEntries((zones||[]).map(z=>[z.zone,fit[z.status]]));
 for(let j=0;j<asset.materials.length;j++){
  const i=j*3,x=Math.abs(asset.positions[i]),y=asset.positions[i+1];
  let color='#d3c7b5';
  if(asset.materials[j]===1){
   const upper=y>1.25,arm=x>2.05&&y>1.4;
   color=y< -7.3?'#344044':upper||arm?'#78948e':'#586873';
   let zone;
   if(category==='tee'&&upper){zone=y>4.65?'shoulder':arm?undefined:y>2.75?'chest':'waist'}
   if(category==='trousers'&&!arm){zone=y>1.25&&y<2.25?'waist':y<=1.25&&y>=-.7?'hips':y<-.7&&y>=-3.9?'thigh':y< -3.9&&y> -7.3?'inseam':undefined}
   if(zone&&byZone[zone])color=byZone[zone];
  }
  colors.set(rgb(color),i);
 }
 return colors;
}
