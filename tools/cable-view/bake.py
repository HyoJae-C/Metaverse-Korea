import json,math,glob,os,struct,base64
import numpy as np
from PIL import Image
R='/home/user/metaverse-korea/public/regions/another-seoul/'
X0,Y0=3491,1583
img=np.zeros((5*256,4*256))
for i in range(4):
  for j in range(5):
    a=np.asarray(Image.open(f'/tmp/dem/{X0+i}-{Y0+j}.png').convert('RGB')).astype(float)
    img[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# glitches: median of neighbours
m=np.median(np.stack([np.roll(np.roll(img,a,0),b,1) for a in(-2,-1,0,1,2) for b in(-2,-1,0,1,2)]),0)
bad=abs(img-m)>60; print('glitch',bad.sum()); img[bad]=m[bad]
OL,OO=37.5446,127.0557; ML=math.pi/180*6378137; MO=ML*math.cos(math.radians(OL))
def elev(x,z):
  lat=OL-z*4/ML; lon=OO+x*4/MO; n=4096
  px=(lon+180)/360*n; py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
  u=np.clip((px-X0)*256-.5,0,img.shape[1]-2); v=np.clip((py-Y0)*256-.5,0,img.shape[0]-2)
  i=u.astype(int);j=v.astype(int);a=u-i;b=v-j
  return ((img[j,i]*(1-a)+img[j,i+1]*a)*(1-b)+(img[j+1,i]*(1-a)+img[j+1,i+1]*a)*b)/4
C=(-1543,-276)
def grid(x0,z0,x1,z1,s):
  xs=np.arange(x0,x1+1e-6,s);zs=np.arange(z0,z1+1e-6,s);X,Z=np.meshgrid(xs,zs)
  h=elev(X,Z);return dict(x=x0,z=z0,s=s,w=len(xs),h=len(zs),y=base64.b64encode(np.clip(np.round(h*4),0,65535).astype('<u2').tobytes()).decode())
out=dict(far=grid(C[0]-2000,C[1]-3800,C[0]+1900,C[1]+500,36),near=grid(C[0]-220,C[1]-220,C[0]+260,C[1]+260,6))
# buildings
B=[]
def add(b,ox,oz,u):
  p=[(b[1]*u+ox,b[2]*u+oz)]
  for i in range(3,len(b)-1,2): p.append((p[-1][0]+b[i]*u,p[-1][1]+b[i+1]*u))
  B.append((abs(b[0]),np.array(p)))
for f in glob.glob(R+'quarter/*.json'):
  d=json.load(open(f))
  if isinstance(d.get('buildings'),list):
    for b in d['buildings']:
      if len(b)>6: add(b,0,0,d['unit'])
ix=json.load(open(R+'quarter/fill/index.json')); T=ix['tile'];U=ix['unit']
RD=[]
for tx,tz in [tuple(t) for t in ix['tiles']]:
  if abs(tx*T+250-C[0])>1700 or abs(tz*T+250-C[1])>1700: continue
  d=json.load(open(f'{R}quarter/fill/{tx}_{tz}.json'))
  for b in d['b']:
    if len(b)>6: add(b,tx*T,tz*T,U)
def rect(p):
  best=None
  for i in range(len(p)):
    e=p[(i+1)%len(p)]-p[i]; a=math.atan2(e[1],e[0]); c,s=math.cos(-a),math.sin(-a)
    q=p@np.array([[c,s],[-s,c]]); lo,hi=q.min(0),q.max(0); w=hi-lo
    if best is None or w[0]*w[1]<best[0]:
      m=(lo+hi)/2; c,s=math.cos(a),math.sin(a); best=(w[0]*w[1],m[0]*c-m[1]*s,m[0]*s+m[1]*c,w[0],w[1],a)
  return best
L=[]
for st,p in B:
  c=p.mean(0); dx,dz=c[0]-C[0],c[1]-C[1]; D=math.hypot(dx,dz)
  if D>1500: continue
  brg=(math.degrees(math.atan2(dx,-dz))+360)%360
  if 115<brg<235: continue   # behind Namsan
  a=rect(p)
  if a[0]<4: continue
  need=1 if D<480 else 3 if D<700 else 6 if D<950 else 11 if D<1200 else 15
  if st<need: continue
  L.append((a[1],a[2],a[3],a[4],a[5],st))
print('all',len(B),'kept',len(L),'tallest',max(l[5] for l in L))
a=np.zeros((len(L),6),'<i2')
for i,l in enumerate(L): a[i]=[round((l[0]-C[0])*10),round((l[1]-C[1])*10),round(min(l[2],300)*20),round(min(l[3],300)*20),round(l[4]*1000),l[5]]
y=elev(np.array([l[0] for l in L]),np.array([l[1] for l in L]))

BA=a
allp=np.array([p.mean(0) for st,p in B])
for g in ('far','near'):
  q=out[g]; M=np.zeros((q['h'],q['w']))
  i=np.round((allp[:,0]-q['x'])/q['s']).astype(int); j=np.round((allp[:,1]-q['z'])/q['s']).astype(int)
  ok=(i>=0)&(j>=0)&(i<q['w'])&(j<q['h']); np.add.at(M,(j[ok],i[ok]),1)
  for _ in range(1 if g=='far' else 3):
    M=np.maximum.reduce([np.roll(np.roll(M,a,0),b,1)*(1 if a==b==0 else .7) for a in(-1,0,1) for b in(-1,0,1)])
  q['m']=base64.b64encode((np.clip(M,0,1)*255).astype('u1').tobytes()).decode()
rb=json.load(open(R+'base.json'))['roads']; P=[]
for r in rb:
  p=np.array(r['p'],float); off=0
  for a,b in zip(p[:-1],p[1:]):
    l=math.hypot(*(b-a)); 
    if l<1: continue
    d=(b-a)/l; t=-off
    while t<l:
      if t>=0:
        q=a+d*t; D=math.hypot(q[0]-C[0],q[1]-C[1]); br=(math.degrees(math.atan2(q[0]-C[0],-(q[1]-C[1])))+360)%360
        if D<1900 and not 115<br<235: P.append((q[0]-C[0],q[1]-C[1],d[0],d[1],r['w']))
      t+=7
    off=(l+off)%7
P=np.array(P); ya=elev(P[:,0]+C[0],P[:,1]+C[1]); print('traffic',len(P))
out['tr']=base64.b64encode(np.stack([P[:,0]*10,P[:,1]*10,ya*10,P[:,2]*1000,P[:,3]*1000,P[:,4]*10],1).round().astype('<i2').tobytes()).decode()
out['c']=C; out['b']=base64.b64encode(BA.tobytes()).decode(); out['by']=base64.b64encode(np.round(np.clip(y,0,600)*10).astype('<u2').tobytes()).decode()
low=(-1580.1,-333.);top=(-1505.9,-219.1)
for p in (low,(low[0]+53.4,low[1]+82),(low[0]+36.8,low[1]+56.5),top): print(p,elev(np.array([p[0]]),np.array([p[1]]))*4)
# big roads for night lights
base=json.load(open(R+'base.json')); print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in base.items()}); 
out['tower']=[-1488.8,-182.8]; json.dump(out,open('/home/user/metaverse-korea/tools/cable-view/view.json','w'))
import gzip;print('gz KB',len(gzip.compress(open('/home/user/metaverse-korea/tools/cable-view/view.json','rb').read()))/1024)
json.dump(0,open('/dev/null','w'))
k=[x for x in base if 'road' in x.lower()];print(k, str(base[k[0]])[:300] if k else '')
