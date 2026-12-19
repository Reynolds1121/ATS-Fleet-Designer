from library import *
import functools,hashlib,library,posixpath
rebuild=False
namespace=''
out=Path("Garage");out.mkdir(exist_ok=True)
def token(x):
 s=''
 while x:s+=' 0123456789abcdefghijklmnopqrstuvwxyz_'[x%38];x//=38
 return s
def unpack(fmt,r,o):return struct.unpack_from('<'+fmt,r,o)
def one(fmt,r,o):return unpack(fmt,r,o)[0]
def attr(text,name,default=''):
 m=re.search(r'(?m)^\s*'+name+r'\s*:\s*"?([^"\s#]+)',text)
 return m.group(1) if m else default
def txt(p,depth=0):
 raw=get(p).decode('utf-8-sig','replace')
 if namespace and '@include' in raw and depth<5:
  raw=re.sub(r'(?m)^\s*@include\s+"([^"]+)"',lambda m:txt(posixpath.normpath(posixpath.join(posixpath.dirname(p),m[1])),depth+1),raw)
 return raw
def discover():
 pack=[]
 for n in ['base','base_share','base_vehicle','def']:add(n)
 for t in ls('def/vehicle/trailer_owned'):
  if t.startswith('/'):pack.append(('trailer_owned',t[1:]))
 for f in sorted(root.glob('dlc*.scs')):
  if not re.match(r'dlc_(rt_|ford|dodge|kenworth_|peterbilt_|mack_|freightliner_|international_|westernstar_|volvo_v|lodeking)',f.stem):continue
  add(f.stem)
  if f.stem.startswith(('dlc_rt_','dlc_ford','dlc_dodge')):
   for v in ls('def/vehicle/car'):
    if v.startswith('/'):pack.append(('car',v[1:]))
   continue
  family='trailer_owned' if f.stem=='dlc_lodeking' else 'truck'
  for v in ls('def/vehicle/'+family):
   if v.startswith('/') and (family=='truck' or v.startswith('/lodeking.')): pack.append((family,v[1:]))
 return sorted(set(pack))
@functools.lru_cache(None)
def mesh(p,variant,look,alternate=False):
 t=get(p);r=get(p[:-3]+'pmg')
 if not t or r[:4]!=b'\x15gmP':return None
 h=words(t);pc=one('i',r,8)
 def find(i,n,name):
  return next((j for j in range(n) if token(one('Q',t,h[i]+8*j))==name),0)
 var=find(10,h[4],variant);style=find(9,h[2],look)
 start,loc,offset=unpack('iii',r,76)
 parts=[];locs={}
 for j in range(pc):
  if j<h[5]:
   a,b=unpack('ii',t,h[11]+8*j)
   visible=True
   for l in range(a,b):
    name,typ,off=unpack('Qii',t,h[13]+l*16)
    if token(name)=='visible' and not one('i',t,h[12]+var*h[7]+off):visible=False
   if not visible:continue
  _,cnt,first,lcnt,lfirst=unpack('Qiiii',r,start+24*j)
  parts.extend(range(first,first+cnt))
  for l in range(lfirst,lfirst+lcnt):
   v,*xyz=unpack('Q8f',r,loc+44*l)
   locs[token(v)]=[round(f,5) for f in xyz]
 uid=hashlib.sha1((namespace+p+str(var)+'_'+str(style)+('_alt' if alternate else '')).encode()).hexdigest()[:14]
 cache=out/(uid+'.js')
 groups=[];raw=bytearray()
 for j in parts:
  o=offset+100*j
  ne,nv,mask,w,mat=unpack('iiIii',r,o)
  st,pos,no,uv,_,_,_,_,_,idx=unpack('10i',r,o+60)
  if ne<3 or nv<3 or st<12 or pos<0 or no<0:continue
  path=t[one('i',t,h[14]+4*(mat+h[1]*style)):].split(b'\0')[0].decode(errors='ignore')
  effect=get(path).split(b'{')[0].lower()
  if any(z in effect for z in [b'shadow',b'flare',b'fakeshadow',b'light.tex']):continue
  paint=b'truckpaint' in effect and w>0 and uv>=0
  kind=1 if paint else 2 if b'glass' in effect else 3 if b'chrome' in effect or b'env' in effect else 4 if b'lamp' in effect else 0
  if paint:
   channel=(mask>>4)&15
   if channel>=w:channel=0
   samples={unpack('2f',r,uv+st*i+channel*8) for i in range(min(nv,256))}
   if len(samples)<3 and nv<=256:paint=False;kind=0
  channel=(mask>>4)&15
  if alternate and ((mask>>8)&15)<w:channel=(mask>>8)&15
  if channel>=w:channel=0
  groups.append([kind,nv,ne,len(raw)])
  if rebuild or namespace or not cache.exists():
   for i in range(nv):
    a=unpack('3f',r,pos+st*i);b=unpack('3f',r,no+st*i)
    xy=unpack('2f',r,uv+st*i+channel*8) if paint else (0,0)
    raw.extend(struct.pack('<3h3bB2H',*[max(-32767,min(32767,round(x*1000))) for x in a],*[max(-127,min(127,round(x*127))) for x in b],0,*[round(min(1,max(0,x))*65535) for x in xy]))
   raw+=r[idx:idx+ne*2]
 if rebuild or namespace or not cache.exists():
  cache.write_text('loadPart("'+uid+'",'+json.dumps(groups)+',"'+base64.b64encode(zlib.compress(raw,2)).decode()+'")')
 return uid,locs,any(a[0]==1 for a in groups),unpack('6f',r,48)
def readmodel(s,alternate=False):
 p=attr(s,'model') or attr(s,'exterior_model') or attr(s,'detail_model')
 if p:return mesh(p,attr(s,'variant','default'),attr(s,'look','default'),alternate)
def defaults(*items):
 d={}
 for s in items:
  for p in re.findall(r'(?m)^\s*defaults\[\]:\s*"([^"]+\.sii)"',s):d[p.split('/')[-2]]=p
 return d
def options(p):
 return [p+'/'+i for i in ls(p) if i.endswith('.sii')]
def unit(s):
 a=re.search(r'_data\s*:\s*([\w.]+)',s)
 return a[1] if a else ''
def needs_alt(model):
 p=attr(model,'model') or attr(model,'exterior_model')
 if not p:return False
 r=get(p[:-3]+'pmg');t=get(p)
 if r[:4]!=b'\x15gmP' or not t:return False
 h=words(t);out=0;total=0
 for j in range(one('i',r,4)):
  o=one('i',r,84)+100*j
  ne,nv,mask,w,mat=unpack('iiIii',r,o)
  primary=(mask>>4)&15;alt=(mask>>8)&15
  if alt==primary or max(primary,alt)>=w or nv<12:continue
  st,pos,no,uv=unpack('4i',r,o+60)
  if uv<0:continue
  path=t[one('i',t,h[14]+4*mat):].split(b'\0')[0].decode(errors='ignore')
  if b'truckpaint' not in get(path).split(b'{')[0].lower():continue
  for i in range(0,nv,max(1,nv//1024)):
   a,b=[all(-.002<=s<=1.002 for s in unpack('2f',r,uv+st*i+k*8)) for k in (primary,alt)]
   out+=int(b)-int(a);total+=1
 return total>0 and out/total>.25
def create(family,v):
 truck=family!='trailer_owned';folder='def/vehicle/'+family+'/'+v;part='cabin' if truck else 'body'
 data=txt(folder+'/data.sii');ch=options(folder+'/chassis')
 paints=options(folder+'/paint_job')
 overrides=set()
 for src in options(folder+'/paint_job/accessory')+([folder+'/paint_job/accessory/academy.sii'] if v=='scs.box' else []):
  overrides.update(re.findall('acc_list\\[\\]:\\s*"([^"]+)"',txt(src)))
 for path in options(folder+'/'+part):
  body=txt(path);u=unit(body)
  if not u:continue
  alternate=needs_alt(body)
  model=readmodel(body,alternate)
  def score(f):
   s=txt(f);same=set(re.findall(r'\d+',path.split('/')[-1])) & set(re.findall(r'\d+',f.split('/')[-1]))
   return (int(u in s and 'conflict_with[]: "'+u+'"' not in s and 'suitable_for' in s),len(same)*2+int(bool(re.search(r'(?<![0-9])(?:20|22|28|30|32|36|40|43|45|48|50|53)(?![0-9])',path.split('/')[-1]) and same & set(map(str,range(20,55)))))*8,int('dolly' not in f),-len(f))
  cpath=defaults(data,body).get('chassis') if truck else None
  if not cpath and ch:cpath=max(ch,key=score)
  chassis=txt(cpath) if cpath else '';cm=readmodel(chassis,alternate)
  if not model and not cm:print('empty',u);continue
  parts=[];hooks={};wheel=[]
  def put(m,ref='',tr=None,access=''):
   if not m:return
   if not tr:tr=[0,0,0,1,1,0,0,0]
   if m[2] and ref:
    group=ref if ref in overrides or (not truck and ref.startswith('body.')) else 'main'
   else:group=''
   parts.append([m[0],tr,group,ref])
   for label,pt in m[1].items():
    if label in hooks:continue
    hooks[label]=[pt[i]+tr[i] for i in range(3)]+pt[3:]
  put(cm,'chassis.'+unit(chassis).split('.')[0])
  put(model,part+'.'+u.split('.')[0],None if truck else hooks.get('body'))
  for i,axle in enumerate(re.findall(r'(?m)^\s*axle_model\[\]:\s*"([^"]+)"',chassis)):
   if 'axle_'+str(i) in hooks:put(mesh(axle,'default','default'),'',hooks['axle_'+str(i)])
  defs=defaults(data,chassis,body)
  if truck:
   for field in ('windows_model','wiper_model'):
    item=attr(body,field)
    if item:put(mesh(item,'default','default'))
   if 'interior' in defs:
    extra=defaults(txt(defs['interior']))
    if 'roof_window' in extra:defs.setdefault('roof_window',extra['roof_window'])
  for name,p in defs.items():
   if name not in hooks or '/accessory/' not in p:continue
   if name in ['steering_w','trlr_cables','cabflares','f_light_chs','codrv_plate','drv_plate']:continue
   s=txt(p);m=readmodel(s,alternate)
   put(m,name+'.'+unit(s).split('.')[0],hooks[name])
  fallback=dict(re.findall(r'fallback\[\]:\s*"(\w+)\|([^"]+)"',data))
  for label,pt in list(hooks.items()):
   if re.fullmatch(r'wheel_[pqx]_\d+(_\d+)?',label):
    prefix=label[6];wheel.append(pt)
    def wheel_path(k):return defs.get(k,'/def/vehicle/'+k+'/'+fallback.get(k,'default.sii'))
    disc=txt(wheel_path(prefix+'_disc'))
    tire=txt(defaults(disc).get(prefix+'_tire',wheel_path(prefix+'_tire')))
    for raw,ref in [(disc,'rim'),(tire,'tire')]:
     m=readmodel(raw)
     if m:parts.append([m[0],pt,'',ref])
    continue
   if not re.fullmatch('wheel_[frd]_\\d+(_\\d+)?',label):continue
   front=label.startswith('wheel_f')
   if any(math.dist(pt[:3],w[:3])<0.25 for w in wheel):continue
   wheel.append(pt)
   for a in (['f_tire/1','f_disc/front_disc_01'] if front else ['r_tire/1','r_disc/rear_disc_01']):
    m=readmodel(txt('def/vehicle/'+a+'.sii'))
    if m:parts.append([m[0],pt,'','tire' if 'tire' in a else 'rim'])
  if not parts:continue
  name=attr(body,'name').strip('@').replace('carbody_','').replace('cabin_','').replace('body_','')
  yield dict(alternate=alternate,truck=truck,car=family=="car",family=family,brand=v,unit=u,variant=path.split('/')[-1][:-4],name=name,parts=parts,wheels=len(wheel),mask=bool(paints),chassis=unit(chassis))
def generate(sources=None):
 models=[]
 for family,v in discover():
  item=list(create(family,v))
  print(v,len(item),sum(any(p[2] for p in m['parts']) for m in item),[m['variant'] for m in item if m['wheels']<2][:3],flush=True)
  models+=item
 if not models:raise RuntimeError('No supported ATS vehicles found. Check your game installation.')
 import mods
 rows,report=mods.mod_rows(sys.modules[__name__],sources if sources is not None else mods.installed(root),models)
 models+=rows
 Path('scan.js').write_text('const scanInfo='+json.dumps([len(sources or []),report])+';')
 print('Mod configurations',len(rows))
 Path('catalog.js').write_text('const fleet='+json.dumps(models,separators=(',',':'))+';')
 print(len(models),mesh.cache_info())


if __name__=='__main__':
 from launcher import find_game
 import library
 root=library.root=find_game()
 rebuild=True
 generate()
