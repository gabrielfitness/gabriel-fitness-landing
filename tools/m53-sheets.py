"""Compose original canvas captures without changing lighting, pose or aspect ratio."""
from pathlib import Path
import os
from PIL import Image,ImageDraw,ImageFont
folder=Path(os.environ.get('OUT','m53-review'))/'fig'
def font(size,b=True):
 return ImageFont.truetype('DejaVuSans'+('-Bold' if b else '')+'.ttf',size)
ink='#132637'; accent='#00695f'
def label(canvas,xy,t,size,fill=ink,b=True):
 ImageDraw.Draw(canvas).text(xy,t,font=font(size,b),fill=fill)
def canvas(size,title,note):
 im=Image.new('RGB',size,'white')
 label(im,(34,22),'GFIT    /    BODY PROGRESS MODEL      +      M5.3',20,accent)
 label(im,(32,57),title,46)
 label(im,(35,122),note,24,ink,False)
 return im
def source(sex,id,view):
 im=Image.open(folder/f'{sex}-{id}-{view}.png').convert('RGB')
 w,h=im.size
 return im.crop((w//2-268,0,w//2+268,h))
for sex,title,note in [('female','Mujer · Arquetipos provisionales','Pendientes de aprobación visual   /   Hombros 50   /   Frente, perfil y espalda'),('male','Hombre · Arquetipos M4','Referencia masculina   /   Hombros 50   /   Frente, perfil y espalda')]:
 sheet=canvas((2220,2310),title,note)
 for i,(id,name) in enumerate(zip(['neutral','delgado','atletico','robusto'],['Neutral','Delgado','Atlético','Robusto'])):
  x=20+i*548
  label(sheet,(x+14,185),name,34,accent)
  for j,v in enumerate(['front','side','back']):sheet.paste(source(sex,id,v),(x,247+j*682))
 sheet.save(folder/f'{sex}.png')
frame=canvas((1140,910),'Encuadre neutral','Misma cámara y luz   /   Distancia adaptada a la altura')
for i,sex in enumerate(['male','female']):
 label(frame,(32+555*i,170),['Hombre','Mujer'][i],29,accent)
 frame.paste(source(sex,'neutral','front'),(24+555*i,220))
frame.save(folder/'encuadre.png')
states=canvas((2370,1040),'Ajustes conservados al volver','Grasa  /  Musculatura  /  Hombros      •      Capturas de ida y vuelta idénticas en Chromium')
for i,sex in enumerate(['male','female']):
 label(states,(34+i*1170,182),['Hombre     13  /  77  /  11','Mujer     81  /  22  /  94'][i],30,accent)
 im=Image.open(folder/f'state-{sex}.png').convert('RGB')
 states.paste(im.crop((160,0,1296,790)),(34+i*1170,234))
states.save(folder/'estados.png')
