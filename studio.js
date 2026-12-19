'use strict';
const names={'ford.bronco_24':'Ford Bronco 2024','ford.f150_23':'Ford F-150 2023','ford.mustang_67':'Ford Mustang 1967','ford.victoria_06':'Ford Crown Victoria 2006','dodge.challengr_23':'Dodge Challenger SRT 2023','dodge.charger_70':'Dodge Charger 1970','dodge.vipergts_02':'Dodge Viper GTS 2002','ram.1500_25':'Ram 1500 2025'};
const pretty=s=>names[s]||s.replace(/^scs\./,'').replace('intnational','international').replace('westernstar','western star').replace('lodeking','lode king').replace('cascadia20','cascadia 20').replace('vnl20','vnl 20').replace(/[_\.]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase()).replace('Vnl','VNL').replace('Vnr E','VNR Electric').replace('Lonestar','LoneStar').replace('Bril ','Brilliance ').replace('Renow ','Renown ').replace('Dryvan','Dry Van').replace('Dropdeck','Drop Deck').replace('Fueltank','Fuel Tank').replace('Bottomdumper','Bottom Dumper').replace('Chemtank','Chemical Tank').replace('Foodtank','Food Tank').replace('Gastank','Gas Tank').replace('Grainhopper','Grain Hopper').replace('Drybulk','Dry Bulk').replace('Chipvan','Chip Van');
let index=0,serial=0,queued=false,lock=false;
const show=e=>{$('message').textContent=e.message||e;console.error(e)};
const caption=m=>m.car?pretty(m.name||m.variant):pretty(m.name||m.variant)+(m.name&&m.name!==m.variant?' · '+pretty(m.variant):'');
const vehicleType=m=>m.car?'cars':m.truck?'trucks':'trailers';
const available=m=>$('source').value==='all'||!!m.source===($('source').value==='mods');
const group=m=>vehicleType(m)===vehicleType(fleet[index])&&available(m);
function scanUI(){
 const custom=fleet.filter(m=>m.source);
 $('sourceRow').hidden=!custom.length;
 const [n,report]=typeof scanInfo==='undefined'?[0,[]]:scanInfo;
 $('stats').textContent=fleet.length+' configurations · '+supported.length+' paintable · '+custom.length+' modded. Checked '+n+' local and Workshop packages.';
 for(const [key,label] of [['trucks','Truck cabs'],['cars','Cars & pickups'],['trailers','Trailer bodies']]){
  const el=document.createElement('p');
  el.textContent=label+' · '+supported.filter(m=>vehicleType(m)===key).length+' of '+fleet.filter(m=>vehicleType(m)===key).length+' paintable';
  $('reports').append(el)
 }
 for(const [name,note] of report){
  const el=document.createElement('p');el.textContent=name+' · '+note;$('reports').append(el)
 }
 $('scan').onclick=()=>$('info').showModal();
 for(const t of ['cars','trucks','trailers'])$(t).onclick=()=>{
  const a=fleet.filter(o=>vehicleType(o)===t&&available(o));
  const first=a.find(o=>o.unit==='dryvan_53.scs.box.body')||a.find(o=>o.parts.some(p=>p[2]))||a[0];
  if(first)select(fleet.indexOf(first))
 };
 $('source').onchange=()=>{
  const target=fleet.find(group)||fleet.find(available);
  if(target)select(fleet.indexOf(target))
 }
}
async function select(i){
 if(lock)return;
 index=(i+fleet.length)%fleet.length;const m=fleet[index],id=++serial;
 canvas.style.visibility='hidden';$('busy').textContent='Loading model…';$('save').disabled=true;$('message').textContent='';
 for(const t of ['cars','trucks','trailers']){
  $(t).classList.toggle('on',vehicleType(m)===t);
  $(t).disabled=!fleet.some(o=>vehicleType(o)===t&&available(o))
 }
 const list=fleet.filter(group);
 $('brand').replaceChildren(...[...new Set(list.map(o=>o.brand))].map(k=>new Option(pretty(k),k,false,k===m.brand)));
 $('trim').replaceChildren(...list.filter(o=>o.brand===m.brand).map(o=>new Option(caption(o)+(o.parts.some(p=>p[2])?"":" (view only)"),fleet.indexOf(o),false,o===m)));
 $('count').textContent=(list.indexOf(m)+1)+' / '+list.length;
 $('type').textContent=(m.source?'MOD   /   ':'')+(m.car?'CAR':m.truck?'TRUCK   /   CAB':'TRAILER   /   BODY');$('title').textContent=pretty(m.brand);$('subtitle').textContent=caption(m);
 try{
 let parts=await Promise.all(m.parts.map(p=>load(p[0])));
 if(id!==serial)return;
 build(m,parts);zoom=1;refresh();
 canvas.style.visibility='';$('busy').textContent='';exportOptions()
 }catch(e){if(id===serial){$('busy').textContent='Model unavailable';show(e)}}
}
function art(img,label,name){
 setArt(img);const ctx=$('thumb').getContext('2d');ctx.fillStyle='#192b3e';ctx.fillRect(0,0,340,166);
 const k=Math.min(340/img.width,166/img.height);ctx.drawImage(img,(340-img.width*k)/2,(166-img.height*k)/2,img.width*k,img.height*k);
 $('name').value=name.slice(0,45);$('artname').textContent=label;$('message').textContent='';refresh()
}
function sample(){
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const t=c.getContext('2d');
 t.fillStyle='#112638';t.fillRect(0,0,2048,1024);
 t.fillStyle='#ffb248';t.beginPath();t.arc(1340,405,290,0,Math.PI*2);t.fill();
 for(let j=0;j<3;j++){t.fillStyle=['#ff7952','#bc3850','#1b4550'][j];t.beginPath();t.moveTo(0,1024);
 for(let i=-1;i<=15;i++)t.lineTo(i*160,435+142*j+Math.sin(i*4+j)*129-100*Math.cos(i*.94));
 t.lineTo(2048,1024);t.fill()}
 for(let j=0;j<3;j++){t.strokeStyle=['#ffb248','#ff7952','#e23d4a'][j];t.lineWidth=50;t.beginPath();t.moveTo(0,560+j*52);t.lineTo(655,560+j*52);t.lineTo(1190,190+j*52);t.lineTo(2048,190+j*52);t.stroke()}
 art(c,'Sample design · High Desert','High Desert')
}
async function upload(f){
 if(!f||lock)return;
 try{
 if(!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('Choose a PNG, JPG or WebP image.');
 const img=await createImageBitmap(f);
 try{if(Math.max(img.width,img.height)>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('Image exceeds your GPU texture limit. Try a smaller file.');
 if(!lock)art(img,f.name+' · '+img.width+' × '+img.height,f.name.replace(/\.[^.]+$/,''))}finally{img.close()}
 }catch(e){show(e)}
}
function controls(){
 for(let [id,r] of [['sz','scale'],['hx','x'],['vy','y']])$(id).textContent=$(r).value+'%';
 $('hint').textContent=['Fills each face, stretching the artwork.','Runs one continuous image around the sides and ends.','Tiles artwork at a consistent physical scale.','Flips one side, including any lettering.','Keeps the whole design visible over base paint.','Keeps proportions and crops edges to fit.'][$('mode').selectedIndex];
 if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
}
function home(){yaw=-2.15;pitch=.21;zoom=1;render()}
function start(){
 setup();sample();controls();
 $('brand').onchange=()=>select(fleet.findIndex(o=>group(o)&&o.brand===$('brand').value));$('trim').onchange=()=>select(+$('trim').value);
 scanUI();
 function cycle(n){let j=index;do j=(j+n+fleet.length)%fleet.length;while(!group(fleet[j]));select(j)}
 $('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1);
 $('drop').onclick=()=>$('file').click();$('file').onchange=e=>{upload(e.target.files[0]);e.target.value=''};
 document.ondragover=e=>{e.preventDefault();document.body.classList.add('drag')};
 document.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('drag')};
 document.ondrop=e=>{e.preventDefault();document.body.classList.remove('drag');upload(e.dataTransfer.files[0])};
 $('help').onclick=()=>document.querySelector('#instructions').showModal();
 $('sample').onclick=sample;
 for(let id of ['mode','x','y','scale','base'])$(id).oninput=controls;
 $('reset').onclick=()=>{$('x').value=$('y').value=0;$('scale').value=100;$('mode').selectedIndex=5;controls()};
 for(const [label,a,b] of [['3D',-2.15,.21],['Left',-Math.PI/2,0],['Right',Math.PI/2,0],['Front',Math.PI,0],['Rear',0,0],['Roof',Math.PI,Math.PI/2]]){
 let btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>{yaw=a;pitch=b;zoom=1;render()};$('angles').append(btn)}
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw-=e.movementX*.009;pitch=Math.max(-1.57,Math.min(1.57,pitch+e.movementY*.009));render()}};
 canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(5,Math.max(.4,zoom*Math.exp(-e.deltaY*.001)));render()};
 canvas.ondblclick=home;new ResizeObserver(render).observe(canvas);
 $('scope').onchange=exportOptions;
 $('save').onclick=saveDesign;
 let choice=fleet.findIndex(o=>o.unit===decodeURIComponent(location.hash.slice(1)));
 return select(choice<0?Math.max(0,fleet.findIndex(o=>o.brand==='kenworth.w900'&&o.variant==='s86')):choice)
}
let ready;
try{ready=start()}catch(e){$('busy').textContent=e.message;show(e)}


