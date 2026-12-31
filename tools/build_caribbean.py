#!/usr/bin/env python3
"""Build portable Age of Nukes geography from pinned public-domain Natural Earth data.

Offline at match time. The raster is an equal-axis local equirectangular game
grid, not a copy of the user's reference image. Game resources are fictional.
"""
import argparse, concurrent.futures, hashlib, io, json, math, random, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, label

N, SS = 448, 4
WEST,EAST,SOUTH,NORTH=-89.4,-70.6,17.0,34.0
SOURCE="https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_"
HASHES={
 "land":"1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416",
 "minor_islands":"8c933ca7a4760256bdc46408355706e39764b0fa01c160c28888b90b4faec29f",
 "lakes":"2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9",
 "rivers_lake_centerlines":"bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a",
 "populated_places_simple":"fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f",
 "bathymetry_K_200":"5c6c182da8608153ea2dce22dfb32c987e5390e0bd4a122266143ba181a7b636"
}
# Ordinary, public geographical island names; no actual facilities or extractive sites.
ISLANDS=[
 ("Cuba",-79.5,22.1,18,12,1100),("Hispaniola",-72.6,19.0,18,9,1100),("Jamaica",-77.3,18.1,18,10,1000),
 ("Andros",-78.1,24.5,13,15,500),("Grand Bahama",-78.5,26.7,9,15,300),("Abaco",-77.1,26.5,9,15,300),
 ("New Providence",-77.4,25.0,9,15,280),("Eleuthera",-76.15,25.1,9,15,280),("Cat Island",-75.5,24.3,9,15,280),
 ("Great Exuma",-75.8,23.5,9,15,280),("Long Island",-75.1,23.2,9,15,280),("Acklins",-73.95,22.4,9,15,280),
 ("Grand Cayman",-81.2,19.3,10,15,300),("Key West",-81.8,24.55,9,15,280),
 ("Turks and Caicos",-71.8,21.7,9,15,280),("Isla de la Juventud",-82.85,21.75,9,8,280)]
# Geographic reference targets for game start regions, NOT actual installations.
START_REGIONS=[(-82.4,29.7),(-80.35,22.15),(-77.1,18.2),(-72.7,19.0),(-85.5,32.2),(-82.4,32.5),
 (-84.1,30.6),(-81.0,33.0),(-76.9,20.8),(-83.15,22.5),(-87.4,31.6),(-88.1,20.7)]
CITY_NAMES=["Charleston","Savannah","Jacksonville","Orlando","Tampa","Miami","Key West","Freeport","Nassau","Havana","Santa Clara","Camagüey","Santiago de Cuba","George Town","Kingston","Port-au-Prince"]
ALL_CITY_NAMES=CITY_NAMES+["Montgomery","Columbus","Macon","Albany","Tallahassee","Pensacola","Fort Lauderdale","Cape Canaveral","Matanzas","Cienfuegos","Pinar del Río","Holguín","Guantánamo","Manzanillo","Montego Bay","Cancún","Santo Domingo"]

def project(lon,lat,scale=1):
 return ((lon-WEST)/(EAST-WEST)*N*scale,(NORTH-lat)/(NORTH-SOUTH)*N*scale)
def geo(x,y):
 return (WEST+x/N*(EAST-WEST),NORTH-y/N*(NORTH-SOUTH))
def load(p,cache):
 path=cache/(p+".geojson")
 if path.exists(): b=path.read_bytes()
 else:
  with urllib.request.urlopen(SOURCE+p+".geojson",timeout=90) as response:b=response.read()
  if hashlib.sha256(b).hexdigest()!=HASHES[p]:raise ValueError("Changed source "+p)
  path.write_bytes(b)
 if hashlib.sha256(b).hexdigest()!=HASHES[p]:raise ValueError("Changed source "+p)
 return p,json.loads(b)
def raster(features):
 size=N*SS
 im=Image.new("L",(size,size));draw=ImageDraw.Draw(im)
 for feature in features:
  g=feature["geometry"]; polys=[g["coordinates"]] if g["type"]=="Polygon" else g["coordinates"] if g["type"]=="MultiPolygon" else []
  for polygon in polys:
   if not polygon:continue
   ring=polygon[0]; xs=[p[0] for p in ring]; ys=[p[1] for p in ring]
   if max(xs)<WEST or min(xs)>EAST or max(ys)<SOUTH or min(ys)>NORTH:continue
   draw.polygon([project(*p[:2],SS) for p in ring],fill=255)
   for hole in polygon[1:]:draw.polygon([project(*p[:2],SS) for p in hole],fill=0)
 return np.asarray(im.resize((N,N),Image.Resampling.BOX)).astype(float)/255
def gutter(mask):
 mask[:3]=False;mask[-3:]=False;mask[:,:3]=False;mask[:,-3:]=False
def named_places(features):
 import unicodedata
 def normal(s):return "".join(c for c in unicodedata.normalize("NFKD",s.lower()) if not unicodedata.combining(c))
 names={normal(s):s for s in ALL_CITY_NAMES}; found={}
 for feat in features:
  props=feat["properties"]; lon,lat=feat["geometry"]["coordinates"][:2]
  if not WEST<lon<EAST or not SOUTH<lat<NORTH:continue
  keys={normal(str(props.get(k) or "")) for k in ("name","nameascii","namealt")}
  # The English modern name is Havana, even if the source uses La Habana.
  if "la habana" in keys:keys.add("havana")
  if "georgetown" in keys:keys.add("george town")
  for key in keys & names.keys():
   name=names[key]; score=int(props.get("pop_max") or 0)
   if name=="George Town" and not (-82<lon<-80 and 18<lat<20):continue
   if name=="Freeport" and not (-80<lon<-77 and 25<lat<28):continue
   if name not in found or score>found[name][0]:found[name]=(score,*project(lon,lat))
 return {name:[round(obj[1],2),round(obj[2],2)] for name,obj in found.items()}
def geography(data):
 land=(raster(data["land"]["features"])>=.40)|(raster(data["minor_islands"]["features"])>=.15)
 land &= raster(data["lakes"]["features"])<.45
 gutter(land)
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
  dist=distance_transform_edt(~orig); otherdist=distance_transform_edt(~other);allowed=dist+4<=otherdist;gutter(allowed)
  for r in range(cap+1):
   candidate=orig|((dist<=r)&allowed);dry=distance_transform_edt(candidate);mx=float(dry.max())
   if name=="Cuba":
    eligible=np.argwhere(dry>=18)
    wanted=[(-83.15,22.5),(-80.35,22.15),(-76.9,20.8)]
    enough=all(len(eligible) and np.min((eligible[:,1]-project(a,b)[0])**2+(eligible[:,0]-project(a,b)[1])**2)<=42**2 for a,b in wanted)
   else:enough=True
   if enough and mx>=target and candidate.sum()>=area:break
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
 deep=(raster(data["bathymetry_K_200"]["features"])>=.45)&~grown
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
 return land,grown,brush,starts,infos,final_labels
def resources(land,starts,infos,labels):
 rng=random.Random(608)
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
  if p["name"] not in ("Cuba","Hispaniola","Jamaica"):
   # Persist an explicit count to help the actual World fixture verify access.
   p["localResources"]=sum(1 for x1,y1,_,_ in output if labels[y1,x1]==c)
 # Fictional broad terrain mixture, not mine locations or extractive infrastructure.
 # Forestry favors interior land; food favors plains/coastal land; ore favors
 # upland-shaped regions in the northwest and broad island interiors.
 pts=np.column_stack(np.where(eligible)[::-1]); weights={}
 lon=WEST+pts[:,0]/N*(EAST-WEST);lat=NORTH-pts[:,1]/N*(NORTH-SOUTH)
 # Smooth synthetic terrain suitability with a fixed seed, no real resource dataset.
 inland=d[pts[:,1],pts[:,0]]
 reliefProxy=(lat>30.4)*0.9 + ((lat<23.8)&(lon>-80))*0.6
 jitter=1+0.3*np.sin(lon*1.8+lat*1.3)*np.cos(lat*.9)
 weights["timber"]=(0.5+np.minimum(inland,12)/7)*jitter
 weights["food"]=(1.5/(1+inland/10)+0.25)*jitter
 weights["steel"]=(0.5+reliefProxy+np.minimum(inland,10)/24)*jitter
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
def terrain_runs(brush):
 rows=[];names={1:"water",2:"deep-water"}
 for y in range(1,N-1):
  x=1
  while x<N-1:
   k=int(brush[y,x]);end=x+1
   while end<N-1 and brush[y,end]==k:end+=1
   if k:rows.append([x,y,end-x,names[k]])
   x=end
 assert len(rows)<16384
 return rows
def doc(n,starts,brush,resources,places):
 tags=["caribbean","colossal","geography","islands"]
 regions=[]
 for name in CITY_NAMES:
  if name not in places:continue
  x,y=places[name];x=max(0,min(N-5,int(x)-2));y=max(0,min(N-5,int(y)-2))
  import re,unicodedata
  key=re.sub(r"[^a-z0-9]+","_",unicodedata.normalize("NFKD",name).encode("ascii","ignore").decode().lower()).strip("_")
  regions.append({"id":key,"name":name,"x":x,"y":y,"width":5,"height":5})
 assert len(regions)>=13
 return {"format":"age-of-nukes-scenario","version":5,"name":"Florida & Caribbean — Colossal ("+str(n)+" seats)",
 "description":"Public-domain coastline and shelf data, playable enlarged islands, fictional resource clusters. Named modern places in the editor; normal starter supply. No real-world resource sites.",
 "tags":tags,"template":{"map":"islands","size":"colossal","seed":608,"kind":"blank","opening":"standard","fairStarts":True},
 "rules":{"level":1,"resources":1,"era":0,"pop":1000,"victory":"conquest","minutes":90,"reveal":1,"speed":1},
 "seats":[{"civ":"builtin:"+["united-states","france","united-kingdom","germany","japan","china","russia","israel","iran","united-states","france","united-kingdom"][i],
 "team":0,"color":i,"bot":False,"stock":None,"era":None,"start":starts[i]} for i in range(n)],
 "terrain":terrain_runs(brush),"resources":resources,"removals":[],"sites":[],"units":[],"berths":[],
 "triggers":{"format":"age-of-nukes-scenario-triggers","version":3,"regions":regions,"objectives":[],
 "triggers":[{"id":"welcome","name":"Geography note","when":[{"kind":"start"}],"effects":[{"kind":"message","audience":"all","title":"Florida & Caribbean","text":"Island land is enlarged for play. Modern civilian place labels are in Scenario Builder. Resource locations are fictional."}]}]}}
def overview(path,brush,original,resources,places,infos,starts,river_features):
 # Original authored map overview, exactly the generated terrain raster.
 # Geographic information is presented separately from the engine's brush classes.
 size=1344;scale=3; pad=58
 colors=np.array([[90,112,63],[41,117,137],[23,62,87]],dtype=np.uint8)
 rgb=colors[brush]
 added=(brush==0)&~original
 rgb[added]=[116,139,76]
 # Native edge is fixed, render the honest map canvas including the rim.
 raw=Image.fromarray(rgb).resize((size,size),Image.Resampling.NEAREST)
 img=Image.new("RGB",(size+2*pad,size+192),(12,26,36));img.paste(raw,(pad,90));draw=ImageDraw.Draw(img)
 fontpath="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"; boldpath="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
 font=lambda n,b=False:ImageFont.truetype(boldpath if b else fontpath,n)
 draw.text((pad,21),"FLORIDA & CARIBBEAN",font=font(34,True),fill=(236,226,196))
 draw.text((pad,60),"COLOSSAL  /  448 × 448 tiles  /  Geographic reference + playable island enlargement",font=font(17),fill=(161,190,195))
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
 for x,y,name in [(45,178,"GULF OF MEXICO"),(255,80,"ATLANTIC OCEAN"),(150,415,"CARIBBEAN SEA")]:
  draw.text(pix(x,y),name,font=font(19,True),fill=(160,205,213))
 draw.rectangle((pad,90,pad+size,90+size),outline=(191,211,200),width=2)
 draw.text((pad,90+size+18),"Terrain",font=font(16,True),fill=(237,226,194))
 items=[("Source land",(90,112,63)),("Playable expansion",(116,139,76)),("Shelf",(41,117,137)),("Deep water",(23,62,87)),*[(k.capitalize(),v) for k,v in cols.items()]]
 pos=pad+95
 for name,c in items:
  draw.rectangle((pos,90+size+23,pos+17,90+size+40),fill=c,outline=(161,179,165));draw.text((pos+22,90+size+20),name,font=font(14),fill=(224,230,216));pos+=int(font(14).getlength(name))+39
 draw.text((pad,90+size+62),"Natural Earth v5.1.2 public-domain vectors · Rivers shown as reference lines only · Resources are fictional",font=font(15),fill=(164,190,193))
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
  (args.out/("caribbean-"+str(n)+".json")).write_text(raw,encoding="utf-8")
 metadata={"edge":N,"bounds":[WEST,SOUTH,EAST,NORTH],"source":"Natural Earth 1:10m v5.1.2","sourceSHA256":HASHES,"projection":"local equirectangular, standard parallel approximately 25.5°N",
 "sourceLandTiles":int(orig.sum()),"playableLandTiles":int(land.sum()),"resources":{k:sum(r[2]==k for r in rs) for k in ("food","timber","steel","oil")},
 "starts":starts,"cities":places,"islands":infos,"limits":"One immutable perimeter tile isolated by an inner water gutter. No continuous elevation brush. Shallow shelf threshold 200m with local abstract boat-launch basins. Modern place names presentation-only. Major islands intentionally enlarged; tiny cays decorative. Fictional game resource clumps, not actual locations."}
 (args.out/"caribbean-geography.json").write_text(json.dumps(metadata,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
 overview(args.out/"caribbean-overview.png",brush,orig,rs,places,infos,starts,data["rivers_lake_centerlines"]["features"])
 print(json.dumps(metadata,ensure_ascii=False))
if __name__=="__main__":main()
