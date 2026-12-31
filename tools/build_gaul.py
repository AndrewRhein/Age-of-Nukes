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

def atlas(path,detail_path,brush,orig,rs,places,zones,starts,river_features):
 from PIL import Image
 colors=np.array([[86,116,70],[40,117,135],[21,63,87]],dtype=np.uint8)
 rgb=colors[brush].copy();yy,xx=np.indices((N,N));lat=NORTH-yy/N*(NORTH-SOUTH);lon=WEST+xx/N*(EAST-WEST)
 # Quiet illustrated terrain-family shading; not a measured elevation map.
 alpine=np.clip(np.exp(-((lat-45.0)/1.5)**2-((lon-7.7)/2.7)**2)+np.exp(-((lat-42.8)/.8)**2-((lon-1.0)/4.1)**2),0,1)
 for i,c in enumerate((132,136,102)):
  rgb[:,:,i]=np.where(brush==0,np.round(colors[0,i]+alpine*(c-colors[0,i])).astype(np.uint8),rgb[:,:,i])
 rgb[(brush==0)&~orig]=[128,151,86]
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
  # Reference rivers only; do not invent impassable full-width channels.
  for f in river_features:
   g=f["geometry"];lines=[g["coordinates"]] if g["type"]=="LineString" else g["coordinates"] if g["type"]=="MultiLineString" else []
   if (f["properties"].get("scalerank") or 9)>5:continue
   for line in lines:
    pts=[project(*q[:2]) for q in line]
    for a,b in zip(pts,pts[1:]):
     if inside(*a) and inside(*b):draw.line([pix(*a),pix(*b)],fill=(89,155,174),width=1 if not detail else 2)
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
  legend=[("Land",(86,116,70)),("Shelf",(40,117,135)),("Deep water",(21,63,87)),("Village/camp region",(245,213,121)),*[(k.capitalize(),v) for k,v in cols.items()]]
  for name,col in legend:
   draw.rectangle((pos,80+h+19,pos+15,80+h+34),fill=col,outline=(173,192,177));draw.text((pos+20,80+h+16),name,font=font(13),fill=(221,230,211));pos+=int(font(13).getlength(name))+43
  note="Natural Earth v5.1.2 public domain · Hills/rivers reference only · Fictional game resources and camp region locations"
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
 for n in (2,4,12):
  scenario=doc(n,starts,brush,rs,places,zones);raw=json.dumps(scenario,separators=(",",":"),ensure_ascii=False)
  assert len(raw.encode())<512*1024
  (args.out/("gaul-"+str(n)+".json")).write_text(raw,encoding="utf-8")
 crop=atlas(args.out/"gaul-overview.png",args.out/"gaul-armorica-detail.png",brush,orig,rs,places,zones,starts,data["rivers_lake_centerlines"]["features"])
 meta={"edge":N,"bounds":[WEST,SOUTH,EAST,NORTH],"source":"Natural Earth 1:10m v5.1.2","sourceSHA256":HASHES,"projection":"local equirectangular standard parallel approximately 46.7°N",
 "sourceLandTiles":int(orig.sum()),"playableLandTiles":int(land.sum()),"resources":{k:sum(r[2]==k for r in rs) for k in ("food","timber","steel","oil")},"starts":starts,"cities":places,"islands":infos,"zones":zones,"detailCrop":crop,
 "waterReferences":{name:[round(v) for v in project(lon,lat)] for name,lon,lat in [("Atlantic",-5.2,46.3),("Channel",-2.3,50.0),("Mediterranean",5.0,42.0)]},
 "limits":"Original 50 BCE-inspired geography from modern coastline vectors, not an ancient coastline reconstruction. Reference rivers and mountain bands only; no continuous elevation brush. Fictional resources and four fictional region locations. Standard existing game roster. Edge-water gutter isolates immutable outer land."}
 (args.out/"gaul-geography.json").write_text(json.dumps(meta,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
 print(json.dumps(meta,ensure_ascii=False))
if __name__=="__main__":main()
