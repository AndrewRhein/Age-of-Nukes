registerVehicle({ id:'shop-bank', name:'Town Bank', nation:'United States', role:'Granite temple-front bank with a giant vault door and copper dome', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats, team} = K;
  const PI = Math.PI, cos = Math.cos, sin = Math.sin;
  const gran = paint(0xb97a66), granD = paint(0x8f5648), granL = paint(0xc98f7a), trim = paint(0xecd6bd), trimD = paint(0xcdb196),
        copper = paint(0x4fa388), copperD = paint(0x3a7f6b), bronze = paint(0x5a473a), bronzeD = paint(0x43352c), roofF = paint(0xb9a68f),
        padM = paint(0xc9c2b4), stepM = paint(0xdccbb6), gold = M(0xe0ab35,{roughness:.45}), goldD = M(0xa87a22,{roughness:.5}), cream = M(0xfff4da),
        st1 = M(0xc3cbd0,{roughness:.4}), st2 = M(0x98a2a9,{roughness:.4}), st3 = M(0x6a737a,{roughness:.5}), dk = M(0x23272a), maroon = paint(0x6b2f2a),
        glass = mats.glass, lit = M(0xffdf9a), unit = paint(0xb4b8b6);
  const gc = {}, B = (w,h,d,b=.03) => gc[[w,h,d,b]] || (gc[[w,h,d,b]] = box(w,h,d,b));
  const C = (a,b,h,s=12) => gc['c'+[a,b,h,s]] || (gc['c'+[a,b,h,s]] = cyl(a,b,h,s));
  // local frame of a wall: +Z = outward, +X = along the wall, origin on wall face
  const face = (x,z,rot) => { const g = group(x,0,z); g.rotation.y = rot; return g; };
  const disc = (r,h,mat,x,y,z,p,s=48) => { const m = add(C(r,r,h,s), mat, x,y,z,p); m.rotation.x = PI/2; return m; };
  const torus = (r,t,mat,x,y,z,p,s=40) => add(new THREE.TorusGeometry(r,t,8,s), mat, x,y,z,p);

  // ---------- letters ----------
  const G = {
    B:[[[0,0],[.52,0],[.7,.14],[.7,.4],[.58,.51],[.68,.62],[.68,.86],[.5,1],[0,1]],[[.22,.18],[.22,.42],[.46,.42],[.5,.36],[.5,.24],[.46,.18]],[[.22,.6],[.22,.82],[.44,.82],[.48,.77],[.48,.65],[.44,.6]]],
    A:[[[0,0],[.22,0],[.29,.22],[.53,.22],[.6,0],[.82,0],[.52,1],[.3,1]],[[.34,.4],[.41,.68],[.48,.4]]],
    N:[[[0,0],[.21,0],[.21,.6],[.53,0],[.74,0],[.74,1],[.53,1],[.53,.42],[.21,1],[0,1]]],
    K:[[[0,0],[.21,0],[.21,.34],[.31,.45],[.54,0],[.8,0],[.46,.6],[.77,1],[.51,1],[.21,.62],[.21,1],[0,1]]] };
  const letG = {};
  function word(str, h, d, mat, cx, y, z, p, gap=.2){
    const ws = [...str].map(c => Math.max(...G[c][0].map(q=>q[0]))*h), tot = ws.reduce((a,b)=>a+b,0) + gap*h*(str.length-1);
    let x = cx - tot/2;
    [...str].forEach((c,i) => {
      const k = c+h+d; if(!letG[k]){ const s = new THREE.Shape(G[c][0].map(q=>new THREE.Vector2(q[0]*h,q[1]*h)));
        G[c].slice(1).forEach(o => s.holes.push(new THREE.Path(o.map(q=>new THREE.Vector2(q[0]*h,q[1]*h)))));
        letG[k] = new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}); }
      add(letG[k], mat, x, y, z, p); x += ws[i] + gap*h; });
  }

  // ---------- pad, body ----------
  add(box(44,.3,32,.05), padM, 0,.15,0);
  const X0=-20.4, X1=11, ZW=12.2, T=10.4, CX=-5, TW=7.7, TZ=12.85, EN=13.9;   // body, transept half width, transept face
  add(box(X1-X0,EN-.6,ZW*2,.02), gran, (X0+X1)/2, .3+(EN-.6)/2, 0);
  add(box(4.2+0-X0,.3,ZW*2-.4,.02), roofF, (X0+4.2)/2, EN-.2, 0);

  // rusticated plinth blocks along a wall frame from u0..u1
  function plinth(f,u0,u1,skip){
    const n = Math.round((u1-u0)/1.5), w = (u1-u0)/n;
    for(let r=0;r<3;r++) for(let i=0;i<n+(r%2);i++){
      let a = u0+w*(i-(r%2)/2), b = a+w; a=Math.max(a,u0); b=Math.min(b,u1); const c=(a+b)/2;
      if(skip && c>skip[0] && c<skip[1]) continue;
      add(B(+(b-a-.06).toFixed(2),.72,.3,.05), (i*7+r*5)%4?granD:gran, c, .3+.38+r*.78, .1, f);
    }
    if(!skip) add(B(+(u1-u0).toFixed(2),.22,.44), trim, (u0+u1)/2, 2.72, .16, f);
  }
  function pilaster(f,u){
    add(B(.95,.5,.5), trim, u, 3.05, .2, f); add(B(.72,6.4,.4), granL, u, 6.4, .16, f);
    for(const s of [-1,0,1]) add(B(.1,5.8,.06,0), granD, u+s*.2, 6.4, .37, f);
    add(B(.86,.22,.5), trim, u, 9.55, .2, f); add(B(1.05,.5,.6), trim, u, 9.95, .22, f);
  }
  function tallWin(f,u,w=2.1){
    add(B(w+.5,5.4,.16), trim, u, 6.0, .06, f); add(B(w,4.95,.1,0), glass, u, 6.0, .12, f);
    for(const s of [-1,0,1]) add(B(.09,4.95,.1,0), bronzeD, u+s*w*.32, 6.0, .17, f);
    for(let k=0;k<4;k++) add(B(w,.09,.12,0), bronzeD, u, 4.4+k*1.05, .18, f);
    add(B(w+.8,.24,.5), trim, u, 3.25, .2, f); add(B(w+.7,.2,.45), trim, u, 8.8, .18, f);
    const g = add(new THREE.CylinderGeometry((w+.8)/2,(w+.8)/2,.34,3), trim, u, 9.0, .16, f); g.rotation.set(PI/2,0,0,'XYZ'); g.rotation.set(PI/2,PI,0); g.scale.set(1.05,1,.42); g.position.y = 9.22;
    add(B(.34,.5,.34), trim, u, 8.95, .24, f);
  }
  function entab(f,u0,u1,mid){
    const w=+(u1-u0).toFixed(2), c=(u0+u1)/2;
    add(B(w,.62,.5), trim, c, T+.3, .2, f); add(B(w,.12,.62), trimD, c, T+.66, .24, f);
    add(B(w,2.0,.22,0), mid, c, T+1.72, .1, f);
    add(B(w,.3,.8), trim, c, EN-.62, .34, f); add(B(w+.3,.4,1.15), trim, c, EN-.15, .5, f);
    for(let i=0,n=Math.floor(w/.62);i<n;i++) add(B(.32,.3,.3,.02), trimD, u0+(i+.5)*w/n, EN-.48, .82, f);
  }
  function balustrade(f,u0,u1){
    const w=u1-u0, n=Math.round(w/.5);
    add(B(+w.toFixed(2),.2,.5), trim, (u0+u1)/2, EN+.12, .1, f); add(B(+w.toFixed(2),.18,.55), trim, (u0+u1)/2, EN+1.1, .1, f);
    for(let i=0;i<=n;i++){ const u=u0+i*w/n; if(i%6===0||i===n){ add(B(.6,1.35,.62), trim, u, EN+.68, .1, f); add(B(.72,.14,.74), trimD, u, EN+1.4, .1, f); } else add(C(.1,.15,.86,8), trimD, u, EN+.6, .1, f); }
  }
  // the two long sides: u = +X on the right side, -X on the left
  for(const s of [1,-1]){
    const f = face(0, s*ZW, s>0?0:PI), q = (a,b) => s>0?[a,b]:[-b,-a];
    const fr = q(CX+TW, X1), re = q(X0, CX-TW);
    for(const [a,b] of [fr,re]){
      plinth(f,a,b); entab(f,a,b,team);
      const n=2, w=(b-a)/n; for(let i=0;i<n;i++) tallWin(f,a+w*(i+.5));
      for(let i=0;i<=n;i++) pilaster(f, a+.5+(b-a-1)*i/n);
      for(let i=0;i<n;i++) for(let r=0;r<2;r++) add(B(1,.34,.1), granD, a+w*(i+.5)+(r?.55:-.55), 9.95, .04, f);
    }
    word('BANK', 1.6, .2, cream, (fr[0]+fr[1])/2, T+.92, .18, f, .3);
    balustrade(f, ...re);
  }
  { // rear wall with drive-up teller windows and service door
    const f = face(X0,0,-PI/2); plinth(f,-ZW,ZW,[-3.2,3.2]); entab(f,-ZW-.2,ZW+.2,granD); balustrade(f,-ZW,ZW);
    const w=ZW*2/5; for(let i=0;i<5;i++){ const u=-ZW+w*(i+.5); if(i!==2) tallWin(f,u); }
    for(let i=0;i<=5;i++) pilaster(f,-ZW+.5+(ZW*2-1)*i/5);
    add(B(3.9,3.4,.3), trim, 0,2,.1,f);
    for(const s of [-1,1]){ add(B(1.4,2.7,.14), st2, s*.75,1.75,.26,f); for(let k=0;k<4;k++) add(B(1.1,.1,.08,0), st3, s*.75,.95+k*.5,.35,f); add(C(.06,.06,.5,8), gold, s*.18,1.7,.42,f); }
    add(B(4.5,.25,1.3), bronze, 0,3.85,.62,f); add(B(4.6,.3,.1), team, 0,3.86,1.3,f);
    for(const s of [-1,1]) add(B(.35,.5,.35), lit, s*2.4,3.1,.25,f);
    add(B(3,2,.2), trim,0,6.6,.08,f); add(B(2.6,1.6,.12,0), dk,0,6.6,.14,f); for(let k=0;k<7;k++) add(B(2.6,.1,.2,0), st2, 0,5.95+k*.215,.2,f);
  }

  // ---------- transept with the giant vault doors ----------
  { const s = new THREE.Shape(); s.moveTo(-TW,.3); s.lineTo(TW,.3); s.lineTo(TW,7.4); s.absarc(0,7.4,TW,0,PI,false); s.lineTo(-TW,.3);
    add(new THREE.ExtrudeGeometry(s,{depth:TZ*2,bevelEnabled:false,curveSegments:40}), gran, CX,0,-TZ);
    const arch = (r0,r1,d,mat,z) => { const a = new THREE.Shape(); a.absarc(0,0,r1,0,PI,false); a.absarc(0,0,r0,PI,0,true); add(new THREE.ExtrudeGeometry(a,{depth:d,bevelEnabled:false,curveSegments:40}), mat, CX,7.4,z); };
    for(const q of [1,-1]){ arch(TW-.02,TW+.32,5.2,bronze, q>0?TZ-4.9:-TZ-.3);        // barrel roof skins
      for(let k=0;k<4;k++) arch(TW+.1,TW+.5,.14,bronzeD, q*(TZ-1.2-k*1.0)-.07); } }
  for(const s of [1,-1]){
    const f = face(CX, s*TZ, s>0?0:PI), Y=7.4;
    // voussoirs round the opening, alternating stone
    for(let i=0;i<27;i++){ const a=PI*(i+.5)/27, m=add(B(1.12,.84,.5,.05), i===13?gold:(i%2?trim:trimD), cos(a)*7.15, Y+sin(a)*7.15, .22, f); m.rotation.z=a; }
    for(const q of [-1,1]) for(let r=0;r<9;r++) add(B(1.12,.72,.5,.05), r%2?trim:trimD, q*7.15, .7+r*.78, .22, f);
    for(let i=0;i<9;i++) add(B(1.36,.7,.3,.04), i%2?granD:gran, -5.8+i*1.45, .68, .12, f);
    const V = group(0,Y,.1,f); V.position.y = Y-.05;
    disc(6.45,.9,st3,0,0,.1,V); torus(6.2,.28,st1,0,0,.58,V,48); disc(5.95,.3,dk,0,0,.52,V);
    disc(5.5,1.3,st3,0,0,.75,V); disc(5.15,.3,st1,0,0,1.5,V); disc(4.5,.2,team,0,0,1.62,V); disc(3.8,.35,st1,0,0,1.68,V); disc(3.2,.3,M(0xdde3e6,{roughness:.4}),0,0,1.86,V);
    torus(5.3,.13,st1,0,0,1.42,V,48);
    for(let i=0;i<16;i++){ const a=i*PI/8+PI/16, g=group(0,0,0,V); g.rotation.z=a;                 // locking bolts reaching into the frame
      const b=add(C(.3,.3,1.7,12), st1, 5.45,0,1.52,g); b.rotation.z=PI/2; add(B(.7,.85,.4), st3, 4.95,0,1.6,g); add(B(.3,.45,.2), st1, 4.95,0,1.85,g); }
    for(let i=0;i<32;i++){ const a=i*PI/16; disc(.12,.14,st3,cos(a)*4.02,sin(a)*4.02,1.78,V,8); disc(.12,.16,st3,cos(a)*6.2,sin(a)*6.2,.84,V,8); }
    for(let i=0;i<60;i++) if(i%2===0){ const a=i*PI/30, m=add(B(.3,.07,.08,0), dk, cos(a)*2.95,sin(a)*2.95,2.03,V); m.rotation.z=a; }
    // captain's wheel
    disc(.95,.9,goldD,0,0,2.25,V,24); torus(2.0,.2,gold,0,0,2.55,V,36); disc(.6,.4,gold,0,0,2.8,V,20);
    for(let i=0;i<5;i++){ const g=group(0,0,2.55,V); g.rotation.z=i*PI*.4+PI/2; const b=add(C(.13,.13,2.5,10), gold, 1.3,0,0,g); b.rotation.z=PI/2; add(new THREE.SphereGeometry(.3,10,8), gold, 2.6,0,0,g); }
    // crane hinge on the rear side
    const q = -s; for(const y of [-2.2,2.2]){ add(B(3.0,.85,.6,.08), st3, q*4.9,y,1.85,V); add(C(.55,.55,1.3,16), st1, q*6.2,y,1.3,V); add(C(.3,.3,1.6,12), gold, q*6.2,y,1.3,V); for(let k=0;k<3;k++) disc(.12,.12,gold,q*(3.9+k*.7),y,2.2,V,8); }
    add(C(.24,.24,4.4,12), st2, q*6.2,0,1.3,V);
    for(const u of [-1,1]){ add(B(.3,.5,.4), bronzeD, u*7.15,4.6,.55,f); add(C(.3,.2,.8,8), lit, u*7.15,5.1,.75,f); add(C(.05,.36,.25,8), bronzeD, u*7.15,5.6,.75,f); }
  }

  // ---------- portico ----------
  const PF=1.8, PX=17.2, PZ=11.7;
  add(box(PX+.4-X1+.4,PF-.3,PZ*2+.6,.03), stepM, (X1-.4+PX+.4)/2, .3+(PF-.3)/2, 0);
  for(let i=0;i<8;i++) add(box(.55,.3+.187*(8-i)-.3+.0,PZ*2-3.2,.02), i%2?stepM:trim, PX+.4+.27+i*.5, .3+.187*(8-i)/2-.0, 0);
  for(const s of [-1,1]){ add(box(4.3,1.5,1.5,.06), granD, PX+.4+2.1,1.05,s*(PZ-.65)); add(box(4.45,.24,1.7,.04), trim, PX+.4+2.05,1.9,s*(PZ-.65));
    const x=PX+3.5,z=s*(PZ-.65); add(B(1.1,.4,1.1), trim, x,2.2,z); add(C(.16,.26,2.2,10), bronzeD, x,3.4,z); add(new THREE.SphereGeometry(.55,14,10), lit, x,4.85,z); add(C(.3,.2,.2,10), bronzeD, x,4.4,z); add(C(.05,.3,.25,10), gold, x,5.45,z);
}
  for(const z of [-6.3,-2.1,2.1,6.3]){ const r=add(C(.07,.07,4.3,8), gold, PX+2.35,2.0,z); r.rotation.z=PI/2-.37; const r2=add(C(.045,.045,4.3,8), gold, PX+2.35,1.55,z); r2.rotation.z=PI/2-.37; for(let k=0;k<5;k++) add(C(.055,.055,1.15,8), gold, PX+.65+k*.86,2.12-k*.335,z); }
  // fluted columns
  const colG = new THREE.CylinderGeometry(.74,.9,7.2,40,1); { const p=colG.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z); if(r>.1){ const a=Math.round(Math.atan2(z,x)/(PI/20)); if(a%2) { p.setX(i,x*.88); p.setZ(i,z*.88); } } } colG.computeVertexNormals(); }
  function column(x,z){
    add(B(2.1,.35,2.1,.04), trim, x,PF+.17,z); add(C(1.02,1.05,.25,24), trim, x,PF+.46,z); add(C(.9,.98,.2,24), trimD, x,PF+.68,z);
    add(colG, trim, x,PF+4.3,z); add(C(.86,.76,.25,24), trimD, x,PF+7.95,z);
    for(const a of [-1,1]) { const v=add(C(.4,.4,1.75,16), trim, x,PF+8.02,z+a*.78); v.rotation.z=PI/2; const e=add(C(.17,.17,1.87,10), gold, x,PF+8.02,z+a*.78); e.rotation.z=PI/2; }
    add(B(1.95,.28,2.0,.04), trim, x,T-.13,z);
  }
  for(let i=0;i<6;i++) column(PX-1, (i-2.5)*4.2);
  for(const s of [-1,1]) column(12.6, s*10.5);
  // entrance wall
  { const f = face(X1,0,PI/2);
    add(B(5.4,7.4,.5), trim, 0,PF+3.7,.15,f); add(B(6.2,.5,1.1), trim, 0,PF+7.5,.45,f); add(B(4.2,6.6,.2), bronzeD, 0,PF+3.35,.36,f);
    for(const s of [-1,1]){ add(B(1.75,4.2,.14), bronze, s*.95,PF+2.15,.5,f); for(let r=0;r<4;r++) add(B(1.3,.75,.1,.03), r>1?glass:goldD, s*.95,PF+.6+r*1.0,.58,f); add(C(.07,.07,1.1,8), gold, s*.2,PF+2,.68,f);
      add(B(.7,1.4,.6), bronzeD, s*3.3,PF+3.6,.3,f); add(B(.5,1.1,.5), lit, s*3.3,PF+3.6,.45,f);
      for(const u of [5.2,9]){ add(B(2.6,5.6,.2), trim, s*u,PF+4,.06,f); add(B(2.1,5.1,.12,0), glass, s*u,PF+4,.14,f); add(B(.1,5.1,.14,0), bronzeD, s*u,PF+4,.18,f); for(let k=0;k<4;k++) add(B(2.1,.1,.14,0), bronzeD, s*u,PF+2.4+k,.19,f); add(B(3,.25,.5), trim, s*u,PF+1.15,.2,f); add(B(3,.3,.5), trim, s*u,PF+6.9,.2,f); } }
    for(let k=0;k<5;k++) add(B(.1,1.7,.1,0), gold, -1.6+k*.8,PF+5.5,.5,f); add(B(3.8,1.8,.08,0), glass, 0,PF+5.5,.46,f);
  }
  // portico entablature + pediment
  const EX=17.5, EZ=12.1;
  add(box(EX-X1+.2,EN-T-.1,EZ*2,.03), granL, (EX+X1-.2)/2, (EN+T)/2-.05, 0);
  { const f = face(EX,0,PI/2); entab(f,-EZ,EZ,maroon); word('BANK',1.68,.24,gold,0,T+.86,.18,f,.85); for(const s of [-1,1]) for(const u of [8.3,9.9]) { disc(.6,.16,gold,s*u,T+1.72,.24,f,20); disc(.36,.12,goldD,s*u,T+1.72,.34,f,16); }
    for(const s of [1,-1]){ const g = face((EX+X1)/2, s*EZ, s>0?0:PI); entab(g,-(EX-X1)/2-.1,(EX-X1)/2+.1,team); } }
  const RI=5.0, HW=12.9, RB=EN+.05, L0=2.2, L1=18.2, ang=Math.atan2(RI,HW), SL=Math.hypot(RI,HW);
  { const g = group(0,0,0); g.rotation.y=PI/2;                                  // local z = world +X, local x = world -Z
    const s = new THREE.Shape([[-HW,RB],[HW,RB],[0,RB+RI]].map(p=>new THREE.Vector2(...p)));
    add(new THREE.ExtrudeGeometry(s,{depth:EX-L0-.4,bevelEnabled:false}), granL, 0,0,L0+.4,g);
    for(const q of [1,-1]){ const r = group(q*HW/2, RB+RI/2, 0, g); r.rotation.z = -q*ang;     // slope frame
      add(B(+(SL+.5).toFixed(2),.22,L1-L0-.2), bronze, q*.12,.12,(L0+L1)/2,r);
      for(let i=0;i<17;i++) add(B(+(SL+.5).toFixed(2),.16,.1,0), bronzeD, q*.12,.3,L0+.5+i*.94,r);
      for(let i=0;i<4;i++) add(B(3.6,.1,2.6,.02), team, q*(-1.2),.28,L0+4.8+i*2.82+.03,r);
      add(B(+(SL+.7).toFixed(2),.5,.55), trim, q*.1,.12,L1-.05,r); add(B(+(SL+.2).toFixed(2),.3,.5), trimD, 0,-.26,L1-.4,r);
      for(let i=0;i<20;i++) add(B(.3,.26,.4,.02), trim, -SL/2+.6+i*.66,-.44,L1-.36,r);
    }
    add(B(.7,.35,L1-L0), bronzeD, 0,RB+RI+.24,(L0+L1)/2,g);
    // coin with dollar sign
    const cy=RB+1.98; disc(1.78,.5,goldD,0,cy,EX+.1,g,40); disc(1.55,.24,gold,0,cy,EX+.32,g,40); for(let i=0;i<24;i++){ const a=i*PI/12; disc(.08,.08,cream,cos(a)*1.66,cy+sin(a)*1.66,EX+.38,g,8); }
    const S=(a0,a1,y)=>{ const m=add(new THREE.TorusGeometry(.46,.13,6,14,a1-a0), maroon, 0,y,EX+.48,g); m.rotation.z=a0; };
    S(PI*.1,PI*1.5,cy+.43); S(-PI*.9,PI*.5,cy-.43); for(const u of [-.11,.11]) add(B(.09,2.3,.14,0), maroon, u,cy,EX+.48,g);
    for(const s of [-1,1]) for(let k=0;k<3;k++){ const m=add(B(1.4-k*.2,.3,.16), trim, s*(3.6+k*1.6),cy-1.0-k*.2,EX+.06,g); m.rotation.z=-s*.12; }
    // acroteria
    add(B(1.4,.6,1.2), trim, 0,RB+RI+.5,L1-.4,g); add(new THREE.SphereGeometry(.6,14,10), gold, 0,RB+RI+1.25,L1-.4,g);
    for(const s of [-1,1]){ add(B(1.1,.9,1.1), trim, s*(HW-.2),RB+.5,L1-.4,g); add(C(.05,.5,1.0,10), gold, s*(HW-.2),RB+1.4,L1-.4,g); }
  }

  // ---------- dome ----------
  const D = group(CX,0,0), DR=8.3;
  add(box(18.6,2,18.6,.06), gran, 0,EN+.7,0,D); add(box(19.2,.35,19.2,.05), trim, 0,EN+1.75,0,D); add(box(17.9,.2,17.9,.03), bronze, 0,EN+1.95,0,D);
  for(let i=0;i<20;i++) for(const s of [-1,1]) add(B(.09,.14,3.4,0), bronzeD, -8.55+i*.9,EN+2.08,s*7.2,D);
  for(let r=0;r<2;r++) for(let i=0;i<12;i++) for(const s of [-1,1]){ const u=-8.58+i*1.56; add(B(1.44,.66,.16,.04), (i+r)%3?gran:granD, s*9.32,EN+.45+r*.72,u,D).rotation.y=PI/2; add(B(1.44,.66,.16,.04), (i+r)%3?gran:granD, u,EN+.45+r*.72,s*9.32,D); }
  for(const a of [-1,1]) for(const b of [-1,1]){ add(B(1.5,1.1,1.5), trim, a*8.6,EN+2.45,b*8.6,D); add(C(.1,.62,.9,4), copper, a*8.6,EN+3.4,b*8.6,D); add(new THREE.SphereGeometry(.28,10,8), gold, a*8.6,EN+3.9,b*8.6,D); }
  const y0=EN+1.95; add(C(DR,DR,.6,48), trim, 0,y0+.3,0,D); add(C(DR-.6,DR-.6,3.2,48), granL, 0,y0+1.9,0,D);
  const ring=(n,fn,off=0)=>{ for(let i=0;i<n;i++){ const g=group(0,0,0,D); g.rotation.y=(i+off)*2*PI/n; fn(g,i); } };   // +Z of g = radial out
  ring(20,g=>{ add(B(1.35,2.0,.2), trim, 0,y0+1.6,DR-.62,g); add(B(1.05,1.75,.14,0), glass, 0,y0+1.6,DR-.52,g); add(B(.08,1.75,.1,0), bronzeD, 0,y0+1.6,DR-.44,g); add(B(1.05,.08,.1,0), bronzeD, 0,y0+1.7,DR-.44,g); });
  ring(20,g=>{ add(C(.24,.28,2.0,10), trim, 0,y0+1.6,DR-.25,g); add(B(.65,.2,.65), trim, 0,y0+.68,DR-.28,g); add(B(.65,.2,.65), trim, 0,y0+2.66,DR-.28,g); },.5);
  add(C(DR+.15,DR+.05,.3,48), trim, 0,y0+2.9,0,D); add(C(DR-.05,DR-.05,.95,48), team, 0,y0+3.5,0,D); add(C(DR+.45,DR+.1,.4,48), trim, 0,y0+4.1,0,D);
  ring(40,g=>add(B(.28,.24,.4,.02), trimD, 0,y0+3.85,DR+.05,g));
  const yd=y0+4.3, HD=5.3, pr=t=>[ (DR-.35)*cos(t), HD*sin(t) ], pts=[]; for(let i=0;i<=14;i++) pts.push(new THREE.Vector2(...pr(i/14*PI/2*.93)));
  add(new THREE.LatheGeometry(pts,48), copper, 0,yd,0,D);
  const rib = new THREE.Shape(); { const n=14,o=[],q=[]; for(let i=0;i<=n;i++){ const t=i/n*PI/2*.93,[r,y]=pr(t); o.push([r+.2*cos(t),y+.2*sin(t)]); q.unshift([r-.2,y-.1]); } [...o,...q].forEach((p,i)=>i?rib.lineTo(...p):rib.moveTo(...p)); }
  const ribG=new THREE.ExtrudeGeometry(rib,{depth:.2,bevelEnabled:false}); ribG.translate(0,0,-.1); ribG.rotateY(-PI/2);
  ring(24,g=>add(ribG, copperD, 0,yd,0,g),.5);
  for(let i=1;i<8;i++){ const [r,y]=pr(i/8*PI/2*.9), t=add(new THREE.TorusGeometry(r+.02,.06,6,48), copperD, 0,yd+y,0,D); t.rotation.x=PI/2; }
  ring(8,g=>{ const [r,y]=pr(.36); const a=add(C(.85,.85,1.6,20), trim, 0,yd+y,r-.35,g); a.rotation.x=PI/2; const b=add(C(.6,.6,1.7,16), glass, 0,yd+y,r-.35,g); b.rotation.x=PI/2; add(B(.08,1.2,.1,0), bronzeD, 0,yd+y,r+.52,g); add(B(1.2,.08,.1,0), bronzeD, 0,yd+y,r+.52,g); });
  const yl=yd+HD*.985; add(C(1.75,1.95,.45,24), trim, 0,yl+.1,0,D); add(C(1.0,1.0,1.7,16), lit, 0,yl+1.1,0,D);
  ring(8,g=>{ add(C(.15,.17,1.6,8), trim, 0,yl+1.1,1.32,g); });
  add(C(1.7,1.6,.28,24), trim, 0,yl+1.98,0,D); add(new THREE.SphereGeometry(1.45,20,10,0,PI*2,0,PI/2), gold, 0,yl+2.1,0,D); add(C(.06,.2,.7,8), gold, 0,yl+3.75,0,D);

  // ---------- rear flat roof ----------
  const RX=-17.4;
  for(const s of [-1,1]){ add(B(3.6,.3,3.6), trim, RX,EN+.1,s*8.6);  // glazed skylight pyramid
    const p=add(new THREE.CylinderGeometry(.1,2.3,1.3,4), glass, RX,EN+.9,s*8.6); p.rotation.y=PI/4; for(let k=0;k<4;k++){ const g=group(RX,EN+.28,s*8.6); g.rotation.y=PI/4+k*PI/2; const b=add(B(.1,.1,2.65,0), trim, 0,.65,1.15,g); b.rotation.x=.53; } 
    add(B(2.4,1.4,2.2,.05), unit, RX,EN+.6,s*4); add(C(.8,.8,.2,20), dk, RX,EN+1.35,s*4); add(C(.18,.18,.3,10), st2, RX,EN+1.4,s*4); for(let k=0;k<4;k++) add(B(1.5,.05,.08,0), st1, RX,EN+1.48,s*4).rotation.y=k*PI/4;
    for(let k=0;k<6;k++) add(B(.05,.9,1.7,0), st3, RX-1.23,EN+.6,s*4).position.y=EN+.3+k*.0+.35; }
  add(B(2.6,2.2,2.6), granL, RX+.2,EN+1,0); add(B(3,.25,3), trim, RX+.2,EN+2.2,0); add(B(.12,1.8,1), bronzeD, RX-1.15,EN+.95,0);
  for(const z of [-6.2,-1.9,1.9,6.2]){ add(C(.14,.14,.9,8), st2, RX-1.6,EN+.4,z); add(C(.25,.25,.12,8), st3, RX-1.6,EN+.9,z); }
}});
