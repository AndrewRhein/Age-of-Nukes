extends SceneTree
# Literal previous classifier is the independent oracle; the actual
# native shortcut and all other control behavior are shared.
class Prior extends "res://command.gd":
 func production_sites(mode):
  var sites=[]
  for u in g.units.values():
   if not g.own(u):continue
   match mode:
    "waiting":
     if u[18] and u[18][0][1]<=0:sites.append(u)
    "idle":
     if not u[9] and u[17] and not u[18]:sites.append(u)
    _:
     if u[9] or u[18] or site_installation(u).get("left",0)>0:sites.append(u)
  return sites
const Candidate=preload("res://command.gd")
class Art:
 var textures={}
class Game:
 var hud=Node2D.new()
 var vis=Art.new()
 var db={"types":{}}
 var units={}
 var selected=[]
 var focus=0
 var place="home"
 var refreshed=0
 var session={"seat":0,"civicReview":false}
 func own(u):return u[2]==session.seat
 func center_on(u):focus=int(u[0])
 func set_place(k):place=k
 func refresh():refreshed+=1
func _init():run.call_deferred()
func ids(rows):return rows.map(func(u):return int(u[0]))
func parity(a,b):
 for mode in ["active","waiting","idle",""]:
  assert(ids(a.production_sites(mode))==ids(b.production_sites(mode)))
func key(deck,mode):
 var e=InputEventKey.new();e.keycode=KEY_F8;e.pressed=true
 e.shift_pressed=mode=="waiting";e.ctrl_pressed=mode=="idle"
 return deck.hotkey(e)
func med(a):a.sort();return a[a.size()/2]
func p95(a):a.sort();return a[ceili(a.size()*.95)-1]
func timed(fn,n):
 var t=Time.get_ticks_usec()
 for i in n:fn.call()
 return Time.get_ticks_usec()-t
func run():
 var fixture=OS.get_environment("AON_PRODUCTION_LOCATE_FIXTURE")
 assert(fixture!="","Actual controlled civilian World fixture required")
 var data=JSON.parse_string(FileAccess.get_file_as_string(fixture))
 assert(data.rows.size()>3000 and data.paid==12 and data.paidFields==1)
 var ga=Game.new();root.add_child(ga.hud);var gb=Game.new();root.add_child(gb.hud)
 var a=Prior.new(ga);var b=Candidate.new(gb)
 for r in data.rows:ga.units[int(r[0])]=r
 gb.units=ga.units
 parity(a,b)
 assert(a.production_sites("active").size()==7)
 for i in 20:
  assert(key(a,"active") and key(b,"active"));assert(ga.selected==gb.selected and ga.focus==gb.focus and ga.place==gb.place and ga.refreshed==gb.refreshed)
 # Actual paid queue rows under both live seat identities. Subsequent
 # authoritative UI corrections exercise all installation/queue paths.
 for seat in [0,1]:
  ga.session.seat=seat;gb.session.seat=seat;parity(a,b)
  for i in 20:assert(key(a,"idle") and key(b,"idle"));assert(ga.selected==gb.selected and ga.focus==gb.focus)
 ga.session.seat=0;gb.session.seat=0
 var completed=ga.units.values().filter(func(r):return r[2]==0 and not r[18].is_empty())
 completed.front()[18][0][1]=0
 for r in ga.units.values():
  if r[2]!=0:continue
  if r[1]=="townCenter":r[34]={"district":{"left":77}};break
 for r in ga.units.values():
  if r[2]!=0:continue
  if r[1] in ["farm","lumber","mine"]:r[34]={"annex":{"left":92}}
  if r[1]=="worker":r[34]={"district":{"left":1},"annex":{"left":1}}
 for review in [false,true]:
  ga.session.civicReview=review;gb.session.civicReview=review;parity(a,b)
  for mode in ["active","waiting","idle"]:
   for i in 20:assert(key(a,mode) and key(b,mode));assert(ga.selected==gb.selected and ga.focus==gb.focus)
 # Same dictionary corrections are live, including canceled installation,
 # removed/reinserted producer and changed owner, not cached membership.
 for r in ga.units.values():
  if r[34] is Dictionary and not r[34].is_empty():r[34]={}
 parity(a,b)
 var item=completed.front();var id=int(item[0]);ga.units.erase(id);parity(a,b);ga.units[id]=item;item[2]=1;parity(a,b);item[2]=0
 if OS.get_environment("AON_PRODUCTION_LOCATE_BENCH")!="1":
  print("Pass: actual large civilian World, accepted paid queues, native exact F8/Shift/Ctrl+F8 ordering and same-dictionary corrections")
  ga.hud.free();gb.hud.free();quit(0);return
 for review in [false,true]:
  ga.session.civicReview=review;gb.session.civicReview=review
  for mode in ["active","waiting","idle"]:
   var aa=[];var bb=[];var ha=[];var hb=[]
   for i in 50:
    if i%2==0:
     aa.append(timed(func():a.production_sites(mode),50));bb.append(timed(func():b.production_sites(mode),50))
     ha.append(timed(func():key(a,mode),50));hb.append(timed(func():key(b,mode),50))
    else:
     bb.append(timed(func():b.production_sites(mode),50));aa.append(timed(func():a.production_sites(mode),50))
     hb.append(timed(func():key(b,mode),50));ha.append(timed(func():key(a,mode),50))
    assert(ga.selected==gb.selected and ga.focus==gb.focus)
    parity(a,b)
   print("review=",review," mode=",mode," 50-lookups µs p50 ",med(aa),"→",med(bb)," p95 ",p95(aa),"→",p95(bb),"; 50-F8 dispatches p50 ",med(ha),"→",med(hb)," p95 ",p95(ha),"→",p95(hb))
 print("Pass: actual large civilian World, accepted paid queues, native exact F8/Shift/Ctrl+F8 ordering and same-dictionary corrections")
 ga.hud.free();gb.hud.free();quit(0)
