registerVehicle({ id:'airport-rts', name:'Airfield', nation:'United States', role:'Aircraft hangar and air traffic control tower', build(K){
  const {THREE, add, plate, frustum, paint, M, mats, team} = K;
  const V = (x,y,z) => new THREE.Vector3(x,y,z), PI = Math.PI;
  const m = { roofA:paint(0x82907c), roofB:paint(0x78866f), rib:paint(0xb9c0b0), white:paint(0xeeebe0), wall:paint(0xd6cdb6), wallB:paint(0xc6bca3), conc:paint(0xb5b0a2),
    concD:paint(0x8d897e), slab:paint(0x66696a), slabB:paint(0x5c5f61), gravel:paint(0xcfcabb), hvac:paint(0xc3c6c2), metal:M(0x6f7673,{roughness:.6}), sky:M(0xa9d4e0,{roughness:.3}),
    yel:M(0xf2b71c), blk:M(0x1d1e1f), wht:M(0xf6f3ea), red:M(0xc53a22), inner:M(0x7d827f), innerD:M(0x4b5254), glow:M(0xfff2c8,{emissive:0xffe9b0,emissiveIntensity:.7}), blue:M(0x3f86ff,{emissive:0x1f5ef0,emissiveIntensity:.5}) };
  // ---- small toolkit
  const geo = {}, G = (w,h,d) => geo[[w,h,d].map(v=>v.toFixed(3))] || (geo[[w,h,d].map(v=>v.toFixed(3))] = new THREE.BoxGeometry(w,h,d));
  const cy = {}, C = (a,b,h,s=10) => cy[[a,b,h,s]] || (cy[[a,b,h,s]] = new THREE.CylinderGeometry(a,b,h,s));
  const B = (mt,x0,x1,y0,y1,z0,z1) => add(G(x1-x0,y1-y0,z1-z0), mt, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2);
  const beam = (p,q,w,mt) => { const o = add(G(w,w,p.distanceTo(q)), mt, (p.x+q.x)/2, (p.y+q.y)/2, (p.z+q.z)/2); o.lookAt(q); return o; };
  // side = 'x+','x-','z+','z-' : put a box on a wall plane. u along wall, y centre, out from face
  const on = (s,f,u,y,w,h,t,mt,o=0) => { const d = s[1]==='+'?1:-1, c = f+d*(o+t/2-.02); return s[0]==='x' ? add(G(t+.04,h,w),mt,c,y,u) : add(G(w,h,t+.04),mt,u,y,c); };
  const win = (s,f,u,y,w,h,n=2) => { on(s,f,u,y,w,h,.05,mats.glass);
    on(s,f,u,y+h/2+.07,w+.32,.16,.13,m.white); on(s,f,u,y-h/2-.08,w+.42,.18,.22,m.white);
    for(const e of [-1,1]) on(s,f,u+e*(w/2+.07),y,.15,h,.13,m.white);
    for(let i=1;i<n;i++) on(s,f,u-w/2+i*w/n,y,.09,h,.1,m.white); };
  const door = (s,f,u,y0,w=1.2,h=2.2) => { on(s,f,u,y0+h/2,w+.3,h+.15,.08,m.white); on(s,f,u,y0+h/2,w,h,.14,m.metal); on(s,f,u,y0+h*.72,w*.55,h*.28,.18,mats.glass); on(s,f,u+w*.36,y0+1,.08,.2,.22,mats.steel); };
  const rail = (pts,y,mt,step=1.5) => { for(let i=0;i<pts.length-1;i++){ const a=V(pts[i][0],y,pts[i][1]), b=V(pts[i+1][0],y,pts[i+1][1]), n=Math.max(1,Math.round(a.distanceTo(b)/step));
      for(const h of [.55,1.08]) beam(a.clone().setY(y+h), b.clone().setY(y+h), .07, mt);
      for(let k=0;k<n;k++){ const p=a.clone().lerp(b,k/n); add(G(.08,1.1,.08),mt,p.x,y+.55,p.z); } } };

  // ---- pad and apron
  const P = .4; B(m.conc,-25,25,0,P,-20,20);
  for(let i=0;i<2;i++) for(let j=0;j<8;j++) B((i+j)%2?m.slab:m.slabB, 15.3+i*4.75, 19.95+i*4.75, P-.1, P+.05, -19.8+j*4.95, -14.95+j*4.95);
  const zc = 5.1, T0 = P+.05;
  const mark = (x0,x1,z0,z1) => { B(m.blk,x0-.22,x1+.22,T0-.05,T0+.035,z0-.22,z1+.22); B(m.yel,x0,x1,T0-.05,T0+.075,z0,z1); };
  mark(14.9,24.6,zc-.35,zc+.35);                                         // lead-out line
  for(const e of [-1,1]) for(let k=0;k<5;k++) mark(20.6+k*.0, 21.3, zc+e*(2.1+k*2.55)-.75, zc+e*(2.1+k*2.55)+.75);   // hold-short dashes
  B(m.yel,22.3,23,T0-.05,T0+.075,-19.4,zc-.7); B(m.yel,22.3,23,T0-.05,T0+.075,zc+.7,19.4);
  for(let k=0;k<4;k++){ const a=add(G(3.2,.09,.7),m.wht,19.2,T0+.03,-18+k*2.6); a.rotation.y=.7; }
  for(let k=0;k<9;k++){ add(C(.2,.26,.3,8),m.metal,24.55,T0+.12,-18.8+k*4.7); add(new THREE.SphereGeometry(.19,8,6),m.blue,24.55,T0+.33,-18.8+k*4.7); }

  // ---- hangar
  const X0=-24.5, X1=14.6, R=14, RY=13.6, SP=5.6, N=16, NB=10, bay=(X1-X0)/NB;
  const pt = (a,o) => [zc-(R+o)*Math.cos(a), SP+(RY+o)*Math.sin(a)];
  const arch = (oi,oo,x0,x1,mt,legs=true) => { const s=new THREE.Shape(), out=[], inn=[];
    for(let i=0;i<=N;i++){ out.push(pt(i/N*PI,oo)); inn.push(pt(i/N*PI,oi)); }
    if(legs){ out.unshift([out[0][0],P-.05]); out.push([out[N+1][0],P-.05]); inn.unshift([inn[0][0],P-.05]); inn.push([inn[N+1][0],P-.05]); }
    [...out,...inn.reverse()].forEach(([z,y],i)=> i?s.lineTo(-z,y):s.moveTo(-z,y));
    const g=new THREE.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false}); g.rotateY(PI/2); return add(g,mt,x0); };
  arch(-.4,0,X0,X1,m.concD);
  for(let b=0;b<=NB;b++){ const x=X0+b*bay; if(b<NB&&b>0) arch(0,.34,x-.2,x+.2,m.rib); if(b>0&&b<NB) arch(-.85,-.4,x-.16,x+.16,m.metal); }
  arch(-.45,.75,X1-.5,X1+.55,m.white); arch(-.45,.6,X0-.35,X0+.45,m.white);
  arch(.7,.87,X1-.25,X1+.3,team);
  for(let i=0;i<N;i++){ const p=pt(i/N*PI,0), q=pt((i+1)/N*PI,0), dz=q[0]-p[0], dy=q[1]-p[1], L=Math.hypot(dz,dy), th=-Math.atan2(dy,dz), nz=-dy/L, ny=dz/L;
    const put=(x,w,d,t,mt,o=0)=>{ const e=add(G(w,t,d),mt,x,(p[1]+q[1])/2+ny*(t/2+o-.03),(p[0]+q[0])/2+nz*(t/2+o-.03)); e.rotation.x=th; return e; };
    for(let b=0;b<NB;b++){ const xc=X0+(b+.5)*bay;
      if(b>=7){ put(xc,bay-.42,L-.02,.16,(i+b)%2?team:m.white); continue; }
      const light=(i===4||i===11)&&b<7;
      if(light){ put(xc,bay-.5,L-.1,.2,m.white); for(const e of [-1,0,1]) put(xc+e*1.08,.94,L-.5,.28,m.sky); continue; }
      for(const e of [-1,1]) put(xc+e*(bay-.42)/4,(bay-.42)/2-.05,L-.05,.14,(b+(e>0))%2?m.roofA:m.roofB);
      if(i>0&&i<N-1) put(xc,.1,L-.1,.24,m.rib);
    } }
  const crown=SP+RY;
  for(let b=0;b<7;b++){ const x=X0+(b+.5)*bay; B(m.metal,x-.55,x+.55,crown-.2,crown+.4,zc-.55,zc+.55); add(C(.42,.42,.6,12),m.hvac,x,crown+.65,zc); add(C(.12,.78,.35,12),m.rib,x,crown+1.1,zc); }
  B(m.metal,X0+.3,X1-.4,crown+.1,crown+.2,zc+1.1,zc+1.6); for(let k=0;k<20;k++) B(mats.steel,X0+1+k*1.95,X0+1.1+k*1.95,crown-.25,crown+.14,zc+1.15,zc+1.55);
  // long street-lit side wall
  const zs=zc+R;
  for(let b=0;b<NB;b++){ const xc=X0+(b+.5)*bay; on('z+',zs,xc,4.85,bay-.4,1.1,.12,team); on('z+',zs,xc,.95,bay-.4,1.1,.2,m.concD); on('z+',zs,xc,1.55,bay-.4,.14,.27,m.white);
    if(b===4) door('z+',zs,xc,P,1.3,2.5); else win('z+',zs,xc,2.95,2.4,1.7,3);
    for(const e of [-1,1]) on('z+',zs,xc+e*1.62,3.0,.1,2.5,.1,m.wallB); on('z+',zs,xc,5.62,bay-.4,.22,.34,m.white); on('z+',zs,xc+1.75,2.9,.13,5,.4,m.metal); }
  // gables (arch profile, front has the door hole)
  const DW=11.2, DH=12;
  const gable=(x0,x1,hole)=>{ const s=new THREE.Shape(), a=[[-(zc-R+.4),P-.05]]; for(let i=0;i<=N;i++){ const [z,y]=pt(i/N*PI,-.41); a.push([-z,y]); } a.push([-(zc+R-.4),P-.05]);
    if(hole) a.push([-(zc+DW),P-.05],[-(zc+DW),DH],[-(zc-DW),DH],[-(zc-DW),P-.05]);
    a.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p)); const g=new THREE.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false}); g.rotateY(PI/2); return add(g,m.wall,x0); };
  gable(X1-.9,X1-.5,true); gable(X0+.1,X0+.5,false);
  const top=z=>SP+(RY-.4)*Math.sqrt(Math.max(0,1-((z-zc)/(R-.4))**2));
  const fx=X1-.5;
  for(let k=-10;k<=10;k++){ const z=zc+k*1.1, t=top(z)-.25; if(t>13.4) on('x+',fx,z,(13+t)/2,.12,t-13,.09,m.wallB); }
  // emblem: plain aircraft symbol
  add(C(2.75,2.75,.3,28),m.white,fx+.15,15.75,zc).rotation.z=PI/2; add(C(2.45,2.45,.3,28),team,fx+.22,15.75,zc).rotation.z=PI/2;
  { const h=[[0,2.1],[.3,1.6],[.32,.6],[2.05,-.45],[2.05,-.95],[.32,-.4],[.22,-1.35],[.85,-1.8],[.85,-2.1],[0,-1.9]], s=new THREE.Shape(); [...h,...h.slice(1,-1).reverse().map(p=>[-p[0],p[1]])].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));
    const g=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false}); g.rotateY(PI/2); add(g,m.wht,fx+.35,15.75,zc); }
  for(const e of [-1,1]) for(let k=0;k<3;k++) win('x+',fx,zc+e*(4.1+k*1.65),14.2,1.1,[2.2,1.7,1][k],2);
  // door header, floodlights, tracks
  B(m.white,X1-.6,X1+1.25,DH,DH+1,zc-DW-1.2,zc+DW+1.2); B(m.metal,X1-.5,X1+1.4,DH-.25,DH+.02,zc-DW-1.1,zc+DW+1.1); B(team,X1+1.2,X1+1.3,DH+.2,DH+.8,zc-DW-1,zc+DW+1);
  for(let k=0;k<8;k++){ const z=zc-10.5+k*3; B(mats.steel,X1+1.2,X1+1.75,DH+.85,DH+1.0,z-.08,z+.08); B(mats.steel,X1+1.55,X1+2,DH+.6,DH+1.02,z-.4,z+.4); B(m.glow,X1+1.65,X1+2.04,DH+.55,DH+.62,z-.32,z+.32); }
  for(const e of [-1,1]) B(m.white,X1-.9,X1+1.2,P-.05,DH,zc+e*(DW+.55)-.45,zc+e*(DW+.55)+.45);
  for(const x of [X1-.1,X1+.7]) B(m.metal,x-.12,x+.12,P,P+.09,zc-DW,zc+DW);
  // sliding leaves
  const leaf=(x,z0,z1)=>{ const w=z1-z0, c=(z0+z1)/2, y0=P+.12, y1=DH-.15; B(m.wall,x-.14,x+.14,y0,y1,z0,z1);
    for(const s of ['x+','x-']){ const f=s==='x+'?x+.14:x-.14; for(const e of [-1,1]) on(s,f,c+e*(w/2-.15),(y0+y1)/2,.3,y1-y0,.12,m.white);
      for(const y of [y0+.15,3.3,6.1,8.0,10.6,y1-.12]) on(s,f,c,y,w,.24,.12,m.white);
      on(s,f,c,7.05,w-.6,1.66,.06,team); for(let k=0;k<4;k++) on(s,f,c-w/2+.3+(k+.5)*(w-.6)/4,9.3,(w-.6)/4-.14,2.2,.05,mats.glass); for(let k=0;k<=4;k++) on(s,f,c-w/2+.3+k*(w-.6)/4,9.3,.14,2.36,.1,m.white);
      for(let k=1;k<9;k++){ const z=z0+.3+k*(w-.6)/9; on(s,f,z,4.7,.1,2.6,.08,m.wallB); on(s,f,z,1.95,.1,2.5,.08,m.wallB); }
      for(let k=0;k<8;k++) on(s,f,z0+(k+.5)*w/8,y0+.55,w/8,.5,.15,k%2?m.yel:m.blk); } };
  leaf(X1+.7,zc-8.5,zc-3.9); leaf(X1+.7,zc+3.9,zc+8.5); leaf(X1-.1,zc-DW,zc-6.9); leaf(X1-.1,zc+6.9,zc+DW);
  // interior glimpsed through the doors
  B(m.innerD,X0+.5,X1-.9,P,P+.06,zc-R+.5,zc+R-.5); B(m.yel,X0+4,X1-1,P,P+.1,zc-.3,zc+.3); B(m.innerD,X0+.5,X0+.6,P,14,zc-10,zc+10);
  for(let k=-9;k<=9;k++) B(m.metal,X0+.55,X0+.78,P,13.8,zc+k*1.05-.07,zc+k*1.05+.07); for(const y of [3.4,6.8,10.2]) B(m.inner,X0+.55,X0+.9,y,y+.25,zc-10,zc+10); B(team,X0+.55,X0+.95,7.4,9.6,zc-9,zc+9);
  for(const e of [-1,1]) for(let k=0;k<4;k++) B(m.yel,X0+6+k*7,X0+9.5+k*7,P,P+.1,zc+e*7-.15,zc+e*7+.15);
  for(let b=1;b<NB;b++) for(const z of [-6,-2,2,6]){ const x=X0+b*bay; B(m.metal,x-.05,x+.05,12.6,top(zc+z)-.1,zc+z-.05,zc+z+.05); B(m.glow,x-.5,x+.5,12.4,12.62,zc+z-.6,zc+z+.6); }
  // rear gable
  const rf=X0+.1; for(let k=-12;k<=12;k++){ const z=zc+k*1.05; on('x-',rf,z,(P+top(z)-.3)/2,.12,top(z)-.3-P,.08,m.wallB); }
  on('x-',rf,zc,5.2,26.6,1.3,.14,team); on('x-',rf,zc,.9,26.9,1,.18,m.concD); for(let k=-3;k<=3;k++) win('x-',rf,zc+k*3.4,8.4,2.4,2.2,3);
  on('x-',rf,zc,13.6,5,3,.18,m.white); for(let k=0;k<9;k++) on('x-',rf,zc,12.4+k*.3,4.6,.13,.3,m.metal); door('x-',rf,zc+3,P,1.3,2.4); on('x-',rf,zc-3,2.3,4.4,3.6,.2,m.white); for(let k=0;k<11;k++) on('x-',rf,zc-3,.65+k*.32,4,.25,.27,m.hvac);

  // ---- operations wing: long, low, tight against the hangar
  const ZA=-19.5, ZB=zc-R+.05, AX=14.2, AH=8.6; B(m.wall,X0,AX,P-.05,AH,ZA,ZB);
  B(m.concD,X0-.12,AX+.12,P-.05,1.1,ZA-.12,ZB); B(m.gravel,X0+.35,AX-.35,AH-.05,AH+.08,ZA+.35,ZB);
  B(m.white,X0-.2,AX+.2,AH,AH+.75,ZA-.2,ZA+.3); B(m.white,X0-.2,X0+.3,AH,AH+.75,ZA+.3,ZB); B(m.white,AX-.3,AX+.2,AH,AH+.75,ZA+.3,ZB);
  on('z-',ZA,(X0+AX)/2,7.95,AX-X0,.9,.14,team); on('x-',X0,(ZA+ZB)/2,7.95,ZB-ZA,.9,.14,team); on('z-',ZA,(X0+AX)/2,4.35,AX-X0,.3,.16,m.white); on('x-',X0,(ZA+ZB)/2,4.35,ZB-ZA,.3,.16,m.white);
  for(let k=0;k<12;k++){ const x=X0+1.7+k*2.62; for(const y of [2.7,6]) if(!(k===6&&y<3)) win('z-',ZA,x,y,1.7,1.7,2); else door('z-',ZA,x,P,1.4,2.5); on('z-',ZA,x+1.31,4.2,.3,7.4,.2,m.wallB); }
  B(m.white,X0+15.9,X0+19,3.2,3.45,ZA-.45,ZA+.1);
  for(let k=0;k<4;k++) for(const y of [2.7,6]) win('x-',X0,ZA+1.5+k*2.7,y,1.5,1.7,2);
  for(let k=0;k<5;k++){ const x=X0+3+k*5.1, z=-14.4; B(m.concD,x-1.5,x+1.5,AH,AH+.3,z-1.2,z+1.2); B(m.hvac,x-1.35,x+1.35,AH+.28,AH+1.6,z-1.05,z+1.05);
    for(const e of [-.65,.65]){ add(C(.5,.5,.16,14),mats.dark,x+e,AH+1.66,z); add(C(.12,.12,.1,8),m.metal,x+e,AH+1.76,z); for(const r of [0,PI/2]){ const o=add(G(.95,.04,.07),m.metal,x+e,AH+1.76,z); o.rotation.y=r; } }
    for(let j=0;j<7;j++) for(const s of ['z+','z-']) on(s,s==='z+'?z+1.05:z-1.05,x-1.05+j*.35,AH+.95,.2,.9,.05,m.metal);
    B(m.hvac,x-.3,x+.3,AH+.3,AH+.9,z+1.05,z+3.2);
    B(m.white,x+1.9,x+3.3,AH,AH+.4,-18.3,-16.5); B(m.sky,x+2,x+3.2,AH+.38,AH+.5,-18.2,-16.6); add(C(.14,.14,.9),m.metal,x+2.6,AH+.45,-11.2); add(C(.26,.26,.15),m.metal,x+2.6,AH+.95,-11.2); }

  // ---- control tower
  const tx=10.3, tz=-12.75, o8=(ap,x=tx,z=tz)=>Array.from({length:8},(_,k)=>{ const a=(k+.5)*PI/4, r=ap/Math.cos(PI/8); return [x+r*Math.cos(a), z+r*Math.sin(a)]; });
  const S=4.4, c=1.3, sq=(s,k)=>[[s,s-k],[s-k,s],[k-s,s],[-s,s-k],[-s,k-s],[k-s,-s],[s-k,-s],[s,k-s]].map(([x,z])=>[tx+x,tz+z]);
  const TB=26.5; frustum(sq(S+.5,c+.2),sq(S+.5,c+.2),P-.05,1.5,m.concD); frustum(sq(S,c),sq(S-.35,c),1.4,TB,m.white);
  for(const y of [5,9.6,14,18.4]) plate(sq(S+.12-.35*y/TB,c),y,y+.22,m.wallB);
  for(const y of [22.2,23.4,24.6]){ const id=y===22.2?0:y===23.4?1:0; const f=S-.3; for(const s of ['x+','x-','z+','z-']) for(let k=0;k<5;k++){ const u=(s[0]==='x'?tz:tx)-2.5+k*1.25; on(s,(s[0]==='x'?tx:tz)+(s[1]==='+'?f:-f),u,y,1.25,1.2,.16,(k+id)%2?m.wht:team); } }
  for(const [s,fl] of [['x+',[6,20]],['z+',[13.2,20]],['z-',[1.6,20]],['x-',[9.8,20]]]){ const b=s[0]==='x'?tx:tz, u=s[0]==='x'?tz:tx, y0=fl[0], f=b+(s[1]==='+'?1:-1)*(S-.27);
    if(y0<fl[1]) { on(s,f,u,(y0+21)/2,2.1,21-y0,.24,mats.glass); for(const e of [-1,1]) on(s,f,u+e*1.12,(y0+21)/2,.22,21-y0+.2,.42,m.wallB); for(let y=y0;y<=21.01;y+=1.25) on(s,f,u,y,2.1,.13,.34,m.wallB);
      for(const e of [-1,1]) for(let y=y0+1;y<20.5;y+=2.2) on(s,f,u+e*2.05,y,.55,1.05,.26,mats.glass); } }
  door('x+',tx+S+.42,tz,P,2.2,2.6); B(m.white,tx+S,tx+S+1.9,3.5,3.8,tz-2,tz+2); B(team,tx+S+1.85,tx+S+1.95,3.45,3.85,tz-2,tz+2); for(const e of [-1.7,1.7]) add(C(.1,.1,3.2,8),m.metal,tx+S+1.7,2,tz+e);
  frustum(o8(3.9),o8(6.1),TB-1.0,TB+1.6,m.wallB); const D=TB+1.6; plate(o8(6.85),D-.05,D+.35,m.white); plate(o8(6.9),D+.02,D+.24,team);
  const F=D+.35, ring=a=>[...o8(a),o8(a)[0]]; rail(ring(6.7),F,m.yel,1.35);
  frustum(o8(5.2),o8(5.25),F-.05,F+.95,m.white); const g0=F+.95, g1=g0+4.3; frustum(o8(5.05),o8(6.15),g0,g1,mats.glass);
  { const a=o8(5.14), b=o8(6.27); for(let k=0;k<8;k++){ const j=(k+1)%8; for(let i=0;i<4;i++){ const t=i/4; beam(V(a[k][0]+(a[j][0]-a[k][0])*t,g0,a[k][1]+(a[j][1]-a[k][1])*t),V(b[k][0]+(b[j][0]-b[k][0])*t,g1,b[k][1]+(b[j][1]-b[k][1])*t),i?.12:.28,m.white); }
      beam(V(a[k][0],g0+.05,a[k][1]),V(a[j][0],g0+.05,a[j][1]),.22,m.white); } }
  plate(o8(7.2),g1-.05,g1+.3,m.white); plate(o8(7.05),g1+.25,g1+1.0,team); plate(o8(7.2),g1+.95,g1+1.2,m.white); const H=g1+1.2; plate(o8(6.2),H-.05,H+.1,m.gravel);
  plate(o8(3.2),H,H+1.5,m.white); plate(o8(3.4),H+1.45,H+1.7,team); for(let k=0;k<4;k++){ const a=k*PI/2, x=tx+3.2*Math.cos(a), z=tz+3.2*Math.sin(a); add(G(k%2?1.5:.14,.8,k%2?.14:1.5),m.metal,x,H+.75,z); }
  rail(ring(5.9),H+.05,m.metal,1.6);
  // roof radar bar, masts, beacon
  const Y=H+1.7; add(C(.35,.5,1.5,12),m.metal,tx,Y+.7,tz); { const r=add(G(4.6,.85,.35),m.wht,tx,Y+1.8,tz); r.rotation.y=.75; const q=add(G(4.2,.3,.45),m.red,tx,Y+1.8,tz); q.rotation.y=.75; }
  for(const [x,z,h] of [[-2,-2,5],[2,-2.1,4],[-2.1,2,3.4]]){ add(C(.05,.09,h,6),m.metal,tx+x,Y+h/2-.15,tz+z); for(let k=1;k<4;k++) add(G(.7,.05,.05),m.metal,tx+x,Y+h*(.4+k*.15),tz+z); add(new THREE.SphereGeometry(.17,8,6),m.red,tx+x,Y+h-.1,tz+z); }
  for(let k=0;k<4;k++){ const [x,z]=o8(5.2)[k*2]; add(C(.3,.36,.35),m.metal,x,H+.2,z); add(new THREE.SphereGeometry(.28,10,8),m.red,x,H+.45,z); }
  // tower ladder cage on rear face down to wing roof
  for(const e of [-.3,.3]) B(m.metal,tx-S-.35,tx-S-.25,AH,D,tz+2.6+e-.04,tz+2.6+e+.04); for(let y=AH+.4;y<D;y+=.45) B(m.metal,tx-S-.34,tx-S-.26,y,y+.06,tz+2.3,tz+2.9); for(let y=AH+1;y<D-1;y+=3) B(m.metal,tx-S-.35,tx-S+.4,y,y+.08,tz+2.55,tz+2.65);
}});
