from pathlib import Path
import struct,zlib,re,sys,collections,math,base64,json
import os
root=Path(os.environ.get('AFD_GAME','.'))
M=2**64-1
A,B,C,D,K=0xc3a5c85c97cb3127,0xb492b66fbe98f273,0x9ae16a3b2f90404f,0xc949d7c7509e6557,0x9ddfea08eb382d69
def rot(x,n):
 x&=M
 return ((x>>n)|(x<<(64-n)))&M
def mix(x):return (x&M)^((x&M)>>47)
def pair(a,b):return mix((b^mix((a^b)*K))*K)*K&M
# Legacy CityHash64 path IDs for SCS HashFS v2.
def key(path):
 s=path.strip('/').lower().encode(); n=len(s)
 u=lambda i:int.from_bytes(s[i:i+8],'little')
 if n<=16:
  if n>8:return pair(u(0),rot(u(n-8)+n,n))^u(n-8)
  if n>=4:return pair(n+8*int.from_bytes(s[:4],'little'),int.from_bytes(s[-4:],'little'))
  if n:return mix((s[0]+256*s[n//2])*C^(n+4*s[-1])*D)*C&M
  return C
 if n<=32:
  a,b,c,d=u(0)*B,u(8),u(n-8)*C,u(n-16)*A
  return pair(rot(a-b,43)+rot(c,30)+d,a+rot(b^D,20)-c+n)
 if n<=64:
  def half(a,z,b,c):
   t=rot(a+z,52)+rot(a,37)+rot(a+b,7)+rot(a+b+c,31)
   return a+b+c+z,t
  f,v=half(u(0)+(n+u(n-16))*A,u(24),u(8),u(16))
  g,w=half(u(16)+u(n-32),u(n-8),u(n-24),u(n-16))
  return mix(mix((f+w)*C+(g+v)*A)*A+v)*C&M
 def weak(i,a,b):
  j,k,l,m=struct.unpack_from('<4Q',s,i)
  a+=j
  return (a+k+l+m)&M,(rot(b+a+m,21)+a+rot(a+k+l,44))&M
 x=u(n-40);y=u(n-16)+u(n-56);z=pair(u(n-48)+n,u(n-24))
 v,w=weak(n-64,n,z),weak(n-32,y+B,x)
 x=x*B+u(0)
 for i in range(0,n-64,64):
  x=rot(x+y+v[0]+u(i+8),37)*B^w[1]
  y=(rot(y+v[1]+u(i+48),42)*B+v[0]+u(i+40))&M
  z=rot(z+w[0],33)*B
  v,w=weak(i,v[1]*B,x+w[0]),weak(i+32,z+w[1],y+u(i+16))
  x,z=z,x&M
 return pair(pair(v[0],w[0])+mix(y)*B+z,pair(v[1],w[1])+x)
index={}
overlay=None
def add(name):
 f=(root/(name+'.scs')).open('rb')
 mount(f,index)
def mount(f,index):
 n,b,c,d,e,h=struct.unpack_from('<IIIIQQ',f.read(52),12)
 if max(b,d)>128*1024**2:raise ValueError('Unsupported archive size')
 f.seek(e);idx=zlib.decompressobj().decompress(f.read(b),128*1024**2);f.seek(h);meta=zlib.decompressobj().decompress(f.read(d),128*1024**2)
 for k,m,num,flags in struct.iter_unpack('<QIHH',idx):
  off=struct.unpack_from('<I',meta,m*4)[0]&0xffffff
  if meta[m*4+3] not in (128,129):continue
  z,u,_,pos=struct.unpack_from('<IIII',meta,off*4)
  if z>>28 in (0,1):index[k]=(f,pos*16,z&0xffffff,z>>28)
def get(p):
 if overlay:
  data=overlay.read(p)
  if data is not None:return data
 return read_index(key(p),index) or b''
def read_index(k,index):
 if k not in index:return None
 f,pos,z,c=index[k];f.seek(pos);r=f.read(z)
 return zlib.decompressobj().decompress(r,128*1024**2) if c else r
def ls(p):
 if overlay:
  extra=overlay.ls(p)
  return sorted(set(extra+listing(read_index(key(p),index))))
 return listing(get(p))
def listing(r):
 if not r:return []
 n=struct.unpack_from('<I',r)[0];i=n+4;out=[]
 for size in r[4:i]:
  out.append(r[i:i+size].decode());i+=size
 return out
def words(r):return struct.unpack_from('<16i',r)
def model(path):
 r=get(path[:-3]+'pmg');t=get(path)
 if not r:return
 print(len(r),r[:4],words(t),struct.unpack_from('<10i',r,72))
 print(ls(path.rsplit('/',1)[0])[:5])
 for i in range(min(5,words(r)[1])):
  off=words(r[72:])[3]+i*100
  print(struct.unpack_from('<5i',r,off),struct.unpack_from('<10i',r,off+60))
if __name__=='__main__':
 add('def');add('dlc_kenworth_w900')
 print(ls('def/vehicle/truck/kenworth.w900'),ls('def/vehicle/trailer_owned'))
 model('vehicle/truck/kenworth_w900/cabin/daycab.pmd')
