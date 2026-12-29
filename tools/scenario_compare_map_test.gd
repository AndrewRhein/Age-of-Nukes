extends SceneTree
const MapView=preload("res://scenario_compare_map.gd")
var failures=0
func check(ok,message):
 if not ok:failures+=1;printerr("COMPARE MASK QA: "+message)
func _initialize():call_deferred("run")
func mask(edge:int,tiles:Array):
 var bytes=PackedByteArray();bytes.resize(ceili(edge*edge/8.))
 var low=Vector2i(edge,edge);var high=Vector2i(-1,-1)
 for p in tiles:
  var j=p.x+p.y*edge;bytes[j>>3]|=1<<(j&7);low=low.min(p);high=high.max(p)
 return {"edge":edge,"encoding":"base64-bitset-lsb0","changedTiles":tiles.size(),"bounds":[low.x,low.y,high.x-low.x+1,high.y-low.y+1] if not tiles.is_empty() else null,"bits":Marshalls.raw_to_base64(bytes) if not tiles.is_empty() else ""}
func run():
 var v=MapView.new();root.add_child(v);v.size=Vector2(410,310)
 var raw=PackedByteArray();raw.resize(184*184);raw.fill(173)
 check(v.set_current(raw,184),"Current actual raster not accepted")
 var positions=[Vector2i(0,0),Vector2i(7,0),Vector2i(8,0),Vector2i(183,183)]
 var good=mask(184,positions)
 check(v.set_mask(good,184) and v.changed_tiles==4 and positions.all(func(p):return v.is_changed(p) and v.display_image.get_pixelv(p).is_equal_approx(MapView.HIGHLIGHT)) and not v.is_changed(Vector2i(1,0)),"Exact LSB tile overlay differs")
 var tiny=mask(184,[Vector2i(160,150)])
 check(v.set_mask(tiny,184) and v.focus_changes() and v.zoom>1 and v.tile_at(v.point_at(Vector2i(160,150)))==Vector2i(160,150),"Focus/zoom changed exact tile geometry")
 for key in ["changedTiles","bounds","bits","edge","encoding"]:
  var bad=tiny.duplicate(true)
  match key:
   "changedTiles":bad.changedTiles=2
   "bounds":bad.bounds=[0,0,1,1]
   "bits":bad.bits=bad.bits.left(8)
   "edge":bad.edge=224
   "encoding":bad.encoding=1
  check(not v.set_mask(bad,184) and v.changed_tiles==0 and v.bits.is_empty(),"Malformed "+key+" retained an overlay")
  check(v.set_mask(tiny,184),"Valid mask no longer usable after reject")
 check(v.set_mask(mask(184,[]),184) and v.changed_tiles==0 and v.bits.is_empty(),"Empty exact mask rejected")
 var outside=Vector2i(220,218)
 check(v.set_mask(mask(224,[outside]),224) and v.frame_edge==224 and v.current_edge==184 and v.is_changed(outside),"Cross-size authored coordinate was resampled or lost")
 check(v.base_image.get_pixelv(Vector2i(220,217)).is_equal_approx(MapView.OUTSIDE) and not v.is_changed(Vector2i(220,217)),"Outside current map is not distinct")
 v.queue_free();await process_frame
 if not failures:print("Pass: exact base64 LSB mask, zero and cross-size authored coordinates, original current raster, focus/zoom, malformed count/bounds/edge/encoding/base64 fail closed")
 quit(int(failures>0))
