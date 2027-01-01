// Combat walker: an original two-legged war machine, 6.6 m tall. Bird-jointed legs on splayed feet, a low pelvis, and a
// wide armoured upper body that turns as the turret, with an arm cannon on its right and a rocket box on its left.
// Axes: +X front, +Y up, +Z right. Units = metres. The client swings parts legL and legR about the hips (y = 3.05).
registerVehicle({ id:'walker', nation:'Japan', name:'Combat walker', role:'Two-legged war machine with an arm cannon', build(K){
  const {THREE, add, box, extrude, frustum, group, paint, M, mats} = K, HP=Math.PI/2;
  const G=paint(0x848d68), G2=paint(0x666f50), TAN=paint(0xa8976f), STEEL=M(0x484c4b,{roughness:.6}), DARK=M(0x232523), GAP=M(0x141513), GLASS=M(0x2f7f93,{roughness:.3}), LAMP=mats.lamp, TEAM=mats.team;
  const put=(g,m,x,y,z,p,rx=0,ry=0,rz=0)=>{ const o=add(g,m,x,y,z,p); o.rotation.set(rx,ry,rz); return o; };
  const cy=(a,b,h,s=16)=>new THREE.CylinderGeometry(a,b,h,s);
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const rod=(a,b,r,m,p,s=8)=>{ const A=V(...a),B=V(...b),o=add(cy(r,r,A.distanceTo(B),s),m,0,0,0,p); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize()); return o; };
  // armoured limb: a tapered box from a to b in the XY plane
  const limb=(a,b,w0,w1,d,m,p)=>{ const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
    return extrude([[a[0]+nx*w0,a[1]+ny*w0],[a[0]-nx*w0,a[1]-ny*w0],[b[0]-nx*w1,b[1]-ny*w1],[b[0]+nx*w1,b[1]+ny*w1]],d,m,a[2],p,.05); };
  // ---------- pelvis ----------
  frustum([[.75,-.6],[.75,.6],[-.75,.6],[-.75,-.6]],[[.95,-.8],[.95,.8],[-.95,.8],[-.95,-.8]],2.62,3.3,G2);
  put(cy(.34,.34,2.5,18),STEEL,0,3.05,0,undefined,HP);
  add(box(.5,.5,.7),G,.86,2.85,0); add(box(.06,.16,.5),TEAM,1.12,2.9,0); add(box(.5,.44,.8),G2,-.9,2.9,0);
  put(cy(.78,.86,.24,24),STEEL,0,3.4,0);
  // ---------- legs ----------
  [-1,1].forEach(sd=>{
    const L=group(0,3.05,sd*1.18); L.userData.part=sd<0?'legL':'legR';
    put(cy(.55,.55,.56,20),G,0,0,0,L,HP); put(cy(.36,.36,.64,16),STEEL,0,0,0,L,HP); put(cy(.44,.44,.05,20),TEAM,0,0,sd*.3,L,HP);
    limb([.02,-.05,0],[.78,-1.05,0],.42,.34,.52,G,L);                                        // thigh leans forward
    limb([.2,-.0,sd*.08],[.86,-.86,sd*.08],.3,.22,.6,G2,L);
    put(cy(.38,.38,.66,18),STEEL,.8,-1.1,0,L,HP); put(cy(.25,.25,.74,14),DARK,.8,-1.1,0,L,HP);
    extrude([[1.0,-.72],[1.3,-.9],[1.34,-1.32],[1.08,-1.5]],.6,G,0,L,.05); add(box(.05,.2,.4),TEAM,1.335,-1.1,0,L); // knee guard
    limb([.78,-1.12,0],[-.42,-2.3,0],.3,.24,.46,G,L);                                        // shin runs back
    limb([.5,-1.12,0],[-.36,-1.96,0],.2,.14,.56,TAN,L);
    rod([.3,-.95,sd*.2],[-.44,-1.9,sd*.2],.085,STEEL,L); rod([.3,-.95,-sd*.2],[-.44,-1.9,-sd*.2],.085,STEEL,L);
    put(cy(.3,.3,.6,16),STEEL,-.44,-2.3,0,L,HP);
    limb([-.44,-2.3,0],[.08,-2.72,0],.24,.24,.42,G2,L);
    // foot: sole, two front toes and a heel spur
    frustum([[.62,-.46],[.62,.46],[-.5,.4],[-.5,-.4]],[[.4,-.32],[.4,.32],[-.36,.3],[-.36,-.3]],-3.05,-2.6,G,L);
    [-1,1].forEach(k=>{ const t=group(.5,-3.05,k*.27,L); t.rotation.y=-k*.14; extrude([[0,0],[.95,0],[.95,.1],[.66,.26],[0,.4]],.4,G2,0,t,.03); add(box(.2,.16,.34),STEEL,.9,.08,0,t); });
    extrude([[-.45,-3.05],[-1.0,-3.05],[-1.0,-2.93],[-.45,-2.72]],.4,G2,0,L,.03);
  });
  // ---------- upper body: turns as the turret ----------
  const T=group(0,3.5,0);
  const B0=[[1.15,-.85],[1.15,.85],[.4,1.2],[-1.25,1.15],[-1.25,-1.15],[.4,-1.2]], B1=[[1.7,-.75],[1.7,.75],[.6,1.45],[-1.5,1.35],[-1.5,-1.35],[.6,-1.45]], B2=[[.95,-.6],[.95,.6],[.3,1.1],[-1.3,1.05],[-1.3,-1.05],[.3,-1.1]];
  frustum(B0,B1,0,.72,G,T); frustum(B1,B2,.72,1.62,G,T);
  // visor slit, chin sensor, lamps
  { const s=Math.atan2(.75,.9); put(box(.1,.24,1.12),GAP,1.43,1.07,0,T,0,0,s); put(box(.1,.14,.96),GLASS,1.455,1.085,0,T,0,0,s); add(box(.3,.26,.5),DARK,1.5,.5,0,T); put(cy(.1,.1,.1,12),GLASS,1.68,.5,0,T,0,0,HP); [-.55,.55].forEach(z=>add(box(.12,.16,.22),LAMP,1.56,.55,z,T)); }
  [-1,1].forEach(sd=>{ add(box(1.3,.2,.06),TEAM,-.5,.62,sd*1.41,T);
    // shoulder yoke
    put(cy(.44,.44,.62,18),STEEL,-.1,.95,sd*1.5,T,HP);
    extrude([[-.95,.75],[-.85,1.72],[.1,1.9],[.75,1.6],[.85,1.0],[.5,.75]],.72,G2,sd*1.95,T,.07); add(box(.9,.07,.5),TEAM,-.36,1.84,sd*1.95,T).rotation.z=.18; });
  // roof: hatch, sight head, engine pack and stacks, aerials
  put(cy(.42,.46,.14,20),G2,-.1,1.68,.35,T); put(cy(.34,.38,.08,20),G,-.1,1.78,.35,T); put(cy(.22,.26,.2,16),STEEL,.2,1.7,-.45,T); add(box(.4,.34,.44),G2,.22,1.95,-.45,T); add(box(.05,.2,.3),GLASS,.43,1.96,-.45,T);
  add(box(.8,1.25,1.7),G2,-1.75,.95,0,T); [-.5,0,.5].forEach(z=>add(box(.06,.8,.34),GAP,-2.16,1.0,z,T)); [-.62,.62].forEach(z=>{ put(cy(.15,.15,.8,12),DARK,-1.85,1.85,z,T); put(cy(.19,.19,.14,12),STEEL,-1.85,2.24,z,T); });
  add(box(.5,.06,1.3),TEAM,-1.75,1.6,0,T);
  rod([-1.35,1.5,1.0],[-1.6,3.1,1.1],.035,DARK,T,6);
  // left arm: rocket box
  add(box(.5,.5,.4),STEEL,.05,.7,-2.0,T); add(box(1.5,.74,.8),G,.5,.35,-2.02,T); add(box(.06,.66,.72),DARK,1.27,.35,-2.02,T);
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)put(cy(.1,.1,.08,10),M(0xa8412c),1.3,.2+i*.3,-2.26+j*.24,T,0,0,HP);
  add(box(.9,.16,.05),TEAM,.45,.42,-2.44,T);
  // ---------- right arm: cannon ----------
  const GN=group(.1,.45,2.0,T);
  add(box(.5,.7,.46),STEEL,-.05,.2,0,GN); frustum([[1.0,-.36],[1.0,.36],[-.85,.42],[-.85,-.42]],[[.85,-.28],[.85,.28],[-.75,.34],[-.75,-.34]],-.42,.4,G,GN);
  add(box(.9,.16,.05),TEAM,-.05,.0,.42,GN); put(cy(.34,.34,.5,16),DARK,-.35,-.4,0,GN,HP);
  put(cy(.25,.28,.6,16),STEEL,1.2,0,0,GN,0,0,-HP); put(cy(.15,.17,2.2,16),STEEL,2.4,0,0,GN,0,0,-HP); put(cy(.21,.21,.6,16),G2,2.0,0,0,GN,0,0,-HP); put(cy(.23,.23,.46,14),DARK,3.55,0,0,GN,0,0,-HP);
}});
