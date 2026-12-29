extends SceneTree
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")
class Field extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func save_match_presets():return OK
 func send(packet):sent.append(packet.duplicate(true))
class Art:
 var base_palette=Array()
 func _init():
  for _i in 12:base_palette.append(Color.WHITE)
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func find(g,txt,n=0):
 for c in g.ui.get_children():
  if c is Button and c.text==txt:
   if n==0:return c
   n-=1
 return null
func click(g,txt,n=0):
 var b=find(g,txt,n)
 check(b!=null and not b.disabled,"Missing enabled button: "+txt)
 if b!=null and not b.disabled:b.pressed.emit()
func bounds(g):
 for c in g.ui.get_children():
  check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size)),"Control outside "+str(g.size)+": "+str(c.position))
  if c is Button:
   check(c.get_theme_font("font").get_string_size(c.text,HORIZONTAL_ALIGNMENT_LEFT,-1,c.get_theme_font_size("font_size")).x+8<=c.size.x,"Button text clipped: "+c.text)
func check_detail(box,missing):
 check(not box.editable and box.wrap_mode==TextEdit.LINE_WRAPPING_BOUNDARY,"Detail must be read-only and wrap")
 for term in ["Prosperity","80,000 points","30m deadline","Seed 731","Worker gathering 150%","Deposit capacity 200%","12 era overrides","Epoch Post Modern Day","12 starting workforce overrides","12 active resource handicaps","Supplies 25%","20 starting workers","AI target 500","12 · AI","WARNING","Missing map/nation uses default",missing[0],missing[-1]]:
  check(term in box.text,"No inspection detail: "+term)
 var bar=box.get_v_scroll_bar()
 check(bar.max_value>bar.page,"Long detail should scroll instead of clipping")
 box.scroll_vertical=bar.max_value
 check(box.scroll_vertical>0,"Detail cannot be scrolled to last seat")
func _init():run.call_deferred()
func run():
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Art.new()
 g.db={"maps":["Coast","River Valley"],"nations":[["A"],["B"],["C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.name="Private name";g.high_contrast_health=true;g.field_atmosphere="cool"
 g.profile.count=12;g.profile.map=1;g.profile.map_seed="731";g.profile.victory=g.PROSPERITY;g.profile.minutes=4;g.profile.secondaryDeadline=30;g.profile.gatherPace=150;g.profile.depositAbundance=200
 g.ensure_seats()
 for i in 12:
  g.profile.seatResources[str(i)]=25 if i==0 else 400
  g.profile.seatWorkers[str(i)]=20
  g.profile.aiTargets[str(i)]=500
  g.profile.seatEras[str(i)]=i%4
 var untouched=g.profile.duplicate(true)
 var saved=Presets.capture(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 # Long removed references, each still within the existing portable schema.
 var missing=["Unavailable valley "+("X".repeat(109))]
 saved.map_name=missing[0]
 for i in 12:
  var name="Unavailable nation %02d "%i+("Y".repeat(100))
  missing.append(name);saved.seats[i].nation_name=name
 saved.civ_name=saved.seats[0].nation_name
 var code=JSON.stringify({"format":Share.FORMAT,"version":Share.VERSION,"setup":saved})
 check(Share.decode(code,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).ok,"Long fallback fixture must be valid")
 g.match_presets[0]={"name":"All custom settings","setup":saved}
 for viewport in [Vector2(1024,600),Vector2(1920,1080)]:
  g.size=viewport;g.setup_ui()
  click(g,"Presets & share");bounds(g)
  check(find(g,"Details",1).disabled,"Empty slot must not expose details")
  click(g,"Details")
  check(g.page=="preset_details" and g.profile==untouched,"Preset inspection mutated current setup")
  await process_frame
  bounds(g);check_detail(g.preset_detail_box,missing)
  check(g.ui.get_children().any(func(c):return c is Label and "Missing map/nation" in c.text),"Preset warning not visible above details")
  var escape=InputEventKey.new();escape.keycode=KEY_ESCAPE;escape.pressed=true;g._unhandled_input(escape)
  check(g.page=="presets","Escape did not return to slots")
  click(g,"Details");click(g,"Back to presets");check(g.page=="presets","Details did not return to slots")
  click(g,"Share setup…")
  g.set_share_text(code);click(g,"Validate code")
  await process_frame
  bounds(g)
  check("Missing map/nation uses default" in g.share_feedback.text and "Validated" in g.share_feedback.text and "30m deadline" in g.share_feedback.text,"Fallback warning or primary rule missing above scroll area")
  check(not find(g,"Apply setup").disabled and g.profile==untouched,"Review applied setup without explicit confirmation")
  check_detail(g.share_detail,missing)
  # Rebuild preserves review but changing code removes its validity and detail.
  g.share_setup_ui();await process_frame
  check(not find(g,"Apply setup").disabled and missing[-1] in g.share_detail.text,"Resize/rebuild lost validation details")
  g.set_share_text("broken")
  check(find(g,"Apply setup").disabled and g.share_detail.text=="","Stale review remained after changing code")
  g.apply_setup_share();check(g.profile==untouched,"Stale review applied")
  click(g,"Back");click(g,"Back to setup")
 check(g.profile.name=="Private name" and g.high_contrast_health and g.field_atmosphere=="cool","Review altered local identity/preferences")
 click(g,"Presets & share");click(g,"Details");click(g,"Load preset")
 check(g.page=="setup" and g.profile.map==g.DEFAULTS.map and g.profile.map_seed=="731" and g.profile.gatherPace==150 and g.profile.secondaryDeadline==30 and g.profile.depositAbundance==200 and g.profile.seatEras.size()==12 and g.profile.name=="Private name","Explicit detail Load failed to restore setup/fallback while preserving identity")
 g.queue_free();await process_frame
 if not failures:print("Pass: discoverable Presets/share, read-only scrollable full seat details, bounded long missing-content warnings, 1024x600 and wide review; no mutation")
 quit(int(failures>0))
