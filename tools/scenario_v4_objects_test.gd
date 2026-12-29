extends SceneTree
const Palette=preload("res://scenario_objects.gd")
var failures=0
var panel
var places=[]
var sites=[]
var berths=[]
var erases=[]
var cancels=0
var owners=[]
var colors=["Blue","Red","Green","Yellow","Purple","Cyan","Orange","Grey","Pink","Brown","Lime","Maroon"]
var seats=[]
var catalog=[]
var early=[]
var v3=[]
var limits=[]
var scope={}

func check(ok,why):
 if not ok:failures+=1;printerr(why)
func flatten(response:Dictionary)->Array:
 var result=[]
 for layer in ["site","unit","berth"]:
  for source in response.get(layer+"s",[]):
   var row=source.duplicate(true);row.layer=layer;result.append(row)
 return result
func scope_for(index:int,version=4)->Dictionary:
 var s=seats[index]
 return {"version":version,"catalog_version":version,"owner":index,"global_era":1,"current":true,"catalog_seat":index,"catalog_color":s.color,"catalog_civ":s.civ,"catalog_era":int(s.era if s.era!=null else 1),"color_names":colors,"limitations":limits,"locked":false}
func refresh(entries:Array,value:Dictionary):
 scope=value.duplicate(true);panel.setup(entries,seats,scope)
func choose(picker:OptionButton,index:int):
 picker.select(index);picker.item_selected.emit(index)
func search_for(text:String):
 panel.search.text=text;panel.search.text_changed.emit(text)
func select_key(id:String,layer:String)->bool:
 search_for(id)
 for i in panel.rows.size():
  if panel.rows[i].id==id and panel.rows[i].layer==layer:
   panel.list.select(i);panel.list.item_selected.emit(i);return true
 return false
func frames():
 await process_frame
 await process_frame
func inspect(width:int,height:int):
 panel.size=Vector2(width,height)
 await frames()
 var bounds=panel.get_global_rect()
 check(bounds.size==Vector2(width,height),"Palette forced beyond assigned bounds: "+str(bounds))
 for node in [panel.owner_picker,panel.search,panel.layer_picker,panel.category_picker,panel.recent_toggle,panel.status,panel.list,panel.detail_scroll,panel.count_spin,panel.rotation_picker,panel.place_button,panel.erase_site,panel.erase_unit,panel.erase_berth,panel.cancel_button,panel.mode_label]:
  if node.is_visible_in_tree():check(bounds.encloses(node.get_global_rect()),"Control outside %dx%d: %s"%[width,height,node.get_global_rect()])
 check(panel.detail_scroll.get_h_scroll_bar().max_value<=panel.detail_scroll.get_h_scroll_bar().page+.1,"Details needed horizontal overflow")
func facility(kind:String,seat:int,color:int,x:int,y:int,occupied:int,capacity:int,complete=true):
 return {"kind":kind,"seat":seat,"color":color,"anchor":[x,y],"occupied":occupied,"capacity":capacity,"complete":complete}

func run():
 var fixture=JSON.parse_string(FileAccess.get_file_as_string("res://tools/scenario_v4_objects_fixture.json"))
 check(fixture.backendTree=="e6558faa66bb5c68eea270442ca15c788ce66c36" and fixture.backendHead=="c5cb28be874de7c90204a315d83894c740fc432f","V4 fixture backend tree changed")
 catalog=flatten(fixture.france);early=flatten(fixture.early);limits=fixture.france.limitations
 var older=JSON.parse_string(FileAccess.get_file_as_string("res://tools/scenario_objects_fixture.json"))
 v3=flatten(older.france)
 check(fixture.france.sites.size()==35 and fixture.france.units.size()==36 and fixture.france.berths.size()==6 and catalog.size()==77,"Actual V4 catalog count invalid")
 for i in 12:seats.append({"civ":"builtin:france","color":i,"era":1})
 panel=Palette.new();root.add_child(panel)
 panel.placement_requested.connect(func(kind,layer,seat,color,count):places.append([kind,layer,seat,color,count]))
 panel.site_placement_requested.connect(func(kind,seat,color,turn):sites.append([kind,seat,color,turn]))
 panel.berth_requested.connect(func(kind,kind_facility,seat,color):berths.append([kind,kind_facility,seat,color]))
 panel.erase_requested.connect(func(layer,seat,color):erases.append([layer,seat,color]))
 panel.cancel_requested.connect(func():cancels+=1)
 panel.owner_changed.connect(func(seat,color):owners.append([seat,color]))
 var valid=scope_for(0)
 var stale=valid.duplicate(true);stale.erase("catalog_version")
 refresh(catalog,stale)
 check(panel.rows.is_empty(),"V4 catalog missing version accepted")
 stale.catalog_version=3;refresh(v3,stale)
 check(panel.rows.is_empty(),"Stale V3 response accepted in V4")
 refresh(catalog,valid)
 await frames()
 check(panel.visible and panel.rows.size()==77 and panel.layer_picker.item_count==4 and panel.owner_picker.item_count==12 and panel.erase_berth.visible,"V4 catalog controls missing")
 choose(panel.layer_picker,3)
 check(panel.rows.size()==6 and panel.rows.all(func(row):return row.layer=="berth"),"Actual Berths filter wrong")
 search_for("heliport")
 check(panel.rows.size()==1 and panel.rows[0].facility=="heliport","Facility search did not use actual role metadata")
 search_for("");choose(panel.layer_picker,0)
 check(select_key("airport","site"),"Authored airport missing")
 check(panel.rotation_row.visible and panel.rotation_picker.item_count==4 and not panel.rotation_picker.disabled,"Actual turnAllowed rotation absent")
 choose(panel.rotation_picker,3)
 check("Rotation: 3" in panel.details.text and "Footprint: 11" in panel.details.text,"Actual base footprint/rotation metadata wrong")
 panel.place_button.pressed.emit()
 check(sites==[["airport",0,0,3]] and places.is_empty(),"V4 rotation intent wrong or legacy signal emitted")
 for size in [[300,390],[340,390],[380,620]]:await inspect(size[0],size[1])
 check(select_key("home","site"),"Ordinary site missing")
 check(not panel.rotation_row.visible,"Nonrotatable site exposed rotation")
 panel.rotation_picker.item_selected.emit(2)
 panel.place_button.pressed.emit()
 check(sites.back()==["home",0,0,0],"Nonrotatable site emitted nonzero turn")
 # An ordinary existing water roster item keeps the same generic map
 # placement path, with the exact backend's water terrain label.
 var water=catalog.filter(func(row):return row.layer=="unit" and row.get("terrain")=="deep-water" and row.available and not v3.any(func(old):return old.layer=="unit" and old.id==row.id)).front()
 check(select_key(water.id,"unit"),"V4 water object missing")
 check(("Terrain: "+water.terrain.replace("-"," ")) in panel.details.text and not panel.rotation_row.visible,"Actual water placement metadata lost")
 panel.place_button.pressed.emit()
 check(places.back()==[water.id,"unit",0,0,1],"Water generic unit intent changed")
 # Use the existing transport berth role; no arbitrary point, flight or
 # behavior is emitted. Static capacity is distinct from current occupancy.
 check(select_key("airlift","berth"),"Actual transport berth missing")
 check(panel.place_button.text=="Choose facility" and not panel.place_button.disabled and "Capacity: 12" in panel.details.text and "not a free-slot count" in panel.details.text and "occupancy not reported" in panel.details.text and "not an airborne coordinate" in panel.details.text,"Capacity/status/anchor-only explanation wrong")
 panel.place_button.pressed.emit()
 check(berths==[["airlift","airport",0,0]] and places.size()==1,"Berth emitted arbitrary map/unit action")
 for size in [[300,390],[340,390],[380,620]]:await inspect(size[0],size[1])
 var occupied=valid.duplicate(true)
 occupied.facilities_current=true
 occupied.facilities=[facility("airport",0,0,20,20,12,12),facility("airport",1,1,22,22,0,12),facility("airport",0,0,24,24,0,12,false)]
 refresh(catalog,occupied)
 check(panel.place_button.disabled and "eligible facilities: 1 · open berths: 0" in panel.details.text,"Full own or foreign/incomplete facility eligibility wrong")
 panel.place_button.pressed.emit();check(berths.size()==1,"Full facility emitted intent")
 occupied.facilities.append(facility("airport",0,0,40,40,10,12))
 refresh(catalog,occupied)
 check(not panel.place_button.disabled and "eligible facilities: 2 · open berths: 2" in panel.details.text,"Actual owner open berth count wrong")
 panel.place_button.pressed.emit();check(berths.size()==2,"Open owner facility intent blocked")
 # Ambiguous occupancy data never produces invented free-slot totals.
 occupied.facilities.append(facility("airport",0,0,40,40,1,12))
 refresh(catalog,occupied)
 check("occupancy not reported" in panel.details.text and not "open berths: 2" in panel.details.text,"Malformed duplicate facility inferred occupancy")
 occupied.facilities.pop_back()
 occupied.facilities.append(facility("heliport",0,0,60,60,0,1))
 refresh(catalog,occupied)
 check(select_key("lift","berth"),"Actual transport helipad role missing")
 check("Capacity: 1" in panel.details.text and "At transport helipad" in panel.details.text and "eligible facilities: 1 · open berths: 1" in panel.details.text,"Transport helipad occupancy/state wrong")
 panel.place_button.pressed.emit()
 check(berths.back()==["lift","heliport",0,0],"Helipad berth intent wrong")
 search_for("");panel.recent_toggle.button_pressed=true
 check(panel.rows[0].id=="lift" and panel.rows[0].layer=="berth","V4 berth recent pick lost")
 panel.recent_toggle.button_pressed=false
 panel.erase_berth.pressed.emit();check(erases.back()==["berth",0,0],"Explicit berth erase mode missing")
 # Actual catalog response may include unavailable roles; reason is not
 # replaced by occupancy or guessed from map state.
 var newseats=seats.duplicate(true);newseats[0].era=0;seats=newseats
 var earlier=scope_for(0);earlier.facilities_current=true;earlier.facilities=[facility("airport",0,0,40,40,0,12)]
 refresh(early,earlier)
 check(select_key("airlift","berth"),"Early catalog role hidden")
 var role=early.filter(func(row):return row.layer=="berth" and row.id=="airlift").front()
 check(not role.available and panel.place_button.disabled and str(role.reason) in panel.details.text,"Actual unavailable role reason lost")
 var count=berths.size()
 panel.place_button.pressed.emit();check(berths.size()==count,"Unavailable role emitted")
 # Owner/color/version and pending controls remain fail closed.
 choose(panel.owner_picker,1)
 check(owners.back()==[1,1] and panel.rows.is_empty(),"Old V4 owner catalog retained")
 var second=scope_for(1);second.locked=true;second.active={"mode":"place","layer":"berth","kind":"lift","seat":1,"color":1}
 refresh(catalog,second)
 check(select_key("lift","berth"),"Locked current catalog not inspectable")
 check(panel.place_button.disabled and panel.erase_berth.disabled and "Choose owned facility" in panel.mode_label.text,"Locked active berth state wrong")
 panel.place_button.pressed.emit();check(berths.size()==count,"Locked V4 berth emitted")
 panel.cancel_button.pressed.emit();check(cancels==1,"Cancel V4 mode failed")
 var downgrade=scope_for(1,3);downgrade.catalog_version=4
 refresh(catalog,downgrade)
 check(panel.rows.is_empty() and panel.layer_picker.item_count==3 and not panel.erase_berth.visible,"V3 accepted stale V4 catalog")
 downgrade.catalog_version=3;refresh(v3,downgrade)
 check(select_key("home","site") and not panel.rotation_row.visible,"V3 ordinary palette changed")
 panel.place_button.pressed.emit()
 check(places.back()==["home","site",1,1,1] and sites.size()==2 and berths.size()==count,"V3 signal changed")
 panel.queue_free();await frames()
 if not failures:print("Pass: actual V4 35/36/6 catalog, native rotation-only authored site, generic water placement, facility-anchor berth capacity/owner eligibility, stale/locked V3 isolation, 12-seat compact layout")
 quit(int(failures>0))
func _init():run.call_deferred()
