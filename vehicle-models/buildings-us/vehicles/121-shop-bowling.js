registerVehicle({ id:'shop-bowling', name:'Bowling Alley', nation:'United States', role:'Business: vaulted lane hall with a giant pin and ball', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats, team} = K;
  // ---------- palette ----------
  const turq = paint(0x1fa7a4), turqD = paint(0x178885), turqL = paint(0x35bcb6), orange = paint(0xee7a1c), orangeD = paint(0xc95f12),
        cream = paint(0xefe6d2), creamD = paint(0xd5c9b0), conc = paint(0xb9b3a5), concD = paint(0x928d82), metal = paint(0x9aa3a5), white = paint(0xf7f4ec);
  const glass = mats.glass, dark = mats.dark, lamp = mats.lamp, steel = mats.steel;
  const gloss = M(0xfaf7ef, {roughness:0.35, flatShading:false}), ballM = M(0xf07818, {roughness:0.25, flatShading:false}), ballS = M(0xffa850, {roughness:0.3, flatShading:false});
  const teamS = team;
  const G = {}; const bx = (w,h,d,b=0.03) => G[[w,h,d,b].map(v=>+v.toFixed(3))] || (G[[w,h,d,b].map(v=>+v.toFixed(3))] = box(w,h,d,b));
  const B = (w,h,d,m,x,y,z,p,b) => add(bx(w,h,d,b), m, x,y,z,p);
  // extrude an outline given in (z,y) along X from x0 to x1
  const alongX = (pts, x0, x1, mat, parent) => { const g = group((x0+x1)/2,0,0,parent); g.rotation.y = Math.PI/2; return extrude(pts.map(([z,y])=>[-z,y]), x1-x0, mat, 0, g, 0); };
  const Y = new THREE.Vector3(0,1,0);
  const rod = (a,b,r,mat,p,seg=6) => { const A=new THREE.Vector3(...a), C=new THREE.Vector3(...b), d=C.clone().sub(A), L=d.length(); const m=add(cyl(r,r,L,seg),mat,0,0,0,p); m.position.copy(A).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(Y,d.normalize()); return m; };

  // ---------- pad ----------
  B(44,.3,32,conc, 0,.15,0, undefined, .05);
  B(.07,.05,31.6, concD, 18.3,.32,0); for(let i=0;i<16;i++) B(3.4,.05,.07, concD, 20.15,.32,-15+i*2);
  for(const s of [-1,1]) for(let i=0;i<20;i++) B(.07,.05,.8,concD,-20.4+i*1.5,.32,s*15.55);

  // ---------- lane hall ----------
  const HX0=-21, HX1=7, W=15, EV=8.6, RISE=8, R=(W*W+RISE*RISE)/(2*RISE), YC=EV+RISE-R, A=Math.asin(W/R), N=24, bays=4, BP=7;
  const arc = (r,n=N,a=A) => Array.from({length:n+1},(_,i)=>{ const t=-a+2*a*i/n; return [Math.sin(t)*r, YC+Math.cos(t)*r]; });
  alongX([[W-.3,.3],...arc(R-.3).reverse(),[-W+.3,.3]], HX0, HX1, cream);
  // roof skin panels, three close turquoise tones
  const seg = 2*A/N, chord = 2*R*Math.sin(seg/2)+.03, tones=[turq,turqL,turq,turqD];
  for(let b=0;b<bays;b++) for(let i=0;i<N;i++){ const t=-A+seg*(i+.5), r=R*Math.cos(seg/2)-.12;
    const m = B(BP-.02,.26,chord, tones[(i*3+b*5+(i*b)%3)%4], HX0+BP*(b+.5), YC+Math.cos(t)*r, Math.sin(t)*r, undefined, 0); m.rotation.x = t; }
  // standing seams + big orange arch ribs with legs to the ground
  const band = (x0,x1,ra,rb,mat,a=A) => alongX([...arc(rb,N,a), ...arc(ra,N,a).reverse()], x0, x1, mat);
  for(let b=0;b<bays;b++) for(let k=1;k<7;k++) band(HX0+BP*b+k-.04, HX0+BP*b+k+.04, R-.05, R+.08, turqD);
  for(let b=0;b<=bays;b++){ const x=HX0+BP*b + (b==0?.1:b==bays?-.1:0);
    band(x-.32,x+.32,R-.3,R+.42,orange); band(x-.16,x+.16,R+.4,R+.5,white);
    for(const s of [-1,1]){
      const leg = extrude([[-.3,0],[.62,0],[.2,EV-.2],[.2,EV+.35],[-.3,EV+.35]].map(([a,y])=>[a,y+.3]), .7, orange, 0, group(x,0,s*W), .04); leg.parent.rotation.y = s>0?-Math.PI/2:Math.PI/2;
      B(1.1,.7,1.1,concD, x,.6,s*(W+.35)); B(.3,.5,.12,lamp, x,4.6,s*(W+.55)); B(.42,.1,.2,dark, x,4.92,s*(W+.5));
    } }
  // eave gutters, side walls
  const diamond = bx(1.3,1.3,.12,.02), diamondS = bx(.6,.6,.1,.02), louv = bx(2.1,.07,.16,0);
  for(const s of [-1,1]){
    B(28,.28,.4,white, -7,EV+.02,s*(W+.12)); B(28,1.0,.24,concD, -7,.8,s*(W-.2));
    for(let b=0;b<bays;b++){ const cx=HX0+BP*(b+.5), z=s*(W-.3);
      B(6.3,1.25,.34,team, cx,7.55,z+s*.05); B(6.3,.12,.42,white, cx,6.86,z+s*.05); B(6.3,.12,.42,white, cx,8.24,z+s*.05);
      B(6.3,2.9,.18,turq, cx,2.85,z+s*.02);                                      // lower turquoise dado with diamonds
      B(6.3,.14,.3,white, cx,4.36,z+s*.05); 
      for(let k=0;k<4;k++){ const dx=cx-2.34+k*1.56; const d=add(diamond,k%2?orange:white,dx,2.85,z+s*.12); d.rotation.z=Math.PI/4; const e=add(diamondS,k%2?white:orange,dx,2.85,z+s*.17); e.rotation.z=Math.PI/4; }
      for(let k=0;k<3;k++){ const wx=cx-2.05+k*2.05;                             // clerestory windows
        B(1.8,1.75,.14,white, wx,5.6,z+s*.03); B(1.56,1.5,.14,glass, wx,5.6,z+s*.07); B(.07,1.5,.1,white, wx,5.6,z+s*.13); B(1.56,.07,.1,white, wx,5.75,z+s*.13); B(1.95,.1,.34,creamD, wx,4.68,z+s*.12); }
    }
    for(const x of [-20.2,6.1]){ add(cyl(.11,.11,8,8),metal,x,4.4,s*(W+.1)); for(const y of [1.6,4.6,7.6]) B(.34,.1,.3,steel,x,y,s*(W+.05)); }
    for(let b=0;b<bays;b++){ const cx=HX0+BP*(b+.5); for(let k=0;k<5;k++) B(.1,2.8,.12,turqD, cx-3.12+k*1.56,2.85,s*(W-.17)); for(let k=0;k<13;k++) B(.12,.5,.1,k%2?orange:white, cx-2.94+k*.49,6.6-.02,s*(W-.13)); B(6.3,.12,.3,creamD,cx,1.36,s*(W-.15)); for(let k=0;k<2;k++) B(.24,.4,.3,lamp,cx-1.03+k*2.06,5.6,s*(W-.12)); }
    // side exit
    const ex=-14+3.5+3.5-7.0; B(1.5,2.6,.3,orangeD, ex+1.2,1.6,s*(W-.1)); B(1.24,2.35,.16,steel, ex+1.2,1.48,s*(W+.05)); B(1.9,.12,1.0,white, ex+1.2,3.05,s*(W+.3)); B(.3,.08,.12,lamp, ex+1.6,1.4,s*(W+.13));
  }

  // ---------- giant BOWL lettering bent over both roof slopes ----------
  const L = { B:[[0,0,0,1],[0,1,.8,1],[0,.53,.85,.53],[0,0,.85,0],[.85,1,.97,.88],[.97,.88,.97,.65],[.97,.65,.85,.53],[.85,.53,1,.4],[1,.4,1,.13],[1,.13,.85,0]],
    O:[[.2,0,.8,0],[.8,0,1,.2],[1,.2,1,.8],[1,.8,.8,1],[.8,1,.2,1],[.2,1,0,.8],[0,.8,0,.2],[0,.2,.2,0]],
    W:[[0,1,.22,0],[.22,0,.5,.72],[.5,.72,.78,0],[.78,0,1,1]], L:[[0,1,0,0],[0,0,.95,0]] };
  const surf = (u,t,s,off) => { const a=t/R, r=R+off; return new THREE.Vector3(u, YC+Math.cos(a)*r, s*Math.sin(a)*r); };
  const stroke = (x1,t1,x2,t2,s,w,th,off,mat) => { const n=Math.max(1,Math.round(Math.abs(t1-t2)/1.25)), len=Math.hypot(x2-x1,t2-t1);
    for(let i=0;i<n;i++){ const f0=i/n,f1=(i+1)/n, p=surf(x1+(x2-x1)*f0,t1+(t2-t1)*f0,s,off), q=surf(x1+(x2-x1)*f1,t1+(t2-t1)*f1,s,off);
      const d=q.clone().sub(p), l=d.length(); d.normalize(); const mid=p.clone().add(q).multiplyScalar(.5), nn=new THREE.Vector3(0,mid.y-YC,mid.z).normalize(), side=new THREE.Vector3().crossVectors(d,nn).normalize(); nn.crossVectors(side,d);
      const ext=(i==0?w*.36:0)+(i==n-1?w*.36:0), m=B(+(l+ext+.02).toFixed(2),th,w,mat,0,0,0,undefined,0);
      const sh=((i==n-1?w*.36:0)-(i==0?w*.36:0))/2; m.position.copy(mid).addScaledVector(d,sh); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d,nn,side)); } };
  const LW=4.5, LH=8.6, T0=2.9;
  for(const s of [-1,1]) 'BOWL'.split('').forEach((c,i)=>{ const cx = s*(-10.5+7*i)-7;
    for(const [x1,y1,x2,y2] of L[c]){ const X=x=>cx+s*(x-.5)*LW, T=y=>T0+(1-y)*LH; 
      stroke(X(x1),T(y1),X(x2),T(y2),s,1.5,.3,.12,orangeD); stroke(X(x1),T(y1),X(x2),T(y2),s,1.12,.3,.26,white); } });

  // ---------- ridge: skylight monitor + vents ----------
  const top=YC+R;
  for(let b=0;b<bays;b++){ const cx=HX0+BP*(b+.5);
    B(5.6,.5,2.2,white, cx,top+.15,0); 
    for(let k=0;k<4;k++) for(const s of [-1,1]){ const g=B(1.2,.1,1.12,glass, cx-2.05+k*1.37,top+.55,s*.5); g.rotation.x=s*.3; }
    B(5.5,.14,.16,white, cx,top+.72,0);
  }
  // chaser bulbs along every orange rib, hooded roof vents near the eaves, ridge catwalk rail
  const bulb=new THREE.SphereGeometry(.13,8,6), hood=bx(1.1,.5,.8,.04), hoodT=bx(1.3,.1,1.0,.02), slat=bx(.95,.06,.1,0);
  for(let b=0;b<=bays;b++){ const x=HX0+BP*b + (b==0?.1:b==bays?-.1:0); for(let i=0;i<=44;i++){ const a=-A+.03+(2*A-.06)*i/44; add(bulb,lamp,x,YC+Math.cos(a)*(R+.54),Math.sin(a)*(R+.54)); } }
  for(const s of [-1,1]) for(let b=0;b<bays;b++) for(const dx of [-2,0,2]){ const a=14.6/R, g=group(HX0+BP*(b+.5)+dx, YC+Math.cos(a)*(R+.2), s*Math.sin(a)*(R+.2)); g.rotation.x=s*a;
    add(hood,white,0,.1,0,g); add(hoodT,turqD,0,.4,0,g); for(let k=0;k<3;k++) add(slat,dark,0,-.03+k*.13,s*.4,g); }
  for(const s of [-1,1]){ for(let k=0;k<=22;k++) add(G.post||(G.post=cyl(.035,.035,1.1,5)),metal,HX0+.9+k*1.2,top+.62,s*1.45); for(const y of [.72,1.14]) rod([HX0+.9,top+y,s*1.45],[HX0+27.3,top+y,s*1.45],.035,metal); B(27,.08,.7,steel,-7,top+.12,s*1.3); }
  // ---------- end gables ----------
  for(const [x,s] of [[HX1,1],[HX0,-1]]){
    band(x-.05+(s>0?0:-.12),x+.17+(s>0?0:-.12),R-1.5,R-.3,turq);
  }
  // rear gable detail
  { const x=HX0-.1; B(.24,1,29,concD, x,.8,0);
    for(let i=0;i<9;i++){ const z=-12.8+i*3.2, h=YC+Math.sqrt((R-1.6)**2-z*z); if(h>9.2) B(.16,h-8.9,.18,orange, x-.04,(h+8.9)/2,z); B(.14,7.6,.14,creamD, x-.02,4.7,z); }
    B(.3,1.2,28.6,team, x,8.2,0); B(.36,.14,28.8,white, x,7.55,0); B(.36,.14,28.8,white, x,8.85,0);
    B(.3,4.7,5.4,orangeD, x-.02,2.65,-7); for(let k=0;k<9;k++) B(.16,.44,4.8,k%2?metal:cream, x-.16,.6+k*.48,-7); B(1.0,.2,6.2,white, x-.35,5.2,-7);
    for(const z of [1.5,11]){ B(.24,2.8,1.7,orangeD, x-.04,1.7,z); B(.14,2.5,1.4,steel, x-.14,1.56,z); B(.8,.14,2.1,white, x-.35,3.25,z); B(.24,.25,.4,lamp,x-.04,3.8,z); }
    for(const z of [4,6.4,8.8]){ B(.2,2.1,1.9,white, x-.02,5.4,z); for(let k=0;k<8;k++) B(.12,.12,1.6,steel, x-.13,4.55+k*.24,z); }
    B(.7,1.6,1.1,metal,x-.4,1.3,4); B(.7,1.2,.8,metal,x-.4,1.1,5.4); add(cyl(.06,.06,3.4,6),steel,x-.3,3.7,4.1);
    for(const d of [-.3,.3]) B(.08,13,.08,metal,x-.35,6.9,-3+d); for(let k=0;k<32;k++) B(.06,.05,.6,metal,x-.35,.7+k*.4,-3); for(let k=0;k<5;k++) B(.4,.08,.7,steel,x-.18,1.5+k*2.9,-3);
    const c=add(cyl(2.3,2.3,.3,28),white, x-.02,11.6,0); c.rotation.z=Math.PI/2; const c2=add(cyl(1.95,1.95,.3,28),turqD, x-.08,11.6,0); c2.rotation.z=Math.PI/2;
    for(let k=0;k<3;k++){ const h=add(cyl(.34,.34,.3,14),dark, x-.14,11.6+[.75,.75,-.1][k],[-.55,.55,.2][k]); h.rotation.z=Math.PI/2; }
  }
  // front gable: glazed fan above the lobby
  { const x=HX1+.1;
    alongX([...arc(R-1.9,18,.62)], x-.1, x+.12, glass);
    for(let k=0;k<11;k++){ const a=-.6+k*.12, r=R-1.8; const y1=YC+Math.cos(a)*r, z1=Math.sin(a)*r; rod([x+.13,9.6,z1*.25],[x+.13,y1,z1],.1,white,undefined,4); }
    B(.35,.35,19,white, x+.05,YC+Math.cos(.62)*(R-1.9),0);
    B(.3,1.2,10.6,team, x,7.55,-9.3); B(.36,.13,10.6,white,x+.02,6.86,-9.3); B(.36,.13,10.6,white,x+.02,8.24,-9.3);
    B(.2,6.2,10.6,turq,x-.02,3.6,-9.3); B(.24,1,10.6,concD,x,.8,-9.3);
    for(let r=0;r<3;r++) for(let k=0;k<6;k++){ const d=add(diamond,(k+r)%2?orange:white,x+.12,2.3+r*1.62,-13.6+k*1.7); d.rotation.set(Math.PI/4,0,0); d.geometry=bx(.12,1.05,1.05,.02); }
  }

  // atomic starbursts: sunk hub plus spikes; ax = outward axis
  const burst=(x,y,z,ax,r,p)=>{ const g=group(x,y,z,p); if(ax=='x') g.rotation.y=Math.PI/2; if(ax=='-x') g.rotation.y=-Math.PI/2; if(ax=='-z') g.rotation.y=Math.PI;
    for(let k=0;k<12;k++){ const a=k/12*Math.PI*2, l=k%2?r*.62:r; const m=add(cyl(.02,.13,l,5),k%2?white:orange,Math.cos(a)*l/2,Math.sin(a)*l/2,.02,g); m.rotation.z=a-Math.PI/2; const e=add(bulb,k%2?orange:lamp,Math.cos(a)*l,Math.sin(a)*l,.02,g); }
    const h=add(cyl(.36,.36,.3,14),orangeD,0,0,.05,g); h.rotation.x=Math.PI/2; };
  for(const z of [-9.4,9.4]) burst(HX0-.24,10.4,z,'-x',1.35);
  // ---------- lobby ----------
  const LX=17, LZ0=-3.6, LZ1=15.2, LC=(LZ0+LZ1)/2, LD=LZ1-LZ0;
  B(LX-7,8,LD,cream, (LX+7)/2,4.3,LC);
  B(LX-7+.1,.8,LD+.12,concD, (LX+7)/2,.7,LC);
  // front glass wall, zigzag mullions
  B(.2,6.2,LD-1.2,glass, LX+.04,4.2,LC);
  for(let k=0;k<=12;k++) B(.26,6.3,.13,white, LX+.1,4.2,LZ0+.6+k*(LD-1.2)/12);
  for(const y of [1.1,3.4,5.4,7.3]) B(.24,.13,LD-1.0,white, LX+.1,y,LC);
  for(const z of [LZ0+.35,LZ1-.35]) B(.5,8,.8,orange, LX+.02,4.3,z);
  // two entrances
  for(const z of [LC-4.7,LC+4.7]){ B(.9,3.3,4.2,orange, LX+.35,1.95,z); B(.9,.3,4.6,white, LX+.42,3.72,z); for(let k=0;k<4;k++){ B(.14,2.7,.86,glass, LX+.83,1.7,z-1.42+k*.95); B(.18,2.8,.09,white, LX+.85,1.7,z-1.9+k*.95); B(.08,.7,.06,steel, LX+.95,1.6,z-1.1+k*.95-(k%2?.6:0)); } B(1.6,.12,4.4,concD,LX+1.2,.36,z); }
  // lobby sides
  for(const [z,s] of [[LZ1,1],[LZ0,-1]]){ const c=12;
    B(9.4,1.2,.24,team, c,7.55,z+s*.04); B(9.4,.13,.3,white,c,6.86,z+s*.05); B(9.4,.13,.3,white,c,8.2,z+s*.05);
    B(9.2,5.4,.16,turqL, c,3.9,z); for(let k=0;k<18;k++) add(bulb,lamp,7.75+k*.5,7.55,z+s*.17);
    for(let k=0;k<5;k++) B(.12,5.4,.24,orange,7.6+k*2.2,3.9,z);
    for(let k=0;k<4;k++){ const x=8.7+k*2.2; B(1.8,4.1,.2,white, x,4.1,z+s*.04); B(1.55,3.85,.2,glass, x,4.1,z+s*.09); B(.08,3.85,.12,white,x,4.1,z+s*.17); for(const y of [3,4.6]) B(1.55,.08,.12,white,x,y,z+s*.17); B(1.95,.12,.4,creamD,x,2.0,z+s*.14); }
  }
  // folded-plate googie roof, raked up toward the street
  const FR=group(7.3,8.3,0); FR.rotation.z=.085;
  const FN=5, FP=(LD+.6)/FN, FZ=LZ0-.3, FH=2.3, FL=14.15, ang=Math.atan2(FH,FP/2), sl=Math.hypot(FH,FP/2);
  const zig=[]; for(let i=0;i<=FN*2;i++) zig.push([FZ+i*FP/2, i%2?FH:0]);
  { const g=alongX([...zig.map(([z,y])=>[z,y-.05]),[FZ+LD+.6,-.6],[FZ,-.6]], .1, LX-7.3, glass, FR); }
  for(let i=0;i<FN*2;i++){ const up=i%2==0, z=FZ+(i+.5)*FP/2; const mm=(i>>1)%2?white:orange;
    const p=B(FL,.3,sl+.12,mm, FL/2,FH/2+.12,z,FR,.02); p.rotation.x = up?-ang:ang;
    for(let k=1;k<9;k++){ const q=B(.07,.09,sl-.1,(i>>1)%2?creamD:orangeD, k*FL/9,FH/2+.12+.19*Math.cos(ang),z+(up?-1:1)*.19*Math.sin(ang),FR,0); q.rotation.x=up?-ang:ang; }
    const f=B(.22,.62,sl+.2,turqD, FL+.05,FH/2+.1,z,FR,.02); f.rotation.x = up?-ang:ang;      // front edge
    for(let k=0;k<6;k++){ const t=(k+.5)/6-.5; add(G.bulb||(G.bulb=new THREE.SphereGeometry(.15,8,6)),lamp, FL+.2, FH/2+.1+(up?1:-1)*t*FH, z+t*FP/2, FR); }
  }
  for(let i=0;i<FN;i++) B(FL,.16,.22,turqD, FL/2,FH+.32,FZ+(i+.5)*FP,FR);
  for(let i=0;i<FN;i++) for(const x of [18.2,19.8]){ const c=add(cyl(.28,.34,.5,10),lamp,x-7.3,FH-.35,FZ+(i+.5)*FP,FR); }
  // V columns at the canopy edge
  for(let i=1;i<FN;i++){ const z=FZ+i*FP; for(const s of [-1,1]) rod([20.6,.3,z],[20.6,10.55,z+s*1.0],.2,white,undefined,8); add(cyl(.45,.55,.4,10),orangeD,20.6,.5,z); }
  for(const [z,s] of [[FZ+.35,1],[FZ+LD+.25,-1]]){ rod([20.6,.3,z],[20.6,9.5,z],.2,white,undefined,8); add(cyl(.42,.42,.4,10),orangeD,20.6,.5,z+s*.12); }

  // ---------- giant ball on the lobby roof ----------
  const bc=[12.6,16.1,7.4], BR=4.9;
  add(cyl(2.6,3.0,4,24),turqD, bc[0],10.4,bc[2]); add(cyl(3.35,3.0,.5,24),white, bc[0],12.0,bc[2]); add(cyl(3.0,3.0,.35,24),orangeD, bc[0],12.4,bc[2]);
  add(new THREE.SphereGeometry(BR,40,28),ballM, ...bc);
  const dir=(az,el)=>new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)), C=new THREE.Vector3(...bc);
  const holeAt=(az,el,r)=>{ const d=dir(az,el), m=add(cyl(r,r,.3,22),dark,0,0,0); m.position.copy(C).addScaledVector(d,BR-.03); m.quaternion.setFromUnitVectors(Y,d); const o=add(new THREE.TorusGeometry(r,.1,6,22),ballS,0,0,0); o.position.copy(C).addScaledVector(d,BR+.06); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d); };
  holeAt(.72,1.02,.62); holeAt(1.32,.86,.62); holeAt(.98,.5,.74);

  // ---------- gigantic pin ----------
  const PX=14, PZ=-9.6, PY=1.7, PH=25.8, prof=[[0,.07],[.02,.082],[.15,.134],[.3,.163],[.39,.156],[.48,.128],[.575,.092],[.66,.072],[.72,.073],[.787,.083],[.88,.096],[.94,.085],[.975,.06],[.993,.032],[1,0]];
  const spl=new THREE.CatmullRomCurve3(prof.map(([y,r])=>new THREE.Vector3(r,y,0)),false,'centripetal').getPoints(120);
  const pr=y=>{ for(let i=1;i<spl.length;i++) if(spl[i].y>=y){ const a=spl[i-1],b=spl[i],f=(y-a.y)/Math.max(1e-6,b.y-a.y); return a.x+(b.x-a.x)*f; } return .004; };
  const lathe=(y0,y1,off,mat,n)=>{ const p=[]; if(off) p.push(new THREE.Vector2(pr(y0)*PH-.05,y0*PH)); for(let i=0;i<=n;i++){ const y=y0+(y1-y0)*i/n; p.push(new THREE.Vector2(Math.max(.001,pr(y)*PH+off),y*PH)); } if(off) p.push(new THREE.Vector2(pr(y1)*PH-.05,y1*PH)); return add(new THREE.LatheGeometry(p,40),mat,PX,PY,PZ); };
  add(new THREE.LatheGeometry(spl.map(v=>new THREE.Vector2(Math.max(0,v.x*PH),v.y*PH)),44),gloss,PX,PY,PZ);
  for(let k=0;k<36;k++){ const a=k/36*Math.PI*2; add(bulb,lamp,PX+Math.cos(a)*3.98,1.3,PZ+Math.sin(a)*3.98); add(bulb,lamp,bc[0]+Math.cos(a)*3.25,12.05,bc[2]+Math.sin(a)*3.25); }
  lathe(.655,.70,.07,teamS,5); lathe(.725,.77,.07,teamS,5); lathe(.0,.035,.05,orange,3); 
  add(cyl(4.6,4.9,.5,36),turqD,PX,.5,PZ); add(cyl(3.9,4.2,.6,36),white,PX,1.0,PZ); add(cyl(3.1,3.3,.5,36),orange,PX,1.5,PZ);
  for(let k=0;k<14;k++){ const a=k/14*Math.PI*2; const l=add(cyl(.2,.26,.35,8),dark, PX+Math.cos(a)*4.4,.9,PZ+Math.sin(a)*4.4); const e=add(cyl(.16,.16,.08,8),lamp, PX+Math.cos(a)*4.4,1.1,PZ+Math.sin(a)*4.4); }
}});
