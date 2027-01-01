// Cliffs: impassable rock walls laid from the seed before anything else, so
// resources, cities and roads grow around them. A run is an ordered list of
// [x+.5,y+.5] tile centres; neighbours share an edge, so a run has no
// diagonal leaks. They block ground movement and building only: range,
// sight and flight are unchanged (the owner's rule).
// ctx is described in ground.mjs. Every base must stay reachable.
export function planCliffs(ctx){
 return []
}
