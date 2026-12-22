registerVehicle({ id:'home-spanish', name:'Spanish Revival House', nation:'United States', role:'Stucco home with barrel-tile roofs, arched loggia and bell tower', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, M, mats, team} = K;
  const stucco=paint(0xefe2c4), stucco2=paint(0xe2d0aa), stone=M(0xd8c49a), wood=M(0x5b3720), wood2=M(0x74492a), iron=M(0x1d1c1c),
    under=M(0x7d3a20), clay=M(0xb5562f), grass=paint(0x5c8f3c), paver=M(0xc58a62), paver2=M(0xb27650), cream=M(0xf5ecd6),
    glass=mats.glass, lamp=M(0xffdf9a), hole=M(0x2a1c14),
    TILE=[M(0xb4552f),M(0xa54826),M(0xbe6238),M(0x964023),M(0xb95e3c)];
  let sd=11; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0), GC={};
  const memo=(k,f)=>GC[k]||(GC[k]=f()), B=(w,h,d,b=0)=>memo('b'+[w,h,d,b].map(v=>v.toFixed(3)),()=>box(w,h,d,b));
  const ROT={'+X':Math.PI/2,'-X':-Math.PI/2,'+Z':0,'-Z':Math.PI};
  // wall frame: local +z points out of the wall, local x runs along it
  const on=(s,a,y,off)=>{ const g=s[1]=='X'?group(off,y,a):group(a,y,off); g.rotation.y=ROT[s]; return g; };
  const flip=s=>(s=='+X'||s=='-Z')?-1:1;
  // beam between two points
  const rod=(a,b,r,mat,seg=8,r2=r,p)=>{ const d=b.clone().sub(a), m=add(cyl(r2,r,d.length(),seg),mat,0,0,0,p); m.position.copy(a).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(UP,d.normalize()); return m; };

  // ---------- barrel tiles ----------
  const SP=.36, tg=(l)=>memo('t'+l.toFixed(2),()=>cyl(.125,.17,l,8));
  // O = eave corner, U = along the eave, H = horizontal uphill direction, fn(u) -> [d0,d1] horizontal run of that column
  function tiles(O,U,H,len,pitch,fn,matFn){
    const L=Math.hypot(1,pitch), S=H.clone().add(V(0,pitch,0)).normalize(), q=new THREE.Quaternion().setFromUnitVectors(UP,S);
    const n=Math.round(len/SP), st=len/n;
    for(let i=0;i<n;i++){ const u=(i+.5)*st, r=fn(u); if(!r||r[1]-r[0]<.12) continue;
      const run=r[1]-r[0], k=Math.max(1,Math.round(run*L/.8)), dl=run/k;
      for(let j=0;j<k;j++){ const d=r[0]+(j+.5)*dl, c=O.clone().addScaledVector(U,u).addScaledVector(H,d); c.y+=pitch*d+.035;
        const m=add(tg(dl*L+.06), matFn?matFn(d):TILE[(rnd()*5)|0], c.x,c.y,c.z); m.quaternion.copy(q); } }
  }
  function cap(a,b,mat,r=.2){ const n=Math.max(1,Math.round(a.distanceTo(b)/.5)); for(let i=0;i<n;i++) rod(a.clone().lerp(b,i/n),a.clone().lerp(b,(i+1.08)/n),r,mat||TILE[(rnd()*5)|0],8,r*.8); }
  const tails=(s,a0,a1,y,off,l=.42)=>{ const n=Math.round((a1-a0)/.62); for(let i=0;i<=n;i++){ const g=on(s,a0+(a1-a0)*i/n,y,off); add(B(.13,.17,l),wood,0,0,l/2-.02,g); } };

  // ---------- arches ----------
  const arch=(P,w,h,y0=0)=>{ const r=w/2; P.moveTo(-r,y0); P.lineTo(-r,h-r); P.absarc(0,h-r,r,Math.PI,0,true); P.lineTo(r,y0); P.lineTo(-r,y0); return P; };
  const exG=(s,d)=>new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:9});
  const archG=(w,h,d)=>memo('a'+[w,h,d],()=>exG(arch(new THREE.Shape(),w,h),d));
  const ringG=(w,h,t,d)=>memo('r'+[w,h,t,d],()=>{ const s=arch(new THREE.Shape(),w+2*t,h+t,-.001); s.holes.push(arch(new THREE.Path(),w,h,0)); return exG(s,d); });
  // arched window: base at local y=0
  function aWin(g,w,h,o={}){
    add(archG(w+.06,h+.03,.05),o.fill||glass,0,0,0,g); add(ringG(w,h,.16,.15),o.ring||stone,0,0,0,g); add(ringG(w-.12,h-.06,.06,.1),wood,0,0,0,g);
    const r=w/2, n=o.v||2; for(let i=1;i<n;i++){ const x=-r+w*i/n, t=h-r+Math.sqrt(Math.max(0,r*r-x*x)); add(B(.05,t,.09),wood,x,t/2,.045,g); }
    for(let y=.5;y<h-r+.05;y+=.5) add(B(w,.045,.08),wood,0,y,.045,g);
    if(o.door) add(archG(w+.3,h+.15,.12),o.ring||stone,0,0,-.115,g); else { add(B(w+.5,.12,.26,.02),stone,0,-.06,.13,g); add(B(.12,.16,.16),stone,-r,-.2,.08,g); add(B(.12,.16,.16),stone,r,-.2,.08,g); }
    add(B(.2,.3,.2,.02),stone,0,h+.1,.1,g);
  }
  // square window with shutters / iron grille
  function sWin(g,w,h,o={}){
    add(B(w,h,.06),glass,0,h/2,.03,g);
    for(const x of [-1,1]) add(B(.1,h+.2,.14),wood,x*(w/2+.05),h/2,.07,g);
    add(B(w+.5,.2,.18,.02),wood2,0,h+.1,.09,g); add(B(w+.4,.12,.26,.02),stone,0,-.06,.13,g);
    for(let i=1;i<(o.v||2);i++) add(B(.05,h,.1),wood,-w/2+w*i/(o.v||2),h/2,.05,g);
    for(let y=.45;y<h-.15;y+=.45) add(B(w,.045,.09),wood,0,y,.045,g);
    if(o.sh) for(const x of [-1,1]){ const c=x*(w/2+.34); add(B(.44,h,.09,.01),wood2,c,h/2,.045,g); for(let y=.18;y<h-.05;y+=.24) add(B(.34,.06,.05),wood,c,y,.1,g); }
    if(o.grille){ for(let x=-w/2;x<=w/2+.01;x+=w/6) add(B(.035,h+.1,.035),iron,x,h/2,.32,g); for(const y of [.1,h/2,h-.1]){ add(B(w+.05,.05,.05),iron,0,y,.32,g); for(const x of [-1,1]) add(B(.045,.045,.34),iron,x*w/2,y,.17,g); } }
  }
  function balcony(g,w,d,mat=iron){ // slab top at local y=0
    add(B(w,.14,d,.02),mat==iron?stone:wood,0,-.07,d/2,g);
    for(let x=-w/2+.2;x<=w/2-.19;x+=(w-.4)/Math.max(2,Math.round(w/1.2))) { add(B(.14,.18,d*.9),wood,x,-.22,d*.45,g); }
    for(const y of [.1,.95]){ add(B(w,.06,.06),mat,0,y,d-.05,g); for(const x of [-1,1]) add(B(.06,.06,d-.04),mat,x*(w/2-.03),y,d/2,g); }
    const n=Math.round(w/.2); for(let i=0;i<=n;i++) add(B(.035,.95,.035),mat,-w/2+.03+(w-.06)*i/n,.48,d-.05,g);
    for(let z=.2;z<d-.1;z+=.22) for(const x of [-1,1]) add(B(.035,.95,.035),mat,x*(w/2-.03),.48,z,g);
  }
  function lantern(g){ add(B(.14,.3,.05),iron,0,0,.025,g); add(B(.05,.05,.24),iron,0,.12,.14,g); add(B(.17,.26,.17),lamp,0,-.06,.25,g); add(cyl(.02,.16,.13,4),iron,0,.12,.25,g); add(B(.2,.04,.2),iron,0,-.2,.25,g); }
  // glazed tile frieze: team panels, cream borders and diamonds
  function band(s,a0,a1,y,off,h=.42,dia=true){ const w=a1-a0, g=on(s,(a0+a1)/2,y,off), n=Math.max(1,Math.round(w/1.05)), st=w/n;
    add(B(w,h+.16,.05),cream,0,0,.025,g);
    for(let i=0;i<n;i++){ const x=-w/2+(i+.5)*st; add(B(st-.07,h,.05),team,x,0,.06,g); if(dia){ const m=add(B(h*.36,h*.36,.04),cream,x,0,.1,g); m.rotation.z=Math.PI/4; } } }
  // wall panel with (z,y) outline, extruded between two x values
  function prismX(p,x0,x1,mat){ const m=add(exG(new THREE.Shape(p.map(([z,y])=>new THREE.Vector2(-z,y))),x1-x0),mat,x0,0,0); m.rotation.y=Math.PI/2; return m; }
  const pipes=(g,n,r=.1)=>{ for(let i=0;i<n;i++){ add(cyl(r,r,.1,10),clay,(i-(n-1)/2)*r*2.5,0,.05,g).rotation.x=Math.PI/2; add(cyl(r*.65,r*.65,.03,10),hole,(i-(n-1)/2)*r*2.5,0,.115,g).rotation.x=Math.PI/2; } };

  // ---------- pad ----------
  add(box(13.98,.12,19.98,.02),grass,0,.06,0);
  for(let i=0;i<3;i++) for(let j=0;j<6;j++) add(B(.5,.06,.62),(i+j)%2?paver:paver2,5.72+i*.52,.14,5.6+j*.64);
  for(let i=0;i<3;i++) for(let j=0;j<4;j++) add(B(.5,.06,.56),(i+j)%2?paver:paver2,5.72+i*.52,.14,2.53+j*.58);

  // ---------- main two-storey block with hipped roof, front wing ----------
  const E=7.2, P=.55, X0=-5.9, X1=2.6, ZA=-9.4, ZB=4.8, ex0=-6.4, ex1=3.1, ez0=-9.78, ez1=5.25, WZ1=-4.6, wz1=-4.15, WX=5.5;
  const half=(ex1-ex0)/2, rx=(ex0+ex1)/2, ry=E+P*half, wc=(ez0+wz1)/2, wh=(wz1-ez0)/2, wy=E+P*wh;
  add(box(X1-X0,E-.1,ZB-ZA,.02),stucco,(X0+X1)/2,E/2+.05,(ZA+ZB)/2);
  add(box(WX-X1+.4,E-.1,WZ1-ZA,.02),stucco,(WX+X1-.4)/2,E/2+.05,(ZA+WZ1)/2);
  add(box(X1-X0+.16,.6,ZB-ZA+.16,.03),stucco2,(X0+X1)/2,.38,(ZA+ZB)/2); add(box(WX-X1,.6,WZ1-ZA+.16,.03),stucco2,(WX+X1)/2+.08,.38,(ZA+WZ1)/2);
  add(box(ex1-ex0-.1,.14,ez1-ez0-.1,.02),wood,rx,E-.07,(ez0+ez1)/2); add(box(WX-ex1+.3,.14,wz1-ez0-.1,.02),wood,(WX+ex1-.3)/2,E-.07,wc);
  frustum([[ex0,ez0],[ex1,ez0],[ex1,ez1],[ex0,ez1]],[[rx,ez0+half],[rx,ez0+half],[rx,ez1-half],[rx,ez1-half]],E,ry,under);
  frustum([[0,ez0],[WX,ez0],[WX,wz1],[0,wz1]],[[0,wc],[WX,wc],[WX,wc],[0,wc]],E,wy,under);
  prismX([[ZA,E-.2],[WZ1,E-.2],[wz1,E],[wc,wy-.05],[ez0,E]],WX-.05,WX+.08,stucco);
  const wingH=z=>z>ez0&&z<wz1?Math.min(z-ez0,wz1-z):-1;       // run of the wing slope at z
  const X=V(1,0,0),Z=V(0,0,1),nX=V(-1,0,0),nZ=V(0,0,-1), LZ=ez1-ez0, hip=u=>Math.min(u,LZ-u,half);
  const TZ0=1.5, TZ1=5.3, TX0=1.3, TX1=5.1, tzc=3.4, txc=3.2;     // tower
  tiles(V(ex0,E,ez0),Z,X,LZ,P,u=>[-.06,hip(u)]);
  tiles(V(ex1,E,ez0),Z,nX,LZ,P,u=>{ const z=ez0+u, a=wingH(z); if(z<wc) return null; return [z>TZ0-.05&&z<TZ1+.05?ex1-TX0:a>0?a:-.06,hip(u)]; });
  const LX=WX+.3-ex0;
  tiles(V(ex0,E,ez0),X,Z,LX,P,u=>[-.06,u<half?u:Math.max(Math.min(ex1-(ex0+u),half),ex0+u>ex1-wh?wh:0)]);
  tiles(V(ex0,E,ez1),X,nZ,ex1-ex0,P,u=>ex0+u>TX0-.05?null:[-.06,Math.min(u,2*half-u)]);
  tiles(V(ex1-wh,E,wz1),X,nZ,WX+.3-(ex1-wh),P,u=>{ const x=ex1-wh+u; return [x<ex1?ex1-x:-.06,wh]; });
  cap(V(rx,ry+.08,ez0+half),V(rx,ry+.08,ez1-half),null,.24); cap(V(ex0,E+.08,ez0),V(rx,ry+.08,ez0+half)); cap(V(ex0,E+.08,ez1),V(rx,ry+.08,ez1-half));
  cap(V(TX0,E+P*(ex1-TX0)+.08,ez1-(ex1-TX0)),V(rx,ry+.08,ez1-half)); cap(V(ex1-wh,wy+.08,wc),V(rx,ry+.08,ez0+half));
  cap(V(WX+.32,wy+.1,wc),V(ex1-wh,wy+.1,wc),null,.22);
  cap(V(WX+.24,E+.05,ez0+.05),V(WX+.24,wy+.05,wc),null,.17); cap(V(WX+.24,E+.05,wz1-.05),V(WX+.24,wy+.05,wc),null,.17);
  tails('-X',ZA+.2,ZB-.2,E-.2,X0); tails('+X',WZ1+.7,TZ0-.3,E-.2,X1); tails('-Z',X0+.2,WX-.3,E-.2,ZA,.38); tails('+Z',X0+.2,TX0-.2,E-.2,ZB,.38);
  band('-X',ZA+.1,ZB-.1,E-.58,X0); band('-Z',X0+.1,WX-.1,E-.58,ZA); band('+Z',X0+.1,TX0-.05,E-.58,ZB); band('+X',WZ1+.06,TZ0-.06,E-.58,X1,.36,false);
  // wing front: focal window, balcony door, clay pipe vents
  band('+X',ZA+.1,WZ1-.1,3.62,WX,.34);
  aWin(on('+X',-7,.85,WX),2.5,2.45,{v:4}); 
  { const g=on('+X',-7,4.25,WX); aWin(g,1.5,2.45,{v:2,door:1}); balcony(g,3,.85); const a=on('+X',-7,wy-.62,WX+.08); pipes(a,3); const b=on('+X',-7,wy-.36,WX+.08); pipes(b,2); const c=on('+X',-7,wy-.88,WX+.08); pipes(c,4);
    for(const s of [-1,1]){ lantern(on('+X',-7+s*1.75,2.5,WX)); sWin(on('+X',-7+s*1.72,4.9,WX),.42,1.2,{v:1}); } }

  // ---------- loggia ----------
  { const z0=WZ1, z1=TZ0, w=z1-z0, n=3, st=w/n, fx=4.75;
    add(box(fx-X1+.35,.2,w,.02),paver,(fx+X1+.35)/2,.2,(z0+z1)/2); for(let i=0;i<9;i++) add(B(.3,.05,.58),i%2?paver2:clay,fx+.2,.31,z0+(i+.5)*w/9);
    const s=new THREE.Shape(); s.moveTo(-w/2,.2); s.lineTo(w/2,.2); s.lineTo(w/2,3.55); s.lineTo(-w/2,3.55); s.lineTo(-w/2,.2);
    for(let i=0;i<n;i++){ const c=(i-1)*st, r=.72, h=2.1, p=new THREE.Path(); p.moveTo(c-r,.32); p.lineTo(c-r,h); p.absarc(c,h,r,Math.PI,0,true); p.lineTo(c+r,.32); p.lineTo(c-r,.32); s.holes.push(p); }
    const m=add(exG(s,.4),stucco,fx-.2,0,(z0+z1)/2); m.rotation.y=Math.PI/2;
    for(let i=0;i<n;i++){ const c=(z0+z1)/2+(i-1)*st, g=on('+X',c,2.1,fx+.2); const t=new THREE.Shape(); t.absarc(0,0,.9,0,Math.PI,false); t.absarc(0,0,.72,Math.PI,0,true); add(memo('hood',()=>exG(t,.07)),stone,0,0,0,g); add(B(.2,.32,.14,.02),stone,0,.84,.07,g);
      const d=on('+X',c,.3,X1+.1); aWin(d,1.3,2.5,{door:1,v:2}); }
    for(let i=0;i<=n;i++){ const z=z0+i*st+(i==0?.2:i==n?-.2:0); add(cyl(.12,.14,1.6,10),cream,fx+.3,1.3,z); add(B(.36,.18,.36,.02),stone,fx+.3,.42,z); add(B(.36,.14,.4,.02),stone,fx+.3,2.12,z); add(cyl(.17,.12,.16,10),stone,fx+.3,1.98,z); }
    const hy=5.0, ly=3.55, xe=5.35, p=(hy-ly)/(xe-X1);
    extrude([[X1,ly-.05],[xe-.05,ly-.05],[X1,hy-.03]],w,under,(z0+z1)/2,undefined,0);
    add(B(.1,.16,w),wood,xe-.06,ly-.08,(z0+z1)/2); tails('+X',z0+.2,z1-.2,ly-.16,fx+.18,.36);
    tiles(V(xe,ly,z0),Z,nX,w,p,()=>[-.05,xe-X1]); add(B(.12,.16,w),stone,X1+.06,hy+.08,(z0+z1)/2);
    for(let i=0;i<n;i++) sWin(on('+X',(z0+z1)/2+(i-1)*st,5.32,X1),.85,.88,{sh:1}); }

  // ---------- garage wing: long cat-slide tile roof ----------
  { const z0=ZB, z1=9.4, ze=9.76, x0=X0, x1=5.3, hy=6.15, ly=3.55, p=(hy-ly)/(ze-z0);
    prismX([[z0-.1,.1],[z1,.1],[z1,ly+.02],[z0-.1,hy-.05]],x0,x1,stucco);
    prismX([[z0,hy-.02],[z0,hy-.3],[ze-.04,ly-.16],[ze-.04,ly-.02]],x0-.12,x1+.08,under);
    add(box(x1-x0+.16,.55,z1-z0+.08,.03),stucco2,(x0+x1)/2,.36,(z0+z1)/2+.04);
    add(B(x1-x0+.2,.18,.08),wood,(x0+x1)/2,ly-.1,ze-.05);
    tiles(V(x0-.3,ly,ze),X,nZ,x1-x0+.6,p,u=>x0-.3+u>TX0-.05&&x0-.3+u<TX1+.05?[-.05,ze-TZ1]:[-.05,ze-z0]);
    for(const x of [x0-.2,x1+.2]) cap(V(x,ly+.05,ze),V(x,hy+.08,z0),null,.18);
    add(B(TX0-x0,.18,.14),stone,(x0+TX0)/2,hy+.1,z0+.07);
    tails('+Z',x0+.15,x1-.15,ly-.14,z1,.4); band('+Z',x0+.08,x1-.08,3.02,z1,.4);
    const g=on('+X',7.35,.12,x1+.1), w=3.3, h=2.45; add(B(w+.5,h+.3,.14),wood,0,h/2+.15,-.065,g);        // carriage door
    add(B(w,h,.08),wood2,0,h/2,.04,g); for(let i=0;i<=11;i++) add(B(.05,h-.1,.05),wood,-w/2+w*i/11,h/2,.1,g); for(const y of [.14,1.55,h-.1]) add(B(w,.16,.07),wood,0,y,.11,g);
    for(let i=0;i<4;i++){ const a=group(-w/2+(i+.5)*w/4,1.66,.06,g); add(archG(.5,.6,.1),glass,0,0,0,a); add(ringG(.5,.6,.05,.13),iron,0,0,0,a); add(B(.04,.6,.12),iron,0,.3,.06,a); }
    for(const s of [-1,1]){ for(const y of [.5,1.35]) add(B(.8,.07,.05),iron,s*(w/2-.42),y,.16,g); add(B(.06,.3,.08),iron,s*.14,1.05,.17,g); add(B(.26,h+.05,.2,.02),stone,s*(w/2+.13),h/2,.1,g); }
    add(B(w+.7,.3,.26,.03),wood,0,h+.18,.13,g); band('+X',5.38,9.3,3.02,x1,.22,false); 
    pipes(on('+X',5.95,4.4,x1),3); pipes(on('+X',5.95,4.66,x1),2);
    for(const s of [-1.93,1.93]) lantern(on('+X',7.35+s,2.35,x1));
    for(const x of [-4.4,-1.7,1.0,3.7]) x==1.0?0:sWin(on('+Z',x,1.05,z1),1.15,1.35,{v:2,grille:1});
    { const d=on('+Z',1.0,.12,z1+.1); aWin(d,1.05,2.3,{door:1,fill:wood2,v:4}); add(B(1.5,.12,.4),stone,0,.03,.2,d); lantern(on('+Z',2.1,2.0,z1)); }
    sWin(on('-X',7.1,1.1,x0),1.5,1.3,{v:3,sh:1}); pipes(on('-X',5.9,4.4,x0),3); band('-X',5.0,9.3,3.02,x0,.3);
    for(const x of [-3.6,-.6]){ const k=1.9, y=hy-p*k; const s=group(x,y+.12,z0+k); s.rotation.x=Math.atan(p); add(B(1.1,.3,1.3,.02),wood,0,0,0,s); add(B(.9,.08,1.1),glass,0,.16,0,s); add(B(.05,.1,1.1),wood,0,.18,0,s); } }

  // ---------- bell tower ----------
  { const w=TX1-TX0, S=['+X','-X','+Z','-Z'], h=w/2, T=9.4, C=12.35;
    const face=(s,y,o=0)=>s=='+X'?on(s,tzc,y,txc+h+o):s=='-X'?on(s,tzc,y,txc-h-o):s=='+Z'?on(s,txc,y,tzc+h+o):on(s,txc,y,tzc-h-o);
    add(box(w,T,w,.03),stucco,txc,T/2+.05,tzc); add(box(w+.2,.75,w+.2,.04),stucco2,txc,.45,tzc);
    add(box(w+.36,.2,w+.36,.04),stone,txc,T+.02,tzc); add(box(w+.2,.12,w+.2,.03),stone,txc,T-.12,tzc); add(box(w+.16,.12,w+.16,.02),stone,txc,7.95,tzc);
    for(const s of S){ // belfry walls with open arches
      const q=new THREE.Shape(); q.moveTo(-h,T); q.lineTo(h,T); q.lineTo(h,C); q.lineTo(-h,C); q.lineTo(-h,T); const p=new THREE.Path(), r=.95; p.moveTo(-r,T+.12); p.lineTo(-r,T+1.5); p.absarc(0,T+1.5,r,Math.PI,0,true); p.lineTo(r,T+.12); p.lineTo(-r,T+.12); q.holes.push(p);
      add(memo('bel',()=>exG(q,.4)),stucco,0,0,-.4,face(s,0)); const g=face(s,T+.12); add(ringG(1.9,2.33,.18,.08),stone,0,0,0,g); add(B(.24,.36,.15,.02),stone,0,2.42,.07,g);
      for(const y of [.1,.85]) add(B(1.95,.06,.06),iron,0,y,-.12,g); for(let i=0;i<=9;i++) add(B(.04,.8,.04),iron,-.9+i*.2,.48,-.12,g);
      for(const x of [-1,1]){ add(B(.4,2.75,.07),stucco2,x*(h-.24),1.3,.03,g); add(B(.5,.14,.14,.02),stone,x*(h-.24),1.38,.07,g); }
      const c=s[1]=='X'?tzc:txc; s=='+Z'||s=='-Z'?band(s,txc-h+.06,txc+h-.06,8.62,tzc+(s=='+Z'?h:-h),.95):band(s,tzc-h+.06,tzc+h-.06,8.62,txc+(s=='+X'?h:-h),.95);
      add(B(w+.3,.16,.2,.02),stone,0,C-9.6,.08,g); for(let i=0;i<8;i++) add(B(.13,.18,.42),wood,-h+.15+i*(w-.3)/7,C-9.6+.12,.2,g); }
    add(B(w-.7,.06,w-.7),clay,txc,T+.12,tzc); add(B(w-.7,.06,.2),wood,txc,C-.1,tzc); add(B(.2,.2,w-.5),wood,txc,C-.3,tzc);
    const pr=[[0,.62],[.3,.6],[.36,.45],[.5,.12],[.62,0],[.55,0]].map(a=>new THREE.Vector2(a[0],a[1]*1.6)); add(new THREE.LatheGeometry(pr,14),M(0xc79a3c,{roughness:.5,side:THREE.DoubleSide}),txc,T+1.45,tzc); add(cyl(.06,.06,.5,6),iron,txc,T+2.6,tzc); add(cyl(.1,.1,.25,8),iron,txc,T+1.48,tzc); add(cyl(.03,.03,.95,6),iron,txc,T+1.95,tzc);
    const e=h+.48, py=C+.12, tp=.92, ap=py+e*tp; add(box(2*e-.1,.14,2*e-.1,.02),wood,txc,C+.05,tzc);
    frustum([[txc-e,tzc-e],[txc+e,tzc-e],[txc+e,tzc+e],[txc-e,tzc+e]],[[txc,tzc],[txc,tzc],[txc,tzc],[txc,tzc]],py,ap,under);
    const f=u=>[-.05,Math.min(u,2*e-u)], mt=d=>d>e*.36?team:TILE[(rnd()*5)|0];
    tiles(V(txc-e,py,tzc-e),Z,X,2*e,tp,f,mt); tiles(V(txc+e,py,tzc-e),Z,nX,2*e,tp,f,mt); tiles(V(txc-e,py,tzc-e),X,Z,2*e,tp,f,mt); tiles(V(txc-e,py,tzc+e),X,nZ,2*e,tp,f,mt);
    for(const a of [-1,1]) for(const b of [-1,1]) cap(V(txc+a*e,py+.08,tzc+b*e),V(txc,ap+.06,tzc),null,.16);
    add(cyl(.16,.28,.35,8),stone,txc,ap+.12,tzc); add(new THREE.SphereGeometry(.24,10,8),stone,txc,ap+.45,tzc); add(cyl(.02,.1,.6,8),stone,txc,ap+.9,tzc);
    // front door in the tower
    const d=face('+X',.4,.11); add(archG(2.6,3.25,.12),stone,0,0,-.115,d); add(B(2.6,.28,1.0,.02),stone,0,-.14,.45,d); add(B(3,.14,1.4,.02),stone,0,-.21,.6,d);
    add(ringG(2.0,2.95,.34,.1),team,0,0,0,d); add(ringG(1.62,2.76,.2,.2),stone,0,0,0,d); add(archG(1.66,2.78,.08),wood2,0,0,0,d);
    for(let i=1;i<6;i++){ const x=-.81+i*.27, y=1.95+Math.sqrt(.66-x*x); add(B(.04,y,.05),wood,x,y/2,.09,d); } for(const y of [.6,1.7]) for(const s of [-1,1]) add(B(.62,.08,.05),iron,s*.45,y,.12,d); for(const s of [-1,1]) add(B(.05,.28,.1),iron,s*.1,1.1,.14,d);
    add(B(.24,.34,.26,.02),stone,0,3.0,.13,d); for(const s of [-1,1]) lantern(on('+X',tzc+s*1.55,2.6,TX1));
    const u=face('+X',4.5); aWin(u,1.15,2.3,{door:1}); balcony(u,2.1,.7);
    aWin(face('+Z',6.35),.6,1.3,{v:1}); 
    aWin(face('-Z',5.75),.8,1.7);  }

  // ---------- rear: timber balcony and openings ----------
  { const g=on('-X',-2.3,3.95,X0); balcony(g,8.2,1.0,wood); for(let i=0;i<5;i++){ const x=-4+.05+i*1.99; add(B(.16,3.83,.16),wood,x,-2.0,.86,g); add(B(.13,2.7,.13),wood,x,1.45,.86-.05,g); add(B(.3,.12,.24),wood2,x,2.72,.8,g); add(B(.34,.14,.34),stone,x,-3.8,.84,g); }
    add(B(8.2,.16,.16),wood,0,2.86,.8,g); add(B(8.2,.16,.16),wood,0,-.32,.86,g);
    for(let i=0;i<3;i++){ const z=-2.3+(i-1)*2.6; aWin(on('-X',z,3.97,X0),1.25,2.3,{door:1}); aWin(on('-X',z,.13,X0-.1),1.6,2.6,{door:1,v:3}); lantern(on('-X',z+1.3,2.3,X0)); }
    for(const z of [-7.9,3.3]){ sWin(on('-X',z,4.5,X0),1.05,1.4,{sh:1}); sWin(on('-X',z,1.0,X0),1.2,1.5,{grille:1}); } }
  // -Z side and chimney
  for(const x of [-4.6,1.3,3.9]){ aWin(on('-Z',x,4.4,ZA),.95,1.75); sWin(on('-Z',x,1.0,ZA),1.15,1.5,{v:2,sh:1}); }
  { const x=-1.65, z=-9.35; add(box(1.7,4.2,1.1,.03),stucco,x,2.15,z); frustum([[x-.85,z-.55],[x+.85,z-.55],[x+.85,z+.55],[x-.85,z+.55]],[[x-.55,z-.42],[x+.55,z-.42],[x+.55,z+.45],[x-.55,z+.45]],4.24,5.1,clay);
    add(box(1.1,5.2,.85,.03),stucco,x,7.6,z+.02); add(box(1.35,.16,1.1,.02),stone,x,10.15,z+.02); add(B(1.18,.4,.93),team,x,9.6,z+.02);
    for(const a of [-1,0,1]) for(const b of [-1,1]) add(B(.18,.5,.18),stucco2,x+a*.45,10.45,z+.02+b*.32); add(B(1.0,.04,.75),hole,x,10.25,z+.02);
    frustum([[x-.7,z-.5],[x+.7,z-.5],[x+.7,z+.55],[x-.7,z+.55]],[[x-.7,z+.02],[x+.7,z+.02],[x+.7,z+.03],[x-.7,z+.03]],10.68,11.1,under);
    for(const b of [-1,1]) for(let i=0;i<4;i++) rod(V(x-.52+i*.35,10.7,z+.02+b*.55),V(x-.52+i*.35,11.12,z+.02),.13,TILE[i],8,.1); cap(V(x-.74,11.14,z+.02),V(x+.74,11.14,z+.02),null,.14); }
  // copper downpipes
  for(const [x,z] of [[X0-.08,ZB-.3],[X0-.08,ZA+.25],[X1+.08,WZ1+.2]]){ const y0=x>0?4.9:.15; add(cyl(.06,.06,E-.2-y0,8),wood2,x,(E-.2+y0)/2,z); for(let y=y0+.4;y<E-.4;y+=1.6) add(B(.17,.07,.17),iron,x,y,z); }
}});
