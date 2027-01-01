extends SceneTree

# Uses the same guide.open(db,civ) entry point as the match lobby. This
# deliberately needs only the checked-in atlas, not generated art.
class PreviewArt:
 var meshes=[BoxMesh.new(),BoxMesh.new()]
 var db={"types":{},"catalog":{"tank":{"frames":[[[0,0.,0.,0.],[1,0.,.8,0.]]]},"camp":{"studyMesh":1}}}
 func native_model(k,_civ):return db.catalog.get(k)
 func model_for(k,civ,_seat):return native_model(k,civ)
 func armor(_seat,_model):return null

func _init():
 call_deferred("test")

func settle():
 await process_frame
 await process_frame

func select_kind(guide,i):
 guide.filter_picker.select(i)
 guide.filter_picker.item_selected.emit(i)

func select_era(guide,i):
 guide.era_picker.select(i)
 guide.era_picker.item_selected.emit(i)

func search_for(guide,s):
 guide.search.text=s
 guide.search.text_changed.emit(s)

func test():
 root.size=Vector2i(1280,720)
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var guide=preload("res://guide.gd").new()
 root.add_child(guide)
 guide.open(db,1)
 await settle()
 assert(guide.picker.selected==1)
 assert(guide.columns.get_child_count()>5)
 assert(guide.visible_keys.size()>60)
 assert(not guide.empty.visible)
 assert(guide.prev.disabled and not guide.next.disabled)
 assert(guide.scroll.size.y>280)
 assert(guide.scroll.get_h_scroll_bar().max_value>guide.scroll.size.x)
 assert(guide.doctrine.text==db.doctrines[1].title)
 assert(guide.doctrine.tooltip_text.contains(db.doctrines[1].text[0]))
 var full_count=guide.visible_keys.size()
 var armor=guide.groups.filter(func(col):return col.site=="mill")[0]
 assert(armor.parents.tank=="mill")
 assert(armor.parents.tankTier2=="tank")
 assert(armor.parents.tankTier3=="tankTier2")
 var motion=InputEventMouseMotion.new()
 motion.position=armor.cells.tank.get_center()
 guide.point(motion,armor)
 assert(guide.selected_key=="tank")
 var click=InputEventMouseButton.new()
 click.position=motion.position
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 guide.point(click,armor)
 guide.leave_group(armor)
 assert(guide.pinned and guide.selected_key=="tank")
 guide.release_pin()
 assert(not guide.pinned and guide.selected_key=="")
 var art=PreviewArt.new()
 var stage=guide.stage
 var loaded=stage.show_role(art,"tank",1,0)
 assert(loaded and stage.turn.get_child_count()==2)
 var angle=stage.angle
 stage._process(.1)
 assert(stage.angle!=angle)
 loaded=stage.show_role(art,"camp",1,0)
 assert(loaded and stage.turn.get_child_count()==1)
 stage.clear()
 assert(not stage.active and stage.turn.get_child_count()==0)

 select_kind(guide,2)
 assert(guide.visible_keys.has("ind") and guide.visible_keys.has("avi"))
 assert(guide.visible_keys.all(func(k):return db.types[k].get("tech",false)))
 select_era(guide,3)
 assert(guide.visible_keys.size()>0)
 assert(guide.visible_keys.all(func(k):return int(db.types[k].age)==2))
 search_for(guide,"precision farming")
 assert(guide.visible_keys==["agricultureIII"])
 search_for(guide,"unknown entry 1234")
 await settle()
 assert(guide.visible_keys.is_empty())
 assert(guide.empty.visible and not guide.scroll.visible)
 assert(guide.prev.disabled and guide.next.disabled)
 guide.reset_filters()
 await settle()
 assert(guide.visible_keys.size()==full_count)

 # Nation-specific research should inherit the national restriction of
 # its unit line, rather than appearing as a shared technology.
 select_kind(guide,3)
 assert(guide.visible_keys.has("heavyBomber"))
 assert(not guide.visible_keys.has("superTank"))
 guide.show_nation(2)
 assert(guide.picker.selected==2)
 assert(guide.visible_keys.has("superTank"))
 assert(not guide.visible_keys.has("heavyBomber"))
 assert(guide.offered({"line":"superTank"},2))
 assert(not guide.offered({"line":"superTank"},1))
 assert(guide.is_unique({"line":"superTank"}))

 # Search the national names/producer; filter remains selected on a
 # nation switch, and Reset returns to the full current nation's roster.
 guide.reset_filters()
 select_kind(guide,1)
 search_for(guide,"barracks")
 assert(guide.visible_keys.has("rifle"))
 assert(guide.visible_keys.all(func(k):return not db.types[k].get("tech",false)))
 guide.show_nation(6)
 assert(guide.filter_picker.selected==1 and guide.search.text=="barracks")
 guide.reset_filters()
 await settle()
 assert(guide.scroll.scroll_horizontal==0)
 assert(not guide.next.disabled)
 guide.next.pressed.emit()
 await settle()
 assert(guide.scroll.scroll_horizontal>0)
 assert(not guide.prev.disabled)
 var bar=guide.scroll.get_h_scroll_bar()
 guide.scroll.scroll_horizontal=int(bar.max_value-bar.page)
 await settle()
 assert(guide.next.disabled)
 guide.reset_filters()
 await settle()
 assert(guide.prev.disabled and not guide.next.disabled)

 # Secondary producer products must follow the selected nation's
 # data while the combined filter/search remains in force.
 var fort=db.types.fort
 if fort.has("national"):
  for civ in db.nations.size():
   guide.show_nation(civ)
   guide.reset_filters()
   select_kind(guide,1)
   search_for(guide,guide.name_for(fort,civ))
   var products=fort.national.get(str(civ),{}).get("train",fort.train)
   # France's Fortress also builds its landship.
   products=products.filter(func(k):return guide.offered(db.types[k],civ))
   assert(products.size()==(3 if "char2c" in products else 2))
   assert(guide.visible_keys.size()==products.size())
   for product in products:assert(guide.visible_keys.has(product))
 guide.reset_filters()

 # Browsing several equally sized rosters must not leave a stale scroll range.
 for n in db.nations.size():guide.show_nation(n)
 guide.show_nation(1)
 await settle()
 guide.jump("Armor")
 await settle()
 assert(guide.scroll.scroll_horizontal>0)
 assert(guide.jumps.Armor.get_global_rect().intersects(guide.scroll.get_global_rect()))

 # Compact window layout still leaves room for the browser itself.
 root.content_scale_size=Vector2i(960,540)
 root.size=Vector2i(960,540)
 await settle()
 assert(guide.scroll.size.y>180)
 assert(guide.picker.get_global_rect().end.x<960)
 assert(guide.filter_picker.get_global_rect().end.x<960)
 guide.queue_free()
 await process_frame
 print("Pass: technology guide nation selection, search, combined type/era filters, restrictions, empty state, scroll navigation and compact layout")
 quit()
