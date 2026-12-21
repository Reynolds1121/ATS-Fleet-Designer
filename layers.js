'use strict';
const LIMIT=10, assets=new Map(), textures=new Map(), past=[], future=[];
let design,active=0,reading=false,dragging=false,moving=false,viewSide=0,noticeTimer,assetId=0;
const unit=()=>fleet[index].unit;
function layoutFor(model){return Object.hasOwn(design.custom,model.unit)?design.custom[model.unit]:design.shared}
const layout=()=>layoutFor(fleet[index]), stack=()=>layout().layers, current=()=>stack()[active];
const defaults={mode:5,face:0,scale:100,x:0,y:0,rotation:0,opacity:100,width:100,height:100,left:0,top:0,right:0,bottom:0,flipX:false,flipY:false,hidden:false};
const fields={scale:['Scale',1,800],rotation:['Rotation',-180,180],opacity:['Opacity',0,100],x:['Horizontal',-150,150],y:['Vertical',-150,150],width:['Width',5,400],height:['Height',5,400],left:['Crop left',0,99],right:['Crop right',0,99],top:['Crop top',0,99],bottom:['Crop bottom',0,99]};
const opposite={top:'bottom',bottom:'top',left:'right',right:'left'};
function notify(msg,error=false){
 const t=$('toast');clearTimeout(noticeTimer);t.hidden=false;t.textContent=msg;t.classList.toggle('warn',error);
 noticeTimer=setTimeout(()=>t.hidden=true,4000)
}
function textArt(l){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 const font='bold 160px "'+l.font+'"';ctx.font=font;
 const w=Math.ceil(ctx.measureText(l.words||' ').width)+50;
 const k=Math.min(2,4096/w);c.width=Math.ceil(w*k);c.height=Math.ceil(245*k);
 ctx.scale(k,k);ctx.font=font;ctx.lineJoin='round';ctx.textBaseline='middle';ctx.textAlign='center';
 if(l.stroke){ctx.strokeStyle=l.edge;ctx.lineWidth=l.stroke*2;ctx.strokeText(l.words,w/2,128)}
 ctx.fillStyle=l.ink;ctx.fillText(l.words,w/2,128);
 return c
}
function textureFor(l){
 const key=l.asset||JSON.stringify([l.words,l.font,l.ink,l.edge,l.stroke]);
 if(textures.has(key)){
  const hit=textures.get(key);textures.delete(key);textures.set(key,hit);return hit
 }
 const img=l.asset?assets.get(l.asset).image:textArt(l);
 const tex=texture();
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
 const entry={tex,aspect:img.width/img.height};textures.set(key,entry);
 if(textures.size>16){
  const id=textures.keys().next().value;gl.deleteTexture(textures.get(id).tex);textures.delete(id)
 }
 return entry
}
function references(d){
 const ids=new Set();
 for(const page of [d.shared,...Object.values(d.custom)])for(const l of page.layers)if(l.asset)ids.add(l.asset);
 return ids
}
function prune(){
 const ids=references(design);
 for(const h of [...past,...future])for(const id of references(h.d))ids.add(id);
 for(const [id,v] of assets)if(!ids.has(id)){
  v.image.close?.();assets.delete(id);
  if(textures.has(id)){gl.deleteTexture(textures.get(id).tex);textures.delete(id)}
 }
}
function snapshot(){return {d:structuredClone(design),active,vehicle:index,name:$('name').value}}
function remember(){
 past.push(snapshot());if(past.length>40)past.shift();future.length=0;historyUI()
}
function historyUI(){$('undo').disabled=!past.length;$('redo').disabled=!future.length}
function restore(from,to){
 if(lock||reading||!from.length)return;
 to.push(snapshot());const h=from.pop();design=h.d;active=h.active;$('name').value=h.name;
 if(index!==h.vehicle){$('source').value='all';select(h.vehicle)}else syncEditor();
 historyUI()
}
function change(fn){if(lock||reading)return;remember();fn();syncEditor();prune()}
function redraw(){
 if(queued)return;queued=true;
 requestAnimationFrame(()=>{queued=false;refresh()})
}
function numberUI(id){
 const val=current()[id];$(id).value=val;$(id+'Num').value=val
}
function placeControls(){
 for(const [id,[label,min,max]] of Object.entries(fields)){
  const row=document.createElement('label');row.className='adjust';
  row.innerHTML='<span>'+label+'</span><input type=number id="'+id+'Num" aria-label="'+label+' value" min="'+min+'" max="'+max+'"><small>'+(id==='rotation'?'°':'%')+'</small><input type=range id="'+id+'" min="'+min+'" max="'+max+'" aria-label="'+label+'">';
  ($(id==='width'||id==='height'||opposite[id]?'extra':'sliders')).append(row);
  for(const input of [$(id),$(id+'Num')]){
   input.oninput=()=>{
    if(!current()||!input.value)return;
    const upper=opposite[id]?99-current()[opposite[id]]:max;
    current()[id]=Math.max(min,Math.min(upper,Math.round(+input.value)));
    if(input.type==='range')numberUI(id);else $(id).value=current()[id];
    redraw()
   };
   input.onchange=()=>{if(current())numberUI(id)}
  }
 }
}
function list(){
 const box=$('stack');box.replaceChildren();
 stack().forEach((l,i)=>{
  const row=document.createElement('div');row.className='layer'+(i===active?' chosen':'')+(l.hidden?' muted':'');
  const add=(text,title,fn,disabled=false)=>{
   const button=document.createElement('button');button.textContent=text;button.title=title;button.setAttribute('aria-label',title);
   button.disabled=disabled;button.onclick=fn;row.append(button);return button
  };
  const name=l.asset?l.name:l.words||'Text';
  const b=add(name,name,()=>{active=i;syncEditor()});b.className='pick';
  if(l.asset){const img=document.createElement('img');img.src=assets.get(l.asset).url;b.prepend(img)}
  else b.prepend('T  ');
  add(l.hidden?'○':'●',l.hidden?'Show layer':'Hide layer',()=>change(()=>l.hidden=!l.hidden));
  for(const n of [1,-1])add(n===1?'↑':'↓',n===1?'Move up':'Move down',()=>change(()=>{
   const layers=stack();layers.splice(i,1);layers.splice(i+n,0,l);active=i+n
  }),!stack()[i+n]);
  box.prepend(row)
 });
 $('layerCount').textContent=stack().length+' / '+LIMIT;
}
function syncEditor(){
 const local=layout()!==design.shared;
 $('custom').textContent=local?'Use fleet layout':'Customize this vehicle';
 $('scopeInfo').textContent=local?'Editing this configuration only.':'Editing the shared fleet layout.';
 $('base').value=layout().base;
 active=Math.min(Math.max(active,0),Math.max(0,stack().length-1));
 const l=current();list();historyUI();
 $('editor').hidden=!l;$('empty').hidden=!!l;
 $('current').textContent=l?(l.asset?l.name:l.words||'Text'):'Base paint';
 $('drop').disabled=$('addText').disabled=$('duplicate').disabled=stack().length>=LIMIT;
 $('move').disabled=!l;
 if(l){
  for(const id in fields)numberUI(id);
  $('mode').selectedIndex=l.mode;$('face').selectedIndex=l.face;
  $('lettering').hidden=!!l.asset;
  if(!l.asset)for(const id of ['words','font','ink','edge','stroke'])$(id).value=l[id];
  for(const id of ['flipX','flipY'])$(id).classList.toggle('on',l[id]);
  $('hint').textContent=['Stretches to each panel.','Wraps around the sides and ends.','Tiles a repeating pattern.','Reverses one side, including letters.','Shows the whole image.','Covers the panel and crops excess.'][l.mode]
 }else setMove(false);
 redraw()
}
function sampleLayout(){
 if(!assets.has('sample')){
  const image=sample();assets.set('sample',{image,url:image.toDataURL()})
 }
 return {base:'#123044',layers:[{...defaults,asset:'sample',name:'High Desert'}]}
}
function appendLayer(data){
 const layers=stack();
 if(layers.length===1&&layers[0].asset==='sample')layers.pop();
 if(layers.length>=LIMIT)throw Error('Up to 10 layers per layout.');
 const sticker=layers.length||!data.asset;
 layers.push({...defaults,...(sticker?{mode:4,scale:40,face:viewSide}:{}),...data});
 active=layers.length-1;
 if(!active&&$('name').value==='High Desert')$('name').value=(data.name?.replace(/\.[^.]+$/,'')||'Custom Wrap').slice(0,45)
}
async function readImage(url){
 if(!/^data:image\/(png|jpeg|webp);base64,/.test(url))throw Error('Use PNG, JPG or WebP images.');
 const blob=await (await fetch(url)).blob();
 const sig=String.fromCharCode(...new Uint8Array(await blob.slice(0,12).arrayBuffer()));
 if(!(sig.startsWith('\x89PNG')||sig.startsWith('\xff\xd8')||sig.slice(8)==='WEBP'))throw Error('Use PNG, JPG or WebP images.');
 const image=await createImageBitmap(blob);
 if(Math.max(image.width,image.height)>gl.getParameter(gl.MAX_TEXTURE_SIZE)||image.width*image.height>33554432){image.close();throw Error('Choose a smaller image (up to 32 megapixels).')}
 return {url,image}
}
function fileURL(file){
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(file)})
}
async function upload(files){
 if(!files.length||lock||reading)return;
 const room=LIMIT-stack().length+Number(stack().length===1&&current().asset==='sample');
 if(files.length>room)return notify('Up to 10 layers per layout.',true);
 reading=true;
 try{
  const loaded=[];
  for(const file of files){
   if(file.size>32*1024*1024)throw Error('Choose images under 32 MB.');
   const id='img'+(++assetId);assets.set(id,await readImage(await fileURL(file)));
   loaded.push({asset:id,name:file.name})
  }
  remember();for(const l of loaded)appendLayer(l);
  syncEditor();setMove(true);notify('Drag to position the selected layer.')
 }catch(e){notify(e.message,true)}finally{reading=false;prune()}
}
function saveProject(){
 if(lock||reading)return;
 const images=[...references(design)].map(id=>[id,assets.get(id).url]);
 const data={version:1,active,title:$('name').value,model:unit(),design,images};
 download(new Blob([JSON.stringify(data)],{type:'application/json'}),jobTitle()+'.fleet');
 notify('Project downloaded. Open the .fleet file to keep editing.')
}
async function openProject(file){
 if(!file||reading||lock)return;
 reading=true;
 try{
  const check=ok=>{if(!ok)throw Error('Choose a valid Fleet Designer project.')};
  const data=JSON.parse(await file.text());check(data.version===1&&Array.isArray(data.images));
  const ids=new Map();
  for(const [old,url] of data.images){
   check(typeof old==='string'&&typeof url==='string');
   const key='img'+(++assetId);assets.set(key,await readImage(url));ids.set(old,key)
  }
  const color=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
  function page(p){
   check(color(p.base)&&Array.isArray(p.layers)&&p.layers.length<=LIMIT);
   return {base:p.base,layers:p.layers.map(l=>{
    const layer={};
    for(const key in defaults){
     const val=l[key],range=fields[key];
     if(typeof defaults[key]==='boolean')check(typeof val==='boolean');
     else check(Number.isFinite(val)&&val>=(range?.[1]??0)&&val<=(range?.[2]??(key==='face'?6:5)));
     layer[key]=val
    }
    if(l.asset){check(ids.has(l.asset)&&typeof l.name==='string');layer.asset=ids.get(l.asset);layer.name=l.name.slice(0,255)}
    else{
     check(typeof l.words==='string'&&l.words.length<=96&&[...$('font').options].some(o=>o.value===l.font)&&color(l.ink)&&color(l.edge)&&Number.isFinite(l.stroke)&&l.stroke>=0&&l.stroke<=16);
     for(const key of ['words','font','ink','edge','stroke'])layer[key]=l[key]
    }
    return layer
   })}
  }
  const next={shared:page(data.design.shared),custom:Object.fromEntries(Object.entries(data.design.custom).map(([key,value])=>[key,page(value)]))};
  remember();design=next;$('name').value=String(data.title||'Custom Wrap').slice(0,45);
  $('source').value='all';active=Number.isInteger(data.active)?data.active:0;setMove(false);
  const i=fleet.findIndex(m=>m.unit===data.model);reading=false;await select(i<0?index:i);notify('Project opened.')
 }catch(e){notify(e.message,true)}finally{reading=false;prune()}
}
function angle(label,a,b){
 viewSide=['3D','Left','Right','Front','Rear','Roof'].indexOf(label);
 yaw=a;pitch=b;zoom=1;
 for(const el of $('angles').children)el.classList.toggle('on',el.textContent===label);
 render()
}
function setMove(on){
 moving=on&&!!current();$('move').classList.toggle('on',moving);$('orbit').classList.toggle('on',!moving);
 canvas.style.cursor=moving?'move':'grab';
 $('gesture').textContent=moving?'Left-drag to move · Right-drag to orbit · Scroll to zoom':'Drag to orbit · Scroll to zoom · Double-click to reset'
}
function gestures(){
 let drag;
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  if(!scene||lock||reading||(e.button!==0&&e.button!==2))return;
  canvas.setPointerCapture(e.pointerId);
  const l=moving&&e.button===0?current():null;
  drag={l,x:e.clientX,y:e.clientY,a:yaw,b:pitch,left:l?.x,top:l?.y};
  if(l){remember();dragging=true}
 };
 canvas.onpointermove=e=>{
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,l=drag.l;
  if(!l){
   yaw=drag.a-dx*.009;pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,drag.b+dy*.009));
   viewSide=0;for(const el of $('angles').children)el.classList.remove('on');render();return
  }
  const [w,h,d]=width(scene.paint);
  const roof=viewSide===5||(!viewSide&&l.face===5);
  const side=viewSide?viewSide<=2:(l.face?l.face<=2||l.face===6:Math.abs(Math.sin(yaw))>Math.abs(Math.cos(yaw)));
  const pano=l.mode===1&&!roof;
  const scaleX=pano?2*(w+d):roof||!side?w:d;
  const sign=!roof&&(pano||l.mode===3)&&(side?Math.sin(yaw)>0:Math.cos(yaw)<0)?-1:1;
  const clamp=n=>Math.min(150,Math.max(-150,Math.round(n*10)/10));
  l.x=clamp(drag.left+sign*dx*100/(pixelsPerMeter*scaleX));
  l.y=clamp(drag.top+dy*100/(pixelsPerMeter*(roof?d:h)));
  numberUI('x');numberUI('y');redraw()
 };
 canvas.onlostpointercapture=()=>{drag=null;dragging=false;redraw()}
}
function initEditor(){
 design={shared:sampleLayout(),custom:{}};
 placeControls();gestures();
 $('drop').onclick=()=>$('file').click();
 $('file').onchange=e=>{upload([...e.target.files]);e.target.value=''};
 document.ondragover=e=>{e.preventDefault();document.body.classList.add('drag')};
 document.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('drag')};
 document.ondrop=e=>{
  e.preventDefault();document.body.classList.remove('drag');
  if(document.querySelector('dialog[open]'))return;
  const files=[...e.dataTransfer.files];
  if(files.length===1&&/\.fleet$/i.test(files[0].name))openProject(files[0]);else upload(files)
 };
 $('addText').onclick=()=>{
  change(()=>appendLayer({words:'Your text',font:'Arial Black',ink:'#ffffff',edge:'#101923',stroke:3}));
  setMove(true);$('words').select()
 };
 $('remove').onclick=()=>change(()=>stack().splice(active,1));
 $('duplicate').onclick=()=>change(()=>{const l={...current()};l.y=Math.min(150,l.y+6);stack().splice(++active,0,l)});
 $('sample').onclick=()=>change(()=>{Object.assign(layout(),sampleLayout());active=0});
 $('custom').onclick=()=>change(()=>{
  if(layout()===design.shared)design.custom[unit()]=structuredClone(design.shared);
  else delete design.custom[unit()]
 });
 for(const id of ['mode','face'])$(id).onchange=()=>change(()=>{
  current()[id]=$(id).selectedIndex;
  if(id==='face'&&current().face){
   const side=current().face===6?1:current().face;
   $('angles').children[side].click()
  }
 });
 for(const id of ['flipX','flipY'])$(id).onclick=()=>change(()=>current()[id]=!current()[id]);
 $('reset').onclick=()=>change(()=>{const l=current();Object.assign(l,defaults,{mode:l.mode,face:l.face,hidden:l.hidden})});
 for(const id of ['words','ink','edge','font','stroke','base'])$(id).oninput=()=>{
  if(id==='base')layout().base=$(id).value;
  else current()[id]=id==='stroke'?+$(id).value:$(id).value;
  if(id==='words'){$('current').textContent=current().words||'Text';list()}
  redraw()
 };
 for(const el of document.querySelectorAll('#props input,#base')){
  el.addEventListener('pointerdown',()=>{if(el.type==='range'){remember();dragging=true}});
  el.addEventListener('lostpointercapture',()=>{if(el.type==='range'){dragging=false;redraw()}});
  el.addEventListener('focus',()=>{if(el.type!=='range')remember()});
  el.addEventListener('keydown',e=>{if(el.type==='range'&&!e.repeat&&e.key.startsWith('Arrow'))remember()})
 }
 $('font').onfocus=()=>remember();
 $('undo').onclick=()=>restore(past,future);$('redo').onclick=()=>restore(future,past);
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.matches('input[type=text],input[type=number],#name'))return;
  if((e.ctrlKey||e.metaKey)&&['z','y','s'].includes(e.key.toLowerCase())){
   e.preventDefault();if(e.key.toLowerCase()==='s')saveProject();else $(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo').click()
  }
 });
 $('orbit').onclick=()=>setMove(false);$('move').onclick=()=>setMove(true);
 $('open').onclick=()=>$('project').click();$('project').onchange=e=>{openProject(e.target.files[0]);e.target.value=''};
 $('projectSave').onclick=saveProject;
 $('export').onclick=()=>{exportOptions();$('exportPanel').showModal()};
 $('closeExport').onclick=()=>$('exportPanel').close()
}
