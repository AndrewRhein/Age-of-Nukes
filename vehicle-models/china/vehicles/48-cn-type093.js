registerVehicle({ id:'cn-type093', nation:'China', name:'Type 093B (Shang class)', role:'Nuclear attack submarine', naval:true, draft:8.1,
build(K){
  const { THREE, root, add, cyl, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x1f2325,S0), casing = paint(0x24282b,S0), walk = M(0x1e2123,S0), lid = M(0x2d3134,S0), rim = M(0x181b1c,S0), seam = M(0x1b1e20,S0), light = M(0x3d4245,S0), slot = M(0x0c0d0e,S0), bottom = M(0x4f2a24,S0), mark = M(0xb9b9b1,S0), grey = M(0x7b8285,S0), brass = M(0x8a7440,{flatShading:false,roughness:.5}), glass = M(0x30434c,{roughness:.3}), team = mats.team;
  const UB = new THREE.BoxGeometry(1,1,1), G = {}, memo = (k,f) => G[k] || (G[k] = f());
  const bx = (w,h,d,mat,x,y,z,p=root) => { const m = add(UB,mat,x,y,z,p); m.scale.set(w,h,d); return m; };
  const cy = (rt,rb,h,s,mat,x,y,z,p=root) => add(memo('c'+[rt,rb,h,s],()=>cyl(rt,rb,h,s)),mat,x,y,z,p);
  const ring = (x,y,z,r,w,mat,p=root) => { const m = add(memo('t'+r+'_'+w,()=>new THREE.RingGeometry(r-w,r+w,36)),mat,x,y,z,p); m.rotation.x = -PI/2; return m; };
  const surf = (rows,mat,p=root,flip=false) => { const n = rows[0].length, pos = [], uv = [], ix = []; rows.forEach(r => r.forEach(q => { pos.push(...q); uv.push(q[0]+q[2]*.7,q[1]); }));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a=i*n+j, b=a+n, c=b+1, d=a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return mat ? add(g,mat,0,0,0,p) : g; };
  const lathe = (pts,seg=20) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)),seg);
  // streamlined closed section: chord x0 (tail) .. x1 (nose), half thickness t; returns [x,z] loop
  const foil = (x0,x1,t,n=12) => { const up = []; for(let i=0;i<=n;i++){ const u = (1-Math.cos(i/n*PI))/2, y = t*8.55*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)*1.17; up.push([x1-(x1-x0)*u,Math.max(0,y)]); } return [...up,...up.slice(0,-1).reverse().map(q=>[q[0],-q[1]])]; };
  // vertical fin: levels [y, x0, x1, t]; closed at both ends
  const vfin = (lv,mat,p=root) => { const r = lv.map(l => foil(l[1],l[2],l[3]).map(q=>[q[0],l[0],q[1]])), c = l => r[0].map(()=>[(l[1]+l[2])/2,l[0],0]); return surf([c(lv[0]),...r,c(lv[lv.length-1])],mat,p,false); };
  const hfin = (lv,mat,p=root,flip=false) => { const r = lv.map(l => foil(l[1],l[2],l[3]).map(q=>[q[0],q[1],l[0]])), c = l => r[0].map(()=>[(l[1]+l[2])/2,0,l[0]]); return surf([c(lv[0]),...r,c(lv[lv.length-1])],mat,p,flip); };


  // ===== HULL: 110 m long, 11 m across, one smooth teardrop =====
  const CY = 5.5, RM = 5.5, B0 = 40, BE = 55.2, S1 = -12, WL = 8.1, SE = -52.6;
  const R = x => x>B0 ? RM*Math.pow(Math.max(0,1-Math.pow((x-B0)/(BE-B0),2.1)),.53) : x<S1 ? RM-(RM-.75)*Math.pow(Math.min(1,(S1-x)/(S1-SE)),1.75) : RM;
  const topY = x => CY+R(x), side = (x,y) => Math.sqrt(Math.max(0,R(x)**2-(y-CY)**2));
  const XS = []; for(let i=0;i<=22;i++) XS.push(SE+i*(S1-SE)/22); for(let x=-8;x<=39;x+=4.7) XS.push(x); for(let i=0;i<=24;i++) XS.push(B0+(BE-B0)*Math.sin(i/24*PI/2));
  const clampA = v => Math.asin(Math.max(-1,Math.min(1,v)));
  const band = (y0,y1,mat,n,dr=0,xs=XS) => { const row = (x,s) => { const r = R(x)+dr, a0 = clampA((y0-CY)/r), a1 = clampA((y1-CY)/r), o = []; for(let j=0;j<=n;j++){ const a = a0+(a1-a0)*j/n; o.push([x,CY+Math.sin(a)*r,s*Math.cos(a)*r]); } return o; }; for(const s of [1,-1]) surf(xs.map(x=>row(x,s)),mat,root,s<0); };
  band(-9,WL-.5,bottom,18); band(WL-.5,WL+.15,slot,2); band(WL+.15,99,hull,12);
  for(const x of [-37,-29,-21,24,33,40,46.5]) band(WL+.15,99,seam,10,.05,[x,x+.1]);
  // panel lying on the round hull, a = angle from the crown
  const skin = (x0,x1,a0,a1,o,mat,s,n=2,k=3) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n, r = R(x)+o, l = []; for(let j=0;j<=k;j++){ const q = a0+(a1-a0)*j/k; l.push([x,CY+Math.cos(q)*r,s*Math.sin(q)*r]); } return l; }),mat,root,s>0);

  // ===== LOW BACK abaft the sail: the vertical-launch fairing, faired away to nothing =====
  const sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }, HF = 13, HA = -27;
  const en = x => sm((HF-x)/5)*sm((x-HA)/17), ct = x => topY(x)-.12+1.02*en(x), cb = x => .9+2.1*Math.sqrt(en(x)), cw = x => cb(x)-.75*en(x)-.1;
  const foot = x => CY+Math.sqrt(R(x)**2-cb(x)**2)-.12, CX = []; for(let x=HA;x<=HF+.01;x+=2) CX.push(x);
  const sect = (x,s) => { const b = cb(x), w = cw(x), t = ct(x), h = foot(x), d = (t-h)*.45; return [[x,h,s*b],[x,h+(t-h)*.4,s*(b*.4+w*.6)],[x,t-d*.6,s*(w-.06)],[x,t-d*.22,s*(w-.28)],[x,t-.02,s*(w-.62)],[x,t,0]]; };
  for(const s of [1,-1]) surf(CX.map(x=>sect(x,s)),casing,root,s<0);
  const dy = x => x>HA&&x<HF ? Math.max(ct(x),topY(x)) : topY(x), tilt = x => Math.atan(dy(x+.5)-dy(x-.5));
  // walkway along the back, worn edges, flood slots, sonar panels, slim team stripe
  for(const s of [1,-1]){
    skin(20.5,45,0,.2,.05,walk,s,14,2); skin(20.5,45,.2,.208,.07,light,s,14,1); skin(-44,-26,0,.2,.05,walk,s,8,2);
    surf(CX.filter(x=>x>-24&&x<7).map(x=>[[x,ct(x)+.05,s*Math.max(.3,cw(x)-.75)],[x,ct(x)+.06,0]]),walk,root,s<0);
    skin(-30,38,.83,.885,.09,team,s,30,2);
    for(let x=22;x<40;x+=1.5) skin(x,x+.8,.56,.6,.06,slot,s,1,1); for(let x=-42;x<-24;x+=1.5) skin(x,x+.8,.62,.67,.06,slot,s,1,1);
    for(let x=-17;x<7;x+=1.5) skin(x,x+.8,.665,.7,.06,slot,s,1,1);
    for(let x=-38;x<44;x+=6.3) skin(x,x+.09,.24,1.02,.045,seam,s,1,6);
    skin(-36,42,.44,.445,.045,seam,s,26,1);
    for(const x of [22,4,-14]) { skin(x,x+8,1.3,1.62,.1,seam,s,3,4); for(let i=0;i<4;i++) skin(x+.15+i*1.96,x+1.95+i*1.96,1.32,1.6,.14,hull,s,1,3); }
    for(const [x,a] of [[44.4,1.24],[44.4,1.62]]) { skin(x,x+2.8,a,a+.15,.07,seam,s,3,2); skin(x+.12,x+2.68,a+.02,a+.13,.1,hull,s,3,2); }
    for(let i=0;i<14;i++){ const x = -24+i*4.4+((i*37)%10)*.12; skin(x,x+.7+(i%3)*.3,.31+(i%2)*.05,.4+(i%2)*.05,.055,seam,s,1,1); }
    for(let k=0;k<4;k++) for(const x of [42.5,-31]) { const y = 8.4+k*.38; bx(.32,.14,.12,mark,x,y,s*(side(x,y)+.01)); }
    for(const x of [30,-20]) for(let k=0;k<3;k++) bx(.8,.12,.5,slot,x+k*1.2,.4+(RM-R(x)),s*1.2);
  }
  // twelve small launch covers, flush, two rows
  let hn = 0; bx(12.6,.08,3,walk,-3.6,ct(-3.6)-.0,0);
  for(let i=0;i<6;i++) for(const s of [1,-1]){ const x = 1.5-i*2.05, y = ct(x)+.03; hn++; cy(.74,.77,.1,24,rim,x,y+.03,s*.78); const h = group(x,y+.07,s*1.44); h.name = 'hatch_'+hn; add(memo('lid',()=>lathe([[0,0],[.66,0],[.66,.05],[.56,.09],[0,.11]],24)),casing,0,.02,-s*.66,h); bx(.36,.1,.2,rim,0,.03,0,h); cy(.07,.07,.04,10,light,0,.14,-s*.66,h); }
  // rescue trunks with thin rings, access hatches, bitts, capstans, small vents
  const access = (x,r=.45) => { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(r+.42,r+.46,.12,24,walk,0,.05,0,g); cy(r,r+.06,.16,24,lid,0,.08,0,g); ring(0,.18,0,r+.28,.05,mark,g); bx(.5,.08,.09,light,0,.2,0,g); };
  access(30.4); access(-15.6); access(-31); access(39.4,.4);
  { const g = group(26.4,topY(26.4),0); bx(3,.12,1.15,rim,0,.04,0,g); bx(2.8,.12,1,lid,0,.07,0,g); }
  for(const x of [43,36,23.5,-20.5,-28,-36]) for(const s of [1,-1]){ const z = x<-15&&x>-25?1.1:1.25, y = Math.max(CY+Math.sqrt(R(x)**2-z*z),x<-15&&x>-25?ct(x)-.08:0), g = group(x,y,s*z); g.rotation.z = tilt(x); bx(.95,.12,.34,rim,0,.03,0,g); for(const q of [-.28,.28]){ cy(.1,.12,.32,12,light,q,.16,0,g); cy(.14,.14,.05,12,grey,q,.33,0,g); } }
  for(const x of [41.4,33.6,-24.2,-34]) { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(.24,.3,.36,14,rim,0,.16,0,g); cy(.3,.3,.05,14,light,0,.35,0,g); bx(.6,.1,.42,rim,1,.03,.3,g); }
  for(const x of [28.6,35,38,-12.8,-18,-26,-33]) bx(.45,.08,.36,rim,x,dy(x)+.03,.5);

  // ===== SAIL: slab-sided, upright, long fillet running down onto the bow side =====
  const ST = 16.5, SX0 = 5.6, SX1 = 18.4; vfin([[10.3,4,23.4,2],[10.95,4.4,21.9,1.62],[11.45,4.9,20.2,1.42],[12.1,5.3,19,1.32],[12.8,SX0,SX1,1.27],[15.8,SX0+.35,SX1-.2,1.16],[16.25,SX0+.5,SX1-.4,1.04],[ST,SX0+.8,SX1-.75,.82]],hull);
  vfin([[ST-.04,SX0+1.1,SX1-3,.72],[ST+.08,SX0+1.2,SX1-3.1,.68]],team);
  for(const y of [13.3,15.2]) vfin([[y,SX0+.1,SX1-.02,1.245-(y-13.3)*.03],[y+.05,SX0+.1,SX1-.02,1.245-(y-13.3)*.03]],seam);
  const fz = (x,o=0) => { const u = Math.max(0,Math.min(1,(SX1-.12-x)/(SX1-SX0-.35))); return 1.2*8.55*1.17*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)+o; };
  for(const s of [1,-1]){
    for(const [a,b] of [[18.16,17.9],[17.8,17.3],[17.2,16.6]]) surf([14.95,15.42].map(y=>[a,(a+b)/2,b].map(x=>[x+.02,y,s*fz(x,.05)])),glass,root,s<0);
    for(let k=0;k<9;k++) bx(.42,.06,.12,light,8.4,11.9+k*.5,s*(fz(8.4)+.04)); bx(.78,1.5,.1,seam,14.6,12.6,s*(fz(14.6)+.07)); for(const q of [-.44,.44]) bx(.05,1.55,.12,light,14.6+q,12.6,s*(fz(14.6)+.07));
    for(const x of [9.8,11.2]) for(const y of [12.9,13.5]) bx(.85,.24,.1,slot,x,y,s*(fz(x)+.03)); bx(.22,.18,.2,grey,16.9,14.4,s*fz(16.9));
    for(const x of [9,12.6,16]) bx(.05,4,.06,seam,x,14,s*(fz(x)+.03));
    const f = group(12.6,14.3,s*1); f.name = 'plane_'+(s>0?1:2); hfin([[0,-1.35,1.35,.23],[s*2,-1.2,1.15,.2],[s*3.5,-1.1,.9,.15],[s*3.7,-.95,.65,.07]],casing,f,s>0); bx(.05,.26,2.9,seam,-.45,0,s*1.9,f); cy(.44,.44,.16,20,seam,0,0,s*.24,f).rotation.x = PI/2; bx(1.4,.06,.07,mark,-.12,.2,s*3,f); }
  bx(1.3,.12,.9,slot,16.2,ST+.05,0); bx(.05,.36,.9,glass,16.9,ST+.22,0); for(const s of [1,-1]) bx(1.3,.26,.06,hull,16.2,ST+.16,s*.47);
  for(const [x,r] of [[14.8,.24],[13.5,.32],[12.3,.24],[11.2,.28],[9.9,.2],[8.7,.24]]) { cy(r,r,.1,16,rim,x,ST+.1,0); cy(r*.7,r*.7,.14,16,light,x,ST+.1,0); }
  { const g = group(13.5,ST,0); g.name = 'mast_1'; cy(.18,.22,.5,14,rim,0,.2,0,g); cy(.1,.12,2.8,12,grey,0,1.6,0,g); cy(.15,.12,.5,14,light,0,3.2,0,g); bx(.08,.18,.16,glass,.14,3.25,0,g);
    const h = group(11.2,ST,0); h.name = 'mast_2'; cy(.2,.24,.5,14,rim,0,.2,0,h); cy(.12,.14,1.6,12,light,0,.95,0,h); const r = group(0,1.8,0,h); r.name = 'radar_1'; cy(.1,.12,.25,12,rim,0,0,0,r); bx(.15,.18,1.35,grey,0,.2,0,r);
    const e = group(14.8,ST,0); e.name = 'mast_3'; cy(.16,.2,.4,14,rim,0,.18,0,e); cy(.1,.12,1.9,12,light,0,1.1,0,e); cy(.2,.16,.34,14,casing,0,2.2,0,e);
    const w = group(9.9,ST,0); w.name = 'mast_4'; cy(.022,.04,3,6,light,0,1.5,0,w); }

  // ===== TAIL: cruciform fins, seven-blade skewed propeller =====
  vfin([[6.2,-50,-43.6,.46],[9.4,-49.8,-44.6,.38],[12.4,-49.5,-45.7,.29],[12.8,-49.3,-46.1,.16]],hull); vfin([[12,-49.56,-45.55,.33],[12.45,-49.5,-45.7,.3],[12.87,-49.25,-46.15,.16]],team);
  bx(.06,4,.46,seam,-47.8,10,0); for(const s of [1,-1]) for(let k=0;k<6;k++) bx(.28,.13,.1,mark,-46.6,9+k*.38,s*.32); cy(.04,.05,.7,8,light,-47.7,13.1,0); cy(.1,.1,.16,12,mark,-47.7,13.5,0);
  { const g = group(-47.2,4,0); g.name = 'rudder_1'; vfin([[1.1,-2.8,2.8,.44],[-2.1,-2.5,2,.35],[-3.4,-2.3,1.4,.23],[-3.6,-2,1,.08]],bottom,g); }
  for(const s of [1,-1]){ const g = group(-46.6,CY,s*.6); g.name = 'sternplane_'+(s>0?1:2); hfin([[0,-3.2,3,.46],[s*2.6,-3,2.1,.37],[s*4.8,-2.8,1.4,.26],[s*5,-2.6,1.1,.09]],bottom,g,s>0); vfin([[-1.1,-2.7,-.2,.1],[0,-2.8,.6,.16],[1.1,-2.7,-.2,.1]],bottom,group(0,0,s*4.9,g)); }
  const pr = group(SE-.25,CY,0); pr.name = 'propeller_1'; add(memo('hb',()=>lathe([[0,-1.75],[.25,-1.5],[.55,-.7],[.72,.2],[.71,.6],[0,.6]])),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<7;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/7; const f = add(memo('bl',()=>{ const rows = []; for(let i=0;i<=8;i++){ const u = i/8, r = .5+2.2*u, c = .55+.75*Math.sin(u*PI*.8)*(1-u*.35)-(u>.9?.5:0), sk = 1.5*u*u, a = .95-.55*u; rows.push([[-c,-1],[0,-1],[c,1],[0,1],[-c,-1]].map(q=>{ const d = q[0], y = r, zz = sk+d*Math.sin(a), xx = d*Math.cos(a)+(q[0]===0?q[1]*.07:0); return [xx,y,zz]; })); } return surf(rows,null); }),brass,0,0,0,b); f.userData = {}; }
  for(const s of [1,-1]) skin(47.2,48.2,0,.55,.11,team,s,2,5);
}});
