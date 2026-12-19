'use strict';
const supported=fleet.filter(m=>m.parts.some(p=>p[2]));
// Opaque DXT1. Choose endpoints on the widest channel and project each pixel onto their axis.
function compressDDS(raw){
 const header=new Uint32Array(raw.buffer,0,32),size=header[3];
 let length=128;
 for(let n=size;n;n>>=1)length+=8*Math.ceil(n/4)**2;
 const out=new Uint8Array(length),h=new Uint32Array(out.buffer,0,32),words=new Uint32Array(out.buffer);
 h.set(header);h[2]=0xa1007;h[5]=size*size/2;h.set([32,4,0x31545844,0,0,0,0,0],19);
 const rgb565=i=>((raw[i+2]>>3)<<11)|((raw[i+1]>>2)<<5)|(raw[i]>>3);
 const pts=new Int32Array(16);
 let start=128,j=32;
 for(let n=size;n;n>>=1){
 for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){
 let range=-1,lo=0,hi=0;
 for(let k=0;k<16;k++)pts[k]=start+4*(Math.min(n-1,y+(k>>2))*n+Math.min(n-1,x+(k&3)));
 for(let c=0;c<3;c++){
 let a=pts[0],b=a;
 for(let k=1;k<16;k++){
 let t=pts[k];if(raw[t+c]<raw[a+c])a=t;if(raw[t+c]>raw[b+c])b=t
 }
 let r=raw[b+c]-raw[a+c];if(r>range){range=r;lo=a;hi=b}
 }
 let first=rgb565(hi),second=rgb565(lo);
 if(first<second){let swap=first;first=second;second=swap;swap=lo;lo=hi;hi=swap}
 words[j++]=first|(second<<16);
 let bits=0;
 if(first!==second){
 const b=raw[lo],g=raw[lo+1],r=raw[lo+2],db=raw[hi]-b,dg=raw[hi+1]-g,dr=raw[hi+2]-r;
 const scale=6/(db*db+dg*dg+dr*dr);
 for(let k=0;k<16;k++){
 const t=pts[k],v=((raw[t]-b)*db+(raw[t+1]-g)*dg+(raw[t+2]-r)*dr)*scale;
 bits|=(v<1?1:v<3?3:v<5?2:0)<<(k*2)
 }}
 words[j++]=bits
 }
 start+=4*n*n
 }
 return out
}
async function fleetZip(title,size,writer,progress,stop){
 const directory=[],chunks=[],seen=new Set();let pos=0,dirSize=0;
 async function send(blob){if(writer)await writer.write(blob);else chunks.push(blob)}
 async function add(path,data){
 if(seen.has(path))throw Error('Duplicate package entry '+path);
 seen.add(path);
 if(typeof data==='string')data=bytes(data);
 const name=bytes(path),h=new DataView(new ArrayBuffer(30));
 let payload=data,method=0;
 if(data.length>4096&&typeof CompressionStream!=='undefined'){
 const zipped=await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).blob();
 if(zipped.size<data.length){payload=zipped;method=8}
 }
 const len=payload.size??payload.length;
 h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(8,method,true);h.setUint16(12,0x5821,true);
 h.setUint32(14,crc(data),true);h.setUint32(18,len,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);
 const d=new DataView(new ArrayBuffer(46));d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);
 new Uint8Array(d.buffer,6,26).set(new Uint8Array(h.buffer,4));d.setUint32(42,pos,true);
 await send(new Blob([h,name,payload]));directory.push(d,name);pos+=30+name.length+len;dirSize+=46+name.length
 }
 for(const [path,data] of metadata(title+' - Full Fleet',supported.length+' truck and trailer configurations'))await add(path,data);
 let done=0;
 for(const m of supported){
 stop();progress(++done,m);
 await new Promise(r=>setTimeout(r,0));
 const parts=await Promise.all(m.parts.map(p=>load(p[0])));
 build(m,parts);
 for(const [path,data] of vehicleFiles(size,title,true)){
 stop();await add(path,data)
 }
 }
 stop();
 const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,seen.size,true);end.setUint16(10,seen.size,true);end.setUint32(12,dirSize,true);end.setUint32(16,pos,true);
 await send(new Blob([...directory,end]));
 if(writer)await writer.close();else return new Blob(chunks,{type:'application/octet-stream'})
}
function download(blob,filename){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function exportOptions(){
 const all=$('scope').value==='fleet',paint=!!scene?.layers.length;
 $('save').disabled=lock||scene?.model!==fleet[index]||(!all&&!paint);
 $('save').textContent=all?'Export fleet .scs':'Download .scs ↓';
 $('note').className=paint?'':'warn';
 $('note').textContent=(paint?'':'This configuration is view only. ')+(all?'One mod for '+supported.length+' configurations. Uses your current layout on every paintable model.':'Selected configuration only.');
 $('res').options[2].disabled=all;
 if(all&&$('res').value==='4096')$('res').value='2048'
}
async function saveDesign(){
 if(lock||$('save').disabled)return;
 const all=$('scope').value==='fleet',size=+$('res').value,title=jobTitle();
 let writer,cancel=false,result='',started=false;
 const original=index,oldZoom=zoom;
 lock=true;
 const panel=$('packing');
 $('cancel').onclick=()=>{cancel=true;$('status').textContent='Stopping…'};
 panel.oncancel=e=>{e.preventDefault();$('cancel').click()};
 const stop=()=>{if(cancel)throw new DOMException('Cancelled','AbortError')};
 try{
 $('save').disabled=true;
 if(!all){const {blob,filename}=pack(size);download(blob,filename);result='Download requested.';return}
 const filename=title.replace(/[^A-Za-z0-9_-]+/g,'_')+'_Fleet.scs';
 if(window.showSaveFilePicker){
 const file=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'ATS mod',accept:{'application/octet-stream':['.scs']}}]});
 writer=await file.createWritable()
 }
 panel.showModal();started=true;
 $('progress').max=supported.length;
 const blob=await fleetZip(title,size,writer,(i,m)=>{
 $('status').textContent=i+' / '+supported.length+' · '+pretty(m.brand)+' · '+pretty(m.variant);
 $('progress').value=i-1
 },stop);
 if(blob)download(blob,filename);
 result=blob?'Fleet download requested.':'Fleet saved. Open How to install for the next step.'
 }catch(e){if(writer)await writer.abort().catch(()=>{});result=e.name==='AbortError'?'Export cancelled.':e.message}
 finally{
 if(started){panel.close();lock=false;await select(original);zoom=oldZoom;render()}
 lock=false;exportOptions();$('message').textContent=result
 }
}
