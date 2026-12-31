#!/usr/bin/env python3
"""Build portable Age of Nukes geography from pinned public-domain Natural Earth data (#609).

Offline at match time. The raster is an equal-axis local equirectangular game
grid, not a copy of the user's reference image. Game resources are fictional.
"""
import argparse, concurrent.futures, json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, label

N, SS = 448, 4
WEST,EAST,SOUTH,NORTH=20.0,80.0,4.5,52.0
import build_caribbean as common
# Reuse the exact pinned geographic source + deterministic raster helper.
common.WEST,common.EAST,common.SOUTH,common.NORTH=WEST,EAST,SOUTH,NORTH
SOURCE,HASHES=common.SOURCE,common.HASHES
project,geo,load,raster,gutter,terrain_runs=common.project,common.geo,common.load,common.raster,common.gutter,common.terrain_runs
# Ordinary, public geographical island names; no actual facilities or extractive sites.
ISLANDS=[
 ("Crete",24.8,35.22,8,16,320),("Cyprus",33.1,35.05,9,16,340),
 ("Socotra",53.9,12.5,9,18,320),("Bahrain",50.56,26.03,6,23,300)]
# Regional fictional start anchors are deliberately away from actual facilities.
START_REGIONS=[(33,39.4),(55,32.5),(44.1,24.2),(30.0,24.5),
 (37.4,31.5),(49.0,17.4),(52.5,44.4),(43.1,42.4),
 (65.0,41.0),(63.6,30.7),(72.4,25.0),(24.8,45.0)]
CITY_NAMES=["Athens","Istanbul","Ankara","Cairo","Amman","Damascus","Baghdad","Riyadh","Muscat","Tehran","Tabriz","Tbilisi","Baku","Tashkent","Kabul","Karachi"]
ALL_CITY_NAMES=CITY_NAMES+["Alexandria","Beirut","Nicosia","Erbil","Isfahan","Shiraz","Mashhad","Yerevan","Doha","Manama","Sana'a","Aden","Jeddah","Kuwait","Dushanbe","Bishkek","Samarkand","Ashgabat","Lahore","Islamabad","Khartoum","Addis Ababa","Djibouti","Mogadishu","Sofia","Bucharest","Odessa","Volgograd","Astrakhan","Heraklion"]

def named_places(features):
 import unicodedata
 def normal(s):return "".join(c for c in unicodedata.normalize("NFKD",s.lower()) if not unicodedata.combining(c))
 names={normal(s):s for s in ALL_CITY_NAMES}; found={}
 for feat in features:
  props=feat["properties"]; lon,lat=feat["geometry"]["coordinates"][:2]
  if not WEST<lon<EAST or not SOUTH<lat<NORTH:continue
  keys={normal(str(props.get(k) or "")) for k in ("name","nameascii","namealt")}
  # Current common names, using source alias fields where available.
  aliases={"istanbul":"istanbul","kiev":"kyiv","odessa":"odessa","sanaa":"sana'a","nicosia":"nicosia","lefkosia":"nicosia","kuwait city":"kuwait","ashkhabad":"ashgabat"}
  keys|={aliases[k] for k in keys if k in aliases}
  for key in keys & names.keys():
   name=names[key]; score=int(props.get("pop_max") or 0)
   if name not in found or score>found[name][0]:found[name]=(score,*project(lon,lat))
 return {name:[round(obj[1],2),round(obj[2],2)] for name,obj in found.items()}
def preserve_sea_link(land,coverage):
 # Natural source's narrow channels may disappear at this coarse game scale.
 # Find the least land-cost connection in the general Aegean/Black Sea
 # transition region, widen to an abstract game waterway, not a survey.
 import heapq
 wl,_=label(~land)
 a=wl[round(project(26.8,33)[1]),round(project(26.8,33)[0])]
 b=wl[round(project(34,43)[1]),round(project(34,43)[0])]
 if a==b:return np.zeros_like(land)
 assert a and b
 x0,y0=map(int,project(24,43.5));x1,y1=map(int,project(31.5,38.0))
 interior=np.zeros_like(land);interior[y0:y1+1,x0:x1+1]=True
 sources=np.argwhere((wl==a)&interior);targets=(wl==b)&interior
 assert len(sources) and targets.any()
 best=np.full(land.shape,np.inf);prev={};heap=[]
 for yy,xx in sources:
  y,x=int(yy),int(xx);best[y,x]=0;heapq.heappush(heap,(0,y,x))
 end=None
 while heap:
  d,y,x=heapq.heappop(heap)
  if d!=best[y,x]:continue
  if targets[y,x]:end=(y,x);break
  for qy,qx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
   if not interior[qy,qx]:continue
   cost=1+20*float(coverage[qy,qx])**3 if land[qy,qx] else 1
   nd=d+cost
   if nd<best[qy,qx]:
    best[qy,qx]=nd;prev[qy,qx]=(y,x);heapq.heappush(heap,(nd,qy,qx))
 assert end
 path=np.zeros_like(land);p=end
 while p in prev:
  path[p]=True;p=prev[p]
 path[p]=True
 # Three-tile playable width, only a small regional raster adaptation.
 expanded=(distance_transform_edt(~path)<=1.5)&interior
 assert int((expanded&land).sum())<100,"Overly large channel adaptation"
 land[expanded]=False
 return expanded

def geography(data):
 coverage=np.maximum(raster(data["land"]["features"]),raster(data["minor_islands"]["features"]))
 land=(raster(data["land"]["features"])>=.40)|(raster(data["minor_islands"]["features"])>=.15)
 land &= raster(data["lakes"]["features"])<.45
 gutter(land)
 reference=land.copy();channel=preserve_sea_link(land,coverage)
 labels,_=label(land); ys,xs=np.where(land);selected={}
 for name,lon,lat,goal,cap,area in ISLANDS:
  x,y=project(lon,lat);ds=(xs-x)**2+(ys-y)**2;i=int(np.argmin(ds));k=int(labels[ys[i],xs[i]])
  assert ds[i]<25,("Island not found",name)
  assert k not in selected,("Major islands share source component",name)
  selected[k]=(name,goal,cap,area)
 counts=np.bincount(labels.ravel())
 # A few neighboring decorative cays can become part of a greater island.
 # Named islands and all original large components retain a water separation.
 protected=np.isin(labels,[i for i,n in enumerate(counts) if i and (n>=90 or i in selected)])
 grown=land.copy(); infos=[]
 for k,(name,target,cap,area) in selected.items():
  orig=labels==k;other=protected&~orig
  dist=distance_transform_edt(~orig); otherdist=distance_transform_edt(~other)
  # A close-to-shore island may expand farther into the available shelf
  # rather than being limited to its nearest-source Voronoi cell.
  allowed=(otherdist>=3) if name=="Bahrain" else (dist+4<=otherdist)
  gutter(allowed)
  for r in range(cap+1):
   candidate=orig|((dist<=r)&allowed)
   if name=="Bahrain":
    cl,_=label(candidate);keep=np.unique(cl[orig]);candidate=np.isin(cl,keep[keep>0])
   dry=distance_transform_edt(candidate);mx=float(dry.max())
   enough=True
   if enough and mx>=target and candidate.sum()>=area:break
  assert int(candidate.sum())>=area and mx>=target,("Not enough playable island land",name,int(candidate.sum()),float(mx))
  grown|=candidate
  y,x=map(int,np.unravel_index(np.argmax(dry),dry.shape))
  infos.append({"name":name,"center":[x,y],"sourceTiles":int(orig.sum()),"adaptedTiles":int(candidate.sum()),"growthTiles":r,
   "dryRadius":round(mx,2)})
 # Distinct named landmasses must not merge as a side effect of enlargement.
 final_labels,_=label(grown)
 component_ids=[int(final_labels[p["center"][1],p["center"][0]]) for p in infos]
 if len(set(component_ids))!=len(component_ids):
  # Tiny unprotected decorative cays can join two expanded patches. Remove
  # just such cays, preserving named and large land components.
  tiny=np.isin(labels,[i for i,n in enumerate(counts) if i and n<90 and i not in selected])
  original_growth=grown & ~tiny
  # Keep all pixels in the individually grown named regions; only trim isolated
  # connecting original cays when they actually contribute the bridge.
  grown=original_growth|protected
  final_labels,_=label(grown)
  component_ids=[int(final_labels[p["center"][1],p["center"][0]]) for p in infos]
 assert all(component_ids) and len(set(component_ids))==len(component_ids),("Island channel merged",component_ids)
 for p,c in zip(infos,component_ids):p["componentTiles"]=int((final_labels==c).sum())
 depth=distance_transform_edt(grown)
 centers=np.column_stack(np.where(depth>=18)[::-1]);starts=[]
 for lon,lat in START_REGIONS:
  x,y=project(lon,lat);ds=((centers[:,0]-x)**2+(centers[:,1]-y)**2).astype(float)
  for a,b in starts:ds[((centers[:,0]-a)**2+(centers[:,1]-b)**2)<34**2]=float("inf")
  i=int(np.argmin(ds)); assert ds[i]<=42**2,("Cannot preserve geographic start",lon,lat,float(ds[i]))
  starts.append([int(v) for v in centers[i]])
 deep=((raster(data["bathymetry_K_200"]["features"])>=.45)|channel)&~grown
 # A real shelf map can leave a game port with no playable boat launch
 # depth. Local abstract deep-water launch basins on named island shores
 # preserve the surrounding shelf and are NOT real dredged facilities.
 sy,sx=np.indices((N,N));to_land=distance_transform_edt(~grown)
 sea_labels,_=label(~grown);sea_id=int(np.argmax(np.bincount(sea_labels.ravel())[1:])+1)
 for p in infos:
  x,y=p["center"];c=final_labels[y,x]
  own_dist=distance_transform_edt(final_labels!=c)
  options=(sea_labels==sea_id)&(to_land>=3)&(own_dist<=8)&(own_dist>=3)
  score=np.hypot(sx-x,sy-y)+np.where(deep,0,3.5)
  score=np.where(options,score,np.inf);by,bx=map(int,np.unravel_index(np.argmin(score),score.shape))
  assert np.isfinite(score[by,bx]),("No navigable island shoreline",p["name"])
  deep|=((sx-bx)**2+(sy-by)**2<=4**2)&~grown
  p["launchWater"]=[bx,by]
 # Three artificial edge-water cells preserve isolation from the one immutable
 # outer land tile of today's blank scenario engine. Coastline is otherwise
 # based on the original source, with the named gameplay enlargements.
 deep[:3]=True;deep[-3:]=True;deep[:,:3]=True;deep[:,-3:]=True
 brush=np.where(grown,0,np.where(deep,2,1))
 brush[0]=brush[-1]=0;brush[:,0]=brush[:,-1]=0
 return reference,grown,brush,starts,infos,final_labels
def resources(land,starts,infos,labels):
 rng=random.Random(609)
 yy,xx=np.indices((N,N)); d=distance_transform_edt(land)
 nearstart=np.full((N,N),np.inf)
 for x,y in starts:nearstart=np.minimum(nearstart,np.hypot(xx-x,yy-y))
 # Keep the usual template starter kit intact. Reserve build aprons for
 # expansion islands. Positions and density are synthetic game resources,
 # chosen from broad landscape categories and reproducible random clusters.
 nearbase=np.full((N,N),np.inf)
 for p in infos:
  x,y=p["center"];nearbase=np.minimum(nearbase,np.hypot(xx-x,yy-y))
 eligible=(land)&(nearstart>27)&(nearbase>8.0)&(d>=2.0)
 forbidden=set(); occupied=set(); oil=[]; output=[]
 def add(x,y,kind,stock):
  if (x,y) in occupied or (x,y) in forbidden:return False
  if not (2<=x<N-2 and 2<=y<N-2 and eligible[y,x]):return False
  if kind=="oil":
   if d[y,x]<3 or any(math.hypot(x-u,y-v)<14 for u,v in oil):return False
   if any((x+dx,y+dy) in occupied for dx in range(-2,3) for dy in range(-2,3)):return False
   oil.append((x,y));forbidden.update((x+dx,y+dy) for dx in range(-2,3) for dy in range(-2,3))
  occupied.add((x,y));output.append([x,y,kind,stock]);return True
 # Each significant island gets reachable local finite stocks suited to an
 # expansion base, before broader ecosystem clumps. Reserve the central apron.
 for p in infos:
  x,y=p["center"];c=labels[y,x]
  # For active starting components the default starter kit is unaffected;
  # the new local deposits must never overlap the protected start radius.
  points=list(zip(*np.where(eligible&(labels==c)&(np.hypot(xx-x,yy-y)<=30))))
  if len(points)<8:
   points=list(zip(*np.where(eligible&(labels==c))))
  rng.shuffle(points)
  for kind,count,stock in [("food",4,220),("timber",7,300),("steel",3,450)]:
   placed=0
   for a,b in points:
    if placed>=count:break
    if add(int(b),int(a),kind,stock):placed+=1
  p["localResources"]=sum(1 for x1,y1,_,_ in output if labels[y1,x1]==c)
 # Fictional broad terrain mixture, not mine locations or extractive infrastructure.
 # Forestry favors synthetic cooler northern bands; food favors broad plains/coasts;
 # ore uses a generic low-frequency spatial proxy, not a mineral database.
 pts=np.column_stack(np.where(eligible)[::-1]); weights={}
 lon=WEST+pts[:,0]/N*(EAST-WEST);lat=NORTH-pts[:,1]/N*(NORTH-SOUTH)
 # Smooth synthetic terrain suitability with a fixed seed, no real resource dataset.
 inland=d[pts[:,1],pts[:,0]]
 # Synthetic broad landscape bands, not extractive points or a terrain survey.
 aridity=np.clip((32-lat)/14,0,1)
 northern=np.clip((lat-30)/13,0,1)
 reliefProxy=(0.7+0.4*np.cos(lon*.18+lat*.12)**2)*np.clip((lat-20)/18,0,1)
 jitter=1+0.3*np.sin(lon*1.8+lat*1.3)*np.cos(lat*.9)
 weights["timber"]=(0.18+1.9*northern+0.28*np.minimum(inland,12)/7)*(1-.65*aridity)*jitter
 weights["food"]=(0.18+1.1*northern+0.75/(1+inland/8))*jitter
 weights["steel"]=(0.55+reliefProxy+np.minimum(inland,12)/24)*jitter
 for kind,target,per,stock,radius in [("timber",1110,17,260,6),("food",420,7,190,5),("steel",330,5,410,4)]:
  cumulative=np.cumsum(weights[kind]);centers=[]
  for _ in range(5000):
   if sum(a[2]==kind for a in output)>=target:break
   i=int(np.searchsorted(cumulative,rng.random()*cumulative[-1])); cx,cy=map(int,pts[i])
   if any(math.hypot(cx-a,cy-b)<8 for a,b in centers):continue
   centers.append((cx,cy));c=labels[cy,cx]
   items=[(cx+dx,cy+dy) for dx in range(-radius,radius+1) for dy in range(-radius,radius+1) if dx*dx+dy*dy<=radius*radius]
   rng.shuffle(items);done=0
   for x,y in items:
    if done>=per or sum(a[2]==kind for a in output)>=target:break
    if 0<=x<N and 0<=y<N and labels[y,x]==c and add(x,y,kind,stock+rng.randrange(0,90,10)):done+=1
 # Sparse fictional energy reserves on valid land, without actual well data.
 for _ in range(2000):
  if len(oil)>=20:break
  x,y=map(int,pts[rng.randrange(len(pts))])
  if nearbase[y,x]>15 and add(x,y,"oil",6400):pass
 assert 1400<=len(output)<=2048,len(output)
 return sorted(output,key=lambda a:(a[1],a[0]))
def doc(n,starts,brush,resources,places):
 tags=["west-asia","colossal","geography","coastal"]
 regions=[]
 for name in CITY_NAMES:
  if name not in places:continue
  x,y=places[name];x=max(0,min(N-5,int(x)-2));y=max(0,min(N-5,int(y)-2))
  import re,unicodedata
  key=re.sub(r"[^a-z0-9]+","_",unicodedata.normalize("NFKD",name).encode("ascii","ignore").decode().lower()).strip("_")
  regions.append({"id":key,"name":name,"x":x,"y":y,"width":5,"height":5})
 assert len(regions)==16,(len(regions),[r["name"] for r in regions])
 return {"format":"age-of-nukes-scenario","version":5,"name":"West Asia & Middle East — Colossal ("+str(n)+" seats)",
 "description":"Public-domain coastline, lakes and shelf geography; playable island enlargements, synthetic biomes and fictional game resources. Modern civilian place labels in the editor; standard starter supply.",
 "tags":tags,"template":{"map":"islands","size":"colossal","seed":609,"kind":"blank","opening":"standard","fairStarts":True},
 "rules":{"level":1,"resources":1,"era":0,"pop":1000,"victory":"conquest","minutes":90,"reveal":1,"speed":1},
 "seats":[{"civ":"builtin:"+["united-states","france","united-kingdom","germany","japan","china","russia","israel","iran","united-states","france","united-kingdom"][i],
 "team":0,"color":i,"bot":False,"stock":None,"era":None,"start":starts[i]} for i in range(n)],
 "terrain":terrain_runs(brush),"resources":resources,"removals":[],"sites":[],"units":[],"berths":[],
 "triggers":{"format":"age-of-nukes-scenario-triggers","version":3,"regions":regions,"objectives":[],
 "triggers":[{"id":"welcome","name":"Geography note","when":[{"kind":"start"}],"effects":[{"kind":"message","audience":"all","title":"West Asia & Middle East","text":"Selected islands enlarged for play. Geography is generalized; civilian place labels are in Scenario Builder. All game resources are fictional."}]}]}}
def overview(path,brush,original,resources,places,infos,starts,river_features):
 # Original authored map overview, exactly the generated terrain raster.
 # Geographic information is presented separately from the engine's brush classes.
 size=1344;scale=3; pad=58
 colors=np.array([[90,112,63],[41,117,137],[23,62,87]],dtype=np.uint8)
 rgb=colors[brush].copy()
 yy,xx=np.indices((N,N));lat=NORTH-yy/N*(NORTH-SOUTH);lon=WEST+xx/N*(EAST-WEST)
 # Presentation-only broad dry/green bands: no claim of measured terrain/elevation.
 dry=np.maximum(np.exp(-((lat-24)/12)**2-((lon-42)/26)**2),.58*np.exp(-((lat-32)/11)**2-((lon-55)/18)**2))
 # Smooth tonal blend avoids categorical hard boundaries. This is a guide,
 # not measured topography or a new playable terrain brush.
 for i,c in enumerate((173,144,88)):
  rgb[:,:,i]=np.where(brush==0,np.round(colors[0,i]+dry*(c-colors[0,i])).astype(np.uint8),rgb[:,:,i])
 added=(brush==0)&~original
 rgb[added]=[116,139,76]
 # Native edge is fixed, render the honest map canvas including the rim.
 raw=Image.fromarray(rgb).resize((size,size),Image.Resampling.NEAREST)
 img=Image.new("RGB",(size+2*pad,size+192),(12,26,36));img.paste(raw,(pad,90));draw=ImageDraw.Draw(img)
 fontpath="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"; boldpath="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
 font=lambda n,b=False:ImageFont.truetype(boldpath if b else fontpath,n)
 draw.text((pad,21),"WEST ASIA & MIDDLE EAST",font=font(34,True),fill=(236,226,196))
 draw.text((pad,60),"COLOSSAL  /  448 × 448 tiles  /  Regional geographic reference + playable island enlargement",font=font(17),fill=(161,190,195))
 def pix(x,y):return (pad+x*scale,90+y*scale)
 # River source is map-reference only, not invented full-width blocking channels.
 for f in river_features:
  g=f["geometry"]; lines=[g["coordinates"]] if g["type"]=="LineString" else g["coordinates"] if g["type"]=="MultiLineString" else []
  if (f["properties"].get("scalerank") or 9)>5:continue
  for line in lines:
   pp=[project(*q[:2]) for q in line]
   if not any(0<=x<N and 0<=y<N for x,y in pp):continue
   for a,b in zip(pp,pp[1:]):
    if all(2<=x<N-2 and 2<=y<N-2 for x,y in (a,b)):draw.line([pix(*a),pix(*b)],fill=(74,135,156),width=1)
 cols={"food":(234,202,77),"timber":(45,85,42),"steel":(204,218,226),"oil":(176,136,86)}
 for x,y,k,_ in resources:
  a,b=pix(x+.5,y+.5);rr=2 if k!="oil" else 3;draw.ellipse((a-rr,b-rr,a+rr,b+rr),fill=cols[k])
 occupied=[]
 # Prioritize major labels, then smaller modern places if legible.
 for name in dict.fromkeys(CITY_NAMES+ALL_CITY_NAMES):
  if name not in places:continue
  x,y=places[name];a,b=pix(x,y)
  draw.ellipse((a-3,b-3,a+3,b+3),fill=(245,233,195),outline=(14,25,30),width=1)
  ft=font(16 if name in CITY_NAMES else 13,name in CITY_NAMES);bbox=draw.textbbox((0,0),name,font=ft);w=bbox[2];h=17
  for dx,dy in [(6,-18),(6,3),(-w-6,-18),(-w-6,3),(6,22)]:
   box=(a+dx-2,b+dy-2,a+dx+w+3,b+dy+h+2)
   if box[0]<pad or box[2]>size+pad or box[1]<90 or box[3]>size+90:continue
   if any(not(box[2]<q[0] or box[0]>q[2] or box[3]<q[1] or box[1]>q[3]) for q in occupied):continue
   draw.rounded_rectangle(box,3,fill=(12,27,34));draw.text((a+dx,b+dy),name,font=ft,fill=(241,233,207));occupied.append(box);break
 def geo_label(lon,lat,name,color):
  x,y=project(lon,lat);a,b=pix(x,y);ft=font(15,True);w=ft.getlength(name);h=17
  for dx,dy in [(0,0),(-w/2,-17),(-w/2,10),(-w,0),(12,-27),(10,24),(-w-12,-27),(-w-12,24)]:
   box=(a+dx-3,b+dy-3,a+dx+w+3,b+dy+h+3)
   if box[0]<pad or box[2]>size+pad or box[1]<90 or box[3]>size+90:continue
   if any(not(box[2]<q[0] or box[0]>q[2] or box[3]<q[1] or box[1]>q[3]) for q in occupied):continue
   draw.text((a+dx,b+dy),name,font=ft,fill=color,stroke_width=1,stroke_fill=(31,53,54));occupied.append(box);break
 for lon,lat,name in [(25,32.8,"MEDITERRANEAN"),(32,43,"BLACK SEA"),(50.8,43,"CASPIAN SEA"),(40.7,20.7,"RED SEA"),(54,27.1,"GULF"),(63,10.5,"ARABIAN SEA"),(70,6.4,"INDIAN OCEAN")]:
  geo_label(lon,lat,name,(160,205,213))
 # Broad geographic region labels, presentation-only.
 for lon,lat,name in [(34.5,38.5,"ANATOLIA"),(28.6,24.5,"EASTERN SAHARA"),(44,19,"ARABIAN PENINSULA"),(55,34.8,"IRANIAN PLATEAU"),(43,44,"CAUCASUS"),(62,46,"CENTRAL ASIA"),(67,32,"HINDU KUSH")]:
  geo_label(lon,lat,name,(225,220,189))
 draw.rectangle((pad,90,pad+size,90+size),outline=(191,211,200),width=2)
 draw.text((pad,90+size+18),"Reference",font=font(16,True),fill=(237,226,194))
 items=[("Land",(90,112,63)),("Dry band",(157,137,86)),("Enlarged",(116,139,76)),("Shelf",(41,117,137)),("Deep water",(23,62,87)),*[(k.capitalize(),v) for k,v in cols.items()]]
 pos=pad+95
 for name,c in items:
  draw.rectangle((pos,90+size+23,pos+17,90+size+40),fill=c,outline=(161,179,165));draw.text((pos+22,90+size+20),name,font=font(14),fill=(224,230,216));pos+=int(font(14).getlength(name))+39
 draw.text((pad,90+size+62),"Natural Earth v5.1.2 public domain · Dry bands and rivers reference only · Game resources are fictional",font=font(15),fill=(164,190,193))
 img.save(path,optimize=True)
def main():
 p=argparse.ArgumentParser();p.add_argument("--cache",type=Path,required=True);p.add_argument("--out",type=Path,required=True);args=p.parse_args()
 args.cache.mkdir(parents=True,exist_ok=True);args.out.mkdir(parents=True,exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:data=dict(pool.map(lambda x:load(x,args.cache),HASHES))
 orig,land,brush,starts,infos,labels=geography(data);places=named_places(data["populated_places_simple"]["features"])
 rs=resources(land,starts,infos,labels)
 for n in (2,4,12):
  scenario=doc(n,starts,brush,rs,places);raw=json.dumps(scenario,separators=(",",":"),ensure_ascii=False)
  assert len(raw.encode())<512*1024
  (args.out/("west-asia-"+str(n)+".json")).write_text(raw,encoding="utf-8")
 metadata={"edge":N,"bounds":[WEST,SOUTH,EAST,NORTH],"source":"Natural Earth 1:10m v5.1.2","sourceSHA256":HASHES,"projection":"local equirectangular, standard parallel approximately 28.25°N",
 "waterReferences":{name:[round(v) for v in project(lon,lat)] for name,lon,lat in [("Mediterranean",26.8,33.0),("Black Sea",34,43),("Red Sea",38,20),("Gulf",54.3,26.7),("Upper Gulf",49.7,28.6),("Arabian Sea",65,13),("Caspian Sea",51,42)]},
 "sourceLandTiles":int(orig.sum()),"playableLandTiles":int(land.sum()),"resources":{k:sum(r[2]==k for r in rs) for k in ("food","timber","steel","oil")},
 "starts":starts,"cities":places,"islands":infos,"limits":"One immutable perimeter tile isolated by an inner water gutter. No continuous elevation brush. Shallow shelf threshold 200m with local abstract boat-launch basins. Modern place names presentation-only. Selected significant islands intentionally enlarged; coarse Aegean-Black Sea gameplay connection preserves sea continuity; major peninsulas and waterways retained; small decorative islands not guaranteed buildable. Fictional game resource clumps, not actual locations."}
 (args.out/"west-asia-geography.json").write_text(json.dumps(metadata,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
 overview(args.out/"west-asia-overview.png",brush,orig,rs,places,infos,starts,data["rivers_lake_centerlines"]["features"])
 print(json.dumps(metadata,ensure_ascii=False))
if __name__=="__main__":main()
