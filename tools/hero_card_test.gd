extends SceneTree
# Draw the real command panel shortcut, then route its actual mouse button
# and F7 event through the panel. No generated meshes are needed for this test.
const Deck=preload("res://command.gd")
class Ink extends Node2D:
 var deck
 var bounds=Rect2(300,344,62,74)
 func _draw():
  if deck:
   deck.buttons.clear()
   deck.draw_hero_strip()
   var rank=deck.g.state.get("hero",{}).get("leadership",{})
   if rank:
    deck.hero_leadership(rank,150,0,380,2.55,14)
    draw_set_transform(Vector2(250,180),0.,Vector2(1,.5))
    deck.hero_support_ring(deck.g.units[7],.5)
    deck.hero_support_ring(deck.g.units[11],.5)
    draw_set_transform(Vector2.ZERO)

class Art:
 var textures={}
 var models=[]
 var portrait_image:Image
 var has_model_atlas=false
 func _init():
  # Desktop CI has the fresh generated atlas. A portrait-only trial can
  # supply the same baker's actual outputs without all meshes and sheets.
  var trial_atlas=OS.get_environment("AON_HERO_PORTRAIT_ATLAS")
  var trial_catalog=OS.get_environment("AON_HERO_PORTRAIT_CATALOG")
  if trial_atlas and trial_catalog:
   models=JSON.parse_string(FileAccess.get_file_as_string(trial_catalog))
   portrait_image=Image.load_from_file(trial_atlas)
  else:
   var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
   models=db.get("catalog",{}).get("president",{}).get("skins",[]) if db else []
   if models and FileAccess.file_exists("res://art/shared.png"):portrait_image=Image.load_from_file("res://art/shared.png")
  has_model_atlas=portrait_image!=null and not portrait_image.is_empty()
  if not has_model_atlas:
   portrait_image=Image.create_empty(256,256,false,Image.FORMAT_RGBA8)
   portrait_image.fill(Color("9c7048"))
  textures.shared=ImageTexture.create_from_image(portrait_image)
 func seat_hero(seat):return models[seat%models.size()] if models else {"name":"Hero %d"%seat,"portrait":0}

class WatchStub:
 var enabled=false
 func on():return enabled

class Game:
 var hud=Ink.new()
 var vis=Art.new()
 var watch=WatchStub.new()
 var db={}
 var mouse=Vector2(320,370)
 var size=Vector2(1024,600)
 var panel_y=176.
 var page="game"
 var modal=false
 var session={"seat":0,"stress":false}
 var state={"hero":{"status":"field","focus":7,"hp":262,"max":350,"cd":117},"dead":false,"win":-1}
 var units={7:[7,"president",0,12.,23.,0.,0.,262],9:[9,"apc",0,17.,28.,0.,0.,300],10:[10,"hq",0,5.,8.,0.,0.,500],11:[11,"president",1,99.,99.,0.,0.,350]}
 var selected=[]
 var focus=0
 var place="farm"
 func group_controls_allowed():return not modal and not watch.on() and not state.dead and state.win==-1
 func set_place(k):place=k
 func own(u):return int(u[2])==int(session.seat)
 func center_on(u):focus=int(u[0])
 func refresh():pass

var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)
func _init():run.call_deferred()
func redraw(g):
 g.hud.queue_redraw()
 await process_frame
 await process_frame
func run():
 var g=Game.new()
 var deck=Deck.new(g)
 g.hud.deck=deck
 root.add_child(g.hud)
 await redraw(g)
 check(deck.buttons.size()==1 and deck.buttons[0][1]==["do","hero"],"Hero card not drawn")
 check(deck.buttons[0][0]==g.hud.bounds and deck.hero_strip_contains(g.hud.bounds.get_center()),"Leader portrait not aligned with bottom-left hotkeys")
 var atlas=Image.new()
 check(atlas.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://art/hero_portraits.webp"))==OK,"Portrait atlas could not decode")
 check(atlas.get_size()==Vector2i(768,480),"Portrait atlas size")
 var faces={}
 var roster=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json")).catalog.president.skins
 check(roster.size()==37,"Expected full portrait roster")
 for model in roster:
  var face=atlas.get_region(Rect2i(Deck.hero_face_region(int(model.heroModel))))
  var pixels=hash(face.get_data())
  check(face.get_size()==Vector2i(96,96) and not faces.has(pixels),"Missing or repeated generated portrait: "+model.name)
  faces[pixels]=true
 var prophet_face=atlas.get_region(Rect2i(Deck.hero_face_region(226)))
 check(not faces.has(hash(prophet_face.get_data())),"Prophet portrait should be unique")
 check(not Deck.hero_face_region(227).has_area(),"Unknown hero should use the original model fallback")
 var name=g.vis.seat_hero(0).name
 check(deck.buttons[0][2][1]==name+"   ·   F7" and "262 / 350 HP" in deck.buttons[0][2][2],"Card did not use actual seat portrait and health")
 if g.vis.has_model_atlas:
  var seen={}
  for model in g.vis.models:
   var tile=deck.shared_tile(int(model.portrait))[1]
   var crop=Deck.hero_portrait_crop(tile)
   var old_faces=g.vis.portrait_image.get_region(Rect2i(crop))
   var pixels=hash(old_faces.get_data())
   check(old_faces.get_used_rect().has_area() and not seen.has(pixels),"Blank or repeated hero portrait: "+model.name)
   seen[pixels]=true
  check(seen.size()==g.vis.models.size(),"Hero portrait roster mismatch")
  print("Checked ",seen.size()," distinct original model head-and-shoulder crops")
 g.session.seat=1
 await redraw(g)
 check(deck.buttons[0][2][1]==g.vis.seat_hero(1).name+"   ·   F7","Card kept the first seat's portrait name")
 g.session.seat=0
 var rank={"level":2,"xp":150.,"from":75,"next":225,"rate":1.,"stewardship":5,"radius":7,"maxWorkers":6,"active":true}
 g.state.hero.leadership=rank
 await redraw(g)
 check(deck.buttons[0][2][1]==name+"   ·   Lv 2   ·   F7","Card did not indicate leadership level")
 check("+5% nearby Food & Timber deliveries" in deck.buttons[0][2][2],"Hero card lacks stewardship reward")
 check(Deck.hero_stewardship({"stewardship":0})=="Level 2 unlocks +5% Food & Timber deliveries.","Missing unlock hint")
 check(deck.hero_rank_for(g.units[7])==rank and not deck.hero_rank_for(g.units[11]),"Support ring must belong only to the own field hero")
 g.watch.enabled=true
 check(not deck.hero_rank_for(g.units[7]),"Spectator should not draw the support ring")
 g.watch.enabled=false
 check(is_equal_approx(Deck.hero_progress(rank),.5),"Rank bar should advance from the current threshold")
 rank.active=false
 await redraw(g)
 rank.level=4;rank.xp=450;rank.from=450;rank.next=0;rank.rate=2.;rank.stewardship=15
 await redraw(g)
 check(Deck.hero_progress(rank)==1.,"Maximum leadership rank bar should be full")
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 click.position=g.hud.bounds.get_center()
 g.focus=99
 check(deck.press_hero_strip(click) and g.selected==[7] and g.focus==99 and g.place=="","Single portrait click must select without moving camera")
 click.double_click=true
 check(deck.press_hero_strip(click) and g.selected==[7] and g.focus==7,"Double portrait click must center")
 click.double_click=false
 var key=InputEventKey.new()
 key.keycode=KEY_F7
 key.pressed=true
 g.focus=99
 check(deck.hotkey(key) and g.selected==[7] and g.focus==7 and g.place=="","F7 should select the owner’s hero and clear placement")
 g.state.hero={"status":"aboard","focus":9,"hp":262,"max":350,"cd":100}
 g.state.hero.leadership=rank
 check(not deck.hero_rank_for(g.units[7]),"Aboard hero should not draw support ring")
 await redraw(g)
 check("transport" in deck.buttons[0][2][2],"Aboard card lacks transport hint")
 check(deck.press_hero_strip(click),"Portrait mouse input not consumed")
 check(g.selected==[9] and g.focus==7,"Single aboard portrait click must select transport without moving camera")
 click.double_click=true
 check(deck.press_hero_strip(click) and g.selected==[9] and g.focus==9,"Double aboard portrait click should locate carrying transport")
 click.double_click=false
 g.state.hero={"status":"training","focus":10,"remaining":57}
 await redraw(g)
 check("training" in deck.buttons[0][2][2],"Training card lacks queue hint")
 check(deck.hotkey(key) and g.selected==[10],"F7 should find the replacement queue")
 g.state.hero.remaining=0
 await redraw(g)
 check("clear exit" in deck.buttons[0][2][2],"Completed queue should indicate blocked exit")
 g.state.hero={"status":"lost","focus":10}
 check(deck.hotkey(key) and g.selected==[10],"F7 should find HQ if the hero is lost")
 g.state.hero.focus=0
 g.selected=[9]
 check(deck.hotkey(key) and g.selected==[9] and "Rebuild HQ" in deck.local_notice,"Missing HQ should not change selection")
 g.state.hero={"status":"field","focus":11,"hp":350,"max":350,"cd":0}
 check(deck.hotkey(key) and g.selected==[9],"F7 accepted a stale rival locator")
 g.watch.enabled=true
 await redraw(g)
 check(not deck.buttons and not deck.hotkey(key),"Spectators must not get the hero shortcut")
 g.watch.enabled=false
 g.session.stress=true
 await redraw(g)
 check(not deck.buttons and not deck.hotkey(key),"Hero card shouldn't be drawn in a stress fixture")
 g.session.stress=false
 g.state.dead=true
 check(not deck.hotkey(key),"Eliminated player still received hero shortcut")
 g.state.dead=false
 g.state.win=0
 check(not deck.hotkey(key),"Finished match still received hero shortcut")
 g.state.win=-1
 # The local test Prophet gets his own live portrait, never a rival.
 g.session.invoker=true
 g.units=g.units.duplicate()
 g.units[13]=[13,"prophet",0,20.,30.,0.,0.,75,100,0]
 g.units[12]=[12,"prophet",1,20.,30.,0.,0.,75,100,0]
 g.state.hero={"status":"field","focus":7,"hp":262,"max":350,"cd":0}
 await redraw(g)
 check(deck.buttons.size()==2 and deck.buttons[1][1]==["prophet_portrait",13],"Own deployed Prophet needs a second portrait")
 var prophet_bounds=deck.buttons[1][0]
 check(prophet_bounds.position.x==g.hud.bounds.end.x+4 and not prophet_bounds.intersects(g.hud.bounds),"Prophet overlaps leader")
 click.position=prophet_bounds.get_center()
 g.focus=99
 check(deck.press_hero_strip(click) and g.selected==[13] and g.focus==99,"Single Prophet click must select without centering")
 click.double_click=true
 check(deck.press_hero_strip(click) and g.selected==[13] and g.focus==13,"Double Prophet click must center")
 click.double_click=false
 g.selected=[7]
 click.button_index=MOUSE_BUTTON_RIGHT
 check(deck.press_hero_strip(click) and g.selected==[7],"Right-click must be consumed without a field command")
 click.button_index=MOUSE_BUTTON_LEFT
 click.alt_pressed=true
 check(deck.press_hero_strip(click) and g.selected==[7],"Alt-click must not select or ping")
 click.alt_pressed=false
 g.modal=true
 await redraw(g)
 check(not deck.buttons and not deck.hero_strip_contains(click.position),"Modal should hide portrait hitboxes")
 g.modal=false
 g.session.online=true
 await redraw(g)
 check(deck.buttons.size()==1,"Local Prophet portrait leaked online")
 g.session.online=false
 g.units=g.units.duplicate()
 g.units.erase(13)
 await redraw(g)
 check(deck.buttons.size()==1 and not deck.focus_prophet(13),"Removed Prophet still selectable")
 # Unlimited recruits use bounded pages; every living own Prophet retains
 # an individual selectable portrait, including the last overflow entry.
 g.units=g.units.duplicate()
 for id in range(20,30):g.units[id]=[id,"prophet",0,20.,30.,0.,0.,75,100,0]
 await redraw(g)
 check(deck.buttons.size()<=5 and deck.buttons.back()[1]==["prophet_next"],"Large spellbook portrait strip is not bounded")
 var visited={}
 for n in 8:
  var rects=deck.hero_strip_rects()
  for item in rects:
   if int(item[1])>0:
    click.position=item[0].get_center()
    check(deck.press_hero_strip(click) and g.selected==[item[1]],"Wrong Prophet selected from paged portrait")
    visited[item[1]]=true
  click.position=rects.back()[0].get_center()
  check(deck.press_hero_strip(click),"Portrait pager missing")
  await redraw(g)
 check(visited.size()==10,"Not all deployed Prophets reachable")
 g.state.erase("hero")
 check(not deck.hotkey(key),"Old packet without a locator must remain valid")
 g.hud.free()
 if not failures:print("Pass: all 37 generated leader portraits, local Prophet paging, individual single and double-click HUD input, health, F7, leadership, transport, queue and isolation")
 quit(int(failures>0))
