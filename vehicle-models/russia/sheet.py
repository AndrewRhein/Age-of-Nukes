"""Contact sheet: python3 sheet.py out.png <columns> <cell width> a.png b.png ..."""
import sys
from PIL import Image, ImageDraw
out,cols,w,fs=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4:]
ims=[]
for f in fs:
    im=Image.open(f).convert('RGB'); im=im.resize((w,im.size[1]*w//im.size[0]),Image.LANCZOS); ims.append((f.split('/')[-1],im))
h=max(i.size[1] for _,i in ims)+14; o=Image.new('RGB',(cols*w,-(-len(ims)//cols)*h),(30,30,30)); d=ImageDraw.Draw(o)
for n,(f,im) in enumerate(ims):
    x,y=n%cols*w,n//cols*h; o.paste(im,(x,y)); d.text((x+3,y+h-13),f,fill=(255,255,255))
o.save(out)
