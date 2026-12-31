// Type 212A: small fuel-cell attack submarine. 1 unit = 1 m: 56 m long, 7 m hull, surfaced draught 6.0 m.
// Very smooth black hull, slim sail whose foot flows out into the casing, planes on the sail, X-shaped rudders, seven-blade skewed propeller, periscope and snorkel raised.
registerVehicle({ id:'de-type212a', nation:'Germany', name:'Type 212A', role:'Fuel-cell attack submarine', naval:true, draft:6.0,
build(K){
  const { THREE, root, add, cyl, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x171c20,S0), casing = paint(0x1b2024,S0), walk = M(0x24292d,S0), lid = M(0x252a2e,S0), rim = M(0x17191a,S0), seam = M(0x141618,S0), tileA = M(0x1f2529,S0), tileB = M(0x1a1c1e,S0), light = M(0x363c40,S0), slot = M(0x0b0c0d,S0), bottom = M(0x1c1d1f,S0), mark = M(0x70736e,S0), grey = M(0x565d62,S0), brass = M(0x6f5f3a,{flatShading:false,roughness:.5}), glass = M(0x30434c,{roughness:.3}), team = mats.team;
  const UB = new THREE.BoxGeometry(1,1,1), G = {}, memo = (k,f) => G[k] || (G[k] = f());
  const bx = (w,h,d,mat,x,y,z,p=root) => { const m = add(UB,mat,x,y,z,p); m.scale.set(w,h,d); return m; };
  const cy = (rt,rb,h,s,mat,x,y,z,p=root) => add(memo('c'+[rt,rb,h,s],()=>cyl(rt,rb,h,s)),mat,x,y,z,p);
  const ring = (x,y,z,r,w,mat,p=root) => { const m = add(memo('t'+r+'_'+w,()=>new THREE.RingGeometry(r-w,r+w,36)),mat,x,y,z,p); m.rotation.x = -PI/2; return m; };
  const surf = (rows,mat,p=root,flip=false) => { const n = rows[0].length, pos = [], uv = [], ix = []; rows.forEach(r => r.forEach(q => { pos.push(...q); uv.push(q[0]+q[2]*.7,q[1]); }));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a=i*n+j, b=a+n, c=b+1, d=a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return mat ? add(g,mat,0,0,0,p) : g; };
  const lathe = (pts,seg=20) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)),seg);
  // streamlined closed section: chord x0 (tail) .. x1 (nose), half thickness t
  const naca = u => 10*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4);
  const foil = (x0,x1,t,n=14) => { const up = []; for(let i=0;i<=n;i++){ const u = (1-Math.cos(i/n*PI))/2; up.push([x1-(x1-x0)*u,Math.max(0,t*naca(u))]); } return [...up,...up.slice(0,-1).reverse().map(q=>[q[0],-q[1]])]; };
  const vfin = (lv,mat,p=root) => { const r = lv.map(l => foil(l[1],l[2],l[3]).map(q=>[q[0],l[0],q[1]])), c = l => r[0].map(()=>[(l[1]+l[2])/2,l[0],0]); return surf([c(lv[0]),...r,c(lv[lv.length-1])],mat,p,false); };
  const hfin = (lv,mat,p=root,flip=false) => { const r = lv.map(l => foil(l[1],l[2],l[3]).map(q=>[q[0],q[1],l[0]])), c = l => r[0].map(()=>[(l[1]+l[2])/2,0,l[0]]); return surf([c(lv[0]),...r,c(lv[lv.length-1])],mat,p,flip); };
  const sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  let sd = 11; const rnd = () => (sd = sd*16807%2147483647)/2147483647;

  // ===== HULL: 56 m long, 7 m across, 7.4 m deep =====
  const CY = 3.5, W0 = 3.5, HU = 3.92, WL = 6.0, B0 = 14, BE = 27.75, S1 = -1.5, SE = -26.6, RT = .46, TR = .45;
  // round below, tall flat-shouldered casing above: every section runs from the crown (a = 0) to the keel (a = PI)
  const NN = 2.12, bu = x => Math.max(0,Math.min(1,(x-B0)/(BE-B0))), su = x => Math.max(0,Math.min(1,(S1-x)/(S1-SE)));
  const rise = x => -.10*sm(bu(x))+TR*sm(su(x)), ax = x => CY+rise(x);
  const Wd = x => x>B0 ? W0*Math.pow(1-bu(x)**2.2,.54) : W0-(W0-RT)*su(x)**1.62;
  const Hu = x => x>B0 ? (HU-rise(x))*Math.pow(1-bu(x)**2.3,.54) : HU-rise(x)-(HU-rise(x)-RT)*su(x)**1.55;
  const Hd = x => x>B0 ? CY*Math.pow(1-bu(x)**2.3,.54) : CY-(CY-RT)*su(x)**1.62;
  const P = (x,a,s,o=0) => { const c = Math.cos(a), q = Math.max(0,Math.sin(a)), e = c>0?2/NN:1; return [x, ax(x)+(c>0?(Hu(x)+o)*Math.pow(c,e):(Hd(x)+o)*c), s*(Wd(x)+o)*Math.pow(q,e)]; };
  const aOf = (x,y) => { const d = y-ax(x); return d>=0 ? Math.acos(Math.pow(Math.min(1,d/Hu(x)),NN/2)) : Math.acos(Math.max(-1,d/Hd(x))); };
  const topY = x => ax(x)+Hu(x), side = (x,y) => Math.abs(P(x,aOf(x,y),1)[2]), yAt = (x,z) => ax(x)+Hu(x)*Math.pow(Math.max(0,1-Math.pow(z/Wd(x),NN)),1/NN);
  const XS = []; for(let i=0;i<=24;i++) XS.push(SE+i*(S1-SE)/24); for(let i=1;i<=9;i++) XS.push(S1+(B0-S1)*i/9); for(let i=1;i<=28;i++) XS.push(B0+(BE-B0)*Math.sin(i/28*PI/2));
  const band = (y0,y1,mat,n) => { for(const s of [1,-1]) surf(XS.map(x=>{ const a0 = aOf(x,y1), a1 = aOf(x,y0); return Array.from({length:n+1},(_,j)=>P(x,a0+(a1-a0)*j/n,s)); }),mat,root,s>0); };
  band(-9,WL-.5,bottom,18); band(WL-.5,WL+.06,slot,2); band(WL+.06,99,hull,20);
  cy(RT,RT,.1,24,hull,SE,ax(SE),0).rotation.z = PI/2;
  // panel lying on the hull
  const skin = (x0,x1,a0,a1,o,mat,s,n=2,k=3) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n; return Array.from({length:k+1},(_,j)=>P(x,a0+(a1-a0)*j/k,s,o)); }),mat,root,s>0);
  // many small quads in one mesh
  const quads = (f,mat) => { const o = []; f((a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d)); const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(o,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(o.length/3*2),2)); g.computeVertexNormals(); return add(g,mat); };
  const hq = (put,x0,x1,a0,a1,s,o) => { const A = P(x0,a0,s,o), B1 = P(x1,a0,s,o), C = P(x1,a1,s,o), D = P(x0,a1,s,o); s>0 ? put(A,D,C,B1) : put(A,B1,C,D); };
  const HUMP = x => false, HA0 = x => 0, cw = x => 0, ct = x => 0, dy = topY, tilt = x => Math.atan(dy(x+.5)-dy(x-.5)), TX0 = -28, TX1 = 38.4;
  // almost seamless skin: a few long joints and frame joints, hardly darker than the paint
  const flank = M(0x282e32,S0);
  for(const s of [1,-1]){
    quads(put=>{ for(let x=-18;x<=22;x+=5) for(let j=0;j<8;j++) hq(put,x-.016,x+.016,j*.12,(j+1)*.12,s,.03); for(const a of [.34,.72]) for(let x=-20;x<23;x+=1) hq(put,x,x+1,a-.004,a+.004,s,.03); },seam);
    sd = s>0?19:71; quads(put=>{ for(let x=-18;x<22;x+=1.25) for(let j=0;j<8;j++) if(rnd()<.10) hq(put,x,x+1.25,j*.12,(j+1)*.12,s,.025); },tileA);
    // thin walkway strip each side of the crown, slim team stripe just above the waterline
    skin(14.6,23.6,.02,.17,.05,walk,s,14,2); skin(-15.5,1.0,.02,.17,.05,walk,s,14,2);
    surf(Array.from({length:45},(_,i)=>{ const x = -12.5+i*34/44; return [0,1,2].map(j=>P(x,aOf(x,6.56-j*.045),s,.07)); }),team,root,s>0);
    // flank sonar: three long low fairings a side, forward array on the shoulder
    for(const x of [6.2,-1.4,-9.0]) { skin(x-.10,x+7.3,.985,1.315,.055,seam,s,7,5); for(let i=0;i<4;i++) skin(x+.05+i*1.8,x+1.75+i*1.8,1.01,1.29,.14,flank,s,2,4); }
    skin(17.4,20.8,.70,.92,.05,seam,s,5,4); skin(17.5,20.7,.715,.905,.09,flank,s,5,4);
    // torpedo shutters, a few flush slots along the casing, sea chests, draught ticks
    for(const [x,a] of [[23.4,.98],[23.6,1.26],[23.6,1.54]]) { skin(x,x+1.9,a,a+.15,.045,seam,s,4,2); skin(x+.07,x+1.83,a+.016,a+.134,.065,hull,s,4,2); }
    for(let x=-15;x<22;x+=2.3) if(x<-1||x>14) skin(x,x+.75,.44,.462,.035,slot,s,1,1);
    for(const x of [15.5,-8]) for(let k=0;k<3;k++) bx(.5,.1,.32,slot,x+k*.8,.10+(CY-Hd(x)),s*.8);
    for(let k=0;k<3;k++) for(const x of [21.6,-15.5]) { const y = WL+.22+k*.26; if(y<topY(x)-.25) bx(.20,.08,.08,mark,x,y,s*(side(x,y)+.005)); }
  }
  const access = (x,r=.42) => { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(r+.4,r+.44,.12,24,walk,0,.05,0,g); cy(r,r+.06,.16,24,lid,0,.08,0,g); ring(0,.18,0,r+.27,.05,mark,g); bx(.5,.08,.09,light,0,.2,0,g); for(let i=0;i<4;i++) cy(.05,.05,.06,8,light,Math.cos(i*PI/2+.8)*(r+.13),.14,Math.sin(i*PI/2+.8)*(r+.13),g); };
  const bitts = (x,z) => { for(const s of [1,-1]){ const g = group(x,Math.max(yAt(x,z),HUMP(x)&&z<cw(x)-.6?ct(x):0),s*z); g.rotation.z = tilt(x); bx(.95,.12,.34,rim,0,.03,0,g); for(const q of [-.28,.28]){ cy(.1,.12,.3,12,light,q,.15,0,g); cy(.14,.14,.05,12,grey,q,.31,0,g); } } };
  const capst = x => { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(.23,.29,.34,14,rim,0,.15,0,g); cy(.29,.29,.05,14,light,0,.33,0,g); bx(.6,.1,.42,rim,1,.03,.3,g); };
  const cleat = (x,z) => { for(const s of [1,-1]){ const g = group(x,Math.max(yAt(x,z),HUMP(x)&&z<cw(x)-.6?ct(x):0),s*z); g.rotation.z = tilt(x); bx(.6,.07,.3,slot,0,.03,0,g); bx(.5,.09,.07,light,0,.06,0,g); } };
  access(17.2,.36); access(-4.6,.36); access(-11.8,.34);
  { const g = group(15.4,dy(15.4),0); g.rotation.z = tilt(15.4); bx(1.9,.06,.86,rim,0,.03,0,g); bx(1.76,.08,.74,lid,0,.05,0,g); for(const q of [-.6,0,.6]) bx(.07,.05,.78,light,q,.10,0,g); }
  bitts(20.9,.62); bitts(-2.9,.95); bitts(-14.6,.55); capst(19.6); capst(-13.4);
  for(const x of [18.6,-8.6]) cleat(x,.80);
  for(const x of [20.6,-3.7,-7.6]) { const g = group(x,dy(x),0); g.rotation.z = tilt(x); bx(.36,.06,.3,rim,0,.03,.24,g); bx(.08,.05,.24,light,0,.07,.24,g); }
  // intercept sonar dome on the bow, slim cable fairing down the after casing
  { const g = group(23.6,dy(23.6),0); g.rotation.z = tilt(23.6); cy(.27,.36,.10,20,rim,0,.03,0,g); add(memo('dm',()=>new THREE.SphereGeometry(.24,16,10)),casing,0,.09,0,g); }
  const XO = 2.3, YO = 7.42, KS = .74, KT = .80, FX = 3.5, TIP = 3.10, PRR = 1.75;
  // ===== SAIL: tall slim fin, raked face, long fillet at the foot. Local units: x from the trailing edge, y above the casing =====
  const X = v => XO+v*KS, Y = v => YO+v*KS, LV = [[-1.75,-7.2,22.4,3.75],[-1.05,-5.4,20.6,3.05],[-.45,-3.9,18.9,2.42],[.05,-2.8,17.5,1.96],[.5,-1.95,16.35,1.68],[1.0,-1.25,15.3,1.48],[1.7,-.6,14.35,1.33],[2.6,-.15,13.75,1.24],[4.5,.55,13.15,1.10],[5.3,.95,12.8,1.0],[5.7,1.4,12.35,.86],[5.92,2.0,11.6,.66]].map(l=>[Y(l[0]),X(l[1]),X(l[2]),l[3]*KS]);
  vfin(LV,hull); const ST = Y(5.92);
  const lev = y => { let i = 0; while(i<LV.length-2&&y>LV[i+1][0]) i++; const A = LV[i], C = LV[i+1], t = Math.max(0,Math.min(1,(y-A[0])/(C[0]-A[0]))); return A.map((v,k)=>v+(C[k]-v)*t); };
  const sz = (x,y) => { const l = lev(y); return l[3]*naca(Math.max(0,Math.min(1,(l[2]-x)/(l[2]-l[1])))); };
  const sp = (x0,x1,y0,y1,o,mat,s,n=1,k=1) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n; return Array.from({length:k+1},(_,j)=>{ const y = y0+(y1-y0)*j/k; return [x,y,s*(sz(x,y)+o)]; }); }),mat,root,s<0);
  // team cap on the roof, tile courses, single worn tiles
  vfin([[ST-.05,X(2.1),X(9.3),.6*KS],[ST+.09,X(2.2),X(9.2),.56*KS]],team);
  for(const v of [2.9,4.7]) { const y = Y(v), l = lev(y); vfin([[y,l[1]-.03,l[2]+.03,l[3]+.03],[y+.05,l[1]-.03,l[2]+.03,l[3]+.03]],seam); }
  for(const s of [1,-1]){
    for(const q of [2.6,5.2,10.2]) sp(X(q),X(q)+.03,Y(1.9),Y(5.35),.030,seam,s,1,6);
    sd = s>0?5:23; for(let i=0;i<8;i++) for(let j=0;j<3;j++){ const r = rnd(); if(r<.12) sp(X(1.6+i*1.2)+.05,X(2.8+i*1.2),Y(1.55+j*1.05)+.05,Y(2.6+j*1.05),.022,r<.15?tileA:tileB,s,2,2); }
    // bridge windows round the leading edge, door, ladder, vents, navigation lamp
    for(const [a,b] of [[12.52,12.25],[12.16,11.7],[11.6,11.05]]) sp(X(b),X(a),Y(4.95),Y(5.32),.05,glass,s,3,1);
    sp(X(6.3),X(7.15),Y(1.3),Y(3.2),.035,seam,s,1,3); sp(X(6.36),X(7.09),Y(1.37),Y(3.13),.05,hull,s,1,3); { const x = X(6.95), y = Y(2.3); bx(.06,.20,.07,light,x,y,s*(sz(x,y)+.08)); }
    for(let k=0;k<10;k++) { const x = X(3), y = Y(1.5+k*.38); bx(.32,.04,.08,light,x,y,s*(sz(x,y)+.04)); }
    for(const x of [4.0]) for(const y of [2.2,3.4]) { sp(X(x),X(x+.8),Y(y),Y(y+.24),.05,slot,s); for(const k of [.06,.13,.2]) sp(X(x),X(x+.8),Y(y+k)-.02,Y(y+k)+.02,.07,seam,s); }
    { const x = X(11.6), y = Y(4.35); bx(.2,.18,.2,grey,x,y,s*sz(x,y)); const x2 = X(1.35); bx(.14,.16,.16,grey,x2,Y(4.5),s*sz(x2,Y(4.5))); }
    // sail planes
    const px = X(9.0), py = Y(3.55), pz = s*1.05*KS, f = group(px,py,pz); f.name = 'plane_'+(s>0?1:2);
    hfin([[0,-1.5,1.4,.22],[s*2.0,-1.38,1.0,.19],[s*3.6,-1.28,.62,.15],[s*3.82,-1.1,.35,.07]].map(l=>l.map(v=>v*KS)),casing,f,s>0);
    bx(.05,.24*KS,2.7*KS,seam,-.62*KS,0,s*1.85*KS,f); cy(.46*KS,.46*KS,.16,20,seam,0,0,s*.16*KS,f).rotation.x = PI/2; for(const q of [1,2.1]) bx(2.3*KS,.02,.05,seam,-.13*KS,(.2-q*.012)*KS,s*q*KS,f); bx(1.3*KS,.05,.07,mark,-.2*KS,.145*KS,s*2.95*KS,f); }
  // open bridge at the front, mast wells, masts
  { const w = .5*KS; bx(1.2,.12,w*1.7,slot,X(10.2),ST+.03,0); bx(.05,.34,w*1.6,glass,X(10.2)+.62,ST+.17,0); for(const s of [1,-1]) bx(1.2,.24,.06,hull,X(10.2),ST+.12,s*w*.86); }
  for(const [v,r] of [[8.9,.24],[7.9,.3],[6.9,.22],[5.9,.28],[4.9,.2],[3.6,.26]]) { cy(r*KS,r*KS,.1,18,rim,X(v),ST+.1,0); cy(r*KS*.72,r*KS*.72,.14,18,light,X(v),ST+.1,0); }
  { const m1 = X(7.9), m2 = X(5.9), m3 = X(8.9), m4 = X(3.6), m5 = X(4.9);
    const g = group(m1,ST,0); g.name = 'mast_1'; cy(.17,.21,.5,14,rim,0,.2,0,g); cy(.085,.10,3.5,12,grey,0,1.95,0,g); cy(.14,.10,.5,14,light,0,3.75,0,g); bx(.07,.17,.16,glass,.125,3.82,0,g); cy(.05,.09,.16,12,light,0,4.07,0,g); for(const q of [1.1,2.2]) cy(.105,.105,.04,12,light,0,q,0,g);
    const h = group(m2,ST,0); h.name = 'mast_2'; cy(.2,.24,.5,14,rim,0,.2,0,h); cy(.12,.14,1.5,12,light,0,.9,0,h); const r = group(0,1.7,0,h); r.name = 'radar_1'; cy(.1,.12,.25,12,rim,0,0,0,r); bx(.15,.18,1.3,grey,0,.2,0,r);
    const e = group(m3,ST,0); e.name = 'mast_3'; cy(.15,.19,.4,14,rim,0,.18,0,e); cy(.08,.10,2.4,12,light,0,1.3,0,e); cy(.15,.15,.36,16,casing,0,2.6,0,e); cy(.16,.16,.05,16,grey,0,2.55,0,e);
    const n = group(m4,ST,0); n.name = 'mast_4'; vfin([[0,-.36,.36,.19],[2.35,-.34,.34,.17]],casing,n); vfin([[2.30,-.52,.46,.27],[2.75,-.60,.44,.30],[2.95,-.50,.36,.20]],rim,n); bx(.10,.24,.34,slot,-.52,2.60,0,n); for(const q of [.8,1.6]) vfin([[q,-.38,.38,.205],[q+.04,-.38,.38,.205]],light,n); cy(.03,.03,.5,8,grey,.18,3.1,0,n);
    const w = group(m5,ST,.12); w.name = 'mast_5'; cy(.02,.04,3,6,light,0,1.5,0,w); }

  // ===== TAIL: four planes set as an X, seven-blade skewed propeller =====
  const finX = SE+FX, FR = ax(finX);
  [[1,1,'rudder_1'],[1,-1,'rudder_2'],[-1,1,'sternplane_1'],[-1,-1,'sternplane_2']].forEach(([u,s,nm],i)=>{
    const mt = u>0?hull:casing, st = group(finX,FR,0); st.rotation.x = s*(u>0?PI/4:PI*3/4); vfin([[.3,-2.5*KT,3.1*KT,.5*KT],[1.5*KT,-2.2*KT,2.2*KT,.4*KT],[2*KT,-2.15*KT,1.9*KT,.37*KT]],mt,st);
    const g = group(0,2.04*KT,0,st); g.name = nm; vfin([[-.06*KT,-2.12*KT,1.85*KT,.36*KT],[2.2*KT,-1.9*KT,1.05*KT,.27*KT],[TIP-.18,-1.72*KT,.45*KT,.19*KT],[TIP,-1.5*KT,.1*KT,.08*KT]],mt,g); cy(.3*KT,.34*KT,.12,18,seam,0,0,0,g).scale.x = 1.6;
    bx(.05,TIP*.8,.5*KT,seam,-.75*KT,TIP*.46,0,g).scale.z = .44*KT; for(const q of [1,2.1,3.2]) if(q*KT<TIP-.3) vfin([[q*KT,-2.02*KT+q*.09,(1.47-.36*(q-1)+.05)*KT,(.325-.04*(q-1)+.02)*KT],[q*KT+.04,-2.02*KT+q*.09,(1.47-.36*(q-1)+.05)*KT,(.325-.04*(q-1)+.02)*KT]],seam,g);
    if(u>0){ vfin([[TIP-.5*KT,-1.78*KT,.62*KT,.235*KT],[TIP-.17,-1.72*KT,.5*KT,.21*KT],[TIP+.04,-1.5*KT,.14*KT,.1*KT]],team,g); for(const z of [1,-1]) for(let k=0;k<5;k++) bx(.22,.09,.06,mark,-.35*KT,(1.1+k*.36)*KT,z*.27*KT,g); } });
  const PY = ax(SE), pr = group(SE-.15,PY,0); pr.name = 'propeller_1'; add(memo('hb',()=>lathe([[0,-1.20],[.16,-1.0],[.35,-.45],[RT-.03,.15],[RT-.04,.40],[0,.40]].map(q=>[q[0],q[1]]))),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<7;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/7; add(memo('bl',()=>{ const rows = []; for(let i=0;i<=9;i++){ const u = i/9, r = .30+(PRR-.30)*u, c = (.5+.72*Math.sin(u*PI*.8)*(1-u*.35)-(u>.9?.48:0))*PRR/2.6, sk = 1.4*u*u*PRR/2.6, a = .95-.55*u; rows.push([[-c,-1],[0,-1],[c,1],[0,1],[-c,-1]].map(q=>{ const d = q[0]; return [d*Math.cos(a)+(d===0?q[1]*.06:0),r,sk+d*Math.sin(a)]; })); } return surf(rows,null); }),brass,0,0,0,b); }
}});
