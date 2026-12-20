import {mesh,heavy} from './abrams.js'
// Shared model space. X is forward, Z is up. High byte indexes the material atlas.
const team=-1,metal=0x3000000,brick=0x19e5037,roof=0x24e5057,paving=0x49e9787,
 tan=metal+0xc69d6c,sand=metal+0xdeb987,light=0xf5daaa,earth=0x987149,
 steel=0x4e5453,iron=0x343736,black=0x171c20,rubber=0x272420,
 glass=0x24405a,sky=0x88c4cb,ivory=0xfff1cd,red=0xb93620,amber=0xffbd43,
 green=metal+0x656941,olive=metal+0x858057,gray=metal+0x929b9e,silver=0xc5ced2,
 dark=0x4a4234,gold=0xe7a643,navy=0x263644,white=0xf3f0df,wood=0x895034
const sides=[-1,1],pi=Math.PI,tau=2*pi
const part=(m,a,offset=0,origin=[0,0,0],yaw=a)=>{
 const [x,y,z]=origin,c=Math.cos(yaw),s=Math.sin(yaw)
 return [m,a,offset,x*c-y*s,x*s+y*c,z]
}
export const models={}
function define(k,name,span,scale,center,compose,options={}){
 models[k]={k,name,span,scale,center,compose,...options}
}
function tracked(g,howitzer){
 const {box:B,body,tube:T,drum:D}=g
 const c=howitzer?green:tan,b=howitzer?olive:sand
 body([[-3.46,.6,1.86,1.43,1.59],[-3.22,.4,1.96,1.46,1.59],[1.67,.4,1.96,1.43,1.64],[3.45,.98,1.22,1.52]],c)
 for(const d of sides){
   B(0,d*1.49,.58,5.91,.58,.91,black)
   B(0,d*1.52,.096,5.71,.665,.178,rubber)
   for(let j=-3;j<=3;j++){
     const x=j*1.011,z=Math.abs(j)===3?.71:.55
     T([x,d*1.19,z],[x,d*1.846,z],.49,rubber,10,iron)
     T([x,d*1.85,z],[x,d*1.883,z],.362,c,10,b)
     T([x,d*1.89,z],[x,d*1.92,z],.169,dark,7,c)
   }
   B(0,d*1.75,1.28,6.83,.39,.87,dark)
   for(let j=0;j<6;j++){
     const x=-2.82+1.128*j
     B(x,d*1.849,1.307,1.095,.268,.854,c)
     B(x,d*1.995,1.377,1.084,.027,.202,j===0||j===5?b:team)
     B(x,d*1.84,1.825,1.115,.314,.085,b)
     if(!howitzer)B(x,d*1.993,1.034,.75,.034,.058,earth)
   }
   for(let j=0;j<3;j++)T([2.003+j*.373,d*.483,1.845-j*.156],[2.003+j*.373,d*1.246,1.845-j*.156],.031,b,6)
   B(3.184,d*1.568,1.393,.431,.449,.231,dark)
   B(3.401,d*1.568,1.404,.046,.345,.128,ivory)
   B(-3.47,d*1.31,1.38,.045,.258,.134,red)
   B(-1.482,d*1.427,1.93,2.824,.299,.18,b)
   for(let j=0;j<4;j++)B(-2.579+j*.468,d*1.45,2.03,.172,.231,.044,dark)
 }
 B(-3.478,0,1.156,.093,2.132,1.437,dark)
 B(-3.537,0,1.141,.058,1.97,1.287,c)
 for(let j=0;j<8;j++)B(.79+j*.11,-.936,1.974,.061,.987,.063,iron)
 D(1.05,.82,1.955,.436,.142,dark);D(1.05,.82,2.076,.41,.086,b)
 for(let j=-1;j<=1;j++)B(1.41,.82+j*.226,2.164,.19,.186,.163,glass)
 D(-.623,0,1.966,1.235,.142,iron,10)
}
function armored(k,howitzer){
 const hull=mesh(g=>tracked(g,howitzer))
 const turret=mesh(({box:B,body,tube:T,drum:D})=>{
   const c=howitzer?green:tan,b=howitzer?olive:sand,z=howitzer?3.418:3.039
   if(howitzer){
     body([[-2.74,2.237,3.303,1.43,1.353],[-2.496,2.08,z,1.69,1.482],[.61,2.08,z,1.67,1.477],[1.388,2.206,2.978,1.418,1.193]],c)
     B(-2.809,0,2.773,.145,1.322,1.076,b)
     for(let d of sides){
       B(-.992,d*1.656,2.724,2.676,.256,.86,b)
       B(-.992,d*1.789,2.619,2.676,.027,.197,team)
       for(let x of [-1.835,-.86,.112])B(x,d*1.811,2.87,.089,.044,.556,dark)
     }
   }else{
     body([[-1.489,2.12,2.921,.786,.89],[-1.26,2.079,z,1.22,1.034],[.611,2.079,z,1.231,.902],[1.409,2.284,2.76,.62,.503]],tan)
     B(-.599,1.24,2.735,1.458,.269,.57,sand)
     B(-.599,1.387,2.714,1.402,.041,.203,team)
     for(let y of [-1.342,-1.668])T([-.923,y,2.914],[1.096,y,2.914],.206,green,8,dark)
     B(-.556,.751,3.174,.653,.463,.382,tan)
     B(-.215,.751,3.229,.072,.388,.166,glass)
   }
   D(-.57,-.443,z,.496,.156,dark)
   D(-.57,-.443,z+.156,.45,.094,b)
   B(-.031,.061,z+.281,.214,.134,.567,steel)
   B(.117,.061,z+.563,.768,.21,.163,black)
   T([.351,.061,z+.574],[1.122,.061,z+.574],.043,iron,6)
   T([-1.07,.405,z],[-1.256,.405,z+1.453],.024,iron,5)
   B(1.323,0,2.627,.552,.868,.649,b)
 })
 const x=howitzer?6.87:3.68
 const gun=mesh(({tube:T,box:B})=>{
   const t=(a,b,r,c,end=c)=>T([a,0,2.628],[b,0,2.628],r,c,10,end)
   if(howitzer){
     t(.91,2.581,.277,olive);t(2.58,x-.578,.157,green)
     t(3.711,4.395,.238,olive);t(5.66,5.907,.172,team)
     t(x-.579,x,.244,steel,black)
     for(let j=0;j<3;j++)B(x-.095-.155*j,0,2.633,.072,.49,.199,black)
   }else{t(1,2.134,.157,steel);t(2.12,x,.08,iron);t(x-.179,x,.113,steel,black)}
 })
 define(k,howitzer?'M109A7 Paladin':'M2 Bradley',howitzer?16:12,howitzer?8:7.35,.602,
  p=>[part(hull,p.a),part(turret,p.g,0,[-.623,0,0],p.a),part(gun,p.g,p.kick,[-.623,0,0],p.a)],
  {pivot:[-.623,0,0],tip:[x,0,2.628],turret:true})
}
armored('bradley',false);armored('arty',true)
define('tank','M1A2 Abrams',16.2,7.6,.611,p=>[
 part(heavy.chassis,p.a),part(heavy.tracks[p.step%6],p.a),part(heavy.turret,p.g),part(heavy.cannon,p.g,p.kick)
],{tip:[6.07,0,2.065],turret:true})
const truck=mesh(({box:B,tube:T,body,drum:D})=>{
 body([[-2.51,.689,1.38,1.09],[-2.31,.48,1.406,1.159],[2.46,.598,1.292,1.145]],tan)
 body([[-2.32,1.355,1.407,1.06],[-1.373,1.351,2.275,1.11,.968],[.758,1.35,2.275,1.11,.968],[1.155,1.34,1.445,1.11]],sand)
 B(-.309,0,2.28,2.231,2.026,.106,tan)
 for(let d of sides){
   for(let x of [-1.671,1.693]){
     T([x,d*.861,.569],[x,d*1.372,.569],.564,rubber,14)
     T([x,d*1.374,.569],[x,d*1.412,.569],.333,earth,10,tan)
     T([x,d*1.417,.569],[x,d*1.435,.569],.164,dark,8)
     B(x,d*1.195,1.265,1.389,.442,.175,sand)
   }
   for(let x of [-.798,.242]){
     B(x,d*1.163,1.103,1.042,.055,.889,dark)
     B(x,d*1.201,1.097,.98,.061,.814,tan)
     B(x,d*1.24,1.149,.976,.033,.211,team)
     B(x,d*1.052,1.847,.879,.114,.57,glass)
     B(x,d*1.113,2.078,.843,.065,.047,sky)
     B(x-.33,d*1.239,1.388,.222,.055,.054,iron)
   }
   B(.848,d*1.352,1.983,.194,.169,.358,iron)
   T([.756,d*1.002,1.643],[.83,d*1.343,1.925],.034,dark)
   T([2.471,d*.897,1],[2.54,d*.897,1],.166,iron,9,ivory)
   for(let j=0;j<5;j++)B(.8+j*.071,d*.493,2.186-j*.145,.079,.861,.178,glass)
 }
 for(let j=-4;j<=4;j++)B(2.474,j*.143,.996,.074,.078,.412,black)
 B(2.552,0,.632,.216,2.462,.172,iron)
 for(let j=0;j<6;j++)B(1.28+j*.107,0,1.41-j*.01,.057,1.249,.091,dark)
 D(-.29,0,2.334,.576,.15,dark)
 T([-2.36,0,1.395],[-2.83,0,1.395],.561,rubber,14,dark)
})
const mount=mesh(({box:B,tube:T,drum:D})=>{
 D(0,0,2.477,.52,.133,sand)
 B(.19,0,2.812,.132,.204,.57,iron)
 B(.293,0,3.102,.916,.232,.243,steel)
 B(.51,.235,3.059,.682,.096,.438,tan)
 B(.42,-.239,3.023,.47,.276,.415,olive)
 T([.61,0,3.128],[1.877,0,3.128],.059,black)
})
define('humvee','M1151 Humvee',10.6,7.45,.634,p=>[part(truck,p.a),part(mount,p.g,p.kick*.24,[-.29,0,0],p.a)],{pivot:[-.29,0,0],tip:[1.877,0,3.128],turret:true})


const airframe=mesh(({box:B,body,tube:T,loft})=>{
 body([[-6.142,.578,1.329,.462],[-4.678,.321,1.574,.813],[-.9,.274,1.56,1.047],[2.28,.395,1.396,.696],[4.63,.667,1.229,.392],[6.414,.899,.967,.031]],gray)
 body([[.412,1.21,1.551,.534],[1.731,1.236,2.223,.573,.326],[2.97,1.217,2.082,.503,.346],[3.772,1.213,1.323,.189]],glass)
 T([1.171,-.237,2.031],[3.1,-.197,2.031],.058,sky)
 body([[-5.71,1.291,3.781,.112,.053],[-4.524,1.35,3.781,.226,.054],[-1.837,1.397,1.51,.063]],gray)
 B(-4.957,0,3.616,1.435,.173,.24,team)
 T([-5.832,0,.95],[-6.654,0,.95],.662,steel,12,black,.495)
 T([1.45,0,.559],[2.941,0,.559],.52,steel,10,black)
 for(const d of sides){
   const wing=(pts,z,c)=>loft([z,z+.129].map(h=>pts.map(([x,y])=>[x,y*d,h])),c)
   wing([[2.036,.49],[-1.913,4.798],[-3.161,4.798],[-3.268,.469]],1.002,gray)
   wing([[-2.472,.443],[-4.998,2.916],[-6.441,2.916],[-5.792,.456]],1.2,gray)
   wing([[-1.43,4.298],[-1.969,4.811],[-3.148,4.811],[-3.166,4.298]],1.134,team)
   T([-3.461,4.851*d,1.091],[-.591,4.851*d,1.091],.112,white,7,iron)
   for(let j=0;j<2;j++)T([-2.747,d*(1.661+j*1.481),.741],[.04,d*(1.661+j*1.481),.741],.18,silver,8,steel)
   B(-2.312,d*3.283,1.156,.332,.765,.032,navy)
   B(-2.312,d*3.283,1.176,.197,.311,.021,white)
   B(-1.99,d*2.84,1.151,1.56,.057,.025,steel)
   B(-2.65,d*2.069,1.151,.052,2.852,.026,steel)
 }
})
define('jet','F-16C Fighting Falcon',17.5,6.29,.571,p=>[part(airframe,p.a)],{tip:[-.59,4.851,1.091],air:true})
const apache=mesh(({box:B,body,tube:T,drum:D})=>{
 body([[-3.281,1.401,2.534,.43],[-1.549,.691,2.991,.854],[1.765,.666,2.626,.83],[3.975,1.08,1.913,.537],[4.428,1.389,1.674,.248]],green)
 body([[-.526,2.576,3.243,.581,.474],[.768,2.066,3.193,.632,.439],[1.707,1.94,2.293,.609],[2.779,1.818,2.638,.564,.397],[3.733,1.726,1.834,.459]],glass)
 for(let d of sides){
   T([-3.103,d*.954,2.237],[.05,d*.954,2.237],.618,olive,8,black)
   T([-3.54,d*.963,2.341],[-2.8,d*.963,2.341],.405,iron)
   B(.01,d*2.118,1.68,1.409,3.036,.173,olive)
   B(.01,d*3.299,1.789,1.382,.582,.054,team)
   for(let j=0;j<2;j++)T([-.891,d*(1.95+j*.952),1.239],[1.273,d*(1.95+j*.952),1.239],.301,steel,9,black)
   T([1.061,d*.57,1.122],[1.532,d*1.365,.425],.091,iron)
   T([1.532,d*1.199,.42],[1.532,d*1.52,.42],.42,black,10,steel)
   T([.818,d*.487,3.21],[1.672,d*.638,2.346],.063,olive)
   T([2.731,d*.427,2.667],[3.714,d*.491,1.803],.065,olive)
 }
 T([-2.514,0,2.035],[-8.574,0,2.102],.575,green,8,olive,.228)
 body([[-9.086,2.001,4.105,.056],[-8.38,1.881,4.005,.122],[-7.504,1.841,2.128,.195]],olive)
 B(-7.045,0,2.119,.873,3.745,.162,green)
 T([-6.923,0,2],[-7.541,0,.372],.084,iron)
 T([-7.548,-.116,.273],[-7.548,.116,.273],.274,black)
 D(-.42,0,2.785,.183,1.018,steel)
 D(-.42,0,3.702,.394,.24,iron)
 D(-.42,0,3.925,.121,.377,steel)
 D(-.42,0,4.267,.752,.431,green,12,olive)
 D(4.03,0,1.112,.425,.641,iron)
 B(4.457,0,1.413,.098,.4,.209,glass)
 T([2.11,0,.846],[4.512,0,.763],.084,iron)
})
const rotor=mesh(({box:B})=>{
 B(0,0,3.843,15.64,.312,.057,iron);B(0,0,3.86,.312,15.64,.055,iron)
 for(let d of sides){B(d*7.528,0,3.884,.565,.312,.034,amber);B(0,d*7.528,3.89,.312,.565,.034,amber)}
})
const tail=Array.from({length:12},(_,j)=>mesh(({tube:T})=>{
 for(let a of [j*pi/24,j*pi/24+pi/2])T(...sides.map(d=>[-8.655+Math.cos(a)*d*1.12,.258,3.38+Math.sin(a)*d*1.12]),.083,iron,5)
}))
define('apache','AH-64D Apache',22.6,5.505,.596,p=>[part(apache,p.a),part(rotor,p.a+p.phase,0,[-.42,0,0],p.a),part(tail[p.step%12],p.a)],{air:true,animated:true,tip:[4.512,0,.763]})
const destroyer=mesh(({box:B,body,tube:T,drum:D})=>{
 const hull=[[-10,.01,.96,1.14,1.27],[-8,.01,1.04,1.427,1.684],[4.688,.01,1.121,1.456,1.667],[7.879,.01,1.312,.766,1.006],[10.661,.01,1.645,.03,.079]]
 body(hull,gray)
 body(hull.map(([x,b,h,w,t])=>[x,h,h+.055,t,t]),steel)
 body(hull.map(([x,b,h,w,t])=>[x,b,.24,w+.012,w+.065]),iron)
 B(-1.496,0,1.536,10.286,2.594,1.058,gray,.18)
 body([[.04,1.86,3.552,1.342,1.098],[2.511,1.86,3.552,1.422,1.269],[3.988,1.86,2.721,1.158,.993]],gray)
 B(1.421,0,3.485,2.342,2.541,.278,navy,.246)
 B(1.421,0,3.681,2.517,2.694,.124,silver,.235)
 for(let d of sides){
   for(let j=0;j<6;j++)B(.521+j*.363,d*1.281,3.479,.049,.051,.249,white)
   for(let x of [-4.72,-.951]){B(x,d*.481,2.755,1.469,.843,1.796,gray,.136);B(x,d*.481,3.672,1.419,.793,.242,iron)}
   B(-3,d*1.28,1.923,1.497,.361,.38,silver,.123)
   for(let x of [-4.72,-.951]){
     for(let j=0;j<4;j++)B(x,d*.926,2.96+j*.124,1.017,.073,.065,steel)
     B(x,d*.916,2.255,1.431,.077,.093,silver)
   }
   for(let j=0;j<7;j++)B(-5.608+j*.896,d*1.307,1.747,.32,.049,.23,steel)
   for(let j=0;j<12;j++)B(-6.31+j*.855,d*1.554,1.317,.046,.046,.392,silver)
   T([-6.394,d*1.554,1.49],[3.466,d*1.554,1.532],.032,silver,5)
   T([2.287,d*.893,3.73],[2.287,d*1.02,4.251],.049,steel,5)
   D(2.287,d*1.02,4.161,.137,.172,d>0?red:0x439f81,7)
   B(-3,d*1.464,1.998,1.077,.055,.083,earth)
   B(2.721,d*1.39,2.762,.752,.136,.669,silver,.066)
   B(2.721,d*1.471,2.76,.536,.048,.436,steel,.078)
   B(.08,d*1.641,.823,7.12,.083,.216,team)
   T([-9.894,d*1.046,1.061],[-6.891,d*1.046,1.125],.042,white,5)
   T([.683,d*.801,3.694],[.051,d*.181,6.341],.098,steel)
   D(-5.95,d*.875,2.055,.267,.486,ivory)
   for(let j=0;j<6;j++)B(4.142+j*.267,d*.526,1.272,.223,.975,.127,gray)
 }
 for(let x of [-3.539,-2.441]){
   D(x,0,2.096,.386,.684,steel,8)
   D(x,0,2.775,.368,.403,ivory,10)
   T([x,0,3.171],[x,0,3.44],.361,silver,10,ivory,.175)
 }
 B(1.685,0,3.861,.891,.821,.287,gray)
 D(1.685,0,4.003,.282,.362,ivory)
 B(-6.653,0,1.605,.072,2.184,.821,dark)
 D(.271,0,3.626,.118,3.622,iron)
 for(let j=0;j<4;j++)B(.221,0,4.434+j*.687,.252,3.094-j*.486,.132,silver)
 D(-8.191,0,1.112,1.08,.035,white,16)
 D(-8.191,0,1.148,1.012,.046,steel,16)
 for(let d of sides)B(-8.19,d*.37,1.207,1.135,.123,.035,white)
 B(-8.19,0,1.213,.145,.78,.037,white)
})
const navalGun=mesh(({drum:D,tube:T,body})=>{
 D(0,0,1.324,.724,.263,iron)
 body([[-.686,1.538,2.343,.659,.456],[.267,1.538,2.367,.673,.435],[.828,1.569,2.093,.531,.344]],silver)
 T([.292,0,2.033],[2.76,0,2.033],.119,gray,9,black,.082)
})
define('ship','Arleigh Burke-class destroyer',26,8.56,.575,p=>[part(destroyer,p.a),part(navalGun,p.g,p.kick*.4,[6.897,0,0],p.a)],{pivot:[6.897,0,0],tip:[2.76,0,2.033],turret:true,sea:true})


function person(k){
 const civ=k==='worker',heavy=k==='rocket',skin=0xc48960,cloth=civ?team:olive,pants=civ?0x424950:green
 const frames=new Map()
 function figure(step,action,load){
   const key=step+12*action+36*Number(load)
   if(frames.has(key))return frames.get(key)
   const m=mesh(({box:B,tube:T,body,drum:D})=>{
     const phase=step*tau/12,stride=action===1?Math.sin(phase):0,bob=action===1?.055*Math.abs(Math.cos(phase)):0
     const work=action===2?Math.cos(phase):0
     const z=bob-(action===2?.095*(work+1):0)
     for(let d of sides){
       const swing=d*stride,lift=action===1?.193*Math.max(0,d*Math.cos(phase)):0
       const hip=[-.019,d*.122,.864+z],knee=[swing*.222+.079+lift,d*.135,.513+lift*.656],foot=[swing*.37-.07,d*.146,.125+lift]
       T(hip,knee,.143,pants,6,pants,.124);T(knee,foot,.123,pants,7,pants,.094)
       B(foot[0]+.051,foot[1],foot[2]-.046,.316,.214,.151,rubber,.039)
       if(!civ)B(knee[0]+.084,knee[1],knee[2],.121,.178,.201,earth,.038)
     }
     B(0,0,1.168+z,.355,.491,.603,cloth,.061)
     B(0,0,.918+z,.383,.528,.099,dark,.05)
     if(!civ){
       for(let d of sides){
         B(.172,d*.152,1.325+z,.064,.078,.291,earth)
         B(-.163,d*.184,1.266+z,.137,.121,.391,earth)
       }
       B(-.217,0,1.226+z,.24,.435,.507,green,.045)
       B(-.346,0,1.299+z,.03,.363,.096,team)
       for(let j=-1;j<=1;j++)B(.192,j*.143,1.118+z,.129,.122,.231,tan,.018)
     }
     D(.062,0,1.411+z,.115,.178,skin,7)
     B(.067,0,1.639+z,.314,.336,.338,skin,.069)
     B(.224,0,1.672+z,.046,.294,.074,civ?dark:glass)
     B(.225,0,1.607+z,.057,.065,.074,skin)
     for(let d of sides){
       B(.039,d*.171,1.616+z,.074,.056,.092,skin)
       B(.248,d*.083,1.687+z,.015,.079,.021,civ?steel:sky)
     }
     B(.231,0,1.548+z,.019,.103,.018,wood)
     if(civ){
       B(.186,.124,1.318+z,.019,.122,.09,light)
       B(.18,0,1.172+z,.014,.024,.444,navy)
       for(let d of sides)B(0,d*.153,.634+z,.194,.106,.192,steel)
     }
     D(.058,0,1.723+z,.231,.112,civ?gold:green,10)
     D(.051,0,1.832+z,.181,.077,civ?amber:olive,10)
     B(.211,0,1.749+z,.223,.362,.051,civ?amber:green,.027)
     for(let d of sides){
       const sh=[0,d*.288,1.392+z],el=[civ?-d*stride*.218:.199,d*.348,1.079+z]
       const hand=civ?(load?[.45,d*.215,1.094+z]:action===2?[.452,d*.066,1.179+z+work*.33]:[-d*stride*.346+.153,d*.292,.871+z]):[d===1?.291:.562,d===1?.16:.066,1.262]
       T(sh,el,.112,cloth,7)
       T(sh,[el[0]*.545,d*.323,1.224+z],.12,team,7)
       T(el,hand,.085,civ?skin:green,6)
       B(...hand,.159,.135,.146,civ?skin:dark,.035)
     }
     if(civ){
       if(load){
         B(.471,0,1.178+z,.38,.482,.391,wood)
         for(let d of sides)B(.471,d*.168,1.178+z,.396,.054,.413,light)
       }else if(action===2){
         const h=1.495+work*.464+z
         T([.361,0,.91+work*.303+z],[.604,0,h],.038,wood)
         B(.604,0,h,.32,.111,.117,steel)
       }
     }else if(heavy){
       T([-.456,.193,1.476],[.97,.193,1.476],.109,green,9,black)
       for(let x of [-.437,.865])T([x,.193,1.476],[x+.13,.193,1.476],.159,iron,9,black)
       B(.352,.203,1.36,.343,.296,.211,dark)
     }else{
       B(.325,.158,1.371,.626,.114,.144,black)
       B(.348,.158,1.226,.124,.077,.221,steel)
       B(.312,.158,1.488,.225,.077,.095,iron)
       T([.543,.158,1.39],[1.055,.158,1.39],.045,iron)
     }
   });frames.set(key,m);return m
 }
 define(k,civ?'Civilian worker':heavy?'Javelin team':'Rifleman · M4A1',3.82,10.79,.775,
   p=>[part(figure(p.action?p.step%12:0,p.action,p.load),p.a)],{person:true,tip:civ?null:heavy?[.995,.193,1.476]:[1.055,.158,1.39]})
}
for(const k of ['worker','rifle','rocket'])person(k)

// Buildings use the same axes as the grid. A 3-cell lot is 10.6 units wide.
function architecture(g){
 const {box:B,drum:D,loft,tube:T}=g
 function facade(axis,x,y,z,w,h,mat=glass,trim=ivory){
   const panel=(q,l,v,c)=>axis?B(x,y+q,z,l,.071,v,c):B(x+q,y,z,.071,l,v,c)
   panel(0,w+.17,h+.166,trim);panel(.05,w,h,mat)
   panel(.097,.04,h,trim)
   if(axis)B(x,y+.105,z+h*.146,w,.036,.046,trim)
   else B(x+.105,y,z+h*.146,.036,w,.046,trim)
 }
 function gable(x,y,z,l,w,h,c,wall){
   loft(sides.map(d=>[[x+d*l/2,y-w/2,z],[x+d*l/2,y+w/2,z],[x+d*l/2,y,z+h]]),wall)
   for(let d of sides){
     loft(sides.map(e=>[[x+e*(l/2+.25),y,z+h],[x+e*(l/2+.25),y+d*(w/2+.267),z-.082],[x+e*(l/2+.25),y+d*(w/2+.267),z+.076],[x+e*(l/2+.25),y,z+h+.143]]),c)
     B(x,y+d*(w/2+.247),z,l+.51,.121,.191,team)
     T([x+l/2+.263,y,z+h+.093],[x+l/2+.263,y+d*(w/2+.269),z+.045],.083,ivory,6)
   }
   B(x,y,z+h+.118,l+.526,.153,.141,dark)
 }
 function hip(x,y,z,l,w,h,c=roof){
   loft([[0,0],[.14,0],[h,Math.min(l,w)*.429]].map(([a,m])=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([u,v])=>[x+u*(l/2-m),y+v*(w/2-m),z+a])),c)
   B(x,y,z-.051,l-.057,w-.057,.134,team)
 }
 function stairs(x,y,z,w){
   for(let j=0;j<4;j++)B(x+j*.321,y,z*(4-j)/8,.343,w,z*(4-j)/4,paving)
 }
 function shrub(x,y){
   D(x,y,.074,.424,.546,0x475e22,8,0x84a333);D(x,y,.62,.297,.28,0x748328,7)
 }
 function crate(x,y,z,c=wood){
   B(x,y,z+.499,1.19,1.232,1,c)
   for(let d of sides)B(x+d*.446,y,z+.513,.083,1.249,1.042,light)
 }
 return {...g,B,D,T,facade,gable,hip,stairs,shrub,crate}
}
function building(k,name,span,center,fn,opts={}){
 const m=mesh(g=>fn(architecture(g)))
 define(k,name,span,8,center,p=>[part(m,p.a),...(opts.motion?.(p)||[])],{building:true,animated:!!opts.motion,...opts})
}
const limestone=0x4dfcba9
building('home','House',13.1,.677,({B,gable,facade,shrub})=>{
 B(0,0,.161,6.032,5.413,.331,paving)
 B(-.36,-.238,1.76,4.989,4.26,2.95,0x4f1deb3)
 B(-.36,-.238,.509,5.088,4.352,.417,brick)
 gable(-.36,-.238,3.266,5,4.31,1.632,roof,limestone)
 B(-1.652,.481,4.011,.655,.771,2.406,brick);B(-1.652,.481,5.217,.842,.948,.199,limestone)
 for(let j=-1;j<=1;j++)facade(1,-.4+j*1.535,1.906,1.872,.817,1.312)
 facade(0,2.145,-.964,1.534,.989,2.302,wood)
 facade(0,2.145,.835,1.898,.823,1.228)
 for(let x of [2.305,3.019])for(let y of [-1.934,1.48])B(x,y,1.496,.147,.146,2.427,ivory)
 B(2.651,-.192,2.725,1.439,3.988,.192,team)
 B(2.681,-.904,.192,1.811,1.63,.38,paving)
 shrub(2.582,2.255);shrub(-2.697,2.448)
})
building('farm','Barn',19.2,.681,({B,T,D,facade,gable,shrub})=>{
 B(-.83,.596,.154,8.296,6.283,.306,paving)
 B(-.939,.577,2.209,7.02,5.756,4.123,0xad3520)
 for(let j=0;j<16;j++)B(-4.318+j*.441,3.465,2.231,.061,.071,4.035,0xd05a37)
 for(let j=0;j<3;j++)facade(1,-3.24+j*2.3,3.496,2.774,.99,.91)
 for(let d of sides){
   B(2.633,.577+d*2.802,2.253,.128,.14,4.153,ivory)
   B(2.641,.577+d*.956,1.849,.128,1.823,3.164,0x7e291d)
   for(let e of sides)T([2.726,.577,1.849+e*1.559],[2.726,.577+d*1.828,1.849-e*1.559],.074,ivory,5)
   B(2.704,.577+d*1.886,1.828,.137,.149,3.249,ivory)
 }
 B(2.691,.577,3.445,.16,4.105,.198,ivory)
 gable(-.939,.577,4.256,7.02,5.76,2.345,roof,red)
 facade(0,2.65,.577,4.994,1.25,.875,dark)
 const x=1.483,y=-3.403
 D(x,y,0,1.298,6.232,gray,16)
 for(let i=0;i<6;i++)D(x,y,.478+i,1.328,.081,silver,16)
 D(x,y,5.68,1.334,.411,team,16)
 T([x,y,6.221],[x,y,7.237],1.392,steel,16,silver,.157)
 for(let i=0;i<3;i++)D(3.694,2.103+i*.931,0,.466,.801,gold,9,light)
 shrub(-3.797,3.729)
})
building('hq','Headquarters',30,.692,({B,T,D,hip,facade,shrub,stairs,loft})=>{
 B(0,0,.238,15.93,15.54,.469,paving,.547)
 B(-1.3,0,.699,12.278,14.245,.688,limestone)
 B(-1.3,0,3.811,11.865,13.905,5.967,limestone)
 for(let z of [1.223,3.992,6.704])B(-1.3,0,z,12.209,14.203,.288,ivory)
 hip(-1.3,0,6.94,12.757,14.692,2.637,0x235517b)
 for(let d of sides){
   B(-.394,d*5.451,4.046,11.986,3.394,6.397,limestone)
   hip(-.394,d*5.451,7.297,12.69,4.107,1.544,0x2466384)
   for(let z of [2.533,5.469]){
     for(let j=0;j<6;j++)facade(1,-5.287+j*1.888,7.174,z,.945,1.626)
     for(let j of [-1,1])facade(0,5.612,d*5.451+j*.772,z,.88,1.626)
   }
   for(let z of [1.19,4.021,7.132])B(-.394,d*5.451,z,12.283,3.725,.273,ivory)
   for(let j=0;j<3;j++)shrub(6.821,d*(4.168+j*1.138))
   B(6.259,d*3.466,4.413,.142,.757,4.165,team)
 }
 facade(0,4.65,0,2.944,3.168,3.882,wood)
 stairs(7.121,0,1.279,6.139)
 B(5.631,0,.981,3.392,7.489,.793,limestone)
 for(let j=-2;j<=2;j++){
   let y=j*1.524
   D(6.509,y,1.313,.301,5.413,ivory,10)
   for(let z of [1.325,6.434])B(6.509,y,z,.854,.859,.375,ivory)
 }
 B(5.807,0,6.809,3.352,7.91,.5,limestone)
 loft([4.232,7.467].map(x=>[[x,-3.989,7.03],[x,3.989,7.03],[x,0,8.973]]),ivory)
 for(let d of sides)T([7.491,0,9.033],[7.491,d*4,7.011],.139,light)
 T([7.46,0,7.83],[7.613,0,7.83],.434,gold)
 B(-.805,0,9.45,3.856,3.856,4.644,limestone)
 for(let z of [9.21,11.739])B(-.805,0,z,4.293,4.293,.286,ivory)
 for(let d of [0,1]){
   const face=(r,c,a)=>T(...[0,.093].map(e=>d?[-.805,1.941+a+e,10.512]:[1.133+a+e,0,10.512]),r,c,16)
   face(.952,dark,0);face(.812,ivory,.097)
   const hand=(x,z)=>T(d?[-.805,2.166,10.512]:[1.349,0,10.512],d?[-.805+x,2.166,10.512+z]:[1.349,x,10.512+z],.067,iron,5)
   hand(0,.632);hand(.483,-.142)
 }
 hip(-.805,0,11.961,4.637,4.633,1.985,0x237567d)
 D(-.805,0,13.86,.12,1.107,gold,8)
},{tip:[7.5,0,7.86]})


const shutters=Array.from({length:6},(_,i)=>mesh(({box:B})=>{
 const h=3.471-.64*i
 B(5.572,1.388,4.006-h/2,.127,5.482,h,gray)
 for(let j=0;j<h;j+=.254)B(5.654,1.388,4-j,.063,5.475,.058,steel)
}))
building('mill','Tank factory',26.8,.698,({B,D,T,gable,facade,crate})=>{
 B(0,0,.124,13.532,13.394,.28,paving)
 B(-.312,1.374,2.615,11.781,8.81,4.953,brick)
 gable(-.312,1.374,5.065,11.781,8.835,2.641,roof,brick)
 B(-1.882,-4.227,3.069,8.833,4.247,6.117,brick)
 gable(-1.882,-4.227,6.119,8.833,4.247,1.374,roof,brick)
 for(let j=0;j<5;j++){
   let x=-5.044+j*2.361
   facade(1,x,5.825,3.151,1.654,1.916,glass,iron)
   B(x-1.063,5.84,2.537,.23,.263,5.024,limestone)
   T([x,1.794,7.529],[x,4.705,5.735],.49,glass,4)
 }
 B(5.631,1.387,2.162,.095,5.588,3.725,black)
 for(let d of sides){
   B(5.808,1.388+d*2.945,2.283,.37,.316,4.038,steel)
   B(5.792,1.388+d*3.703,3.842,.117,.302,.45,amber)
 }
 B(5.917,1.388,4.283,.66,6.431,.537,team)
 for(let j=0;j<13;j++)B(6.159,-1.295+j*.449,.287,.78,.226,.056,j%2?black:gold)
 for(let x of [-4.77,-1.33]){
   D(x,-3.921,6,.712,5.811,steel)
   for(let z of [7,8.9,10.94,11.85])D(x,-3.921,z,.832,.213,gray)
   D(x,-3.921,12.055,.667,.059,black)
 }
 for(let j=0;j<3;j++){
   const y=-5.491+1.4*j
   D(3.543,y,.26,.609,3.404,gray)
   D(3.543,y,3.65,.514,.32,silver)
   T([3.543,y,3.99],[2.2,y,4.305],.134,steel)
 }
 crate(-4,6.164,.201);crate(-2.624,6.194,.196)
},{motion:p=>[part(shutters[p.door],p.a)],smoke:[[-4.77,-3.921,12.06],[-1.33,-3.921,12.06]]})
building('airport','Aircraft hangar',19.6,.692,({B,T,D,loft,facade})=>{
 B(0,0,.114,10.451,10.472,.211,paving)
 B(-.485,0,1.921,9.106,9.79,3.57,gray)
 B(4.096,0,1.968,.136,8.889,3.637,black)
 for(let d of sides){
   B(4.217,d*4.132,1.984,.28,.741,3.715,steel)
   for(let j=0;j<18;j++)B(-4.765+j*.517,d*4.944,1.931,.062,.091,3.545,silver)
   B(.048,d*4.929,3.638,10.215,.297,.322,team)
   for(let j=0;j<4;j++)facade(1,-3.362+j*2.055,d*4.998,2.536,1.612,.916,glass,steel)
 }
 const curve=x=>Array.from({length:15},(_,j)=>[x,-5.026*Math.cos(j*pi/14),3.791+2.681*Math.sin(j*pi/14)])
 loft([-5.153,4.796].map(curve),0x236424d,gray)
 for(let i=0;i<8;i++){
   const a=curve(-5.111+i*1.42)
   for(let j=1;j<a.length;j++)T(a[j-1],a[j],.069,silver,5)
 }
 for(let j of [3,4,5,6,7,8,9,10,11])T(curve(-5.107)[j],curve(4.853)[j],.042,steel)
 B(4.767,0,3.785,.338,10.39,.401,team)
 for(let j=-3;j<=3;j++)B(4.947,j*1.154,4.434,.127,.928,.575,glass)
 D(-2.817,0,6.281,.136,2.708,steel)
 D(-2.817,0,8.958,.197,.28,red)
})
const crane=mesh(({box:B,tube:T})=>{
 B(1.11,0,8.759,10.443,1.168,.332,gold)
 B(-3.356,0,8.874,1.835,1.717,1.627,steel)
 B(-1.493,.857,8.919,1.71,1.326,1.518,gold)
 B(-1.493,1.547,9.151,1.515,.111,.792,glass)
 for(let d of sides){
   for(let z of [8.667,9.827])B(1.421,d*.541,z,9.865,.127,.124,amber)
   for(let j=0;j<10;j++)T([-3.481+j*.98,d*.525,j%2?9.84:8.83],[-2.5+j*.98,d*.525,j%2?8.83:9.84],.066,gold,5)
   T([6.079,d*.443,9.584],[5.874,0,5.63],.048,iron,5)
 }
 B(5.858,0,5.498,.525,.488,.544,steel)
})
building('port','Naval yard',27,.688,({B,T,D,facade,crate})=>{
 B(0,0,.328,13.516,13.509,.737,paving)
 B(0,0,.315,13.646,13.635,.255,team)
 for(let j=-2;j<=2;j++)for(let d of sides){
   D(6.265,j*2.998,.682,.174,.68,steel,7);D(j*2.998,6.265,.688,.184,.66,steel,7)
 }
 B(-4.31,3.565,2.184,3.737,3.466,2.948,limestone)
 B(-4.31,3.565,3.735,4.19,3.994,.32,roof)
 facade(0,-2.426,3.545,2.664,2.887,1.123,glass,steel)
 facade(1,-4.287,5.32,2.664,2.945,1.123,glass,steel)
 for(let j=0;j<3;j++){
   const x=.218+j*1.839,y=3.828-j*3.398
   B(x,y,1.477,1.567,3.688,1.522,j===1?red:team)
   for(let k=0;k<11;k++)B(x+.788,y-1.666+k*.33,1.49,.059,.061,1.432,navy)
 }
 for(let d of sides)for(let e of sides){
   B(-2.315+d*1.168,-2.081+e*1.168,4.523,.272,.273,7.774,steel)
   for(let j=0;j<3;j++){
     T([-2.315+d*1.16,-2.081+e*1.16,1+j*2.39],[-2.315-d*1.16,-2.081+e*1.16,3.39+j*2.39],.102,gray,5)
     T([-2.315+d*1.16,-2.081+e*1.16,1+j*2.39],[-2.315+d*1.16,-2.081-e*1.16,3.39+j*2.39],.106,gray,5)
   }
 }
 D(-2.315,-2.081,8.23,1.981,.362,steel)
 crate(-.23,-5.19,.721)
},{motion:p=>[part(crane,p.a+.53*Math.sin(p.phase),0,[-2.315,-2.081,0],p.a)]})
const dish=mesh(({tube:T,loft})=>{
 const ring=(x,r)=>Array.from({length:16},(_,j)=>[x-.26*r*Math.sin(j*pi/8),r*Math.cos(j*pi/8),7.569+r*Math.sin(j*pi/8)])
 loft([ring(-.932,.171),ring(-.656,1.464),ring(.201,2.452)],silver)
 loft([ring(-.812,.154),ring(-.54,1.443),ring(.254,2.456)],ivory)
 for(let j=0;j<16;j++){
   T(ring(-.934,.171)[j],ring(-.68,1.464)[j],.059,steel,5)
   T(ring(-.68,1.464)[j],ring(.201,2.452)[j],.061,gray,5)
   if(!(j%4))T(ring(.254,2.435)[j],[1.886,0,8.048],.044,iron,5)
 }
 T([1.778,0,8.021],[2.081,0,8.082],.211,team)
})
building('lab','Radar station',21.3,.721,({B,T,D,facade,stairs})=>{
 B(0,0,.114,10.04,9.931,.236,paving)
 B(-.588,-.792,2.011,7.925,7.279,3.757,limestone)
 B(-.588,-.792,3.925,8.392,7.721,.275,team)
 B(-.588,-.792,4.167,8.471,7.774,.222,steel)
 D(-.588,-.792,4.263,2.271,.467,gray)
 D(-.588,-.792,4.71,1.534,.625,iron)
 D(-.588,-.792,5.184,.601,2.439,steel)
 for(let j=0;j<4;j++)facade(1,-3.413+j*1.84,2.914,2.273,1.394,1.478,glass,steel)
 facade(0,3.428,-1.138,1.77,1.981,2.358,navy,steel)
 B(3.879,-1.138,3.21,1.367,2.761,.171,team)
 stairs(3.611,-1.138,.694,2.251)
 for(let j=0;j<3;j++)B(-3.72+j*1.733,3.86,1.103,1.424,1.358,1.696,gray)
 D(-3.729,-3.433,4.218,.086,5.142,iron)
 D(-3.729,-3.433,9.356,.16,.28,red)
},{motion:p=>[part(dish,p.a+p.phase,0,[-.588,-.792,0],p.a)]})

export const roster3d=['tank','bradley','arty','humvee','apache','jet','ship','worker','rifle','rocket','hq','home','farm','mill','airport','port','lab']
export function project3d([x,y,z],a,s=1){
 return [(x*Math.cos(a)-y*Math.sin(a))*s,((x*Math.sin(a)+y*Math.cos(a))*.5-z*Math.sqrt(.75))*s]
}
export function muzzle(k,a,g,age=Infinity,s=models[k].scale){
 const m=models[k],p=project3d(m.pivot||[0,0,0],a,s)
 const [x,y,z]=m.tip,amount=m.turret?heavy.kick(age)*(k==='humvee'?.24:k==='ship'?.4:1):0
 const t=project3d([x-amount,y,z],g,s)
 return [p[0]+t[0],p[1]+t[1]]
}
export function pose(k,a,g=a,age=Infinity,step=0,action=0,load=false,door=0){
 const phase=step*tau/(k==='apache'?48:80)
 return {a,g,kick:heavy.kick(age),step,phase,action,load,door}
}
