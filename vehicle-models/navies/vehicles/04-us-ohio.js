registerVehicle({ id:'us-ohio', nation:'United States', name:'Ohio class', role:'Nuclear ballistic missile submarine, 24 tubes', naval:true, draft:11.1,
build(K){
  const { THREE, root, add, cyl, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x212426,S0), casing = paint(0x232628,S0), walk = M(0x1c1e1f,S0), lid = M(0x282b2d,S0), rim = M(0x171919,S0), seam = M(0x191b1c,S0), light = M(0x3a3e40,S0), slot = M(0x141617,S0), bottom = M(0x4f2a24,S0), mark = M(0xb9b9b1,S0), grey = M(0x7b8285,S0), brass = M(0x8a7440,{flatShading:false,roughness:.5}), glass = M(0x1b262c,{roughness:.3}), team = mats.team;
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

  // ===== HULL: 170.7 m long, 12.8 m across =====
  const CY = 6.4, RM = 6.4, B0 = 61, S1 = -34, WL = 10.5;
  const R = x => x>B0 ? RM*Math.pow(Math.max(0,1-Math.pow((x-B0)/(85.35-B0),2.15)),.54) : x<S1 ? RM-(RM-.75)*Math.pow(Math.min(1,(S1-x)/49.5),1.62) : RM;
  const topY = x => CY+R(x), side = (x,y) => Math.sqrt(Math.max(0,R(x)**2-(y-CY)**2));
  const XS = []; for(let i=0;i<=22;i++) XS.push(-83.5+i*2.25); for(let x=-30;x<=60;x+=6) XS.push(x); for(let i=0;i<=22;i++) XS.push(B0+(85.35-B0)*Math.sin(i/22*PI/2));
  const band = (y0,y1,mat,n,dr=0,xs=XS) => { const row = (x,s) => { const r = R(x)+dr, a0 = Math.asin(Math.max(-1,Math.min(1,(y0-CY)/r))), a1 = Math.asin(Math.max(-1,Math.min(1,(y1-CY)/r))), o = []; for(let j=0;j<=n;j++){ const a = a0+(a1-a0)*j/n; o.push([x,CY+Math.sin(a)*r,s*Math.cos(a)*r]); } return o; }; for(const s of [1,-1]) surf(xs.map(x=>row(x,s)),mat,root,s<0); };
  band(-9,WL,bottom,16); band(WL,99,hull,10);
  // faint ring joints of the hull sections, just proud
  for(const x of [-52,-44,58,66,72,76]) band(WL,99,seam,10,.05,[x,x+.12]);

  // ===== MISSILE DECK: long low turtleback faired into the hull =====
  const T = 13.95, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  const cw = x => x>31 ? 4.05-.9*sm((x-33)/7) : 4.05-2.75*sm((-19-x)/33), ct = x => x>31 ? T-1.35*sm((x-34.5)/6) : Math.min(T, T+(topY(x)-.12-T)*sm((-20-x)/32));
  const CX = [40.6,39,37.5,36,34.5,33,31]; for(let x=26;x>=-18;x-=5) CX.push(x); for(let x=-20;x>=-52;x-=2.5) CX.push(x); CX.reverse();
  const foot = x => Math.min(ct(x)-.9, CY+Math.sqrt(Math.max(0,R(x)**2-cw(x)**2))-.2);
  const sect = (x,s) => { const w = cw(x), t = ct(x), h = foot(x); return [[x,h,s*(w+.05)],[x,Math.max(h+.05,(h+t-.75)/2),s*(w+.03)],[x,t-.75,s*w],[x,t-.32,s*(w-.14)],[x,t-.08,s*(w-.45)],[x,t,s*(w-.85)],[x,t+.02,0]]; };
  for(const s of [1,-1]) surf(CX.map(x=>sect(x,s)),casing,root,s<0);
  // non-skid walking surface, edge line, flood slots along the foot
  for(const s of [1,-1]) surf(CX.filter(x=>x>-44&&x<37).map(x=>[[x,ct(x)+.05,s*(cw(x)-.95)],[x,ct(x)+.07,0]]),walk,root,s<0);
  for(let x=-38;x<35;x+=1.9) for(const s of [1,-1]) { const y = foot(x)+.55; if(y<ct(x)-1) bx(.95,.18,.2,slot,x,y,s*(cw(x)-.03)); }
  for(let x=-34;x<34;x+=6.1) for(const s of [1,-1]) bx(.09,.9,.1,seam,x,12.95,s*(cw(x)+.02));
  // one slim team stripe along each shoulder
  for(const s of [1,-1]) surf(CX.filter(x=>x>-47&&x<39).map(x=>{ const t = ct(x), w = cw(x)+.07; return [[x,t-.62,s*w],[x,t-.33,s*(w-.1)],[x,t-.1,s*(w-.34)]]; }),team,root,s<0);

  // ===== 24 MISSILE HATCHES, all shut =====
  const X0 = 30.6, DX = 4.2; let hn = 0;
  for(let i=0;i<12;i++) for(const s of [1,-1]){ const x = X0-i*DX, z = s*1.52; hn++; cy(1.4,1.44,.14,32,rim,x,T+.07,z);
    const h = group(x,T+.12,s*2.85); h.name = 'hatch_'+hn; add(memo('lid',()=>lathe([[1.27,0],[1.27,.09],[1.1,.15],[0,.2]],32)),(hn*7)%5===0?casing:lid,0,.03,-s*1.33,h); bx(.5,.14,.42,rim,0,.04,-s*.08,h); cy(.16,.16,.05,14,rim,0,.22,-s*1.33,h);
    for(const q of [-1,1]) cy(.09,.09,.06,10,light,x+q*1.62,T+.09,s*2.6); }
  // safety track and thin limit lines
  for(const s of [1,-1]){ bx(56,.07,.09,light,6.5,T+.1,s*3.02); for(let x=-19;x<34;x+=4.2) bx(1.5,.06,.08,mark,x,T+.1,s*3.17); } bx(54,.07,.12,light,6,T+.1,0);
  // escape trunks and access hatches with thin rings, small deck fittings
  const access = (x,z,r=.5) => { const y = Math.max(ct(x)*(x<40.6&&x>-52?1:0),topY(x)); cy(r,r+.06,.16,24,lid,x,y+.08,z); ring(x,y+.18,z,r+.28,.055,mark); cy(r+.42,r+.46,.12,24,walk,x,y+.05,z); bx(.5,.08,.09,light,x,y+.2,z); };
  access(35.6,0,.45); access(-19.3,0,.45); access(-28.5,0,.45); access(57,0,.45);
  for(const x of [66,61.5,53.8,-24,-36,-41]) for(const s of [1,-1]){ const cs = x>45, z = cs?1.7:Math.min(1.9,cw(x)-1), y = cs?CY+Math.sqrt(R(x)**2-z*z):ct(x); bx(1,.12,.35,rim,x,y+.03,s*z); for(const q of [-.3,.3]) cy(.1,.12,.32,12,light,x+q,y+.16,s*z); }
  for(const x of [69,64,-34,-46]) { const y = x>0?topY(x):ct(x); bx(.7,.12,.5,rim,x,y+.03,0); }
  // narrow walkway on the round foredeck, bow sonar and draught marks
  { const xs = [52,55,58,61,63.5,66,68,70]; for(const s of [1,-1]) surf(xs.map(x=>[[x,CY+Math.sqrt((R(x)+.05)**2-1.1),s*1.05],[x,CY+R(x)+.05,0]]),walk,root,s<0); }
  for(const s of [1,-1]) for(let k=0;k<4;k++){ const y = 10.7+k*.4; bx(.34,.16,.12,mark,68,y,s*(side(68,y)+.01)); bx(.34,.16,.12,mark,-46,y,s*(side(-46,y)+.01)); }
  // torpedo shutters shut flush, main ballast flood grilles, towed-array fairing
  for(const s of [1,-1]){ for(const [x,y] of [[70,5.6],[66.5,7.4]]) { const m = bx(3,.8,.12,seam,x,y,s*side(x,y)); m.rotation.y = s*Math.atan2(side(x-1,y)-side(x+1,y),2); } for(const x of [56,-40,-46]) for(let k=0;k<3;k++) bx(.8,.12,.5,slot,x+k*1.2,.35+(RM-R(x)),s*1.2); }
  { const xs = [-14,-15.5,-18,-30,-42,-50,-56,-58]; surf(xs.map((x,i)=>{ const r = [.03,.2,.3,.3,.3,.28,.2,.03][i], a = .72, o = []; for(let j=0;j<=10;j++){ const q = j/10*PI*2, rr = R(x)+.12; o.push([x,CY+Math.sin(a)*rr+Math.sin(q)*r,-Math.cos(a)*rr+Math.cos(q)*r]); } return o; }),hull,root,true); }

  // ===== SAIL =====
  const HT = 12.8, ST = 19.7; vfin([[11.6,38.9,52.8,1.75],[12.75,39.5,52.2,1.5],[13.2,40.1,51.6,1.3],[14,40.4,51.2,1.2],[17,40.6,50.9,1.15],[19.1,40.8,50.7,1.1],[19.5,40.95,50.5,1],[ST,41.2,50.2,.82]],hull);
  { const c = vfin([[ST-.04,41.5,49.9,.76],[ST+.1,41.6,49.8,.72]],team); const b = vfin([[18.45,40.72,50.82,1.17],[18.75,40.74,50.8,1.165]],team); }
  for(const y of [15.2,17.9]) vfin([[y,40.55,51,1.18],[y+.06,40.55,51,1.18]],seam);
  for(const s of [1,-1]){ for(let k=0;k<9;k++) bx(.42,.06,.1,light,43.2,13.7+k*.5,s*.98); bx(.75,1.55,.08,seam,47.2,14.6,s*1.2); for(const q of [-.45,.45]) bx(.07,1.7,.12,light,47.2+q,14.6,s*1.19); bx(.22,.22,.2,grey,49.4,18.1,s*.98); bx(.8,.4,.08,slot,44.6,17,s*1.1);
    // fairwater planes
    const f = group(46.6,16.6,s*.95); f.name = 'plane_'+(s>0?1:2); hfin([[0,-1.75,1.75,.3],[s*2.4,-1.6,1.45,.26],[s*4.5,-1.45,1.15,.2],[s*4.72,-1.25,.85,.1]],casing,f,s>0); bx(.06,.62,3.6,seam,-.55,0,s*2.4,f).scale.y = .5; cy(.55,.55,.18,20,seam,0,0,s*.16,f).rotation.x = PI/2; bx(1.9,.06,.09,mark,-.15,.27,s*3.6,f); }
  // bridge well, low screen, closed mast covers
  bx(1.5,.12,1,slot,48.3,ST+.09,0); bx(.05,.45,1,glass,49.1,ST+.3,0); for(const s of [1,-1]) bx(1.5,.3,.06,hull,48.3,ST+.22,s*.53);
  for(const [x,r] of [[46.9,.28],[44.9,.34],[43.9,.26],[43,.22]]) { cy(r,r,.1,16,rim,x,ST+.12,0); cy(r*.7,r*.7,.14,16,light,x,ST+.12,0); }
  // two thin masts raised: periscope and navigation radar; one whip
  { const g = group(46,ST,.05); g.name = 'mast_1'; cy(.2,.24,.5,14,rim,0,.2,0,g); cy(.12,.14,3.4,12,grey,0,1.9,0,g); cy(.17,.14,.55,14,light,0,3.8,0,g); bx(.08,.2,.18,glass,.16,3.85,0,g);
    const h = group(44.4,ST,0); h.name = 'mast_2'; cy(.22,.26,.5,14,rim,0,.2,0,h); cy(.13,.16,2,12,light,0,1.2,0,h); const r = group(0,2.3,0,h); r.name = 'radar_1'; cy(.1,.12,.25,12,rim,0,0,0,r); bx(.16,.2,1.7,grey,0,.2,0,r);
    const w = group(47.4,ST,-.45); w.name = 'mast_3'; cy(.025,.045,3.8,6,light,0,1.9,0,w); }

  // ===== TAIL =====
  vfin([[7.5,-79.6,-73.2,.5],[11,-79.4,-73.9,.42],[14.6,-79.1,-74.8,.34],[15.1,-79,-75.1,.2]],hull); vfin([[14.2,-79.18,-74.65,.37],[14.75,-79.12,-74.8,.33],[15.17,-78.95,-75.15,.19]],team);
  bx(.06,4.4,.5,seam,-77.1,12.4,0); for(const s of [1,-1]) for(let k=0;k<7;k++) bx(.3,.15,.1,mark,-75.8,11.4+k*.4,s*.36); cy(.05,.06,.9,8,light,-77.2,15.5,0); cy(.13,.13,.2,12,mark,-77.2,16,0);
  { const g = group(-76.4,4.6,0); g.name = 'rudder_1'; vfin([[1.2,-3.2,3.2,.5],[-2.4,-2.9,2.4,.4],[-4.3,-2.7,1.6,.25],[-4.5,-2.4,1.2,.08]],bottom,g); }
  for(const s of [1,-1]){ const g = group(-75.6,CY,s*.6); g.name = 'sternplane_'+(s>0?1:2); hfin([[0,-3.6,3.4,.5],[s*3,-3.4,2.5,.4],[s*6,-3.2,1.6,.28],[s*6.2,-3,1.3,.1]],bottom,g,s>0); const e = group(0,0,s*6,g); vfin([[-1.9,-3.2,.6,.06],[-1.7,-3.3,1,.16],[1.7,-3.3,1,.16],[1.9,-3.2,.6,.06]],bottom,e); }
  const pr = group(-83.6,CY,0); pr.name = 'propeller_1'; add(memo('hb',()=>lathe([[0,-1.75],[.25,-1.5],[.55,-.7],[.76,.2],[.75,.6],[0,.6]])),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<7;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/7; const f = add(memo('bl',()=>{ const rows = []; for(let i=0;i<=8;i++){ const u = i/8, r = .5+2.75*u, c = .55+.75*Math.sin(u*PI*.8)*(1-u*.35)-(u>.9?.5:0), sk = 1.5*u*u, a = .95-.55*u; rows.push([[-c,-1],[0,-1],[c,1],[0,1],[-c,-1]].map(q=>{ const d = q[0], y = r, zz = sk+d*Math.sin(a), xx = d*Math.cos(a)+(q[0]===0?q[1]*.07:0); return [xx,y,zz]; })); } return surf(rows,null); }),brass,0,0,0,b); f.userData = {}; }
  // bow and stern recognition bars across the deck
  for(const [a,b] of [[63.4,64.9]]) { const xs = [a,(a+b)/2,b]; for(const s of [1,-1]) surf(xs.map(x=>{ const o = []; for(let j=0;j<=6;j++){ const q = j/6*.62, r = R(x)+.11; o.push([x,CY+Math.cos(q)*r,s*Math.sin(q)*r]); } return o; }),team,root,s>0); }
  for(const s of [1,-1]) surf([-31.6,-30.4].map(x=>[[x,ct(x)+.12,s*(cw(x)-.9)],[x,ct(x)+.14,0]]),team,root,s<0);
}});
