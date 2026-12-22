registerVehicle({ id:'flats-loft', name:'Warehouse Lofts', nation:'United States', role:'Converted brick warehouse with loft apartments', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats, team} = K;
  const BRICK=paint(0x8e3a2a), BRICK2=paint(0x6f2b20), BRICK3=paint(0xa54c36), CONC=paint(0xb9b2a4), PAVE=paint(0xaaa498), STONE=paint(0xcfc4ac), ROOF=paint(0xaeaba1), SEAM=paint(0x8f8c84), SASH=paint(0xc3cfca),
    FR=M(0x1d2226,{roughness:.6}), GLASS=mats.glass, LIT=paint(0xe9c77c), WHITE=paint(0xf1ece0), METAL=paint(0x6b7f80), METAL2=paint(0x556769), TANK=paint(0xd5d3c8), RUST=paint(0x8a5a3c), STEEL=mats.steel, DARK=mats.dark, LAMP=mats.lamp,
    WOOD=paint(0xa87546), UNIT=paint(0xd2d2cc), YEL=paint(0xd9a520);
  const P2=Math.PI/2, T3=THREE.Vector3;
  const merge=L=>{ const P=[],N=[],U=[]; for(const [w,h,d,x,y,z,rx=0,rz=0] of L){ let g=new THREE.BoxGeometry(w,h,d); if(rx)g.rotateX(rx); if(rz)g.rotateZ(rz); g.translate(x,y,z); g=g.toNonIndexed();
      for(const v of g.attributes.position.array)P.push(v); for(const v of g.attributes.normal.array)N.push(v); for(const v of g.attributes.uv.array)U.push(v); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return g; };
  const shape=(pts,d,m,x,y,z,p)=>add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q=>new THREE.Vector2(...q))),{depth:d,bevelEnabled:false}),m,x,y,z,p);
  // round bar between two points
  const bar=(a,b,r,m,p,seg=6)=>{ const A=new T3(...a),B=new T3(...b),d=B.clone().sub(A),o=add(cyl(r,r,d.length(),seg),m,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,p); o.quaternion.setFromUnitVectors(new T3(0,1,0),d.normalize()); return o; };
  // ---- massing ----
  const X=13.4, Z=23.6, G0=.3, F0=5.1, H=4.1, NF=4, TOP=F0+H*NF, FRZ=2.5, RY=TOP+FRZ;
  const rect=o=>[[-X-o,-Z-o],[X+o,-Z-o],[X+o,Z+o],[-X-o,Z+o]];
  const ring=(o1,o2,y0,y1,m)=>{ const f=o=>rect(o).map(p=>new THREE.Vector2(p[0],-p[1])), s=new THREE.Shape(f(o1)); s.holes.push(new THREE.Path(f(o2))); const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-P2); return add(g,m,0,y0,0); };
  add(box(30,.3,50,.04),PAVE,0,.15,0);
  plate(rect(0),G0,TOP+.05,BRICK);
  plate(rect(.4),G0,1.0,CONC); plate(rect(.45),F0-.4,F0-.02,STONE);
  plate(rect(.38),TOP,TOP+.3,STONE);
  plate(rect(.22),TOP+.28,RY-.42,team);                     // painted wall band under the parapet
  plate(rect(.3),TOP+.46,TOP+.6,WHITE); plate(rect(.3),RY-.72,RY-.58,WHITE);
  plate(rect(.42),RY-.45,RY-.2,BRICK2); plate(rect(.55),RY-.22,RY,BRICK2); plate(rect(-.3),RY-.05,RY+.02,ROOF);
  ring(.3,-.3,RY,RY+.95,BRICK); ring(.45,-.45,RY+.95,RY+1.2,STONE);
  // ---- facades: local x along wall, z outwards ----
  const face=(x,z,ry)=>{ const g=group(x,0,z); g.rotation.y=ry; return g; };
  const BW=5.2, WW=4.1, WH=2.75, RISE=.55;
  // segmental arched steel window: outline, glass, grid
  const R=(WW*WW/4+RISE*RISE)/(2*RISE), a0=Math.asin(WW/2/R);
  const arched=(o,h0)=>{ const s=new THREE.Shape(), r=R+o, w=WW/2+o; s.moveTo(-w,-o*.0); s.lineTo(w,0); s.lineTo(w,h0); s.absarc(0,h0+RISE-R,r,P2-Math.asin(w/r),P2+Math.asin(w/r),false); s.lineTo(-w,0); return s; };
  const winG=h=>{ const gl=new THREE.ExtrudeGeometry(arched(0,h),{depth:.1,bevelEnabled:false}); const L=[]; const top=x=>h+RISE-R+Math.sqrt(R*R-x*x);
    for(let i=0;i<=6;i++){ const x=-WW/2+.05+(WW-.1)*i/6, t=i%6?top(x):h; L.push([i%3?.07:.16,t,.14,x,t/2,.1]); } const n=Math.round(h/.62); for(let j=0;j<=n;j++) L.push([WW,j==0||j==2?.15:.07,.13,0,.06+(h-.06)*j/n,.1]);
    const w=.8,a=[]; for(let i=0;i<8;i++){ const t=-a0+a0*2*(i+.5)/8; L.push([WW/8+.06,.15,.15,Math.sin(t)*(R-.06),h+RISE-R+Math.cos(t)*(R-.06),.1,0,-t]); }
    const so=arched(.02,h); const arch=[]; for(let i=0;i<11;i++){ const t=-a0*1.12+a0*2.24*(i+.5)/11; arch.push([WW*1.12/11-.03,.5,.2,Math.sin(t)*(R+.24),h+RISE-R+Math.cos(t)*(R+.24),.08,0,-t]); }
    return {gl,fr:merge(L),arch:merge(arch)}; };
  const WN=winG(WH), WG=winG(2.7), sill=box(WW+.5,.24,.42,.03), pane=new THREE.BoxGeometry(WW/6-.1,.56,.03), key=box(.42,.74,.34,.03);
  let sd=5; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const window_=(g,x,y,W,o=0)=>{ add(W.gl,GLASS,x,y,o,g); add(W.fr,SASH,x,y,o,g); add(W.arch,BRICK3,x,y,o,g); add(key,STONE,x,y+(W===WN?WH:2.7)+RISE+.24,o+.1,g); add(sill,STONE,x,y-.12,o+.16,g);
    if(rnd()<.3){ const c=Math.floor(rnd()*4), r=rnd()<.5?0:1; for(const k of [0,1]) add(pane,LIT,x-WW/2+.05+(WW-.1)*(c+k+.5)/6,y+.06+(.67)*(r+1.5),o+.115,g); } };
  // balcony
  const bl=[[4.3,.14,1.25,0,0,.62]], rl=[]; for(let i=0;i<=14;i++) rl.push([i%7?.04:.09,1.05,.05,-2.1+4.2*i/14,.55,1.2]); for(const y of [.12,.6,1.08]){ rl.push([4.28,y>1?.09:.05,.07,0,y,1.2]); for(const s of [-1,1]) rl.push([.07,y>1?.09:.05,1.2,s*2.1,y,.62]); }
  const br=[]; for(const x of [-1.8,1.8]) br.push([.1,1.3,.1,x,-.5,.5,.82]); const gBl=merge(bl), gRl=merge(rl), gBr=merge(br);
  const pilH=RY-TOP, pil=box(.95,TOP-F0+.1,.44,.04), pilB=box(1.1,F0-1.2,.6,.04), cap=box(1.15,.3,.62,.04), spand=new THREE.BoxGeometry(WW-.2,.34,.1), tie=cyl(.24,.24,.1,8), stud=new THREE.BoxGeometry(.5,.2,.1), corb=box(.32,.34,.3,0), post=box(.8,1.1,.86,.04);
  const canopy=(g,x,w)=>{ add(box(w,.22,1.05,.03),FR,x,4.05,.72,g); add(box(w+.06,.3,.1,.02),team,x,4.05,1.26,g); const m=[]; for(let i=0;i<=Math.round(w);i++) m.push([.06,.08,1,x-w/2+.06+(w-.12)*i/Math.round(w),4.18,.72]); add(merge(m),STEEL,0,0,0,g); for(const s of [-1,1]) bar([x+s*(w/2-.3),4.15,1.15],[x+s*(w/2-.3),5.0,.42],.04,FR,g); };
  const bays={front:[-20.4,-15.3,-10.2,-5.1,0,5.1,10.2,15.3,20.4]};
  const F=[ {g:face(X,0,P2),b:bays.front,L:47.2,bal:[1,2,6,7],k:0}, {g:face(-X,0,-P2),b:bays.front,L:47.2,bal:[2,3,5,6],k:1},
    {g:face(0,Z,0),b:[-10.2,-5.1,0,5.1,10.2],L:26.8,bal:[],k:2}, {g:face(0,-Z,Math.PI),b:[-10.2,-5.1,0,5.1,10.2],L:26.8,bal:[],k:2} ];
  for(const {g,b,L,bal,k} of F){ const n=b.length, blank=i=>k===2&&(i>0&&i<4);
    for(let i=0;i<=n;i++){ const x=i==0?-L/2+.42:i==n?L/2-.42:(b[i-1]+b[i])/2; add(pilB,BRICK2,x,1+(F0-1.2)/2,.12,g); if(!(k===2&&(i==2||i==3))){ add(pil,BRICK,x,F0+(TOP-F0)/2,.1,g); for(let f=0;f<NF;f++) add(tie,FR,x,F0+f*H-.0+3.75,.36,g).rotation.x=P2; } add(cap,STONE,x,F0+.1,.16,g); add(post,BRICK2,x,RY+.62,0,g); add(cap,STONE,x,RY+1.28,0,g); }
    b.forEach((x,i)=>{ for(let f=0;f<NF;f++){ const y=F0+.42+H*f; if(blank(i)) continue; window_(g,x,y,WN); if(f<NF-1){ add(spand,BRICK2,x,y+3.77,.0,g); for(const q of [-1.3,0,1.3]) add(stud,BRICK3,x+q,y+3.77,.05,g); } if(bal.includes(i)&&f>0){ add(gBl,FR,x,y-.05,0,g); add(gRl,FR,x,y,0,g); add(gBr,FR,x,y-.05,0,g); } }
      // ground floor
      if(k===0&&i===4){ add(box(4.3,3.5,.3,.03),FR,x,1.95,.1,g); add(box(3.9,3.1,.12,0),GLASS,x,1.9,.24,g); const m=[]; for(const q of [-1.9,-.95,0,.95,1.9]) m.push([.12,3.1,.12,x+q,1.9,.28]); m.push([3.9,.12,.12,x,2.75,.28]); add(merge(m),FR,0,0,0,g); for(const q of [-.14,.14]) add(box(.05,.9,.1,0),YEL,x+q,1.6,.36,g); canopy(g,x,5.6); add(box(4.6,.2,1.2,.02),CONC,x,.4,.9,g); }
      else if((k===0&&(i===1||i===7))||(k===1&&i%3===1)){ add(box(4.2,3.5,.24,.03),BRICK2,x,2,.06,g); const m=[]; for(let q=0;q<11;q++) m.push([3.8,.24,.12,x,.55+q*.29,.2]); add(merge(m),METAL,0,0,0,g); for(const s of [-1,1]) add(box(.24,3.4,.24,.02),YEL,x+s*2.02,2,.2,g); canopy(g,x,4.6); }
      else if(!blank(i)||i!==2) window_(g,x,1.35,WG,.03); else { add(box(1.8,2.7,.2,.02),FR,x,1.65,.1,g); add(box(1.5,2.4,.1,0),METAL2,x,1.6,.2,g); canopy(g,x,3); } });
    for(let i=0,m=Math.floor(L/.8);i<=m;i++) add(corb,BRICK2,-L/2+L*i/m,RY-.6,.34,g);
    // painted blank wall with block lettering
    if(k===2){ const w=14.6, y0=F0+.25, h=TOP-F0-.45, yc=y0+h/2; add(box(w,h,.16,.02),WHITE,0,yc,.06,g); add(box(w-.6,h-.6,.1,.02),team,0,yc,.14,g); add(box(w-1.2,h-1.2,.1,.02),WHITE,0,yc,.19,g);
      const S=[], lw=1.95, lh=6.2, t=.62, by=yc-1.6, zz=.28, B=(ww,hh,x,y)=>S.push([ww,hh,.12,x,y,zz]);
      'LOFTS'.split('').forEach((c,i)=>{ const x=(i-2)*2.5; const lf=()=>B(t,lh,x-lw/2+t/2,by+lh/2), tp=()=>B(lw,t,x,by+lh-t/2), md=(q=lw)=>B(q,t,x-(lw-q)/2,by+lh/2), bt=()=>B(lw,t,x,by+t/2);
        if(c==='L'){lf();bt();} if(c==='O'){lf();tp();bt();B(t,lh,x+lw/2-t/2,by+lh/2);} if(c==='F'){lf();tp();md(1.6);} if(c==='T'){tp();B(t,lh,x,by+lh/2);} if(c==='S'){tp();md();bt();B(t,lh/2,x-lw/2+t/2,by+lh*.75);B(t,lh/2,x+lw/2-t/2,by+lh*.25);} });
      add(merge(S),team,0,0,0,g);
      // painted window-grid emblem under the word
      const e=[]; for(let i=0;i<=6;i++) e.push([.3,2.6,.12,-4.5+i*1.5,yc-4.3,zz]); for(const y of [-1.3,0,1.3]) e.push([9.3,.3,.12,0,yc-4.3+y,zz]); add(merge(e),BRICK2,0,0,0,g);
      for(const x of [-5,-1.7,1.7,5]){ bar([x,TOP+.5,.2],[x,TOP+.8,.95],.04,FR,g); add(new THREE.ConeGeometry(.3,.3,10),FR,x,TOP+.72,.95,g); } }
    if(k!==2) for(const s of [-1,1]){ const x=s*17.85; add(cyl(.1,.1,TOP-1,8),FR,x+.62*s,(TOP-1)/2+.6,.2,g); add(box(.42,.45,.34,.02),FR,x+.62*s,TOP-.4,.2,g); }
  }
  // ---- roof ----
  const sx=new THREE.BoxGeometry(26.2,.05,.1); for(let z=-22;z<=22;z+=2.75) add(sx,SEAM,0,RY+.04,z); add(new THREE.BoxGeometry(.1,.06,46.4),SEAM,0,RY+.045,0);
  // sawtooth penthouses: vertical glass to the street end (+Z), metal slope behind
  const PX=-4.4, PW=16.2, D=5.7, h0=2.2, h1=5.6, prof=(o,b,t)=>[[D/2+o,b],[D/2+o,h1+t],[-D/2-o,h0+t],[-D/2-o,b]];
  const saw=z=>{ const g=group(PX,RY,z);
    const mk=(pts,w,m)=>{ const o=shape(pts,w,m,0,0,0,g); o.rotation.y=-P2; o.position.x=w/2; return o; };   // profile x -> +z
    mk(prof(0,0,0),PW,BRICK2);
    const sl=Math.hypot(D+.5,h1-h0+.3), a=Math.atan2(h1-h0,D), rf=group(0,(h0+h1)/2+.14,0,g); rf.rotation.x=-a; const len=D/Math.cos(a)+.7;
    add(box(PW+.6,.26,len,.03),METAL,0,0,0,rf); const rib=new THREE.BoxGeometry(.1,.16,len); for(let i=0;i<=20;i++) add(rib,METAL2,-PW/2+PW*i/20,.18,0,rf); for(const s of [-1,1]) add(box(.4,.36,len+.1,.03),team,s*(PW/2+.22),.08,0,rf); for(const x of [-4.8,0,4.8]){ add(box(1.5,.24,2.4,.03),FR,x+.4,.24,-.2,rf); add(box(1.25,.06,2.1,0),GLASS,x+.4,.38,-.2,rf); }
    add(box(PW+1,.34,.34,.03),team,0,h1+.22,D/2+.28,g);
    // glazed face
    add(box(PW-.5,h1-1.0,.1,0),GLASS,0,(h1-1)/2+.7,D/2+.04,g); const m=[]; for(let i=0;i<=16;i++) m.push([i%4?.08:.24,h1-.9,.16,-PW/2+.3+(PW-.6)*i/16,(h1-1)/2+.7,D/2+.08]); for(let j=0;j<=4;j++) m.push([PW-.4,j%4?.09:.22,.15,0,.75+(h1-1.1)*j/4,D/2+.08]); add(merge(m),WHITE,0,0,0,g); add(box(PW+.1,.6,.2,.03),BRICK3,0,.32,D/2+.06,g);
    // gable-end glazing towards the street
    for(const s of [-1,1]){ const tri=[[2.3,.5],[2.3,h1-.75],[-1.9,h1-.75-4.2*(h1-h0)/D],[-1.9,.5]], o=shape(tri,.1,GLASS,s>0?PW/2+.09:-PW/2+.01,0,0,g); o.rotation.y=-P2; for(let i=0;i<=4;i++){ const zz=-1.9+4.2*i/4, t=h1-.7-(2.3-zz)*(h1-h0)/D; add(new THREE.BoxGeometry(.14,t-.4,.12),FR,s*(PW/2+.09),(t+.45)/2,zz,g); } for(const y of [.5,1.5]) add(new THREE.BoxGeometry(.13,.12,4.3),FR,s*(PW/2+.09),y,.2,g); } };
  for(const z of [-19,-13.1,-7.2,-1.3]) saw(z);
  // timber terrace along the street side of the penthouses
  add(box(7.2,.2,24,.02),WOOD,8.7,RY+.12,-10.2); { const m=[]; for(let i=0;i<16;i++) m.push([.06,.04,23.9,-3.4+i*.45,0,0]); add(merge(m),RUST,8.7,RY+.23,-10.2); }
  { const r=(L,x,z,ry)=>{ const m=[]; for(let i=0;i<=L*2;i++) m.push([i%4?.05:.1,1.15,.06,-L/2+i/2,.57,0]); for(const y of [.4,.8,1.15]) m.push([L,.07,.07,0,y,0]); const o=add(merge(m),FR,x,RY+.2,z); o.rotation.y=ry; }; r(24,12.2,-10.2,P2); r(7,8.7,1.7,0); r(7,8.7,-22.1,0);
    for(const z of [-18.5,-6]){ for(const x of [6,11.4]) for(const q of [-2,2]) add(box(.2,2.7,.2,.02),FR,x,RY+1.5,z+q); for(const x of [6,11.4]) add(box(.22,.26,4.6,.02),FR,x,RY+2.9,z); for(let i=0;i<9;i++) add(box(6,.22,.14,0),WOOD,8.7,RY+3.1,z-2.2+i*.55); } }
  // freight-lift tower, rear corner
  { const x=-9.2,z=17.6,h=7.4,w=6; add(box(w,h,w,.05),BRICK,x,RY+h/2,z); add(box(w+.16,1.5,w+.16,.02),team,x,RY+h-1.5,z); for(const y of [h-2.35,h-.65]) add(box(w+.3,.2,w+.3,.03),WHITE,x,RY+y,z); add(box(w+.7,.4,w+.7,.05),STONE,x,RY+h+.1,z); add(box(w-.5,.1,w-.5,.02),SEAM,x,RY+h+.33,z);
    for(const s of [-1,1]) for(const q of [-1.4,1.4]){ add(box(1.7,2.6,.14,.02),FR,x+q,RY+3.2,z+s*(w/2+.03)); add(box(.14,2.6,1.7,.02),FR,x+s*(w/2+.03),RY+3.2,z+q); for(const c of [-.4,.4]) for(const r of [-.8,0,.8]){ add(new THREE.BoxGeometry(.68,.7,.06),GLASS,x+q+c,RY+3.2+r,z+s*(w/2+.12)); add(new THREE.BoxGeometry(.06,.7,.68),GLASS,x+s*(w/2+.12),RY+3.2+r,z+q+c); } add(box(2,.2,.36,.02),STONE,x+q,RY+1.8,z+s*(w/2+.1)); add(box(.36,.2,2,.02),STONE,x+s*(w/2+.1),RY+1.8,z+q); }
    for(const c of [-1,1]) for(const e of [-1,1]) add(box(.6,h-.1,.6,.03),BRICK2,x+c*(w/2-.15),RY+h/2-.05,z+e*(w/2-.15)); add(cyl(.5,.55,.7,12),UNIT,x+1.2,RY+h+.7,z+1); add(cyl(.7,.7,.2,12),STEEL,x+1.2,RY+h+1.1,z+1); add(box(1.8,.9,1.4,.04),UNIT,x-1,RY+h+.8,z-.8); }
  // ---- the big steel water tower on legs, street corner ----
  { const g=group(6.9,RY,15.4), b=5.2, s0=3.3, s1=2.55, R2=3.35, TH=4.3, TY=b+1.0, at=(y,a,c)=>{ const s=s0+(s1-s0)*y/b; return [a*s,y,c*s]; }, co=[[-1,-1],[1,-1],[1,1],[-1,1]];
    co.forEach(([a,c],i)=>{ const [d,e]=co[(i+1)%4]; add(box(1.2,.5,1.2,.05),CONC,a*s0,.25,c*s0,g); bar(at(.3,a,c),at(b+1.2,a,c),.2,FR,g,8); for(const [y0,y1] of [[.6,2.9],[2.9,b]]){ bar(at(y0,a,c),at(y1,d,e),.07,FR,g); bar(at(y1,a,c),at(y0,d,e),.07,FR,g); bar(at(y1,a,c),at(y1,d,e),.12,FR,g); } });
    add(cyl(R2,.9,1.3,28),TANK,0,TY-.25,0,g); add(cyl(R2,R2,TH,32),TANK,0,TY+.4+TH/2,0,g); add(cyl(R2+.07,R2+.07,1.9,36),team,0,TY+.4+TH/2,0,g); for(const y of [.05,1.05,3.25,TH-.05]) add(cyl(R2+.13,R2+.13,.12,36),METAL2,0,TY+.4+y,0,g);
    const seam=new THREE.BoxGeometry(.09,TH,.09); for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; add(seam,METAL2,Math.sin(a)*(R2+.02),TY+.4+TH/2,Math.cos(a)*(R2+.02),g).rotation.y=a; }
    add(cyl(.35,R2+.3,1.7,28),team,0,TY+TH+1.25,0,g); add(cyl(.3,.4,.5,10),TANK,0,TY+TH+2.25,0,g); add(cyl(.45,.75,TY-.6,14),TANK,0,(TY-.6)/2,0,g);
    // catwalk
    add(new THREE.TorusGeometry(R2+.45,.1,4,32),FR,0,TY+.35,0,g).rotation.x=P2; { const s=new THREE.Shape(); s.absarc(0,0,R2+.9,0,Math.PI*2); const h=new THREE.Path(); h.absarc(0,0,R2-.1,0,Math.PI*2); s.holes.push(h); const o=add(new THREE.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false,curveSegments:16}),STEEL,0,TY+.3,0,g); o.rotation.x=-P2; }
    for(const y of [.6,1.05]) add(new THREE.TorusGeometry(R2+.85,.04,4,32),YEL,0,TY+.35+y,0,g).rotation.x=P2; const rp=cyl(.04,.04,1.05,5); for(let i=0;i<20;i++){ const a=i/20*Math.PI*2; add(rp,YEL,Math.sin(a)*(R2+.85),TY+.9,Math.cos(a)*(R2+.85),g); }
    const l=[]; for(const s of [-1,1]) l.push([.07,TY+TH+.6,.07,s*.26,(TY+TH+.6)/2,0]); for(let y=.3;y<TY+TH;y+=.4) l.push([.52,.05,.05,0,y,0]); const o=add(merge(l),STEEL,R2+.24,0,0,g); o.rotation.y=P2; bar([R2-.9,2.9,0],[R2+.3,2.9,0],.05,FR,g); }
  // rooftop units, vents, skylights in the open strip
  const ac=(x,z)=>{ add(box(2.2,1.3,1.7,.04),UNIT,x,RY+.85,z); add(box(2.4,.2,1.9,.02),STEEL,x,RY+.12,z); for(const s of [-.5,.5]){ add(cyl(.42,.42,.12,14),DARK,x+s,RY+1.54,z); add(box(.8,.05,.1,0),STEEL,x+s,RY+1.62,z); } for(let i=0;i<4;i++) add(box(1.9,.08,.06,0),STEEL,x,RY+.5+i*.24,z+.87); };
  for(const x of [-2.4,.9]) for(const z of [20.6,17.4]) ac(x,z);
  for(const [x,z] of [[-2.6,6],[.8,6],[-2.6,10],[.8,10],[-6.4,10],[-6.4,6],[-10.4,6],[-10.4,10]]){ add(box(2.4,.5,2.8,.03),FR,x,RY+.27,z); add(box(2.1,.12,2.5,0),GLASS,x,RY+.56,z); add(box(.1,.1,2.5,0),WHITE,x,RY+.62,z); for(const q of [-.6,.6]) add(box(2.1,.1,.1,0),WHITE,x,RY+.62,z+q); }
  for(const [x,z] of [[12,7],[12,22],[2,22.6],[-4.6,14],[1.8,13.6],[-12.4,3],[-12.4,13],[4.2,5]]){ add(cyl(.14,.14,1.1,8),STEEL,x,RY+.55,z); add(cyl(.3,.22,.24,10),STEEL,x,RY+1.15,z); }
}});
