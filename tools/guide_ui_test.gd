extends SceneTree

# Uses the same guide.open(db,civ) entry point as the match lobby. This
# deliberately needs only the checked-in atlas, not generated art.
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
   assert(products.size()==2)
   assert(guide.visible_keys.size()==products.size())
   for product in products:assert(guide.visible_keys.has(product))
 guide.reset_filters()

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
