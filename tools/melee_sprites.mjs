// Sprite sheets for hand-to-hand soldiers, one row of MELEE per unit key.
// A sheet has the infantry's rows except that one eight-frame blow takes the
// place of aim, fire and kneel. The blow uses the worker's clip names (`work`,
// `workFrames`), so the client plays it on every hit with no code of its own:
// it starts when row slot 16 changes and lasts .6 s.
// Row fields:
//  model [folder,id]  'vehicles' or 'special/vehicles', as in tools/kit.mjs
//  strip [names]      joints of the source model to leave out (its rifle...)
//  gear(rig)          optional: builds the weapon. rig.hold('r_') returns a group
//                     in that fist whose +X runs up the handle; rig.part() adds
//                     a mesh; rig.node(name) finds a joint; rig.steel etc. paints
//  carry, run, blow   poses of the arms. A pose is {r:[x,y,z],rd:[dx,dy,dz],...}:
//                     r/l = where the wrist goes in metres (+X front, +Y up, +Z his
//                     right), rd/ld = where the top of the weapon in that fist
//                     points, two:n = the left fist holds the same handle n m up it
//  height             taller or shorter than the 1.8 m skeleton
// `gun:[folder,id,joint,bore]` instead draws an ordinary armed soldier, and
// `dog:true` leaves the unit to dogSprite() in kit.mjs.
import {poseInfantry,clips as base} from './infantry_motion.mjs'
const BLOW=8
export const meleeClips={idle:0,run:1,strides:base.strides,strideLength:base.strideLength,
 // Nobody here carries cargo or takes aim. The names keep code that asks for them safe.
 carry:1,work:13,workFrames:BLOW,aim:0,fire:16,kneel:0,low:0,lowFire:16,
 fall:21,fallFrames:base.fallFrames,salute:32,saluteFrames:2,cheer:34,cheerFrames:2,all:36}
// How far into the blow the body is (-1 wound up, 1 through), frame by frame.
const LEAN=[-.6,-1,-.1,1,1,.75,.35,.1]
// One-handed blow from over the shoulder, landing on the fourth frame (.23 s in).
const OVER=[
 {r:[.10,1.52,.34],rd:[-.45,.9,.1]},{r:[-.06,1.72,.30],rd:[-.85,.5,.05]},{r:[.28,1.72,.20],rd:[.35,.95,0]},
 {r:[.50,1.22,.08],rd:[.95,-.1,-.15]},{r:[.44,1.00,.0],rd:[.75,-.65,-.25]},{r:[.36,.98,.05],rd:[.7,-.6,-.2]},
 {r:[.30,1.02,.18],rd:[.7,.3,-.05]},{r:[.26,1.05,.26],rd:[.6,.75,0]}]
// The same with both hands on a long handle.
const TWO=[
 {r:[.20,1.28,.24],rd:[-.2,1,.15],two:-.26},{r:[.10,1.62,.20],rd:[-.75,.65,.1],two:-.26},{r:[.34,1.58,.12],rd:[.3,.95,0],two:-.26},
 {r:[.50,1.14,.06],rd:[.97,-.1,-.05],two:-.26},{r:[.46,.92,.03],rd:[.85,-.5,-.1],two:-.26},{r:[.40,.92,.06],rd:[.85,-.4,-.05],two:-.26},
 {r:[.30,1.0,.14],rd:[.75,.5,0],two:-.26},{r:[.24,1.05,.2],rd:[.5,.85,.05],two:-.26}]
const SHIELD={l:[.34,1.06,-.16],ld:[0,1,0]}
const withShield=list=>list.map((p,i)=>({...p,...SHIELD,l:[.34+[-.04,-.06,.04,.12,.1,.06,.02,0][i],1.08,-.17]}))
export const MELEE={
 raider:{model:['vehicles',162],strip:['rifle'],blow:OVER,
  carry:{r:[.24,1.06,.27],rd:[.55,.83,.05],l:[.20,1.02,-.27]}},
 breacher:{model:['vehicles',101],strip:['rifle'],blow:withShield(OVER),
  carry:{r:[.16,1.10,.30],rd:[-.35,.93,.1],...SHIELD}},
 legion:{model:['vehicles',111],strip:['rifle'],weapon:'axe',blow:TWO,
  carry:{r:[.24,1.02,.2],rd:[.35,.92,.1],two:-.26}},
 shield:{model:['vehicles',117],strip:['rifle'],blow:withShield(OVER),
  carry:{r:[.20,1.02,.28],rd:[.5,.86,.1],...SHIELD}},
 // Rows below belong to claude/push2-melee-art2.
 gurkha:null,
 samurai:null,
 sas:null,
 exo:null,
 warDog:null
}
