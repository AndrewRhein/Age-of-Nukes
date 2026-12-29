extends RefCounted
# Finite natural deposit capacity in Standard local games only.
const OPTIONS=[50,100,150,200]
const NAMES=["Sparse · 50%","Normal · 100%","Rich · 150%","Abundant · 200%"]
const NORMAL=100

static func normalized(value)->int:
 if value is int and value in OPTIONS:return value
 if value is float and is_finite(value) and value==floorf(value) and int(value) in OPTIONS:return int(value)
 return NORMAL
