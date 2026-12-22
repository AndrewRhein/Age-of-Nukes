registerVehicle({ id:'shop-autodealer', name:'Car Dealership', nation:'United States', role:'Business: round glass showroom under a giant steering wheel, with service bays', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats, team} = K;
  // ---------- palette ----------
  const white = paint(0xf2f3f2), whiteD = paint(0xd6dadb), silver = paint(0xaeb6ba), silverD = paint(0x848d92), char = paint(0x3a4045), conc = paint(0xb7b6b0), concD = paint(0x8f8f8a), deck = paint(0xc9ced0);
  const glass = M(0x17394b,{roughness:.3}), glassL = M(0x2a5a72,{roughness:.3}), chrome = M(0xc4cbd0,{roughness:.3,flatShading:false}), rim = M(0x2e3439,{roughness:.55,flatShading:false}), teamS = team;
  const yel = paint(0x9ea6aa), dark = mats.dark, lamp = mats.lamp, steel = mats.steel, PI=Math.PI, V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const G={}, bx=(w,h,d,b=.03)=>{ const k=[w,h,d,b].map(v=>+v.toFixed(3)).join(); return G[k]||(G[k]=box(w,h,d,b)); }, cy=(a,b,h,s=12)=>{ const k='c'+[a,b,h,s].join(); return G[k]||(G[k]=cyl(a,b,h,s)); };
  const B=(w,h,d,m,x,y,z,p,b)=>add(bx(w,h,d,b),m,x,y,z,p);
  const C=(a,b,h,m,x,y,z,p,s)=>add(cy(a,b,h,s),m,x,y,z,p);
  const bulb=new THREE.SphereGeometry(.14,8,6);
  // box on a circle: radial size, height, tangential size
  const CX=6.5, ring=(r,a,y,w,h,d,m,b,p)=>{ const o=B(w,h,d,m,CX+Math.cos(a)*r,y,Math.sin(a)*r,p,b); o.rotation.y=-a; return o; };
  const lathe=(pts,mat,n=72)=>add(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n),mat,CX,0,0);

  // ---------- stroke lettering on any surface: pos(u,v) -> [point, normal] ----------
  const F={ A:[[0,0,0,.7],[0,.7,.3,1],[.3,1,.7,1],[.7,1,1,.7],[1,.7,1,0],[0,.42,1,.42]], U:[[0,1,0,.2],[0,.2,.2,0],[.2,0,.8,0],[.8,0,1,.2],[1,.2,1,1]], T:[[0,1,1,1],[.5,1,.5,0]],
    O:[[.2,0,.8,0],[.8,0,1,.2],[1,.2,1,.8],[1,.8,.8,1],[.8,1,.2,1],[.2,1,0,.8],[0,.8,0,.2],[0,.2,.2,0]], S:[[1,1,.15,1],[.15,1,0,.85],[0,.85,0,.62],[0,.62,.12,.5],[.12,.5,.88,.5],[.88,.5,1,.38],[1,.38,1,.15],[1,.15,.85,0],[.85,0,0,0]],
    L:[[0,1,0,0],[0,0,1,0]], E:[[0,0,0,1],[0,1,1,1],[0,.5,.8,.5],[0,0,1,0]], R:[[0,0,0,1],[0,1,.85,1],[.85,1,1,.85],[1,.85,1,.62],[1,.62,.85,.47],[.85,.47,0,.47],[.5,.47,1,0]], V:[[0,1,.5,0],[.5,0,1,1]], I:[[.5,0,.5,1]], C:[[1,1,.2,1],[.2,1,0,.8],[0,.8,0,.2],[0,.2,.2,0],[.2,0,1,0]] };
  const word=(txt,pos,lw,lh,gap,w,th,mat)=>{ const adv=c=>c=='I'?w+gap:c==' '?lw*.6+gap:lw+gap, tot=[...txt].reduce((t,c)=>t+adv(c),-gap); let cur=-tot/2; [...txt].forEach(c=>{ const u0=cur-(c=='I'?(lw-w)/2:0); cur+=adv(c); (F[c]||[]).forEach(([a,b,e,f],j)=>{
    const [p]=pos(u0+a*lw,b*lh), [q]=pos(u0+e*lw,f*lh), [mid0,n]=pos(u0+(a+e)/2*lw,(b+f)/2*lh), d=q.clone().sub(p), l=d.length(); d.normalize(); const s=V(0,0,0).crossVectors(d,n).normalize(), nn=V(0,0,0).crossVectors(s,d);
    const m=B(l+w*.8,th+(j%2)*.03,w,mat,0,0,0,undefined,0); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d,nn,s)); }); }); };

  // ---------- pad ----------
  { const p=[[-21.95,-15.95],[CX,-15.95]]; for(let i=1;i<40;i++){ const a=-PI/2+PI*i/40; p.push([CX+Math.cos(a)*15.45,Math.sin(a)*15.95]); } p.push([CX,15.95],[-21.95,15.95]); K.plate(p,0,.3,conc); }
  for(const s of [-1,1]) for(let i=0;i<15;i++) B(.06,.05,.45,concD,-21+i*1.2,.31,s*15.62);
  for(let i=0;i<=24;i++) ring(14.65,-PI/2+PI*i/24,.31,1.4,.05,.06,concD,0);
  for(const s of [-1,1]) for(let k=0;k<4;k++) B(.06,.05,3.2,concD,-2.6+k*2.0,.31,s*14.2);
  // ---------- service hall ----------
  const X0=-21.4, X1=-3.4, HZ=15.2, HH=11, HL=X1-X0, HC=(X0+X1)/2;
  B(HL,HH-.3,HZ*2,white,HC,.3+(HH-.3)/2,0,undefined,.05);
  B(HL-.8,.12,HZ*2-.8,deck,HC,HH+.05,0,undefined,0);
  const BN=4, BP=HL/BN;
  for(const s of [-1,1]){ const z=s*HZ;
    B(HL+.3,.9,.5,white,HC,HH+.2,z); B(HL+.4,.14,.7,silverD,HC,HH+.7,z);                // parapet
    B(HL+.1,1.3,.24,team,HC,9.75,z+s*.05); B(HL+.14,.14,.34,silver,HC,9.03,z+s*.05); B(HL+.14,.14,.34,silver,HC,10.47,z+s*.05);
    B(HL+.06,2.3,.16,char,HC,7.8,z+s*.02);                                             // dark sign fascia
    word('SERVICE',(u,v)=>[V(HC+s*u,7.05+v,z+s*.16),V(0,0,s)],1.55,1.5,.8,.34,.16,lamp);
    B(HL+.06,.7,.2,concD,HC,.65,z);
    for(let b=0;b<BN;b++){ const x=X0+BP*(b+.5);
      B(3.75,5.6,.3,silverD,x,3.1,z); B(3.4,5.3,.3,glass,x,2.96,z+s*.06);                // glazed roll-up bay door
      for(let k=0;k<=6;k++) B(3.4,.13,.14,k==0?silverD:white,x,.42+k*.86,z+s*.22); for(let k=0;k<=4;k++) B(.11,5.2,.12,white,x-1.65+k*.825,2.95,z+s*.22);
  B(3.9,.12,.5,silver,x,.4,z+s*.3); B(.8,.09,.12,steel,x,1.0,z+s*.3); B(3.8,.22,.55,char,x,6.05,z+s*.2);
      for(const d of [-1.95,1.95]){ B(.16,1.3,.3,yel,x+d,.95,z+s*.22); }
      B(.5,.22,.4,lamp,x,6.35,z+s*.24); }
    for(let b=0;b<=BN;b++){ const x=X0+BP*b+(b==0?.3:b==BN?-.3:0); B(.5,6.2,.4,white,x,3.4,z+s*.1); B(.2,5.6,.12,silver,x,3.4,z+s*.32); }
  }
  for(const [x,s] of [[X0,-1]]){ B(.5,.9,HZ*2+.3,white,x,HH+.2,0); B(.7,.14,HZ*2+.6,silverD,x,HH+.7,0); }
  B(.5,.9,HZ*2,white,X1,HH+.2,0); B(.7,.14,HZ*2,silverD,X1,HH+.7,0);
  for(const s of [-1,1]){ const x=X1+.02, z=s*12.3; B(.2,1.3,5.8,team,x+.04,9.75,z); for(const y of [9.03,10.47]) B(.3,.14,5.8,silver,x+.05,y,z); B(.2,.7,5.8,concD,x,.65,z); for(let k=0;k<5;k++) B(.12,7.9,.1,silver,x+.03,5,s*(10.4+k*1.1)); C(.12,.12,10,silver,x+.16,5.4,s*14.9,undefined,8); }
  // rear wall: metal panels, window strip, doors, wrench symbol
  { const x=X0-.02; B(.2,1.3,HZ*2+.1,team,x-.04,9.75,0); B(.3,.14,HZ*2+.14,silver,x-.05,9.03,0); B(.3,.14,HZ*2+.14,silver,x-.05,10.47,0); B(.2,.7,HZ*2+.06,concD,x,.65,0);
    for(let k=0;k<=24;k++) B(.12,7.9,.1,whiteD,x-.03,5,-15+k*1.25);
    for(const g0 of [-10.6,10.6]) for(let k=0;k<4;k++){ const z=g0+(k-1.5)*1.9; B(.2,2,1.6,silverD,x-.05,6.9,z); B(.2,1.76,1.36,glass,x-.09,6.9,z); B(.12,1.76,.07,white,x-.18,6.9,z); B(.12,.07,1.36,white,x-.18,6.9,z); B(.34,.1,1.75,silver,x-.12,5.85,z); }
    for(const z of [-12.5,-4.9,12.5]){ B(.24,2.9,1.7,silverD,x-.05,1.7,z); B(.2,2.6,1.4,char,x-.1,1.6,z); B(.48,.12,2.1,silver,x-.22,3.3,z); B(.2,.24,.4,lamp,x-.08,3.75,z); B(.1,.1,.24,chrome,x-.22,1.5,z+.5); }
    B(.24,4.6,4.8,silverD,x-.05,2.6,8); B(.2,4.3,4.4,whiteD,x-.09,2.45,8); for(let k=0;k<10;k++) B(.12,.09,4.4,silverD,x-.18,.55+k*.43,8); B(.5,.2,5.2,char,x-.24,5.05,8);
    for(const z of [-9.3,-7.9]){ B(.5,1.5,1.0,silver,x-.25,1.05,z); B(.08,1.1,.7,steel,x-.5,1.05,z); } C(.07,.07,4,silver,x-.2,3.7,-8.6,undefined,6);
    for(const z of [-14.9,14.9]){ C(.12,.12,10,silver,x-.16,5.4,z,undefined,8); for(const y of [2,5,8]) B(.3,.1,.36,steel,x-.12,y,z); }
    for(const d of [-.3,.3]) B(.07,11.6,.07,steel,x-.42,6.1,4+d); for(let k=0;k<28;k++) B(.05,.05,.6,steel,x-.42,.7+k*.4,4); for(let k=0;k<5;k++) B(.44,.07,.7,steel,x-.2,1.6+k*2.3,4);
    const disc=C(2.35,2.35,.2,char,x-.08,5.6,0,undefined,36); disc.rotation.z=PI/2; const t=add(new THREE.TorusGeometry(2.3,.14,8,40),chrome,x-.2,5.6,0); t.rotation.y=PI/2;
    const w=group(x-.2,5.6,0); w.rotation.x=PI/4; B(.16,2.3,.5,white,0,0,0,w); for(const s of [-1,1]) for(const d of [-1,1]){ const j=B(.16,.85,.34,white,0,s*1.45,d*.36,w); const e=B(.16,.6,.36,white,0,s*1.1,d*.24,w); e.rotation.x=-s*d*.7; } }

  // hall roof: three glazed monitors, exhaust fans, rooftop units
  const monZ=[-10.4,0,10.4];
  for(const x of [-18.6,-13.9]) { const len=22; B(2.4,.7,len,white,x,HH+.4,0);
    for(const s of [-1,1]) for(let k=0;k<14;k++){ const g=B(1.4,.1,1.4,k%2?glass:glassL,x+s*.6,HH+1.13,-len/2+.8+k*1.57); g.rotation.z=-s*.5; }
    for(const s of [-1,1]) for(let k=0;k<=14;k++){ const g=B(1.48,.14,.12,white,x+s*.6,HH+1.15,-len/2+.02+k*1.57); g.rotation.z=-s*.5; } B(.26,.16,len+.2,silver,x,HH+1.5,0);
    for(const e of [-1,1]) extrude([[-1.2,0],[1.2,0],[0,.72]],.1,white,0,group(x,HH+.72,e*(len/2-.05)),0); }
  const ac=(x,z)=>{ B(2.6,.2,2.2,steel,x,HH+.2,z); B(2.4,1.3,2,whiteD,x,HH+.95,z); for(const d of [-.58,.58]){ C(.5,.5,.12,char,x+d,HH+1.66,z,undefined,18); for(let k=0;k<3;k++){ const f=B(.9,.05,.13,silver,x+d,HH+1.75,z); f.rotation.y=k*PI/3; } } for(let k=0;k<5;k++) for(const s of [-1,1]) B(2.0,.09,.08,silverD,x,HH+.5+k*.2,z+s*1.02); };
  for(const z of [-12.8,12.8]){ ac(-10.4,z); ac(-7,z); }
  for(const x of [-20.1,-16.25]) for(const z of [-9,-3,3,9]){ C(.4,.5,.6,silver,x,HH+.4,z,undefined,14); C(.62,.62,.14,whiteD,x,HH+.95,z,undefined,14); C(.3,.3,.3,silverD,x,HH+.75,z,undefined,10); }
  for(let k=0;k<10;k++) B(16,.03+.04,.05,silver,-12.4+.2,HH+.12,-13.5+k*3,undefined,0);
  for(const z of [-10,-6.6,6.6,10]) { B(1.1,.4,1.1,white,-10.8,HH+.28,z); B(.9,.12,.9,glassL,-10.8,HH+.52,z); }

  // ---------- round showroom ----------
  const N=48, R1=12, R2=11.3, st=2*PI/N, vis=(a,r)=>CX+Math.cos(a)*r>X1-.2;
  C(13.6,13.9,.35,whiteD,CX,.45,0,undefined,64); C(R1,R1,6.6,glass,CX,3.8,0,undefined,N); C(12.5,12.5,.5,char,CX,.8,0,undefined,N);
  for(let i=0;i<N;i++){ const a=i*st; if(!vis(a,R1)) continue; const cw=2*R1*Math.tan(st/2);
    ring(R1+.1,a,3.9,.36,6.3,.14,white); ring(R1-.02,a+st/2,2.9,.14,.11,cw,silver); ring(R1-.02,a+st/2,5.2,.14,.11,cw,silver); ring(R1-.02,a+st/2,1.12,.2,.16,cw,silver); }
  // floor band: white slab, team ring, silver lips
  lathe([[11,6.7],[12.9,6.7],[13.1,6.85],[13.1,8.3],[12.9,8.45],[11,8.45]],white,N);
  for(let i=0;i<N;i++){ const a=(i+.5)*st; if(!vis(a,13)) continue; ring(13.12,a,7.6,.16,.95,2*13.2*Math.sin(st/2)-.06,team,.02); ring(13.1,a,6.98,.2,.1,1.74,silver,0); ring(13.1,a,8.22,.2,.1,1.74,silver,0); add(bulb,lamp,CX+Math.cos(a)*12.55,6.66,Math.sin(a)*12.55); }
  C(R2,R2,5,glass,CX,10.9,0,undefined,N);
  for(let i=0;i<N;i++){ const a=i*st, cw=2*R2*Math.tan(st/2); ring(R2+.1,a,10.8,.34,5,.13,white); ring(R2-.02,a+st/2,9.9,.14,.1,cw,silver); ring(R2-.02,a+st/2,11.8,.14,.1,cw,silver); ring(R2-.02,a+st/2,8.6,.2,.2,cw,silver); }
  // balcony glass rail on the slab edge
  for(let i=0;i<N;i++){ const a=(i+.5)*st; if(!vis(a,13)) continue; ring(12.8,a,9.0,.05,1.0,1.62,glassL,0); ring(12.8,a,9.55,.12,.09,1.72,chrome,0); ring(12.8,a-st/2,9.0,.08,1.15,.08,chrome,0); }
  // slim outer columns carrying the disc
  for(let i=0;i<N;i+=3){ const a=(i+1.5)*st; if(CX+Math.cos(a)*13.5<X1+1.2||Math.abs(Math.sin(a))<.25&&Math.cos(a)>0) continue; const x=CX+Math.cos(a)*13.55,z=Math.sin(a)*13.55; C(.24,.24,13.1,white,x,7.1,z,undefined,14); C(.4,.46,.5,silver,x,.8,z,undefined,14); C(.62,.26,.6,silver,x,13.3,z,undefined,14); }

  // ---------- big disc roof ----------
  const DR=15.25;
  lathe([[10.8,13],[12,13.05],[DR-.3,13.7],[DR,13.9],[DR,16.3],[DR-.15,16.5],[DR-.7,16.5],[DR-.75,16.05],[5,16.65],[0,16.7]],white,N*2);
  for(let i=0;i<N;i++){ const a=(i+.5)*st; const L=8.9, o=ring(9.95,a,16.41,L,.07,.09,silver,0); o.rotation.z=0; o.rotation.set(0,-a,-.0618,'YXZ'); add(bulb,lamp,CX+Math.cos(a)*(DR-.4),16.56,Math.sin(a)*(DR-.4)); add(bulb,lamp,CX+Math.cos(a)*(DR-.1),13.86,Math.sin(a)*(DR-.1));
    const f=C(.24,.24,.1,lamp,CX+Math.cos(a)*13,13.22,Math.sin(a)*13,undefined,12); }
  for(const y of [14.05,16.2]){ const t=add(new THREE.TorusGeometry(DR+.02,.1,8,96),chrome,CX,y,0); t.rotation.x=PI/2; }
  // concentric dark/silver rings on the deck
  for(const [r,w,m] of [[13.4,.42,teamS],[8.4,.16,silverD]]) for(let i=0;i<N;i++){ const a=i*st, y=16.05+(DR-.75-r)*.0632; ring(r,a,y+.05,w,.14,2*(r+w/2)*Math.sin(st/2)+.01,m,0); }
  // rim: lettering at the front, team panels on both sides, silver panels behind
  word('AUTO SALES',(u,v)=>{ const a=-u/(DR+.1), n=V(Math.cos(a),0,Math.sin(a)); return [V(CX,14.38+v,0).addScaledVector(n,DR+.07),n]; },1.75,1.45,.75,.36,.2,char);
  for(let i=0;i<N;i++){ const a=(i+.5)*st, c=Math.cos(a); if(c>.62) continue; ring(DR,a,15.12,.16,1.5,1.9,c>-.62?team:silver,.02); }
  // alternating silver sectors on the deck, hatches and small vents
  for(let i=0;i<24;i+=2){ const y=r=>16.05+(DR-.75-r)*.0632+.03; add(new THREE.LatheGeometry([[13.15,y(13.15)],[8.55,y(8.55)]].map(p=>new THREE.Vector2(...p)),4,i*2*st+PI/2,2*st),silver,CX,0,0).material.side=THREE.DoubleSide; }
  for(let i=0;i<16;i++){ const a=(i+.5)*PI/8; C(.3,.36,.4,silver,CX+Math.cos(a)*7.2,16.7,Math.sin(a)*7.2,undefined,12); C(.46,.46,.1,char,CX+Math.cos(a)*7.2,16.95,Math.sin(a)*7.2,undefined,12); }
  for(let i=0;i<N;i++){ const a=i*st; ring(DR-.7+.0,a,16.3,.12,.5,.14,silverD,0); }
  // raised glass drum under the wheel
  C(5,5,.75,glass,CX,16.95,0,undefined,32); for(let i=0;i<32;i++) ring(5,(i+.5)*2*PI/32,16.95,.16,.75,.1,white,0); C(5.35,5.35,.3,white,CX,17.4,0,undefined,40); C(4.6,4.9,.2,silver,CX,17.62,0,undefined,40);

  // ---------- giant steering wheel ----------
  const TL=.62, WR=7.9, w=group(CX+1.2,22.35,0); w.rotation.z=-TL;                      // local +Y faces street and sky, local +X = bottom of the wheel
  const tor=(r,t,m,arc=2*PI,a0=0,y=0,seg=80)=>{ const g=new THREE.TorusGeometry(r,t,14,seg,arc); g.rotateX(PI/2); g.rotateY(-a0); return add(g,m,0,y,0,w); };
  tor(WR,.82,rim); tor(WR-.66,.24,chrome,2*PI,0,.42);
  for(const a of [.76*PI,1.24*PI]) tor(WR,.9,teamS,.7,a-.35,0,14);                   // grips
  for(let k=0;k<48;k++){ const a=k/48*2*PI; const m=add(cy(.055,.055,.42,6),chrome,Math.cos(a)*(WR+.42),.68,Math.sin(a)*(WR+.42),w); m.rotation.set(PI/2,0,-0); m.rotation.y=0; m.lookAt; m.quaternion.setFromUnitVectors(V(0,1,0),V(-Math.sin(a),0,Math.cos(a))); }
  const spoke=a=>{ const g=group(0,0,0,w); g.rotation.y=-a; const sh=new THREE.Shape([[1.5,-1.35],[4.2,-.85],[WR-.3,-1.1],[WR-.3,1.1],[4.2,.85],[1.5,1.35]].map(p=>new THREE.Vector2(...p))), h=new THREE.Path([[3.3,-.34],[WR-1.5,-.42],[WR-1.5,.42],[3.3,.34]].map(p=>new THREE.Vector2(...p))); sh.holes.push(h);
    const e=new THREE.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1}); e.rotateX(-PI/2); add(e,chrome,0,-.2,0,g); for(const s of [-1,1]) for(let k=0;k<3;k++) C(.14,.14,.14,dark,2.75+k*.0,.44,s*(.2+k*.32),g,10); };
  spoke(0); spoke(PI/2); spoke(-PI/2);
  C(2.5,2.7,1.0,rim,0,.1,0,w,40); C(2.05,2.35,.4,chrome,0,.75,0,w,40); C(1.75,1.85,.3,teamS,0,1.02,0,w,40);
  // plain key-shaped emblem on the hub
  { const e=group(0,1.2,0,w); const t=add(new THREE.TorusGeometry(.52,.17,8,24),lamp,-.7,0,0,e); t.rotation.x=PI/2; B(1.6,.18,.3,lamp,.55,0,0,e); B(.22,.18,.42,lamp,.75,0,-.32,e); B(.22,.18,.42,lamp,1.2,0,-.32,e); }
  // steering column down to the drum
  { const n=V(Math.sin(TL),Math.cos(TL),0), q=V(CX+1.2,22.35,0), L=(22.35-17.3)/n.y; const at=(d,r0,r1,h,m)=>{ const o=add(cyl(r0,r1,h,28),m,0,0,0); o.position.copy(q).addScaledVector(n,-d); o.quaternion.setFromUnitVectors(V(0,1,0),n); };
    at(L/2,.85,.95,L+.6,silver); at(1.1,1.7,1.15,1.6,char); at(L-1.6,1.3,1.6,2.2,char); for(let k=0;k<5;k++) at(2.3+k*.36,1.02,1.02,.12,silverD);
    const px=CX+1.2-n.x*L; C(1.9,2.6,.7,white,px,17.95,0,undefined,32); 
    for(const s of [-1,1]){ const a=V(px+2.6,17.6,s*2.9), b=q.clone().addScaledVector(n,-1.0); b.z=s*.9; const d=b.clone().sub(a), o=add(cyl(.17,.2,d.length(),10),silver); o.position.copy(a).addScaledVector(d,.5); o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); C(.42,.5,.3,silverD,a.x,17.75,a.z,undefined,12); }
  }

  // ---------- entrance portal ----------
  { const x=19.4; for(const s of [-1,1]) B(2.6,5.4,.7,white,x,3,s*3.6); B(2.9,1.3,8.2,white,x,6.05,0); B(.2,.8,7.2,team,x+1.45,6.05,0); B(3.1,.14,8.5,silverD,x,6.75,0);
    B(.3,5,6.5,glass,x+.6,2.9,0); for(let k=0;k<=6;k++) B(.2,5,.12,k==3?silver:white,x+.8,2.9,-3.2+k*1.0667); for(const y of [.6,3.3,5.2]) B(.18,.12,6.5,silver,x+.82,y,0); for(const s of [-1,1]) B(.22,1.5,.1,chrome,x+.84,1.8,s*.3);
    for(let k=0;k<6;k++) C(.16,.16,.1,lamp,x+1.0,5.42,-2.5+k,undefined,10); B(1.0,.1,6.6,concD,x+1.9,.33,0); for(const s of [-1,1]) for(const y of [1.6,3,4.4]) B(2.0,.08,.12,silver,x,y,s*3.98); }
}});
