extends SceneTree
const Magic=preload("res://magic_icons.gd")
const Deck=preload("res://command.gd")
const Power=preload("res://powerbook_ui.gd")
const Card=preload("res://command_card.gd")
class DrawSpy:
 var images=[]
 var lines=[]
 func draw_texture_rect_region(tex,dest,src,tint=Color.WHITE):images.append([tex,dest,src,tint])
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_line(_a,_b,_c,_w=1.):pass
 func draw_string(font,_pos,value,align,width,fs,_c):
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width:lines.append([str(value),width,fs])
class Art:
 var textures={}
class Game:
 var db={}
 var vis=Art.new()
 var hud=DrawSpy.new()
 var size=Vector2(1024,600)
 var state={}
 var writes=[]
 func box(_x,_y,_w,_h,_c):pass
 func send(p):writes.append(p)
class Desk:
 const FACE=preload("res://ui/OpenSans-Semibold.ttf")
 const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
 var g
 var buttons=[]
 func _init(game):g=game
 func label(value,x,y,w,_color,fs,font=FACE):g.hud.draw_string(font,Vector2(x,y),value,HORIZONTAL_ALIGNMENT_LEFT,w,fs,Color.WHITE)
 func button(r,_text,action,_active=false,_size=13):buttons.append([r,action])
class NativeCanvas extends Node2D:
 var draws=0
 func _draw():
  for i in Magic.KEYS.size():
   Magic.draw(self,Magic.KEYS[i],Rect2(8+i%4*50,8+floori(float(i)/4.)*50,36,36))
  draws+=1
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("MAGIC ICON QA: "+why)
func power(cost,need,unlocked,remaining,active,unlock,cast):
 return {"cost":cost,"need":need,"unlocked":unlocked,"remaining":remaining,"active":active,"unlockBlocked":unlock,"castBlocked":cast}
func fixture(expanded):
 return {"expanded":expanded,"readOnly":false,"seat":0,"points":5,"earned":7,"max":10,"raw":1850,"next":2300,"progress":.5,"powers":{
  "harvest":power(1,null,true,0,0,"Already unlocked.",""),
  "mason":power(2,"harvest",true,0,0,"Already unlocked.",""),
  "renewal":power(2,"harvest",false,0,0,"Unlock Harvest Blessing first.","Unlock this power first."),
  "workshop":power(3,"mason",false,0,0,"","Unlock this power first."),
  "wayfarer":power(2,"renewal",false,0,0,"Unlock Ward of Renewal first.","Unlock this power first.")}}
func _initialize():call_deferred("run")
func run():
 var tex=Magic.ATLAS
 var art=tex.get_image()
 check(art!=null and art.get_size()==Vector2i(512,512) and art.detect_alpha()!=Image.ALPHA_NONE,"actual imported lossless RGBA atlas")
 var hashes={}
 for i in Magic.KEYS.size():
  var key=Magic.KEYS[i];var cell=Magic.source(key)
  check(cell==Rect2(i%4*128,floori(float(i)/4.)*128,128,128),"stable artwork cell "+key)
  var image=art.get_region(Rect2i(cell))
  var opaque=0;var transparent=0;var edge=0
  for x in 128:
   for y in 128:
    var a=image.get_pixel(x,y).a
    opaque+=int(a>.5);transparent+=int(a==0.)
    if x==0 or y==0 or x==127 or y==127:edge+=int(a>0.)
  check(opaque>4000 and transparent>4000 and edge==0,"legible alpha isolation "+key)
  var hash=hash(image.get_data())
  check(not hashes.has(hash),"duplicate source motif "+key);hashes[hash]=true
 check(Magic.source("sanctuaryCancel")==Magic.source("invokerCancel") and Magic.source("sanctuaryArchiveCancel")==Magic.source("invokerCancel") and Magic.source("civicRenewal")==Magic.source("renewal"),"intentional semantic aliases")
 check(not Magic.source("unknown").has_area(),"unrelated action mapped to magic atlas")
 # Actual native CanvasItem imports and draws all 16 cells once per call.
 var canvas=NativeCanvas.new();root.add_child(canvas);canvas.queue_redraw();await process_frame;await process_frame
 check(canvas.draws>0,"native CanvasItem did not draw imported art");canvas.queue_free()
 # Actual command.gd routes, including original cost badges, not just
 # helper geometry. No action, selection, timer or packet changes.
 var g=Game.new();var deck=Deck.new(g)
 var slot=Rect2(18,36,50,41);var inner=slot.grow(-2)
 var command_keys=["invokerHush","invokerStone","invokerTide","invokerMend","sanctuaryCharter","sanctuaryArchive","sanctuaryCancel","sanctuaryArchiveCancel","invokerCancel","communityWorkday","civicRelief","civicSettlers","civicRenewal"]
 for key in command_keys:
  for dim in [false,true]:
   g.hud.images.clear();g.hud.lines.clear()
   deck.icon(key,inner,0,dim)
   check(g.hud.images.size()==1,"expected one atlas draw "+key)
   if g.hud.images.size()!=1:continue
   var record=g.hud.images[0]
   check(record[0]==tex and record[2]==Magic.source(key) and record[3]==(Magic.DIM if dim else Color.WHITE),"actual icon mapping/dim "+key)
   check(inner.encloses(record[1]) and record[1].size==Vector2(25,25) and record[1].end.y<=slot.end.y-14,"art overlaps legacy caption "+key)
   check(not Card.caption(key,Deck.BOLD,slot.size.x-4.).is_empty(),"legacy caption missing "+key)
 # The Invoker is a person: his card shows his face, not a spell.
 g.hud.images.clear()
 deck.icon("invoker",inner,0,false)
 check(g.hud.images.size()==1 and g.hud.images[0][0]==Deck.INVOKER_FACE,"Invoker card lost his portrait")
 # Both Powerbook layouts draw actual assets, preserving click locations,
 # status gating, font bounds and no accidental packet.
 var desk=Desk.new(g)
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size);g.size=size
  for expanded in [false,true]:
   g.state.powerbook=fixture(expanded);desk.buttons.clear();g.hud.images.clear();g.hud.lines.clear()
   var before=g.state.duplicate(true)
   Power.panel(desk)
   check(g.hud.images.size()==(5 if expanded else 3),"wrong original/expanded card count")
   for i in g.hud.images.size():
    var row=g.hud.images[i];var key=Power.EXPANDED_KEYS[i] if expanded else Power.KEYS[i]
    check(row[0]==tex and row[2]==Magic.source(key),"Powerbook art mapping "+key)
    check(Rect2(Vector2.ZERO,size).encloses(row[1]) and row[1].size.x==(28. if expanded else 33.),"Powerbook icon rect outside viewport")
   check(g.hud.lines.is_empty(),"Powerbook text clipped at %s: %s"%[size,g.hud.lines])
   var acts=desk.buttons.map(func(b):return b[1])
   check(["powerbook","harvest","cast"] in acts and ["powerbook","mason","cast"] in acts and not ["powerbook","renewal","unlock"] in acts,"art changed existing action gating")
   if expanded:check(["powerbook","workshop","unlock"] in acts and not ["powerbook","wayfarer","unlock"] in acts,"expanded branch lock changed")
   for b in desk.buttons:check(Rect2(Vector2.ZERO,size).encloses(b[0]),"existing hit region outside viewport")
   check(g.state==before and g.writes.is_empty(),"art changed authoritative status or issued an order")
 if failures==0:print("Pass: imported transparent 16 original painted motifs, unique isolated alpha, actual native command art and dim/caption bounds, both Powerbook layouts and unchanged action state at three viewports")
 quit(1 if failures else 0)
