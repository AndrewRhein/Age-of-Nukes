extends SceneTree
# Run after importing the project with godot --headless --script tools/icons_test.gd
var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
var hud=null
var vis={"textures":{"shared":preload("res://art/shared.png"),"town":preload("res://art/town.webp")}}

func _init():
 var deck=preload("res://command.gd").new(self)
 var image=deck.ILLUSTRATED.get_image()
 var size=deck.CELL
 var count=deck.illustrations.size()
 # The sheet is 15 cells wide. New icons start a new row, so the last row
 # may be partly empty; every listed key still needs a unique cell.
 var listed=0
 for row in deck.ICON_ROWS:listed+=row.split(" ").size()
 var cols=image.get_width()/size
 var rows=image.get_height()/size
 if image.get_width()%size or image.get_height()%size or rows!=deck.ICON_ROWS.size() or listed!=count or count>cols*rows or count<=cols*(rows-1):
  printerr("Atlas dimensions or duplicate icon keys")
  quit(1)
  return
 for key in deck.illustrations:
  var rect=Rect2i(deck.illustrations[key][1])
  var tile=image.get_region(rect)
  var used=tile.get_used_rect()
  var solid=0
  for y in size:
   for x in size:
    if tile.get_pixel(x,y).a>.5:solid+=1
  if not Rect2i(Vector2i.ZERO,image.get_size()).encloses(rect) or solid<size*size*0.08 or not Rect2i(1,1,size-2,size-2).encloses(used):
   printerr("Invalid bounds or missing sprite gutter for ",key)
   quit(2)
   return
 var keys=db.types.keys()+deck.ORDER_NAMES.keys()+deck.NAMES.keys()+deck.MARK.keys()
 keys.append_array(["swap0","swap1","swap2","attackRate"])
 for key in deck.SYMBOLS:
  if key!="":keys.append(key)
 for key in keys:
  var base=db.types.get(key,{}).get("line",key)
  if not deck.illustrations.has(base) or deck.art(key,1)!=deck.illustrations[base]:
   printerr("Missing or misdirected illustration for ",key)
   quit(3)
   return
 for key in db.types:
  if db.types[key].get("b",false) and deck.model_art(key,1)[0]==deck.ILLUSTRATED:
   printerr("Command art leaked into placement for ",key)
   quit(4)
   return
 print("Checked ",count," illustrations and ",db.types.size()," roster entries")
 quit()
