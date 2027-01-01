extends RefCounted
# Standing detail for Rocky ground patches. tiles: PackedInt32Array of map tiles
# (x+y*n). host: a Node3D to parent MultiMeshInstance3D nodes to. Keep it to one or
# two MultiMeshes with no shadows; units walk on flat ground through it.
static func build(_host:Node3D,_tiles:PackedInt32Array,_n:int,_climate:int):
 pass
