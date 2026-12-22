// Row of three attached city townhouses: brownstone, red brick, buff brick. Front = +X, houses run along Z.
registerVehicle({ id:'home-townhouses', name:'Townhouses', nation:'United States', role:'Row of three attached brick city homes', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats} = K, T = mats.team;
  const W = 6.35, FX = 3.4, BX = -5.3, EX = -6.65;            // house width, front wall, rear wall, rear wing wall
  const stone = paint(0xd9cfb8), stoneD = paint(0xb5aa94), iron = M(0x1f2224,{roughness:.6}), white = paint(0xf0ebdf),
        lead = paint(0x8f979b), pot = paint(0xb8623a), wood = paint(0x9a6a3e), sky = M(0x4190b4,{roughness:.3}), glass = mats.glass, lamp = mats.lamp;
  const cache = {}, B = (w,h,d,b=0) => cache[[w,h,d,b]] || (cache[[w,h,d,b]] = box(w,h,d,b));
  const C = (a,b,h,s=10) => cache['c'+[a,b,h,s]] || (cache['c'+[a,b,h,s]] = cyl(a,b,h,s));
  let seed = 11; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
  const face = (x,y,z,ry,p) => { const g = group(x,y,z,p); g.rotation.y = ry; return g; };   // local x along wall, y up, z outward
  const V = (x,y,z) => new THREE.Vector3(x,y,z), UP = V(0,1,0);
  function bar(G,a,b,r,mat,s=6){ const p=V(...a), q=V(...b), d=q.clone().sub(p); const m=add(cyl(r,r,d.length(),s),mat,0,0,0,G); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP,d.normalize()); return m; }
  const arcs = {};
  function arc(ri,ro,d){ const k=[ri,ro,d]; if(arcs[k]) return arcs[k]; const s=new THREE.Shape(); s.absarc(0,0,ro,0,Math.PI,false); if(ri>0) s.absarc(0,0,ri,Math.PI,0,true); return arcs[k]=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}); }

  // ---- window: sash, glazing bars, sill, head. y = bottom of opening
  function win(G,x,y,w,h,o={}){
    const f=o.frame||white, t=o.trim||stone;
    add(B(w,h,.06),glass,x,y+h/2,.03,G);
    for(const s of [-1,1]) add(B(.09,h,.15),f,x+s*(w/2-.02),y+h/2,.075,G);
    add(B(w,.09,.15),f,x,y+.045,.075,G); add(B(w,.09,.15),f,x,y+h-.045,.075,G); add(B(w-.1,.08,.12),f,x,y+h*.5,.06,G);
    const n=o.cols||2; for(let i=1;i<n;i++) add(B(.045,h-.1,.09),f,x-w/2+w*i/n,y+h/2,.045,G);
    add(B(w+.3,.13,.28),t,x,y-.065,.14,G);
    if(o.small) for(const s of [-1,1]) add(B(.12,.16,.16),t,x+s*(w/2),y-.2,.08,G);
    const hd=o.head||'flat';
    if(hd==='flat'){ add(B(w+.34,.26,.16),t,x,y+h+.13,.08,G); add(B(w+.46,.09,.26),t,x,y+h+.3,.13,G); }
    if(hd==='key'){ add(B(w+.34,.28,.14),t,x,y+h+.14,.07,G); add(B(.22,.4,.22),t,x,y+h+.17,.11,G); }
    if(hd==='arch'){ add(arc(0,w/2,.06),glass,x,y+h,0,G); add(arc(w/2-.08,w/2+.02,.15),f,x,y+h,0,G); add(arc(w/2+.02,w/2+.24,.2),t,x,y+h,0,G); add(B(.2,.34,.28),t,x,y+h+w/2+.14,.14,G); add(B(.045,w/2-.05,.09),f,x,y+h+w/4,.045,G);
      for(const s of [-1,1]) add(B(.28,.14,.24),t,x+s*(w/2+.12),y+h-.02,.12,G); }
  }
  // ---- raised bricks in a second tone so walls do not read as flat colour
  function bricks(G,x0,x1,y0,y1,n,mt){ for(let i=0;i<n;i++) add(B(.42,.13,.035),mt[i%mt.length],x0+.25+rnd()*(x1-x0-.5),y0+Math.floor(rnd()*(y1-y0)/.2)*.2+.1,.0175,G); }
  // ---- heavy bracketed cornice with team colour frieze
  function cornice(G,w,y,m,o={}){
    const n=o.n||6, d=o.d||.8, x=o.x||0;
    add(B(w,.16,.2,.03),m,x,y,.1,G); add(B(w,.62,.1),m,x,y+.38,.05,G);
    for(let i=0;i<n;i++) add(B((w-.5)/n-.3,.44,.06),T,x-w/2+.25+(w-.5)*(i+.5)/n,y+.38,.12,G);
    for(let i=0;i<=n;i++){ const bx=x-w/2+.25+(w-.5)*i/n; add(B(.18,.34,d*.72),m,bx,y+.56,d*.36,G); add(B(.18,.3,d*.4),m,bx,y+.26,d*.2,G); add(B(.12,.12,d*.3),m,bx,y+.08,d*.2,G); }
    const k=Math.round(w/.28); for(let i=0;i<k;i++) add(B(.13,.12,.2),m,x-w/2+w*(i+.5)/k,y+.69,.14,G);
    add(B(w,.16,d*.9),m,x,y+.81,d*.45,G); add(B(w,.16,d,.03),m,x,y+.96,d/2,G); add(B(w,.1,d+.1),m,x,y+1.08,(d+.1)/2-.02,G);
  }
  function rail(G,a,b,h,n){ // iron railing between two points (slopes allowed)
    const up=(p,k)=>[p[0],p[1]+k,p[2]], L=(t,k)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+k,a[2]+(b[2]-a[2])*t];
    bar(G,up(a,h),up(b,h),.04,iron); bar(G,up(a,.14),up(b,.14),.025,iron);
    for(let i=0;i<=n;i++) bar(G,L(i/n,0),L(i/n,h),i%n?.018:.04,iron,5);
  }
  // ---- stoop: 8 risers up to the parlour floor
  function stoop(G,x,st){
    const Lz=.9, w=1.5;
    add(B(w,1.6,Lz),st,x,.8,Lz/2,G); add(B(w+.02,.07,Lz+.05),stoneD,x,1.6,Lz/2,G);
    for(let k=1;k<8;k++){ const z=Lz+(7-k)*.28+.14; add(B(w,.2*k,.28),st,x,.1*k,z,G); add(B(w+.02,.05,.32),stoneD,x,.2*k,z+.02,G); }
    for(const s of [-1,1]){ const cx=x+s*(w/2+.13);
      add(B(.24,1.75,Lz),st,cx,.875,Lz/2,G); add(B(.32,.1,Lz+.06),stone,cx,1.79,Lz/2,G);
      const sh=new THREE.Shape([[0,0],[1.96,0],[1.96,.36],[0,1.75]].map(p=>new THREE.Vector2(...p))), g=new THREE.ExtrudeGeometry(sh,{depth:.24,bevelEnabled:false});
      g.rotateY(-Math.PI/2); add(g,st,cx+.12,0,Lz,G);
      add(B(.36,.85,.36,.03),st,cx,.425,2.95,G); add(B(.44,.1,.44),stone,cx,.9,2.95,G); add(new THREE.SphereGeometry(.17,10,8),stone,cx,1.08,2.95,G);
      rail(G,[cx,1.8,.06],[cx,1.8,Lz],.85,5); rail(G,[cx,1.75,Lz],[cx,.42,2.78],.85,11);
    }
  }
  function door(G,x,y,kind,tr){
    add(B(1.15,2.25,.08),T,x,y+1.125,.04,G);
    for(const sx of [-1,1]) for(const [py,ph] of [[.45,.55],[1.12,.5]]) add(B(.4,ph,.05),T,x+sx*.27,y+py,.09,G);
    for(const sx of [-1,1]) add(B(.38,.62,.05),glass,x+sx*.27,y+1.8,.09,G);
    add(B(.05,.3,.08),mats.brass,x+.06,y+1.05,.12,G);
    if(kind==='arch'){ add(arc(0,.6,.07),glass,x,y+2.3,0,G); add(arc(.58,.95,.3),tr,x,y+2.3,0,G); add(arc(.93,1.12,.42),tr,x,y+2.3,0,G); add(B(.26,.42,.5),tr,x,y+3.3,.25,G);
      for(const a of [45,90,135]) bar(G,[x,y+2.32,.09],[x+.58*Math.cos(a*Math.PI/180),y+2.3+.58*Math.sin(a*Math.PI/180),.09],.025,white);
      add(B(1.2,.1,.14),white,x,y+2.3,.07,G);
    } else { add(B(1.15,.42,.06),glass,x,y+2.54,.03,G); add(B(1.2,.09,.13),white,x,y+2.3,.065,G); for(const s of [-.2,.2]) add(B(.04,.42,.09),white,x+s,y+2.54,.045,G); }
    for(const s of [-1,1]){ add(B(.3,2.4,.3),tr,x+s*.78,y+1.2,.15,G); add(B(.38,.2,.38),tr,x+s*.78,y+.1,.19,G); add(B(.38,.16,.38),tr,x+s*.78,y+2.38,.19,G);
      add(B(.13,.3,.15),iron,x+s*1.1,y+1.85,.1,G); add(B(.09,.18,.09),lamp,x+s*1.1,y+1.83,.18,G); }
    if(kind==='pedi'||kind==='hood'){ add(B(1.95,.34,.34),tr,x,y+2.92,.17,G);
      for(const s of [-1,1]){ add(B(.22,.55,.5),tr,x+s*.78,y+2.85,.25,G); }
      add(B(2.15,.14,.85),tr,x,y+3.16,.425,G);
      if(kind==='pedi'){ const sh=new THREE.Shape([[-1.1,0],[1.1,0],[0,.55]].map(p=>new THREE.Vector2(...p))); add(new THREE.ExtrudeGeometry(sh,{depth:.8,bevelEnabled:false}),tr,x,y+3.22,0,G); }
      else { add(B(1.9,.12,.7),tr,x,y+3.29,.35,G); } }
  }
  function skylight(R,x,y,z,lx,lz){ // glazed ridge rooflight, ridge along x
    add(B(lx+.16,.34,lz+.16),white,x,y+.17,z,R);
    const h=lz*.42, s=new THREE.Shape([[-lz/2,0],[lz/2,0],[0,h]].map(p=>new THREE.Vector2(...p))), g=new THREE.ExtrudeGeometry(s,{depth:lx,bevelEnabled:false}); g.rotateY(Math.PI/2); add(g,sky,x-lx/2,y+.34,z,R);
    const n=Math.max(2,Math.round(lx/.55)); for(let i=0;i<=n;i++) for(const q of [-1,1]) bar(R,[x-lx/2+lx*i/n,y+.35,z+q*lz/2],[x-lx/2+lx*i/n,y+.35+h,z],.035,white,4);
    bar(R,[x-lx/2-.04,y+.36+h,z],[x+lx/2+.04,y+.36+h,z],.05,white);
  }
  function chimney(R,x,y,z,h,m,n=3){
    add(B(1.5,h,.62),m,x,y+h/2,z,R); add(B(1.58,.34,.7),T,x,y+h*.66,z,R); add(B(1.64,.12,.76),stone,x,y+h-.18,z,R); add(B(1.8,.16,.9,.03),stone,x,y+h,z,R);
    for(let i=0;i<n;i++){ add(C(.13,.17,.5),pot,x-.48+.96*i/(n-1),y+h+.3,z,R); add(C(.17,.17,.07),pot,x-.48+.96*i/(n-1),y+h+.54,z,R); }
  }

  // ================= pad =================
  add(B(14,.12,20),paint(0xa9a294),0,.06,0);
  for(let i=0;i<13;i++) add(B(3.1,.05,1.42),stoneD,5.4,.125,-9.12+i*1.52);
  add(B(.22,.06,19.9),stone,6.86,.13,0);

  // ================= houses =================
  const H = [
    {zc: W, c:0x69432f, c2:[0x5a3726,0x7b523c], trim:paint(0xa9866a), cor:paint(0x2f4f42), roof:paint(0xc9ccc8), seam:paint(0xaeb2ae), fl:[1.6,5.0,8.1,11.0], door:'pedi', bay:'cant', head:'flat', out:1},
    {zc: 0, c:0x9e3a28, c2:[0x86301f,0xb34c37], trim:stone, cor:paint(0xe9dfc8), roof:paint(0x4d5257), seam:paint(0x3c4145), fl:[1.6,5.0,8.1,10.9,13.3], door:'arch', bay:'bow', head:'arch', out:0},
    {zc:-W, c:0xcfae72, c2:[0xb99659,0xdcc089], trim:paint(0xf0e6cd), cor:paint(0x5a2f28), roof:paint(0xb58d6d), seam:paint(0x9c7657), fl:[1.6,5.2,8.5,11.8], door:'hood', bay:'box', head:'key', out:-1},
  ];
  H.forEach((h,hi)=>{
    const wall=paint(h.c), tones=h.c2.map(c=>paint(c)), top=h.fl[h.fl.length-1], nf=h.fl.length-1, z=h.zc, t=h.trim, o={trim:t,head:h.head};
    const D=FX-BX, mx=(FX+BX)/2;
    add(B(D,top,W),wall,mx,top/2,z);
    const F=face(FX,0,z,Math.PI/2), R=face(BX,0,z,-Math.PI/2);
    // stone base + belt courses
    add(B(W,1.45,.12),t,0,.725,.06,F); add(B(W,.16,.24),t,0,1.5,.12,F); add(B(W,.3,.08),t,0,.2,.04,R);
    for(const y of [.5,.95]) add(B(W,.04,.16),wall,0,y,.08,F);
    for(let i=1;i<nf;i++){ add(B(W,.14,.16),t,0,h.fl[i]+.1,.08,F); add(B(W,.12,.1),t,0,h.fl[i]+.1,.05,R); }
    for(const s of [-1,1]) for(let y=1.8;y<top-.5;y+=.62) add(B(.34+((y*10|0)%2)*.14,.36,.09),t,s*(W/2-.24),y,.045,F);
    bricks(F,-W/2+.4,W/2-.4,1.7,top-.4,70,tones); bricks(R,-W/2,W/2,.4,top-.4,60,tones);
    // front: stoop + door one side, bay on the other
    const dx=-1.75, bx=1.32;
    stoop(F,dx,hi===1?stone:t); door(F,dx,1.63,h.door,t);
    for(let i=1;i<nf;i++){ const y=h.fl[i]+.75, wh=Math.min(1.85,h.fl[i+1]-h.fl[i]-(h.head==='arch'?1.55:1.25)); win(F,dx,y,h.head==='arch'?1.0:1.1,wh,o); if(i===nf-1) for(const s of [-.78,.78]) win(F,bx+s,y,.95,wh,o); }
    const by=h.fl[nf-1], bT=by+.12;                                                          // top of the bay
    const levels=[]; for(let i=0;i<nf-1;i++) levels.push([h.fl[i],h.fl[i+1]]);
    const bw=(G,w,c)=>{ if(h.bay!=='box') { win(G,0,.5,w*.85,.65,{trim:t,head:'none',cols:c}); for(let k=-1;k<2;k++) add(B(.03,.65,.05),iron,k*w*.24,.82,.17,G); }
      for(const [a,b] of levels){ win(G,0,a+.75,w,b-a-1.35,{trim:t,head:'none',cols:c,small:1}); add(B(w,.3,.07),h.cor,0,a+.36,.035,G); add(B(w*.7,.14,.11),t,0,a+.36,.055,G); } };
    if(h.bay==='cant'){
      const P=(e,x=1.5,f=.92,d=1.05)=>[[bx-x-e,-.05],[bx-f-e*.6,d+e],[bx+f+e*.6,d+e],[bx+x+e,-.05]];
      plate(P(0),0,bT,wall,F); plate(P(.07),0,1.42,t,F); plate(P(.16),1.4,1.56,t,F);
      for(const [a,b] of levels.slice(0,-1)) plate(P(.12),b-.16,b+.14,t,F);
      const a=Math.atan2(1.1,.58);
      bw(face(bx,0,1.05,0,F),1.4,3); for(const s of [-1,1]) bw(face(bx+s*1.21,0,.525,s*a,F),.74,2);
      plate(P(.1),bT-.3,bT-.05,T,F); plate(P(.22),bT-.06,bT+.1,h.cor,F); plate(P(.34),bT+.1,bT+.26,h.cor,F); plate(P(.12),bT+.26,bT+.42,lead,F);
    } else if(h.bay==='bow'){
      const r=1.55, cz=-.45, ring=(rr,y0,y1,m)=>add(C(rr,rr,+(y1-y0).toFixed(2),28),m,bx,(y0+y1)/2,cz,F);
      ring(r,0,bT,wall); ring(r+.08,.0,1.42,t); ring(r+.16,1.4,1.56,t); for(const [a,b] of levels.slice(0,-1)) ring(r+.12,b-.16,b+.14,t);
      for(const a of [-.86,0,.86]) bw(face(bx+Math.sin(a)*(r-.01),0,cz+Math.cos(a)*(r-.01),a,F),.88,2);
      ring(r+.1,bT-.3,bT-.05,T); ring(r+.22,bT-.06,bT+.1,h.cor); ring(r+.34,bT+.1,bT+.26,h.cor);
      for(let i=0;i<=16;i++){ const a=-1.2+2.4*i/16; bar(F,[bx+Math.sin(a)*(r+.2),bT+.24,cz+Math.cos(a)*(r+.2)],[bx+Math.sin(a)*(r+.2),bT+.95,cz+Math.cos(a)*(r+.2)],i%8?.022:.05,iron,5); if(i<16){ const q=a+.15; for(const y of [.36,.95]) bar(F,[bx+Math.sin(a)*(r+.2),bT+y,cz+Math.cos(a)*(r+.2)],[bx+Math.sin(q)*(r+.2),bT+y,cz+Math.cos(q)*(r+.2)],.032,iron); } }
    } else {
      for(const q of [-.72,.72]) win(face(bx+q,0,.12,0,F),0,.5,1,.65,{trim:t,head:'none'});
      const w=2.9,d=.95,y0=1.85; add(B(w,bT-y0,d),h.cor,bx,(bT+y0)/2,d/2,F);
      for(const s of [-1,-.33,.33,1]){ add(B(.2,.3,d*.85),t,bx+s*(w/2-.15),y0-.1,d*.42,F); add(B(.2,.34,d*.45),t,bx+s*(w/2-.15),y0-.3,d*.22,F); }
      add(B(w+.14,.16,d+.07),t,bx,y0+.02,d/2+.035,F);
      for(const [a,b] of levels){ if(b<by) add(B(w+.16,.2,d+.08),t,bx,b,d/2+.04,F); const f=face(bx,0,d,0,F);
        for(const s of [-.93,0,.93]) win(f,s,a+.85,.72,b-a-1.45,{head:'none',cols:2,trim:t}); for(const s of [-1.36,-.46,.46,1.36]) add(B(.12,b-a-.5,.12),t,s,(a+b)/2+.1,.06,f);
        for(const s of [-1,1]) win(face(bx+s*w/2,0,d/2,s*Math.PI/2,F),0,a+.85,.55,b-a-1.45,{head:'none',cols:1,trim:t}); }
      add(B(w+.12,.26,d+.06),T,bx,bT-.17,d/2+.03,F); add(B(w+.3,.16,d+.18),t,bx,bT+.03,d/2+.09,F); add(B(w+.5,.12,d+.3),t,bx,bT+.16,d/2+.15,F); add(B(w,.12,d),lead,bx,bT+.27,d/2,F);
    }
    // cornices
    cornice(F,W,top-.05,h.cor,{n:6,d:.95}); cornice(R,W,top-.05,h.cor,{n:5,d:.36});
    if(hi===1){ add(arc(0,1.15,.5),h.cor,0,top+1.06,.05,F); add(arc(1.1,1.36,.8),h.cor,0,top+1.06,.0,F); add(arc(0,.72,.1),T,0,top+1.14,.53,F); add(B(3.2,.14,.86),h.cor,0,top+1.12,.44,F); for(const s of [-1,1]){ add(B(.5,.7,.5),h.cor,s*(W/2-.3),top+1.4,.4,F); add(new THREE.SphereGeometry(.24,10,8),h.cor,s*(W/2-.3),top+1.9,.4,F);} }
    if(hi===2) { add(B(2.6,.75,.4),h.cor,0,top+1.4,.3,F); add(B(2.2,.45,.08),T,0,top+1.38,.52,F); add(B(2.9,.14,.6),h.cor,0,top+1.82,.32,F); }
    if(hi===0) for(const s of [-1,1]){ add(B(.42,.5,.7),h.cor,s*(W/2-.25),top+1.3,.4,F); add(B(.54,.12,.82),h.cor,s*(W/2-.25),top+1.58,.4,F); }

    // ---- roof
    const ry=top+.08, pz=W/2-.15;
    add(B(D-.1,.1,W-.1),h.roof,mx,top+.04,z);
    for(let i=1;i<6;i++) add(B(D-.7,.035,.06),h.seam,mx,ry+.02,z-W/2+i*W/6);
    for(let i=1;i<4;i++) add(B(.06,.05,W-.7),h.seam,BX+i*D/4,ry+.03,z);
    for(const s of [-1,1]){ add(B(D-.05,.85,.28),wall,mx,top+.42,z+s*pz); add(B(D,.12,.4),stone,mx,top+.9,z+s*(pz-.05)); }
    add(B(.28,.9,W-.1),wall,FX-.14,top+.45,z); add(B(.42,.12,W-.06),stone,FX-.2,top+1.0,z); add(B(.28,.9,W-.1),wall,BX+.14,top+.45,z); add(B(.42,.12,W-.06),stone,BX+.2,top+1.0,z);
    // stair bulkhead with a team colour lid
    const bs=hi===1?-1:1, bz=z+bs*1.45, bX=-2.9;
    add(B(2.6,2.05,1.9),wall,bX,ry+1.02,bz); add(B(2.66,.12,1.96),t,bX,ry+1.85,bz); add(B(2.95,.16,2.25,.03),T,bX,ry+2.12,bz); add(B(2.3,.06,1.6),T,bX,ry+2.22,bz);
    for(let i=0;i<5;i++) add(B(.05,.1,2.0),lead,bX-1.1+i*.55,ry+2.25,bz);
    { const f=face(bX+1.3,ry,bz,Math.PI/2); add(B(.85,1.75,.07),h.cor,-.3,.88,.035,f); for(const s of [-1,1]) add(B(.09,1.8,.12),white,-.3+s*.45,.9,.06,f); add(B(1,.1,.12),white,-.3,1.8,.06,f); add(B(.35,.4,.1),glass,-.3,1.35,.05,f); win(f,.55,.8,.4,.6,{head:'none',cols:1}); add(B(1.1,.08,.6),stoneD,-.3,.04,.3,f); 
      const g=face(bX,ry,bz+(-bs)*.95,bs>0?Math.PI:0); add(B(1.3,.7,.07),mats.steel,0,1.2,.035,g); for(let i=0;i<6;i++) add(B(1.2,.05,.12),lead,0,.92+i*.11,.06,g); }
    skylight(undefined,1.1,ry,z+bs*1.45,2.5,1.6); skylight(undefined,-2.9,ry,z-bs*1.3,2.5,1.6);
    // vents, AC condensers, hatch
    for(const [vx,vz] of [[-1.35,-1.2],[-1.2,-2.3],[1.3,-1.6]]){ add(C(.09,.09,.75,8),lead,vx,ry+.37,z+bs*vz); add(C(.17,.17,.1,8),lead,vx,ry+.78,z+bs*vz); add(C(.2,.24,.1,8),h.seam,vx,ry+.05,z+bs*vz); }
    add(B(.85,.12,1.05),stoneD,-1.0,ry+.06,z+bs*.05); add(B(.72,.72,.9,.03),white,-1.0,ry+.48,z+bs*.05); add(C(.28,.28,.05,14),mats.dark,-1.0,ry+.86,z+bs*.05); for(let i=0;i<4;i++) add(B(.03,.55,.1),lead,-.63,ry+.48,z+bs*.05-.33+i*.22); add(B(.6,.03,.05),lead,-1.0,ry+.9,z+bs*.05); add(B(.05,.03,.6),lead,-1.0,ry+.9,z+bs*.05);
    chimney(undefined,hi===1?1.0:-.4,top+.5,z+(hi===1?1:h.out)*(W/2-.36),hi===1?1.6:2.3,wall);

    // ---- rear: two-storey kitchen wing, iron balcony and stair in the recess
    const wy=h.fl[2]-.3, ww=3.3, wz=z-W/2+ww/2+.12;
    add(B(BX-EX+.1,wy,ww),wall,(BX+EX)/2+.05,wy/2,wz); add(B(BX-EX+.24,.2,ww+.24),t,(BX+EX)/2,wy+.05,wz); add(B(BX-EX+.02,.1,ww),h.roof,(BX+EX)/2,wy+.2,wz);
    const E=face(EX,0,wz,-Math.PI/2); bricks(E,-ww/2,ww/2,.3,wy-.7,34,tones); add(B(ww-.1,.38,.06),T,0,wy-.3,.03,E); add(B(ww,.07,.12),t,0,wy-.54,.06,E);
    for(const s of [-.78,.78]){ win(E,s,h.fl[0]+.8,1,1.6,{trim:t,head:'flat'}); win(E,s,h.fl[1]+.7,1,1.25,{trim:t,head:'none'}); win(E,s,.45,.85,.6,{trim:t,head:'none'}); }
    for(let i=2;i<nf;i++) for(const s of [-2.05,-.7,.7,2.05]) win(R,s,h.fl[i]+.7,.95,Math.min(1.55,h.fl[i+1]-h.fl[i]-1.15),{trim:t,head:'flat'});
    const rx=ww/2+.12;                                                                     // recess centre in R coords (+x = world +z)
    { const x=rx-.0; add(B(.95,2.1,.08),h.cor,x,1.6+1.05,.04,R); add(B(.6,1.1,.05),glass,x,1.6+1.35,.09,R); for(const s of [-1,1]) add(B(.1,2.2,.14),white,x+s*.52,1.6+1.1,.07,R); add(B(1.2,.14,.2),t,x,1.6+2.25,.1,R);
      win(R,x,h.fl[1]+.7,1,1.55,{trim:t,head:'flat'});
      for(const y of [1.55,h.fl[1]+.2]){ add(B(2.5,.1,1.2),iron,x,y,.6,R); for(let i=0;i<8;i++) add(B(.05,.05,1.2),lead,x-1.1+i*.31,y+.065,.6,R); rail(R,[x-1.2,y,1.16],[x+1.2,y,1.16],.95,12); rail(R,[x+1.2,y,.05],[x+1.2,y,1.16],.95,5); for(const s of [-1.1,1.1]) bar(R,[x+s,y,1.1],[x+s,y-.8,.02],.04,iron); }
      for(const s of [-.2,.2]) { bar(R,[x+.75+s,.1,1.0],[x+.75+s,h.fl[1]+1.1,1.0],.03,iron); } for(let y=.4;y<h.fl[1]+1;y+=.3) bar(R,[x+.55,y,1.0],[x+.95,y,1.0],.02,iron,5); }
    bar(R,[W/2-.12,.1,.12],[W/2-.12,top,.12],.07,lead,8); for(let y=1;y<top;y+=2) add(B(.24,.07,.2),lead,W/2-.12,y,.1,R);
    // ---- exposed end walls
    if(h.out){ const S=face(mx,0,z+h.out*W/2,h.out>0?0:Math.PI), q=h.out;
      add(B(D,.45,.12),t,0,.225,.06,S); add(B(D,.14,.14),t,0,1.5,.07,S); for(let i=1;i<nf;i++) add(B(D,.14,.12),t,0,h.fl[i]+.1,.06,S);
      bricks(S,-D/2+.3,D/2-.3,.6,top-.8,110,tones);
      add(B(D,.1,.13),t,0,top-.62,.065,S); for(let i=0;i<8;i++) add(B(D/8-.16,.44,.06),T,-D/2+D*(i+.5)/8,top-.3,.03,S); add(B(D,.12,.16),t,0,top,.08,S);
      const cx=q*(-.4-mx); add(B(1.5,top+.55,.26),wall,cx,(top+.55)/2,.13,S); add(B(1.62,.5,.32),t,cx,.25,.16,S);
      for(let y=1.4;y<top-1;y+=.55) for(const s of [-1,1]) add(B(.26,.2,.05),t,cx+s*.62,y,.265,S);
      for(let i=0;i<nf;i++) for(const x of [-3.1,-1.75,1.85,3.1]) win(S,x+cx*.2,h.fl[i]+.85-(i===nf-1?.2:0),.9,i===nf-1?1.15:1.5,{trim:t,head:h.head,...(i===0&&{head:'flat'})});
      for(const s of [-1,1]) for(let y=.8;y<top-.8;y+=.62) add(B(.34+((y*10|0)%2)*.14,.36,.09),t,s*(D/2-.24),y,.045,S);
      for(const x of [-3.1,1.85]) win(S,x+cx*.2,.55,.85,.6,{trim:t,head:'none'});
    }
    // exposed flank of the taller middle house
    if(hi===1) for(const s of [-1,1]){ const o2=H[s>0?0:2].fl.slice(-1)[0]+.9, S=face(mx,0,z+s*W/2,s>0?0:Math.PI); if(top-o2>.5) for(let i=0;i<8;i++) add(B(D/8-.16,.4,.06),T,-D/2+D*(i+.5)/8,top-.05,.03,S); }
  });
}});
