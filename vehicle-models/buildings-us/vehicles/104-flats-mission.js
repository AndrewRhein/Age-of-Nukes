// Southwest courtyard apartments: stucco wings round a pool court, clay barrel-tile roofs, arcades, corner towers.
registerVehicle({ id:'flats-mission', name:'Mission Court Apartments', nation:'United States', role:'Courtyard apartment block', build(K){
  const {THREE, add, cyl, group, paint, M, mats, team, plate} = K;
  const PI = Math.PI;
  let seed = 23; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
  // ---- materials
  const white = paint(0xf3ead8), sand = paint(0xe2bd8c), rose = paint(0xd9a07a), trim = paint(0xfbf5e8), stone = paint(0xb59a78), stoneD = paint(0x9c8263);
  const tiles = [paint(0xb8573a), paint(0xa94c32), paint(0xc56644), paint(0xb04f38)], tileB = paint(0x8a3d29), tileCap = paint(0xc96f4d);
  const wood = paint(0x5f3d26), woodL = paint(0x7d5434), iron = M(0x2b2624), pad = paint(0xd6c6a8), pave = paint(0xc98f69), paveL = paint(0xdfc3a0), shade = paint(0xcdb694);
  const {glass, lamp, dark} = mats, teamD = mats.team;
  const water = M(0x22c3d6, {roughness:.18, emissive:0x0a5a68}), waterL = M(0x7fe6ea, {roughness:.2, emissive:0x1b6a70}), metal = M(0xc9ced0, {roughness:.4}), bell = M(0xb98a35, {roughness:.45});
  // ---- helpers
  const cache = {}, memo = (k,f) => cache[k] || (cache[k] = f());
  const bx = (w,h,d,b=.03) => memo([w.toFixed(3),h.toFixed(3),d.toFixed(3),b]+'', () => K.box(w,h,d,b));
  const B = (g,m,x,y,z,w,h,d,b) => add(bx(w,h,d,b), m, x,y,z, g);
  const BB = (g,m,x0,x1,y0,y1,z0,z1,b) => B(g,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,b);
  const face = (x,z,r,p) => { const g = group(x,0,z,p); g.rotation.y = r; return g; };     // local x along wall, +z outwards
  const F = 3.4, G0 = .3, fl = i => i ? 4.3+(i-1)*F : G0, eave = n => fl(n)+.1;
  const shape = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1])));
  // arched outline: width w, springing height s, bottom at 0
  const archPts = (w,s,n=9) => { const r=w/2, a=[[-r,0]]; for(let i=0;i<=n;i++){ const t=PI-PI*i/n; a.push([r*Math.cos(t), s+r*Math.sin(t)]); } a.push([r,0]); return a; };
  const archGeo = (w,s,d) => memo('A'+[w,s,d], () => new THREE.ExtrudeGeometry(shape(archPts(w,s)),{depth:d,bevelEnabled:false}));
  const ringGeo = (w,s,t,d) => memo('R'+[w,s,t,d], () => { const o=archPts(w+2*t,s), n=archPts(w,s).reverse(); return new THREE.ExtrudeGeometry(shape([...o,...n]),{depth:d,bevelEnabled:false}); });
  // wall pierced by arches; outer plane at z
  function arcade(g,m,x0,x1,y0,y1,n,w,s,z=0,t=.45,o={}){
    const sh=shape([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]), p=(x1-x0)/n, d=o.sill||0;
    for(let i=0;i<n;i++){ const cx=x0+p*(i+.5); sh.holes.push(new THREE.Path(archPts(w,s).map(q=>new THREE.Vector2(cx+q[0],y0+.02+d+q[1])))); }
    add(new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false}),m,0,0,z-t,g);
    for(let i=0;i<n;i++){ const cx=x0+p*(i+.5);
      if(!o.plain) add(ringGeo(w,s,.17,.12),trim,cx,y0+.02+d,z-.04,g);
      if(o.rail){ B(g,wood,cx,y0+1.08,z-t/2,w+.1,.12,.14,0); const k=Math.round(w/.42); for(let j=1;j<k;j++) B(g,iron,cx-w/2+w*j/k,y0+.55,z-t/2,.05,1.06,.05,0); }
      if(o.base) for(const q of i?[-1]:[-1]) B(g,stone,cx+q*p/2,y0+.32,z,p-w-.42,.62,.24); }
    if(o.base) B(g,stone,x1-.2,y0+.32,z,.42,.62,.24);
  }
  function winArch(g,x,y,w=1.2,s=1.25,z=0,o={}){       // y = sill height
    add(ringGeo(w,s,.17,.16),trim,x,y,z-.02,g); add(archGeo(w,s,.12),glass,x,y,z-.05,g);
    B(g,wood,x,y+(s+w/2)/2,z+.09,.07,s+w/2-.03,.07,0); B(g,wood,x,y+s,z+.09,w,.07,.07,0);
    B(g,trim,x,y-.08,z+.12,w+.6,.16,.34);
    if(o.shut) for(const q of [-1,1]) B(g,woodL,x+q*(w/2+.43),y+s*.55,z+.07,.48,s*1.15,.12);
  }
  function winSq(g,x,y,w=1.5,h=1.6,z=0,o={}){
    B(g,wood,x,y+h/2,z+.03,w+.2,h+.2,.16); for(const q of [-1,1]) B(g,glass,x+q*w*.25,y+h/2,z+.09,w/2-.07,h-.06,.1,0);
    B(g,woodL,x,y+h+.2,z+.1,w+.6,.24,.3); B(g,trim,x,y-.14,z+.12,w+.5,.15,.32);
    if(o.shut) for(const q of [-1,1]) B(g,woodL,x+q*(w/2+.42),y+h/2,z+.07,.5,h,.12);
  }
  // timber balcony with tiled hood over a pair of doors
  function balcony(g,x,y,w,z=0,hood=true,d=1.05){
    B(g,wood,x,y-.1,z+d/2,w,.2,d); for(const q of [-1,1]){ B(g,wood,x+q*(w/2-.3),y-.32,z+d/2-.1,.2,.26,d-.1); }
    add(archGeo(1.6,1.6,.12),glass,x,y+.02,z-.03,g); add(ringGeo(1.6,1.6,.17,.18),trim,x,y+.02,z-.04,g); B(g,wood,x,y+1.2,z+.1,.1,2.36,.08,0); B(g,wood,x,y+1.62,z+.1,1.6,.08,.08,0);
    B(g,wood,x,y+1.05,z+d-.08,w,.1,.12,0); for(const q of [-1,1]){ B(g,wood,x+q*(w/2-.06),y+1.05,z+d/2,.1,.1,d,0); B(g,wood,x+q*(w/2-.07),y+(hood?1.35:.55),z+d-.08,.14,hood?2.7:1.1,.14,0); }
    const k=Math.round(w/.4); for(let j=1;j<k;j++) B(g,iron,x-w/2+w*j/k,y+.5,z+d-.08,.05,1.05,.05,0);
    if(hood){ const h=group(x,y+2.98,z,g); h.rotation.x=.36; B(h,tileB,0,.02,.62,w+.4,.12,1.36,0); const n=Math.round((w+.3)/.42);
      for(let j=0;j<n;j++){ const c=add(ribGeo(1.36),tiles[rnd()*4|0],-(w+.3)/2+.2+(w-.1)*j/(n-1),.09,.62,h); c.rotation.x=PI/2; } }
  }
  const ribGeo = L => memo('b'+L.toFixed(2), () => new THREE.CylinderGeometry(.17,.21,L,6));
  // barrel tile roof, ridge along local x between x0..x1, centred on z=cz with wall span w
  function tileRoof(g,x0,x1,cz,w,y,rise,over=.5){
    const a=Math.atan2(rise,w/2), L=(w/2+over)/Math.cos(a), len=x1-x0, xc=(x0+x1)/2;
    const s=shape([[-w/2,0],[w/2,0],[0,rise]]), e=add(new THREE.ExtrudeGeometry(s,{depth:len-.1,bevelEnabled:false}),white,x0+.05,y,cz,g); e.rotation.y=PI/2;
    for(const q of [-1,1]){ const h=group(xc,y+rise,cz,g); h.rotation.x=q*a;
      B(h,tileB,0,.04,q*L/2,len,.2,L,0); const n=Math.round(len/.6);
      for(let i=0;i<n;i++){ const c=add(ribGeo(L),tiles[rnd()*4|0],-len/2+(i+.5)*len/n,.17,q*L/2,h); c.rotation.x=q*PI/2; }
      for(const f of [.36,.7]) B(h,tileB,0,.26,q*L*f,len-.02,.18,.07,0);
      B(h,wood,0,-.14,q*(L-.1),len,.2,.14,0); }
    for(let x=x0+.45;x<x1;x+=.95){ const c=add(memo('rc',()=>new THREE.CylinderGeometry(.27,.31,.93,8)),tileCap,x,y+rise+.2,cz,g); c.rotation.z=PI/2; }
  }
  const vigas = (g,x0,x1,y,z=0,p=.95) => { const n=Math.round((x1-x0)/p); for(let i=0;i<n;i++){ const c=add(memo('v',()=>cyl(.13,.13,.7,7)),wood,x0+(i+.5)*(x1-x0)/n,y,z+.25,g); c.rotation.x=PI/2; } };
  const lantern = (g,x,y,z) => { B(g,iron,x,y+.3,z+.12,.1,.1,.34,0); B(g,lamp,x,y,z+.24,.26,.42,.26,0); B(g,iron,x,y+.26,z+.24,.36,.1,.36,0); };

  // ---- pad, court, pool
  const R = group(); B(R,pad,0,.1,0,30,.2,50); BB(R,paveL,-6.2,14.6,.18,.3,-3.2,3.2); BB(R,paveL,-6.6,7,.18,.3,-16.8,16.8);
  for(let z=-15;z<=15;z+=2.5) BB(R,pave,-6.1,6.5,.28,.34,z-.12,z+.12,0); for(const x of [-5.2,5.8]) BB(R,pave,x-.12,x+.12,.28,.35,-16.3,16.3,0);
  const poolPts = (w,l,r) => { const p=[]; for(const s of [1,-1]) for(let i=0;i<=10;i++){ const t=PI*i/10; p.push([.3+s*w*Math.cos(t), s*(l+r*Math.sin(t))]); } return p; };
  plate(poolPts(4.5,7.3,3.9),.2,.5,trim); plate(poolPts(4.1,7.3,3.5),.44,.56,teamD,R,.01); plate(poolPts(3.8,7.3,3.2),.5,.62,water,R,.01);
  plate(poolPts(3.0,-6.2,-0.0).map(([x,z],i)=>[x,z]).slice(0,0).concat([[-2.6,-9.2],[3.2,-9.2],[2.9,-8.1],[-2.3,-8.1]]),.6,.66,waterL,R,.005);
  for(const x of [-1.7,.3,2.3]) BB(R,waterL,x-.09,x+.09,.6,.65,-6.6,7.6,0);
  for(const z of [6.2,-3]) for(const q of [-.3,.3]){ const t=add(new THREE.TorusGeometry(.45,.05,6,12,PI),metal,4.35,.55,z+q,R); B(R,metal,3.9,.55,z+q,.1,.5,.1,0); }

  // ---- wings
  function wingBody(g,m,L,D,n,o={}){                       // outer plane z=0, body behind; optional ground gallery
    if(o.gal){ BB(g,m,-L,L,.2,fl(1),-D,-o.gal,0); BB(g,m,-L,L,fl(1)-.35,eave(n),-D,0,0); } else BB(g,m,-L,L,.2,eave(n),-D,0,0); }
  // rear wing: four storeys of stacked arcades looking on to the pool
  { const n=4, g=face(-6,0,PI/2), L=16.2, m=white; BB(g,shade,-L,L,.2,eave(n)-.05,-7.2,-2,0);
    for(let i=0;i<n;i++){ const y=fl(i), y1=i<n-1?fl(i+1):eave(n); arcade(g,m,-L,L,y,y1,9,2.5,i?1.5:2.05,0,.45,{rail:i>0,base:!i});
      if(i){ BB(g,shade,-L,L,y-.22,y+.02,-2.1,-.1,0); BB(g,i==2?rose:trim,-L,L,y-.12,y+.06,-.1,.16); }
      for(let k=0;k<9;k++){ const x=(k-4)*3.6; B(g,wood,x-.5,y+1.15,-1.96,1,2.3,.14,0); B(g,glass,x+.75,y+1.4,-1.96,.9,1.3,.14,0); if(k%2) B(g,lamp,x+.1,y+2.2,-1.92,.18,.28,.16,0); } }
    BB(g,team,-L,L,eave(n)-.72,eave(n)-.12,-.1,.09);
    const b=face(-13.6,0,-PI/2); for(let i=0;i<n;i++) for(let k=0;k<8;k++){ const x=(k-3.5)*3.95; if(i&&(k==1||k==3||k==4||k==6)) balcony(b,x,fl(i),2.7,0,i==3); else if(!i) winSq(b,x,fl(0)+1.2,1.6,1.7,0,{}); else winArch(b,x,fl(i)+.9,1.25,1.2,0,{shut:1}); }
    BB(b,white,-L,L,.2,eave(n),-.6,0,0); BB(b,stone,-L,L,.2,1.0,-.1,.12); BB(b,team,-L,L,eave(n)-.62,eave(n)-.1,-.1,.09); BB(b,trim,-L,L,fl(1)-.2,fl(1),-.1,.14); BB(b,team,-L,L,fl(1)-.72,fl(1)-.2,-.1,.09);
    const r=face(-9.8,0,PI/2); tileRoof(r,-L,L,0,7.6,eave(n),2.6); }
  // front wing: two storeys, street arcade, broken by the bell-gable gateway
  { const n=2, g=face(13.8,0,PI/2), L=16.2, W=4.6;
    for(const s of [-1,1]){ const x0=s>0?W:-L, x1=s>0?L:-W, c=(x0+x1)/2;
      BB(g,sand,x0,x1,.2,eave(n),-7.3,-1.9,0); BB(g,sand,x0,x1,fl(1)-.3,eave(n),-2,0,0); arcade(g,sand,x0,x1,G0,fl(1)-.1,4,2.1,1.95,.02,.45,{base:1});
      BB(g,trim,x0,x1,fl(1)-.16,fl(1)+.06,-.1,.16); BB(g,team,x0,x1,fl(1)-.62,fl(1)-.16,-.1,.13); BB(g,team,x0,x1,eave(n)-.62,eave(n)-.1,-.1,.09);
      for(let k=0;k<4;k++){ const x=x0+(k+.5)*(x1-x0)/4; if(k==1||k==2) balcony(g,x,fl(1),2.2,0,false); else winArch(g,x,fl(1)+.85,1.2,1.1,0,{shut:1});
        B(g,wood,x-.5,G0+1.2,-1.85,1.1,2.4,.14,0); B(g,glass,x+.7,G0+1.5,-1.85,.8,1.4,.14,0); }
      const q=face(6.5,0,-PI/2), a=-x1, b=-x0; for(let k=0;k<4;k++){ const x=a+(k+.5)*(b-a)/4; winArch(q,x,fl(1)+.85,1.2,1.1,0,{shut:1}); if(k%2) winSq(q,x,G0+1.1,1.5,1.7); else { B(q,trim,x,G0+1.25,.03,1.4,2.55,.14); B(q,wood,x,G0+1.2,.08,1.1,2.35,.14); } }
      BB(q,team,a,b,eave(n)-.62,eave(n)-.1,-.1,.09); BB(q,trim,a,b,fl(1)-.16,fl(1)+.06,-.1,.14);
      const r=face(10.15,0,PI/2); tileRoof(r,x0,x1,0,7.3,eave(n),2.4); }
    // gateway block with a tunnel, and curved mission parapet with a hanging bell
    for(const s of [-1,1]) BB(g,white,s>0?2:-W,s>0?W:-2,.2,8.4,-7.6,.3,0); BB(g,white,-2.1,2.1,4.7,8.4,-7.6,.2,0);
    const half=[[W,.2],[W,8.2],[4.1,8.5],[3.9,9.3],[3.4,10.1],[2.7,10.5],[2.55,11.2],[2.2,12.1],[1.5,12.9],[.7,13.3]];
    for(const [z,back] of [[0,0],[-7.8,1]]){ const P=half.map(p=>back&&p[1]>8.3?[p[0],8.3+(p[1]-8.3)*.5]:p), sh=shape([...P,...P.map(p=>[-p[0],p[1]]).reverse()]);
      sh.holes.push(new THREE.Path(archPts(3.6,2.6).map(q=>new THREE.Vector2(q[0],.25+q[1])))); if(!back) sh.holes.push(new THREE.Path(archPts(1.5,1.35).map(q=>new THREE.Vector2(q[0],9.5+q[1]))));
      add(new THREE.ExtrudeGeometry(sh,{depth:.7,bevelEnabled:false}),white,0,0,z,g);
      for(let i=1;i<P.length;i++) for(const s of [-1,1]){ const p=P[i], q=P[i+1]||[0,p[1]+.05], dx=q[0]-p[0], dy=q[1]-p[1]; if(p[1]<8) continue; const c=B(g,tileCap,s*(p[0]+q[0])/2,(p[1]+q[1])/2+.05,z+.35,Math.hypot(dx,dy)+.12,.2,1.0); c.rotation.z=s*Math.atan2(dy,dx); }
      const zz=back?z-.1:z+.68; add(ringGeo(3.6,2.6,.4,.14),stone,0,.25,zz,g); BB(g,team,-W-.03,W+.03,7.1,7.75,z-.06,z+.79); BB(g,trim,-W-.1,W+.1,7.75,7.95,z-.12,z+.86); BB(g,trim,-W-.08,W+.08,6.95,7.1,z-.1,z+.83);
      for(const s of [-1,1]) lantern(g,s*2.9,3.1,back?z-.36:z+.7); }
    add(ringGeo(1.5,1.35,.2,.14),trim,0,9.5,.66,g); B(g,wood,0,11.1,.35,1.7,.16,.2,0); add(cyl(.2,.5,.75,12),bell,0,10.62,.35,g); add(cyl(.55,.55,.1,12),bell,0,10.24,.35,g); B(g,iron,0,10.1,.35,.12,.25,.12,0);
    for(const s of [-1,1]) winArch(g,s*3.3,4.9,.8,1.0,.7); B(g,wood,0,5.95,.76,2.4,.7,.16); for(let k=-3;k<=3;k++) B(g,trim,k*.29,5.95,.86,.16,.34,.06,0);
    tileRoof(face(10.2,0,0),-3.35,3.5,0,8.3,8.35,1.5,.1); for(const s of [-1,1]) BB(g,white,s>0?W-.5:-W,s>0?W:-W+.5,8.3,9.1,-7.1,0,0); }
  // side wings: ground arcade to the court, balconies above; vigas on the outer long sides
  for(const s of [1,-1]){ const n=s>0?2:3, m=s>0?rose:sand, L=6.2, D=7.2;
    const c=face(0,s*16.4,s>0?PI:0); wingBody(c,m,L,D,n,{gal:2}); arcade(c,m,-L,L,G0,fl(1)-.1,3,2.7,1.95,.02,.45,{base:1});
    BB(c,trim,-L,L,fl(1)-.16,fl(1)+.06,-.1,.16); BB(c,team,-L,L,eave(n)-.62,eave(n)-.1,-.1,.09);
    for(let k=-1;k<=1;k++){ B(c,wood,k*4.1-.5,G0+1.2,-1.95,1.1,2.4,.14,0); B(c,glass,k*4.1+.8,G0+1.5,-1.95,.9,1.4,.14,0); }
    for(let i=1;i<n;i++){ for(const k of [-1,1]) balcony(c,k*3.5,fl(i),2.9,0,i==n-1&&n>2); winArch(c,0,fl(i)+.9,1.25,1.15); }
    const o=face(0,s*23.6,s>0?0:PI); BB(o,stone,-L,L,.2,1.0,-.1,.12); BB(o,trim,-L,L,fl(1)-.16,fl(1)+.06,-.1,.14); BB(o,team,-L,L,eave(n)-.62,eave(n)-.1,-.1,.09);
    for(let i=0;i<n;i++) for(let k=-1;k<=1;k++){ const x=k*4; if(!i){ winArch(o,x,1.6,1.7,1.1); B(o,iron,x,2.35,.2,1.6,.07,.07,0); for(let j=-2;j<=2;j++) B(o,iron,x+j*.34,2.35,.17,.05,1.5,.08,0); } else if(k) winArch(o,x,fl(i)+.9,1.3,1.15,0,{shut:1}); else balcony(o,x,fl(i),2.9,0,i==n-1); }
    vigas(o,-L,L,eave(n)-.9); tileRoof(face(0,s*20,0),-L,L,0,7.2,eave(n),2.4); }

  // ---- corner towers
  function tower(cx,cz,n,sx,sz,roofX,roofZ,dome){
    const H=4, m=white, y=eave(n), t=group(cx,0,cz); BB(t,m,-H,H,.2,y,-H,H,.05);
    BB(t,stone,-H-.1,H+.1,.2,1.15,-H-.1,H+.1); BB(t,trim,-H-.16,H+.16,1.12,1.28,-H-.16,H+.16);
    const top=y+3.25;
    for(let k=0;k<4;k++){ const r=k*PI/2, nx=Math.round(Math.sin(r)), nz=Math.round(Math.cos(r)), g=face(nx*H,nz*H,r,t), out=nx?nx==sx:nz==sz, from=out?0:nx?roofX:roofZ;
      for(let i=0;i<n;i++) if(fl(i)>=from-.6){ if(out&&i==n-1){ balcony(g,0,fl(i),3.0,0,false,.8); for(const q of [-1,1]) winArch(g,q*2.65,fl(i)+.95,.75,1.2); }
          else for(const q of [-1,1]) i?winArch(g,q*1.75,fl(i)+.9,1.15,1.2,0,{}):winSq(g,q*1.8,fl(0)+1.35,1.5,1.6); 
          if(out&&i&&i<n-1) BB(g,trim,-H,H,fl(i)-.12,fl(i)+.04,-.1,.1); }
      if(from<y-1.4){ BB(g,team,-H-.09,H+.09,y-.9,y-.08,-.1,.1); }
      BB(g,trim,-H-.22,H+.22,y-.08,y+.18,-.5,.22);
      arcade(g,m,-H,H,y+.1,top,3,1.75,1.55,0,.5,{rail:1});                       // open belvedere
      vigas(g,-H+.3,H-.3,top-.18,0,.92); BB(g,trim,-H-.3,H+.3,top-.02,top+.2,-.6,.3); }
    BB(t,pave,-H+.1,H-.1,y,y+.12,-H+.1,H-.1,0); BB(t,shade,-H,H,top-.06,top+.24,-H,H,0); B(t,wood,0,(y+top)/2,0,1.5,top-y,1.5,0);
    if(dome){ const Y=top+.2; for(const q of [-1,1]) for(const p of [-1,1]){ B(t,m,q*(H-.45),Y+.5,p*(H-.45),.9,1.1,.9); const f=add(cyl(0,.6,.8,4),tileCap,q*(H-.45),Y+1.42,p*(H-.45),t); f.rotation.y=PI/4; }
      add(cyl(3.25,3.35,1.1,16),m,0,Y+.5,0,t); add(cyl(3.5,3.5,.2,16),trim,0,Y+1.1,0,t);
      for(let i=0;i<8;i++){ const g=face(0,0,i*PI/4+PI/8,t); g.position.y=Y; B(g,glass,0,.55,3.22,.8,.6,.16,0); }
      const d=add(new THREE.SphereGeometry(3.3,24,8,0,2*PI,0,PI/2),team,0,Y+1.15,0,t); d.scale.y=.86;
      for(let i=0;i<8;i++){ const r=add(memo('dr',()=>new THREE.TorusGeometry(3.32,.1,5,12,PI/2)),trim,0,Y+1.15,0,t); r.rotation.y=i*PI/4; r.scale.y=.86; }
      const L=Y+3.95; add(cyl(.8,.9,.3,10),trim,0,L,0,t); add(cyl(.55,.55,1.1,8),glass,0,L+.6,0,t); for(let i=0;i<8;i++) B(t,trim,.6*Math.cos(i*PI/4),L+.6,.6*Math.sin(i*PI/4),.15,1.1,.15,0);
      add(cyl(.1,.95,.8,10),tileCap,0,L+1.5,0,t); add(new THREE.SphereGeometry(.18,8,6),bell,0,L+2,0,t); }
    else { const o=H+.36, h=2.9, Y=top+.18, c=add(memo('py',()=>cyl(.02,o*Math.SQRT2,h,4).rotateY(PI/4)),tileB,0,Y+h/2,0,t);
      const a=Math.atan2(h,o), S=Math.hypot(h,o);
      for(let k=0;k<4;k++){ const g=group(0,Y+h,0,t); g.rotation.y=k*PI/2; const q=group(0,0,0,g); q.rotation.x=a; const N=15;
        for(let i=0;i<N;i++){ const x=-o+(i+.5)*2*o/N, l=S*(1-Math.abs(x)/o)+.1; const b=add(ribGeo(l),tiles[rnd()*4|0],x,.06,S-l/2+.06,q); b.rotation.x=PI/2; }
        const hl=Math.hypot(o*Math.SQRT2,h)-.35, hh=group(0,0,0,g); hh.rotation.y=PI/4; const hq=group(0,0,0,hh); hq.rotation.x=Math.atan2(h,o*Math.SQRT2); const b=add(memo('hp',()=>new THREE.CylinderGeometry(.2,.26,hl,6)),tileCap,0,.12,hl/2,hq); b.rotation.x=PI/2;
        BB(g,wood,-o+.05,o-.05,-h-.16,-h+.02,o-.22,o-.06,0); }
      add(cyl(.3,.42,.5,8),tileCap,0,Y+h+.12,0,t); add(new THREE.SphereGeometry(.26,8,6),team,0,Y+h+.55,0,t); }
  }
  const rF=eave(2)+2.4, rR=eave(4)+2.6, rP=eave(2)+2.4, rN=eave(3)+2.4;
  tower( 10.1, 20.1, 2, 1, 1, rP, rF, false);
  tower( 10.1,-20.1, 4, 1,-1, rN, rF, false);
  tower(-10.1, 20.1, 5,-1, 1, rP, rR, false);
  tower(-10.1,-20.1, 6,-1,-1, rN, rR, true);

  // ---- stucco chimneys with tiled caps, roof vents
  for(const [x,z,y] of [[-11.6,-8,16],[-11.6,8,16],[-8.2,1,15.8],[2.5,-21.6,12.4],[-2.5,21.4,9],[11.8,-11.5,9]]){ B(R,white,x,y+.4,z,1.3,3.4,1.1); B(R,trim,x,y+2.12,z,1.6,.18,1.4);
    for(const q of [-.45,.45]) B(R,white,x+q,y+2.4,z,.2,.5,.9); const c=add(memo('cc',()=>cyl(.1,1.15,.55,4)),tileCap,x,y+2.88,z,R); c.rotation.y=PI/4; }
  for(const [x,z,y] of [[-8,-11,15.9],[-8,-4,15.9],[-8,6,15.9],[-8,12,15.9],[8.6,9,9],[8.6,-8,9],[-3,-18.4,12.4],[3,18.4,9]]){ add(cyl(.13,.13,1.2,8),woodL,x,y+.3,z,R); add(cyl(.26,.26,.12,8),woodL,x,y+.92,z,R); }
}});
