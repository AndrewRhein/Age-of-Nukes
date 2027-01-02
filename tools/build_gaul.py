#!/usr/bin/env python3
"""Original Colossal Ancient Gaul / Armorica scenario (#616).
Pinned public-domain geographic vectors; historical civilian presentation names.
No source image artwork, map boundaries, characters, or real facilities copied.
"""
import argparse, concurrent.futures, json, math, random, unicodedata, re
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, label, uniform_filter
from PIL import Image, ImageDraw, ImageFont
import build_caribbean as common

N,SS=448,4
WEST,EAST,SOUTH,NORTH=-7.2,10.8,40.7,52.7
common.WEST,common.EAST,common.SOUTH,common.NORTH=WEST,EAST,SOUTH,NORTH
project,geo,load,raster,gutter,terrain_runs=common.project,common.geo,common.load,common.raster,common.gutter,common.terrain_runs
HASHES=common.HASHES
# Historical civilian names, mapped to approximate modern population-center
# coordinates for presentation only. Bibracte is a broad public heritage region.
CITY_PAIRS={"Lutetia":"Paris","Avaricum":"Bourges","Cenabum":"Orléans","Vesontio":"Besançon",
 "Massalia":"Marseille","Narbo Martius":"Narbonne","Tolosa":"Toulouse","Burdigala":"Bordeaux",
 "Durocortorum":"Reims","Aquae Sextiae":"Aix-en-Provence","Bibracte":None}
EXTRA={"Condate":"Rennes","Nemetocenna":"Arras","Vienna":"Vienne","Avennio":"Avignon",
 "Nemausus":"Nîmes","Limonum":"Poitiers","Cenomanum":"Le Mans","Cabillonum":"Chalon-sur-Saône"}
# Broad game-only anchors, not coordinates of actual sites.
OTHER_STARTS=[(6.0,46.5),(1.0,43.8),(2.3,49.7),(4.7,43.8),(-.8,45.4),(0.5,46.9),
 (3.1,47.5),(5.1,49.7),(7.0,48.6),(8.3,44.9),(0.0,48.6)]
CAMP_SPECS=[("Compendium",30,-13),("Laudanum",32,16),("Totorum",5,30),("Aquarium",-25,13)]

def names(features):
 def norm(x):return "".join(c for c in unicodedata.normalize("NFKD",str(x).lower()) if not unicodedata.combining(c))
 requested={norm(v):k for k,v in {**CITY_PAIRS,**EXTRA}.items() if v}
 rows={}
 for f in features:
  p=f["properties"]; lon,lat=f["geometry"]["coordinates"][:2]
  if not WEST<lon<EAST or not SOUTH<lat<NORTH:continue
  keys={norm(p.get(k) or "") for k in ("name","nameascii","namealt")}
  for key in keys&requested.keys():
   name=requested[key];score=int(p.get("pop_max") or 0)
   if name not in rows or score>rows[name][0]:rows[name]=(score,*project(lon,lat))
 # General rounded civilian location fallbacks where the small-place source omits a town.
 fallback={"Lutetia":(2.35,48.85),"Avaricum":(2.40,47.08),"Cenabum":(1.90,47.90),"Vesontio":(6.02,47.24),"Massalia":(5.37,43.30),"Narbo Martius":(3.00,43.18),"Tolosa":(1.44,43.60),"Burdigala":(-.58,44.84),"Durocortorum":(4.03,49.25),"Aquae Sextiae":(5.45,43.53),"Bibracte":(4.035,46.924)}
 for name,coords in fallback.items():rows.setdefault(name,(0,*project(*coords)))
 return {name:[round(p[1],2),round(p[2],2)] for name,p in rows.items()}

def choose_village(land):
 dry=distance_transform_edt(land); yy,xx=np.indices((N,N))
 # Region centers occupy a generous contiguous dry area, including allowance
 # for natural shore contours. Exact footprint tests further validate each.
 near=np.argwhere((dry>=18)&(xx>=project(-4.3,0)[0])&(xx<=project(-1.75,0)[0])&(yy>=project(0,48.7)[1])&(yy<=project(0,47.6)[1]))
 target=np.array(project(-3.15,48.22))[::-1]
 near=sorted(near,key=lambda v:float(np.sum((v-target)**2)))
 field=uniform_filter(land.astype(float),size=21,mode="constant")
 pool=np.argwhere((field>.88)&(dry>=8)&(xx>=project(-5.15,0)[0])&(xx<=project(-.65,0)[0])&(yy>=project(0,49.05)[1])&(yy<=project(0,47.0)[1]))
 def overlap(a,b):return not(a[0]+a[2]+2<=b[0] or b[0]+b[2]+2<=a[0] or a[1]+a[3]+2<=b[1] or b[1]+b[3]+2<=a[1])
 best=None;counts=[]
 for cy,cx in near[:1500]:
  cx,cy=int(cx),int(cy)
  village=[cx-14,cy-14,29,29]
  zones=[{"name":"Armorican Village","center":[cx,cy],"rect":village}]
  base_loss=float(np.sum((np.array([cy,cx])-target)**2))*.8
  if best is not None and base_loss>best[0]:break
  options={}
  for name,dx,dy in CAMP_SPECS:
   desired=np.array([cy+dy,cx+dx]);dist=np.sum((pool-desired)**2,axis=1)
   vx=pool[:,1]-cx;vy=pool[:,0]-cy
   if name=="Compendium":direction=(vx>=12)&(vy<=-2)
   elif name=="Laudanum":direction=(vx>=15)&(vy>=3)
   elif name=="Totorum":direction=(vy>=17)&(np.abs(vx)<=38)
   else:direction=(vx<=-11)&(vy>=-8)
   valid=pool[direction&(dist<=42**2)];scores=dist[direction&(dist<=42**2)]
   opts=[]
   for k in np.argsort(scores):
    y,x=map(int,valid[k]);rect=[x-10,y-10,21,21]
    if overlap(rect,village):continue
    opts.append((float(scores[k]),{"name":name,"center":[x,y],"rect":rect}))
    if len(opts)>=18:break
   options[name]=opts
  counts.append([len(v) for v in options.values()])
  if any(not v for v in options.values()):continue
  # Backtracking avoids a greedy choice crowding a neighboring camp.
  order=sorted(options,key=lambda k:len(options[k]))
  def solve(depth,chosen,loss):
   nonlocal best
   if best is not None and loss>=best[0]:return
   if depth==len(order):
    ordered=zones+[next(z for z in chosen if z["name"]==name) for name,_,_ in CAMP_SPECS]
    best=(loss,ordered);return
   for cost,z in options[order[depth]]:
    if any(overlap(z["rect"],v["rect"]) for v in chosen):continue
    solve(depth+1,chosen+[z],loss+cost)
  solve(0,[],base_loss)
 assert best is not None,("No separated playable Armorican village-and-four-camp arrangement",len(near),len(pool),np.max(counts,axis=0).tolist() if counts else [])
 return best[1]

def geography(data):
 land=(raster(data["land"]["features"])>=.40)|(raster(data["minor_islands"]["features"])>=.15)
 land &= raster(data["lakes"]["features"])<.45
 gutter(land);orig=land.copy();labels,_=label(land);yy,xx=np.indices((N,N))
 # A few significant island destinations. Keep source component outlines
 # unless a local addition is needed for usable game base scale.
 targets=[("Corsica",9.1,42.15,10,8,450),("Belle-Île",-3.16,47.32,8,15,300)]
 infos=[];ids=[]
 for name,lon,lat,goal,cap,area in targets:
  cx,cy=project(lon,lat);score=np.where(land,(xx-cx)**2+(yy-cy)**2,np.inf);y,x=map(int,np.unravel_index(np.argmin(score),score.shape));k=int(labels[y,x])
  assert score[y,x]<25 and k not in ids,("Missing named island",name)
  ids.append(k)
 counts=np.bincount(labels.ravel());protected=np.isin(labels,[i for i,c in enumerate(counts) if i and (c>=90 or i in ids)])
 grown=land.copy()
 for (name,lon,lat,goal,cap,area),k in zip(targets,ids):
  island=labels==k;other=protected&~island
  dist=distance_transform_edt(~island);otherdist=distance_transform_edt(~other)
  allowed=(otherdist>=3)&(dist+2<=otherdist)
  gutter(allowed)
  for r in range(cap+1):
   cand=island|((dist<=r)&allowed);dry=distance_transform_edt(cand);mx=float(dry.max())
   if cand.sum()>=area and mx>=goal:break
  assert cand.sum()>=area and mx>=goal,("Island cannot support play",name,int(cand.sum()),mx)
  grown|=cand;y,x=map(int,np.unravel_index(np.argmax(dry),dry.shape))
  infos.append({"name":name,"center":[x,y],"sourceTiles":int(island.sum()),"adaptedTiles":int(cand.sum()),"growthTiles":r,"dryRadius":round(mx,2)})
 final,_=label(grown);components=[int(final[p["center"][1],p["center"][0]]) for p in infos]
 assert len(set(components))==len(components)
 zones=choose_village(grown)
 for p in infos:p["componentTiles"]=int((final==final[p["center"][1],p["center"][0]]).sum())
 # Village played by seat 0; all remaining seats spaced across the core and
 # clear of the four independent local camp aprons.
 depth=distance_transform_edt(grown)
 centers=np.column_stack(np.where(depth>=18)[::-1]);starts=[zones[0]["center"]]
 for lon,lat in OTHER_STARTS:
  x,y=project(lon,lat);ds=((centers[:,0]-x)**2+(centers[:,1]-y)**2).astype(float)
  for a,b in starts:ds[((centers[:,0]-a)**2+(centers[:,1]-b)**2)<34**2]=float("inf")
  for z in zones[1:]:
   a,b=z["center"];ds[((centers[:,0]-a)**2+(centers[:,1]-b)**2)<36**2]=float("inf")
  i=int(np.argmin(ds));assert ds[i]<=50**2,("No regional start",lon,lat,float(ds[i]))
  starts.append([int(v) for v in centers[i]])
 deep=(raster(data["bathymetry_K_200"]["features"])>=.45)&~grown
 sea,_=label(~grown);mainsea=int(np.argmax(np.bincount(sea.ravel())[1:])+1);toland=distance_transform_edt(~grown)
 for p in infos:
  x,y=p["center"];c=final[y,x];own=distance_transform_edt(final!=c)
  opt=(sea==mainsea)&(toland>=3)&(own<=8)&(own>=3)
  score=np.where(opt,np.hypot(xx-x,yy-y)+np.where(deep,0,3.5),np.inf);by,bx=map(int,np.unravel_index(np.argmin(score),score.shape))
  assert np.isfinite(score[by,bx]),("No navigable island water",p["name"])
  deep|=((xx-bx)**2+(yy-by)**2<=4**2)&~grown;p["launchWater"]=[bx,by]
 deep[:3]=True;deep[-3:]=True;deep[:,:3]=True;deep[:,-3:]=True
 brush=np.where(grown,0,np.where(deep,2,1));brush[0]=brush[-1]=0;brush[:,0]=brush[:,-1]=0
 return orig,grown,brush,starts,infos,zones,final

def resources(land,starts,infos,zones,labels):
 rng=random.Random(616);yy,xx=np.indices((N,N));d=distance_transform_edt(land)
 safe=land&(d>=2);nearstart=np.full((N,N),np.inf)
 for x,y in starts:nearstart=np.minimum(nearstart,np.hypot(xx-x,yy-y))
 safe&=nearstart>27
 for z in zones:
  x,y,w,h=z["rect"];safe[max(0,y-2):min(N,y+h+2),max(0,x-2):min(N,x+w+2)]=False
 for p in infos:
  x,y=p["center"];safe&=(np.hypot(xx-x,yy-y)>8)
 occupied=set();forbidden=set();oil=[];out=[]
 def add(x,y,k,stock):
  if not (2<=x<N-2 and 2<=y<N-2 and safe[y,x]):return False
  if (x,y) in occupied or (x,y) in forbidden:return False
  if k=="oil":
   if d[y,x]<3 or any(math.hypot(x-u,y-v)<14 for u,v in oil):return False
   if any((x+dx,y+dy) in occupied for dx in range(-2,3) for dy in range(-2,3)):return False
   oil.append((x,y));forbidden.update((x+dx,y+dy) for dx in range(-2,3) for dy in range(-2,3))
  occupied.add((x,y));out.append([x,y,k,stock]);return True
 for p in infos+zones:
  x,y=p["center"];c=labels[y,x];distance=np.hypot(xx-x,yy-y)
  pts=list(zip(*np.where(safe&(labels==c)&(distance<=35))))
  rng.shuffle(pts)
  placed=[]
  for k,count,stock in [("food",6,220),("timber",9,300),("steel",4,450)]:
   n=0
   for a,b in pts:
    if n>=count:break
    if add(int(b),int(a),k,stock):n+=1
   placed.append(n)
  assert min(placed)>0,("Local supplies missing",p["name"],placed)
  p["localResources"]=sum(placed)
 pts=np.column_stack(np.where(safe)[::-1]);lon=WEST+pts[:,0]/N*(EAST-WEST);lat=NORTH-pts[:,1]/N*(NORTH-SOUTH);inland=d[pts[:,1],pts[:,0]]
 wave=1+.27*np.sin(lon*2.2+lat*1.1)*np.cos(lat*.9)
 # Broad synthetic farming/forest/mineral suitability; no real extraction data.
 upland=np.exp(-((lat-45.2)/3.1)**2-((lon-6.6)/4.1)**2)+.7*np.exp(-((lat-42.8)/1.3)**2-((lon-1.1)/4.5)**2)
 weights={"timber":(.7+np.minimum(inland,14)/9+.2*np.clip((lat-45)/4,0,1))*wave,
          "food":(.6+1.2/(1+inland/16)+.5*np.exp(-((lat-47)/2.5)**2))*wave,
          "steel":(.5+upland+.2*np.minimum(inland,12)/12)*wave}
 for k,target,per,stock,radius in [("timber",1110,17,260,6),("food",420,7,190,5),("steel",330,5,410,4)]:
  cumulative=np.cumsum(weights[k]);centers=[]
  for _ in range(5000):
   if sum(a[2]==k for a in out)>=target:break
   i=int(np.searchsorted(cumulative,rng.random()*cumulative[-1]));cx,cy=map(int,pts[i])
   if any(math.hypot(cx-a,cy-b)<8 for a,b in centers):continue
   centers.append((cx,cy));c=labels[cy,cx]
   items=[(cx+dx,cy+dy) for dx in range(-radius,radius+1) for dy in range(-radius,radius+1) if dx*dx+dy*dy<=radius*radius];rng.shuffle(items);done=0
   for x,y in items:
    if done>=per or sum(a[2]==k for a in out)>=target:break
    if 0<=x<N and 0<=y<N and labels[y,x]==c and add(x,y,k,stock+rng.randrange(0,90,10)):done+=1
 for _ in range(2000):
  if len(oil)>=20:break
  x,y=map(int,pts[rng.randrange(len(pts))])
  add(x,y,"oil",6400)
 assert len(out)==1880,len(out)
 return sorted(out,key=lambda a:(a[1],a[0]))


# Native river brush revision (#626). These are generalized game water cells
# from the pinned geographic data, not a survey or a reconstruction of
# contemporary navigational facilities.
RIVER_NAMES={
 "loire":"Loire","seine":"Seine","garonne":"Garonne","rhone":"Rhône","rhine":"Rhine",
 "rhein":"Rhine","saone":"Saône","meuse":"Meuse","marne":"Marne","moselle":"Moselle",
 "dordogne":"Dordogne","allier":"Allier","vienne":"Vienne","cher":"Cher",
 "oise":"Oise","vilaine":"Vilaine","tarn":"Tarn","lot":"Lot"
}
def river_norm(value):
 return "".join(c for c in unicodedata.normalize("NFKD",str(value or "").lower()) if not unicodedata.combining(c)).strip()
def river_name(feature):
 p=feature["properties"]
 for key in ("name","name_en","name_alt","name_ascii","nameascii","name_fr"):
  v=river_norm(p.get(key))
  if v in RIVER_NAMES:return RIVER_NAMES[v]
  for part in re.split(r"[/;|]",v):
   if part.strip() in RIVER_NAMES:return RIVER_NAMES[part.strip()]
 return None
def grid_walk(a,b):
 x,y=map(lambda v:int(round(v)),a);ex,ey=map(lambda v:int(round(v)),b)
 dx,dy=abs(ex-x),abs(ey-y);sx=1 if ex>x else -1;sy=1 if ey>y else -1;ix=iy=0
 yield x,y
 while ix<dx or iy<dy:
  if ix<dx and (iy>=dy or (2*ix+1)*dy<=(2*iy+1)*dx):
   x+=sx;ix+=1
  else:y+=sy;iy+=1
  yield x,y

def add_playable_rivers(land,brush,starts,zones,labels,features):
 from heapq import heappush,heappop
 yy,xx=np.indices((N,N));main=labels[starts[0][1],starts[0][0]]
 dry_land=land.copy();domain=land&(labels==main)
 safe=domain.copy();apron=np.zeros_like(land)
 for x,y in starts:apron|=((xx-x)**2+(yy-y)**2<=19.5**2)
 # Keep the village's exact established starter kit untouched. A short
 # local bend around a protected start retains a coherent source course.
 for z in zones:
  if z["name"]=="Armorican Village":
   x,y,w,h=z["rect"];apron[y:y+h,x:x+w]=True
 safe&=~apron
 source_coast=distance_transform_edt(domain)
 def reroute(a,b):
  ax,ay=a;bx,by=b
  if not (0<=ax<N and 0<=ay<N and 0<=bx<N and 0<=by<N and domain[ay,ax] and domain[by,bx]):return None
  if not (safe[ay,ax] and safe[by,bx]):return None
  # Restrict to local neighborhood; no continent-wide invented courses.
  x0=max(2,min(ax,bx)-23);x1=min(N-3,max(ax,bx)+23)
  y0=max(2,min(ay,by)-23);y1=min(N-3,max(ay,by)+23)
  heap=[(abs(ax-bx)+abs(ay-by),0,ax,ay)];best={(ax,ay):0};prev={}
  while heap:
   _,d,x,y=heappop(heap)
   if best[(x,y)]!=d:continue
   if (x,y)==b:
    path=[b]
    while path[-1]!=a:path.append(prev[path[-1]])
    return path[::-1]
   for qx,qy in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
    if not(x0<=qx<=x1 and y0<=qy<=y1 and safe[qy,qx]):continue
    # Prefer medial dry land rather than turning river into a coast notch.
    nd=d+1+(0.4 if source_coast[qy,qx]<2 else 0)
    if nd<best.get((qx,qy),math.inf):
     best[(qx,qy)]=nd;prev[(qx,qy)]=(x,y);heappush(heap,(nd+abs(qx-bx)+abs(qy-by),nd,qx,qy))
  return None
 paths={};source_paths={};seen_names=set();bends=0;dry_breaks=0
 for f in features:
  name=river_name(f)
  if not name:continue
  g=f["geometry"];lines=[g["coordinates"]] if g["type"]=="LineString" else g["coordinates"] if g["type"]=="MultiLineString" else []
  for line in lines:
   if len(line)<2:continue
   coords=[project(*q[:2]) for q in line]
   if not any(1<x<N-1 and 1<y<N-1 for x,y in coords):continue
   path=[]
   for a,b in zip(coords,coords[1:]):
    for xy in grid_walk(a,b):
     if not path or path[-1]!=xy:path.append(xy)
   # Protect the immutable rim and existing coast; split off non-mainland
   # segments, retaining near-source river termini at their actual coastline.
   local=[];chunks=[]
   for x,y in path:
    if 2<=x<N-2 and 2<=y<N-2 and domain[y,x]:local.append((x,y))
    elif local:chunks.append(local);local=[]
   if local:chunks.append(local)
   for chunk in chunks:
    if len(chunk)<3:continue
    source_paths.setdefault(name,[]).append(chunk)
    # Replace only masked stretches bracketed by real dry endpoints.
    fixed=[];i=0
    while i<len(chunk):
     x,y=chunk[i]
     if safe[y,x]:fixed.append((x,y));i+=1;continue
     a=i
     while i<len(chunk) and not safe[chunk[i][1],chunk[i][0]]:i+=1
     alt=reroute(chunk[a-1],chunk[i]) if a>0 and i<len(chunk) else None
     if alt and len(alt)<=max(12,4*(i-a)+20):
      fixed.extend(alt[1:-1]);bends+=1
     else:dry_breaks+=i-a
    # Re-split deliberate opening-apron gaps; never silently paint across them.
    local=[]
    for xy in fixed:
     if local and abs(local[-1][0]-xy[0])+abs(local[-1][1]-xy[1])>1:
      if len(local)>=3:paths.setdefault(name,[]).append(local)
      local=[]
     if not local or xy!=local[-1]:local.append(xy)
    if len(local)>=3:paths.setdefault(name,[]).append(local)
    seen_names.add(name)
 # Reconnect source-polyline joins interrupted at feature boundaries by
 # the same opening apron. This also handles source mouths at an apron
 # edge without painting into an existing legal starting settlement.
 from scipy.ndimage import binary_dilation
 source_masks={}
 for name,segs in source_paths.items():
  mask=np.zeros_like(land)
  for seg in segs:
   for x,y in seg:mask[y,x]=True
  source_masks[name]=mask
 source_all=np.logical_or.reduce(list(source_masks.values()))
 current=np.zeros_like(land)
 for segs in paths.values():
  for seg in segs:
   for x,y in seg:current[y,x]=True
 gaps,ngaps=label(source_all&apron)
 repaired=0;repaired_gap_cells=0;unresolved=0
 for k in range(1,ngaps+1):
  gap=gaps==k;count=int(gap.sum())
  if count<2:continue
  # Find current painted endpoints near the source gap. Restrict search
  # to the same river family at the intersection, and preserve safe mask.
  near=binary_dilation(gap,iterations=3)&current
  found=np.argwhere(near);cc,_=label(current)
  ids=sorted(set(int(cc[y,x]) for y,x in found if cc[y,x]))
  name=max(source_masks,key=lambda n:int((gap&source_masks[n]).sum()))
  best=None
  if len(ids)>1:
   for ia,i in enumerate(ids):
    apts=found[np.array([cc[y,x]==i for y,x in found])]
    for j in ids[ia+1:]:
     bpts=found[np.array([cc[y,x]==j for y,x in found])]
     distance=((apts[:,None,:]-bpts[None,:,:])**2).sum(axis=2)
     for ix in np.argsort(distance.ravel())[:4]:
      ii,jj=np.unravel_index(int(ix),distance.shape)
      a=tuple(map(int,apts[ii][::-1]));b=tuple(map(int,bpts[jj][::-1]))
      alt=reroute(a,b)
      if alt and len(alt)<=max(18,4*count+35) and (best is None or len(alt)<len(best)):best=alt
  # Source mouth at real water (or lake), but protected apron omitted the
  # short terminal section. Generalize only this local mouth if a dry bank
  # outside the apron is available; do not draw a new far-away river.
  elif len(ids)==1 and np.any(gap&(source_coast<=1.5)):
   mouth=np.argwhere(gap&(source_coast<=1.5))
   nearest=np.full(land.shape,np.inf)
   for y,x in mouth:nearest=np.minimum(nearest,(xx-x)**2+(yy-y)**2)
   opt=np.argwhere(safe&(source_coast<=1.5)&(nearest<=22**2))
   if len(opt):
    opt=opt[np.argsort(nearest[opt[:,0],opt[:,1]])[:12]]
    apts=found
    for by,bx in opt:
     b=(int(bx),int(by))
     i=int(np.argmin((apts[:,0]-by)**2+(apts[:,1]-bx)**2));a=tuple(map(int,apts[i][::-1]))
     alt=reroute(a,b)
     if alt and len(alt)<=max(22,4*count+32) and (best is None or len(alt)<len(best)):best=alt
  if best:
   paths.setdefault(name,[]).append(best)
   for x,y in best:current[y,x]=True
   repaired+=1;repaired_gap_cells+=count
  elif len(ids)>1:unresolved+=count
 raw=np.zeros_like(land);masks={}
 for name,segments in sorted(paths.items()):
  mask=np.zeros_like(land)
  for path in segments:
   for x,y in path:mask[y,x]=True
  if mask.sum()<10:continue
  # Scale the original continuous channel to three tiles, retaining
  # exact protected civilian opening aprons and mainland/coast constraints.
  mask=binary_dilation(mask,iterations=1)&safe
  masks[name]=mask;raw|=mask
 assert all(name in masks for name in ("Loire","Seine","Garonne","Rhône","Rhine")),("Missing major rivers",sorted(masks))
 # Periodic compact dry fords across the broadened channel, spaced enough
 # that the channel remains visibly continuous otherwise. Avoid using
 # source-site features as crossing locations.
 openford=np.zeros_like(land);candidates=[]
 for name in sorted(masks):
  existing=[]
  allpaths=sorted(paths[name],key=lambda p:(-len(p),p[0]))
  for path in allpaths:
   if len(path)<8:continue
   for step in range(34,len(path)-3,115):
    for i in range(step,min(step+7,len(path)-3)):
     x,y=path[i]
     if source_coast[y,x]<3 or apron[y,x] or any(math.hypot(x-a,y-b)<70 for a,b in existing):continue
     # Clear a compact 5x5 subset of the original course (not adjacent land).
     patch=(np.abs(xx-x)<=2)&(np.abs(yy-y)<=2)&raw
     if patch.sum()<6 or patch.sum()>18:continue
     openford|=patch;candidates.append({"river":name,"center":[x,y],"kind":"periodic"});existing.append((x,y));break
 wet=raw&~openford
 # The mainland should remain strongly connected. Restore the minimum
 # compact local river cells that actually join disconnected large land
 # components if the periodic crossings did not cover a ridge.
 for _ in range(5):
  now=dry_land&~wet;cl,_=label(now);counts=np.bincount(cl.ravel())
  mainid=cl[starts[0][1],starts[0][0]]
  wanted={int(cl[z["center"][1],z["center"][0]]) for z in zones}
  other=wanted-{int(mainid)}
  if not other:break
  option=None
  for y,x in zip(*np.where(wet)):
   ids={int(cl[y-1,x]),int(cl[y+1,x]),int(cl[y,x-1]),int(cl[y,x+1])}
   if mainid in ids and ids&other and any(math.hypot(x-z["center"][0],y-z["center"][1])<40 for z in zones):
    option=(int(x),int(y));break
  if option is None:break
  x,y=option;patch=(np.abs(xx-x)<=2)&(np.abs(yy-y)<=2)&raw
  openford|=patch;wet=raw&~openford
  name=next(k for k,v in masks.items() if v[y,x]);candidates.append({"river":name,"center":[x,y],"kind":"connectivity"})
 land&=~wet;brush[wet]=1
 final,_=label(land);m=final[starts[0][1],starts[0][0]]
 assert all(final[y,x]>0 for x,y in starts),("River flooded a seat")
 assert all(final[z["center"][1],z["center"][0]]==m for z in zones),("River disconnected local zone")
 # Other mainland portions may be separated by long water courses: player bridges are intended.
 ids=np.unique(final[domain&land]);mainland_parts=[int((final==i).sum()) for i in ids if i and (final==i).sum()>=100]
 for x,y in starts:assert int((final==final[y,x]).sum())>=1000,("Isolated starting apron",x,y)
 assert len(candidates)<=22,("Too many natural fords",len(candidates))
 # Actual path-test candidates: select dry points on opposite sides of a
 # restored course tile. Use broad gameplay grid only.
 accepted=[]
 for f in candidates:
  x,y=f["center"];best=None
  for dx,dy in ((1,0),(0,1)):
   a=(x-dx*4,y-dy*4);b=(x+dx*4,y+dy*4)
   if not (0<a[0]<N-1 and 0<a[1]<N-1 and 0<b[0]<N-1 and 0<b[1]<N-1):continue
   if not all(land[y+dy*t,x+dx*t] for t in range(-4,5)):continue
   if raw[a[1],a[0]] or raw[b[1],b[0]]:continue
   across=sum(1 for t in range(-4,5) if openford[y+dy*t,x+dx*t])
   if not across:continue
   # Prefer a transverse path, intersecting fewer course cells.
   if best is None or across<best[0]:best=(across,a,b)
  if best:
   _,a,b=best;accepted.append({**f,"bankA":list(a),"bankB":list(b)})
 # Keep all planned crossings and actual passable path-test samples. The
 # full map still uses ordinary existing game terrain/path semantics.
 stats=[]
 for name,mask in sorted(masks.items()):
  water=mask&wet;ford=mask&openford
  stats.append({"name":name,"courseCells":int(mask.sum()),"waterCells":int(water.sum()),"fordCells":int(ford.sum()),
  "segments":len(paths[name]),"waterRuns":terrain_runs(np.where(water,1,0)),"fordRuns":terrain_runs(np.where(ford,1,0))})
 assert int(wet.sum())>=350,("Insufficient playable channel",int(wet.sum()))
 assert len(accepted)>=3,("Insufficient verifiable ford samples",len(accepted))
 info={"names":stats,"waterCells":int(wet.sum()),"fordCells":int(openford.sum()),"logicalCourseCells":int(raw.sum()),
 "fordCount":len(candidates),"mainlandPartsOver100":sorted(mainland_parts,reverse=True),"fordSpacingTarget":115,"crossingSamples":accepted,"protectedBends":bends,"boundaryJoinRepairs":repaired,"repairedOpeningSourceCells":repaired_gap_cells,"unresolvedCrossApronGapCells":unresolved,"unpaintedOpeningGapCells":dry_breaks,
 "waterRuns":terrain_runs(np.where(wet,1,0)),"fordRuns":terrain_runs(np.where(openford,1,0))}
 return wet,openford,accepted,info

def relocate_for_rivers(rows,land,wet,ford,samples,starts,zones,infos):
 yy,xx=np.indices((N,N));d=distance_transform_edt(land);blocked=wet.copy()
 # Keep explicit crossings clear, including several tiles on each bank.
 for f in samples:
  ax,ay=f["bankA"];bx,by=f["bankB"]
  for x,y in grid_walk((ax,ay),(bx,by)):blocked[max(0,y-1):y+2,max(0,x-1):x+2]=True
 blocked|=ford
 allclear=land&(d>=2)&~blocked
 for x,y in starts:allclear&=(np.hypot(xx-x,yy-y)>27)
 for z in zones:
  x,y,w,h=z["rect"];allclear[max(0,y-2):min(N,y+h+2),max(0,x-2):min(N,x+w+2)]=False
 for p in infos:
  x,y=p["center"];allclear&=(np.hypot(xx-x,yy-y)>8)
 # Preserve every original node that is still legal; only move conflict
 # rows locally with their original type/stock. Reserve energy footprints.
 copy=[list(r) for r in rows];move=[]
 for i,(x,y,k,stock) in enumerate(copy):
  bad=blocked[y,x] or not land[y,x]
  if k=="oil":bad|=not np.all(land[y-2:y+3,x-2:x+3]) or np.any(blocked[y-2:y+3,x-2:x+3])
  if bad:move.append(i)
 move=set(move);occ={(x,y) for i,(x,y,k,stock) in enumerate(copy) if i not in move}
 energies=[(x,y) for i,(x,y,k,_) in enumerate(copy) if i not in move and k=="oil"]
 evidence=[]
 for i in sorted(move,key=lambda i:(copy[i][2]!="oil",i)):
  x,y,k,stock=copy[i];options=[]
  for dy in range(-18,19):
   for dx in range(-18,19):
    a,b=x+dx,y+dy
    if not(2<=a<N-2 and 2<=b<N-2 and allclear[b,a]):continue
    if (a,b) in occ or any(abs(a-c)<=2 and abs(b-e)<=2 for c,e in energies):continue
    if k=="oil":
     if d[b,a]<3 or any(math.hypot(a-c,b-e)<14 for c,e in energies):continue
     if any((a+qx,b+qy) in occ for qx in range(-2,3) for qy in range(-2,3)):continue
    options.append((dx*dx+dy*dy,b,a))
  assert options,("No nearby fictional resource relocation",x,y,k)
  _,b,a=min(options);occ.add((a,b));copy[i]=[a,b,k,stock]
  if k=="oil":energies.append((a,b))
  evidence.append({"kind":k,"from":[x,y],"to":[a,b],"stock":stock})
 assert len(copy)==len(rows)
 return sorted(copy,key=lambda r:(r[1],r[0])),evidence

def key(s):return re.sub(r"[^a-z0-9]+","_",unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()).strip("_")
def doc(n,starts,brush,rs,places,zones):
 regions=[]
 for z in zones:
  x,y,w,h=z["rect"];regions.append({"id":key(z["name"]),"name":z["name"],"x":x,"y":y,"width":w,"height":h})
 for name in CITY_PAIRS:
  if name not in places:continue
  x,y=places[name];x=max(0,min(N-5,int(x)-2));y=max(0,min(N-5,int(y)-2));regions.append({"id":key(name),"name":name,"x":x,"y":y,"width":5,"height":5})
 assert len(regions)==16,(len(regions),[r["name"] for r in regions])
 return {"format":"age-of-nukes-scenario","version":5,"name":"Ancient Gaul & Armorica — Colossal ("+str(n)+" seats)",
 "description":"Original circa-50 BCE geographic inspiration. Play the Armorican village or other regional starting seats; four named fictional camp expansion areas. Existing game roster, fictional resources.",
 "tags":["gaul","colossal","geography","armorica"],
 "template":{"map":"islands","size":"colossal","seed":616,"kind":"blank","opening":"standard","fairStarts":True},
 "rules":{"level":1,"resources":1,"era":0,"pop":1000,"victory":"conquest","minutes":90,"reveal":1,"speed":1},
 "seats":[{"civ":"builtin:"+["france","united-states","united-kingdom","germany","japan","china","russia","israel","iran","united-states","france","united-kingdom"][i],
 "team":0,"color":i,"bot":False,"stock":None,"era":None,"start":starts[i]} for i in range(n)],
 "terrain":terrain_runs(brush),"resources":rs,"removals":[],"sites":[],"units":[],"berths":[],
 "triggers":{"format":"age-of-nukes-scenario-triggers","version":3,"regions":regions,"objectives":[],
 "triggers":[{"id":"welcome","name":"Geography note","when":[{"kind":"start"}],"effects":[{"kind":"message","audience":"all","title":"Gaul & Armorica","text":"Seat 1 opens in the Armorican village, surrounded by four fictional camp areas. Historical names mark the map; game resources are fictional."}]}]}}

def atlas(path,detail_path,brush,orig,rs,places,zones,starts,river_features,river_wet,river_ford):
 from PIL import Image
 colors=np.array([[86,116,70],[40,117,135],[21,63,87]],dtype=np.uint8)
 rgb=colors[brush].copy();yy,xx=np.indices((N,N));lat=NORTH-yy/N*(NORTH-SOUTH);lon=WEST+xx/N*(EAST-WEST)
 # Quiet illustrated terrain-family shading; not a measured elevation map.
 alpine=np.clip(np.exp(-((lat-45.0)/1.5)**2-((lon-7.7)/2.7)**2)+np.exp(-((lat-42.8)/.8)**2-((lon-1.0)/4.1)**2),0,1)
 for i,c in enumerate((132,136,102)):
  rgb[:,:,i]=np.where(brush==0,np.round(colors[0,i]+alpine*(c-colors[0,i])).astype(np.uint8),rgb[:,:,i])
 rgb[(brush==0)&~orig]=[128,151,86]
 rgb[river_wet]=[47,130,155]
 rgb[river_ford]=[167,160,114]
 raw=Image.fromarray(rgb)
 font=lambda n,b=False:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans"+("-Bold" if b else "")+".ttf",n)
 def render(out,crop,scale,title,subtitle,detail=False):
  x0,y0,x1,y1=crop;w=(x1-x0)*scale;h=(y1-y0)*scale;pad=54
  img=Image.new("RGB",(w+2*pad,h+182),(14,29,34))
  img.paste(raw.crop(crop).resize((w,h),Image.Resampling.NEAREST),(pad,80));draw=ImageDraw.Draw(img)
  draw.text((pad,17),title,font=font(32,True),fill=(240,227,193))
  draw.text((pad,55),subtitle,font=font(16),fill=(176,202,193))
  def pix(x,y):return (pad+(x-x0)*scale,80+(y-y0)*scale)
  def inside(x,y):return x0+1<=x<x1-1 and y0+1<=y<y1-1
  # The bold shallow-water channels are actual terrain. Remaining source
  # tributaries are faint geographic reference lines only.
  for f in river_features:
   g=f["geometry"];lines=[g["coordinates"]] if g["type"]=="LineString" else g["coordinates"] if g["type"]=="MultiLineString" else []
   if river_name(f) or (f["properties"].get("scalerank") or 9)>5:continue
   for line in lines:
    pts=[project(*q[:2]) for q in line]
    for a,b in zip(pts,pts[1:]):
     if inside(*a) and inside(*b):draw.line([pix(*a),pix(*b)],fill=(105,141,139),width=1)
  cols={"food":(242,209,88),"timber":(35,80,39),"steel":(219,222,222),"oil":(180,132,89)}
  for x,y,k,_ in rs:
   if not inside(x,y):continue
   a,b=pix(x+.5,y+.5);rr=(2 if k!="oil" else 3) if not detail else 4
   draw.ellipse((a-rr,b-rr,a+rr,b+rr),fill=cols[k])
  occupied=[]
  def put(name,x,y,ft,color,priority=False,mark=False):
   if not inside(x,y):return
   a,b=pix(x,y)
   if mark:draw.ellipse((a-3,b-3,a+3,b+3),fill=(246,232,196),outline=(22,38,38))
   w0=int(ft.getlength(name));h0=ft.size+2
   for dx,dy in [(8,-h0-3),(8,4),(-w0-8,-h0-3),(-w0-8,5),(-w0//2,16),(-w0//2,-h0-16),(8,32),(-w0-8,32)]:
    box=(a+dx-3,b+dy-2,a+dx+w0+3,b+dy+h0+3)
    if box[0]<pad or box[2]>pad+w or box[1]<80 or box[3]>80+h:continue
    if any(not(box[2]<q[0] or box[0]>q[2] or box[3]<q[1] or box[1]>q[3]) for q in occupied):continue
    if priority:draw.rounded_rectangle(box,3,fill=(16,33,37),outline=(212,183,112) if detail else None)
    draw.text((a+dx,b+dy),name,font=ft,fill=color,stroke_width=0 if priority else 1,stroke_fill=(37,60,46));occupied.append(box);break
  # All five camp/village rectangles come from the actual authored named regions.
  for i,z in enumerate(zones):
   x,y,rw,rh=z["rect"];a,b=pix(x,y);c,d=pix(x+rw,y+rh)
   if a<pad or b<80 or c>pad+w or d>80+h:continue
   color=(245,213,121) if i==0 else (220,181,135)
   draw.rectangle((a,b,c,d),outline=color,width=3 if detail else 2)
   zx,zy=z["center"]
   if detail:
    # Center each label inside its actual rectangle rather than crossing a neighbor.
    ft=font(20,True);tw=int(ft.getlength(z["name"]));th=24;px,py=pix(zx,zy)
    box=(px-tw//2-5,py-th//2-3,px+tw//2+5,py+th//2+3)
    draw.rounded_rectangle(box,4,fill=(16,33,37),outline=color,width=1)
    draw.text((px-tw//2,py-th//2),z["name"],font=ft,fill=color);occupied.append(box)
   elif i==0:
    ft=font(12,True);px,py=pix(zx,zy);tw=int(ft.getlength("Village"))
    draw.rounded_rectangle((px-tw//2-3,py-8,px+tw//2+3,py+9),3,fill=(16,33,37))
    draw.text((px-tw//2,py-8),"Village",font=ft,fill=color);occupied.append((px-tw//2-3,py-8,px+tw//2+3,py+9))
  if not detail:
   for name in dict.fromkeys(list(CITY_PAIRS)+list(EXTRA)):
    if name in places and name!="Condate":put(name,*places[name],font(19 if name=="Lutetia" else 14,name in CITY_PAIRS),(246,231,199),True,True)
   for lon,lat,name in [(-4.65,48.4,"ARMORICA"),(3.4,50.2,"BELGICA"),(3.45,46.7,"CELTICA"),(-.5,44.6,"AQUITANIA"),(5.65,43.9,"PROVINCIA"),(8.0,45.7,"ALPES"),(.2,42.5,"PYRENAEI"),(-2.9,50.7,"BRITANNIA"),(-3.8,44.6,"ATLANTIC OCEAN"),(-1.8,49.6,"CHANNEL"),(6.5,42.2,"MEDITERRANEAN"),(1.7,47.3,"LIGER (LOIRE)"),(3.4,48.1,"SEQUANA"),(1.6,44.35,"GARUMNA"),(5.2,45.2,"RHODANUS"),(8.25,49.9,"RHENUS")]:
    x,y=project(lon,lat);put(name,x,y,font(15,True),(218,221,185),False)
  else:
   put("ATLANTIC",*project(-5.2,48.1),font(17,True),(168,208,214))
   put("CHANNEL",*project(-2.7,49.0),font(17,True),(168,208,214))
  draw.rectangle((pad,80,pad+w,80+h),outline=(180,207,193),width=2)
  pos=pad
  legend=[("Land",(86,116,70)),("Shelf",(40,117,135)),("Deep",(21,63,87)),("River",(47,130,155)),("Dry ford",(167,160,114)),("Camp region",(245,213,121)),*[(k.capitalize(),v) for k,v in cols.items()]]
  for name,col in legend:
   draw.rectangle((pos,80+h+19,pos+15,80+h+34),fill=col,outline=(173,192,177));draw.text((pos+20,80+h+16),name,font=font(13),fill=(221,230,211));pos+=int(font(13).getlength(name))+35
  note="Natural Earth public domain · Blue channels playable; dry gaps are fords · Faint tributary lines and hills reference only"
  draw.text((pad,80+h+59),note,font=font(14),fill=(164,190,193))
  img.save(out,optimize=True)
 render(path,(0,0,N,N),3,"ANCIENT GAUL & ARMORICA","COLOSSAL  /  448 × 448 tiles  /  Circa 50 BCE geographic inspiration")
 rects=[z["rect"] for z in zones]
 crop=(max(0,min(r[0] for r in rects)-13),max(0,min(r[1] for r in rects)-14),min(N,max(r[0]+r[2] for r in rects)+13),min(N,max(r[1]+r[3] for r in rects)+14))
 render(detail_path,crop,10,"ARMORICAN VILLAGE & FOUR CAMPS","ACTUAL AUTHORED MAP DETAIL  /  Original, playable expansion regions",True)
 return list(crop)
def main():
 p=argparse.ArgumentParser();p.add_argument("--cache",type=Path,required=True);p.add_argument("--out",type=Path,required=True);args=p.parse_args()
 args.cache.mkdir(parents=True,exist_ok=True);args.out.mkdir(parents=True,exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:data=dict(pool.map(lambda x:load(x,args.cache),HASHES))
 orig,land,brush,starts,infos,zones,labels=geography(data);places=names(data["populated_places_simple"]["features"])
 rs=resources(land,starts,infos,zones,labels)
 river_wet,river_ford,crossings,river_info=add_playable_rivers(land,brush,starts,zones,labels,data['rivers_lake_centerlines']['features'])
 rs,moved=relocate_for_rivers(rs,land,river_wet,river_ford,crossings,starts,zones,infos)
 river_info['relocations']=moved;river_info['detailCrop']=[158,125,301,269]
 for n in (2,4,12):
  scenario=doc(n,starts,brush,rs,places,zones);raw=json.dumps(scenario,separators=(",",":"),ensure_ascii=False)
  assert len(raw.encode())<512*1024
  (args.out/("gaul-"+str(n)+".json")).write_text(raw,encoding="utf-8")
 crop=atlas(args.out/"gaul-overview.png",args.out/"gaul-armorica-detail.png",brush,orig,rs,places,zones,starts,data["rivers_lake_centerlines"]["features"],river_wet,river_ford)
 meta={"edge":N,"bounds":[WEST,SOUTH,EAST,NORTH],"source":"Natural Earth 1:10m v5.1.2","sourceSHA256":HASHES,"projection":"local equirectangular standard parallel approximately 46.7°N",
 "sourceLandTiles":int(orig.sum()),"playableLandTiles":int(land.sum()),"resources":{k:sum(r[2]==k for r in rs) for k in ("food","timber","steel","oil")},"starts":starts,"cities":places,"islands":infos,"zones":zones,"detailCrop":crop,
 "rivers":river_info,"waterReferences":{name:[round(v) for v in project(lon,lat)] for name,lon,lat in [("Atlantic",-5.2,46.3),("Channel",-2.3,50.0),("Mediterranean",5.0,42.0)]},
 "limits":"Original 50 BCE-inspired geography from modern coastline vectors, not an ancient coastline reconstruction. Selected widened shallow-water river channels with abstract dry fords; other minor river lines and mountain bands reference only. No continuous elevation brush. Fictional resources and four fictional region locations. Standard existing game roster. Edge-water gutter isolates immutable outer land."}
 (args.out/"gaul-geography.json").write_text(json.dumps(meta,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
 print(json.dumps(meta,ensure_ascii=False))
if __name__=="__main__":main()
