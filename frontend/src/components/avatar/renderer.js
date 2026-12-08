// Small dependency-free WebGL renderer. Indexed anatomical mesh, smooth vertex normals, depth buffer.
const VS=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;
uniform float uAngle;uniform float uScale;uniform float uAspect;uniform float uCenter;
varying vec3 vNormal;varying vec3 vColor;
void main(){float c=cos(uAngle),s=sin(uAngle);
vec3 p=vec3(c*aPosition.x+s*aPosition.z,aPosition.y,-s*aPosition.x+c*aPosition.z);
vNormal=vec3(c*aNormal.x+s*aNormal.z,aNormal.y,-s*aNormal.x+c*aNormal.z);vColor=aColor;
gl_Position=vec4(p.x*uScale/uAspect,(p.y-uCenter)*uScale,-p.z*0.35,1.0);}`;
const FS=`precision mediump float;varying vec3 vNormal;varying vec3 vColor;
void main(){vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
float key=max(dot(n,normalize(vec3(-0.45,0.65,1.0))),0.0);
float fill=max(dot(n,normalize(vec3(0.7,0.1,-0.5))),0.0);
vec3 col=vColor*(0.62+0.38*key+0.14*fill);
gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);}`;
/** Compile one shader and surface WebGL compilation errors. */
function shader(gl,type,src){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg||'Shader compilation failed.')}
 return s;
}
/** Own the WebGL program, mesh buffers and rendering lifecycle. */
export function createRenderer(canvas,indices){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false});
 if(!gl)throw Error('3D rendering is unavailable on this device.');
 const v=shader(gl,gl.VERTEX_SHADER,VS),f=shader(gl,gl.FRAGMENT_SHADER,FS),p=gl.createProgram();
 gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl.deleteProgram(p);throw Error('3D renderer could not start.')}
 gl.useProgram(p);
 const names=['aPosition','aNormal','aColor'],buffers=names.map(()=>gl.createBuffer()),index=gl.createBuffer();
 const attribs=names.map(n=>gl.getAttribLocation(p,n)),uniforms=Object.fromEntries(['uAngle','uScale','uAspect','uCenter'].map(k=>[k,gl.getUniformLocation(p,k)]));
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
 /** Upload an attribute buffer and configure its vertex layout. */
 function upload(i,data){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(attribs[i]);gl.vertexAttribPointer(attribs[i],3,gl.FLOAT,false,0,0)}
 return {
  // Refresh only the geometry attributes when the body shape changes.
  geometry(positions,normals){upload(0,positions);upload(1,normals)},
  // Upload fit-zone colors without changing geometry.
  colors(colors){upload(2,colors)},
  // Resize the viewport and draw the indexed mesh for the current camera.
  draw(angle,zoom,height){
   if(gl.isContextLost())return;
   const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(p);gl.uniform1f(uniforms.uAngle,angle*Math.PI/180);gl.uniform1f(uniforms.uScale,.82*zoom);gl.uniform1f(uniforms.uAspect,w/h);gl.uniform1f(uniforms.uCenter,height/2);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  },
  // Release GPU resources when the component unmounts or resets.
  dispose(){for(const b of buffers)gl.deleteBuffer(b);gl.deleteBuffer(index);gl.deleteProgram(p)}
 };
}
