registerVehicle({ id:'research-rts', name:'Research Center', nation:'United States', role:'Develops new weapons and technology', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  const PI = Math.PI;
  const white = paint(0xf1f2ef), whiteB = paint(0xe2e5e4), grey = paint(0xb3b9ba), greyD = paint(0x858d90), seam = paint(0xc4c9c9), roofM = paint(0xc9cdca), roofD = paint(0x9fa5a5),
    conc = paint(0xb9b5a9), concD = paint(0x9a978d), dkGlass = M(0x14303f,{roughness:.3}), skyG = M(0x2b6a86,{roughness:.35}), charcoal = paint(0x3b4144), red = paint(0xc23a26), yellow = paint(0xd9a520), strut = paint(0x7d878c);
  // ---------- helpers ----------
  const cache = {}, G = (k,f) => cache[k] || (cache[k] = f()), key = a => a.map(v=>v.toFixed(3)).join();
  const B = (w,h,d,b=.03) => G('b'+key([w,h,d,b]),()=>box(w,h,d,b));
  const C = (a,b,h,s=12) => G('c'+key([a,b,h,s]),()=>cyl(a,b,h,s));
  const bx = (w,h,d,m,x,y,z,p,b) => add(B(w,h,d,b),m,x,y,z,p);
  const bb = (w,h,d,m,x,y,z,p,b) => add(B(w,h,d,b),m,x,y+h/2,z,p);
  const cc = (a,b,h,m,x,y,z,p,s) => add(C(a,b,h,s),m,x,y+h/2,z,p);
  const face = (x,y,z,dir,p) => { const g = group(x,y,z,p); g.rotation.y = {px:PI/2,nx:-PI/2,pz:0,nz:PI}[dir]; return g; };
  const V = (x,y,z) => new THREE.Vector3(x,y,z), UP = V(0,1,0);
  const rod = (a,b,r,m,p,s=6) => { const d = b.clone().sub(a), o = add(C(r,r,1,s),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,p); o.scale.y = d.length(); o.quaternion.setFromUnitVectors(UP,d.normalize()); return o; };
  const F={A:['01110','10001','11111','10001','10001'],B:['11110','10001','11110','10001','11110'],C:['01111','10000','10000','10000','01111'],E:['11111','10000','11110','10000','11111'],H:['10001','10001','11111','10001','10001'],L:['10000','10000','10000','10000','11111'],R:['11110','10001','11110','10010','10001'],S:['01111','10000','01110','00001','11110'],' ':['0','0','0','0','0']};
  const text = (f,str,c,x,y,z,m) => [...str].forEach((ch,n)=>F[ch].forEach((row,r)=>{ for(let i=0;i<5;i++) if(row[i]==='1'&&row[i-1]!=='1'){ let e=i; while(row[e+1]==='1') e++; bb(c*(e-i+1),c+.002,.14,m,x+(n-(str.length-1)/2)*6.2*c+(i+e-4)/2*c,y+(4-r)*c,z,f,0); } }));
  // atom symbol lying in the local XY plane, facing +Z
  const atom = (p,r,m,mc) => { const t=G('tor'+r,()=>new THREE.TorusGeometry(r,r*.055,6,36)); for(let i=0;i<3;i++){ const g=group(0,0,.03*i,p); g.rotation.z=PI/2+i*PI/3; const o=add(t,m,0,0,0,g); o.scale.set(1,.38,1); const e=add(G('el'+r,()=>new THREE.SphereGeometry(r*.12,10,8)),mc,r*.94*Math.cos(.5),r*.38*Math.sin(.5),.04,g); } add(G('nu'+r,()=>new THREE.SphereGeometry(r*.21,14,10)),mc,0,0,0,p); };
  // ---------- pad ----------
  const P=.3; bb(44,P,34,conc,0,0,0,undefined,.05);
  // ---------- one ribbon-window elevation: storeys of dark glass between white panels ----------
  function ribbon(f,L,y0,n,sh,opt={}){
    const m = Math.round(L/1.55), u = L/m;
    for(let k=0;k<n;k++){ const y=y0+k*sh;
      bb(L,sh*.56,.12,dkGlass,0,y+sh*.3,.03,f,0);
      bb(L+.1,.16,.4,white,0,y+sh*.3-.16,.18,f); bb(L+.1,.2,.55,white,0,y+sh*.86,.25,f);
      bx(L,.07,.1,grey,0,y+sh*.66,.11,f,0);
      for(let i=0;i<=m;i++){ const x=-L/2+u*i; if(i%3===0) bb(.3,sh*.56,.42,white,x,y+sh*.3,.2,f); else bb(.09,sh*.56,.1,grey,x,y+sh*.3,.12,f,0); if(i<m){ bb(u-.07,sh*.3-.24,.1,(i+k)%4===1?seam:whiteB,x+u/2,y+.04,.03,f,0); if(i%3===1) bb(u-.35,sh*.2,.07,(i+k)%2?skyG:grey,x+u/2,y+sh*.655,.09,f,0); if(i%3!==1) bb(.07,.12,.5,grey,x+u,y+sh*.8,.25,f,0); } }
    }
  }
  // parapet with coping
  const parapet = (x0,x1,z0,z1,y,h=.8,t=.45) => { const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2; for(const z of [z0+t/2,z1-t/2]){ bb(w,h,t,white,cx,y,z); bb(w+.16,.14,t+.16,whiteB,cx,y+h,z);} for(const x of [x0+t/2,x1-t/2]){ bb(t,h,d-2*t,white,x,y,cz); bb(t+.16,.14,d-2*t-.17,whiteB,x,y+h,cz);} };
  const band = (f,L,y,h) => { bb(L,h,.14,team,0,y,.07,f); bb(L,.12,.24,whiteB,0,y-.12,.12,f); };
  // ---------- main lab block (two tall storeys) ----------
  const Z=15.7, X0=-20.8, XM=8.6, X1=19.8, H1=10, H2=16.6;
  bb(XM-X0,H1-P,Z*2,white,(X0+XM)/2,P,0); bb(XM-X0+.24,.8,Z*2+.3,greyD,(X0+XM)/2,P,0);
  parapet(X0,XM,-Z,Z,H1); bb(XM-X0-1,.1,Z*2-1,roofM,(X0+XM)/2,H1-.02,0);
  const L1=XM-X0;
  for(const s of [-1,1]){ const f=face((X0+XM)/2,0,s*Z,s>0?'pz':'nz'); ribbon(f,L1-1.6,P+.75,2,4.2); band(f,L1,H1-.72,1.1); }
  { const f=face(X0,0,0,'nx'); ribbon(f,Z*2-1.6,P+.75,2,4.2); band(f,Z*2,H1-.72,1.1);
    for(const x of [-5,5]){ bb(4.6,4.7,.5,white,x,P,.3,f); bb(3.8,4.0,.14,greyD,x,P,.56,f); for(let i=0;i<8;i++) bx(3.8,.07,.1,grey,x,P+.3+i*.49,.65,f,0); bb(4.9,.2,1.1,charcoal,x,P+4.55,.55,f); bx(.4,.25,.3,mats.lamp,x,P+4.3,.7,f); for(const q of [-1,1]) bb(.24,1.1,.24,yellow,x+q*2.15,P,.8,f); }
  }
  // ---------- front wing, one and a half times as high ----------
  const WC=(XM+X1)/2, WL=X1-XM;
  bb(WL,H2-P,Z*2,white,WC,P,0); bb(WL+.24,.8,Z*2+.3,greyD,WC,P,0);
  parapet(XM,X1,-Z,Z,H2); bb(WL-.8,.1,Z*2-.8,roofM,WC,H2-.02,0);
  for(const s of [-1,1]){ const f=face(WC,0,s*Z,s>0?'pz':'nz'); ribbon(f,WL-1.5,P+.75,3,4.5); band(f,WL,H2-1.35,1.75); }
  { const f=face(XM,0,0,'nx'); band(f,Z*2,H2-1.35,1.75); const n=20; bb(29,2.1,.1,dkGlass,0,H1+2.4,.03,f,0); bb(29.2,.18,.4,white,0,H1+4.5,.18,f); bb(29.2,.18,.4,white,0,H1+2.24,.18,f); for(let i=0;i<=n;i++) bb(.14,2.1,.2,white,-14.5+29*i/n,H1+2.4,.1,f,0); }
  { const f=face(X1,0,0,'px'), AW=11.4, sL=(Z*2-AW)/2;
    for(const s of [-1,1]){ const g=group(s*(AW/2+sL/2),0,0,f); ribbon(g,sL-1.2,P+.75,3,4.5); }
    band(f,Z*2,H2-1.35,1.75); text(f,'RESEARCH LAB',.235,0,H2-1.35+.29,.17,white);
    // central glass atrium: proud dark-glass box in a heavy white frame
    const g=group(0,0,0,f), T=14.0; bb(AW-1,T-P,.9,dkGlass,0,P,.2,g,0); for(const s of [-1,1]) bb(.8,T-P,1.5,white,s*(AW/2-.4),P,.5,g); bb(AW,.9,1.5,white,0,T-.6,.5,g);
    for(let i=1;i<7;i++) bb(.1,T-P-.6,.12,grey,-5.2+10.4*i/7,P,.7,g,0); for(let i=1;i<9;i++) bx(AW-1.6,.08,.13,grey,0,P+i*1.5,.7,g,0);
    // atom on the glass
    const a=group(0,8.9,1.0,g); add(G('dsk',()=>{ const c=cyl(3.75,3.75,.24,36); c.rotateX(PI/2); return c; }),white,0,0,-.18,a); add(G('dsk2',()=>{ const c=cyl(3.5,3.5,.16,36); c.rotateX(PI/2); return c; }),team,0,0,-.06,a); const a2=group(0,0,.12,a); atom(a2,3.05,white,white);
    // doors and canopy
    bb(5.6,3.0,.3,white,0,P,.75,g); for(let i=0;i<4;i++){ bb(1.15,2.6,.12,skyG,-1.95+i*1.3,P,.93,g,0); bb(.07,.9,.1,mats.steel,-1.95+i*1.3+(i%2?-.42:.42),P+.9,1.02,g,0); }
    bb(8.4,.34,2.05,white,0,P+3.5,1.05,g); bb(8.5,.16,.12,team,0,P+3.59,2.05,g); for(const s of [-1,1]) cc(.14,.14,3.5,grey,s*3.7,P,1.75,g); for(let i=0;i<5;i++) bx(.6,.06,.4,mats.lamp,-3+i*1.5,P+3.49,1.2,g);
    bb(9,.12,2.1,concD,0,P,1.12,g);
  }
  // ---------- geodesic dome on a glazed drum ----------
  const DX=-6.4, DZ=0, DR=12.4, DY=H1+3.1, D=group(DX,0,DZ);
  cc(DR+.35,DR+.35,DY-H1+.0,white,0,H1,0,D,48);
  { const n=48, r=DR+.3; add(C(DR+.42,DR+.42,1.0,48),dkGlass,0,H1+.95,0,D); add(C(DR+.55,DR+.55,.95,48),team,0,DY-.75,0,D); add(C(DR+.85,DR+.85,.28,48),whiteB,0,DY-.1,0,D); add(C(DR+.6,DR+.6,.2,48),whiteB,0,H1+1.55,0,D); add(C(DR+.6,DR+.6,.3,48),whiteB,0,H1+.3,0,D);
    for(let i=0;i<n;i++){ const a=i/n*2*PI, g=group((DR+.45)*Math.cos(a),0,(DR+.45)*Math.sin(a),D); g.rotation.y=-a; bb(.2,1.1,.16,white,0,H1+.4,0,g); if(i%2===0){ bb(.06,.85,.06,yellow,.25,DY+.02,0,g,0); } }
    for(const h of [.45,.85]) { const t=add(G('rail',()=>new THREE.TorusGeometry(DR+.7,.045,5,72)),yellow,0,DY+h,0,D); t.rotation.x=PI/2; } }
  { const ico=new THREE.IcosahedronGeometry(1,3), pos=ico.attributes.position, t=(1+Math.sqrt(5))/2, q=new THREE.Quaternion().setFromUnitVectors(V(-1,t,0).normalize(),UP);
    const dome=group(0,DY,0,D), edges=new Map(), hubs=new Map(), id=v=>[v.x,v.y,v.z].map(c=>Math.round(c*500)).join();
    let k=0;
    for(let i=0;i<pos.count;i+=3){ const T=[0,1,2].map(j=>V().fromBufferAttribute(pos,i+j).applyQuaternion(q)), c=T[0].clone().add(T[1]).add(T[2]).divideScalar(3); if(c.y<.01) continue;
      const P3=T.map(v=>v.clone().multiplyScalar(DR)), g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P3.flatMap(v=>[v.x,v.y,v.z]),3)); g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1],2)); g.computeVertexNormals();
      const cap=T.some(v=>v.y>.999), low=T.filter(v=>v.y<.01).length===2; k++;
      add(g, cap ? team : low ? dkGlass : (k*7%5===0?whiteB:white),0,0,0,dome);
      for(let j=0;j<3;j++){ const a=T[j],b=T[(j+1)%3], e=[id(a),id(b)].sort().join('|'); if(!edges.has(e)) edges.set(e,[P3[j],P3[(j+1)%3]]); hubs.set(id(a),P3[j]); } }
    edges.forEach(([a,b])=>rod(a,b,.115,strut,dome,5));
    const hg=cyl(.27,.32,.2,8); hubs.forEach(v=>{ const o=add(hg,grey,v.x,v.y,v.z,dome); o.quaternion.setFromUnitVectors(UP,v.clone().normalize()); });
    cc(.9,1.1,.5,white,0,DR-.1,0,dome,16); cc(.1,.14,1.6,greyD,0,DR+.35,0,dome,8); add(new THREE.SphereGeometry(.26,10,8),red,0,DR+2.0,0,dome);
  }
  // ---------- lattice antenna mast on the rear corner ----------
  { const g=group(-18.2,0,13.1), y0=H1, TOP=31, h=TOP-y0, w0=1.75, w1=.5, n=10, wd=y=>w0+(w1-w0)*(y-y0)/h;
    bb(4.4,.5,4.4,greyD,0,y0,0,g); const cs=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const pt=(i,y)=>V(cs[i%4][0]*wd(y),y,cs[i%4][1]*wd(y)), ys=Array.from({length:n+1},(_,i)=>y0+.4+(h-.4)*(1-Math.pow(1-i/n,1.35)));
    for(let i=0;i<4;i++){ rod(pt(i,y0+.3),pt(i,TOP),.15,white,g); bb(.7,.3,.7,mats.steel,cs[i][0]*w0,y0+.45,cs[i][1]*w0,g); }
    for(let k=0;k<n;k++) for(let i=0;i<4;i++){ const m=k%4>1?red:white; rod(pt(i,ys[k]),pt(i+1,ys[k+1]),.075,m,g,5); rod(pt(i+1,ys[k]),pt(i,ys[k+1]),.075,m,g,5); rod(pt(i,ys[k+1]),pt(i+1,ys[k+1]),.085,m,g,5); }
    const deck=(y,r)=>{ bb(r*2,.16,r*2,greyD,0,y,0,g); for(const s of [-1,1]) for(const v of [.5,1]){ bx(r*2,.06,.06,yellow,0,y+v,s*r,g,0); bx(.06,.06,r*2,yellow,s*r,y+v,0,g,0);} for(const a of [-1,0,1]) for(const b of [-1,0,1]) if(a||b) bb(.07,1,.07,yellow,a*r,y+.1,b*r,g,0); };
    deck(21.4,1.75); deck(27.4,1.4);
    for(const s of [-1,1]){ bb(2.6,.8,.2,team,0,24.0,s*1.0,g); bb(.2,.8,2.2,team,s*1.2,24.0,0,g); }
    // panel antennas and drum dishes
    for(let i=0;i<4;i++) for(const u of [-.55,.55]){ const a=group(0,28.2,0,g); a.rotation.y=i*PI/2; bb(.5,2.1,.22,white,u,-.1,1.55,a); bx(.1,.1,.5,mats.steel,u,.4,1.3,a); }
    for(const [a,y,r] of [[.8,22.6,1.0],[2.9,22.6,.85],[-1.2,22.6,.85]]){ const d=group(0,y,0,g); d.rotation.y=a; const o=add(C(r,r,.55,20),white,0,.2,1.75,d); o.rotation.x=PI/2; const c=add(C(r*.88,r*.88,.1,20),grey,0,.2,2.05,d); c.rotation.x=PI/2; bx(.25,.25,1.4,mats.steel,0,.2,1.0,d); }
    cc(.5,.6,.4,grey,0,TOP-.1,0,g); cc(.07,.13,1.9,white,0,TOP+.2,0,g,8); add(new THREE.SphereGeometry(.2,8,6),red,0,TOP+2.1,0,g);
    for(let i=0;i<34;i++){ const y=y0+.8+i*.33; bx(.5,.05,.06,greyD,0,y,-wd(y)-.12,g,0); } for(const s of [-1,1]) rod(V(s*.26,y0+.4,-w0-.12),V(s*.26,21.5,-wd(21.5)-.12),.04,greyD,g,5);
  }
  // ---------- row of exhaust stacks on the front wing ----------
  { const y0=H2; bb(3.4,1.5,13.4,whiteB,11.2,y0,-8.2); bb(3.6,.16,13.6,grey,11.2,y0+1.5,-8.2);
    for(let i=0;i<12;i++) bb(.1,1.1,.7,greyD,12.93,y0+.2,-14.2+i*1.09);
    for(let i=0;i<5;i++){ const g=group(11.2,y0+1.6,-13.5+i*2.65); const h=8.2;
      cc(1.05,1.2,.5,greyD,0,0,0,g,18); cc(.8,.86,h,white,0,.4,0,g,18); for(const y of [1.6,3.2,4.8]) cc(.9,.9,.14,grey,0,y,0,g,18); cc(.88,.88,1.1,team,0,5.7,0,g,18); cc(.95,.95,.2,grey,0,7.1,0,g,18); cc(.62,.95,1.0,grey,0,h+.4,0,g,18); cc(.64,.64,.7,charcoal,0,h+1.4,0,g,16);
      for(let k=0;k<11;k++) bx(.08,.05,.42,greyD,.95,.7+k*.45,0,g,0); for(const s of [-1,1]) bb(.07,5.2,.07,greyD,.95,.45,s*.22,g,0);
      if(i<4) for(const y of [2.6,6.95]) bx(.16,.16,1.3,mats.steel,0,y,1.32,g); }
    // twin ducts from the stack plenum down into the lab roof
    for(const z of [-13.6,-11.0]){ const f=.62; const d1=add(C(f,f,3.6,14),grey,8.6,y0+.85,z); d1.rotation.z=PI/2; add(G('elb',()=>new THREE.SphereGeometry(.66,14,10)),grey,6.8,y0+.85,z); cc(f,f,y0+.85-H1,grey,6.8,H1,z,undefined,14); for(let i=0;i<4;i++) cc(f+.09,f+.09,.14,whiteB,6.8,H1+.4+i*1.8,z,undefined,14); cc(.95,.95,.25,greyD,6.8,H1,z,undefined,14); }
  }
  // ---------- roof of the front wing: atom roundel, plant ----------
  { const y=H2+.08, cx=14.2, cz=8.4, r=5.0; add(C(r,r,.35,40),white,cx,y+.17,cz); add(C(r-.35,r-.35,.35,40),team,cx,y+.24,cz); const a=group(cx,y+.47,cz); a.rotation.x=-PI/2; const b=group(0,0,0,a); b.rotation.z=-PI/4; atom(b,4.1,white,white); }
  const fan=(x,y,z,w=2.2,d=2.2,n=1)=>{ bb(w,1.15,d*n,whiteB,x,y,z); bb(w+.1,.12,d*n+.1,grey,x,y+1.15,z); for(let i=0;i<n;i++){ const zz=z+(i-(n-1)/2)*d; cc(w*.38,w*.38,.2,charcoal,x,y+1.25,zz,undefined,18); bx(w*.74,.05,.09,grey,x,y+1.47,zz); bx(.09,.05,w*.74,grey,x,y+1.47,zz); bx(.06,.7,d*.7,greyD,x+w/2,y+.6,zz); bx(.06,.7,d*.7,greyD,x-w/2,y+.6,zz); } };
  const sky=(x,y,z,w,d)=>{ bb(w,.35,d,white,x,y,z); bb(w-.25,.12,d-.25,skyG,x,y+.32,z); bx(.09,.1,d-.2,white,x,y+.44,z); bx(w-.2,.1,.09,white,x,y+.45,z); };
  fan(17.2,H2,-12.6,2.4,2.4,2); fan(17.2,H2,-6.6,2.4,2.4,2); sky(15,H2,-3.0+.2,1.5,1.5); sky(17.5,H2,-2.6,2.2,1.5); sky(14.9,H2,1.2,1.9,1.5); sky(17.6,H2,1.2,1.9,1.5);
  // roof membrane seams and lightning rods
  for(let i=1;i<7;i++) bb(.07,.05,Z*2-1.1,roofD,XM+WL*i/7,H2+.065,0,undefined,0); for(let i=1;i<14;i++) bb(WL-1,.045,.07,roofD,WC,H2+.065,-Z+Z*2*i/14,undefined,0);
  for(let i=1;i<16;i++) bb(.07,.05,Z*2-1.1,roofD,X0+L1*i/16,H1+.065,0,undefined,0); for(let i=1;i<14;i++) bb(L1-1.1,.045,.07,roofD,(X0+XM)/2,H1+.065,-Z+Z*2*i/14,undefined,0);
  for(let i=0;i<6;i++) for(const s of [-1,1]){ if(s>0&&i<2) continue; cc(.03,.05,1.3,mats.steel,X0+1.5+i*5.2,H1+.9,s*(Z-.22),undefined,6); }
  for(let i=0;i<5;i++) for(const x of [XM+.22,X1-.22]) cc(.03,.05,1.3,mats.steel,x,H2+.9,-Z+1+i*7.35,undefined,6);
  // downpipes and wall lamps
  for(const s of [-1,1]) for(const x of [X0+.3,XM-.45,XM+.4,X1-.35]){ const h=x<XM?H1-1.2:H2-1.6; cc(.1,.1,h-P,grey,x,P,s*(Z+.1),undefined,8); for(let y=1.6;y<h;y+=2.4) bx(.34,.1,.3,greyD,x,y,s*(Z+.1)); bx(.45,.4,.45,greyD,x,h,s*(Z+.12)); }
  // lab roof corners around the dome
  fan(5.9,H1,12.9,2.6,2.4,1); fan(2.6,H1,13.4,2.4,2.4,1); fan(-17.8,H1,-13,2.4,2.4,1); fan(-17.8,H1,-10.2,2.4,2.4,1);
  for(const x of [-14.6,1.9]) sky(x,H1,-13.6,2.2,1.7); sky(4.4,H1,-13.4,1.7,1.7); sky(-14,H1,13.6,2,1.7);
  { const x=6.2; for(const z of [-6,0,6]){ } bb(3,1.9,3.4,white,6.9,H1,8.6); bb(3.2,.16,3.6,grey,6.9,H1+1.9,8.6); bb(.1,1.6,.9,charcoal,5.38,H1+.05,8.6); }
  for(let i=0;i<8;i++){ const a=i<4?-1:1; cc(.14,.14,.7,mats.steel,-19.6+(i%4)*.0+(i%4)*1.1*(a>0?0:1),H1,a>0?-7+(i%4)*2.6:-14.9,undefined,8); cc(.22,.22,.12,mats.steel,-19.6+(i%4)*1.1*(a>0?0:1),H1+.7,a>0?-7+(i%4)*2.6:-14.9,undefined,8); }
}});
