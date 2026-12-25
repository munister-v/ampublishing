"""python3 finish.py layer.png mask.png out.webp [sand]
The far edge of the ground melts smoothly, the book and the thing stay sharp."""
import sys
import numpy as np
from PIL import Image,ImageFilter
l=np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)/255
m=np.asarray(Image.open(sys.argv[2]).convert('RGBA').getchannel('A').filter(ImageFilter.MaxFilter(5))).astype(np.float32)/255
sand=len(sys.argv)>4;a=l[...,3];H,W=a.shape
bl=lambda x,r:np.asarray(Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
free=1-m;q=np.clip(bl(a*free,5)/np.maximum(bl(free,5),.02),0,1);q=q*np.clip(q*1.15,0,1)
near=np.clip((np.arange(H)[:,None]/H-.88)/.04,0,1);keep=np.maximum(m,near)
al=a*keep+q*(1-keep)
rgb=l[...,:3]
rgb=rgb*np.array([1.0,1.045,1.12],np.float32) if sand else (rgb-.5)*1.05+.53
o=Image.fromarray((np.clip(np.dstack([rgb,al]),0,1)*255).round().astype(np.uint8),'RGBA')
o.save(sys.argv[3],quality=86,method=6,alpha_quality=92)
