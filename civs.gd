extends RefCounted
# Adds the custom civs (civs/README.md) behind the built-in nations, in the order
# the engine gives them. tools/civ_join.mjs writes the list. Without it the game
# has the built-in nations only.
static func join(db):
 db.built_in=db.nations.size()
 db.civ_keys={}
 if not FileAccess.file_exists("res://data/civs.json"):return
 for own in JSON.parse_string(FileAccess.get_file_as_string("res://data/civs.json")):
  var civ=db.nations.size()
  db.civ_keys[civ]=own.key
  db.nations.append([own.name,"Custom civilization","Shared technology tree","star"])
  db.doctrines.append({"title":own.title,"text":own.text})
  for k in db.types:
   var d=db.types[k]
   d.names.append(own.names.get(k,d.name))
   d.prices.append(own.prices[k])
   if own.national.has(k):
    if not d.has("national"):d.national={}
    d.national[str(civ)]=own.national[k]
   if d.has("only_for") and k in own.offered:d.only_for.append(civ)
# Their flags, below the built-in ones on one sheet.
static func flags(db,sheet):
 if db.civ_keys.is_empty() or not ResourceLoader.exists("res://art/flags-civs.png"):return sheet
 var first=sheet.get_image()
 var more=load("res://art/flags-civs.png").get_image()
 for image in [first,more]:
  if image.is_compressed():image.decompress()
  image.convert(Image.FORMAT_RGBA8)
  image.clear_mipmaps()
 var both=Image.create_empty(first.get_width(),160*db.nations.size(),false,Image.FORMAT_RGBA8)
 both.blit_rect(first,Rect2i(0,0,first.get_width(),160*int(db.built_in)),Vector2i.ZERO)
 both.blit_rect(more,Rect2i(Vector2i.ZERO,more.get_size()),Vector2i(0,160*int(db.built_in)))
 return ImageTexture.create_from_image(both)
