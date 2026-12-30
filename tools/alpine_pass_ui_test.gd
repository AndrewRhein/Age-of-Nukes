extends SceneTree
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")
const Ground=preload("res://terrain.gd")
class Field extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func send(packet):sent.append(packet.duplicate(true))
class Art:
 var base_palette=Array()
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,txt):
 for c in g.ui.get_children():
  if c is Button and c.text==txt:return c
 return null
func click(g,txt):
 var b=find(g,txt)
 check(b!=null,"Missing button: "+txt)
 if b!=null:b.pressed.emit()
func _init():run.call_deferred()

func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 # The real source roster has exactly these names; the desktop build
 # regenerates the atlas from that roster. This UI fixture tests the new
 # entry without needing a full art bake locally.
 var maps=["Sapphire Coast","Pine Inlet","Sunset Basin","Great Desert","Desert Oasis","Dune Sea","Islands","Team Islands","Four Lakes","Ring Basin","Crossroads","Heartland","River Valley","Alpine Pass","Willow Marsh"]
 g.db={"maps":maps,"nations":[["A"],["B"],["C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.count=12
 g.profile.map_seed="731"
 g.profile.victory=g.PROSPERITY;g.profile.minutes=4;g.profile.secondaryDeadline=30;g.profile.gatherPace=150;g.profile.depositAbundance=200;g.profile.seatEras={"0":0,"11":3}
 g.profile.seatWorkers={"0":3,"11":20};g.profile.seatResources={"0":25,"11":400};g.profile.aiTargets={"0":50,"11":500}
 g.setup_ui()
 var picker
 for c in g.ui.get_children():
  if c is OptionButton and c.item_count==maps.size() and c.get_item_text(13)=="Alpine Pass":picker=c;break
 check(picker!=null,"Alpine Pass absent from setup map dropdown")
 if not picker:quit(1);return
 picker.select(13)
 picker.item_selected.emit(13)
 check(g.profile.map==13 and g.sent.back().op=="preview" and g.sent.back().map==13 and g.sent.back().seed==731 and g.sent.back().count==12,"Actual selection sends seeded 12-seat Alpine Pass preview")
 var about=g.ui.get_children().filter(func(c):return c is Label and "wide passes" in c.text)
 check(about.size()==1,"Map's description is correct")
 if about.size()==1:
  var t=about[0]
  check(t.get_theme_font("font").get_string_size(t.text,HORIZONTAL_ALIGNMENT_LEFT,-1,t.get_theme_font_size("font_size")).x<=t.size.x,"Map description clips at 1024×600")
 # Overlay actual cliff cells while keeping the four terrain colours and
 # local cosmetic surface choice independent of the underlying map bytes.
 var sample={"map":13,"biome":"temperate","n":3,"preview":Marshalls.raw_to_base64(PackedByteArray([220,220,220,220,220,80,220,220,220])),"bases":[],"cliffs":[[[0.5,1.5],[1.5,1.5]]]}
 var unchanged=sample.duplicate(true)
 check(Ground.style(sample)[0]==3 and Ground.style({"map":12,"biome":"temperate"})[0]==0,"Alpine defaults to snow; River Valley remains green")
 g.show_preview(sample)
 var image=g.preview_tex.get_image()
 check(image.get_pixel(0,0).is_equal_approx(Ground.style(sample)[1]),"Alpine snow preview palette")
 check(image.get_pixel(0,1).is_equal_approx(Color("635746")) and image.get_pixel(1,1).is_equal_approx(Color("635746")),"Actual cliff cells marked on preview")
 check(image.get_pixel(2,1).is_equal_approx(Color("15506a")) and sample==unchanged,"Water and source packet unchanged")
 g.terrain_surface="grass";g.show_preview(sample)
 check(g.preview_tex.get_image().get_pixel(0,0).is_equal_approx(Ground.style(sample,"grass")[1]) and g.preview_tex.get_image().get_pixel(1,1).is_equal_approx(Color("635746")),"Cliff overlay survives cosmetic override")
 g.terrain_surface="auto"
 check(g.seat_count()==12,"Twelve local seats")
 for c in g.ui.get_children():check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Map setup control outside 1024×600")
 var settings=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(settings.map_name=="Alpine Pass" and settings.map_seed=="731" and settings.seatWorkers==g.profile.seatWorkers and settings.seatResources==g.profile.seatResources and settings.aiTargets==g.profile.aiTargets and settings.gatherPace==150 and settings.depositAbundance==200 and settings.secondaryDeadline==30 and settings.seatEras==g.profile.seatEras,"Preset stable map identity and seed")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var decoded=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 check(decoded.ok and decoded.settings.map==13 and decoded.settings.map_seed=="731" and decoded.settings.victory==g.PROSPERITY and decoded.settings.minutes==4 and decoded.settings.seatWorkers==g.profile.seatWorkers and decoded.settings.seatResources==g.profile.seatResources and decoded.settings.aiTargets==g.profile.aiTargets and decoded.settings.gatherPace==150 and decoded.settings.depositAbundance==200 and decoded.settings.secondaryDeadline==30 and decoded.settings.seatEras==g.profile.seatEras,"Share setup map and seed")
 # A moved map index still loads by the stable name.
 var moved=maps.duplicate()
 moved.remove_at(13);moved.push_front("Alpine Pass")
 var reordered=Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),moved)
 check(reordered.ok and reordered.settings.map==0,"Shared Alpine Pass resolves after reorder")
 # Actual share UI restores this selection, not just the stored value.
 g.profile.map=0;g.profile.map_seed="0";g.profile.seatWorkers={};g.profile.seatResources={};g.profile.aiTargets={};g.profile.gatherPace=100;g.profile.depositAbundance=100;g.profile.secondaryDeadline=0;g.profile.seatEras={};g.setup_ui()
 click(g,"Presets & share");click(g,"Share setup…")
 g.set_share_text(code);click(g,"Validate code")
 check("Alpine Pass" in g.share_notice and "Seed 731" in g.share_notice and "80,000" in g.share_notice and "30m deadline" in g.share_notice and "150%" in g.share_notice and "200%" in g.share_notice and "2 era overrides" in g.share_notice,"Actual validation names Alpine Pass and its seed")
 click(g,"Apply setup")
 check(g.profile.map==13 and g.profile.map_seed=="731" and g.sent.back().map==13 and g.sent.back().seed==731,"Applied code refreshes actual preview")
 g.start_setup()
 check(g.sent.back().op=="solo" and g.sent.back().map==13 and g.sent.back().seed==731 and g.sent.back().victory=="prosperity" and g.sent.back().minutes==90 and g.sent.back().seatWorkers[0]==3 and g.sent.back().seatWorkers[11]==20 and g.sent.back().handicaps[0]==25 and g.sent.back().handicaps[11]==400 and g.sent.back().aiTargets[0]==0 and g.sent.back().aiTargets[11]==500 and g.sent.back().gatherPace==150 and g.sent.back().depositAbundance==200 and g.sent.back().secondaryDeadline==30 and g.sent.back().seatEras[0]==0 and g.sent.back().seatEras[11]==3,"Actual local launch uses the new map and all custom policies")
 g.watching=true;g.setup_ui();g.start_setup()
 check(g.sent.back().watch and g.sent.back().map==13 and g.sent.back().seed==731 and g.sent.back().seatWorkers[0]==3 and g.sent.back().seatWorkers[11]==20 and g.sent.back().aiTargets[0]==50 and g.sent.back().aiTargets[11]==500 and g.sent.back().gatherPace==150 and g.sent.back().depositAbundance==200 and g.sent.back().secondaryDeadline==30 and g.sent.back().seatEras[0]==0 and g.sent.back().seatEras[11]==3,"Actual watch launch uses all settings")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: Alpine Pass map selection, narrow twelve-seat setup, stable presets/share and seeded solo/watch preview/launch")
 quit(int(failures>0))
