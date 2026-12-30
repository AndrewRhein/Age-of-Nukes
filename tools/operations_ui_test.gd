extends SceneTree
const Book=preload("res://battle_book.gd")
func _init():
 var b=Book.new()
 var g={"state":{"battleBook":{"ready":{}}},"size":Vector2(1280,720),"panel_y":230}
 for page in Book.PAGES:
  for k in page:g.state.battleBook.ready[k]=0
 var rail=b.rail(g)
 assert(rail.size()==21)
 for k in rail:
  assert(rail[k].y+22<490)
  for key in rail:
   if key!=k:assert(rail[k].distance_to(rail[key])>=44.)
 print("PASS: 21 power rail positions")
 quit()
