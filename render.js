'use strict';
const $=id=>document.getElementById(id),canvas=$('view'), gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
const waiting=new Map();
async function loadPart(key,groups,b64){
 const job=waiting.get(key);
 try{
 const data=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
 const raw=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
 job.resolve({groups,view:new DataView(raw)})
 }catch(e){job.reject(e)}
}
function load(key){
 if(!waiting.has(key)){
 let job={};job.promise=new Promise((resolve,reject)=>Object.assign(job,{resolve,reject}));waiting.set(key,job);
 let tag=document.createElement('script'); tag.src='Garage/'+key+'.js';tag.onload=()=>tag.remove();tag.onerror=()=>job.reject(Error('Missing garage part '+key));document.head.append(tag)
 }
 return waiting.get(key).promise
}
function compile(type,src){
 const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float; precision highp int;\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
}
function setup(){
 if(!gl)throw Error('Enable hardware acceleration in Chrome or Edge for 3D preview.');
 program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,`
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 n;
 layout(location=2) in vec2 uv;
 uniform mat3 cam;
 uniform vec3 center;
 uniform vec2 scale,shift;
 uniform int bake;
 out vec3 pos,norm;
 out vec2 coord;
 void main(){
 pos=p;norm=n;coord=uv;
 vec3 v=(p-center)*cam;
 gl_Position=bake==1 ? vec4(uv*2.-1.+shift,0.,1.) : vec4(v.xy*scale,-v.z*.01,1.);
 }`));
 gl.attachShader(program,compile(gl.FRAGMENT_SHADER,`
 in vec3 pos,norm;
 in vec2 coord;
 uniform sampler2D tex;
 uniform vec3 lo,span,base;
 uniform mat3 cam;
 uniform int bake,kind;
 uniform sampler2D images[10];
 uniform vec4 pose[10], sizes[10], options[10], crops[10];
 out vec4 color;
 vec3 composite(vec3 under, sampler2D img, int i, vec3 t,vec3 N,int face){
 vec4 opt=options[i];
 int target=int(opt.x),mode=int(opt.y);
 if(opt.z==0. || (target!=0 && target!=face && !(target==6 && face<=2)))return under;
 bool side=face<=2,roof=face==5;
 vec2 q=side?vec2(t.z,1.-t.y):roof?vec2(1.-t.x,1.-t.z):vec2(t.x,1.-t.y);
 vec2 size=side?span.zy:roof?span.xz:span.xy;
 if(mode==1&&!roof){
 float len=span.x+span.z;
 q.x=(side?(N.x<0.?pos.z-lo.z:len+(1.-t.z)*span.z):(N.z>0.?span.z+t.x*span.x:len+span.z+(1.-t.x)*span.x))/(2.*len);
 size.x=2.*len;
 }else if(!roof&&mode!=3&&(side?N.x>0.:N.z<0.))q.x=1.-q.x;
 vec4 p=pose[i],s=sizes[i],crop=crops[i];
 q=(q-.5-p.xy)*size;
 q=mat2(p.z,-p.w,p.w,p.z)*q/size/s.xy;
 if(mode==2)q=fract(q*size/vec2(s.z,1.)*.85+.5);
 else{
 float r=size.x/size.y/s.z;
 if(mode==4)q*=vec2(max(1.,r),max(1.,1./r));
 if(mode==5)q*=vec2(min(1.,r),min(1.,1./r));
 q+=.5;}
 vec4 art=textureGrad(img,clamp(q,0.,1.),dFdx(q),dFdy(q));
 if(any(lessThan(q,crop.xy))||any(greaterThan(q,crop.zw)))return under;
 return mix(under,art.rgb,art.a*opt.z);
 }
 void main(){
 vec3 N=normalize(norm),a=abs(N);
 if(bake==1){
 vec3 t=(pos-lo)/span;
 int face=a.x>=max(a.y,a.z)?(N.x<0.?1:2):a.y>max(a.x,a.z)?5:(N.z<0.?3:4);
 vec3 result=base;
 ${Array.from({length:10},(_,i)=>'result=composite(result,images['+i+'],'+i+',t,N,face);').join('\n')}
 color=vec4(result,1.);return;
 }
 vec3 V=cam[2]; if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 float l=.52+.38*max(0.,dot(N,normalize(vec3(-.5,.85,-.45))))+.16*max(0.,dot(N,V));
 float sky=smoothstep(-.08,.09,R.y);
 float strip=pow(max(0.,1.-abs(R.y-.45)),14.);
 vec3 c=vec3(.21,.25,.29);
 if(kind==1)c=texture(tex,coord).rgb;
 if(kind==2)c=mix(vec3(.035,.08,.12),vec3(.22,.41,.52),sky);
 if(kind==3)c=vec3(.4,.45,.5)+sky*.32;
 if(kind==4)c=vec3(.92,.62,.26);
 if(kind==5)c=vec3(.085,.096,.115);
 if(kind==6)c=vec3(.56,.62,.68)+sky*.18;
 float spec=(kind==3||kind==6)?.58:kind==2?.24:kind==1?.1:.025;
 color=vec4(c*l+strip*spec+pow(1.-max(dot(N,V),0.),4.)*.07,1.);
 }`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 for(const name of 'cam center scale shift bake lo span base kind'.split(' '))u[name]=gl.getUniformLocation(program,name);
 for(const k of ['pose','sizes','options','crops','images'])u[k]=gl.getUniformLocation(program,k+'[0]');
 gl.uniform1iv(u.images,Int32Array.from({length:10},(_,i)=>i));
 fbo=gl.createFramebuffer();imageTex=texture();
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
}
let program,fbo,imageTex,scene,yaw=-2.15,pitch=.21,zoom=1,pixelsPerMeter=1;
const u={};
function texture(){
 let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t
}
function bounds(){return {min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]}}
function extend(b,v,i){for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],v[i+k]);b.max[k]=Math.max(b.max[k],v[i+k])}}
function width(b){return b.max.map((n,i)=>Math.max(.001,n-b.min[i]))}
function build(model,parts){
 const box=bounds(),paint=bounds(),surfaces=new Map(),items=[];
 let total=0;
 parts.forEach(({groups,view},j)=>{
 let [,tr,key,ref]=model.parts[j];
 for(let [kind,n,e,o] of groups){
 if(!n||!e)continue;
 if(ref==='tire')kind=5;else if(ref==='rim')kind=6;else if(kind===1&&!key)kind=0;
 const id=kind===1?key:kind;
 if(!surfaces.has(id))surfaces.set(id,{kind,id,length:0});
 const surface=surfaces.get(id);surface.length+=e;
 items.push({tr,view,n,e,o,surface});total+=n
 }});
 const vertices=new Float32Array(total*8);
 let length=0;for(const s of surfaces.values()){s.start=s.write=length;length+=s.length}
 const indices=new Uint32Array(length);let ix=0;
 for(const {tr,view,n,e,o,surface:s} of items){
 const [tx,ty,tz,scale,w,x,y,z]=tr;
 const A=1-2*(y*y+z*z),B=2*(x*y-z*w),C=2*(x*z+y*w),D=2*(x*y+z*w),E=1-2*(x*x+z*z),F=2*(y*z-x*w),G=2*(x*z-y*w),H=2*(y*z+x*w),I=1-2*(x*x+y*y);
 for(let j=0;j<n;j++){
 let k=o+14*j,i=(ix+j)*8;
 let a=view.getInt16(k,true)*scale*.001,b=view.getInt16(k+2,true)*scale*.001,c=view.getInt16(k+4,true)*scale*.001;
 vertices[i]=tx+A*a+B*b+C*c;vertices[i+1]=ty+D*a+E*b+F*c;vertices[i+2]=tz+G*a+H*b+I*c;
 extend(box,vertices,i);if(s.kind===1)extend(paint,vertices,i);
 a=view.getInt8(k+6);b=view.getInt8(k+7);c=view.getInt8(k+8);
 vertices[i+3]=A*a+B*b+C*c;vertices[i+4]=D*a+E*b+F*c;vertices[i+5]=G*a+H*b+I*c;
 vertices[i+6]=view.getUint16(k+10,true)/65535;vertices[i+7]=view.getUint16(k+12,true)/65535
 }
 for(let j=0;j<e;j++)indices[s.write++]=ix+view.getUint16(o+n*14+j*2,true);
 ix+=n
 }
 if(!length)throw Error('No geometry available');
 if(scene){gl.deleteBuffer(scene.v);gl.deleteBuffer(scene.e);for(const s of scene.layers)gl.deleteTexture(s.tex)}
 let v=gl.createBuffer(),e=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,12*i)}
 const layers=[...surfaces.values()].filter(s=>s.kind===1);
 for(const s of layers)s.tex=texture();
 scene={model,box,paint,layers,surfaces,v,e};
 for(const key of waiting.keys())if(!model.parts.some(p=>p[0]===key))waiting.delete(key)
}
function draw(s){gl.drawElements(gl.TRIANGLES,s.length,gl.UNSIGNED_INT,s.start*4)}
function bake(s,size,target){
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.bindTexture(gl.TEXTURE_2D,target);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
 gl.viewport(0,0,size,size);gl.disable(gl.DEPTH_TEST);
 const paint=layoutFor(scene.model);const base=paint.base.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
 gl.clearColor(...base,1);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.bindTexture(gl.TEXTURE_2D,imageTex);gl.uniform1i(u.bake,1);gl.uniform3fv(u.base,base);
 gl.uniform3fv(u.lo,scene.paint.min);gl.uniform3fv(u.span,width(scene.paint));
 const poses=new Float32Array(40),sizes=new Float32Array(40),options=new Float32Array(40),crops=new Float32Array(40);
 for(let i=0;i<10;i++){
 const l=paint.layers[i];
 gl.activeTexture(gl.TEXTURE0+i);
 if(!l||l.hidden){gl.bindTexture(gl.TEXTURE_2D,imageTex);continue}
 const art=textureFor(l),angle=l.rotation*Math.PI/180;
 gl.bindTexture(gl.TEXTURE_2D,art.tex);
 poses.set([l.x/100,l.y/100,Math.cos(angle),Math.sin(angle)],4*i);
 sizes.set([l.scale*l.width*(l.flipX?-1:1)/10000,l.scale*l.height*(l.flipY?-1:1)/10000,art.aspect,0],4*i);
 options.set([l.face,l.mode,l.opacity/100,0],4*i);
 crops.set([l.left/100,l.top/100,1-l.right/100,1-l.bottom/100],4*i)
 }
 gl.activeTexture(gl.TEXTURE0);
 gl.uniform4fv(u.pose,poses);gl.uniform4fv(u.sizes,sizes);gl.uniform4fv(u.options,options);gl.uniform4fv(u.crops,crops);
 for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){gl.uniform2f(u.shift,2*x/size,2*y/size);draw(s)}
 gl.bindTexture(gl.TEXTURE_2D,target);gl.generateMipmap(gl.TEXTURE_2D);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
function render(){
 if(!scene)return;
 const d=Math.min(devicePixelRatio,2),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
 if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform1i(u.bake,0);
 const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.sin(pitch),f=Math.cos(pitch),mat=[b,0,-a,-a*c,f,-b*c,a*f,c,b*f];
 gl.uniformMatrix3fv(u.cam,false,mat);
 let size=width(scene.box);
 gl.uniform3fv(u.center,size.map((v,k)=>scene.box.min[k]+v*.5));
 const span=i=>size.reduce((sum,v,k)=>sum+Math.abs(mat[i+k])*v,0);
 let ratio=Math.min(1.8*w/span(0),1.13*h/span(3))*zoom;
 pixelsPerMeter=ratio/(2*d);gl.uniform2f(u.scale,ratio/w,ratio/h);
 for(const s of scene.surfaces.values()){gl.uniform1i(u.kind,s.kind);gl.bindTexture(gl.TEXTURE_2D,s.tex||imageTex);draw(s)}
}
function refresh(){
 if(!scene||lock)return;
 for(const s of scene.layers)bake(s,dragging?512:1024,s.tex);
 render()
}


