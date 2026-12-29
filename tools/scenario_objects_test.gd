extends SceneTree
const Palette=preload("res://scenario_objects.gd")
var failures=0
var panel
var places=[]
var erases=[]
var owners=[]
var cancelled=0
var recents=[]
var colors=["Blue","Red","Green","Yellow","Purple","Cyan","Orange","Grey","Pink","Brown","Lime","Maroon"]
var seats=[]
var france=[]
var usa=[]
var limits=[]
var scope={}

func check(ok,why):
 if not ok:failures+=1;printerr(why)
func flatten(response:Dictionary)->Array:
 var result=[]
 for layer in ["site","unit"]:
  for source in response[layer+"s"]:
   var row=source.duplicate(true);row.layer=layer;result.append(row)
 return result
func scope_for(index:int,valid=true)->Dictionary:
 var s=seats[index]
 var era=int(s.era if s.era!=null else 1)
 return {"version":3,"owner":index,"global_era":1,"current":valid,"catalog_seat":index,"catalog_color":s.color,"catalog_civ":s.civ,"catalog_era":era,"color_names":colors,"limitations":limits,"locked":false}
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
 for node in [panel.owner_picker,panel.search,panel.layer_picker,panel.category_picker,panel.recent_toggle,panel.limits_button,panel.status,panel.list,panel.detail_scroll,panel.count_spin,panel.place_button,panel.erase_site,panel.erase_unit,panel.cancel_button,panel.mode_label]:
  if node.is_visible_in_tree():check(bounds.encloses(node.get_global_rect()),"Control outside %dx%d: %s"%[width,height,node.get_global_rect()])
 check(panel.detail_scroll.get_h_scroll_bar().max_value<=panel.detail_scroll.get_h_scroll_bar().page+.1,"Details needed horizontal overflow")

func run():
 var fixture=JSON.parse_string(FileAccess.get_file_as_string("res://tools/scenario_objects_fixture.json"))
 check(fixture.backendTree=="d050ffa6cd887a484475a85dc8fee66cadb03648","Catalog provenance changed")
 france=flatten(fixture.france);usa=flatten(fixture.unitedStates);limits=fixture.france.limitations
 check(fixture.france.sites.size()==34 and fixture.france.units.size()==28 and france.size()==62,"Actual backend catalog size invalid")
 for i in 12:
  seats.append({"civ":"builtin:united-states" if i==1 else "builtin:france","color":i,"era":0 if i==1 else 1 if i==0 else null})
 panel=Palette.new();root.add_child(panel)
 panel.placement_requested.connect(func(kind,layer,seat,color,count):places.append([kind,layer,seat,color,count]))
 panel.erase_requested.connect(func(layer,seat,color):erases.append([layer,seat,color]))
 panel.owner_changed.connect(func(seat,color):owners.append([seat,color]))
 panel.cancel_requested.connect(func():cancelled+=1)
 panel.recent_changed.connect(func(keys):recents.append(keys.duplicate());keys.push_front("alias"))
 refresh(france,{"version":2})
 panel.place_button.pressed.emit();panel.erase_site.pressed.emit()
 check(not panel.visible and places.is_empty() and erases.is_empty(),"V2 exposed V3 palette")
 var valid=scope_for(0)
 # Optional icon is a native texture supplied by the caller; actual live
 # editor may pass existing game atlas art, not generated weapon imagery.
 valid.icons={"site:home":ImageTexture.create_from_image(Image.create_empty(24,24,false,Image.FORMAT_RGBA8))}
 refresh(france,valid)
 await frames()
 check(panel.visible and panel.rows.size()==62 and panel.owner_picker.item_count==12,"Current real catalog / owners missing")
 check(panel.categories.has("Economy") and panel.categories.has("Civil"),"Backend role filters absent")
 check(places.is_empty() and owners.is_empty(),"Setup emitted intent")
 search_for("hoUse")
 check(panel.rows.any(func(row):return row.id=="home"),"Case-insensitive name search failed")
 check(select_key("home","site"),"House missing")
 check(panel.list.get_item_icon(panel.list.get_selected_items()[0])!=null and "Footprint: 2" in panel.details.text and "Starting era: 1970s" in panel.details.text,"Actual footprint/era/icon not displayed")
 panel.place_button.pressed.emit()
 check(places.back()==["home","site",0,0,1] and panel.recent==["site:home"] and not "alias" in panel.recent,"Site placement intent or recent copy failed")
 search_for("");choose(panel.layer_picker,1)
 check(panel.rows.size()==34 and panel.rows.all(func(row):return row.layer=="site"),"Site type filter wrong")
 choose(panel.layer_picker,2)
 check(panel.rows.size()==28 and panel.rows.all(func(row):return row.layer=="unit"),"Unit type filter wrong")
 choose(panel.layer_picker,0);choose(panel.category_picker,panel.categories.find("Civil"))
 check(panel.rows.all(func(row):return row.category=="Civil") and not panel.rows.is_empty(),"Role filter wrong")
 choose(panel.category_picker,0)
 check(select_key("worker","unit"),"Worker missing")
 check("Roster population: 1" in panel.details.text and not panel.count_row.visible,"Actual individual pop or grouping wrong")
 panel.place_button.pressed.emit()
 check(places.back()==["worker","unit",0,0,1],"Individual intent invalid")
 var squad=france.filter(func(row):return row.layer=="unit" and row.get("requiresGroup",false) and row.available).front()
 check(select_key(squad.id,"unit"),"Existing generic squad missing")
 check(panel.count_row.visible and panel.count_spin.value==squad.squadSize,"Default full roster group not shown")
 panel.place_button.pressed.emit()
 check(places.back()==[squad.id,"unit",0,0,int(squad.squadSize)],"Full group intent incorrect")
 panel.count_spin.value=3
 panel.place_button.pressed.emit()
 check(places.back()==[squad.id,"unit",0,0,3],"Partial generic group intent incorrect")
 for size in [[300,390],[340,390],[380,620]]:
  await inspect(size[0],size[1])
 var unavailable=france.filter(func(row):return not row.available).front()
 check(select_key(unavailable.id,unavailable.layer),"Unavailable catalog item hidden")
 check(panel.place_button.disabled and str(unavailable.reason) in panel.details.text,"Actual unavailable reason missing")
 var count=places.size()
 panel.place_button.pressed.emit();panel.list.item_activated.emit(panel.list.get_selected_items()[0])
 check(places.size()==count,"Unavailable entry emitted placement")
 search_for("");panel.recent_toggle.button_pressed=true
 check(panel.rows.size()==3 and panel.rows[0].id==squad.id,"Recent picks filter/order incorrect")
 panel.recent_toggle.button_pressed=false
 panel.limits_button.pressed.emit()
 check(limits[0] in panel.details.text and limits[1] in panel.details.text,"Actual backend limitations not shown")
 panel.limits_button.pressed.emit()
 search_for("worker");panel.search.text_submitted.emit("worker")
 check(not panel.selected_key.is_empty(),"Search Enter did not focus actual result")
 # Change owner, then reapply stale previous-owner metadata. No placement
 # can be made until the current seat/color/civ/era palette arrives.
 choose(panel.owner_picker,1)
 check(owners.back()==[1,1] and panel.rows.is_empty() and panel.place_button.disabled,"Owner switch did not invalidate catalog")
 panel.place_button.pressed.emit();panel._activate_item(0)
 check(places.size()==count,"Stale owner placed")
 var stale=valid.duplicate(true);stale.owner=1
 refresh(france,stale)
 check(panel.rows.is_empty(),"Out-of-order previous owner catalog accepted")
 var second=scope_for(1)
 refresh(usa,second)
 check(select_key("worker","unit"),"Actual new owner catalog unavailable")
 panel.place_button.pressed.emit()
 check(places.back()==["worker","unit",1,1,1],"Second owner intent not scoped")
 var swapped=seats.duplicate(true);swapped[1].color=9;swapped[9].color=1;seats=swapped
 refresh(usa,second)
 check(panel.rows.is_empty(),"Stale color accepted after swap")
 second=scope_for(1);refresh(usa,second)
 check(select_key("worker","unit"),"Refreshed color catalog missing")
 panel.place_button.pressed.emit()
 check(places.back()==["worker","unit",1,9,1],"Stale color in new intent")
 var changed=seats.duplicate(true);changed[1].era=1;seats=changed
 refresh(usa,second)
 check(panel.rows.is_empty(),"Stale epoch catalog accepted")
 panel.erase_site.pressed.emit()
 check(erases.back()==["site",1,9],"Explicit erase mode owner incorrect")
 var locked=scope_for(1,false);locked.locked=true;locked.active={"mode":"place","kind":"worker","seat":1,"color":9,"count":1};locked.notice="Waiting for authoritative validation."
 refresh(usa,locked)
 var erased=erases.size();count=places.size()
 panel.erase_unit.pressed.emit();panel.place_button.pressed.emit()
 check(erases.size()==erased and places.size()==count and panel.erase_site.disabled and "Waiting" in panel.mode_label.text,"Locked palette emitted or hid actual notice")
 panel.cancel_button.pressed.emit();check(cancelled==1,"Cancel active mode missing")
 refresh(france,{"version":1})
 check(not panel.visible,"V1 exposed V3 controls")
 panel.owner_picker.item_selected.emit(0);panel.erase_site.pressed.emit();panel.place_button.pressed.emit()
 check(places.size()==count and erases.size()==erased,"V1 hidden controls emitted")
 panel.queue_free();await frames()
 if not failures:print("Pass: V3 actual 34/28 backend catalog, native searchable roles/recent/icon metadata, generic full/partial group intent, owner/color/era scope, lock/erase/cancel, 12-seat compact layout and V1/V2 isolation")
 quit(int(failures>0))
func _init():run.call_deferred()
