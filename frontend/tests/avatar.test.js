import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeAsset,deform,normalsFor,estimateBody,vertexColors} from '../src/components/avatar/bodyMorph.js';
const raw=JSON.parse(readFileSync(new URL('../public/avatars/human-hm08-v1.json',import.meta.url),'utf8'));
const mesh=decodeAsset(raw);
test('pinned anatomical model and target integrity',()=>{
 assert.equal(raw.source,'a8bc2d54ff0ac92e78ff71431b1023eda42bf482');
 assert.ok(mesh.positions.length/3>5000);
 assert.ok(mesh.indices.length/3>10000);
 assert.equal(Object.keys(mesh.targets).length,7);
 assert.ok(mesh.materials.includes(0)&&mesh.materials.includes(1));
});
test('finite and accurate global model height for supported range',()=>{
 for(const [h,w] of [[100,30],[175,70],[230,250]]){
  const m=deform(mesh,estimateBody(h,w));
  assert.ok(m.positions.every(Number.isFinite));
  let lo=Infinity,hi=-Infinity;for(let i=1;i<m.positions.length;i+=3){lo=Math.min(lo,m.positions[i]);hi=Math.max(hi,m.positions[i]);}
  assert.ok(Math.abs(lo)<1e-6&&Math.abs(hi-h/100)<1e-5);
  assert.ok(normalsFor(m.positions,mesh.indices).every(Number.isFinite));
 }
});
test('each measurement influences real mesh positions',()=>{
 const b=estimateBody(175,70),original=deform(mesh,b).positions;
 for(const k of ['chest','waist','hips','shoulder','thigh','inseam']){
  const altered=deform(mesh,{...b,[k]:b[k]+8}).positions;
  assert.ok(altered.some((v,i)=>Math.abs(v-original[i])>1e-5),k);
 }
});
test('fit-zone colors change without changing geometry',()=>{
 const a=vertexColors(mesh,'tee',[]),b=vertexColors(mesh,'tee',[{zone:'chest',status:'tight'}]);
 assert.equal(a.length,mesh.positions.length);
 assert.ok(b.some((v,i)=>v!==a[i]));
});
