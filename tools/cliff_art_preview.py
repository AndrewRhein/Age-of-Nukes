#!/usr/bin/env python3
"""Actual native cliff source meshes, CPU camera/light approximation; not gameplay."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SUN = np.array([1., 1.55, -.42])
SUN /= np.linalg.norm(SUN)
VIEW = np.array([.612372, .5, .612372])


def project(v, center, scale, width, height):
    x, y, z = (v - np.array([center[0], 0., center[1]])).T
    return np.column_stack(((x-z)*.707107*scale + width*.5,
                            ((x+z)*.353553-y*.866025)*scale + height*.63))


def texture_sample(tex, coordinates):
    if tex is None:
        return np.ones((len(coordinates), 3))
    height, width, _ = tex.shape
    x = coordinates[:, 0] % 1. * width - .5
    y = coordinates[:, 1] % 1. * height - .5
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x-ix)[:, None], (y-iy)[:, None]
    a, b = tex[iy % height, ix % width], tex[iy % height, (ix+1) % width]
    c, d = tex[(iy+1) % height, ix % width], tex[(iy+1) % height, (ix+1) % width]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy


def backdrop(ground, style, w, h, scale):
    colors = [(77, 103, 62), (144, 117, 72), (188, 156, 105), (170, 188, 202)]
    if ground is None:
        return np.full((h, w, 3), colors[style], np.uint8)
    gx, gy = style % 2, style // 2
    side = ground.width // 2
    crop = ground.crop((gx*side+5, gy*side+5, (gx+1)*side-5, (gy+1)*side-5))
    px = max(36, round(scale*2.))
    crop = crop.resize((px, px), Image.Resampling.LANCZOS)
    tile = np.asarray(crop.convert("RGB"))
    reps = np.tile(tile, ((h+px-1)//px, (w+px-1)//px, 1))
    return reps[:h, :w].copy()


def render(model, texture, ground, scale, width=344, height=225):
    ss = 2
    w, h = width*ss, height*ss
    v = np.asarray(model["vertices"], np.float64)
    n = np.asarray(model["normals"], np.float64)
    c = np.asarray(model["colors"], np.float64)[:, :3]
    uv = np.asarray(model["uv"], np.float64)
    center = np.mean(model["run"], axis=0)
    points = project(v, center, scale*ss, w, h)
    depths = v @ VIEW
    canvas = backdrop(ground, int(model["style"]), w, h, scale*ss)
    zbuf = np.full((h,w), -np.inf)
    # Same fixed game camera/sun; approximate standard material directional
    # and ambient shading. This is not a GPU render or a game screenshot.
    lit = c * (.48 + .52*np.maximum(0., n @ SUN))[:, None]
    for i in range(0, len(v), 3):
        sl = slice(i,i+3)
        q = points[sl]
        x0 = max(0, int(np.floor(q[:,0].min())))
        x1 = min(w-1, int(np.ceil(q[:,0].max())))
        y0 = max(0, int(np.floor(q[:,1].min())))
        y1 = min(h-1, int(np.ceil(q[:,1].max())))
        if x1<x0 or y1<y0:
            continue
        a, b, d = q
        den = (b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1])
        if abs(den)<1e-9:
            continue
        yy, xx = np.mgrid[y0:y1+1,x0:x1+1].astype(np.float64)
        xx += .5
        yy += .5
        wa = ((b[1]-d[1])*(xx-d[0])+(d[0]-b[0])*(yy-d[1]))/den
        wb = ((d[1]-a[1])*(xx-d[0])+(a[0]-d[0])*(yy-d[1]))/den
        wc = 1-wa-wb
        bary = np.stack((wa,wb,wc),axis=-1)
        depth = bary @ depths[sl]
        region = zbuf[y0:y1+1,x0:x1+1]
        visible = (bary.min(axis=-1)>=-1e-7)&(depth>region)
        if not visible.any():
            continue
        weights = bary[visible]
        shade = weights @ lit[sl]
        if model["textured"]:
            if texture is None:
                raise ValueError("Textured native mesh missing exported detail")
            shade *= texture_sample(texture, weights @ uv[sl])
        target = canvas[y0:y1+1,x0:x1+1]
        target[visible] = np.rint(np.clip(shade,0.,1.)*255.).astype(np.uint8)
        region[visible] = depth[visible]
    if not np.isfinite(zbuf).any():
        raise ValueError("Native cliff fixture rendered empty")
    return Image.fromarray(canvas).resize((width,height),Image.Resampling.LANCZOS)


def load(folder):
    mesh_path=folder/"cliff-meshes.json"
    data=json.loads(mesh_path.read_text())
    if data.get("version")!=1 or not data.get("models"):
        raise ValueError("Invalid native cliff export")
    tex_path=folder/"cliff-detail.png"
    tex=np.asarray(Image.open(tex_path).convert("RGB"),np.float64)/255. if tex_path.exists() else None
    return data["models"],tex,hashlib.sha256(mesh_path.read_bytes()).hexdigest()


def self_test():
    model={"run":[[0.,0.]],"style":0,"vertices":[[-.5,0.,-.5],[.5,0.,-.5],[0.,1.,.5]],
           "normals":[[0.,1.,0.]]*3,"colors":[[.8,.5,.2,1.]]*3,"uv":[[0.,0.]]*3,"textured":False}
    image=render(model,None,None,30.,64,64)
    assert image.getbbox() is not None
    assert len(set(image.getdata()))>10
    tex=np.full((4,4,3),.5)
    assert np.allclose(texture_sample(tex,np.array([[0.,0.],[1.25,-.75]])),.5)
    assert np.allclose(project(np.array([[0.,0.,0.]]),[0.,0.],1.,100,100),[[50,63]])
    print("Pass: native-source CPU camera, triangle raster, depth, repeated texture")


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--old",type=Path)
    ap.add_argument("--new",type=Path)
    ap.add_argument("--output-dir",type=Path)
    ap.add_argument("--ground",type=Path)
    ap.add_argument("--self-test",action="store_true")
    args=ap.parse_args()
    if args.self_test:
        self_test()
        return
    if args.old is None or args.new is None or args.output_dir is None:
        ap.error("Specify actual --old and --new native export folders and --output-dir")
    old,old_tex,old_sha=load(args.old)
    new,new_tex,new_sha=load(args.new)
    if [m["name"] for m in old]!=[m["name"] for m in new]:
        raise ValueError("Fixture mismatch")
    ground=Image.open(args.ground).convert("RGB") if args.ground else None
    args.output_dir.mkdir(parents=True,exist_ok=True)
    path=args.output_dir/"cliff-contact-sheet.png"
    manifest=args.output_dir/"cliff-review.json"
    if path.exists() or manifest.exists():
        raise FileExistsError("Choose a fresh review output directory")
    w,h=344,225
    panel=Image.new("RGB",(4*w,len(new)*(h+30)+48),(25,31,28))
    draw=ImageDraw.Draw(panel)
    draw.text((12,8),"Actual source-mesh CPU review — not a live game screenshot or GPU render",fill=(240,240,230))
    draw.text((12,26),"Same camera, texture/ground and scale per row; old and revised native mesh arrays",fill=(197,208,192))
    rows=[]
    for row,(a,b) in enumerate(zip(old,new)):
        y=48+row*(h+30)
        counts=[len(a["vertices"])//3,len(b["vertices"])//3]
        for col,(m,t,scale,title) in enumerate([(a,old_tex,57.,"Original / close"),(b,new_tex,57.,"Revised / close"),(a,old_tex,24.,"Original / normal"),(b,new_tex,24.,"Revised / normal")]):
            panel.paste(render(m,t,ground,scale,w,h),(col*w,y+24))
            draw.text((col*w+8,y+5),f"{m['name']} · {title} · {len(m['vertices'])//3} tris",fill=(234,239,227))
        rows.append({"name":a["name"],"old_triangles":counts[0],"new_triangles":counts[1]})
    panel.save(path)
    manifest.write_text(json.dumps({"note":"Actual native source mesh CPU visual review; not GPU or FPS.","old_native_export_sha256":old_sha,"new_native_export_sha256":new_sha,"fixtures":rows},indent=2)+"\n")
    print("Rendered actual original and revised source meshes:",path)


if __name__=="__main__":
    main()
