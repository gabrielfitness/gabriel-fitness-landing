from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,numpy as np
def font(s,b=False):return ImageFont.truetype('DejaVuSans'+('-Bold' if b else '')+'.ttf',s)
ink='#13273c';teal='#00665f';gray='#44586b'
def load(k,h,v,g=50,m=50):
 a=Image.open(f'raw/{k}-{g}-{m}-{h}-{v}.png').convert('RGBA')
 return Image.alpha_composite(Image.new('RGBA',a.size,'white'),a).convert('RGB')
def sheet(name,title,subtitle,cols,rows,fn,w,h):
 padx=24;start=128;top=190;W=start+(w+10)*len(cols)+20;H=top+(h+10)*len(rows)+60
 img=Image.new('RGB',(W,H),'#eef2f5');d=ImageDraw.Draw(img)
 d.text((padx,18),'GFIT    /    3D BODY PROGRESS     +     M5.2-B     /     INTEGRACIÓN A / B',font=font(19,True),fill=teal)
 d.text((padx,48),title,font=font(37,True),fill=ink)
 d.text((padx,102),subtitle,font=font(23),fill=gray)
 for i,c in enumerate(cols):
  x=start+i*(w+10);d.text((x+w/2,162),c,anchor='mm',font=font(25,True),fill=teal)
  for j,r in enumerate(rows):
   y=top+j*(h+10)
   if not i:d.text((start/2,y+h/2),r,font=font(20,True),fill=ink,anchor='mm',align='center')
   p=fn(i,j);p.thumbnail((w,h),Image.Resampling.LANCZOS)
   d.rectangle([x,y,x+w-1,y+h-1],fill='white');img.paste(p,(x+(w-p.width)//2,y+(h-p.height)//2))
 d.text((24,H-39),'Render GLB  /  Cámara fija por vista     •     H = hombros     G = grasa     M = musculatura     •     Escala visual de 0 a 100',font=font(18),fill=gray)
 img.save('fig/'+name+'.png')
views=['frente','lado','espalda','axila'];vlabel=['Frente','Perfil','Espalda','Oblicua']
hs=[0,25,50,75,100];cols=['H '+str(h) for h in hs]
def ab(h,v,g=50,m=50):return load('AB',h,v,g,m)
sheet('progresion','Hombros femeninos   /   Recorrido completo','G 50   ·   M 50      /      Reducción 0,75    ·    Aumento 0,875',cols,vlabel[:3],lambda i,j:ab(hs[i],'FPE'[j]),384,554)
sheet('deltoides','Deltoides, clavícula y pliegue axilar','G 50   ·   M 50      /      Hombro izquierdo   ·   Misma escala por vista',cols,vlabel,lambda i,j:ab(hs[i],views[j]),435,420)
sheet('neutral','Neutral   /   M5.2-A y A/B','G 50   ·   M 50   ·   H 50      /      Comparación directa',['M5.2-A','A/B integrado'],vlabel[:3],lambda i,j:load(['R','AB'][i],50,'FPE'[j]),575,829)
diff={}
for v in 'FPE':
 diff[v]=int(np.any(np.array(ab(50,v))!=np.array(load('R',50,v)),axis=2).sum())
 assert diff[v]==0
Path('qa/pixels.json').write_text(json.dumps(diff,indent=2))
for g in [0,100]:
 sheet('extremos-'+str(g),'Extremos globales   /   Grasa '+str(g),'M 0 en las tres primeras filas   ·   M 100 en las tres últimas',cols[::2],[f'M {m}\n{v}' for m in (0,100) for v in vlabel[:3]],lambda i,j:ab(50*i,'FPE'[j%3],g,100*(j//3)),500,309)
for name,states in [('orientacion',[(0,80,0,'T2614'),(0,100,100,'T7123')]),('normales',[(80,100,0,'V3846'),(100,0,100,'V1678')])]:
 a,b=states
 sheet(name,'Giro de caras' if name=='orientacion' else 'Diferencia de normales',f'{a[3]}   ·   G {a[0]} / M {a[1]} arriba      •      {b[3]}   ·   G {b[0]} / M {b[1]} abajo      •      Hombro derecho',['Referencia','Lateral','Contraluz'],[f'{v}\nH {s}' for g,m,h,v in states for s in [50,h]],lambda i,j:ab(50 if j%2==0 else states[j//2][2],states[j//2][3]+'L'+str(i),*states[j//2][:2]),550,440)
print(diff)
