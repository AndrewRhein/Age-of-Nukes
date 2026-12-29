#!/usr/bin/env python3
"""Normalize the two original transparent, generated 4x4 particle sheets.
No synthesized content: only remove their low-alpha matte, preserve
feathered smoke and resample into padded 256 px cells for texture filtering.
Usage: python tools/magic_vfx_atlas.py magic-source.png warm-source.png
Pillow required; normalized high-quality RGB + lossless alpha WebP outputs.
"""
from pathlib import Path
from PIL import Image, ImageChops
import sys
CELL=256
PAD=8
def normalize(source,path):
    src=Image.open(source).convert("RGBA")
    atlas=Image.new("RGBA",(CELL*4,CELL*4))
    for k in range(16):
        col,row=k%4,k//4
        cell=src.crop((round(col*src.width/4),round(row*src.height/4),
                       round((col+1)*src.width/4),round((row+1)*src.height/4)))
        alpha=cell.getchannel("A")
        w,h=alpha.size
        # Generated semi-transparent matte varies by stamp. Estimate from
        # its outer six-pixel frame, not from the visible subject/center.
        border=sorted([alpha.getpixel((x,y)) for y in range(h) for x in range(w)
                       if min(x,y,w-1-x,h-1-y)<6])
        base=max(7,border[int(.9*(len(border)-1))]-3)
        alpha=alpha.point([max(0,round((v-base)*255/(255-base))) for v in range(256)])
        # A narrow edge feather removes the residual grid boundary, only
        # where a stamp can meet a neighbouring cell. Interior smoke stays.
        edge=Image.new("L",(w,h))
        edge.putdata([min(255,round(min(x,y,w-1-x,h-1-y)*255/12)) for y in range(h) for x in range(w)])
        cell.putalpha(ImageChops.multiply(alpha,edge))
        target=CELL-2*PAD
        cell=cell.resize((target,target),Image.Resampling.LANCZOS)
        atlas.paste(cell,(col*CELL+PAD,row*CELL+PAD))
    atlas.save(path,"WEBP",quality=95,alpha_quality=100,method=6,exact=True)
    read=Image.open(path).convert("RGBA")
    assert read.size==(1024,1024)
    for k in range(16):
        x,y=(k%4)*CELL,(k//4)*CELL
        alpha=read.crop((x,y,x+CELL,y+CELL)).getchannel("A")
        assert alpha.getextrema()[1]>150
        assert alpha.crop((0,0,CELL,4)).getextrema()==(0,0)
        assert alpha.crop((0,CELL-4,CELL,CELL)).getextrema()==(0,0)
        assert alpha.crop((0,0,4,CELL)).getextrema()==(0,0)
        assert alpha.crop((CELL-4,0,CELL,CELL)).getextrema()==(0,0)
    print(f"{path}: {Path(path).stat().st_size} bytes, 16 verified padded RGBA stamps")
if __name__=="__main__":
    if len(sys.argv)!=3:raise SystemExit(__doc__)
    normalize(sys.argv[1],"art/magic-vfx.webp")
    normalize(sys.argv[2],"art/magic-warm-vfx.webp")
