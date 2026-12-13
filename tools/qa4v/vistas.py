from local import *
from PIL import Image
def collisions(q,g,m):
 result=[]
 for i,j in pairs:
  a,b=q[F[i]],q[F[j]]
  if gap(a[None],b[None])[0].max()>0:continue
  hits=[]
  for t,(p,h,k) in [(a,b),(b,a)]:
   for s,e in zip(t,np.roll(t,-1,axis=0)):
    r1,r2,r3=np.linalg.solve(np.column_stack((e-s,p-h,p-k)),p-s)
    if 0<r1<1 and r2>0 and r3>0 and r2+r3<1:hits.append((s+r1*(e-s))/1000)
  assert len(hits)==2
  result.append(dict(fat=g,muscle=m,pair=f'{i}:{j}',crossingsMeters=hits))
 return result
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon
from matplotlib.lines import Line2D
blue='#005c99';orange='#b84900';red='#b60040';ink='#132437'
def draw(q,n,ax,sign,detail,g,m):
 side=0 if sign<0 else 3
 groups=pairs[side:side+3]
 direction=norm(np.array([.0,.84,.54]) if not detail else np.array([-.1*sign,.30,1.]))
 right=norm(np.cross([0,1,0],direction)); up=np.cross(direction,right)
 axes=np.array([right,up,direction]).T
 center=np.array([171*sign,13,165]) if not detail else np.array([162*sign,14,161])
 coords=(q-center)@axes
 width=116 if not detail else 44
 height=width*.67
 W=1300; H=round(W*.67)
 depth=np.full((H,W),-np.inf);image=np.full((H,W),.983)
 pixel=coords[:,:2]*W/width+[W/2,H/2]
 faces=F[(np.min(pixel[F],axis=1)<[W,H]).all(1)&(np.max(pixel[F],axis=1)>0).all(1)&(q[F,1].min(1)<100)&(q[F,2].max(1)>95)]
 light=norm(np.array([-.35,.85,.7]))
 shading=np.clip(.61+.23*(n@light)+.12*(n@direction),.22,.96)
 for vertices in faces:
  a,b1,c=pixel[vertices]
  u,v=b1-a,c-a
  det=u[0]*v[1]-u[1]*v[0]
  if det<=0:continue
  x,y=np.maximum(0,np.floor(np.min(pixel[vertices],axis=0)).astype(int))
  xx,yy=np.minimum([W,H],np.ceil(np.max(pixel[vertices],axis=0)).astype(int))
  if xx<=x or yy<=y:continue
  Y,X=np.ogrid[y:yy,x:xx]; X=X+.5-a[0];Y=Y+.5-a[1]
  r=(X*v[1]-Y*v[0])/det;s=(u[0]*Y-u[1]*X)/det
  def interp(arr):
   i,j,k=arr[vertices];return i+(j-i)*r+(k-i)*s
  z=interp(coords[:,2]);zbuf=depth[y:yy,x:xx]
  hit=(r>=0)&(s>=0)&(r+s<=1)&(z>zbuf)
  zbuf[hit]=z[hit];image[y:yy,x:xx][hit]=interp(shading)[hit]
 ax.imshow(image,origin='lower',extent=(-width/2,width/2,-height/2,height/2),cmap='gray',vmin=0,vmax=1)
 ax.axis('off')
 if detail:
  for i in np.unique(groups):
   color=blue if i in groups[:,0] else orange
   ax.add_patch(Polygon(coords[F[i],:2],facecolor=color+'30',edgecolor=color,lw=1.05))
  for ev in events:
   if ev['fat']==g and ev['muscle']==m and int(ev['pair'].split(':')[0]) in groups[:,0]:
    xy=((np.array(ev['crossingsMeters'])*1000-center)@axes)[:,:2]
    ax.plot(*xy.T,color=red,lw=2)
    ax.scatter(*xy.mean(0),s=92,facecolors='none',edgecolors=red,lw=1.5)
  for label,idx in [('I–II',0),('II–III',2)]:
   xy=coords[F[groups[idx]].flatten(),:2].mean(0)
   ax.annotate(label,xy,xytext=(xy[0],11.5),ha='center',color=ink,weight='bold',fontsize=10,arrowprops=dict(arrowstyle='-',color=ink,lw=.9))
 scale=5 if detail else 10
 ax.plot([-.45*width,-.45*width+scale],[-.43*height]*2,color=ink,lw=2)
 ax.text(-.45*width,-.40*height,str(scale)+' mm',color=ink,fontsize=8)
for g,m in [(0,0),(0,20),(20,20),(50,50)]:
 w=next(r['weights'] for r in prior['rows'] if (r['fat'],r['muscle'])==(g,m))
 fig,axs=plt.subplots(4,2,figsize=(13,18))
 fig.subplots_adjust(left=.045,right=.985,top=.926,bottom=.065,wspace=.012,hspace=.09)
 fig.text(.05,.968,f'GFIT    /    M5.2-A      •      Grasa {g}   ·   Músculo {m}',weight='bold',color=ink,fontsize=19)
 for col,s in enumerate((A,B)):
  q=evaluate(s,w)*1000;n=norm(evaluate(s,w,1))
  events=collisions(q,g,m)
  axs[0,col].set_title(('Original' if not col else 'Candidato 4V')+f'   ·   {len(events)} pares nuevos',fontsize=15,weight='bold',color=ink,pad=10)
  for row in range(4):
   sign=-1 if row<2 else 1
   ax=axs[row,col]
   draw(q,n,ax,sign,row%2,g,m)
   if not row%2:ax.text(.03,.91,'DERECHO' if sign<0 else 'IZQUIERDO',transform=ax.transAxes,weight='bold',color=ink,fontsize=10,bbox=dict(fc='white',alpha=.85,ec='none'))
 fig.legend([Line2D([],[],color=c,lw=2) for c in (blue,orange,red)],['Primera cara','Cara opuesta','Cruce nuevo (aro ampliado)'],loc='lower center',bbox_to_anchor=(.5,.028),ncol=3,frameon=False)
 fig.text(.5,.016,'Vista oblicua y detalle frontal por pie. El detalle muestra también caras ocultas. Los 14 pares de referencia se registran aparte.',ha='center',color=ink,fontsize=10)
 fig.savefig(f'comparacion-{g}-{m}.png',dpi=165);plt.close(fig)
 print(g,m,flush=True)
