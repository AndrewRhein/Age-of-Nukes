extends RefCounted
## Local register of existing own civilian economy buildings. Counts from
## current visible authoritative rows only; no orders, forecasts or writes.
const PAGE="civic"
const KINDS=["hq","townCenter","home","flats","office","farm","field","lumber","mine","oil","refinery","market","university"]
const FILTERS=["All sites","Unfinished","Queued / installing","Waiting"]
const GOLD=Color("ecc883")
const TEXT=Color("eef4f5")
const DIM=Color("a1b7c2")
const RED=Color("ff806d")
const GREEN=Color("88e2b9")
const INK=Color("0c1922fa")
const LINE=Color("38515b")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
var g
var desk_ref:WeakRef
var desk:
 get:return desk_ref.get_ref()
var source
var source_seat=-1
var source_filter=-1
var data={}
var filter=0
var kind=""
var offset=0
var cycle={}
var cycle_seat=-1
var drawn_size=Vector2.ZERO
var drawn_seat=-1
var rows_per_page=6
var release=false

func _init(game,owner):g=game;desk_ref=weakref(owner)

func available()->bool:
 return g.has_method("economy_needs_allowed") and g.economy_needs_allowed() and int(g.session.get("seat",-1)) in range(12)

func clear_cache():
 source=null;source_seat=-1;source_filter=-1;data={};drawn_size=Vector2.ZERO;drawn_seat=-1

func reset():
 clear_cache();filter=0;kind="";offset=0;cycle.clear();cycle_seat=-1;release=false

func opened():
 clear_cache();filter=0;kind="";offset=0

func closed():
 clear_cache();kind="";offset=0

static func valid(row:Variant,seat:int,types:Dictionary)->bool:
 if not row is Array or row.size()<35 or seat<0 or seat>=12:return false
 if int(row[2])!=seat or not row[1] in KINDS or row[7]<=0:return false
 var spec=types.get(row[1],{})
 return spec is Dictionary and spec.get("category")=="Economy" and spec.get("b",false)==true and row[18] is Array

static func installation(row:Array)->Dictionary:
 if row[34] is Dictionary:
  for key in ["district","annex","sanctuary"]:
   var value=row[34].get(key,{})
   if value is Dictionary and float(value.get("left",0))>0:return value
   if key=="sanctuary" and value is Dictionary:
    var archive=value.get("archive",{})
    if archive is Dictionary and float(archive.get("left",0))>0:return {"left":archive.left,"kind":"sanctuaryArchive"}
 return {}

static func facts(row:Array)->Dictionary:
 var unfinished=float(row[9])>0
 var q=row[18]
 var head=q[0] if not q.is_empty() and q[0] is Array and q[0].size()>=2 else []
 var install=installation(row)
 var waiting=not head.is_empty() and float(head[1])<=0
 var blocked=row[31]=="Route blocked"
 return {"unfinished":unfinished,"ready":not unfinished,"jobs":q.size(),"head":head,"installation":install,"waiting":waiting or blocked,"priority":row.size()>37 and row[37]==true and unfinished}

static func eligible(f:Dictionary,which:int)->bool:
 match which:
  1:return f.unfinished
  2:return f.jobs>0 or not f.installation.is_empty()
  3:return f.waiting
 return true

# Authoritative visible snapshots commonly retain ascending entity IDs.
# Skip comparator sorting only for a strictly increasing group; any
# inversion or equal integer ID goes through the original comparator.
static func order_rows(rows:Array):
 if rows.size()<2:return
 var previous=int(rows[0][0])
 for i in range(1,rows.size()):
  var id=int(rows[i][0])
  if previous>=id:
   rows.sort_custom(func(a,b):return int(a[0])<int(b[0]))
   return
  previous=id

static func collect(units:Dictionary,seat:int,types:Dictionary,which:int=0)->Dictionary:
 var groups={}
 var total={"count":0,"ready":0,"unfinished":0,"jobs":0,"installs":0,"waiting":0}
 for row in units.values():
  if not valid(row,seat,types):continue
  var f=facts(row)
  total.count+=1;total.ready+=int(f.ready);total.unfinished+=int(f.unfinished)
  total.jobs+=f.jobs;total.installs+=int(not f.installation.is_empty());total.waiting+=int(f.waiting)
  if not eligible(f,which):continue
  var key=row[1]
  if not groups.has(key):groups[key]={"kind":key,"rows":[],"ready":0,"unfinished":0,"jobs":0,"installs":0,"waiting":0}
  var group=groups[key];group.rows.append(row)
  group.ready+=int(f.ready);group.unfinished+=int(f.unfinished);group.jobs+=f.jobs
  group.installs+=int(not f.installation.is_empty());group.waiting+=int(f.waiting)
 var ordered=[]
 for key in KINDS:
  if groups.has(key):
   order_rows(groups[key].rows)
   ordered.append(groups[key])
 return {"total":total,"groups":ordered,"by_kind":groups}

func current()->Dictionary:
 var seat=int(g.session.get("seat",-1))
 if not is_same(source,g.units) or source_seat!=seat or source_filter!=filter:
  if cycle_seat!=seat:cycle.clear();cycle_seat=seat
  source=g.units;source_seat=seat;source_filter=filter
  data=collect(g.units,seat,g.db.get("types",{}),filter)
 return data

func name_for(key)->String:
 return str(g.db.get("types",{}).get(key,{}).get("name",key))

func seconds(left)->String:
 return "%ds"%ceili(maxf(0.,float(left))/10.)

func site_status(row:Array)->String:
 var f=facts(row)
 if f.unfinished:return "Unfinished · "+seconds(row[9])+" work"+(" · priority" if f.priority else "")
 if not f.head.is_empty():
  return "Exit waiting" if float(f.head[1])<=0 else "Route blocked" if f.waiting else name_for(f.head[0])+" · "+seconds(f.head[1])+" work"
 if not f.installation.is_empty():return ("Sanctuary Archive · " if f.installation.get("kind","")=="sanctuaryArchive" else "Service install · ")+seconds(f.installation.get("left",0))+" work"
 if f.waiting:return "Route blocked"
 return "Ready"

func visible_rows()->Array:
 var now=current()
 if kind.is_empty():return now.groups
 return now.by_kind.get(kind,{}).get("rows",[])

func change_filter(which:int):
 if which<0 or which>=FILTERS.size():return
 filter=which;offset=0;clear_cache();desk.regions.clear()

func back():
 if kind!="":kind="";offset=0;desk.regions.clear()
 else:desk.toggle(PAGE)

func scroll(direction:int):
 if not available() or desk.page!=PAGE:return
 var n=visible_rows().size()
 offset=clampi(offset+direction*rows_per_page,0,maxi(0,ceili(float(n)/rows_per_page)-1)*rows_per_page)
 desk.regions.clear()

func select_action(action:Array):
 if not available() or desk.page!=PAGE or action.size()<4:return
 var seat=int(action[2])
 var which=int(action[3])
 if seat!=int(g.session.seat) or which!=filter:return
 var key=str(action[1])
 # Re-read current rows on every click; no stale row index or visibility
 # state is ever used to select or inspect a former owner or replaced type.
 var fresh=collect(g.units,seat,g.db.get("types",{}),which)
 var group=fresh.by_kind.get(key,{})
 if group.is_empty():return
 var rows=group.rows
 match action[0]:
  "civic_inspect":
   kind=key;offset=0;desk.regions.clear()
  "civic_select":
   var ids=rows.map(func(u):return int(u[0]));ids.sort()
   desk.toggle(PAGE);release=true;g.set_place("");g.selected=ids;g.refresh()
  "civic_locate":
   var cycle_key=key+":"+str(which)
   var id=g.deck.choose_next(rows,cycle.get(cycle_key,0))
   if id<=0:return
   cycle[cycle_key]=id;desk.toggle(PAGE);release=true;g.deck.focus_id(id)
  "civic_one":
   if action.size()!=5:return
   var id=int(action[4])
   for row in rows:
    if int(row[0])==id:
     desk.toggle(PAGE);release=true;g.deck.focus_id(id);return

func key(e:InputEventKey)->bool:
 if not available():desk.toggle(PAGE);return true
 match e.keycode:
  KEY_ESCAPE:desk.toggle(PAGE)
  KEY_BACKSPACE:back()
  KEY_LEFT,KEY_PAGEUP,KEY_UP:scroll(-1)
  KEY_RIGHT,KEY_PAGEDOWN,KEY_DOWN:scroll(1)
 return true

func mouse(e:InputEventMouseButton)->bool:
 if release and e.button_index==MOUSE_BUTTON_LEFT:
  release=false
  if not e.pressed:return true
 if desk.page!=PAGE:return false
 if not available():desk.toggle(PAGE);return true
 if not e.pressed:return true
 if drawn_size!=g.size or drawn_seat!=int(g.session.seat):return true
 if e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  scroll(-1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else 1);return true
 if e.button_index!=MOUSE_BUTTON_LEFT:return true
 release=true
 for region in desk.regions:
  if not region[0].has_point(e.position):continue
  var action=region[1]
  match action[0]:
   "page":desk.toggle(action[1]);release=true
   "civic_back":back();release=true
   "civic_filter":change_filter(int(action[1]))
   "civic_scroll":scroll(int(action[1]))
   "civic_inspect","civic_select","civic_locate","civic_one":select_action(action)
  break
 return true

func panel():
 if not available():desk.toggle(PAGE);return
 drawn_size=g.size;drawn_seat=int(g.session.seat)
 var now=current()
 var w=minf(914.,g.size.x-32.)
 var h=minf(482.,g.size.y-42.)
 var x=floorf((g.size.x-w)*.5)
 var y=floorf((g.size.y-h)*.5)
 g.box(0,0,g.size.x,g.size.y,Color("01090e80"))
 g.box(x,y,w,h,INK);g.hud.draw_rect(Rect2(x,y,w,h),LINE,false,1.)
 g.box(x,y,w,2,GOLD)
 x+=18;w-=36
 desk.label("Civic Sites",x,y+35,w-360,GOLD,27,TITLE)
 desk.button(Rect2(x+w-347,y+12,109,28),"Workforce",["page","workers"])
 desk.button(Rect2(x+w-231,y+12,104,28),"Needs",["page","needs"])
 desk.button(Rect2(x+w-120,y+12,120,28),"Close Esc",["page",PAGE])
 var total=now.total
 desk.label("%d sites · %d ready · %d unfinished · %d queued jobs · %d service installs · %d waiting"%[total.count,total.ready,total.unfinished,total.jobs,total.installs,total.waiting],x,y+64,w,TEXT,14)
 var fw=(w-15.)/4.
 for i in FILTERS.size():
  desk.button(Rect2(x+i*(fw+5.),y+78,fw,29),FILTERS[i],["civic_filter",i],i==filter,13)
 var in_detail=kind!=""
 if in_detail:
  desk.button(Rect2(x,y+115,95,25),"‹ Types",["civic_back"])
  desk.label(name_for(kind)+" · "+str(now.by_kind.get(kind,{}).get("rows",[]).size())+" matching",x+107,y+134,w-107,GOLD,15)
 else:
  desk.label("Existing type",x+8,y+135,w-630,DIM,13)
  desk.label("Ready",x+w-615,y+135,65,DIM,13)
  desk.label("Unfinished",x+w-540,y+135,90,DIM,13)
  desk.label("Jobs / svc",x+w-447,y+135,85,DIM,13)
  desk.label("Waiting",x+w-352,y+135,70,DIM,13)
 var list=visible_rows()
 rows_per_page=maxi(1,mini(8,floori((h-197.)/39.)))
 offset=clampi(offset,0,maxi(0,ceili(float(list.size())/rows_per_page)-1)*rows_per_page)
 if list.is_empty():desk.label("No matching current own civilian sites.",x+8,y+167,w-16,DIM,15)
 for i in range(offset,mini(offset+rows_per_page,list.size())):
  var yy=y+147+(i-offset)*39.
  var item=list[i]
  g.box(x,yy,w,34,Color("172c37") if i%2==0 else Color("10222c"))
  if in_detail:
   var f=facts(item)
   desk.label("#%d · (%d, %d)"%[int(item[0]),floori(item[3]),floori(item[4])],x+9,yy+22,178,GOLD,13)
   desk.label(site_status(item),x+190,yy+22,w-435,RED if f.waiting else TEXT,14)
   var count_text="%d queued"%f.jobs
   if not f.installation.is_empty():count_text+=" + service"
   desk.label(count_text,x+w-236,yy+22,146,DIM,12)
   desk.button(Rect2(x+w-81,yy+4,73,26),"Locate",["civic_one",kind,drawn_seat,filter,int(item[0])])
  else:
   desk.label(name_for(item.kind),x+8,yy+22,w-630,TEXT,14)
   desk.label(str(item.ready),x+w-615,yy+22,65,GREEN,15)
   desk.label(str(item.unfinished),x+w-540,yy+22,90,GOLD,15)
   desk.label("%d / %d"%[item.jobs,item.installs],x+w-447,yy+22,85,TEXT,14)
   desk.label(str(item.waiting),x+w-352,yy+22,65,RED if item.waiting else DIM,14)
   desk.button(Rect2(x+w-278,yy+4,87,26),"Inspect",["civic_inspect",item.kind,drawn_seat,filter])
   desk.button(Rect2(x+w-184,yy+4,83,26),"Select",["civic_select",item.kind,drawn_seat,filter])
   desk.button(Rect2(x+w-94,yy+4,86,26),"Locate",["civic_locate",item.kind,drawn_seat,filter])
 var fy=y+h-43
 if offset>0:desk.button(Rect2(x,fy,78,27),"‹ Prev",["civic_scroll",-1])
 if offset+rows_per_page<list.size():desk.button(Rect2(x+85,fy,78,27),"Next ›",["civic_scroll",1])
 desk.label("%d–%d / %d"%[offset+1 if list.size() else 0,mini(offset+rows_per_page,list.size()),list.size()],x+171,fy+19,112,DIM,12)
 desk.label("Own sites only · work remaining, not ETA · no orders issued",x+288,fy+19,w-288,DIM,12)
