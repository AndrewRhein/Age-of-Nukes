registerVehicle({ id:'us-pt', nation:'United States', name:'Mark VI patrol boat', role:'Fast patrol gunboat with remote guns and a Stinger rack', naval:true, draft:1.5,
build(K){
  const { THREE, add, box, cyl, frustum, group, mats, paint, M, root } = K, PI = Math.PI, V = (x,y,z) => new THREE.Vector3(x,y,z), S = {flatShading:false};
  const hullM = paint(0x818b91,S), cab = paint(0x6c767c), cabS = paint(0x6c767c,S), cab2 = paint(0x586167,S), deckM = paint(0x454b4f,S), deckD = paint(0x363b3f,S), red = paint(0x5c322b,S), boot = M(0x1c1f21,S),
    dz1 = paint(0x4d5a65,S), dz2 = paint(0xdfe5e6,S), mark = M(0xb9bdbb,S), rail = M(0x7a8388,S), steel = M(0x3c4245,S), dark = M(0x232729,S), glass = M(0x16242c,{roughness:.25}), T = mats.team, bronze = M(0x6e5736,{roughness:.5,flatShading:false}), tube = M(0x4d5354,S), life = M(0x9c5a34,S);
  // hull lines: x, keel y, chine y, chine z, deck y, deck z
  const ST = [[-12.3,.85,1.2,2.65,2.85,2.85],[-8,.6,1.2,2.8,2.88,3],[-3.5,.46,1.22,2.82,2.95,3.1],[1.5,.45,1.33,2.65,3.08,3.05],[6,.55,1.66,2.1,3.32,2.72],[9.5,.88,2.15,1.25,3.58,1.95],[11.9,1.6,2.72,.52,3.8,.98],[13.5,3.0,3.32,.05,3.96,.09]];
  const L = x => { x = Math.max(-12.3,Math.min(13.5,x)); let i = 0; while(i < ST.length-2 && x > ST[i+1][0]) i++;
    const a = ST[Math.max(0,i-1)], b = ST[i], c = ST[i+1], d = ST[Math.min(ST.length-1,i+2)], h = c[0]-b[0], t = (x-b[0])/h, t2 = t*t, t3 = t2*t;
    return [1,2,3,4,5].map(k => { const m0 = (c[k]-a[k])/(c[0]-a[0])*h, m1 = (d[k]-b[k])/(d[0]-b[0])*h; return (2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[k]+(t3-t2)*m1; }); };
  const DY = x => L(x)[3], DZ = x => L(x)[4], lerp = (a,b,t) => a+(b-a)*t, mx = Math.max;
  const ZY = (x,y) => { const [k,cy,cz,dy,dz] = L(x); return y <= k ? 0 : y < cy ? cz*(y-k)/(cy-k) : cz+(dz-cz)*Math.min(1,(y-cy)/(dy-cy)); };
  function bend(f, mat, nu=1, nv=1, nw=1, par=root){ const g = new THREE.BoxGeometry(1,1,1,nu,nv,nw), p = g.attributes.position, uv = g.attributes.uv;
    for(let i=0;i<p.count;i++){ const q = f(p.getX(i)+.5,p.getY(i)+.5,p.getZ(i)+.5); p.setXYZ(i,q[0],q[1],q[2]); uv.setXY(i,q[0],q[1]+q[2]*.7); } g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const AFT = -12.3, SX = -6.2, SW = 1.32, RY = x => lerp(1.45,2.2,Math.min(1,(x-AFT)/(SX-AFT)));  // stern slot
  const solid = (x0,x1,n,topY,mat) => { for(const s of [1,-1]) bend((u,v,w) => { const x = lerp(x0,x1,u), [k,cy] = L(x), t = topY(x), y = v < .5 ? lerp(k,Math.min(cy,t),v*2) : lerp(Math.min(cy,t),t,v*2-1), z = ZY(x,y); return [x,y,s > 0 ? z*w : -z*(1-w)]; }, mat, n,2,1); };
  solid(SX,13.5,24,DY,red); solid(AFT,SX,8,RY,red);
  for(const s of [1,-1]) bend((u,v,w) => { const x = lerp(AFT,SX,u), y = lerp(RY(x)-.3,DY(x),v), a = lerp(SW,ZY(x,y),w), b = lerp(ZY(x,y),SW,w); return [x,y,s > 0 ? a : -b]; }, cabS, 8,1,1);
  const side = (x0,x1,y0,y1,off,mat,n=6,skew=0,only=0) => { const F = (f,x) => typeof f === 'function' ? f(x) : f;
    for(const s of [1,-1]) if(!only || only === s) bend((u,v,w) => { let x = lerp(x0,x1,u); const y = lerp(F(y0,x),F(y1,x),v); x = Math.min(13.5,x+skew*(v-.5)); const z = mx(0,ZY(x,y)), o = z+off, i = mx(0,z-.1); return [x,y,s > 0 ? lerp(i,o,w) : -lerp(o,i,w)]; }, mat, n,1,1); };
  const W = 1.66, wl = x => mx(W,L(x)[0]), ch = x => mx(W,L(x)[1]);
  side(AFT,13.5,wl,ch,.03,hullM,30); side(AFT,13.5,ch,x=>DY(x)-.02,.03,hullM,30);
  { const k = x=>Math.min(W,mx(1.32,L(x)[0])), c = x=>mx(k(x),Math.min(W,L(x)[1])); side(AFT,11.7,k,c,.05,boot,30); side(AFT,6,c,W,.05,boot,20); }
  side(AFT,13.5,x=>DY(x)-.06,x=>DY(x)+.06,.09,cab2,30);                                    // rub rail
  side(AFT,13.2,x=>DY(x)-.36,x=>DY(x)-.17,.075,T,30);                                      // slim team stripe
  side(AFT,11.2,x=>L(x)[1]-.03,x=>L(x)[1]+.05,.09,cab2,26);                                // spray rail on the chine
  // faded dazzle on the bow
  [[5.6,1.0,dz1],[7.0,.7,dz2],[8.1,1.15,dz1],[9.7,.65,dz2],[10.7,1.0,dz1]].forEach(([x,w,m],i) => { const k = i%2 ? 1.1 : 1.5; side(x,x+w,q=>ch(q)+.05,q=>DY(q)-.4,.055,m,5,k); if(x < 10) side(x-k/2,x-k/2+w,wl,q=>ch(q)-.04,.055,m,4); });
  // side fittings: frames, ports, exhausts, scuppers, zinc, draught ticks
  for(let i=0;i<13;i++) side(-11.4+i*1.35,-11.36+i*1.35,W,q=>DY(q)-.4,.05,cab2,1);
  for(let i=0;i<4;i++){ side(-1.6+i*1.1,-1.1+i*1.1,2.13,2.37,.055,cab2,1); side(-1.55+i*1.1,-1.15+i*1.1,2.17,2.33,.075,glass,1); }
  for(const x of [-8.8,-7.7]){ side(x,x+.55,1.85,2.15,.09,cab2,1); side(x+.07,x+.48,1.9,2.1,.12,dark,1); }
  for(let i=0;i<9;i++) side(-10.8+i*2.2,-10.62+i*2.2,q=>DY(q)-.5,q=>DY(q)-.43,.07,dark,1);
  for(const x of [-11.8,9.4]) for(let i=0;i<4;i++) side(x,x+.14,q=>mx(1.7+i*.2,L(q)[1]+.08+i*.2),q=>mx(1.78+i*.2,L(q)[1]+.16+i*.2),.06,mark,1);
  // decks
  const inset = (x0,x1,a,b,lift,mat,n) => bend((u,v,w) => { const x = lerp(x0,x1,u), z = DZ(x); return [x,DY(x)-.06+v*(.06+lift),lerp(a(z),b(z),w)]; }, mat, n,1,1);
  inset(SX,13.2,z=>-z*.97,z=>z*.97,.025,deckM,22);
  for(const s of [1,-1]){ inset(AFT,SX,z=>s>0?SW:-z*.97,z=>s>0?z*.97:-SW,.025,deckM,6); for(let i=0;i<4;i++) inset(-12+i*1.45,-10.75+i*1.45,z=>s>0?SW+.2:-z*.86,z=>s>0?z*.86:-SW-.2,.06,deckD,1);
    for(let i=0;i<7;i++) inset(-5.8+i*1.45,-4.55+i*1.45,z=>s>0?z*.79:-z*.91,z=>s>0?z*.91:-z*.79,.06,deckD,1); 
    inset(-11.95,-11.6,z=>s>0?SW+.12:-z*.93,z=>s>0?z*.93:-SW-.12,.085,T,1); }
  inset(5.2,8.5,z=>-z*.8,z=>z*.8,.06,deckD,5); inset(9.5,9.8,z=>-z*.86,z=>z*.86,.085,T,1);
  bend((u,v,w) => { const x = lerp(8.72,8.8,u)-Math.abs(w-.5)*1.2; return [x,DY(x)-.05+v*.33,(w-.5)*2*DZ(x)*.82]; }, hullM, 1,1,2);   // breakwater
  const beam = (a,b,r,mat,par=root,seg=6) => { const d = b.clone().sub(a), l = d.length(), m = add(new THREE.CylinderGeometry(r,r,l,seg),mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,par); m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return m; };
  function panel(q,u0,u1,v0,v1,off,mat){ const [A,B,C,D] = q, n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(); bend((u,v,w) => { u = lerp(u0,u1,u); v = lerp(v0,v1,v); const p = A.clone().lerp(B,u).lerp(D.clone().lerp(C,u),v).addScaledVector(n,lerp(-.05,off,w)); return [p.x,p.y,p.z]; }, mat); }
  function house(b,t,y0,y1,mat){ const o = ([a,f,za,zf,c]) => [[a,-za],[f-c,-za*.98],[f,-zf],[f,zf],[f-c,za*.98],[a,za]], P = o(b), Q = o(t); frustum(P,Q,y0,y1,mat);
    const quad = (i,j) => [V(P[i][0],y0,P[i][1]),V(P[j][0],y0,P[j][1]),V(Q[j][0],y1,Q[j][1]),V(Q[i][0],y1,Q[i][1])]; return { front:quad(3,2), stb:quad(5,4), port:quad(1,0), fs:quad(4,3), fp:quad(2,1), aft:quad(0,5) }; }
  const win = (f,a,b,c,d) => { panel(f,a,b,c,d,.045,cab2); const k = (b-a)*.07, q = (d-c)*.09; panel(f,a+k,b-k,c+q,d-q,.07,glass); };
  const A = house([-5.4,4.7,2.12,1.25,1.7],[-5.2,3.3,1.92,1.05,1.4],2.85,4.95,cab), B = house([-1.3,3.05,1.68,1.0,1],[-1.05,2.35,1.48,.88,.85],4.92,6.5,cab);
  for(const u of [.03,.355,.68]) win(B.front,u,u+.29,.3,.84); for(const f of [B.fs,B.fp]) win(f,.07,.93,.3,.84);
  for(const [f,m] of [[B.stb,0],[B.port,1]]){ const X = (a,b) => m ? [1-b,1-a] : [a,b]; for(const u of [.36,.58,.8]) win(f,...X(u,u+.18),.34,.82); panel(f,...X(.06,.27),.03,.93,.045,cab2); win(f,...X(.1,.23),.55,.8); }
  for(const u of [.17,.49,.81]) panel(B.front,u,u+.015,.3,.62,.1,dark);
  for(const f of [B.front,B.fs,B.fp,B.stb,B.port]) panel(f,0,1,.89,.95,.12,cab2);               // sun visor
  for(const f of [A.fs,A.fp]) for(const u of [.1,.55]) win(f,u,u+.33,.58,.8);
  for(const [f,m] of [[A.stb,0],[A.port,1]]){ const X = (a,b) => m ? [1-b,1-a] : [a,b]; for(let i=0;i<4;i++) win(f,...X(.5+i*.12,.585+i*.12),.56,.78);
    panel(f,...X(.3,.385),.1,.88,.05,cab2); panel(f,...X(.308,.377),.13,.85,.08,cabS); win(f,...X(.325,.36),.6,.75); panel(f,...X(.37,.374),.44,.52,.13,steel);
    panel(f,...X(.05,.2),.42,.8,.045,cab2); for(let i=0;i<7;i++) panel(f,...X(.06,.19),.45+i*.047,.475+i*.047,.08,dark); panel(f,...X(0,1),.93,.97,.06,cab2); panel(f,...X(.42,.98),.3,.325,.09,steel); panel(f,...X(.23,.27),.2,.34,.12,steel); panel(f,...X(.43,.47),.12,.26,.12,cab2); }
  panel(A.aft,.4,.6,.1,.85,.05,cab2); panel(A.aft,.415,.585,.13,.82,.08,cabS); for(const u of [.07,.7]){ panel(A.aft,u,u+.23,.4,.8,.045,cab2); for(let i=0;i<6;i++) panel(A.aft,u+.015,u+.215,.44+i*.055,.47+i*.055,.08,dark); }
  // roofs
  const RA = 4.98, RB = 6.53; add(box(4,.06,3.6,0),deckD,-3.2,4.96,0); add(box(2.9,.06,2.6,0),deckM,.4,6.51,0); add(box(.45,.09,2.55,0),T,1.55,6.51,0); add(box(.3,.09,3.55,0),T,-4.95,4.96,0);
  const lie = (r,l,m,x,y,z,g=root,s=12) => { const o = add(cyl(r,r,l,s),m,x,y,z,g); o.rotation.z = PI/2; return o; }, cy = (r1,r2,h,m,x,y,z,g=root,s=14) => add(cyl(r1,r2,h,s),m,x,y,z,g);
  // remote 25 mm mounts, real size
  function gun(n,x,y,yaw,el){ cy(.62,.68,.2,cab2,x,y+.08,0,root,24); for(let i=0;i<10;i++) add(box(.07,.06,.07,0),steel,x+.65*Math.cos(i*PI/5),y+.05,.65*Math.sin(i*PI/5));
    const g = group(x,y+.18,0); g.name = 'turret_'+n; g.rotation.y = yaw; cy(.46,.52,.16,steel,0,.07,0,g,20);
    for(const s of [1,-1]){ add(box(.75,.75,.1,.02),cabS,0,.5,s*.3,g); add(box(.4,.2,.14,.02),cab2,-.1,.72,s*.33,g); }
    add(box(.72,.42,.34,.03),cabS,-.28,.5,-.52,g); add(box(.74,.06,.36,0),steel,-.28,.72,-.52,g); add(box(.4,.36,.4,.03),cab2,-.5,.35,0,g); add(box(.5,.05,.5,0),T,-.38,.9,0,g); add(box(.55,.1,.6,0),cab2,-.36,.84,0,g);
    cy(.06,.08,.28,steel,-.05,.98,.33,g,8); add(box(.3,.28,.32,.03),cab2,-.03,1.2,.33,g); add(box(.04,.14,.1,0),glass,.13,1.22,.26,g); add(box(.04,.1,.1,0),glass,.13,1.22,.4,g);
    const b = group(.1,.62,0,g); b.name = 'barrel_'+n; b.rotation.z = el; add(box(1,.26,.3,.03),steel,.05,0,0,b); lie(.075,.7,tube,.8,0,0,b); lie(.045,1.5,dark,1.75,0,0,b); lie(.075,.26,dark,2.5,0,0,b); lie(.035,.9,dark,.75,-.02,.2,b,8); add(box(.3,.14,.2,0),steel,-.1,.02,-.3,b); }
  gun(1,6.9,DY(6.9),.08,.1); gun(2,-3.75,RA,PI-.12,.12);
  // Stinger rack to starboard, communications dome to port
  { cy(.16,.22,.5,cab2,-2.1,RA+.24,1.15); const g = group(-2.1,RA+.5,1.15); g.name = 'turret_3'; g.rotation.y = -.35; cy(.2,.2,.1,steel,0,.03,0,g); for(const s of [1,-1]) add(box(.3,.4,.05,0),cab2,0,.24,s*.27,g);
    const b = group(0,.38,0,g); b.name = 'barrel_3'; b.rotation.z = .3; for(const y of [-.12,.12]) for(const z of [-.12,.12]){ lie(.085,1.5,tube,0,y,z,b); lie(.1,.1,steel,.7,y,z,b); lie(.1,.1,steel,-.7,y,z,b); } for(const x of [-.35,.35]) add(box(.06,.5,.5,0),cab2,x,0,0,b); add(box(.35,.16,.14,.02),steel,.1,.3,0,b); }
  cy(.12,.16,.3,cab2,-2.1,RA+.14,-1.15); add(new THREE.SphereGeometry(.34,18,12),cabS,-2.1,RA+.55,-1.15); cy(.34,.26,.2,cab2,-2.1,RA+.33,-1.15);
  // mast: enclosed A-frame, yard, radar, aerials
  for(const s of [1,-1]){ beam(V(-.75,RB-.05,s*.55),V(-.55,RB+1.75,s*.2),.05,cab2); beam(V(.25,RB-.05,s*.45),V(-.3,RB+1.7,s*.2),.05,cab2); } for(let i=0;i<4;i++){ const h = .35+i*.38, z = .5-i*.08; beam(V(-.7+i*.04,RB+h,-z),V(-.7+i*.04,RB+h,z),.025,cab2); beam(V(.13-i*.12,RB+h,-z+.06),V(.13-i*.12,RB+h,z-.06),.025,cab2); }
  add(box(.75,.07,.75,0),cab2,-.38,RB+1.76,0); { const g = group(-.3,RB+1.8,0); g.name = 'radar_1'; g.rotation.y = .4; cy(.13,.16,.22,cabS,0,.1,0,g); add(box(.13,.15,1.5,.02),cabS,0,.28,0,g); }
  add(box(.08,.08,2.1,0),cab2,-.62,RB+1.35,0); cy(.035,.05,1.5,cab2,-.65,RB+2.5,0,root,8); add(box(.05,.05,.8,0),cab2,-.65,RB+2.75,0); cy(.05,.05,.12,mats.red,-.65,RB+3.28,0,root,8);
  for(const s of [1,-1]){ cy(.17,.14,.12,cab2,-.62,RB+1.44,s*.95); add(new THREE.SphereGeometry(.17,14,10),cabS,-.62,RB+1.56,s*.95); cy(.012,.016,.9,steel,-.65,RB+3.15,s*.38,root,5); beam(V(-.62,RB+1.3,s*.6),V(-1,RB-.02,s*1.3),.012,steel,root,4);
    beam(V(-5,RA,s*1.7),V(-5.5,RA+3,s*1.8),.016,steel,root,5); cy(.05,.06,.2,dark,-5,RA+.1,s*1.7,root,8); beam(V(.9,RB,s*1.2),V(.75,RB+2.2,s*1.25),.014,steel,root,5);
    cy(.05,.06,.18,steel,2,RB+.08,s*.7,root,8); { const l = lie(.13,.18,cab2,2.05,RB+.27,s*.7); add(box(.02,.18,.18,0),mats.lamp,2.15,RB+.27,s*.7); }
    add(box(.2,.1,.08,0),s>0?M(0x2d6a48,S):M(0x7a2d27,S),1.2,6.3,s*1.58);
    // roof rails, vents, life-raft canisters, boxes
    const rl = (P,h) => { P.forEach(p => beam(p,p.clone().setY(p.y+h),.02,rail,root,5)); for(let i=0;i<P.length-1;i++) for(const k of [.5,.98]) beam(P[i].clone().setY(P[i].y+h*k),P[i+1].clone().setY(P[i+1].y+h*k),.015,rail,root,4); };
    rl([0,1,2,3,4].map(i => V(-5.1+i*.92,RA-.03,s*1.8)),.85);
    const ed = (a,b,n) => rl(Array.from({length:n+1},(_,i) => { const X = lerp(a,b,i/n); return V(X,DY(X),s*(DZ(X)-.08)); }),.95); ed(-12.1,-6.4,5); ed(-5.2,4.6,9); ed(5.4,13,8);
    for(const X of [-11.2,-5.7,4.9,10.6]){ const z = s*(DZ(X)-.32), y = DY(X); add(box(.5,.05,.2,0),steel,X,y+.045,z); for(const d of [-.14,.14]){ cy(.05,.06,.24,cab2,X+d,y+.15,z,root,10); cy(.075,.075,.035,steel,X+d,y+.27,z,root,10); } }
    for(let i=0;i<2;i++){ const X = -9.6+i*1.5; lie(.24,1.05,cabS,X,DY(X)+.36,s*(DZ(X)-.42),root,16); for(const d of [-.3,.3]){ lie(.255,.05,steel,X+d,DY(X)+.36,s*(DZ(X)-.42),root,16); add(box(.08,.26,.46,0),steel,X+d,DY(X)+.13,s*(DZ(X)-.42)); } }
    for(const X of [2.2,-4.4]){ const r = add(new THREE.TorusGeometry(.27,.055,8,18),life,X,DY(X)+.55,s*(DZ(X)-.13)); add(box(.06,.06,.12,0),steel,X,DY(X)+.55+.27,s*(DZ(X)-.11)); }
    add(box(.9,.42,.36,.03),cab2,-7.1,DY(-7.1)+.22,s*1.62); add(box(.6,.3,.3,.03),cab2,3.9,DY(3.9)+.16,s*1.95);
    for(const X of [.2,1,-3]) { cy(.09,.11,.3,cab2,X,X < 0 ? RA+.13 : RB+.13,s*(X < 0 ? 1.5 : .95),root,10); cy(.15,.15,.08,cab2,X,X < 0 ? RA+.3 : RB+.3,s*(X < 0 ? 1.5 : .95),root,10); }
    for(let i=0;i<6;i++) panel(A.aft,s > 0 ? .945 : .02,s > 0 ? .98 : .055,.12+i*.14,.145+i*.14,.13,rail);
    for(let i=0;i<4;i++){ const t = cy(.045,.045,.3,steel,2.95-i*.13,5.08,s*(1.3+i*.09),root,8); t.rotation.set(s*.6,0,-.4); } add(box(.62,.12,.34,0),cab2,2.75,4.96,s*1.4);   // smoke dischargers
    for(const X of [-10.4,-5,.4]){ const y = DY(X)-.62, z = s*(ZY(X,y)+.13); lie(.11,.7,dark,X,y,z,root,12).rotation.set(0,0,0); beam(V(X,y+.3,z),V(X,DY(X)+.02,s*(DZ(X)+.03)),.012,steel,root,4); }
    beam(V(10.9,3.2,s*(ZY(10.9,3.2)+.06)),V(11.3,3.35,s*(ZY(11.3,3.35)+.06)),.05,dark); beam(V(11.1,3.02,s*(ZY(11.1,3.02)+.06)),V(11.1,3.4,s*(ZY(11.1,3.4)+.06)),.04,dark);
    lie(.03,8.6,steel,-.5,DY(0)+.12,s*2.12,root,6);
  }
  // foredeck: hatches, windlass, chain, jackstaff
  for(const [x,w] of [[5.45,.7],[9.25,.5]]){ add(box(w,.09,w,.02),cab2,x,DY(x)+.05,0); add(box(w-.12,.08,w-.12,.02),deckM,x,DY(x)+.1,0); add(box(.07,.06,w*.6,0),steel,x-w/2,DY(x)+.12,0); }
  add(box(.6,.12,.5,.02),cab2,10.7,DY(10.7)+.06,0); { const w = cy(.13,.13,.6,steel,10.7,DY(10.7)+.25,0); w.rotation.x = PI/2; for(const z of [-.3,.3]) cy(.17,.17,.06,cab2,10.7,DY(10.7)+.25,z).rotation.x = PI/2; } for(let i=0;i<9;i++) add(box(.14,.04,i%2?.05:.1,0),dark,11.05+i*.17,DY(11.05+i*.17)+.045,0);
  beam(V(13.25,3.9,0),V(13.25,5,0),.02,rail); add(new THREE.SphereGeometry(.05,8,6),mats.lamp,13.25,5.02,0); add(box(.3,.1,.24,0),steel,13.15,3.98,0);
  // stem bar
  { const P = [12,12.5,12.9,13.25,13.5].map(x => V(x+.01,L(x)[0],0)); P.push(V(13.52,3.98,0)); for(let i=0;i<5;i++) beam(P[i],P[i+1],.05,cab2,root,8); }
  // hull number, white with a dark shadow edge
  const SEG = {4:'fgbc',5:'afgcd'}; const num = (str,h,mat,g,th,ox) => { const w = h*.52, t = h*.15; [...str].forEach((c,i) => { const X = (i-(str.length-1)/2)*(w+t*2.4)+ox; for(const q of SEG[c]){ const v = 'bcef'.includes(q), x = 'bc'.includes(q)?w/2:'ef'.includes(q)?-w/2:0, y = {a:h/2,g:0,d:-h/2,b:h/4,c:-h/4,e:-h/4,f:h/4}[q]; add(box(v?t:w+t,v?h/2+t:t,th,0),mat,X+x,y-Math.abs(ox),0,g); } }); };
  for(const s of [1,-1]){ const X = 3.9, y = 2.3, z = ZY(X,y), g = group(X,y,s*(z+.03)); g.rotation.order = 'YXZ'; const dx = (ZY(X+.5,y)-ZY(X-.5,y)), dz = (ZY(X,y+.25)-ZY(X,y-.25))/.5; g.rotation.y = s > 0 ? -Math.atan(dx) : PI+Math.atan(dx); g.rotation.x = Math.atan(dz); num('45',.62,dark,g,.1,.035); num('45',.62,mark,g,.16,0); }
  // stern slot: ramp floor, rollers, lowered gate
  bend((u,v,w) => { const x = lerp(AFT,SX,u); return [x,RY(x)-.1+v*.13,lerp(-SW,SW,w)]; }, deckD); add(box(.1,1,2.66,0),cabS,SX,2.45,0);
  for(const z of [-.5,.5]) bend((u,v,w) => { const x = lerp(AFT+.1,SX-.1,u); return [x,RY(x)+v*.14,z+(w-.5)*.14]; }, steel); for(let i=0;i<10;i++){ const x = -12+i*.6, r = cy(.05,.05,.8,cab2,x,RY(x)+.06,0,root,8); r.rotation.x = PI/2; }
  for(const s of [1,-1]) bend((u,v,w) => { const x = lerp(AFT,SX,u); return [x,DY(x)-.02+v*.09,s*SW+(w-.5)*.12]; }, cab2);
  { const g = group(AFT,1.42,0); g.name = 'ramp'; g.rotation.z = .35; add(box(1.1,.1,2.56,.02),cabS,-.55,0,0,g); for(let i=0;i<5;i++) add(box(.06,.06,2.3,0),steel,-.15-i*.2,.07,0,g); cy(.06,.06,2.6,steel,0,0,0,g,8).rotation.x = PI/2; for(const s of [1,-1]) beam(V(AFT,2.7,s*1.36),V(AFT-.95,1.1,s*1.22),.018,steel); }
  // rigid inflatable, about 5.5 m, grey tubes
  { const X = -9.05, g = group(X,RY(X)+.44,0); g.rotation.z = Math.atan2(.75,SX-AFT); const tb = (a,b,r,m,n=14) => beam(a,b,r,m,g,n), O = tube;
    frustum([[-2.4,-.2],[1.5,-.2],[2.5,0],[1.5,.2],[-2.4,.2]].map(p=>p),[[-2.45,-.75],[1.4,-.75],[2.5,0],[1.4,.75],[-2.45,.75]],-.3,.12,cabS,g); add(box(3.7,.05,1.3,0),deckM,-.6,.13,0,g);
    for(const s of [1,-1]){ const P = [V(-2.7,.2,s*.86),V(1.1,.2,s*.86),V(1.75,.24,s*.72),V(2.3,.3,s*.45),V(2.6,.34,0)]; for(let i=0;i<4;i++){ tb(P[i],P[i+1],.21,O); add(new THREE.SphereGeometry(.21,12,8),O,P[i+1].x,P[i+1].y,P[i+1].z,g); } const c = add(new THREE.ConeGeometry(.21,.3,14),O,-2.84,.2,s*.86,g); c.rotation.z = PI/2;
      for(let i=0;i<5;i++) lie(.222,.05,dark,-2.3+i*.8,.2,s*.86,g,14); tb(V(-2.3,.42,s*.86),V(1,.42,s*.86),.014,mark,4); tb(V(-1.75,.1,s*.55),V(-1.8,1.25,s*.5),.03,rail,6); }
    tb(V(-1.8,1.25,.5),V(-1.8,1.25,-.5),.03,rail,6); add(box(.12,.12,.2,0),cab2,-1.8,1.32,0,g); add(box(.5,.65,.6,.04),cabS,.15,.45,0,g); { const w = add(box(.03,.3,.56,0),glass,.32,.9,0,g); w.rotation.z = .35; } add(box(.7,.36,.45,.04),dark,-.75,.3,0,g); add(box(.12,.4,.45,.03),dark,-1.08,.6,0,g); add(box(.5,.25,.6,.03),deckD,1.1,.25,0,g);
    add(box(.42,.5,.36,.06),dark,-2.6,.62,0,g); add(box(.2,.6,.14,0),dark,-2.62,.18,0,g); beam(V(2.7,.3,0),V(2.86,.3,0),.03,steel,g); }
  { const w = cy(.17,.17,.5,steel,-5.95,2.98,0); w.rotation.x = PI/2; add(box(.4,.3,.6,.02),cab2,-5.95,2.9,0); }
  // running gear and transom
  for(const s of [1,-1]){ const z = s*1.25; beam(V(-8.2,.8,z),V(-11,.47,z),.05,steel,root,10); add(box(.14,.55,.06,0),steel,-10.6,.75,z); const p = group(-11.05,.46,z); p.name = 'propeller_'+(s>0?1:2); lie(.09,.28,bronze,0,0,0,p); for(let i=0;i<5;i++){ const b = group(0,0,0,p); b.rotation.x = i*PI*.4; add(box(.035,.36,.25,0),bronze,0,.24,0,b).rotation.y = .6; }
    add(box(.5,1.1,.07,.02),red,-11.65,.55,z); add(box(.06,.55,.7,0),cab2,AFT-.01,2.3,s*2.05); add(box(.08,.45,.6,0),dark,AFT-.01,2.3,s*2.05); add(box(.07,.09,.16,0),mats.red,AFT-.03,2.7,s*2.5); }
}});
