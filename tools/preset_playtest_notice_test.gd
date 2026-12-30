extends SceneTree
const Presets=preload("res://match_presets.gd")
# The local rules are intentionally a one-match draft, not a persisted preset
# or portable setup extension. Test the actual native notices and launch data.
class Art:
 var base_palette=[]
 var textures={}
 var presidents=[]
 func _init(db):
  for colour in db.colors:base_palette.append(Color(colour))
  presidents=db.catalog.president.skins
class Game extends "res://main.gd":
 var sent=[]
 var write_error=OK
 var written=ConfigFile.new()
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func save_match_presets():
  if write_error!=OK:return write_error
  MatchPresets.write(written,match_presets)
  return OK
 func send(p):sent.append(p.duplicate(true))
 func request_preview():pass
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func exact_label(g,fragment):
 for c in g.ui.get_children():
  if c is Label and fragment in c.text:return c
 return null
func text_width(label,text):
 return label.get_theme_font("font").get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,label.get_theme_font_size("font_size")).x
func status_visible(g):
 var notice=exact_label(g,"Playtest rules reset")
 check(notice!=null,"No actual reset status label")
 if notice:
  check(text_width(notice,"Playtest rules reset")<=notice.size.x,"Reset wording clipped at "+str(g.size))
  check("legacy defaults" in notice.tooltip_text,"Missing complete reset tooltip")
func choose(g):
 g.apply_local_playtest_rules({"heroChoice":true,"finiteFarms":true,"unifiedRoads":true,"civilianPlanner":true,"governmentCenters":true})
 g.starting_hero_choice=189
 g.setup_ui()
 var packet=g.local_playtest_packet()
 check(packet.size()==7 and packet.startingHero==189 and packet.get("governmentCenters",false)==true,"Five local rules and chosen identity are not active")
 return packet
func _init():run.call_deferred()
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.vis=Art.new(g.db)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  g.profile=g.DEFAULTS.duplicate(true);g.profile.mode=0;g.profile.map_seed="1234";g.sound=false
  g.watching=false;g.page="setup";g.status="";g.match_presets=[null,null,null,null,null,null];g.reset_local_playtest_rules();g.ensure_seats();g.setup_ui()
  var draft=choose(g);var profile=g.profile.duplicate(true)
  g.open_presets()
  var explanation=exact_label(g,"one-match Playtest rules")
  check(explanation!=null and "not saved" in explanation.text,"Preset scope not explained")
  if explanation:check(text_width(explanation,explanation.text)<=explanation.size.x,"Preset explanation clipped")
  g.preset_save(0,"ABCDEFGHIJKLMNOPQRSTUVWXYZ123456")
  var saved=g.match_presets[0].setup
  var notice=exact_label(g,"Playtest rules omitted")
  check(notice!=null and "current draft unchanged" in g.presets_notice,"Save omission not clearly confirmed")
  if notice:check(text_width(notice,notice.text)<=notice.size.x,"Preset save notice clipped")
  check(not saved.has("localPlaytestRules") and not saved.has("startingHero") and not saved.has("heroChoice") and not saved.has("governmentCenters"),"Session-only values persisted")
  check(g.profile==profile and g.local_playtest_rules.size()==5 and g.local_playtest_rules.get("governmentCenters",false) and g.starting_hero_choice==189,"Saving altered active draft")
  var roundtrip=ConfigFile.new()
  check(roundtrip.parse(g.written.encode_to_text())==OK and Presets.read(roundtrip)==g.match_presets,"Existing preset storage roundtrip changed")
  g.write_error=ERR_CANT_CREATE;g.preset_save(0,"Failed write");g.write_error=OK
  check("Could not save" in g.presets_notice and "omitted" not in g.presets_notice and g.match_presets[0].setup==saved,"Failed save misleadingly reported success")
  g.preset_load(0);status_visible(g)
  check(g.local_playtest_rules.is_empty() and g.starting_hero_choice==-1 and g.local_playtest_packet().is_empty(),"Preset load did not preserve explicit legacy reset")
  g.start_setup();check(not g.sent.back().has("localPlaytestRules"),"Lost local draft was silently launched")
  g.setup_ui();g.apply_local_playtest_rules({});g.open_presets();g.preset_load(0)
  check(not g.status.begins_with("Playtest rules reset"),"Default load falsely reports a reset")
  draft=choose(g);check(g.status=="" or not g.status.begins_with("Playtest rules reset"),"Old reset status persisted after new explicit rules")
  g.open_presets();g.open_setup_share()
  explanation=exact_label(g,"one-match Playtest rules")
  check(explanation!=null and "not included" in explanation.text,"Share scope not explained")
  if explanation:check(text_width(explanation,explanation.text)<=explanation.size.x,"Share explanation clipped")
  g.copy_current_setup();var code=g.share_text;var decoded=JSON.parse_string(code)
  check("Playtest rules omitted" in g.share_notice and "current draft unchanged" in g.share_notice,"Copy omission not clearly confirmed")
  check(not decoded.setup.has("localPlaytestRules") and not decoded.setup.has("startingHero") and not decoded.setup.has("heroChoice") and not decoded.setup.has("governmentCenters"),"Session-only data exported")
  check(g.local_playtest_rules.size()==5 and g.local_playtest_rules.get("governmentCenters",false) and g.starting_hero_choice==189,"Copy altered current choices")
  g.validate_setup_share();check(g.share_validated.ok and "Playtest rules reset on Apply" in g.share_feedback.text and "one-match only" in g.share_detail.text,"Validation omitted reset warning")
  g.apply_setup_share();status_visible(g)
  check(g.local_playtest_rules.is_empty() and g.starting_hero_choice==-1 and g.local_playtest_packet().is_empty(),"Share Apply did not preserve explicit legacy reset")
  g.start_setup();check(not g.sent.back().has("localPlaytestRules"),"Apply silently launched saved rules")
  g.setup_ui();g.apply_local_playtest_rules({});g.open_presets();g.open_setup_share();g.copy_current_setup();check(g.share_text==code and "omitted" not in g.share_notice,"Legacy share changed or default copy falsely warned")
  g.validate_setup_share();check("Playtest rules reset on Apply" not in g.share_feedback.text,"Default validation falsely reports a reset")
  g.apply_setup_share();check(g.status=="Shared setup applied.","Default Apply changed its confirmation")
  print("Actual preset/share one-match disclosure at ",viewport,": unchanged schema, current draft, starting identity, legacy launch packet")
 g.queue_free();await process_frame
 if not failures:print("Pass: existing native one-match rule preset/share scope, explicit omissions and reset notices at three viewports, unchanged schema and actual launch packet")
 quit(int(failures>0))
