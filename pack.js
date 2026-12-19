'use strict';
const bytes=s=>new TextEncoder().encode(s);
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i});
function crc(data){let c=-1;for(let j=0;j<data.length;j++)c=(c>>>8)^crcTable[(c^data[j])&255];return (c^-1)>>>0}
function zip(files){
 const entries=[],directory=[];let pos=0,len=0;
 for(let [path,data] of files){
 const name=bytes(path);if(typeof data==='string')data=bytes(data);
 const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(12,0x5821,true);
 h.setUint32(14,crc(data),true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);
 const d=new DataView(new ArrayBuffer(46));d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);
 new Uint8Array(d.buffer,6,26).set(new Uint8Array(h.buffer,4));d.setUint32(42,pos,true);
 entries.push(h,name,data);directory.push(d,name);pos+=30+name.length+data.length;len+=46+name.length
 }
 const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,len,true);end.setUint32(16,pos,true);
 return new Blob([...entries,...directory,end],{type:'application/octet-stream'})
}
function tobj(path){
 const str=bytes(path),data=new Uint8Array(48+str.length);
 data.set('010ab170000000000000000000000000000000000100000002000303030000000000000000010000'.match(/../g).map(c=>parseInt(c,16)));
 new DataView(data.buffer).setUint32(40,str.length,true);data.set(str,48);return data
}
function dds(surface,size){
 let count=Math.log2(size)+1,len=128;
 for(let n=size;n;n>>=1)len+=n*n*4;
 const raw=new Uint8Array(len),h=new Uint32Array(raw.buffer,0,32);
 h.set([0x20534444,124,0x2100f,size,size,size*4,0,count]);
 h.set([32,0x41,0,32,0xff0000,0xff00,0xff,0xff000000,0x401008],19);
 const target=texture();
 try{
 bake(surface,size,target);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 let cursor=128;
 for(let i=0,n=size;n;i++,n>>=1){
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,i);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Texture allocation failed. Try 2048.');
 const p=raw.subarray(cursor,cursor+n*n*4);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,p);
 for(let j=0;j<p.length;j+=4){const r=p[j];p[j]=p[j+2];p[j+2]=r}
 cursor+=p.length
 }
 if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Graphics export failed. Try 2048.');
 return raw
 }finally{gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteTexture(target)}
}
function jobTitle(){
 return $('name').value.replace(/[^a-zA-Z0-9 ._-]/g,'').trim()||'Custom Wrap';
}
function vehicleFiles(size,title,all=false){
 const m=scene.model;
 const id=(all?'ff':'fd')+crc(bytes(m.unit+'|'+title)).toString(16),family=m.family||(m.truck?'truck':'trailer_owned');
 const folder='def/vehicle/'+family+'/'+m.brand+'/paint_job/',root='vehicle/afd/'+id+'/';
 const files=[],over=[];let mask='';
 if(!scene.layers.length)throw Error('No paintable panels');
 scene.layers.forEach((s,i)=>{
 const path=root+'wrap'+i;
 files.push([path+'.dds',all?compressDDS(dds(s,size)):dds(s,size)],[path+'.tobj',tobj('/'+path+'.dds')]);
 if(!mask||s.id==='main')mask='/'+path+'.tobj';
 if(s.id!=='main')over.push('simple_paint_job_data : .ovr'+i+'\n{\n paint_job_mask: "/'+path+'.tobj"\n acc_list[]: "'+s.id+'"\n}')
 });
 if(over.length)files.push([folder+'accessory/'+id+'.sii','SiiNunit\n{\n'+over.join('\n')+'\n}\n']);
 files.push([folder+id+'.sii','SiiNunit\n{\naccessory_paint_job_data : '+id+'.'+m.brand+'.paint_job\n{\n name: "'+title+'"\n price: 100\n unlock: 0\n part_type: aftermarket\n stock: false\n airbrush: true\n'+(m.alternate?' alternate_uvset: true\n':'')+' base_color: (1, 1, 1)\n base_color_locked: true\n icon: "color_custom_icon"\n paint_job_mask: "'+mask+'"\n suitable_for[]: "'+m.unit+'"\n}\n}\n']);
 return files
}
function metadata(label,info){
 const files=[];
 files.push(['manifest.sii','SiiNunit\n{\nmod_package : .package_name\n{\n package_version: "1.0"\n display_name: "'+label+'"\n author: "ATS Fleet Designer"\n category[]: "paint_job"\n description_file: "description.txt"\n}\n}\n'],['description.txt',label+'\n'+info+'\n']);
 return files
}
function pack(size){
 const title=jobTitle(),m=scene.model,files=vehicleFiles(size,title);
 const label=title+' - '+m.brand+' '+m.variant;
 files.push(...metadata(label,'For '+m.unit));
 return {blob:zip(files),filename:label.replace(/[^a-zA-Z0-9_-]+/g,'_')+'.scs'}
}

