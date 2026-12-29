#!/usr/bin/env python3
"""QA-only CPU visualization of actual native CanvasItem draw records.
Not a Godot framebuffer, gameplay screenshot, GPU benchmark, or new VFX
implementation. Only captured calls, source texture pixels and actual
native terrain preview pixels are drawn. Requires Pillow, numpy, ffmpeg.
"""
import argparse
import json
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SS = 2
INK = "#0b1822"
TEXT = "#e7eee9"
DIM = "#a2b7bf"
GOLD = "#edc889"


def load_json(path):
    return json.loads(Path(path).read_text())


class Compositor:
    def __init__(self, root, fixture, terrain_png):
        self.root = Path(root).resolve()
        self.fixture = fixture
        self.terrain = np.asarray(Image.open(terrain_png).convert("RGB"))
        if self.terrain.shape[:2] != (fixture["n"], fixture["n"]):
            raise ValueError("Native terrain palette does not match recorded map size")
        self.textures = {}
        self.tinted = {}
        self.backgrounds = {}
        # Actual source grain sampled with the same world-lock scale as
        # map.gdshader's ground noise. This is an annotated map backdrop,
        # not an attempt to reproduce the full live terrain lighting.
        self.grain = None
        grain_path = self.root / "art/grass.webp"
        if grain_path.is_file():
            self.grain = np.asarray(Image.open(grain_path).convert("RGB"))[:, :, 1] / 255.0

    def asset(self, info):
        value = info["path"]
        if not value.startswith("res://"):
            raise ValueError("Unresolved native source texture: " + value)
        path = (self.root / value[6:]).resolve()
        if not path.is_relative_to(self.root) or not path.is_file():
            raise ValueError("Native source texture unavailable: " + value)
        if value not in self.textures:
            tex = Image.open(path).convert("RGBA")
            if tex.size != tuple(info["size"]):
                raise ValueError("Texture dimensions differ from actual native draw: " + value)
            self.textures[value] = tex
        return self.textures[value]

    def background(self, focus, viewport, zoom):
        key = (*focus, *viewport, zoom)
        if key not in self.backgrounds:
            w, h = map(int, viewport)
            x, y = np.meshgrid((np.arange(w * SS) + .5) / SS, (np.arange(h * SS) + .5) / SS)
            dx, dy = (x - w / 2) / zoom, (y - h / 2) / zoom
            wx = focus[0] + dy * .05 + dx * .025
            wy = focus[1] + dy * .05 - dx * .025
            xi, yi = np.floor(wx).astype(int), np.floor(wy).astype(int)
            n = self.fixture["n"]
            inside = (xi >= 0) & (yi >= 0) & (xi < n) & (yi < n)
            pix = self.terrain[yi.clip(0, n - 1), xi.clip(0, n - 1)].astype(float)
            if self.grain is not None:
                gh, gw = self.grain.shape
                u = np.floor((wx / 5 % 1) * gw).astype(int)
                v = np.floor((wy / 5 % 1) * gh).astype(int)
                is_land = (pix[:, :, 1] > pix[:, :, 2]) & (pix[:, :, 0] > 40)
                delta = (self.grain[v.clip(0, gh - 1), u.clip(0, gw - 1)] - .48) * .18 * 255
                pix += (delta * is_land)[:, :, None]
            pix[~inside] = [11, 24, 34]
            self.backgrounds[key] = Image.fromarray(pix.clip(0, 255).astype(np.uint8), "RGB").convert("RGBA")
        return self.backgrounds[key].copy()

    @staticmethod
    def matrix(call):
        x, y, angle, sx, sy = call["transform"]
        c, s = math.cos(angle), math.sin(angle)
        return np.array([[c*sx, -s*sy], [s*sx, c*sy]], float) * SS, np.array([x, y]) * SS

    @staticmethod
    def shape_points(matrix, translation, pts):
        return np.asarray(pts) @ matrix.T + translation

    @staticmethod
    def rgba(color):
        return tuple(round(max(0, min(1, v)) * 255) for v in color)

    @staticmethod
    def bounds(points, canvas, margin=1):
        lo = np.floor(np.min(points, axis=0) - margin).astype(int)
        hi = np.ceil(np.max(points, axis=0) + margin).astype(int)
        return (max(0, lo[0]), max(0, lo[1]),
                min(canvas.width, hi[0]), min(canvas.height, hi[1]))

    def primitive(self, canvas, call):
        args = call["args"]
        kind = call["type"]
        matrix, translation = self.matrix(call)
        fill = False
        width = 1
        if kind == "arc":
            p, radius, start, end, count, color, width, aa = args
            angles = np.linspace(start, end, max(2, count))
            pts = np.stack((np.cos(angles), np.sin(angles)), axis=1)*radius + p
        elif kind == "circle":
            p, radius, color, fill, width, aa = args
            angles = np.linspace(0, math.tau, max(48, int(radius*3)))
            pts = np.stack((np.cos(angles), np.sin(angles)), axis=1)*radius + p
        elif kind in ("polyline", "multiline"):
            pts, color, width, aa = args
        elif kind == "polygon":
            pts, color = args
            fill = True
        elif kind == "rect":
            rect, color, fill, width, aa = args
            x,y,w,h = rect
            pts = [[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]
        else:
            raise ValueError("Unsupported captured native primitive: " + kind)
        if len(pts) < 2:
            return
        transformed = self.shape_points(matrix, translation, pts)
        stroke = max(1, round(max(1., width) * math.sqrt(abs(np.linalg.det(matrix)))))
        x0,y0,x1,y1 = self.bounds(transformed,canvas,stroke+3)
        if x1<=x0 or y1<=y0:
            return
        patch = Image.new("RGBA",(x1-x0,y1-y0))
        draw = ImageDraw.Draw(patch)
        pts = [tuple(point-[x0,y0]) for point in transformed]
        color = self.rgba(color)
        if fill:
            draw.polygon(pts,fill=color)
        elif kind=="multiline":
            for i in range(0,len(pts)-1,2):
                draw.line(pts[i:i+2],fill=color,width=stroke)
        else:
            draw.line(pts,fill=color,width=stroke,joint="curve")
        canvas.alpha_composite(patch,(x0,y0))

    def texture(self, canvas, call):
        info, dst, src, tint, transpose, clip = call["args"]
        tex = self.asset(info)
        x,y,w,h=dst
        sx,sy,sw,sh=src
        if w<=0 or h<=0 or sw<=0 or sh<=0 or sx<0 or sy<0 or sx+sw>tex.width+.001 or sy+sh>tex.height+.001:
            raise ValueError("Invalid captured destination/source geometry")
        # Cache actual cell pixels; do not synthesize or select new cells.
        key=(info["path"],tuple(src),tuple(self.rgba(tint)),transpose)
        if key not in self.tinted:
            crop=tex.crop((sx,sy,sx+sw,sy+sh))
            if transpose:
                crop=crop.transpose(Image.Transpose.TRANSPOSE)
            pixels=np.asarray(crop,dtype=np.uint16)
            mul=np.asarray(self.rgba(tint),dtype=np.uint16)
            self.tinted[key]=Image.fromarray(((pixels*mul+127)//255).astype(np.uint8),"RGBA")
            if len(self.tinted)>512:
                self.tinted.pop(next(iter(self.tinted)))
        crop=self.tinted[key]
        matrix,translation=self.matrix(call)
        pts=self.shape_points(matrix,translation,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]])
        x0,y0,x1,y1=self.bounds(pts,canvas,2)
        if x1<=x0 or y1<=y0:
            return
        inverse=np.linalg.inv(matrix)
        scale=np.diag([crop.width/w,crop.height/h])
        mapping=scale@inverse
        origin=scale@(inverse@(np.array([x0,y0])-translation)-np.array([x,y]))
        # Canvas transform, source crop, modulate and draw order all come
        # from the actual native renderer; bilinear CPU reconstruction
        # approximates the CanvasItem texture sampling.
        data=(mapping[0,0],mapping[0,1],origin[0],mapping[1,0],mapping[1,1],origin[1])
        patch=crop.transform((x1-x0,y1-y0),Image.Transform.AFFINE,data,
                             Image.Resampling.BILINEAR,fillcolor=(0,0,0,0))
        canvas.alpha_composite(patch,(x0,y0))

    def frame(self, records, effect, frame):
        canvas=self.background(effect["focus"],records["viewport"],records["zoom"])
        for call in frame["calls"]:
            if call["type"]=="texture":
                self.texture(canvas,call)
            else:
                self.primitive(canvas,call)
        return canvas.resize(tuple(map(int,records["viewport"])),Image.Resampling.LANCZOS).convert("RGB")


def label(draw,xy,text,n,root,color=TEXT,bold=False):
    font=root/"ui"/("OpenSans-Semibold.ttf" if bold else "OpenSans-Regular.ttf")
    draw.text(xy,text,font=ImageFont.truetype(str(font),n),fill=color)


def matching_pair(base, updated, key):
    a=next(e for e in base["effects"] if e["key"]==key)
    b=next(e for e in updated["effects"] if e["key"]==key)
    if (a["focus"],a["durationTicks"],len(a["frames"])) != (b["focus"],b["durationTicks"],len(b["frames"])):
        raise ValueError("Before/after native fixture or clock differs: "+key)
    return a,b


def comparison_frame(compositor, base, updated, a,b, i, root):
    image=Image.new("RGB",(1320,548),INK)
    draw=ImageDraw.Draw(image)
    label(draw,(20,12),a["name"],28,root,GOLD,True)
    label(draw,(20,50),f"Before {base['revision'][:10]} · native draw commands",16,root,DIM,True)
    label(draw,(670,50),f"After {updated['revision'][:10]} · native draw commands + source art",16,root,DIM,True)
    image.paste(compositor.frame(base,a,a["frames"][i]),(15,78))
    image.paste(compositor.frame(updated,b,b["frames"][i]),(665,78))
    draw.rectangle((14,77,655,498),outline="#54707a",width=1)
    draw.rectangle((664,77,1305,498),outline="#54707a",width=1)
    clock=a["frames"][i]["ageTicks"]/10
    time_label=f"Workday aura loop sample · {clock:.2f}s" if a["kind"]=="workday" else f"Native event time {clock:.2f}s / {a['durationTicks']/10:.1f}s"
    label(draw,(20,510),time_label,15,root,TEXT)
    label(draw,(450,510),"CPU-composited engine terrain preview · not live gameplay",15,root,DIM)
    return image


def contact_sheet(compositor,base,updated,root,keys,path):
    # Each selected event is exactly the 40% native point for both
    # revisions, no invented pose or manually positioned particles.
    ncols=2
    w,h=1520,120+math.ceil(len(keys)/ncols)*302
    image=Image.new("RGB",(w,h),INK)
    draw=ImageDraw.Draw(image)
    label(draw,(24,14),"Original fantasy VFX · native draw-record comparison",32,root,GOLD,True)
    label(draw,(24,60),"Same engine map preview and zoom, actual event clock and draw order. CPU preview, not a live game screenshot.",18,root,DIM)
    label(draw,(24,88),f"Before {base['revision'][:12]}  /  After {updated['revision'][:12]}",15,root,DIM)
    for j,key in enumerate(keys):
        a,b=matching_pair(base,updated,key)
        x=24+(j%ncols)*748
        y=120+(j//ncols)*302
        label(draw,(x,y),a["name"],20,root,TEXT,True)
        i=min(len(a["frames"])-1,round((len(a["frames"])-1)*.4))
        label(draw,(x,y+28),"Before",15,root,DIM,True)
        label(draw,(x+367,y+28),"After",15,root,GOLD,True)
        fa=compositor.frame(base,a,a["frames"][i]).resize((358,235),Image.Resampling.LANCZOS)
        fb=compositor.frame(updated,b,b["frames"][i]).resize((358,235),Image.Resampling.LANCZOS)
        image.paste(fa,(x,y+51));image.paste(fb,(x+367,y+51))
        draw.rectangle((x,y+51,x+358,y+286),outline="#4c6d79",width=1)
        draw.rectangle((x+367,y+51,x+725,y+286),outline="#4c6d79",width=1)
    image.save(path,optimize=True)


def stage_sheet(compositor,updated,root,path):
    keys=["workshop","invokerStone","channelStone"]
    image=Image.new("RGB",(1500,1050),INK)
    draw=ImageDraw.Draw(image)
    label(draw,(28,16),"Actual textured spell stages",34,root,GOLD,True)
    label(draw,(28,66),"Source atlas pixels reconstructed from native draw records; center crops enlarged for inspection.",18,root,DIM)
    label(draw,(28,96),f"Native renderer {updated['revision'][:12]} · same field zoom and engine map preview, not gameplay capture.",15,root,DIM)
    for j,key in enumerate(keys):
        effect=next(e for e in updated["effects"] if e["key"]==key)
        y=132+j*300
        label(draw,(28,y),effect["name"],22,root,TEXT,True)
        for i,phase in enumerate([.12,.36,.60,.84]):
            index=round((len(effect["frames"])-1)*phase)
            frame=effect["frames"][index]
            at=28+i*367
            label(draw,(at,y+35),f"{frame['ageTicks']/10:.2f}s native event time",15,root,DIM)
            render=compositor.frame(updated,effect,frame)
            w,h=render.size
            # Crop only for inspection, retaining the same original field
            # zoom and positions in each native captured frame.
            crop=render.crop((w//2-134,h//2-134,w//2+134,h//2+50))
            image.paste(crop.resize((350,240),Image.Resampling.LANCZOS),(at,y+58))
            draw.rectangle((at,y+58,at+350,y+298),outline="#4c6d79",width=1)
    image.save(path,optimize=True)


def clip(compositor,base,updated,root,path):
    # 4.4s Stonewake + 2.4s Workshop Chorus + 1.6s of existing Workday
    # loop. Use the same actual frame clock for both, never slow motion.
    cases=[("invokerStone",None),("workshop",None),("workday",1.6)]
    command=["ffmpeg","-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","1320x548","-r",str(base["fps"]),"-i","-","-an","-c:v","libx264","-crf","18","-preset","fast","-pix_fmt","yuv420p","-movflags","+faststart",str(path)]
    process=subprocess.Popen(command,stdin=subprocess.PIPE)
    count=0
    try:
        for key,limit in cases:
            a,b=matching_pair(base,updated,key)
            n=len(a["frames"])-1 if limit is None else min(len(a["frames"])-1,round(limit*base["fps"]))
            for i in range(n):
                process.stdin.write(comparison_frame(compositor,base,updated,a,b,i,root).tobytes())
                count+=1
        process.stdin.close()
        if process.wait()!=0:
            raise RuntimeError("ffmpeg failed")
    except BaseException:
        process.kill()
        raise
    print(f"Silent recorded native effect comparison: {count} frames / {count/base['fps']:.2f}s")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline",required=True,type=Path)
    parser.add_argument("--updated",required=True,type=Path)
    parser.add_argument("--fixture",required=True,type=Path)
    parser.add_argument("--terrain",required=True,type=Path)
    parser.add_argument("--root",required=True,type=Path)
    parser.add_argument("--invoker-sheet",type=Path)
    parser.add_argument("--power-sheet",type=Path)
    parser.add_argument("--clip",type=Path)
    parser.add_argument("--stage-sheet",type=Path)
    args=parser.parse_args()
    base,updated,fixture=map(load_json,[args.baseline,args.updated,args.fixture])
    for rec in (base,updated):
        if rec["terrainSha256"]!=fixture["terrainSha256"] or rec["scenarioHash"]!=fixture["scenarioHash"]:
            raise ValueError("Native effect traces use different actual terrain")
    if (base["viewport"],base["zoom"],base["fps"])!=(updated["viewport"],updated["zoom"],updated["fps"]):
        raise ValueError("Native camera and sampling parameters differ")
    comp=Compositor(args.root,fixture,args.terrain)
    if args.invoker_sheet:contact_sheet(comp,base,updated,args.root,["invokerHush","invokerStone","invokerTide","invokerMend"],args.invoker_sheet)
    if args.power_sheet:contact_sheet(comp,base,updated,args.root,["harvest","mason","renewal","workshop","wayfarer","workday"],args.power_sheet)
    if args.stage_sheet:stage_sheet(comp,updated,args.root,args.stage_sheet)
    if args.clip:clip(comp,base,updated,args.root,args.clip)

if __name__=="__main__":
    main()
