registerVehicle({ id:'flats-deco', name:'Deco Apartments', nation:'United States', role:'Beach-town Art Deco apartments', build(K){
  const {THREE, add, box, cyl, plate, M, paint, mats, team} = K;
  // ---------- materials ----------
  const pink=paint(0xf2a79a), pinkD=paint(0xdf8577), cream=paint(0xfaf0dc), mint=paint(0x7fcfb8), mintD=paint(0x4fae98), deckC=paint(0x74bfae), coral=paint(0xee8f78),
    conc=paint(0xc4bcae), white=paint(0xf7f4ec), frame=M(0xf3efe4), dark=mats.steel, glass=mats.glass, block=M(0x8fd0d6,{roughness:.3}), pale=M(0xc9ccca), lamp=mats.lamp, neon=M(0xffffff,{emissive:0x664040});
  // ---------- helpers ----------
  const cache={}, G=(w,h,d,b=0)=>{ const k=[w,h,d,b].map(v=>v.toFixed(3)).join(); return cache[k]||(cache[k]=box(w,h,d,b)); };
  const Bb=(w,h,d,m,x,y,z,b=0)=>add(G(w,h,d,b),m,x,y+h/2,z);
  const cc={}, C=(rt,rb,h,m,x,y,z,s=12)=>{ const k=[rt,rb,h,s].join(); return add(cc[k]||(cc[k]=cyl(rt,rb,h,s)),m,x,y+h/2,z); };
  const SEG=8;
  // block = {x0,x1,z0,z1,r}; o = outward offset
  const rr=(b,o=0)=>{ const r=b.r+o, p=[], cs=[[b.x1-b.r,b.z1-b.r,0],[b.x0+b.r,b.z1-b.r,1],[b.x0+b.r,b.z0+b.r,2],[b.x1-b.r,b.z0+b.r,3]];
    cs.forEach(([cx,cz,q])=>{ for(let i=0;i<=SEG;i++){ const a=(q+i/SEG)*Math.PI/2; p.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]); } }); return p; };
  const slab=(b,o,y,h,m)=>plate(rr(b,o),y,y+h,m,undefined,0);
  // oriented box on a wall: point (x,z), outward normal angle a, out = centre distance from wall
  const W=(x,z,a,u,out,w,h,d,m,y,b=0)=>{ const c=Math.cos(a), s=Math.sin(a), g=add(G(d,h,w,b),m,x+c*out-s*u,y+h/2,z+s*out+c*u); g.rotation.y=-a; return g; };
  const curve=(b,y,h,qs=[0,1,2,3])=>{ // wraparound corner window
    const cs=[[b.x1-b.r,b.z1-b.r],[b.x0+b.r,b.z1-b.r],[b.x0+b.r,b.z0+b.r],[b.x1-b.r,b.z0+b.r]], da=Math.PI/2/SEG, rm=b.r*Math.cos(da/2), sw=2*b.r*Math.sin(da/2);
    for(const q of qs){ const [cx,cz]=cs[q];
      for(let i=0;i<SEG;i++){ const a=q*Math.PI/2+da*(i+.5), x=cx+Math.cos(a)*rm, z=cz+Math.sin(a)*rm; W(x,z,a,0,.03,sw+.03,h,.12,glass,y); W(x,z,a,0,.07,sw+.03,.07,.12,frame,y+h*.6); }
      for(let i=0;i<=SEG;i++){ const a=q*Math.PI/2+da*i; W(cx+Math.cos(a)*b.r,cz+Math.sin(a)*b.r,a,0,.08,.09,h,.14,frame,y); } } };
  const win=(x,z,a,u,y,w,h)=>{ W(x,z,a,u,.04,w+.2,h+.2,.1,frame,y-.1); const n=w>1.7?3:2, p=w/n; for(let i=0;i<n;i++) W(x,z,a,u-w/2+p*(i+.5),.08,p-.07,h*.6-.05,.08,glass,y), W(x,z,a,u-w/2+p*(i+.5),.08,p-.07,h*.4-.05,.08,glass,y+h*.6); };
  const tor=new THREE.TorusGeometry(.62,.12,6,16), disc=new THREE.CylinderGeometry(.6,.6,.1,16);
  const porthole=(x,z,a,y,s=1)=>{ const c=Math.cos(a), sn=Math.sin(a), t=add(tor,frame,x+c*.07,y,z+sn*.07); t.rotation.y=Math.PI/2-a; t.scale.set(s,s,1); const d=add(disc,glass,x+c*.05,y,z+sn*.05); d.rotation.set(0,-a,-Math.PI/2,'YXZ'); d.scale.set(s,1,s); };
  // rounded balcony: half-round slab, solid curved front, pipe rail
  const half=(r,n=9)=>{ const p=[]; for(let i=0;i<=n;i++){ const t=-Math.PI/2+Math.PI*i/n; p.push([Math.cos(t)*r*.86,Math.sin(t)*r]); } return p; };
  const shape=(pts,h)=>{ const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))), g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}); g.rotateX(-Math.PI/2); return g; };
  const ringPts=(r,t)=>[...half(r),...half(r-t).reverse()];
  const bS=shape(half(1.5),.2), bW=shape(ringPts(1.5,.1),.55), bR=shape(ringPts(1.47,.07),.07), bT=shape(half(1.62),.14);
  const at=(g,m,x,y,z,a)=>{ const o=add(g,m,x,y,z); o.rotation.y=-a; return o; };
  const balcony=(x,z,a,y)=>{ at(bS,white,x,y-.12,z,a); at(bW,cream,x,y+.08,z,a); at(bR,pale,x,y+.98,z,a); at(bR,pale,x,y+.8,z,a);
    for(const t of [-1.2,-.6,0,.6,1.2]) W(x,z,a,Math.sin(t)*1.43,Math.cos(t)*1.43*.86,.06,.5,.06,pale,y+.52);
    W(x,z,a,0,.04,2,2.35,.1,frame,y+.06); for(const s of [-.47,.47]) W(x,z,a,s,.08,.84,2.15,.1,glass,y+.12); };
  // ---------- massing ----------
  const H0=4.3, H=3.2, N=6, Y=k=>k?.2+H0+H*(k-1):.2, HP=Math.PI/2;
  const main={x0:-13.2,x1:12.6,z0:-23.5,z1:23.5,r:6.2}, up={x0:-11.6,x1:-1.1,z0:-15.2,z1:15.2,r:5};
  Bb(30,.2,50,conc,0,0,0,.04); for(let i=1;i<12;i++) Bb(1.2,.03,.06,dark,14.3,.2,-25+i*4.17);
  slab(main,0,.2,Y(N)-.2,pink); slab(main,.12,.2,.75,mintD); slab(main,.05,.95,.18,cream);
  const YU=Y(N), U2=YU+2*H; slab(up,0,YU-.1,2*H+.1,pink);
  const TX=13.3, TZ=3.7;
  // ---------- storeys: ledges, stripes, windows ----------
  const stripes=(b,y0,last)=>{ slab(b,.5,y0+2.5,.2,white); slab(b,.62,y0+2.56,.08,mintD); if(!last){ slab(b,.07,y0+3,.2,mint); slab(b,.07,y0+3.4,.2,mint); slab(b,.12,y0+3.86,.12,white); } };
  for(let k=0;k<N;k++){
    const y=Y(k), b=main;
    if(!k){ slab(b,.75,3.5,.22,white); slab(b,.12,3.72,.86,team); slab(b,.2,4.58,.12,white); }
    else stripes(b,y,k===N-1);
    const wy=k?y+.98:1.2, wh=k?1.45:2.15; curve(b,wy,wh);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){ const z=s*(7.55+i*3.75); // street
        if(k&&i===1) balcony(b.x1,z,0,y); else win(b.x1,z,0,0,wy,2.5,wh); }
      for(let i=0;i<4;i++){ const x=-5.5+i*3.5; k&&i===1?balcony(x,s*23.5,s*HP,y):win(x,s*23.5,s*HP,0,wy,2.2,wh); }
      for(let i=0;i<4;i++){ const z=s*(3.9+i*3.9); if(k&&i===2) balcony(b.x0,z,Math.PI,y); else win(b.x0,z,Math.PI,0,wy,2.1,wh); }
    }
    // rear stair: glass-block strip
    if(k) porthole(b.x0,0,Math.PI,y+1.6,1.25);
  }
  for(const s of [-1,1]) { Bb(.5,YU+1.2,.5,cream,-13.35,.2,s*1.75); C(.09,.09,YU-.85,pale,-13.42,.2,s*13.7,8); }
  Bb(.2,2.4,1.9,frame,-13.25,.2,0); for(const s of [-.42,.42]) Bb(.2,2.15,.74,glass,-13.31,.25,s); Bb(1.1,.16,2.9,white,-13.7,2.75,0);
  for(let k=0;k<2;k++){ const y=YU+k*H; stripes(up,y,k===1); curve(up,y+.98,1.45);
    for(let i=0;i<6;i++) win(up.x0,-8+i*3.2,Math.PI,0,y+.98,2.1,1.45);
    for(const s of [-1,1]){ for(let i=0;i<2;i++) win(up.x1,s*(5.4+i*2.8),0,0,y+(k?.98:.3),1.7,k?1.45:2.1); } }
  // ---------- parapets with ship rails, inlaid roof decks ----------
  const hole=(b,o,i,y,h,m)=>{ const mk=p=>p.map(q=>new THREE.Vector2(q[0],-q[1])), s=new THREE.Shape(mk(rr(b,o))); s.holes.push(new THREE.Path(mk(rr(b,-i)))); const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}); g.rotateX(-HP); return add(g,m,0,y,0); };
  const parapet=(b,y)=>{ hole(b,.06,.3,y-.35,1.0,pink); hole(b,.12,.36,y+.62,.12,mintD); hole(b,-.1,.17,y+1.1,.07,pale); hole(b,-.1,.17,y+.92,.05,pale);
    const p=rr(b,-.135); for(let i=0;i<p.length;i++){ const q=p[(i+1)%p.length], L=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]), n=Math.max(1,Math.round(L/1.5)); for(let j=0;j<n;j++) Bb(.06,.42,.06,pale,p[i][0]+(q[0]-p[i][0])*j/n,y+.72,p[i][1]+(q[1]-p[i][1])*j/n); }
    slab(b,-.3,y,.05,deckC); hole(b,-1.1,1.45,y+.05,.04,coral); hole(b,-1.75,1.95,y+.05,.04,white); };
  parapet(main,YU); parapet(up,U2);
  // ---------- front corner drums, one storey higher ----------
  for(const s of [-1,1]){ const d={x0:.2,x1:12.6,z0:s*17.3-6.2,z1:s*17.3+6.2,r:6.2}, y=YU+.02;
    slab(d,.02,y-.3,3.9,pink); curve(d,y+.95,1.5); slab(d,.75,y+2.6,.24,white); slab(d,.14,y+2.84,.9,team); slab(d,.3,y+3.7,.2,white);
    slab(d,-.5,y+3.9,.06,deckC); slab(d,-1.3,y+3.9,.5,cream); slab(d,-1.15,y+4.36,.14,mintD); slab(d,-2.7,y+4.4,.55,coral); slab(d,-2.55,y+4.9,.14,white); slab(d,-4.2,y+5,.5,cream);
    C(.12,.3,2.2,white,6.4,y+5.4,s*17.3,10); add(new THREE.SphereGeometry(.35,10,8),mintD,6.4,y+7.7,s*17.3);
    for(let i=0;i<12;i++){ const a=i*Math.PI/6; W(6.4+Math.cos(a)*4.9,s*17.3+Math.sin(a)*4.9,a,0,.03,.9,.26,.1,lamp,y+4.0); } }
  // ---------- central fin tower ----------
  { const x0=4.2, y1=31.4;
    Bb(6.9,5.4,6.2,pink,1.8,YU-.05,0); Bb(7,.3,6.6,white,1.8,YU+5.3,0); Bb(6.8,.1,6,deckC,1.8,YU+5.56,0); for(const s of [-1,1]) for(const k of [0,1]) win(1.6,s*3.1,s*HP,0,YU+.9+k*2.5,3.2,1.4);
    Bb(8.6,24,10.8,cream,9.1-.05,.2,0,.05); // shoulders
    for(const s of [-1,1]) for(let k=1;k<7;k++) porthole(13.35,s*4.6,0,Y(k)+1.65,.85);
    for(const q of [[24.2,.3,mintD],[23.4,.2,mint],[22.9,.2,mint]]) Bb(8.6+.3,q[1],10.8+.3,q[2],9.05,q[0]-.05,0);
    Bb(13.95-x0,y1,TZ*2,cream,(13.95+x0)/2,.2,0,.05);
    // stepped crown
    Bb(10.1,1.7,7.75,team,9.05,29.3,0); Bb(10.3,.2,8,white,9.05,31,0); Bb(10.3,.2,8,white,9.05,29.15,0);
    Bb(9,1.7,5.8,mint,8.9,31.2,0,.05); Bb(9.25,.2,6.05,white,8.9,32.85,0); Bb(7.6,1.3,4,cream,8.8,33,0,.05); Bb(7.85,.2,4.25,mintD,8.8,34.25,0);
    // glass-block strips and three street fins
    for(const s of [-1,1]){ for(let i=0;i<15;i++) for(const u of [-.42,.42]) Bb(.12,1.32,.78,block,13.98,7.6+i*1.4,s*1.95+u); Bb(.08,21.3,1.9,frame,13.96,7.45,s*1.95);
      Bb(.75,24.6,.36,mint,14.1,5.4,s*.85,.04); Bb(.5,24,.3,pinkD,14.05,5.4,s*3.35,.04); }
    Bb(1,30.4,.6,team,14.25,5.4,0,.05); Bb(1.08,.35,.75,white,14.25,35.6,0,.04); Bb(8,1.5,.6,white,9.8,34.3,0,.05); Bb(8.1,.2,.75,mintD,9.8,35.7,0);
    // side faces: vertical flutes above the roofs, portholes
    for(const s of [-1,1]){ for(let i=0;i<9;i++) i%4===0?0:Bb(.34,4.75,.16,mint,5.2+i*.96,24.45,s*(TZ+.06)); for(const i of [0,4,8]) Bb(.34,4.75,.2,pinkD,5.2+i*.96,24.45,s*(TZ+.08)); }
    for(let i=0;i<5;i++) Bb(.16,2.8,.34,mint,x0-.06,26.4,-2.6+i*1.3);
    // entrance
    Bb(.3,3.1,6.2,frame,13.95,.2,0); for(let i=0;i<6;i++) Bb(.12,2.2,.86,glass,14.1,.3,-2.45+i*.98); Bb(.12,.5,5.8,glass,14.1,2.65,0); for(const z of [-.12,.12]) Bb(.08,.9,.05,pale,14.18,.9,z);
    const can={x0:9,x1:14.95,z0:-6,z1:6,r:1.6}; slab(can,-.12,3.5,.95,white); slab(can,-.04,3.68,.42,team); slab(can,.0,4.4,.14,mintD); for(const z of [-4.5,-2.7,-.9,.9,2.7,4.5]) C(.2,.2,.07,lamp,14.4,3.46,z,10);
    for(const s of [-1,1]) C(.16,.16,3.35,cream,14.5,.2,s*4.6,12), C(.26,.26,.2,mintD,14.5,.2,s*4.6,12);
    // stand-up letters on the canopy
    const F={P:['111','101','111','100','100'],A:['111','101','111','101','101'],L:['100','100','100','100','111'],M:['10001','11011','10101','10001','10001'],S:['111','100','111','001','111']}, c=.27; let u=2.75;
    Bb(.1,.12,6.2,dark,14.7,4.52,0);
    for(const ch of 'PALMS'){ const g=F[ch], w=g[0].length; g.forEach((row,r)=>{ let i=0; while(i<w){ if(row[i]!=='1'){i++;continue;} let e=i; while(e<w&&row[e]==='1')e++; Bb(.16,c+.02,(e-i)*c,neon,14.7,4.62+(4-r)*c,u-(i+e)/2*c); i=e; } }); u-=(w+1.15)*c; }
  }
  // ---------- roofscape ----------
  { const cowl=(x,z,y,a)=>{ C(.28,.28,1.1,white,x,y,z,10); const h=add(new THREE.SphereGeometry(.48,10,8),white,x,y+1.3,z); const m=C(.36,.36,.14,coral,x+Math.cos(a)*.4,y+1.23,z+Math.sin(a)*.4,10); m.rotation.set(0,-a,-HP,'YXZ'); };
    const ac=(x,z,y)=>{ Bb(1.9,1,1.4,white,x,y,z,.05); for(const q of [-.45,.45]){ C(.38,.38,.1,dark,x+q,y+1,z,12); C(.1,.1,.14,pale,x+q,y+1,z,8); } for(let i=0;i<5;i++) Bb(1.7,.05,.04,pale,x,y+.2+i*.15,z+.72); };
    const y=YU+.08, yu=U2+.08;
    for(const s of [-1,1]){ for(let i=0;i<4;i++) ac(-10+i*2.7,s*20.4,y); cowl(-3,s*17.6,y,0); cowl(-5,s*17.6,y,0); cowl(-7,s*17.6,y,0);
      // round skylights in the lower roof and on top
      C(1.5,1.5,.35,white,-9.6,y,s*16.4,20); C(1.3,1.3,.12,glass,-9.6,y+.33,s*16.4,20);
      C(2.2,2.2,.4,white,-6.3,yu,s*7.6,24); C(1.95,1.95,.14,glass,-6.3,yu+.36,s*7.6,24); for(let i=0;i<4;i++){ const m=Bb(3.9,.08,.09,frame,-6.3,yu+.48,s*7.6); m.rotation.y=i*Math.PI/4; }
      cowl(-3.6,s*5.2,yu,0); cowl(-3.6,s*12,yu,0); ac(-6.3,s*12,yu); C(1.3,1.3,.35,white,4.2,y,s*8.6,20); C(1.1,1.1,.12,glass,4.2,y+.33,s*8.6,20); }
    // round lift house
    C(3.2,3.2,2.7,cream,-6.3,yu-.05,0,28); C(3.25,3.25,.25,mint,-6.3,yu+.5,0,28); C(3.25,3.25,.25,mint,-6.3,yu+.95,0,28); C(3.7,3.7,.22,white,-6.3,yu+2.6,0,28); C(2.6,2.9,.4,coral,-6.3,yu+2.8,0,28); C(1.4,1.6,.3,white,-6.3,yu+3.2,0,20);
    for(let i=0;i<8;i++){ const a=i*Math.PI/4+.4; porthole(-6.3+Math.cos(a)*3.2,Math.sin(a)*3.2,a,yu+1.85,.7); }
  }
}});
