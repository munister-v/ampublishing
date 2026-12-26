"""python3 far.py            (from this folder)
The books waiting behind the first one: the same renders, cropped to the book and its thing,
the snow around them melts away, a little forest air lies over them."""
import os
import numpy as np
from PIL import Image,ImageFilter
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/images/hero/')
X0,X1,Y0,Y1=.05,.65,.33,1.0          # the crop, in parts of the 1383x1176 frame (see FAR in HeroScene.tsx)
for k in('tanets','seryy-dol','orden','ambook'):
    for g in('snow','sand'):
        im=Image.open(f'{D}{k}-{g}.webp').convert('RGBA');W,H=im.size
        im=im.crop((round(X0*W),round(Y0*H),round(X1*W),round(Y1*H)));w,h=im.size
        a=np.asarray(im).astype(np.float32)/255;y,x=np.mgrid[0:h,0:w].astype(np.float32);x/=w;y/=h
        s=lambda e0,e1,v:(lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1))
        # the ground: an oval of snow under the book, everything above it is kept as it is
        d=np.hypot((x-.52)/.50,(y-.845)/.155);oval=1-s(.55,1.0,d)
        keep=np.where(y<.80,1,0).astype(np.float32);keep=np.asarray(Image.fromarray((keep*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(h*.02))).astype(np.float32)/255
        side=s(0,.10,x)*(1-s(.93,1,x))
        m=np.maximum(keep*side,oval)
        air=np.array([.80,.86,.95] if g=='snow' else [.95,.89,.77],np.float32)
        rgb=a[...,:3]*.86+air*.14
        o=Image.fromarray((np.clip(np.dstack([rgb,a[...,3]*m]),0,1)*255).round().astype(np.uint8),'RGBA')
        o=o.resize((480,round(480*h/w)),Image.LANCZOS);o.save(f'{D}{k}-{g}-far.webp',quality=84,method=6,alpha_quality=88)
        print(k,g,o.size,os.path.getsize(f'{D}{k}-{g}-far.webp')//1024,'KB')
