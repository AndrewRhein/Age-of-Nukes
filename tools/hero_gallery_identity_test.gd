extends SceneTree
const Deck=preload("res://command.gd")
class Catalog extends "res://visuals.gd":
 func _init():
  db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
  presidents=db.catalog.president.skins

class PortraitDraw extends RefCounted:
 var calls=[]
 func draw_texture_rect_region(texture,dest,source,tint):
  calls.append([texture,dest,source,tint])

class Game extends Node:
 var page="home"
 var size=Vector2(1280,720)
 var vis=Catalog.new()
 var db=vis.db
 var hud=PortraitDraw.new()
 var inspect_keys=["president","worker"]
 var inspect_idx=0
 var inspect_calls=0
 var study_civ=1
 var study_job=0
 var president_walk=false
 func home():page="home"
 func inspect():inspect_calls+=1

func fail(message:String):
 printerr(message)
 quit(1)

func _init():run.call_deferred()

func run():
 var game=Game.new()
 root.add_child(game)
 var lib=preload("res://library.gd").new()
 game.add_child(lib)
 await process_frame
 var catalog=game.vis
 if catalog.presidents.size()!=37:
  fail("Expected 37 real leader model identities")
  return
 var portraits=Image.new()
 if portraits.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://art/hero_portraits.webp"))!=OK or portraits.get_size()!=Vector2i(768,480):
  fail("Tracked leader portrait atlas is missing")
  return
 var deck=Deck.new(game)
 var faces={}
 var sources={}
 # The source model list may start with Biden rather than Trump. Stable
 # IDs, not the array index, identify a network seat and its portrait.
 var ordered=catalog.presidents.duplicate()
 ordered.sort_custom(func(a,b):return int(a.heroModel)<int(b.heroModel))
 for i in ordered.size():
  var model=ordered[i]
  var number=189+i
  if int(model.heroModel)!=number or sources.has(model.source):
   fail("Missing or repeated hero model/source: "+str(number))
   return
  sources[model.source]=true
  var index=catalog.presidents.find(model)
  var entry=lib.models.filter(func(m):return m.id=="V-%d"%number)
  if entry.size()!=1 or entry[0].name!=model.name or not entry[0].file.ends_with(model.source+".js"):
   fail("Model library source does not correspond to hero %d"%number)
   return
  var choice=lib.target(entry[0])
  if choice.get("key","")!="president" or int(choice.get("skin",-1))!=index:
   fail("Model library chose the wrong named leader skin: "+model.name)
   return
  # Each library handoff resets the previous Run toggle to the same
  # standing pose as choosing a leader in the ordinary study dropdown.
  game.president_walk=true
  catalog.study_skin=(index+1)%37
  game.study_civ=0
  lib.chosen=entry[0].id
  lib.root.visible=true
  var calls=game.inspect_calls
  lib.view()
  if game.inspect_calls!=calls+1 or game.inspect_keys[game.inspect_idx]!="president" or game.president_walk or catalog.study_skin!=index or game.study_civ!=1 or lib.root.visible:
   fail("Leader library handoff did not reset its own pose/skin: "+model.name)
   return
  # Resolve the actual seat identity, then call the exact portrait paint
  # routine used by the F7 hero card. It must use the matching atlas crop.
  var seat=i%12
  catalog.roster=[]
  for n in 12:catalog.roster.append({"civ":n,"heroModel":int(ordered[(i+n+1)%37].heroModel)})
  catalog.roster[seat].heroModel=number
  var resolved=catalog.seat_hero(seat)
  if not is_same(resolved,model):
   fail("Seat resolver didn't return its assigned figure: "+model.name)
   return
  var crop=Rect2(i%8*96,floori(i/8.)*96,96,96)
  if Deck.hero_face_region(number)!=crop:
   fail("Portrait atlas index disagrees with stable model ID")
   return
  var face=portraits.get_region(Rect2i(crop))
  var fingerprint=hash(face.get_data())
  if faces.has(fingerprint):
   fail("Repeated actual portrait for "+model.name)
   return
  faces[fingerprint]=true
  game.hud.calls.clear()
  var dest=Rect2(4,3,54,54)
  deck.card_face(dest,resolved,true)
  if game.hud.calls.size()!=1 or game.hud.calls[0][1]!=dest or game.hud.calls[0][2]!=crop or game.hud.calls[0][3]!=Color.WHITE:
   fail("F7 portrait draw did not use the actual seat's crop")
   return
 if ordered[0].source!="us-president" or ordered[0].texture!="infantry_president" or ordered[0].name!="Donald Trump":
  fail("Supplied Trump figurine did not retain its stable source")
  return
 # Library navigation for non-leaders must not reset the hero stance.
 game.president_walk=true
 lib.chosen="C-001"
 lib.root.visible=true
 lib.view()
 if not game.president_walk or game.inspect_keys[game.inspect_idx]!="worker":
  fail("Leader pose reset leaked into an unrelated model")
  return
 game.free()
 print("Pass: 37 exact hero sources, library skin/standing handoffs, actual seat resolution and F7 portrait crops")
 quit()
