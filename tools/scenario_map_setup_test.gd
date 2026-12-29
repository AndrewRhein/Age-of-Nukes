extends SceneTree
const Setup=preload("res://scenario_map_setup.gd")
var failures=0
var panel
var events=[]
var config={}
var context={}
# Actual scenarioPreview output from V2 backend tree
# 8e7497907d8b2a12a67dbcd44666183e8904a67c, blank/minimal civilian map,
# starts [40,40]/[140,140], five authored resource nodes.
const REPORT={"rows":[{"seat":0,"stock":[180,300,500],"fields":0,"nearest":[11.3,11.3,8],"oilStock":7200},{"seat":1,"stock":[180,300,0],"fields":0,"nearest":[11.3,11.3,null],"oilStock":7200}],"warnings":["Seat 2 has no reachable Steel within 24 tiles."]}

func check(ok,why):
 if not ok:failures+=1;printerr(why)
func choose(picker:OptionButton,i:int):
 picker.select(i);picker.item_selected.emit(i)
func page(i:int):
 panel.tabs.current_tab=i;panel._select_page(i)
func frames():
 await process_frame
 await process_frame
func inspect(width:int,height:int):
 panel.size=Vector2(width,height)
 await frames()
 check(panel.get_global_rect().size==Vector2(width,height),"Panel forced beyond assigned bounds")
 check(panel.get_global_rect().encloses(panel.tabs.get_global_rect()),"Tabs outside sidebar")
 var right=panel.scroll.get_global_rect().end.x
 for node in [panel.kind,panel.map_picker,panel.size_picker,panel.opening,panel.seed,panel.fair,panel.map_summary,panel.map_help,panel.desc,panel.desc_apply,panel.tags,panel.tag_input,panel.tag_add,panel.tag_remove,panel.balance_status,panel.balance_warnings,panel.balance_rows]:
  if node.is_visible_in_tree():check(node.get_global_rect().end.x<=right+.1,"Horizontal overflow at %dx%d: %s"%[width,height,node.get_global_rect()])
 check(panel.scroll.get_h_scroll_bar().max_value<=panel.scroll.get_h_scroll_bar().page+.1,"Horizontal scrollbar needed")
func refresh(value:Dictionary):
 context=value.duplicate(true);panel.setup(config,context)
func set_description(value:String):
 panel.desc.text=value;panel.desc.text_changed.emit()
func set_tag(value:String):
 panel.tag_input.text=value;panel.tag_input.text_changed.emit(value)
func fields_unchanged(original:Dictionary):
 for key in ["name","seats","rules","terrain","resources","removals","sites","units","triggers"]:
  check(config.get(key)==original.get(key),"Map patch altered "+key)

func run():
 panel=Setup.new();root.add_child(panel)
 panel.changed.connect(func(patch):
  events.append(patch.duplicate(true))
  for key in patch:config[key]=patch[key].duplicate(true) if patch[key] is Dictionary or patch[key] is Array else patch[key]
  context.current=false;context.ok=false;context.erase("fairness")
  panel.setup(config,context)
  if patch.has("template"):patch.template.kind="not allowed"
  if patch.has("tags"):patch.tags.append("alias")
 )
 config={"version":1,"template":{"map":"sapphire-coast","size":"small","seed":42},"name":"V1"}
 panel.setup(config,{})
 check(not panel.visible,"V2 component exposed in V1")
 panel.kind.item_selected.emit(1);panel.desc_apply.pressed.emit()
 check(events.is_empty(),"Inactive V1 control changed config")
 config={"version":2,"name":"Original title","template":{"map":"sapphire-coast","size":"small","seed":42,"kind":"blank","opening":"minimal","fairStarts":false},"description":"Original","tags":["comma,tag","town"],"seats":[{"start":[40,40]},{"start":[140,140]}],"rules":{"era":0},"terrain":[[1,1,2,"land"]],"resources":[[48,48,"food",180]],"removals":[],"sites":[],"units":[],"triggers":null}
 var original=config.duplicate(true)
 refresh({"current":true,"ok":true,"n":184,"fairness":REPORT,"placed":5,"removed":0})
 await frames()
 check(panel.visible and panel.kind.selected==1 and panel.opening.selected==1 and panel.size_picker.item_count==6 and panel.map_picker.item_count==14,"V2 template controls unavailable")
 check("184 × 184" in panel.map_summary.text and "additions: 5" in panel.map_summary.text and "removals: 0" in panel.map_summary.text and "HQ" in panel.map_help.text,"Actual map summary wrong")
 check(events.is_empty(),"Setup emitted edit")
 for size in [[270,390],[300,390],[360,620]]:
  for i in 3:
   page(i);await inspect(size[0],size[1])
 check("2 seats" in panel.balance_status.text and "1 service warning" in panel.balance_status.text,"Actual warning count lost")
 check("Seat 2 has no reachable Steel" in panel.balance_warnings.text and panel.balance_rows.get_child_count()==2,"Actual fairness rows/warning missing")
 var p2=panel.balance_rows.get_child(1)
 check(p2.get_child(3).text=="Steel: 0 · nearest —" and "start oil: 7200" in p2.get_child(4).text,"Separate stock/nearest/oil values wrong")
 page(0)
 choose(panel.kind,0);choose(panel.opening,0);choose(panel.map_picker,13);choose(panel.size_picker,5)
 panel.seed.value=Setup.MAX_SEED+10.;panel.fair.button_pressed=true
 check(config.template=={"map":"alpine-pass","size":"colossal","seed":Setup.MAX_SEED,"kind":"generated","opening":"standard","fairStarts":true},"Map edits not exact or bounds failed")
 check(panel.data.template.kind=="generated" and panel.balance_rows.get_child_count()==0 and "Validate" in panel.balance_status.text,"Parent mutation or stale report survived edits")
 fields_unchanged(original)
 for patch in events:check(patch.size()==1 and patch.has("template"),"Map control emitted unrelated field")
 var before=events.size()
 page(1)
 check(panel.tags.item_count==2 and panel.tags.get_item_text(0)=="comma,tag","Existing comma tag split")
 set_description("A draft not yet applied")
 refresh({"current":false,"ok":false,"placed":7,"removed":2})
 check(panel.desc.text=="A draft not yet applied" and events.size()==before,"Preview refresh erased/committed pending description")
 panel.desc_apply.pressed.emit()
 check(config.description=="A draft not yet applied" and events.size()==before+1,"Apply description failed")
 set_description("bad\nline");check(panel.desc_apply.disabled,"Multiline invalid description")
 panel.desc_apply.pressed.emit()
 check(config.description=="A draft not yet applied","Invalid description emitted")
 set_description("🙂".repeat(121));check(panel.desc_apply.disabled,"UTF-16 limit not enforced")
 set_description("🙂".repeat(120));check(not panel.desc_apply.disabled,"Exact 240 UTF-16 units rejected")
 panel.desc_apply.pressed.emit();check(Setup._units(config.description)==240,"Exact Unicode description not committed")
 set_description("");panel.desc_apply.pressed.emit();check(config.description=="","Empty optional description rejected")
 set_tag("town");check(panel.tag_add.disabled,"Duplicate tag allowed")
 set_tag(" tag");check(panel.tag_add.disabled,"Untrimmed tag allowed")
 set_tag("🙂".repeat(13));check(panel.tag_add.disabled,"UTF-16 tag limit not enforced")
 set_tag("🙂".repeat(12));panel.tag_add.pressed.emit()
 check(config.tags.size()==3 and config.tags[2]=="🙂".repeat(12),"Exact UTF-16 tag rejected")
 for i in 5:
  set_tag("tag%d"%i);panel.tag_add.pressed.emit()
 set_tag("ninth");check(panel.tag_add.disabled and config.tags.size()==8,"Eight-tag cap failed")
 panel.tags.select(0);panel.tags.item_selected.emit(0);panel.tag_remove.pressed.emit()
 check(config.tags.size()==7 and not "comma,tag" in config.tags and not "alias" in panel.data.tags,"Explicit remove or deep copy failed")
 fields_unchanged(original)
 refresh({"current":true,"ok":false,"error":"Fair starts: Seat 2 has no reachable Steel within 24 tiles.","fairness":REPORT})
 page(2)
 check("failed" in panel.balance_status.text and "Seat 2" in panel.balance_warnings.text and panel.balance_rows.get_child_count()==0,"Failed validation displayed stale data")
 refresh({"current":false,"ok":true,"fairness":REPORT,"n":184})
 check(panel.balance_rows.get_child_count()==0 and "Validate" in panel.balance_status.text,"Outdated report claimed current fairness")
 var malformed=REPORT.duplicate(true);malformed.rows[1].seat=0
 refresh({"current":true,"ok":true,"fairness":malformed})
 check(panel.balance_rows.get_child_count()==0 and "invalid" in panel.balance_status.text,"Duplicate-seat malformed report accepted")
 var partial=REPORT.duplicate(true);partial.rows[1].seat=11
 refresh({"current":true,"ok":true,"fairness":partial})
 check(panel.balance_rows.get_child_count()==0 and "invalid" in panel.balance_status.text,"Noncontiguous fairness seat accepted")
 var large={"rows":[],"warnings":[]}
 config.seats.resize(12)
 for i in 12:large.rows.append({"seat":i,"stock":[1000+i,3000+i,5000+i],"fields":i%2,"nearest":[1.2,12.5,24.0],"oilStock":7200})
 refresh({"current":true,"ok":true,"n":400,"fairness":large,"placed":999,"removed":13,"locked":true})
 check(panel.balance_rows.get_child_count()==12 and "12 seats" in panel.balance_status.text,"Twelve-seat summary omitted rows")
 await inspect(270,390)
 var final_row=panel.balance_rows.get_child(11)
 panel.scroll.ensure_control_visible(final_row);await frames()
 check(panel.scroll.scroll_vertical>0 and panel.scroll.get_global_rect().intersects(final_row.get_global_rect()),"Last fairness seat not reachable")
 var count=events.size()
 panel.kind.item_selected.emit(1);panel.desc_apply.pressed.emit();panel.tag_add.pressed.emit()
 check(events.size()==count and panel.kind.disabled and panel.desc_apply.disabled,"Locked controls emitted")
 config={"version":1,"name":"Old","template":{"map":"sapphire-coast","size":"small","seed":42}}
 panel.setup(config,{})
 check(not panel.visible and events.size()==count,"V1 after V2 exposed controls or emitted")
 panel.queue_free();await frames()
 if not failures:print("Pass: V2 native map/metadata/balance tabs, actual backend fairness values and warnings, 12-seat compact scrolling, exact UTF-16 metadata, patch isolation, lock/stale/error and unchanged V1")
 quit(int(failures>0))
func _init():run.call_deferred()
