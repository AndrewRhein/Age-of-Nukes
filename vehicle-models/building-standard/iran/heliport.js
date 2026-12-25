// Iranian heliport (ir-heliport), 4 × 4 tiles: the same plan as `heliport`. Kept: the raised round pad on steel legs with its H, the vaulted hangar
// with a helicopter rolling out, the operations block with the glazed control tower, footbridge, stair, windsock and the two fuel tanks.
// Iranian: the hangar is a brick barrel vault with hoops of turquoise tile behind a tall tiled portal whose pointed arch is the hangar mouth, over it the
// board بالگرد (helicopter); travertine operations block with deep pointed bays, merlons and a small turquoise dome; brick tower with glazed
// diamonds and a control room banded in star tile. A slim two-bladed attack helicopter with tandem cockpit and skids stands at the door.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PX=7, PZ=-7.2, PR=9.6, PY=9, PC=6.6;                          // landing pad: centre, radius, deck height, column ring
const HX0=-18, HX1=-4.2, HZ0=2.6, HZ1=17.4, HE=6.4, HR=5.2;          // hangar box, eaves, vault rise; ridge along X, door on +X end
const DZ0=4.6, DZ1=15.4, DH=6.0, HC=(HZ0+HZ1)/2;                    // clear opening of the hangar mouth
const PO={d:1,bk:.8,yb:HE+3,b:.95,aw:12.4,ah:10,rise:4.2,open:1}, PW=15.5, PH=15;   // tiled portal round it: the arch is wider and higher than the opening
const OX0=-18, OX1=-7, OZ0=-17.6, OZ1=-3.6, OE=7.2;                 // operations block under the tower
const TX=-12.6, TZ=-12.4, TW=2.3, TY=17.6, CW=3.3, CH=3.5;           // tower: centre, shaft half width, cab floor, cab half width and height
const BZ=-11.2;                                                     // footbridge from the tower to the pad, centre line
const FX0=10.4, FX1=17.4, FZ0=7.6, FZ1=17.4;                        // fuel farm bund

const W=[226,224,214], DK=[52,60,66], LT=[255,226,160], PADC=[[138,128,110],[130,120,103],[146,136,118],[124,115,99]];
const RED=[206,62,40], RW=[238,235,226], GATE=[138,156,166], SANDY=[200,176,128];
const RFH={kind:'vault',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,ax:'x',n:1,lights:3,ends:'brick',pattern:0,ov:.4};   // brick vault of the hangar
const AW=[-15.7,-12.9,-6.6].map(s=>[s,1.1]), DD=[-11,-8.8,0,3];                                    // hangar windows and staff door
const BLK={x0:OX0+.3,x1:OX1,z0:OZ0+.3,z1:OZ1}, OPS={kind:'flat',...BLK,y:OE,over:.75,p:.8,bh:.36,merlons:{w:1.4,h:1}};             // operations block and its roof
const SH={x0:TX-TW,x1:TX+TW,z0:TZ-TW,z1:TZ+TW}, CB={x0:TX-CW,x1:TX+CW,z0:TZ-CW,z1:TZ+CW,r:1.5}, WIN=[[TZ-.55,TZ+.55,OE+1.6,TY-1.6]];
let FACE;                                                           // the wall plane maker, set by kit(H)
const flip=F=>({ax:F.ax,p:F.p,sg:-1,bar:(L,a,b,w,d,q)=>FACE(F.ax,F.p-d).bar(L,a,b,w,d,q),bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// pieces shared by the states
function kit(H){
  const C=IR(H), {face}=H; FACE=face; OPS.cols=C.TRAV; OPS.merlons.cols=C.TRAV;
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  // annular sector of the pad, as one tinted piece
  const sector=(r0,r1,a0,a1,y0,y1,cx=PX,cz=PZ)=>{ const s=new THREE.Shape(),n=Math.max(2,Math.ceil((a1-a0)/.1)); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; i?s.lineTo(Math.cos(a)*r1,Math.sin(a)*r1):s.moveTo(Math.cos(a)*r1,Math.sin(a)*r1); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(Math.cos(a)*r0,Math.sin(a)*r0); } const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(cx,y0,cz); return g; };
  // ring of tiles between r0 and r1, n pieces, each its own shade
  const ring=(L,r0,r1,n,y0,y1,cols,{off=0,gap=.07,skip=()=>false}={})=>{ const rm=(r0+r1)/2; for(let i=0;i<n;i++){ if(skip(i)) continue; const a=off+i/n*2*PI; L.push([sector(r0+gap/2,r1-gap/2,a+gap/rm/2,a+2*PI/n-gap/rm/2,y0,y1+(H.R()-.5)*.03),shade(pick(cols),.25)]); } };
  // guard rail along a polyline: two rails and posts
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // yellow and black door jambs; cream moulded band in short stones
  const jamb=(F,s0,s1,y0,y1,d)=>H.hazard(F,s0,s1,y0,y1,0,d,1);
  const band=(F,s0,s1,y0,y1,d)=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/.9)); for(let i=0;i<n;i++) F.bb(L,s0+(s1-s0)*i/n+.012,s0+(s1-s0)*(i+1)/n-.012,y0,y1,0,d,shade(C.WHITEB[i%3],.06)); mesh(L); };
  // the hangar: brick vault, travertine long side with pointed windows, tiled portal at the mouth
  const VM=(()=>{ const N=40,w=HZ1-HZ0,rise=HR*.985,yy=o=>{ const t=Math.min(1,Math.abs(o)/(w/2)); return HR-rise+rise*(1-.44*t-.56*(1-Math.sqrt(Math.max(0,1-t*t)))); }, P=[...Array(N+1)].map((_,i)=>{ const o=-Math.cos(PI*i/N)*w/2; return [o,yy(o)]; }), S=[0]; for(let i=1;i<=N;i++) S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])); const l=S[N];
    return {l,map:(u,s,k)=>{ s=Math.max(0,Math.min(l,s)); let i=1; while(i<N&&S[i]<s) i++; const f=(s-S[i-1])/((S[i]-S[i-1])||1),a=P[i-1],b=P[i],q=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [u,HE+a[1]+(b[1]-a[1])*f+(b[0]-a[0])/q*k,HC+a[0]+(b[0]-a[0])*f-(b[1]-a[1])/q*k]; }}; })();
  const vaulted=(o={})=>{ C.seamroof({...RFH,...o}); [HX0-.2,HX0+3.6,HX0+7.6,HX1-2.4].filter(u=>u+1.2<(o.x1??HX1)).forEach(u=>C.tiles(VM.map,[u,u+1.2,.1,VM.l-.1],{pat:'diamond',size:1.2,k:.2,nx:1})); };
  const portal=(o={})=>{ C.iwan(face('x',HX1),HC,PW,PH,{...PO,...o}); if(!o.part&&!(o.tiled<1)){ const F=face('x',HX1+PO.d); H.hazard(F,HC-6.82,HC-6.24,0,3.4,-.05,.35,1); H.hazard(F,HC+6.24,HC+6.82,0,3.4,-.05,.35,1); } };
  const sides=(glass=1)=>{ const FZ=face('z',HZ1),hs=[...C.archholes(AW,1.9,3.5),DD]; C.archwins(FZ,AW,1.9,3.5,{glass,warm:.25}); if(glass) C.doors(FZ,-9.9,1.7,2.7,{}); else FZ.bx(DD[0],DD[1],.05,3,0,.05,m.black); C.wall(FZ,HX0,HX1,.02,.9,'base',{holes:hs}); C.wall(FZ,HX0,HX1,.9,HE,'trav',{holes:hs}); if(glass) C.frieze(FZ,HX0,HX1,HE-.72,{h:.9,d:.25}); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HE,'trav',{}); C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,HE,'trav',{}); };
  const fallen=(fn,p,r,k=.5)=>C.lay(fn,p,r).traverse(o=>{ const a=o.geometry&&o.geometry.attributes.color; if(a){ for(let i=0;i<a.array.length;i++) a.array[i]*=k; a.needsUpdate=true; } });
  // operations block: travertine, pointed bay for the crash tender, a floor of deep pointed bays over it
  const BAYD=[-9.6,-5.4], opswalls=(glass=1)=>{ const FX=face('x',OX1),FZ=face('z',OZ1),bc=(BAYD[0]+BAYD[1])/2,bw=BAYD[1]-BAYD[0],W=[[-14.4,.9]],X=[[-13.2,.9]],dr=[-12,-9.4,0,2.9]; C.solid(BLK,0,OE,m.black,-.01); C.archwins(FX,[[bc,.02]],bw,3.75,{fill:'dark',sill:0,rw:.36,rise:1.3}); C.archwins(FZ,W,1.9,2.5,{glass}); C.archwins(FX,X,1.9,2.5,{glass}); C.box(BLK,.02,.8,'base',{core:0,hx:[[...BAYD,0,3.8]],hz:[dr]}); C.box(BLK,.8,3.9,'trav',{core:0,hx:[[...BAYD,0,3.8],...C.archholes(X,1.9,2.5)],hz:[dr,...C.archholes(W,1.9,2.5)]}); C.box(BLK,3.9,OE,'trav',{core:0,hx:0,hz:0}); C.eggcrate(FX,BLK.z0,BLK.z1+.6,3.9,OE-.3,{nx:5,ny:1,d:.6,cols:C.TRAV,glass,tile:glass}); C.eggcrate(FZ,BLK.x0,BLK.x1+.6,3.9,OE-.3,{nx:4,ny:1,d:.6,cols:C.TRAV,glass,tile:glass}); };
  // brick shaft with glazed diamonds and a tall pointed window
  const shaft=(glass=1)=>{ const hs=[[TZ,OE+2]],hz=[[TX,OE+2]]; C.box(SH,OE,TY,'buff',{core:0,glaze:5,hx:C.archholes(hs,1.1,5.6),hz:C.archholes(hz,1.1,5.6)}); [[face('x',SH.x1),hs],[face('z',SH.z1),hz]].forEach(([F,P])=>C.archwins(F,P,1.1,5.6,{glass,nx:2,ny:4,warm:.3})); if(glass) C.friezering(SH,TY-1.1,{h:.9,d:.18}); };
  // the control room: star tile below and above a band of glass, cream slabs, merlons on the roof
  const cab=()=>{ [[1.0,TY-.05,.5],[.7,TY+CH-.02,.35]].forEach(([g,y,h])=>{ C.solid(CB,y,y+h,m.slab,g); C.ring({x0:CB.x0-g,x1:CB.x1+g,z0:CB.z0-g,z1:CB.z1+g,r:CB.r+g},y+h/2,{h:h-.03,d:.14,q:C.CREAM[1]}); }); C.solid(CB,TY+.4,TY+CH+1.2,m.black,-.04); C.box(CB,TY+.45,TY+1.4,'tile',{core:0,pat:'chain',size:.95,ny:1}); C.glassband(CB,TY+1.4,TY+CH,{rows:2,w:1.25,core:0,warm:.3,post:2}); C.box(CB,TY+CH+.33,TY+CH+1.5,'tile',{core:0,pat:'star',size:1.2,ny:1}); return C.flatroof({...CB,y:TY+CH+1.5,over:.3,p:.45,bh:.24,t:1.6,cols:C.TRAV,merlons:{cols:C.TRAV,w:1.1,h:.8}}).top; };
  // horizontal tank along Z built of plates, on concrete saddles
  const htank=(x,z0,z1,r,yc,q=[200,206,204])=>{ const L=[],n=18,rows=Math.round((z1-z0)/1.6),e=(z1-z0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,.22,e-.08),x+Math.sin(t)*r,yc+Math.cos(t)*r,z0+(j+.5)*e,0,0,-t),shade(j===2?SANDY:q,.16)]); } mesh(L); H.add(at(H.cy(r-.04,r-.04,z1-z0-.06,n),0,0,0,PI/2),m.black,x,yc,(z0+z1)/2);
    const C=[]; [z0,z1].forEach((zz,k)=>C.push([at(new THREE.SphereGeometry(r,14,8).scale(1,1,.35),x,yc,zz),shade(q,.1)])); [z0+1.1,z1-1.1].forEach(zz=>{ bb(C,x-r*.9,x+r*.9,0,yc-r*.55,zz-.4,zz+.4,[168,166,160]); }); [z0+(z1-z0)*.3,z0+(z1-z0)*.7].forEach(zz=>C.push([at(H.cy(r+.06,r+.06,.18,n),x,yc,zz,PI/2),[150,156,158]])); mesh(C); };
  // slim attack helicopter along +X: stepped tandem cockpit, stub wings with rockets and missiles, two blades, skids
  const heli=(x,z,turn,{spin=.35,body=[186,160,112],burnt=0,blades=1,rotor=''}={})=>{ const L=[],G=[],D=burnt?[40,38,36]:[46,50,52],B=burnt?[70,66,60]:body,d=B.map(a=>a*.86),s=q=>shade(q,.12),gl=burnt?[30,32,34]:[58,96,108];
    // body: panels over a narrow core, cheek fairings
    bb(L,-2.3,2.5,.8,2.25,-.6,.6,s(d)); for(let i=0;i<4;i++) for(let j=0;j<2;j++) [-1,1].forEach(o=>bb(L,-2.25+i*1.2+.03,-1.08+i*1.2,.86+j*.7,1.52+j*.7,o>0?.6:-.68,o>0?.68:-.6,s(B)));
    [-1,1].forEach(o=>{ for(let i=0;i<4;i++) bb(L,-.8+i*1.05+.02,.24+i*1.05,.72+(i===3?.12:0),1.5,o>0?.62:-1.08,o>0?1.08:-.62,s(i%2?B:d)); L.push([bg([3.35,1.12,o*.8],[4.0,1.2,o*.45],.38,.2,8),s(d)]); });
    L.push([bg([-2.2,1.6,0],[-3.4,1.75,0],.82,.55,10),s(B)]); for(let i=0;i<4;i++) L.push([bg([-3.4-i*1.45,1.75+i*.1,0],[-4.83-i*1.45,1.85+i*.1,0],.55-i*.08,.48-i*.08,10),s(i%2?d:B)]);
    // nose with the sensor turret, stepped cockpit: gunner low in front, pilot behind
    bb(L,2.5,3.9,.85,1.75,-.52,.52,s(B)); L.push([bg([3.9,1.3,0],[4.55,1.2,0],.46,.3,10),s(d)]); L.push([at(H.cy(.26,.26,.7,10),4.5,1.02,0,PI/2),D]); [[2.05,3.3,2.05,-.5],[.75,1.95,2.72,-.42]].forEach(([a,b,y,r],k)=>{ bb(G,a,b-.25,1.7+k*.5,y+.35,-.5,.5,gl); G.push([at(GEO(.8,.1,.96),b+.05,y+.06,0,0,0,r-.35),burnt?gl:[74,116,126]]); bb(L,a-.06,a+.08,1.7+k*.5,y+.42,-.54,.54,s(d)); bb(L,a,b-.2,y+.33,y+.4,-.12,.12,s(d)); });
    // engines on the shoulders, mast
    bb(L,-2.0,.7,2.25,2.95,-.5,.5,s(d)); [-1,1].forEach(o=>{ L.push([bg([-1.9,2.42,o*.86],[.35,2.42,o*.86],.4,.42,10),s(B)],[bg([-2.7,2.55,o*1.0],[-1.9,2.42,o*.86],.3,.36,8),D],[bg([.35,2.42,o*.86],[.5,2.42,o*.86],.3,.3,8),D]); });
    L.push([bg([.1,2.9,0],[.1,3.6,0],.2,.16,8),D]); L.push([at(H.cy(.42,.42,.2,10),.1,3.66,0),D]); L.push([bg([.1,3.7,0],[.1,4.0,0],.12,.12,6),D]); if(!burnt) [[-3.6,.62],[-6.2,.46],[1.2,1.1],[-1.0,1.1]].forEach(([q,r])=>[-1,1].forEach(o=>bb(L,q-.5,q+.5,1.25,1.95,o>0?r*.9:-r*1.02,o>0?r*1.02:-r*.9,[128,92,58])));
    // stub wings: rocket pod outside, four missiles inside
    [-1,1].forEach(o=>{ bb(L,-.45,.75,1.42,1.62,o>0?.6:-2.5,o>0?2.5:-.6,s(B)); if(burnt) return; L.push([bg([-.9,1.05,o*2.2],[1.05,1.05,o*2.2],.27,.27,10),s([150,142,108])],[bg([1.05,1.05,o*2.2],[1.12,1.05,o*2.2],.22,.22,10),D]); [[0,1.22],[.36,1.22],[0,.9],[.36,.9]].forEach(([q,y])=>L.push([bg([-.7,y,o*(1.36+q)],[.75,y,o*(1.36+q)],.11,.11,6),D],[bg([.75,y,o*(1.36+q)],[.92,y,o*(1.36+q)],.11,.04,6),[206,190,120]])); });
    // tail: fin, stabilator, rotor on the left side, wheels, gun
    L.push([at(GEO(1.0,2.5,.18),-9.35,3.0,0,0,0,-.3),s(B)]); L.push([at(GEO(.8,.1,3.0),-9.1,1.55,0),s(d)]); if(blades) for(let k=0;k<4;k++) L.push([at(GEO(.16,1.4,.08),-9.6+Math.sin(k*PI/2+.5)*.68,3.7+Math.cos(k*PI/2+.5)*.68,-.3,0,0,-(k*PI/2+.5)),D]);
    [-1,1].forEach(o=>L.push([bg([-1.9,.1,o*1.25],[2.5,.1,o*1.25],.1,.1,6),D],[bg([2.5,.1,o*1.25],[3.0,.35,o*1.25],.1,.08,6),D],[bg([1.6,.1,o*1.25],[1.5,.95,o*.5],.08,.08,5),D],[bg([-1.1,.1,o*1.25],[-1.0,.95,o*.5],.08,.08,5),D])); L.push([bg([-8.9,.7,0],[-8.6,1.7,0],.06,.06,5),D]); L.push([bg([2.7,.6,0],[4.3,.52,0],.06,.05,5),D]); bb(L,2.5,3.1,.42,.85,-.16,.16,D);
    if(!burnt) bb(L,-4.9,-4.5,1.4,2.3,-.5,.5,[196,176,128]);
    // the main rotor blades are their own mesh on a hub group, so the standing building can turn them
    const RB=[]; if(blades) for(let k=0;k<2;k++){ const a=spin+k/2*2*PI,len=burnt?3.2:6.9,g=GEO(len,.09,.74); g.translate(len/2+.4,0,0); g.rotateZ(burnt?-.25:-.025); g.rotateY(a); RB.push([g,k%2?[56,60,62]:[64,68,70]]); if(!burnt){ const t=GEO(.45,.1,.55); t.translate(len+.1,0,0); t.rotateZ(-.025); t.rotateY(a); RB.push([t,[214,170,60]]); } }
    const g=H.group(x,0,z), bd=H.mesh(L), q=H.mesh(G,m.pane); g.rotation.y=turn; g.scale.setScalar(1.13); g.add(bd); g.add(q);
    if(RB.length){ const h=H.group(.1,3.72,0,g); if(rotor) h.name=rotor; h.add(H.mesh(RB)); } return g; };
  // the round pad deck: tiles, markings, fascia; full says whether it is finished
  const deck=(y,{marks=1,full=1,part=1}={})=>{ const L=[],K=[];
    c8(L,PX,y-.25,PZ,1.55,.3,shade(PADC[0],.1),16); const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,y-.25,y+.05,PADC,{off:k*.17,skip:i=>i/n>part}); }
    H.add(H.cy(PR-.4,PR-.4,.5,48),m.black,PX,y-.55,PZ);
    ring(K,PR-.4,PR,40,y-1.05,y+.2,[RW],{gap:.04,skip:i=>i/40>part||i%2}); ring(K,PR-.4,PR,40,y-1.05,y+.2,C.TURQ,{gap:.04,skip:i=>i/40>part||!(i%2)}); mesh(L); mesh(K);
    if(marks){ const M=[];
      // white H turned to read upright from the game camera
      const rot=(w,l,a,b)=>{ const g=GEO(w,.06,l); g.rotateY(PI/4); g.translate(PX+(a+b)/Math.SQRT2,y+.1,PZ+(b-a)/Math.SQRT2); return g; };
      [-1.9,1.9].forEach(o=>M.push([rot(1.1,6.2,o,0),[242,242,236]])); M.push([rot(2.8,1.0,0,0),[242,242,236]]);
      const T=[]; ring(T,5.5,6.1,28,y+.04,y+.1,[[226,176,40],[234,184,46]],{gap:.12}); ring(T,8.55,8.9,36,y+.04,y+.1,[[238,238,232]],{gap:.5}); mesh(T); mesh(M); } };
  return {C,jamb,band,vaulted,portal,sides,fallen,opswalls,shaft,cab,sector,ring,rail,htank,heli,deck};
}

registerBuilding({ id:'ir-heliport', name:'Iranian Heliport', role:'Builds and services helicopters · 4 × 4 tiles', dist:92, ty:8, seed:84,
// the helicopter at the hangar door idles: its two-blade main rotor turns, half a turn repeats the pose
anim:{ frames:8, fps:8, run(root,t){ const r=root.getObjectByName('rotor'); if(r) r.rotation.y-=Math.PI*t; } },

build(H){
  const {skin,CONC,THREE,add,extrude,root,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,vault,pipe,YEL,RED,BLU,c8,drum,tufts,lattice}=H;
  const {C,jamb,vaulted,portal,sides,opswalls,shaft,cab,ring,rail,htank,heli,deck}=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};

  // ---------- landing pad: deck on a ring of steel columns, radial girders, net, lights ----------
  { const L=[],S=[];
    for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(W,.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.62,.5,shade(W,.08),12);
      const b=(i+1.5)/8*2*PI,x2=PX+Math.cos(b)*PC,z2=PZ+Math.sin(b)*PC; S.push([bg([x,.6,z],[x2,PY*.5,z2],.14,.14,6),STEEL[1]],[bg([x,PY*.5,z],[x2,.6,z2],.14,.14,6),STEEL[1]]); }
    // ring girder and radial cantilevers under the deck
    ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03});
    for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); S.push([bg([PX+Math.cos(a)*PC,PY-1.5,PZ+Math.sin(a)*PC],[PX+Math.cos(a)*(PR-.5),PY-.9,PZ+Math.sin(a)*(PR-.5)],.12,.12,4),STEEL[1]]); }
    mesh(S,m.beam); deck(PY);
    // safety net round the edge: dark mesh on outriggers, yellow lip
    ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68],[66,72,76]],{gap:.06}); ring(L,PR+1.18,PR+1.36,40,PY-.42,PY-.1,[YEL,[214,160,38]],{gap:.03});
    for(let i=0;i<20;i++){ const a=i/20*2*PI; L.push([bg([PX+Math.cos(a)*(PR-.1),PY-.9,PZ+Math.sin(a)*(PR-.1)],[PX+Math.cos(a)*(PR+1.3),PY-.36,PZ+Math.sin(a)*(PR+1.3)],.07,.07,4),DK]); }
    mesh(L);
    // perimeter lights: green inset lights, amber floodlights on four short masts
    { const G=[],Q=[]; for(let i=0;i<16;i++){ const a=(i+.25)/16*2*PI; bb(G,PX+Math.cos(a)*(PR-.2)-.17,PX+Math.cos(a)*(PR-.2)+.17,PY+.15,PY+.38,PZ+Math.sin(a)*(PR-.2)-.17,PZ+Math.sin(a)*(PR-.2)+.17,[110,236,130]); }
      [.35,2.0,3.6,5.2].forEach(a=>{ const x=PX+Math.cos(a)*(PR+.6),z=PZ+Math.sin(a)*(PR+.6); Q.push([bg([x,PY-.4,z],[x,PY+1.6,z],.07,.07,6),DK]); bb(Q,x-.3,x+.3,PY+1.5,PY+1.85,z-.3,z+.3,DK); }); mesh(G,m.sign); mesh(Q); [.35,2.0,3.6,5.2].forEach(a=>{ const x=PX+Math.cos(a)*(PR+.6),z=PZ+Math.sin(a)*(PR+.6); add(new THREE.BoxGeometry(.5,.12,.5),m.lamp,x,PY+1.45,z); }); }
    // windsock on the back-right rim: striped sock streaming off a white mast
    { const a=-1.15,x=PX+Math.cos(a)*(PR+.5),z=PZ+Math.sin(a)*(PR+.5),L2=[]; for(let k=0;k<6;k++) L2.push([bg([x,PY-.4+k*.94,z],[x,PY-.4+(k+1)*.94,z],.12,.11,8),k%2?RED:RW]); L2.push([bg([x,PY+5.0,z],[x-.2,PY+5.0,z+.9],.06,.06,6),DK]); for(let k=0;k<5;k++){ const t0=k/5,t1=(k+1)/5,r=t=>.62-t*.34,p=t=>[x-.25-t*3.6,PY+5.0-t*.8,z+.9+t*.9]; L2.push([bg(p(t0),p(t1),r(t0),r(t1),12),k%2?[240,240,234]:[206,50,36]]); } mesh(L2); }
    // access stair landing at the footbridge: hatch and step on the deck edge
  }


  // ---------- stair from the pad's front edge to the ground: two flights and a landing ----------
  { const L=[],T=[],xa=8.6,xb=14.4,ym=4.6,ZA=[4.0,5.1],ZB=[5.3,6.4],G=[150,154,156];
    const flight=(x0,y0,x1,y1,z0,z1)=>{ const n=Math.round(Math.abs(y1-y0)/.26); for(let i=0;i<n;i++){ const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t; bb(T,x-.2,x+.2,y-.06,y+.05,z0+.08,z1-.08,shade(G,.15)); } [z0,z1].forEach(z=>L.push([bg([x0,y0-.2,z],[x1,y1-.2,z],.1,.1,4),STEEL[1]])); const zr=z1+.02; L.push([bg([x0,y0+1.05,zr],[x1,y1+1.05,zr],.05,.05,4),YEL]); for(let k=0;k<=4;k++){ const t=k/4; L.push([bg([x0+(x1-x0)*t,y0+(y1-y0)*t,zr],[x0+(x1-x0)*t,y0+(y1-y0)*t+1.05,zr],.05,.05,4),YEL]); } };
    bb(L,5.6,xa,PY-.32,PY-.02,2.2,5.2,G); flight(xa,PY,xb,ym,ZA[0],ZA[1]); bb(L,xb,xb+1.7,ym-.3,ym,3.9,6.5,G); flight(xb,ym,xa,.05,ZB[0],ZB[1]);
    rail(L,[[xb+1.7,3.9],[xb+1.7,6.5]],ym); [[xb+1.5,4.1],[xb+1.5,6.3],[xb+.2,6.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,ym-.3,z-.12,z+.12,STEEL[1])); bb(L,5.8,6.1,0,PY-.3,4.8,5.1,STEEL[1]); bb(L,xa-.6,xa+.6,0,.1,ZB[0],ZB[1],[170,168,162]);
    mesh(L); mesh(T); }
  // ---------- operations block: two storeys, flat roof, ribbon windows ----------
  { const FX=face('x',OX1), FZ=face('z',OZ1);
    opswalls(); const y=C.seamroof(OPS).top;
    // crash tender bay with roller shutter facing the pad
    shutter(FX,-9.5,-5.5,.1,2.5,RED); jamb(FX,-10.15,-9.65,0,2.6,.42); jamb(FX,-5.35,-4.85,0,2.6,.42); C.doors(FZ,-10.7,1.7,2.7); C.brow(FZ,-12.2,-9.2,3.05,{d:1.1});
    C.dome(-9.9,-6.6,y,2.35,{drum:1,wins:0}); C.evapcoolers(-15.6,-6.6,y,{n:2,k:1.4}); C.watertanks(-8.6,-14.6,y,{n:2,k:1.2}); C.evapcoolers(-16.4,-14.6,y,{n:2,k:1.3}); }

  // ---------- control tower: stone shaft, glazed cab between white slabs, antenna mast ----------
  { const x1=TX+TW,z0=TZ-TW,z1=TZ+TW, FX=face('x',x1), FZ=face('z',z1); shaft(); 
    const y=cab(), c0=CB.x0,c1=CB.x1,d0=CB.z0,d1=CB.z1, R=[]; { const o={x0:c0-.8,x1:c1+.8,z0:d0-.8,z1:d1+.8,r:2.2}, S=C.segs(o,0,1.4); [.55,1.05].forEach(h=>C.strip(R,S,TY+.45+h-.04,TY+.45+h+.04,-.04,.04,[206,212,214],{v:0,gap:0})); S.forEach(s=>bb(R,s.a[0]-.04,s.a[0]+.04,TY+.4,TY+1.5,s.a[1]-.04,s.a[1]+.04,[206,212,214])); mesh(R); }
    // roof: small radar on a pedestal, whips, met mast with the team band
    const A=[]; bb(A,TX-.9,TX+.9,y,y+.8,TZ-.9,TZ+.9,C.WHITEB[1]); A.push([bg([TX,y+.8,TZ],[TX,y+1.4,TZ],.18,.18,8),DK]); bb(A,TX-1.9,TX+1.9,y+1.4,y+1.75,TZ-.25,TZ+.25,[214,218,216]);
    A.push([bg([c0+.9,y,d0+.9],[c0+.9,y+6.2,d0+.9],.12,.07,6),W]); [[c1-1.1,d0+1.1,3.4],[c0+1.1,d1-1.1,2.6]].forEach(([x,z,h])=>A.push([bg([x,y,z],[x,y+h,z],.05,.03,4),DK])); bb(A,c0+.4,c0+1.4,y+3.4,y+3.55,d0+.85,d0+.95,DK); mesh(A); add(cy(.16,.16,.9,8),m.team,c0+.9,y+4.2,d0+.9); add(new THREE.SphereGeometry(.22,8,6),m.lamp,c0+.9,y+6.3,d0+.9);
    // caged ladder up the sunlit face of the shaft
    const Lg=[]; for(let yy=OE+.8;yy<TY-.2;yy+=.55) FX.bb(Lg,z0+.3,z0+1.0,yy,yy+.08,.3,.42,DK); [z0+.25,z0+1.0].forEach(s=>FX.bb(Lg,s,s+.08,OE+.6,TY,.28,.44,DK)); mesh(Lg); }

  // ---------- footbridge from the tower to the pad edge ----------
  { const xa=TX+TW, xb=PX-Math.sqrt(PR*PR-(BZ-PZ)**2)+.3, y=PY-.2, L=[];
    bx(xa,xb,y-.6,y,BZ-1.1,BZ+1.1,m.steel); for(let x=xa+.1;x<xb-.6;x+=1.25) bb(L,x,x+1.15,y,y+.1,BZ-1.0,BZ+1.0,shade([150,154,156],.2)); rail(L,[[xa,BZ+1.05],[xb,BZ+1.05]],y+.1); rail(L,[[xa,BZ-1.05],[xb,BZ-1.05]],y+.1);
    [xa+5.5].forEach(x=>{ bb(L,x-.25,x+.25,OE+.8,y-.6,BZ-.25,BZ+.25,STEEL[1]); }); mesh(L); }

  // ---------- hangar: curved roof, door end facing the pad side, helicopter rolling out ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), IN=HX1-8.5;
    block(HX0+.05,IN,HZ0+.05,HZ1-.05,0,HE,m.slab); { const s=new THREE.Shape(); s.moveTo(-(HZ1-HZ0)/2+.2,HE-.1); for(let i=1;i<12;i++){ const o=-1+i/6; s.lineTo(o*(HZ1-HZ0)/2*.94,HE+HR*.93*(1-.44*Math.abs(o)-.56*(1-Math.sqrt(1-o*o)))); } s.lineTo((HZ1-HZ0)/2-.2,HE-.1); const g=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false}); g.rotateY(-PI/2); g.translate(IN,0,HC); add(g,m.slab); }
    vaulted(); sides(); portal({team:1,merlons:1}); bx(IN,IN+.12,.1,HE+1.6,HZ0+.4,HZ1-.4,m.inW);
    bx(IN,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); bx(IN,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); bx(IN,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW);
    { const Q=[]; [IN+2,IN+5.5].forEach(x=>bb(Q,x-.2,x+.2,HE+2.2,HE+2.4,DZ0+1,DZ1-1,[255,236,190])); mesh(Q,m.sign); }
    const L=[],Q=[]; [-9.9].forEach(s=>{ FZ.bb(L,s-1.3,s+1.3,0,.2,0,1.1,C.TRAV[1]); FZ.bb(L,s-.35,s+.35,3.6,3.85,0,.85,DK); FZ.bb(Q,s-.28,s+.28,3.5,3.6,.1,.8,LT); }); C.teamline(FZ,HX0+.3,HX1-.3,.75,{d:.4});
    // name board over the arch
    C.hsign(face('x',HX1+PO.d+.1),HC,11.95,'بالگرد',{size:1.72,pad:.42});
    mesh(L); mesh(Q,m.sign);
    // apron slab and lead-in line, helicopter half out of the door
    const A=[]; for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(A,HX1+i*2.3+.05,HX1+(i+1)*2.3-.05,0,.12,DZ0-.6+j*(DZ1-DZ0+1.2)/4+.05,DZ0-.6+(j+1)*(DZ1-DZ0+1.2)/4-.05,shade(pick(C.SAND).map(v=>v*.86),.12)); bb(A,HX1-8,HX1+11.4,.12,.17,HC-.15,HC+.15,YEL); mesh(A);
    heli(HX1+4.6,HC,0,{spin:.9,rotor:'rotor'}); }

  // ---------- fuel farm: two tanks in a low bund, pump skid, hose reel ----------
  { const L=[]; for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(pick(C.SAND).map(v=>v*.86),.12)); for(let i=0;i<4;i++){ bb(L,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.SAND).map(v=>v*.86),.12)); bb(L,FX0,FX0+.4,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.SAND).map(v=>v*.86),.12)); } for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ0,FZ0+.4,shade(pick(C.SAND).map(v=>v*.86),.12)); bb(L,FX0+.4,FX1-.4,0,.1,FZ0+.4,FZ1-.4,[150,148,142]); mesh(L);
    htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); htank(15.6,FZ0+1.0,FZ1-1.0,1.35,2.2);
    const P=[]; bb(P,FX0+.6,FX0+2.2,.1,1.4,FZ0-2.6,FZ0-.4,[196,62,44]); bb(P,FX0+.5,FX0+2.3,1.4,1.6,FZ0-2.7,FZ0-.3,DK); c8(P,FX0+1.4,1.6,FZ0-1.5,.5,.5,[60,64,66]); pipe(P,[[FX0+1.4,1.0,FZ0-.4],[FX0+1.4,1.0,FZ0+1.2],[12.6,1.0,FZ0+1.2]],.12,[176,182,186]);
    P.push([at(cy(.7,.7,.5,14),FX0+3.6,1.0,FZ0-1.5,PI/2),[196,62,44]],[at(cy(.45,.45,.56,12),FX0+3.6,1.0,FZ0-1.5,PI/2),[30,28,27]]); bb(P,FX0+3.1,FX0+4.1,0,.55,FZ0-1.8,FZ0-1.2,DK);
    // catwalk over the tanks with a yellow rail and a ladder
    bb(P,12.2,16.0,3.75,3.9,FZ0+3,FZ0+4.4,[150,154,156]); rail(P,[[12.2,FZ0+4.4],[16.0,FZ0+4.4]],3.9); for(let yy=.4;yy<3.8;yy+=.5) bb(P,16.9,17.0,yy,yy+.08,FZ0+3.2,FZ0+4.2,DK); [FZ0+3.2,FZ0+4.2].forEach(z=>bb(P,16.9,17.0,0,4.6,z-.04,z+.04,DK));
    mesh(P); }

  // ---------- small things the base uses: drums, tow bar, ground power unit ----------
  { const P=[]; [[-1.6,1.2,BLU],[-.4,1.6,RED],[-1.2,-.2,BLU]].forEach(q=>drum(P,...q)); bb(P,6.2,8.4,.1,1.4,16.0,17.4,[214,170,44]); bb(P,6.3,8.3,1.4,1.55,16.1,17.3,DK); H.wheels(P,[[6.7,16.0],[7.9,16.0],[6.7,17.4],[7.9,17.4]],.3,.2); mesh(P); }
  tufts([[-18,1.6],[17.8,5.4],[9.4,17.6],[-3,17.8],[17.6,-17],[-6,-17.8]]);
},

// 1: pad footings and the first columns, hangar and ops slabs, steel on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,c8,PRIMER,YEL,PI}=H, {C}=kit(H);
  const L=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; bb(L,x-1,x+1,0,.45,z-1,z+1,[170,168,162]); if(i<5) c8(L,x,.45,z,.5,i<3?1.3:.6,shade(PRIMER[0],.15),12); }
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); C.wall(face('z',HZ1),HX0,HX1,.02,.9,'base',{}); C.wall(face('z',HZ1),HX0,HX1,.9,1.5,'buff',{cols:C.RAW}); [[HC-PW/2,HC-6.2],[HC+6.2,HC+PW/2]].forEach(([a,b])=>{ block(HX1-.6,HX1+PO.d-.05,a+.05,b-.05,0,2.3,m.black); C.wall(face('x',HX1+PO.d),a,b,.02,2.4,'buff',{cols:C.RAW}); C.wall(face('z',b),HX1-.6,HX1+PO.d,.02,2.4,'buff',{cols:C.RAW}); }); block(HX0+.2,HX1-.2,HZ1-.6,HZ1-.05,.4,1.4,m.slab); block(OX0,OX1,OZ0,OZ1,0,.45,m.slab);
  C.cframe({x0:OX0+.5,x1:OX1-.4,z0:OZ0+.5,z1:OZ1-.4},[3.6],{y0:.45,nx:3,nz:3,upto:.5}); block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,1.6,m.slab);
  for(let k=0;k<5;k++) bb(L,-1,7.6,.1+k*.34,.42+k*.34,10+(k%2)*.3,10.6+(k%2)*.3,shade(PRIMER[k%3],.25)); for(let i=0;i<3;i++) { for(let k=0;k<2;k++) for(let j=0;j<2;j++) bb(L,-1.6+i*1.4,-.35+i*1.4,.05+k*.6,.6+k*.6,13.2+j*1.4,14.5+j*1.4,shade(H.pick(i===2?C.TURQ:C.RAW),.12)); };
  for(let i=0;i<6;i++) bb(L,HX1+1,HX1+5,.1+(i>>1)*.3,.38+(i>>1)*.3,6+(i%2)*1.6,7.4+(i%2)*1.6,shade(H.pick(C.BETON),.1)); 
  [[HX0+.3,HZ0+.3],[HX1-.3,HZ0+.3],[HX0+.3,HZ1-.3],[HX1-.3,HZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.45,1.8,z-.12,z+.12,YEL)); mesh(L);
  { const B=[]; bb(B,FX0,FX1,0,.3,FZ0,FZ1,[170,168,162]); [[FZ0+1.1],[FZ1-1.1]].forEach(([z])=>[12.6,15.6].forEach(x=>bb(B,x-1.2,x+1.2,.3,.8,z-.4,z+.4,[168,166,160]))); mesh(B); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 2: columns up with the ring girder and radial steel, hangar ribs, ops frame and tower core rising
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,PRIMER,STEEL,PI,THREE}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {ring,C,portal}=kit(H), CC=C.BETON;
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(PRIMER[0],.12),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,PRIMER,{gap:.03}); for(let i=0;i<16;i++){ if(i>10) continue; const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),shade(PRIMER[1],.1)]); }
  // first deck plates laid over the girders
  { const L=[]; ring(L,1.6,PC+.4,14,PY-.6,PY-.45,[[160,158,152],[150,148,144]],{skip:i=>i>6}); mesh(L); }
  mesh(S);
  // hangar: slab, plinth and curved roof ribs
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); C.wall(face('z',HZ1),HX0,HX1,.02,.9,'base',{}); C.wall(face('z',HZ1),HX0,HX1,.9,3.0,'buff',{cols:C.RAW}); block(HX0+.6,HX1-.6,HZ1-.6,HZ1-.05,.4,2.9,m.slab); const R=[]; for(let x=HX0+.4;x<=HX1-.3;x+=3.25) [HZ0+.3,HZ1-.3].forEach(z=>bb(R,x-.3,x+.3,.4,HE,z-.3,z+.3,shade(CC[0],.12))); [HZ0+.3,HZ1-.3].forEach(z=>bb(R,HX0+.1,HX1-.1,HE-.5,HE-.02,z-.3,z+.3,shade(CC[1],.1))); mesh(R); C.roofframe({...RFH,part:.4}); portal({part:'frame'});
  // ops frame and its roof timbers, tower core to half height with scaffold
  block(OX0,OX1,OZ0,OZ1,0,.45,m.slab); C.cframe({x0:OX0+.5,x1:OX1-.4,z0:OZ0+.5,z1:OZ1-.4},[3.9,OE],{y0:.45,nx:3,nz:3});
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,12.4,m.slab); C.wall(face('x',TX+TW),TZ-TW,TZ+TW,OE+.2,12.3,'buff',{cols:C.RAW}); C.wall(face('z',TZ+TW),TX-TW,TX+TW,OE+.2,12.3,'buff',{cols:C.RAW}); { const L=[]; bb(L,TX-TW-.15,TX+TW+.15,12.3,14.0,TZ-TW-.15,TZ+TW+.15,[222,160,38]); for(let i=0;i<4;i++) bb(L,TX-TW+.2+i*1.3,TX-TW+.34+i*1.3,12.3,14.1,TZ+TW+.1,TZ+TW+.25,[60,60,60]); mesh(L); } scaffold(face('z',TZ+TW),TX-TW-.4,TX+TW+.4,12.4,.3);
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 3: deck laid and lit, net half on; hangar clad but door end open; tower cab frame only
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,STEEL,vault,flat,trim,glaze,posts,PI,THREE,add}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {C,vaulted,portal,sides,opswalls,shaft,ring,deck,rail,htank}=kit(H);
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(W,.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.62,.5,shade(W,.08),12); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03}); for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); } mesh(S,m.beam);
  deck(PY,{marks:0,part:.72}); { const L=[]; ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68]],{skip:i=>i>16}); mesh(L); }
  // hangar clad, door end still open frame
  block(HX0,HX1-6,HZ0,HZ1,0,HE,m.slab); vaulted({x1:HX1-5,lights:2}); C.roofframe({...RFH,x0:HX1-5,part:.35}); H.bx(HX1-6,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); H.bx(HX1-6,HX1-.3,0,HE,HZ0+.02,HZ0+.35,m.inW); H.bx(HX1-6,HX1-.3,0,HE,HZ1-.35,HZ1-.02,m.inW);
  sides(0); portal({tiled:.5});
  scaffold(face('x',HX1+PO.d),HC+6.3,HC+PW/2,PH-1.5,.3); scaffold(face('x',HX1+PO.d),HC-PW/2,HC-6.3,PH-1.5,.3);
  // ops block closed, tower shaft finished, cab still a steel cage
  opswalls(); C.seamroof({...OPS,merlons:0}); C.dome(-9.9,-6.6,OE+.14,2.35,{drum:1,wins:0,part:'frame',share:.4}); shaft(0);
  H.bx(TX-CW-.9,TX+CW+.9,TY,TY+.4,TZ-CW-.9,TZ+CW+.9,m.slab); 
  { const L=[]; [[TX-CW,TZ-CW],[TX+CW,TZ-CW],[TX-CW,TZ+CW],[TX+CW,TZ+CW]].forEach(([x,z])=>bb(L,x-.25,x+.25,TY+.4,TY+CH+.1,z-.25,z+.25,C.BETON[1])); C.roofframe({kind:'flat',...CB,r:0,y:TY+CH+.2,over:.5,part:.55}); mesh(L); }
  { const B=[]; for(let i=0;i<3;i++) bb(B,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(H.pick(C.SAND).map(v=>v*.86),.12)); for(let i=0;i<4;i++) bb(B,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(H.pick(C.SAND).map(v=>v*.86),.12)); bb(B,FX0,FX1,0,.12,FZ0,FZ1,[150,148,142]); [FZ0+1.1,FZ1-1.1].forEach(z=>bb(B,14.4,16.8,.1,.8,z-.4,z+.4,[168,166,160])); mesh(B); htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 1: hit hard: deck broken and tipped, columns buckled, hangar roof gone, cab blown out
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI}=H, {C,ring,heli,portal,fallen}=kit(H), yb={kind:'trav'}, BB=C.soot(C.BETON), BS=C.soot(C.JER), HP={cols:C.HEAP};
  scorch(-18,17.6,-17.6,17.4);
  // pad: five columns still up, the deck slab split and dropped on one side
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC,up=[1,1,.45,1,.3,1,1,.6][i]; c8(S,x,0,z,.5,(PY-1.1)*up,shade([84,80,76],.15),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[110,106,100]); } mesh(S);
  { const L=[],D=[]; const tilt=(g)=>{ g.translate(-PX,-PY,-PZ); g.rotateX(.16); g.rotateZ(-.12); g.translate(PX,PY-1.6,PZ); return g; };
    const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,PY-.25,PY+.05,[[90,86,82],[74,70,66],[104,100,96]],{off:k*.17,skip:i=>{ const a=i/n; return (a>.18&&a<.42)||H.R()<.12; }}); }
    L.forEach(e=>tilt(e[0])); mesh(L); ring(D,PR-.4,PR,40,PY-1.05,PY+.2,[RW],{skip:i=>(i>9&&i<22)||H.R()<.2}); D.forEach((e,i)=>{ e[1]=shade(RW.map(v=>v*(i%3?.6:.46)),.2); tilt(e[0]); }); mesh(D); }
  rubble(PX-7,PX+8,PZ-6,PZ+8,2.6,90,{ember:.08});
  // ops block and tower: walls ragged, tower shaft snapped, cab gone
  block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); C.brokenwall(face('x',OX1),OZ0,OZ1,s=>s<-12?6.4:3.6,{kind:'trav'}); C.archwins(face('z',OZ1),[[-14.4,.9]],1.9,2.5,{glass:0,burnt:1}); C.brokenwall(face('z',OZ1),OX0,OX1,s=>5.8-Math.abs(s+13)*.4,{kind:'trav',holes:[[-12,-9.4,0,3],...C.archholes([[-14.4,.9]],1.9,2.5)]}); C.brokenwall(face('x',OX0+.5),OZ0,OZ1,()=>6.6,yb); C.brokenwall(face('z',OZ0+.5),OX0,OX1,()=>6.8,yb); C.brokenroof({...OPS,merlons:0,over:.3,y:5.9,keep:.45,drop:5,band:0}); C.dome(-9.9,-6.6,5.7,2.35,{drum:1,part:'broken'});
  block(TX-TW+.5,TX+TW-.5,TZ-TW+.5,TZ+TW-.5,0,TY-9,m.dark); broken(face('x',TX+TW),TZ-TW,TZ+TW,s=>TY-4.8-(s-TZ+TW)*1.1,{w:1.5,cols:BS}); broken(face('z',TZ+TW),TX-TW,TX+TW,s=>TY-5.2-(TX+TW-s)*.6,{w:1.5,cols:BS}); broken(face('x',TX-TW+.5),TZ-TW,TZ+TW,s=>TY-7,{w:1.5}); broken(face('z',TZ-TW+.5),TX-TW,TX+TW,s=>TY-6-(s-TX)*.8,{w:1.5}); C.teamline(face('x',TX+TW),TZ-TW,TZ+TW-1.2,TY-7.5,{d:.3});
  // hangar: vault gone, ribs bent, end walls ragged
  block(HX0,HX1,HZ0,HZ1,0,.4,m.deck); C.archwins(face('z',HZ1),AW.slice(0,2),1.9,3.5,{glass:0,burnt:1}); C.brokenwall(face('z',HZ1),HX0,HX1,s=>s<-11?6:4.6-Math.abs(s+11)*.25,{kind:'trav',holes:C.archholes(AW.slice(0,2),1.9,3.5)}); C.cframe({x0:HX0+.4,x1:HX1-.6,z0:HZ0+.4,z1:HZ1-.4},[HE],{y0:.4,nx:3,nz:1,w:.6,upto:.98,slabs:0,props:0}); { const L=[]; [HZ0+.4,HZ1-.4].forEach(z=>bb(L,HX0+.2,HX1-2,HE-.6,HE,z-.3,z+.3,shade(BB[1],.1))); mesh(L); } C.brokenroof({...RFH,x1:HX1-2.4}); portal({part:'broken',yb:7}); C.sherds(HX1+1,HX1+5,HZ0,HZ1,50,{h:.5,k:1.3}); broken(face('x',HX0+.5),HZ0,HZ1,s=>HE+2-Math.abs(s-HC)*.4); broken(face('z',HZ0+.5),HX0,HX1,()=>5.6);
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,2.6,110,{ember:.1,...HP}); rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,2.4,80,{ember:.08,...HP});
  // the control room lies on its side under the pad edge
  fallen(()=>{ const o={x0:-2.9,x1:2.9,z0:-2.9,z1:2.9,r:1.4}; C.solid(o,.1,4.4,m.dark,-.1); C.box(o,0,1.1,'tile',{core:0,pat:'chain',size:1.1,ny:1}); C.box(o,3.2,4.4,'tile',{core:0,pat:'star',size:1.2,ny:1}); C.ring(o,4.5,{h:.3,d:.4,q:C.CREAM[1]}); },[2.4,1.9,4.2],[.5,.5,.42],.62);
  // burnt helicopter on the apron, rotor stumps drooping; tanks scorched
  heli(HX1+3.2,HC,.12,{burnt:1});
  { const L=[]; [[12.6,0],[15.6,.2]].forEach(([x,r])=>{ L.push([bg([x,2.2,FZ0+1],[x,2.2-r*4,FZ1-1],1.35,1.35,14),shade([84,80,76],.2)]); }); for(let i=0;i<4;i++) bb(L,FX0+i*1.75,FX0+(i+1)*1.75-.1,0,.6,FZ1-.4,FZ1,shade(pick(BURNT),.2)); mesh(L); }
},

// 2: low heap: column stumps ring the pad site, the bent windsock mast and a tank shell remain
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,c8,PI}=H, C=IR(H);
  scorch(-18,17.6,-17.6,17.4); const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,[1.4,.6,1.0,.4,1.2,.8,.5,1.1][i],[74,70,66],12); bb(S,x-.8,x+.8,0,.3,z-.8,z+.8,[96,92,88]); } mesh(S);
  rubble(PX-9,PX+9,PZ-9,PZ+9,1.8,150); block(HX0,HX1,HZ0,HZ1,0,.35,m.deck); broken(face('x',HX0+.5),HZ0,HZ1,()=>1.6); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,1.6,140); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,1.7,110);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,0,1.3,m.dark); C.brokenwall(face('z',HZ1),HX0,HX1,s=>1.4+Math.sin(s*1.7)*.6,{kind:'trav'}); C.brokenwall(face('x',OX1),OZ0,OZ1,s=>1.6+Math.sin(s)*.7,{kind:'trav'}); [[HC-PW/2,HC-6.2,5],[HC+6.2,HC+PW/2,2.6]].forEach(([a,b,h])=>{ block(HX1-.6,HX1+PO.d-.1,a+.1,b-.1,0,h-1.4,m.dark); C.brokenwall(face('x',HX1+PO.d),a,b,s=>h,{kind:'tile',pat:'chain',t:.5}); C.brokenwall(face('z',b),HX1-.6,HX1+PO.d,s=>h-.8,{t:.5}); }); C.barrel(HX0+1,HX0+9,HZ0+3,HZ1-3,.3,{ax:'x',h:3.2,part:'broken',ends:0}); C.sherds(HX0+2,HX1+4,HZ0,HZ1,90,{h:1.6,k:1.3}); C.lay(()=>C.dome(0,0,0,2.3,{h:3,drum:0,part:'broken',core:0}),[-9.4,1.3,-6.8],[.4,.2,-.3]); rubble(HX0+.5,HX1,HZ0+.5,HZ1-.5,1.7,60,{cols:C.HEAP}); rubble(OX0+.5,OX1,OZ0+.5,OZ1-.5,2,60,{cols:C.HEAP});
  const L=[]; L.push([bg([PX+Math.cos(-1.15)*(PR+.5),.3,PZ+Math.sin(-1.15)*(PR+.5)],[PX+5,1.2,PZ-11.1],.1,.08,8),[170,166,160]]); L.push([bg([12.6,1.0,FZ0+1],[12.6,.9,FZ1-1.4],1.05,1.05,14),[74,70,66]]); mesh(L);
}});
}
