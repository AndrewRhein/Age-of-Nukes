extends RefCounted
# The actual baked rifleman fall clip plays forward, holds, then reverses.
# Clock is in game ticks; the non-batched and batched renderers use the
# same timing and preserve the existing frame and facing conventions.
static func frame(start:float,end:float,tick:float,fall:int,frames:int)->int:
 if tick<start or tick>=end:return 0
 var u=clampf((tick-start)/maxf(end-start,.001),0.,1.)
 var t=clampf(u/.32,0.,1.) if u<.32 else 1. if u<.53 else 1.-clampf((u-.53)/.47,0.,1.)
 return fall+clampi(roundi(t*(frames-1)),0,frames-1)
