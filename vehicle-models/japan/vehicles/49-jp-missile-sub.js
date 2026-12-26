registerVehicle({ id:'jp-missile-sub', nation:'Japan', name:'Enlarged Taigei class', role:'Missile submarine', naval:true, draft:10.2,
build(K){
  const { THREE, root, add, cyl, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x1f2224,S0), casing = paint(0x262a2c,S0), walk = M(0x1b1d1f,S0), lid = M(0x2f3437,S0), rim = M(0x17191a,S0), seam = M(0x15171a,S0), tileA = M(0x2a2e31,S0), tileB = M(0x1a1c1e,S0), light = M(0x43494c,S0), slot = M(0x0b0c0d,S0), bottom = M(0x4a2622,S0), mark = M(0xb4b4ac,S0), grey = M(0x788084,S0), brass = M(0x8a7440,{flatShading:false,roughness:.5}), glass = M(0x30434c,{roughness:.3}), team = mats.team;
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

  // ===== HULL: an enlarged Taigei, 112 m long, 11.4 m across =====
  const CY = 5.7, W0 = 5.7, HU = 6.9, WL = 10.2, B0 = 34, BE = 55.9, S1 = -14, SE = -54.2, RT = .72, TR = 1;
  // round below, tall flat-shouldered casing above: every section runs from the crown (a = 0) to the keel (a = PI)
  const NN = 2.35, bu = x => Math.max(0,Math.min(1,(x-B0)/(BE-B0))), su = x => Math.max(0,Math.min(1,(S1-x)/(S1-SE)));
  const rise = x => .55*sm(bu(x))+TR*sm(su(x)), ax = x => CY+rise(x);
  const Wd = x => x>B0 ? W0*Math.pow(1-bu(x)**2.5,.52) : W0-(W0-RT)*su(x)**1.75;
  const Hu = x => x>B0 ? (HU-rise(x))*Math.pow(1-bu(x)**2.9,.5) : HU-rise(x)-(HU-rise(x)-RT)*su(x)**1.5;
  const Hd = x => x>B0 ? CY*Math.pow(1-bu(x)**2.4,.52) : CY-(CY-RT)*su(x)**1.7;
  const P = (x,a,s,o=0) => { const c = Math.cos(a), q = Math.max(0,Math.sin(a)), e = c>0?2/NN:1; return [x, ax(x)+(c>0?(Hu(x)+o)*Math.pow(c,e):(Hd(x)+o)*c), s*(Wd(x)+o)*Math.pow(q,e)]; };
  const aOf = (x,y) => { const d = y-ax(x); return d>=0 ? Math.acos(Math.pow(Math.min(1,d/Hu(x)),NN/2)) : Math.acos(Math.max(-1,d/Hd(x))); };
  const topY = x => ax(x)+Hu(x), side = (x,y) => Math.abs(P(x,aOf(x,y),1)[2]), yAt = (x,z) => ax(x)+Hu(x)*Math.pow(Math.max(0,1-Math.pow(z/Wd(x),NN)),1/NN);
  const XS = []; for(let i=0;i<=24;i++) XS.push(SE+i*(S1-SE)/24); for(let i=1;i<=9;i++) XS.push(S1+(B0-S1)*i/9); for(let i=1;i<=28;i++) XS.push(B0+(BE-B0)*Math.sin(i/28*PI/2));
  const band = (y0,y1,mat,n) => { for(const s of [1,-1]) surf(XS.map(x=>{ const a0 = aOf(x,y1), a1 = aOf(x,y0); return Array.from({length:n+1},(_,j)=>P(x,a0+(a1-a0)*j/n,s)); }),mat,root,s>0); };
  band(-9,WL-.5,bottom,18); band(WL-.5,WL+.12,slot,2); band(WL+.12,99,hull,16);
  cy(RT,RT,.1,24,hull,SE,ax(SE),0).rotation.z = PI/2;
  // panel lying on the hull
  const skin = (x0,x1,a0,a1,o,mat,s,n=2,k=3) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n; return Array.from({length:k+1},(_,j)=>P(x,a0+(a1-a0)*j/k,s,o)); }),mat,root,s>0);
  // many small quads in one mesh
  const quads = (f,mat) => { const o = []; f((a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d)); const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(o,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(o.length/3*2),2)); g.computeVertexNormals(); return add(g,mat); };
  const hq = (put,x0,x1,a0,a1,s,o) => { const A = P(x0,a0,s,o), B1 = P(x1,a0,s,o), C = P(x1,a1,s,o), D = P(x0,a1,s,o); s>0 ? put(A,D,C,B1) : put(A,B1,C,D); };

  // ===== LAUNCH CASING: broad flat back abaft the sail, faired away to nothing aft =====
  const HF = 25, HA = -36, en = x => sm((HF-x)/7)*sm((x-HA)/19), dy = x => HUMP(x) ? Math.max(ct(x),topY(x)) : topY(x), tilt = x => Math.atan(dy(x+.5)-dy(x-.5));
  const ct = x => topY(x)-.12+1.05*en(x), cb = x => .9+3.35*Math.sqrt(en(x)), cw = x => cb(x)-.8*en(x)-.1, foot = x => yAt(x,cb(x))-.12, HUMP = x => x>HA&&x<HF, HA0 = x => aOf(x,foot(x)+.12);
  const CX = []; for(let x=HA;x<=HF+.01;x+=1.6) CX.push(Math.min(x,HF)); CX.push(HF);
  const sect = (x,s) => { const b = cb(x), w = cw(x), t = ct(x), h = foot(x), d = (t-h)*.42; return [[x,h,s*b],[x,h+(t-h)*.4,s*(b*.45+w*.55)],[x,t-d*.6,s*(w-.05)],[x,t-d*.22,s*(w-.22)],[x,t-.02,s*(w-.55)],[x,t,0]]; };
  for(const s of [1,-1]) surf(CX.map(x=>sect(x,s)),casing,root,s<0);
  const zs = (x,y) => { if(!HUMP(x)) return 0; const p = sect(x,1); for(let i=0;i<5;i++) if(y<=p[i+1][1]) return y<p[0][1] ? 0 : p[i][2]+(p[i+1][2]-p[i][2])*Math.max(0,(y-p[i][1])/(p[i+1][1]-p[i][1])); return 0; };
  const zo = (x,y) => Math.max(zs(x,y),side(x,y));
  const onSide = (x0,x1,f0,f1,o,mat,s,n=1,k=2) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n, a = f0(x), b = f1(x); return Array.from({length:k+1},(_,j)=>{ const y = a+(b-a)*j/k; return [x,y,s*(zo(x,y)+o)]; }); }),mat,root,s<0);
  const TX0 = -40, TX1 = 51.6;
  // rubber tiles: a grid of joints with single tiles worn lighter or replaced darker
  const DX = 1.3, DA = .118, NA = 9, free = (x,a) => HUMP(x) && a<HA0(x);
  for(const s of [1,-1]){
    quads(put=>{ for(let x=TX0;x<=TX1;x+=DX) for(let j=0;j<NA;j++) if(!free(x,(j+.5)*DA)) hq(put,x-.025,x+.025,j*DA,(j+1)*DA,s,.045); for(let j=1;j<=NA;j++) for(let x=TX0;x<TX1;x+=DX) if(!free(x+DX/2,j*DA)) hq(put,x,x+DX,j*DA-.005,j*DA+.005,s,.045); },seam);
    for(const [m,p0,p1] of [[tileA,0,.13],[tileB,.13,.27]]) { sd = s>0?19:71; quads(put=>{ for(let x=TX0;x<TX1;x+=DX) for(let j=0;j<NA;j++){ const r = rnd(); if(r>=p0&&r<p1&&!free(x+DX/2,(j+.5)*DA)) hq(put,x,x+DX,j*DA,(j+1)*DA,s,.03); } },m); }
  }

  for(const s of [1,-1]){
    surf(CX.filter(x=>x>-32&&x<14).map(x=>[[x,ct(x)+.05,s*Math.max(.3,cw(x)-.6)],[x,ct(x)+.06,0]]),walk,root,s<0);
    skin(32,49,0,.16,.06,walk,s,14,2); skin(32,49,.16,.166,.07,light,s,14,1); skin(-44,-36.5,0,.15,.06,walk,s,6,2);
    onSide(-26,41,()=>11.3,()=>11.6,.1,team,s,72,3);
    // casing joints, worn tiles, flood slots along the foot
    for(let x=-26;x<15;x+=2.6) onSide(x,x+.05,q=>foot(q)+.15,q=>ct(q)-.45,.04,seam,s,1,5); for(const y of [12.25,12.9]) onSide(-17,17,()=>y,()=>y+.05,.04,seam,s,20,1);
    sd = s>0?9:37; for(let x=-26;x<15;x+=1.3) for(const [y0,y1] of [[11.74,12.25],[12.3,12.9]]) { const r = rnd(); if(r<.3&&ct(x)>y1+.45&&ct(x+1.3)>y1+.45) onSide(x+.05,x+1.3,()=>y0,()=>y1,.025,r<.14?tileA:tileB,s); }
    for(let x=-19;x<16;x+=1.7) onSide(x,x+.9,q=>Math.max(foot(q)+.14,10.98),q=>Math.max(foot(q)+.14,10.98)+.2,.06,slot,s);
    for(let x=27;x<46;x+=1.7) skin(x,x+.75,.42,.45,.055,slot,s,1,1); for(let x=-44;x<-36;x+=1.7) skin(x,x+.75,.4,.44,.055,slot,s,1,1);
    for(const [x,w,n] of [[20,11,5],[5,11,5],[-10,11,5]]) { skin(x,x+w,1.42,1.76,.1,seam,s,4,4); for(let i=0;i<n;i++) skin(x+.12+i*(w-.1)/n,x+(i+1)*(w-.1)/n,1.45,1.73,.14,tileB,s,1,3); }
    for(const [x,a] of [[47.6,.98],[48,1.28],[48,1.58]]) { skin(x,x+2.9,a,a+.15,.06,seam,s,4,2); skin(x+.12,x+2.78,a+.02,a+.13,.085,hull,s,4,2); }
    for(let k=0;k<5;k++) for(const x of [45,-34.5]) { const y = WL+.3+k*.36; if(y<topY(x)-.35) bx(.3,.13,.1,mark,x,y,s*(side(x,y)+.01)); }
    for(const x of [34,-20]) for(let k=0;k<3;k++) bx(.8,.12,.5,slot,x+k*1.2,.18+(CY-Hd(x)),s*1.2);
    for(const x of [41,30]) skin(x,x+1.2,.5,.61,.06,rim,s,2,2);
    skin(51.6,52.7,0,.6,.1,team,s,3,5); surf([-15.6,-14.7].map(x=>[[x,ct(x)+.12,s*(cw(x)-.62)],[x,ct(x)+.13,0]]),team,root,s<0);
  }

  // ===== 12 LAUNCH HATCHES in two rows of six, all shut =====
  const X0 = 8.8, DH = 3.7, T0 = ct(0); let hn = 0;
  for(let i=0;i<6;i++){ const x = X0-i*DH; bx(.07,.06,5.3,seam,x+DH/2,T0+.06,0);
    for(const s of [1,-1]){ const z = s*1.36; hn++; cy(1.25,1.29,.14,32,rim,x,T0+.07,z);
      const h = group(x,T0+.13,s*2.5); h.name = 'hatch_'+hn; add(memo('lid',()=>lathe([[1.13,0],[1.13,.09],[.99,.14],[0,.18]],32)),(hn*7)%5===0?casing:lid,0,.03,-s*1.14,h); cy(1.09,1.09,.04,32,rim,0,.05,-s*1.14,h); bx(.66,.13,.34,rim,0,.04,0,h); for(const q of [-.2,.2]) bx(.09,.08,.86,light,q,.19,-s*.4,h); cy(.12,.12,.05,14,rim,0,.21,-s*1.14,h);
      for(const q of [-1,1]) cy(.07,.07,.06,10,light,x+q*1.4,T0+.08,s*2.3); } }
  bx(6*DH,.05,.06,seam,X0-2.5*DH,T0+.08,0); for(const s of [1,-1]) bx(24.4,.06,.07,light,-.5,T0+.09,s*2.72);
  const access = (x,r=.42) => { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(r+.4,r+.44,.12,24,walk,0,.05,0,g); cy(r,r+.06,.16,24,lid,0,.08,0,g); ring(0,.18,0,r+.27,.05,mark,g); bx(.5,.08,.09,light,0,.2,0,g); for(let i=0;i<4;i++) cy(.05,.05,.06,8,light,Math.cos(i*PI/2+.8)*(r+.13),.14,Math.sin(i*PI/2+.8)*(r+.13),g); };
  const bitts = (x,z) => { for(const s of [1,-1]){ const g = group(x,Math.max(yAt(x,z),HUMP(x)&&z<cw(x)-.6?ct(x):0),s*z); g.rotation.z = tilt(x); bx(.95,.12,.34,rim,0,.03,0,g); for(const q of [-.28,.28]){ cy(.1,.12,.3,12,light,q,.15,0,g); cy(.14,.14,.05,12,grey,q,.31,0,g); } } };
  const capst = x => { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(.23,.29,.34,14,rim,0,.15,0,g); cy(.29,.29,.05,14,light,0,.33,0,g); bx(.6,.1,.42,rim,1,.03,.3,g); };
  const cleat = (x,z) => { for(const s of [1,-1]){ const g = group(x,Math.max(yAt(x,z),HUMP(x)&&z<cw(x)-.6?ct(x):0),s*z); g.rotation.z = tilt(x); bx(.6,.07,.3,slot,0,.03,0,g); bx(.5,.09,.07,light,0,.06,0,g); } };
  access(-13); access(-25.5,.38); access(38); access(45.6,.38); access(-40.5,.36);
  { const g = group(34,dy(34),0); g.rotation.z = tilt(34); bx(3,.12,1.15,rim,0,.04,0,g); bx(2.8,.12,1,lid,0,.07,0,g); for(const q of [-1,0,1]) bx(.1,.06,1.04,light,q,.14,0,g); }
  bitts(49.4,1.05); bitts(42.4,1.35); bitts(32,1.4); bitts(-18,1.6); bitts(-28.4,.95); bitts(-38,.95); capst(44); capst(40.2); capst(-29.8);
  for(const x of [47.4,36.4,-21,-34.6]) cleat(x,1.05);
  for(const x of [47,36.2,31.2,12.2,-19.8,-23,-32.6,-43]) { const g = group(x,dy(x),0); g.rotation.z = tilt(x); bx(.5,.08,.4,rim,0,.03,.3,g); bx(.1,.06,.34,light,0,.08,.3,g); }
  { const g = group(50.4,dy(50.4),0); g.rotation.z = tilt(50.4); cy(.34,.4,.1,18,rim,0,.03,0,g); add(memo('dm',()=>new THREE.SphereGeometry(.3,16,10)),casing,0,.08,0,g); }
  const XO = 14.4, YO = 12.9, KS = 1.14, KT = 1.2, FX = 5.6, TIP = 5.35, PRR = 2.75;
  // ===== SAIL: tall slim fin, raked face, long fillet at the foot. Local units: x from the trailing edge, y above the casing =====
  const X = v => XO+v*KS, Y = v => YO+v*KS, LV = [[-.75,-2.1,18.4,1.95],[-.1,-1.7,17.1,1.62],[.3,-1.1,15.6,1.38],[.9,-.6,14.4,1.24],[1.7,-.2,13.6,1.14],[4.7,.55,12.95,1.03],[5.4,.85,12.55,.95],[5.78,1.3,12,.8],[5.92,1.8,11.3,.62]].map(l=>[Y(l[0]),X(l[1]),X(l[2]),l[3]*KS]);
  vfin(LV,hull); const ST = Y(5.92);
  const lev = y => { let i = 0; while(i<LV.length-2&&y>LV[i+1][0]) i++; const A = LV[i], C = LV[i+1], t = Math.max(0,Math.min(1,(y-A[0])/(C[0]-A[0]))); return A.map((v,k)=>v+(C[k]-v)*t); };
  const sz = (x,y) => { const l = lev(y); return l[3]*naca(Math.max(0,Math.min(1,(l[2]-x)/(l[2]-l[1])))); };
  const sp = (x0,x1,y0,y1,o,mat,s,n=1,k=1) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n; return Array.from({length:k+1},(_,j)=>{ const y = y0+(y1-y0)*j/k; return [x,y,s*(sz(x,y)+o)]; }); }),mat,root,s<0);
  // team cap on the roof, tile courses, single worn tiles
  vfin([[ST-.05,X(2.1),X(9.3),.6*KS],[ST+.09,X(2.2),X(9.2),.56*KS]],team);
  for(const v of [1.55,2.6,3.65,4.7]) { const y = Y(v), l = lev(y); vfin([[y,l[1]-.03,l[2]+.03,l[3]+.03],[y+.05,l[1]-.03,l[2]+.03,l[3]+.03]],seam); }
  for(const s of [1,-1]){
    for(let i=0;i<9;i++) sp(X(1.6+i*1.2),X(1.6+i*1.2)+.05,Y(.95),Y(5.35),.035,seam,s,1,6);
    sd = s>0?5:23; for(let i=0;i<8;i++) for(let j=0;j<3;j++){ const r = rnd(); if(r<.34) sp(X(1.6+i*1.2)+.05,X(2.8+i*1.2),Y(1.55+j*1.05)+.05,Y(2.6+j*1.05),.022,r<.15?tileA:tileB,s,2,2); }
    // bridge windows round the leading edge, door, ladder, vents, navigation lamp
    for(const [a,b] of [[12.52,12.25],[12.16,11.7],[11.6,11.05]]) sp(X(b),X(a),Y(4.95),Y(5.32),.05,glass,s,3,1);
    sp(X(8.3),X(9.15),Y(1.1),Y(2.75),.05,seam,s,1,3); sp(X(8.36),X(9.09),Y(1.16),Y(2.69),.075,hull,s,1,3); { const x = X(8.95), y = Y(1.95); bx(.08,.24,.08,light,x,y,s*(sz(x,y)+.08)); }
    for(let k=0;k<10;k++) { const x = X(3), y = Y(.7+k*.48); bx(.4,.05,.12,light,x,y,s*(sz(x,y)+.04)); }
    for(const x of [4.4,5.7]) for(const y of [1.85,2.95]) { sp(X(x),X(x+.8),Y(y),Y(y+.24),.05,slot,s); for(const k of [.06,.13,.2]) sp(X(x),X(x+.8),Y(y+k)-.02,Y(y+k)+.02,.07,seam,s); }
    { const x = X(11.6), y = Y(4.35); bx(.2,.18,.2,grey,x,y,s*sz(x,y)); const x2 = X(1.35); bx(.14,.16,.16,grey,x2,Y(4.5),s*sz(x2,Y(4.5))); }
    // sail planes
    const px = X(8.1), py = Y(3.35), pz = s*.95*KS, f = group(px,py,pz); f.name = 'plane_'+(s>0?1:2);
    hfin([[0,-1.5,1.4,.22],[s*1.9,-1.38,1.1,.19],[s*3.3,-1.28,.82,.15],[s*3.5,-1.1,.55,.07]].map(l=>l.map(v=>v*KS)),casing,f,s>0);
    bx(.05,.24*KS,2.7*KS,seam,-.62*KS,0,s*1.85*KS,f); cy(.46*KS,.46*KS,.16,20,seam,0,0,s*.16*KS,f).rotation.x = PI/2; for(const q of [1,2.1]) bx(2.3*KS,.02,.05,seam,-.13*KS,(.2-q*.012)*KS,s*q*KS,f); bx(1.3*KS,.05,.07,mark,-.2*KS,.145*KS,s*2.95*KS,f); }
  // open bridge at the front, mast wells, masts
  { const w = .5*KS; bx(1.2,.12,w*1.7,slot,X(10.2),ST+.03,0); bx(.05,.34,w*1.6,glass,X(10.2)+.62,ST+.17,0); for(const s of [1,-1]) bx(1.2,.24,.06,hull,X(10.2),ST+.12,s*w*.86); }
  for(const [v,r] of [[8.9,.24],[7.9,.3],[6.9,.22],[5.9,.28],[4.9,.2],[3.6,.26]]) { cy(r*KS,r*KS,.1,18,rim,X(v),ST+.1,0); cy(r*KS*.72,r*KS*.72,.14,18,light,X(v),ST+.1,0); }
  { const m1 = X(7.9), m2 = X(5.9), m3 = X(8.9), m4 = X(3.6), m5 = X(4.9);
    const g = group(m1,ST,0); g.name = 'mast_1'; cy(.17,.21,.5,14,rim,0,.2,0,g); cy(.1,.12,2.7,12,grey,0,1.55,0,g); cy(.17,.13,.5,14,light,0,3.1,0,g); bx(.08,.18,.18,glass,.15,3.15,0,g); cy(.06,.1,.16,12,light,0,3.42,0,g);
    const h = group(m2,ST,0); h.name = 'mast_2'; cy(.2,.24,.5,14,rim,0,.2,0,h); cy(.12,.14,1.5,12,light,0,.9,0,h); const r = group(0,1.7,0,h); r.name = 'radar_1'; cy(.1,.12,.25,12,rim,0,0,0,r); bx(.15,.18,1.3,grey,0,.2,0,r);
    const e = group(m3,ST,0); e.name = 'mast_3'; cy(.15,.19,.4,14,rim,0,.18,0,e); cy(.09,.11,1.8,12,light,0,1.05,0,e); cy(.18,.18,.42,16,casing,0,2.1,0,e); cy(.19,.19,.05,16,grey,0,2.05,0,e);
    const n = group(m4,ST,0); n.name = 'mast_4'; cy(.24,.26,1.3,16,casing,0,.62,0,n); cy(.3,.24,.3,16,rim,0,1.35,0,n); bx(.5,.2,.36,slot,-.06,1.5,0,n);
    const w = group(m5,ST,.12); w.name = 'mast_5'; cy(.02,.04,3,6,light,0,1.5,0,w); }

  // ===== TAIL: four planes set as an X, seven-blade skewed propeller =====
  const finX = SE+FX, FR = ax(finX);
  [[1,1,'rudder_1'],[1,-1,'rudder_2'],[-1,1,'sternplane_1'],[-1,-1,'sternplane_2']].forEach(([u,s,nm],i)=>{
    const mt = u>0?hull:bottom, st = group(finX,FR,0); st.rotation.x = s*(u>0?PI/4:PI*3/4); vfin([[.3,-2.5*KT,3.1*KT,.5*KT],[1.5*KT,-2.2*KT,2.2*KT,.4*KT],[2*KT,-2.15*KT,1.9*KT,.37*KT]],mt,st);
    const g = group(0,2.04*KT,0,st); g.name = nm; vfin([[-.06*KT,-2.12*KT,1.85*KT,.36*KT],[2.2*KT,-1.9*KT,1.05*KT,.27*KT],[TIP-.18,-1.72*KT,.45*KT,.19*KT],[TIP,-1.5*KT,.1*KT,.08*KT]],mt,g); cy(.3*KT,.34*KT,.12,18,seam,0,0,0,g).scale.x = 1.6;
    bx(.05,TIP*.8,.5*KT,seam,-.75*KT,TIP*.46,0,g).scale.z = .44*KT; for(const q of [1,2.1,3.2]) if(q*KT<TIP-.3) vfin([[q*KT,-2.02*KT+q*.09,(1.47-.36*(q-1)+.05)*KT,(.325-.04*(q-1)+.02)*KT],[q*KT+.04,-2.02*KT+q*.09,(1.47-.36*(q-1)+.05)*KT,(.325-.04*(q-1)+.02)*KT]],seam,g);
    if(u>0){ vfin([[TIP-.5*KT,-1.78*KT,.62*KT,.235*KT],[TIP-.17,-1.72*KT,.5*KT,.21*KT],[TIP+.04,-1.5*KT,.14*KT,.1*KT]],team,g); for(const z of [1,-1]) for(let k=0;k<5;k++) bx(.22,.09,.06,mark,-.35*KT,(1.1+k*.36)*KT,z*.27*KT,g); } });
  // towed-array tube on the port quarter
  { const g = group(finX,FR,0); g.rotation.x = -PI*.13; const y = Math.max(Hu(finX+2),1)*.98; const c = cy(.12,.12,5.4,12,casing,.2,y+.02,0,g); c.rotation.z = PI/2; const m = cy(.2,.12,.7,12,rim,-2.7,y+.02,0,g); m.rotation.z = PI/2; for(const q of [-1.6,0,1.8]) bx(.3,1.4,.12,casing,q,y-.68,0,g); }
  const PY = ax(SE), pr = group(SE-.2,PY,0); pr.name = 'propeller_1'; add(memo('hb',()=>lathe([[0,-1.55],[.22,-1.3],[.48,-.6],[RT-.03,.2],[RT-.04,.55],[0,.55]].map(q=>[q[0],q[1]]))),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<7;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/7; add(memo('bl',()=>{ const rows = []; for(let i=0;i<=9;i++){ const u = i/9, r = .42+(PRR-.42)*u, c = (.5+.72*Math.sin(u*PI*.8)*(1-u*.35)-(u>.9?.48:0))*PRR/2.6, sk = 1.4*u*u*PRR/2.6, a = .95-.55*u; rows.push([[-c,-1],[0,-1],[c,1],[0,1],[-c,-1]].map(q=>{ const d = q[0]; return [d*Math.cos(a)+(d===0?q[1]*.06:0),r,sk+d*Math.sin(a)]; })); } return surf(rows,null); }),brass,0,0,0,b); }
}});
