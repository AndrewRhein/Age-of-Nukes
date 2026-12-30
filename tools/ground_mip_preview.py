#!/usr/bin/env python3
"""Sample actual Godot-exported terrain mip images; not a live shader/GPU capture."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def image(path):
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float64)


def bilinear(a, q):
    h, w, _ = a.shape
    x = q[..., 0]*w-.5
    y = q[..., 1]*h-.5
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x-ix)[...,None], (y-iy)[...,None]
    x0, x1 = np.clip(ix,0,w-1),np.clip(ix+1,0,w-1)
    y0, y1 = np.clip(iy,0,h-1),np.clip(iy+1,0,h-1)
    return (a[y0,x0]*(1-fx)+a[y0,x1]*fx)*(1-fy)+(a[y1,x0]*(1-fx)+a[y1,x1]*fx)*fy


def sample(atlas,layer,slot,side=150):
    axis=np.linspace(0.,1.,side)
    yy,xx=np.meshgrid(axis,axis,indexing="ij")
    folded=np.stack((xx,yy),axis=-1)
    quadrant=np.array([slot%2,slot//2])
    return (bilinear(atlas,quadrant*.5+.018+.464*folded),
            bilinear(layer,.036+.928*folded))


def self_test():
    atlas=np.arange(256*256*3,dtype=float).reshape(256,256,3)
    for k in range(4):
        row,col=divmod(k,2)
        layer=atlas[row*128:(row+1)*128,col*128:(col+1)*128]
        a,b=sample(atlas,layer,k,32)
        assert np.allclose(a,b)
    print("Pass: isolated full quadrant transform exactly matches original base UV")


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--native-export",type=Path)
    p.add_argument("--output-dir",type=Path)
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        self_test()
        return
    if args.native_export is None or args.output_dir is None:
        p.error("Provide native export and fresh output directory")
    args.output_dir.mkdir(parents=True,exist_ok=True)
    out=args.output_dir/"ground-mip-contact.png"
    manifest=args.output_dir/"ground-mip-review.json"
    if out.exists() or manifest.exists():
        raise FileExistsError("Choose a fresh output directory")
    levels=[0,5,6]
    size=150
    panel=Image.new("RGB",(6*(size+14),4*(size+30)+54),(26,33,28))
    draw=ImageDraw.Draw(panel)
    draw.text((10,8),"Actual Godot-exported mip pixels sampled with existing terrain guard",fill=(243,243,232))
    draw.text((10,26),"Original atlas / isolated layer, base then strategic mip levels. Not GPU or gameplay.",fill=(204,220,198))
    rows=[]
    for slot,name in enumerate(["Grass","Dry grass","Sand","Snow"]):
        for pair,level in enumerate(levels):
            atlas=image(args.native_export/f"ground-atlas-mip{level}.png")
            layer=image(args.native_export/f"ground-layer-{slot}-mip{level}.png")
            before,after=sample(atlas,layer,slot,size)
            border=np.zeros((size,size),bool)
            border[[0,-1],:]=True
            border[:,[0,-1]]=True
            delta=np.abs(before-after)
            metrics={"climate":name,"mip":level,"base_or_mip_mean_absolute_rgb_difference":round(float(delta.mean()),4),
                     "guard_border_mean_absolute_rgb_difference":round(float(delta[border].mean()),4),
                     "max_guard_border_pixel_mean_rgb_difference":round(float(delta[border].mean(axis=1).max()),4)}
            if level==0 and delta.max()>1e-6:
                raise ValueError("Original base UV does not exactly match isolated native quadrant")
            rows.append(metrics)
            for idx,raster in enumerate([before,after]):
                x=(pair*2+idx)*(size+14)+7
                y=54+slot*(size+30)
                title=f"{name} L{level} {'old' if idx==0 else 'isolated'}"
                draw.text((x,y+2),title,fill=(239,241,233))
                panel.paste(Image.fromarray(np.rint(np.clip(raster,0,255)).astype(np.uint8)),(x,y+19))
    panel.save(out)
    manifest.write_text(json.dumps({"note":"Bilinear source proof from actual native mip images, not real GPU render.","samples":rows},indent=2)+"\n")
    print("Actual source mip review:",out)


if __name__=="__main__":
    main()
