registerVehicle({ id:'flats-prewar', name:'Pre-war Apartments', nation:'United States', role:'U-shaped brick apartment house around a street court', build(K){
  const {THREE, add, box, cyl, plate, frustum, group, paint, M, mats, team} = K;
  const BRICK=paint(0xb5613a), BRICK2=paint(0x8f4527), STONE=paint(0xddcfb0), STONE2=paint(0xc0b08e), PAVE=paint(0xbdb3a0), ROOF=paint(0x55504b), ROOF2=paint(0x47433f),
    IRON=M(0x17181a,{roughness:.6}), SASH=paint(0x2f4a3c), GLASS=mats.glass, SHADE=paint(0xe6d8b4), WOOD=paint(0x9a6a3e), WOOD2=paint(0x7c5230), HOOP=M(0x3a332c), STEEL=mats.steel,
    UNIT=paint(0xc9cac6), DOOR=paint(0x5a2f1c), POT=paint(0xb5532e), COPPER=paint(0x6f9f8c), DARK=mats.dark, LAMP=mats.lamp, TILE=paint(0xb06a48);
  let sd=11; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  // several plain boxes [w,h,d, x,y,z, rx, rz] as one part
  const merge=L=>{ const P=[],N=[],U=[]; for(const [w,h,d,x,y,z,rx=0,rz=0] of L){ let g=new THREE.BoxGeometry(w,h,d); if(rx)g.rotateX(rx); if(rz)g.rotateZ(rz); g.translate(x,y,z); g=g.toNonIndexed();
      for(const v of g.attributes.position.array)P.push(v); for(const v of g.attributes.normal.array)N.push(v); for(const v of g.attributes.uv.array)U.push(v); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return g; };
  // ---- massing ----
  const X=13.2, Z=23.2, C=5.6, CX=-2.2, G0=.3, F0=4.5, H=3.2, NF=6, TOP=F0+H*NF, RY=TOP+2.0;
  const U=o=>[[-X-o,-Z-o],[X+o,-Z-o],[X+o,-C+o],[CX+o,-C+o],[CX+o,C-o],[X+o,C-o],[X+o,Z+o],[-X-o,Z+o]];
  const ring=(o1,o2,y0,y1,m)=>{ const s=new THREE.Shape(U(o1).map(p=>new THREE.Vector2(p[0],-p[1]))); s.holes.push(new THREE.Path(U(o2).map(p=>new THREE.Vector2(p[0],-p[1]))));
    const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-Math.PI/2); return add(g,m,0,y0,0); };
  add(box(30,.3,50,.04),PAVE,0,.15,0);
  plate(U(0),G0,TOP+.1,BRICK);
  plate(U(.3),G0,.95,STONE2);
  for(let i=0;i<5;i++) plate(U(.17),1.02+i*.66,1.02+i*.66+.58,STONE);
  plate(U(.1),.9,4.3,STONE2);
  plate(U(.42),4.28,4.62,STONE);
  plate(U(.2),TOP-H-.2,TOP-H+.06,STONE);
  plate(U(.1),TOP-.08,TOP+1.02,team);                 // team frieze right round
  plate(U(.2),TOP-.2,TOP-.02,STONE);
  plate(U(.45),TOP+.98,TOP+1.3,STONE); plate(U(.85),TOP+1.28,TOP+1.62,STONE); plate(U(1.2),TOP+1.6,TOP+1.95,STONE);
  plate(U(-.3),TOP+1.9,RY,ROOF);
  ring(.12,-.38,TOP+1.9,RY+1.0,BRICK2); ring(.28,-.52,RY+1.0,RY+1.24,STONE);
  // ---- faces: local x along wall, z outwards ----
  const face=(x,z,ry)=>{ const g=group(x,0,z); g.rotation.y=ry; return g; };
  const P2=Math.PI/2;
  const F=[ {g:face(X,14.4,P2),L:17.6,r:[-1.7,1.7],w:[-6,6],e:[0],ped:1}, {g:face(X,-14.4,P2),L:17.6,r:[-1.7,1.7],w:[-6,6],e:[0],ped:1},
    {g:face(0,Z,0),L:26.4,r:[-5.6,-1.7,1.7,5.6],w:[-10,10],e:[0]}, {g:face(0,-Z,Math.PI),L:26.4,r:[-5.6,-1.7,1.7,5.6],w:[-10,10],e:[0]},
    {g:face(-X,0,-P2),L:46.4,r:[-12.7,-9.3,-5.4,-1.7,1.7,5.4,9.3,12.7],w:[-18.6,18.6],e:[-11,11]},
    {g:face(5.5,C,Math.PI),L:15.4,r:[-5.4,-1.8,1.8,5.4],w:[],e:[],court:1}, {g:face(5.5,-C,0),L:15.4,r:[-5.4,-1.8,1.8,5.4],w:[],e:[],court:1},
    {g:face(CX,0,P2),L:11.2,r:[-3.8,3.8],w:[0],e:[],door:1,court:1} ];
  const sash=(w,h,n)=>{ const L=[[w,.13,.12,0,h/2-.065,0],[w,.13,.12,0,-h/2+.065,0],[w,.1,.14,0,.05,0]]; for(let i=0;i<=n;i++){ const x=-w/2+.065+(w-.13)*i/n; L.push([.13,h,.13,x,0,0]); }
    for(let i=0;i<n;i++) L.push([.05,h/2,.09,-w/2+w*(i+.5)/n,h/4,0]); return merge(L); };
  const gR=sash(1.5,2.1,1), gW=sash(3.3,2.1,3), glR=new THREE.BoxGeometry(1.42,2,.1), glW=new THREE.BoxGeometry(3.2,2,.1);
  const lint=w=>merge([[w+.3,.26,.16,0,0,0],[.32,.44,.24,0,.06,0]]), sill=w=>merge([[w+.4,.16,.32,0,0,0],[.2,.22,.2,-w/2,-.17,-.03],[.2,.22,.2,w/2,-.17,-.03]]);
  const lR=lint(1.5), lW=lint(3.3), sR=sill(1.5), sW=sill(3.3), shR=new THREE.BoxGeometry(1.24,1,.03), acG=merge([[.72,.46,.5,0,0,0],[.78,.05,.54,0,.24,0]]), acF=new THREE.BoxGeometry(.56,.3,.04);
  const win=(g,x,y,wide,o,ac)=>{ add(wide?glW:glR,GLASS,x,y,o+.05,g); add(wide?gW:gR,SASH,x,y,o+.09,g); add(wide?lW:lR,STONE,x,y+1.24,o+.09,g); add(wide?sW:sR,STONE,x,y-1.13,o+.15,g);
    const q=rnd(); if(q<.3) add(shR,SHADE,x+(wide?1.03*(rnd()<.5?1:-1):0),y+.52,o+.1,g);
    else if(ac&&q>.76){ const ax=x+(wide?-1.03:0); add(acG,UNIT,ax,y-.78,o+.36,g); add(acF,STEEL,ax,y-.78,o+.62,g); } };
  // ---- fire escapes ----
  const EW=6.4, ED=1.45;
  const pf=[]; for(let i=0;i<9;i++) pf.push([EW,.06,.07,0,0,.1+i*(ED-.14)/8]); for(const x of [-EW/2,-EW/4,0,EW/4,EW/2]) pf.push([.09,.13,ED,x,-.05,ED/2]); pf.push([EW+.09,.18,.09,0,-.03,ED-.04]);
  const rl=[]; for(const y of [.38,.72,1.06]){ rl.push([EW+.08,y>1?.1:.05,.08,0,y,ED-.04]); for(const s of [-1,1]) rl.push([.08,y>1?.1:.05,ED,s*EW/2,y,ED/2]); }
  for(let i=0;i<=16;i++) rl.push([i%4?.045:.09,1.08,.06,-EW/2+EW*i/16,.52,ED-.04]); for(const s of [-1,1]) for(const z of [.3,.75]) rl.push([.05,1.08,.05,s*EW/2,.52,z]);
  const br=[]; for(const x of [-EW/2+.2,0,EW/2-.2]) br.push([.09,1.72,.09,x,-.62,.68,.83]);
  const run=3.9, sl=Math.hypot(run,H), sa=Math.atan2(H,run), st=[]; for(const z of [.62,1.24]) st.push([sl,.2,.07,0,H/2,z,0,sa]); st.push([sl,.08,.06,0,H/2+.9,1.24,0,sa]);
  for(let i=1;i<12;i++) st.push([.3,.05,.6,-run/2+run*i/12,H*i/12,.93]); for(let i=1;i<6;i++) st.push([.05,.95,.05,-run/2+run*i/6,H*i/6+.45,1.24]);
  const gPf=merge(pf), gRl=merge(rl), gBr=merge(br), gSt=merge(st);
  const ladder=(h,w=.5)=>{ const L=[[.07,h,.07,-w/2,h/2,0],[.07,h,.07,w/2,h/2,0]]; for(let y=.2;y<h;y+=.34) L.push([w,.05,.05,0,y,0]); return merge(L); };
  const gDrop=ladder(3.1), gUp=ladder(6.4), gTie=merge([[.07,.07,1.7,-.25,0,-.8],[.07,.07,1.7,.25,0,-.8]]);
  const escape=(g,x)=>{ for(let f=0;f<NF;f++){ const y=F0+H*f+.34; add(gPf,IRON,x,y,0,g); add(gRl,IRON,x,y,0,g); add(gBr,IRON,x,y,0,g); if(f<NF-1){ const s=add(gSt,IRON,x,y,0,g); if(f%2) { s.rotation.y=Math.PI; s.position.z=1.86; } } }
    add(gDrop,IRON,x+2.5,F0-1.9,ED+.02,g); add(gUp,IRON,x-2.6,F0+H*(NF-1)+.34,ED-.02,g); add(gTie,IRON,x-2.6,RY+1.1,ED,g); add(gTie,IRON,x-2.6,RY+1.36,ED,g); };
  // ---- dress every face ----
  const pan=new THREE.BoxGeometry(1.5,.5,.1), panW=new THREE.BoxGeometry(3.3,.5,.1), dent=new THREE.BoxGeometry(.3,.3,.34), cons=merge([[.34,.9,.5,0,0,0],[.42,.18,.7,0,.42,.08]]), pil=new THREE.BoxGeometry(.5,H*(NF-1)-.3,.14);
  for(const f of F){ const {g,L}=f;
    for(let i=0;i<NF;i++){ const y=F0+H*i+1.6; f.r.forEach(x=>win(g,x,y,0,0,!f.court&&!f.e.some(e=>Math.abs(e-x)<3.3))); f.w.forEach(x=>win(g,x,y,1,0,!f.e.some(e=>Math.abs(e-x)<3.3))); 
      if(i<NF-2){ f.r.forEach(x=>add(pan,BRICK2,x,y+1.78,.03,g)); f.w.forEach(x=>add(panW,BRICK2,x,y+1.78,.03,g)); } }
    f.r.forEach(x=>win(g,x,2.75,0,.2,0)); f.w.forEach(x=>{ if(!f.door) win(g,x,2.75,1,.2,0); });
    f.e.forEach(x=>escape(g,x));
    const nd=Math.floor((L-.5)/.72); for(let i=0;i<=nd;i++) add(dent,STONE,-(L-.5)/2+(L-.5)*i/nd,TOP+1.14,.6,g);
    const nc=Math.max(2,Math.round(L/4.4)); for(let i=0;i<=nc;i++) add(cons,STONE,-(L-.7)/2+(L-.7)*i/nc,TOP+.5,.3,g);
    if(!f.court) f.w.forEach(x=>[-2.25,2.25].forEach(d=>add(pil,BRICK2,x+d,F0+.2+H*(NF-1)/2,.05,g)));
    // team panels on the parapet, seen from above
    if(!f.court) for(let i=0;i<nc;i++){ const w=(L-.7)/nc, x=-(L-.7)/2+w*(i+.5); if(f.ped&&Math.abs(x)<4.4&&nc>3&&Math.abs(x)<3) continue; add(new THREE.BoxGeometry(w-.7,.62,.12),team,x,RY+.56,.14,g); add(new THREE.BoxGeometry(.4,.95,.2),STONE,x-w/2+(i?0:.15),RY+.5,.16,g); }
    // downpipes
    if(L>20) for(const s of [-1,1]){ const x=s*(f.e.length>1?15.4:7.55); add(cyl(.11,.11,TOP-.6,8),COPPER,x,(TOP-.6)/2+.3,.5,g); add(box(.5,.5,.4,.03),COPPER,x,TOP-.3,.36,g); for(let y=2;y<TOP-2;y+=H) add(box(.36,.1,.6,0),COPPER,x,y,.26,g); }
    // stepped gable parapet over the street wings
    if(f.ped){ const s=new THREE.Shape([[-4.4,0],[4.4,0],[4.4,1.5],[3.2,1.5]].map(p=>new THREE.Vector2(...p))); s.absarc(0,1.5,2.5,0,Math.PI,false); s.lineTo(-3.2,1.5); s.lineTo(-4.4,1.5); 
      add(new THREE.ExtrudeGeometry(s,{depth:.7,bevelEnabled:false}),STONE,0,RY+.1,-.5,g);
      add(cyl(1.55,1.55,.2,24),team,0,RY+1.9,.24,g).rotation.x=P2; add(new THREE.TorusGeometry(1.6,.16,6,24),STONE2,0,RY+1.9,.26,g); add(box(1.1,1.1,.12,.03),STONE,0,RY+1.9,.38,g).rotation.z=Math.PI/4;
      for(const x of [-3.8,3.8]){ add(box(1,.24,1,.04),STONE2,x,RY+1.72,-.15,g); add(new THREE.SphereGeometry(.42,10,8),STONE,x,RY+2.2,-.15,g); } } }
  // quoins
  const qa=box(1.2,.52,.7,.03), qb=box(.7,.52,1.2,.03);
  for(const [x,z] of [[-X,-Z],[-X,Z],[X,-Z],[X,Z],[X,-C],[X,C]]) for(let i=0,y=F0+.45;y<TOP-.5;y+=.68,i++){ const w=i%2, sx=Math.sign(x), sz=(Math.abs(z)<9?-1:1)*Math.sign(z); add(w?qa:qb,STONE,x-sx*((w?.6:.35)-.13),y,z-sz*((w?.35:.6)-.13)); }
  // ---- court: gate screen to the street, entrance at the back ----
  add(box(15,.12,11.1,.02),STONE2,5.6,.35,0); for(let i=0;i<9;i++) add(box(.12,.05,10.6,0),PAVE,-1+i*1.6,.42,0);
  add(box(14.6,.08,2.6,.02),TILE,5.6,.43,0);
  { const s=new THREE.Shape([[-5.5,.3],[-5.5,5.2],[5.5,5.2],[5.5,.3]].map(p=>new THREE.Vector2(...p)));
    const hole=(c,r,y)=>{ const h=new THREE.Path(); h.moveTo(c-r,.32); h.lineTo(c+r,.32); h.lineTo(c+r,y); h.absarc(c,y,r,0,Math.PI,false); h.lineTo(c-r,.32); s.holes.push(h); }; hole(0,1.9,2.7); hole(-3.8,.8,2.6); hole(3.8,.8,2.6);
    const m=add(new THREE.ExtrudeGeometry(s,{depth:.8,bevelEnabled:false}),STONE,12.2,0,0); m.rotation.y=P2;
    add(box(1.3,.35,11.1,.04),STONE2,12.6,5.3,0); add(box(1,.6,4.6,.04),STONE,12.6,5.75,0); add(box(.14,.5,4,.02),team,13.14,5.75,0); add(box(1.2,.2,5,.04),STONE2,12.6,6.12,0);
    for(const z of [-4.6,4.6]){ add(box(.8,.5,.8,.04),STONE,12.6,5.7,z); add(cyl(.09,.12,.7,8),IRON,12.6,6.25,z); add(new THREE.SphereGeometry(.36,10,8),LAMP,12.6,6.85,z); }
    const gate=[]; for(let i=0;i<8;i++) gate.push([.06,2.2,.06,.15+i*.23,1.45,0]); for(const y of [.6,1.5,2.4]) gate.push([1.8,.08,.07,.9,y,0]); const gg=merge(gate);
    for(const s of [-1,1]) add(gg,IRON,11.0+.0,0,s*1.95).rotation.y=0; for(const z of [-3.8,3.8]){ const m=add(gg,IRON,12.6,0,z+.9); m.rotation.y=P2; } }
  { const g=F[7].g; add(box(4.4,4.0,.7,.04),STONE,0,2.3,.4,g); add(box(2.5,2.9,.2,.02),DOOR,0,1.85,.75,g); for(const x of [-.6,.6]){ add(box(.8,1.6,.1,0),GLASS,x,2.1,.86,g); add(box(.06,.5,.12,0),mats.brass,x*.25,1.6,.88,g); } add(box(2.5,.12,.3,0),STONE2,0,3.05,.8,g);
    for(const x of [-1.75,1.75]){ add(cyl(.27,.32,3.1,12),STONE,x,1.95,1.35,g); add(box(.8,.3,.8,.03),STONE2,x,3.6,1.35,g); add(box(.8,.3,.8,.03),STONE2,x,.55,1.35,g); }
    add(box(4.8,.5,2,.04),STONE,0,3.98,1,g); add(box(4,.5,3.2,.05),team,0,3.55,2.6,g); for(const x of [-1.8,1.8]) add(cyl(.06,.06,3,8),mats.brass,x,1.85,4,g);
    for(let i=0;i<2;i++) add(box(5-i*.8,.17,1.3-i*.4,.02),STONE,0,.5+i*.17,1.3-i*.1,g); }
  // ---- roof ----
  const seamX=new THREE.BoxGeometry(.1,.05,16.6), seamZ=new THREE.BoxGeometry(.1,.05,45);
  for(let x=0;x<13;x+=2.4) for(const z of [-14.4,14.4]) add(seamX,ROOF2,x,RY+.05,z); for(let x=-12;x<-2.5;x+=2.4) add(seamZ,ROOF2,x,RY+.05,0);
  const bulk=(x,z,w,h,d)=>{ add(box(w,h,d,.04),BRICK,x,RY+h/2,z); add(box(w+.12,.5,d+.12,.02),team,x,RY+h-.45,z); add(box(w+.6,.3,d+.6,.05),STONE,x,RY+h+.1,z); add(box(w-.4,.1,d-.4,.02),ROOF2,x,RY+h+.3,z);
    add(box(.12,2.1,1.1,.02),DOOR,x+w/2+.05,RY+1.1,z); add(box(.16,.2,1.5,.02),STONE,x+w/2+.06,RY+2.25,z); add(box(.12,.9,1.1,0),GLASS,x-w/2-.05,RY+1.6,z);
    for(const s of [-1,1]){ add(box(1.3,1,.1,0),GLASS,x,RY+1.6,z+s*(d/2+.04)); add(box(1.6,.14,.24,0),STONE,x,RY+1.02,z+s*(d/2+.06)); } };
  bulk(3.2,-12,4.2,3.2,5); bulk(3.2,12,4.2,3.2,5); bulk(-9,11.5,4.6,3.6,5.6);
  // pyramid skylights
  const skyl=(x,z,w,d)=>{ add(box(w+.3,.5,d+.3,.03),STONE2,x,RY+.25,z); const a=w/2,b=d/2, bt=[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]], tp=bt.map(([p,q])=>[x+(p-x)*.08,z+(q-z)*.5]); frustum(bt,tp,RY+.48,RY+1.35,GLASS);
    add(box(.16,.12,d*.52,.02),SASH,x,RY+1.38,z); const R=Math.atan2(.87,a*.92), sl=Math.hypot(.87,a*.92); for(const s of [-1,1]) for(const q of [-.45,0,.45]){ const m=add(new THREE.BoxGeometry(sl,.07,.08),SASH,x+s*a*.54,RY+.94,z+q*d*.52); m.rotation.z=-s*R; } };
  for(const z of [-19.5,-8.8,19.5,8.8]) skyl(9.6,z,2.6,3.2); for(const z of [-18.5,18.5]) skyl(-4.6,z,2.6,3.6); skyl(-9.2,-10.5,3,5);
  // chimneys with pots
  const potG=cyl(.2,.26,.8,10);
  for(const [x,z,r] of [[4,-21.7,0],[4,21.7,0],[-9,-21.7,0],[-9,21.7,0],[-11.7,-5.2,1],[-11.7,6,1]]){ const w=r?1.1:2.6,d=r?2.6:1.1; add(box(w,3.2,d,.04),BRICK2,x,RY+1.6,z); add(box(w+.35,.3,d+.35,.04),STONE,x,RY+3.1,z); add(box(w+.1,.2,d+.1,.02),STONE,x,RY+2.4,z);
    for(const s of [-1,0,1]){ add(potG,POT,x+(r?0:s*.8),RY+3.6,z+(r?s*.8:0)); add(cyl(.24,.24,.08,10),DARK,x+(r?0:s*.8),RY+4.02,z+(r?s*.8:0)); } }
  // vents, fans, hatches
  for(let i=0;i<26;i++){ const s=i%2?1:-1, z=s*(8+(i*37%13)), x=i<14?-12+(i*23%80)/10:(i*29%60)/10+6.6; if(Math.abs(x+9)<3.4&&Math.abs(z-11.5)<4||Math.abs(x+9.2)<2.4&&Math.abs(z+10.5)<3.5||Math.abs(x-3.2)<3||x>7.8&&Math.abs(Math.abs(z)-14.2)<8||Math.abs(x+4.6)<1.7&&Math.abs(Math.abs(z)-18.5)<2.2||x>1&&Math.abs(z)<7) continue;
    add(cyl(.12,.12,.9,8),STEEL,x,RY+.45,z); add(cyl(.26,.2,.2,8),STEEL,x,RY+.95,z); }
  for(const [x,z] of [[-6,-14.6],[-6,16.6],[7,-14],[7,14.6],[-11,17.5],[-11,-17.5]]){ add(cyl(.55,.6,.5,12),UNIT,x,RY+.25,z); add(cyl(.75,.75,.24,12),UNIT,x,RY+.6,z); add(new THREE.SphereGeometry(.5,10,6,0,Math.PI*2,0,P2),STEEL,x,RY+.7,z); }
  // tiled sun decks with timber pergola on the street end of each wing
  for(const s of [-1,1]){ const z=s*14.2; add(box(3.4,.16,6,.02),TILE,10.1,RY+.12,z); for(const x of [8.7,11.5]) for(const q of [-2.6,0,2.6]) add(box(.18,2.3,.18,.02),WOOD2,x,RY+1.3,z+q); for(const x of [8.7,11.5]) add(box(.18,.24,6.4,.02),WOOD2,x,RY+2.5,z); for(let i=0;i<11;i++) add(box(3.8,.2,.12,0),WOOD,10.1,RY+2.7,z-3+i*.6); }
  // ---- the timber water tank ----
  { const x=-8.2, z=0, g=group(x,RY,z), L=2.55, b=3.0;
    for(const [a,c] of [[-1,-1],[-1,1],[1,-1],[1,1]]){ add(box(1,.4,1,.04),STONE2,a*L,.2,c*L,g); add(box(.34,b,.34,.03),IRON,a*L,b/2+.3,c*L,g); }
    const dl=Math.hypot(2*L,b-.5), da=Math.atan2(b-.5,2*L); for(const s of [-1,1]) for(const q of [-1,1]){ add(new THREE.BoxGeometry(dl,.1,.1),IRON,0,1.8,s*L,g).rotation.z=q*da; const m=add(new THREE.BoxGeometry(.1,.1,dl),IRON,s*L,1.8,0,g); m.rotation.x=q*da; }
    for(const s of [-1,1]){ add(box(6.4,.4,.3,.03),IRON,0,b+.3,s*L,g); add(box(.3,.3,6.4,.03),IRON,s*L,b+.34,0,g); } for(let i=0;i<9;i++) add(box(.24,.3,6.2,.02),WOOD2,-2.8+i*.7,b+.6,0,g);
    const R=3.15, T=b+.72, TH=4.7; add(cyl(R-.12,R-.02,TH,36),WOOD,0,T+TH/2,0,g); const sv=new THREE.BoxGeometry(.4,TH,.1); for(let i=0;i<40;i++){ const a=i/40*Math.PI*2, m=add(sv,i%2?WOOD:WOOD2,Math.sin(a)*(R-.06),T+TH/2,Math.cos(a)*(R-.06),g); m.rotation.y=a; }
    add(cyl(R+.1,R+.1,1.35,40),team,0,T+2.7,0,g); for(const y of [.25,.75,1.3,1.9,3.5,4.0,4.45]) add(cyl(R+.08,R+.08,.12,40),HOOP,0,T+y,0,g);
    add(cyl(R+.35,R+.35,.16,36),WOOD2,0,T+TH+.06,0,g); add(new THREE.ConeGeometry(R+.4,1.9,12),team,0,T+TH+1.08,0,g); for(let i=0;i<12;i++){ const a=(i)/12*Math.PI*2, h=group(0,T+TH+.13,0,g); h.rotation.y=a; const m=add(new THREE.BoxGeometry(.12,.1,Math.hypot(R+.4,1.9)),STONE,0,.97,(R+.4)/2,h); m.rotation.x=Math.atan2(1.9,R+.4); }
    add(cyl(.18,.3,.5,8),STONE,0,T+TH+2.1,0,g);
    add(ladder(TH+b+.9),IRON,0,0,R+.22,g); for(const y of [T+.3,T+TH-.4]) add(box(.6,.08,.4,0),IRON,0,y,R+.12,g); add(cyl(.16,.16,T,10),STEEL,0,T/2,0,g); }
}});
