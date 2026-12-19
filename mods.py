"""Local ATS packages. Read vehicle data only. Never extract or run mod files."""
import os,re,sys,json,zipfile,winreg,hashlib,posixpath
from pathlib import Path
import library as lib
LIMIT=128*1024**2
def documents():
 try:
  with winreg.OpenKey(winreg.HKEY_CURRENT_USER,r'Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders') as k:
   return Path(os.path.expandvars(winreg.QueryValueEx(k,'Personal')[0]))
 except OSError:return Path.home()/'Documents'
def installed(game):
 home=documents()/'American Truck Simulator'
 workshop=game.parents[1]/'workshop/content/270880'
 version=''
 try:
  with (home/'game.log.txt').open('rb') as f:
   m=re.search(rb'(?:American Truck Simulator|init ver|game version)[^\r\n]{0,30}?(1\.\d+)\.',f.read(65536),re.I)
   if m:version=m[1].decode()
 except OSError:pass
 result=[]
 def eligible(p):return not p.is_symlink() and not p.is_junction() and (p.is_dir() or p.suffix.lower() in ('.scs','.zip'))
 if (home/'mod').is_dir():
  result.extend((p,'Local') for p in sorted((home/'mod').iterdir()) if eligible(p))
 if workshop.is_dir():
  for item in sorted(workshop.iterdir()):
   if not item.is_dir():continue
   try:
    with (item/'versions.sii').open('rb') as f:txt=f.read(262144).decode('utf8','replace')
    choices=[]
    for block in re.findall(r'package_version_info[^{]*\{([^}]+)',txt):
     name=re.search(r'package_name\s*:\s*"?([\w.-]+)',block)
     if not name or name[1] in ('.','..') or re.search(r'informational\s*:\s*true',block):continue
     versions=re.findall(r'compatible_versions\[\]\s*:\s*"([^"]+)"',block)
     score=3 if version and any(v==version or v.startswith(version+'.') for v in versions) else 2 if not versions else 1
     for suffix in ('','.scs','.zip'):
      p=item/(name[1]+suffix)
      if p.exists() and eligible(p):choices.append((score,p))
    if choices:result.append((max(choices,key=lambda t:t[0])[1],'Workshop '+item.name))
   except OSError:continue
 return result
def files(folder):
 for root,dirs,names in os.walk(folder):
  dirs[:]=[s for s in dirs if not (Path(root)/s).is_symlink() and not (Path(root)/s).is_junction()]
  for name in names:
   if name.lower().endswith(('.sii','.sui','.pmg','.pmd','.mat')):
    p=Path(root)/name
    if not p.is_symlink():yield p
def signature(sources):
 h=hashlib.sha256()
 for src,_ in sources:
  try:
   for p in (files(src) if src.is_dir() else [src]):
    st=p.stat();h.update(str((str(p),st.st_size,st.st_mtime_ns)).encode())
  except OSError:continue
 return h.hexdigest()
def clean(s):return posixpath.normpath('/'+s.replace('\\','/')).lower().lstrip('/')
class Source:
 def __init__(self,p,label):
  self.p=p;self.label=label;self.archive=None;self.paths={};self.dirs={};self.hashes={}
 def open(self):
  if self.p.is_dir():
   entries=((p.relative_to(self.p).as_posix(),p) for p in files(self.p))
  elif zipfile.is_zipfile(self.p):
   self.archive=zipfile.ZipFile(self.p)
   entries=((i.filename,i) for i in self.archive.infolist() if not i.is_dir() and i.file_size<=LIMIT)
  else:
   self.archive=self.p.open('rb')
   if self.archive.read(8)!=b'SCS#\x02\x00\x00\x00':raise ValueError('Unsupported archive')
   self.archive.seek(0);lib.mount(self.archive,self.hashes);return
  for path,entry in entries:
   k=clean(path)
   if not k.endswith(('.sii','.sui','.pmd','.pmg','.mat')):continue
   self.paths[k]=entry
   while '/' in k:
    k,n=k.rsplit('/',1)
    self.dirs.setdefault(k,set()).add(n if '.' in n and n.endswith(('.sii','.sui','.pmd','.pmg','.mat')) else '/'+n)

 def read(self,k):
  if self.hashes:return lib.read_index(lib.key(k),self.hashes)
  ref=self.paths.get(k)
  if ref is None:return None
  if self.archive:return self.archive.read(ref)
  if ref.stat().st_size>LIMIT:raise ValueError('File too large')
  return ref.read_bytes()
 def ls(self,k):
  if self.hashes:return lib.listing(self.read(k))
  return sorted(self.dirs.get(k,()))
 def close(self):
  if self.archive:self.archive.close()
class Overlay:
 def __init__(self,sources):self.sources=sources;self.current=None
 def read(self,k):
  k=clean(k)
  data=self.current.read(k)
  if data is not None:return data
  if lib.key(k) in lib.index:return None
  for other in self.sources:
   if other is self.current:continue
   data=other.read(k)
   if data is not None:return data
 def ls(self,k):return self.current.ls(clean(k))
def mod_rows(cat,sources,stock):
 seen={m['unit'] for m in stock};rows=[];opened=[];report=[]
 for p,label in sources:
  src=Source(p,label)
  try:src.open();opened.append(src)
  except Exception as ex:
   src.close();report.append([label+' · '+p.name,'Unreadable package'])
 overlay=Overlay(opened)
 try:
  lib.overlay=overlay
  for src in opened:
   overlay.current=src;cat.mesh.cache_clear()
   cat.namespace=hashlib.sha1(str(src.p).encode()).hexdigest()
   label=src.label+' · '+src.p.name
   try:
    for family,part in [('car','cabin'),('truck','cabin'),('trailer_owned','body')]:
     folder='def/vehicle/'+family+'/'
     for d in src.ls(folder.rstrip('/')):
      if not re.fullmatch(r'/[a-z0-9_]{1,12}(?:\.[a-z0-9_]{1,12})*',d):continue
      brand=d[1:];base=folder+brand
      if not src.ls(base+'/'+part):continue
      before=len(rows)
      try:
       for m in cat.create(family,brand):
        if not all(re.fullmatch(r'[a-z0-9_.]*',p[2]) for p in m['parts']):continue
        if m['unit'] in seen or not re.fullmatch(r'[a-z0-9_.]+',m['unit']) or not re.fullmatch(r'[a-z0-9_-]+',m['variant']):continue
        if not any(p[3].startswith(part+'.') for p in m['parts']) and not any(p[2] for p in m['parts']):continue
        text=(brand+' '+cat.txt(base+'/data.sii')[:2048]+' '+src.p.stem).lower()
        car=bool(re.search(r'(?<![a-z])(car|sedan|suv|coupe|hatchback|pickup|skoda|bmw|toyota|mustang|camaro|tesla|audi|porsche|honda|hyundai|vw|volkswagen|lamborghini|ferrari|dodge|subaru|nissan|charger|golf|mazda|jeep|civic|corvette|lexus|bentley|bugatti|mitsubishi|challenger|ram|cadillac|chevy|fiat|renault|focus|f150)(?![a-z])',text))
        m.update(source=label,car=family=='car' or (car and m['truck']));rows.append(m);seen.add(m['unit'])
       report.append([label+' / '+brand,str(len(rows)-before)+' configurations' if len(rows)>before else 'Duplicate or unsupported geometry'])
      except Exception as e:report.append([label+' / '+brand,'Skipped unsupported model'])
   except Exception:report.append([label,'Unsupported package data'])
 finally:
  lib.overlay=None;cat.namespace='';cat.mesh.cache_clear()
  for src in opened:src.close()
 return rows,report

