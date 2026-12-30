#!/usr/bin/env python3
"""Review-only orthographic art bake from actual Godot nature mesh arrays.

This is a deterministic CPU approximation of nature.gdshader's existing
vertex-light and painted-material equations, not a live gameplay screenshot or
a GPU render. It writes candidate files only; never changes game atlas images.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SUPERSAMPLE = 2
SUN = np.array([1.0, 1.55, -0.42], dtype=np.float64)
SUN /= np.linalg.norm(SUN)
CAMERA = np.array([0.612372, 0.5, 0.612372], dtype=np.float64)
HALFWAY = SUN + CAMERA
HALFWAY /= np.linalg.norm(HALFWAY)
# Representative tile. Live meshes have deterministic per-tile variation,
# yaw and wind. A distant sprite is a still, so use one fixed phase and yaw.
PHASE = 1.25


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def smoothstep(a, b, val):
    t = np.clip((val - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def project(vertices, side, span, anchor):
    """Exact existing isometric camera projection and anchor, pixel units."""
    x, y, z = vertices.T
    scale = side / span
    return np.column_stack(
        ((x - z) * .707107 * scale + side * .5,
         ((x + z) * .353553 - .866025 * y) * scale + side * anchor)
    )


def vertex_attributes(vertices, normals, colors, uv):
    """Same sun, sky, material glint, contact and grain projection as shader."""
    axis = np.abs(normals)
    horizontal = axis[:, 1] > np.maximum(axis[:, 0], axis[:, 2])
    q = np.column_stack((np.where(horizontal, vertices[:, 0],
                                  np.where(axis[:, 0] > axis[:, 2],
                                           vertices[:, 2], vertices[:, 0])),
                         np.where(horizontal, vertices[:, 2], vertices[:, 1])))
    material = np.rint(uv[:, 0]).astype(np.int32)
    weights = np.tile(np.array([0.0, .22]), (len(vertices), 1))
    bark = material == 1
    leaves = material == 2
    stone = material == 3
    q[bark] *= np.array([1.8, .21])
    weights[bark] = [0., .9]
    x, y, z = vertices[leaves].T
    q[leaves] = np.column_stack((.707107 * (x-z),
                                .866025*y-.353553*(x+z))) * 1.44 + PHASE
    weights[leaves] = [1.04, .16]
    q[stone] *= np.array([.54, 1.26])
    weights[stone] = [.33, .68]
    sun = np.maximum(0., normals @ SUN)
    sun[leaves] = .16 + .74 * sun[leaves]
    sky = .44 + .16 * normals[:, 1]
    lit = sky[:, None] * np.array([.87, .96, 1.08]) + sun[:, None] * np.array([.83, .78, .67])
    glint = np.maximum(0., normals @ HALFWAY)**16 * uv[:, 1]
    contact = .58 + .42 * smoothstep(0., .25, vertices[:, 1])
    variation = .94 + .10 * ((math.sin(PHASE)*171.31) % 1.0)
    tint = (colors[:, :3] * lit * variation + glint[:, None] * .47) * contact[:, None]
    return q, tint, weights


def mip_chain(image):
    image = image.convert("RGB")
    levels = [np.asarray(image, dtype=np.float64)/255.]
    while image.width > 1 or image.height > 1:
        image = image.resize((max(1,image.width//2), max(1,image.height//2)),
                             Image.Resampling.BOX)
        levels.append(np.asarray(image, dtype=np.float64)/255.)
    return levels


def sample_level(level, uv):
    """Bilinear repeat, texel centers matching normalized GPU sampling."""
    h, w, _ = level.shape
    x = (uv[:, 0] % 1.) * w - .5
    y = (uv[:, 1] % 1.) * h - .5
    ix, iy = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    fx, fy = (x-ix)[:, None], (y-iy)[:, None]
    a = level[iy % h, ix % w]
    b = level[iy % h, (ix+1) % w]
    c = level[(iy+1) % h, ix % w]
    d = level[(iy+1) % h, (ix+1) % w]
    return (a*(1.-fx)+b*fx)*(1.-fy)+(c*(1.-fx)+d*fx)*fy


def sample_mips(levels, uv, uv_corners, xy_corners):
    """Approximate trilinear sampling from affine screen derivatives."""
    matrix = xy_corners[1:] - xy_corners[0]
    determinant = np.linalg.det(matrix)
    if abs(determinant) < 1e-8:
        return sample_level(levels[0], uv)
    gradient = np.linalg.solve(matrix, uv_corners[1:] - uv_corners[0])
    h, w, _ = levels[0].shape
    texel = gradient * np.array([w,h])
    rho = max(1., np.linalg.norm(texel[0]), np.linalg.norm(texel[1]))
    lod = float(np.clip(np.log2(rho), 0, len(levels)-1))
    lo = int(lod)
    hi = min(lo+1,len(levels)-1)
    a = sample_level(levels[lo],uv)
    if hi==lo:
        return a
    return a*(1.-(lod-lo))+sample_level(levels[hi],uv)*(lod-lo)


def validate_model(model):
    v = np.asarray(model["vertices"], dtype=np.float64)
    n = np.asarray(model["normals"], dtype=np.float64)
    c = np.asarray(model["colors"], dtype=np.float64)
    uv = np.asarray(model["uv"], dtype=np.float64)
    paint = np.asarray(model["paint"], dtype=np.float64)
    if (v.ndim!=2 or v.shape[1:]!=(3,) or len(v)%3 or not len(v)
            or n.shape!=v.shape or c.shape!=(len(v),4)
            or uv.shape!=(len(v),2) or paint.shape!=(len(v),)):
        raise ValueError("Malformed actual mesh arrays")
    if not all(np.isfinite(a).all() for a in [v,n,c,uv,paint]):
        raise ValueError("Non-finite actual mesh data")
    if (np.any(np.abs(paint - np.rint(paint))>1e-6)
            or np.any(paint<0) or np.any(paint>16)
            or np.any(np.ptp(paint.reshape(-1,3),axis=1)>0)):
        raise ValueError("Malformed texture layer selector")
    return v,n,c,uv,np.rint(paint).astype(np.int32)


def render(model, book, layers, fallback, supersample=SUPERSAMPLE):
    """Rasterize actual triangles, interpolated shade, depth and UV; no invented art."""
    v,n,c,uv,paint = validate_model(model)
    side = int(book["side"])
    span,anchor = float(book["span"]),float(book["anchor"])
    full = side * supersample
    xy = project(v,full,span,anchor)
    # Do not silently clip candidate art. Existing atlas metadata is retained.
    minxy,maxxy = xy.min(axis=0),xy.max(axis=0)
    if np.any(minxy<0.) or np.any(maxxy>full):
        raise ValueError(f"Mesh {model['kind']}/{model['stage']} overflows existing atlas cell; {minxy}..{maxxy}")
    depth = v @ CAMERA
    q, tint, weights = vertex_attributes(v,n,c,uv)
    canvas=np.zeros((full,full,4),dtype=np.uint8)
    zbuffer=np.full((full,full),-np.inf)
    for i in range(0,len(v),3):
        sl=slice(i,i+3)
        p=xy[sl]
        # Both sides are drawable in the original shader.
        den=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(den)<1.e-10:
            continue
        minx,miny=np.maximum(0,np.floor(p.min(axis=0)).astype(np.int32))
        maxx,maxy=np.minimum(full-1,np.ceil(p.max(axis=0)).astype(np.int32))
        if minx>maxx or miny>maxy:
            continue
        yy,xx=np.mgrid[miny:maxy+1,minx:maxx+1]
        xx,yy=xx+.5,yy+.5
        a=((p[1,1]-p[2,1])*(xx-p[2,0])+(p[2,0]-p[1,0])*(yy-p[2,1]))/den
        b=((p[2,1]-p[0,1])*(xx-p[2,0])+(p[0,0]-p[2,0])*(yy-p[2,1]))/den
        bary=np.stack([a,b,1-a-b],axis=-1)
        inside=np.all(bary>=-1.e-9,axis=-1)
        # Like the previous sprite bake's clipping plane: below-ground bits
        # remain hidden instead of floating over the terrain.
        inside &= bary@v[sl,1]>=-1.e-6
        z=bary@depth[sl]
        region=zbuffer[miny:maxy+1,minx:maxx+1]
        visible=inside & (z>region)
        if not visible.any():
            continue
        bary=bary[visible]
        qi=bary@q[sl]
        shade=bary@tint[sl]
        # Surface IDs and array layer IDs are uniform within these faces.
        mat=int(round(uv[i,0]))
        layer=paint[i]-1
        if layer>=0:
            qc=q[sl].copy()
            if mat==0:
                qi*=.68
                qc*=.68
            tex=sample_mips(layers[layer],qi,qc,p)
            strength=1.16 if mat==2 else (1.08 if mat==1 else .92)
            grain=np.clip(1.+(tex-.5)*strength,.48,1.55)
        else:
            tex=sample_mips(fallback,qi,q[sl],p)[:,:2]
            detail=bary@weights[sl]
            grain=1.+((tex-np.array([.435,.5]))*detail).sum(axis=1)[:,None]
        color=np.clip(shade*grain,0.,1.)
        # Nature never carries player colors. Match the contributor sprite
        # baker's suppression of blue pixels that trigger owner recolor.
        bad=(color[:,2]>color[:,0]*1.3)&(color[:,2]>color[:,1]*1.14)
        color[bad,2]=np.minimum(color[bad,2],np.minimum(color[bad,0]*1.28,color[bad,1]*1.12))
        target=canvas[miny:maxy+1,minx:maxx+1]
        target[visible,:3]=np.rint(color*255.).astype(np.uint8)
        target[visible,3]=255
        region[visible]=z[visible]
    image=Image.fromarray(canvas,"RGBA")
    if supersample>1:
        # Resize premultiplied so clear pixels never produce black fringes.
        image=image.convert("RGBa").resize((side,side),Image.Resampling.LANCZOS).convert("RGBA")
    return image


def alpha_mask(image):
    return np.asarray(image.getchannel("A"))>=82


def metrics_for(image,reference=None):
    alpha=alpha_mask(image)
    points=np.argwhere(alpha)
    if not len(points):
        raise ValueError("Empty painted sprite")
    y0,x0=points.min(axis=0)
    y1,x1=points.max(axis=0)
    h,w=alpha.shape
    if x0==0 or y0==0 or x1==w-1 or y1==h-1:
        raise ValueError("Opaque art touches an existing atlas cell border")
    metrics={"opaque_pixels":int(alpha.sum()),"bounds":[int(x0),int(y0),int(x1+1),int(y1+1)]}
    if reference is not None:
        other=alpha_mask(reference)
        union=(alpha|other).sum()
        metrics["reference_alpha_iou"]=round(float((alpha&other).sum()/max(union,1)),5)
    return metrics


def compose_contact(cells,book,reference):
    """Actual sprites on a neutral grass swatch; no gameplay narrative."""
    width,height=264,264
    rows=math.ceil(len(cells)/4)
    panel=Image.new("RGB",(4*width,rows*height+52),(27,36,26))
    draw=ImageDraw.Draw(panel)
    draw.text((12,10),"Source-mesh CPU art proof — not a gameplay screenshot",fill=(234,233,221))
    draw.text((12,29),"Existing / candidate, same anchors and camera" if reference else "Candidate, same game anchors and camera",fill=(194,211,183))
    side=int(book["side"])
    for i,(key,stage,slot,image) in enumerate(cells):
        ox=(i%4)*width; oy=(i//4)*height+52
        draw.rectangle((ox+4,oy+4,ox+width-5,oy+height-5),outline=(93,111,85),fill=(77,103,62))
        title=f"{book['names'][str(key)]} {key} / stage {stage}"
        draw.text((ox+10,oy+10),title,fill=(245,244,228))
        if reference is not None:
            sx=slot%int(book["cols"])*side
            sy=slot//int(book["cols"])*side
            old=reference.crop((sx,sy,sx+side,sy+side)).resize((120,120),Image.Resampling.LANCZOS)
            new=image.resize((120,120),Image.Resampling.LANCZOS)
            panel.paste(old,(ox+9,oy+76),old)
            panel.paste(new,(ox+135,oy+76),new)
            draw.text((ox+17,oy+222),"Existing",fill=(235,240,221))
            draw.text((ox+147,oy+222),"Candidate",fill=(235,240,221))
        else:
            new=image.resize((226,226),Image.Resampling.LANCZOS)
            panel.paste(new,(ox+19,oy+30),new)
    return panel


def self_test():
    v=np.array([[0.,0.,.5],[-.5,0.,-.5],[.5,1.,0.]])
    center=project(np.array([[0.,0.,0.]]),344,5.3292,.6995)[0]
    assert np.allclose(center,[172,344*.6995])
    model={"kind":1,"stage":0,"slot":0,"vertices":v,
           "normals":[[0.,1.,0.]]*3,"colors":[[.8,.45,.2,0.]]*3,
           "uv":[[2.,0.]]*3,"paint":[1,1,1]}
    gray=Image.new("RGB",(32,32),(128,128,128))
    layers=[mip_chain(gray)]*16
    book={"side":64,"span":5.3292,"anchor":.6995}
    result=render(model,book,layers,mip_chain(gray))
    metrics=metrics_for(result)
    assert metrics["opaque_pixels"]>0
    arr=np.asarray(result)
    mask=alpha_mask(result)
    assert np.all(arr[mask,0]>arr[mask,2])
    q=np.array([[.25,.25],[1.25,-.75]])
    assert np.allclose(sample_level(layers[0][0],q),sample_level(layers[0][0],q%1))
    try:
        render({**model,"paint":[1,2,1]},book,layers,mip_chain(gray))
        raise AssertionError("Malformed face layer not rejected")
    except ValueError:
        pass
    print("Pass: CPU projection anchors, actual triangle raster kernel, repeated material sampling, malformed face layers")
    

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir",type=Path)
    parser.add_argument("--output-dir",type=Path)
    parser.add_argument("--reference",type=Path,help="Optional contributor or current derived atlas for alpha/visual comparison")
    parser.add_argument("--self-test",action="store_true")
    parser.add_argument("--replace",action="store_true",help="Allow overwriting prior candidate outputs only")
    args=parser.parse_args()
    if args.self_test:
        self_test()
        return
    if args.input_dir is None or args.output_dir is None:
        parser.error("Provide --input-dir and --output-dir")
    records=args.input_dir/"nature-meshes.json"
    data=json.loads(records.read_text())
    if data.get("version")!=1:
        raise ValueError("Unsupported native export version")
    book=data["book"]
    side,cols,rows=(int(book[key]) for key in ("side","cols","rows"))
    if side<=0 or side>1024 or cols<=0 or cols>32 or rows<=0 or rows>32:
        raise ValueError("Unsafe atlas dimensions")
    expected={(int(key),stage):int(slot) for key,slots in book["kinds"].items() for stage,slot in enumerate(slots)}
    if len(set(expected.values()))!=len(expected) or any(slot<0 or slot>=cols*rows for slot in expected.values()):
        raise ValueError("Malformed expected sprite slots")
    models=data["models"]
    actual={(int(m["kind"]),int(m["stage"])):int(m["slot"]) for m in models}
    if actual!=expected or len(models)!=len(expected):
        raise ValueError("Native mesh export does not match atlas slot metadata")
    paint_names=[args.input_dir/f"paint-{i:02d}.png" for i in range(16)]
    layers=[mip_chain(Image.open(path)) for path in paint_names]
    fallback=mip_chain(Image.open(args.input_dir/"grain.png"))
    reference=Image.open(args.reference).convert("RGBA") if args.reference is not None else None
    if reference is not None and reference.size!=(side*cols,side*rows):
        raise ValueError("Reference image does not match existing atlas dimensions")
    sheet=Image.new("RGBA",(side*cols,side*rows))
    cells=[]
    metrics=[]
    for model in sorted(models,key=lambda m:m["slot"]):
        key,stage,slot=[int(model[k]) for k in ("kind","stage","slot")]
        image=render(model,book,layers,fallback)
        x=slot%cols*side; y=slot//cols*side
        ref=reference.crop((x,y,x+side,y+side)) if reference is not None else None
        m=metrics_for(image,ref)
        metrics.append({"kind":key,"stage":stage,"slot":slot,**m})
        sheet.paste(image,(x,y))
        cells.append((key,stage,slot,image))
    args.output_dir.mkdir(parents=True,exist_ok=True)
    candidate=args.output_dir/"nature-candidate.png"
    manifest=args.output_dir/"nature-candidate.json"
    contact=args.output_dir/"nature-contact-sheet.png"
    if not args.replace and any(p.exists() for p in [candidate,manifest,contact]):
        raise FileExistsError("Review outputs already exist; use --replace if intended")
    sheet.save(candidate)
    compose_contact(cells,book,reference).save(contact)
    result={"note":"Source-backed CPU review candidate; not a live game screenshot or GPU render.",
            "native_mesh_export_sha256":sha256(records),
            "material_layer_sha256":[sha256(p) for p in paint_names],
            "candidate_sha256":sha256(candidate),
            "reference_sha256":sha256(args.reference) if reference is not None else None,
            "preserved_metadata":book,"sprites":metrics}
    manifest.write_text(json.dumps(result,indent=2)+"\n")
    print(f"Rendered {len(cells)} actual source-mesh sprite stages, {cols}x{rows}, cell {side}px, existing span {book['span']} and anchor {book['anchor']}")
    print("Review files:",candidate,manifest,contact)


if __name__=="__main__":
    main()
