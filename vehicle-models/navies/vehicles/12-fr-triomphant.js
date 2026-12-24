registerVehicle({ id:'fr-triomphant', nation:'France', name:'Triomphant type submarine', role:'Ballistic missile submarine, 16 missile tubes', naval:true, draft:10.4,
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

  // ===== HULL: 138 m long, 12.5 m across =====
  const CY = 6.25, RM = 6.25, B0 = 47, S1 = -25, WL = 10.1;
  const R = x => x>B0 ? RM*Math.pow(Math.max(0,1-Math.pow((x-B0)/(69-B0),2.25)),.52) : x<S1 ? RM-(RM-1.15)*Math.pow(Math.min(1,(S1-x)/38),1.7) : RM;
  const topY = x => CY+R(x), side = (x,y) => Math.sqrt(Math.max(0,R(x)**2-(y-CY)**2));
  const XS = []; for(let i=0;i<=20;i++) XS.push(-63+i*1.9); for(let x=-20;x<=46;x+=6) XS.push(x); for(let i=0;i<=24;i++) XS.push(B0+(69-B0)*Math.sin(i/24*PI/2));
  const band = (y0,y1,mat,n,dr=0,xs=XS) => { const row = (x,s) => { const r = R(x)+dr, a0 = Math.asin(Math.max(-1,Math.min(1,(y0-CY)/r))), a1 = Math.asin(Math.max(-1,Math.min(1,(y1-CY)/r))), o = []; for(let j=0;j<=n;j++){ const a = a0+(a1-a0)*j/n; o.push([x,CY+Math.sin(a)*r,s*Math.cos(a)*r]); } return o; }; for(const s of [1,-1]) surf(xs.map(x=>row(x,s)),mat,root,s<0); };
  band(-9,WL,bottom,18); band(WL,99,hull,12);
  for(const x of [-42,-34,24,44,50,56,61]) band(WL,99,seam,10,.05,[x,x+.12]);

  // ===== MISSILE CASING: broad smooth hump behind the sail, faired away aft =====
  const T = 14.15, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  const cw = x => x>17 ? 4.3-1.5*sm((x-17)/20) : 4.3-3.1*sm((-16-x)/29), ct = x => x>17 ? T-1.55*sm((x-18)/17) : Math.min(T, T+(topY(x)-.12-T)*sm((-17-x)/27));
  const CX = [37,35.5,34,32,30,28,26,24,22,20,18.5,17]; for(let x=12;x>=-14;x-=4.4) CX.push(x); for(let x=-16;x>=-45;x-=2) CX.push(x); CX.reverse();
  const foot = x => Math.min(ct(x)-.9, CY+Math.sqrt(Math.max(0,R(x)**2-cw(x)**2))-.2);
  const sect = (x,s) => { const w = cw(x), t = ct(x), h = foot(x); return [[x,h-.1,s*(w+.5)],[x,h+.25*(t-h),s*(w+.22)],[x,Math.max(h+.05,t-.8),s*w],[x,t-.46,s*(w-.18)],[x,t-.2,s*(w-.52)],[x,t-.05,s*(w-.95)],[x,t,s*(w-1.4)],[x,t+.02,0]]; };
  for(const s of [1,-1]) surf(CX.map(x=>sect(x,s)),casing,root,s<0);
  for(const s of [1,-1]) surf(CX.filter(x=>x>-39&&x<21).map(x=>[[x,ct(x)+.05,s*(cw(x)-1.45)],[x,ct(x)+.07,0]]),walk,root,s<0);
  // flood slots along the foot, plate joints
  for(let x=-31;x<21;x+=1.7) for(const s of [1,-1]) { const f = foot(x), y = f+.25*(ct(x)-f)+.1; bx(.85,.16,.24,slot,x,y,s*(cw(x)+.2)); }
  for(let x=-14.7;x<18;x+=5.3) for(const s of [1,-1]) bx(.08,.7,.14,seam,x,13.1,s*(cw(x)+.02));
  // one slim team stripe along each shoulder
  for(const s of [1,-1]) surf(CX.filter(x=>x>-41&&x<21).map(x=>{ const t = ct(x), w = cw(x), k = Math.min(1,.12+Math.max(0,20-x)/5,.12+Math.max(0,x+41)/7), m = (u,v) => v+(u-v)*k; return [[x,t-m(.74,.42),s*(w-m(-.06,.13))],[x,t-.42,s*(w-.13)],[x,t-m(.15,.42),s*(w-m(.47,.13))]]; }),team,root,s<0);

  // ===== 16 MISSILE HATCHES, all shut =====
  const X0 = 14.6, DX = 4.45; let hn = 0;
  for(let i=0;i<8;i++){ for(const s of [1,-1]){ const x = X0-i*DX, z = s*1.5; hn++; cy(1.36,1.4,.14,32,rim,x,T+.07,z);
      const h = group(x,T+.12,s*2.8); h.name = 'hatch_'+hn; add(memo('lid',()=>lathe([[1.24,0],[1.24,.09],[1.08,.15],[0,.2]],32)),(hn*7)%5===0?casing:lid,0,.03,-s*1.3,h); bx(.5,.14,.42,rim,0,.04,-s*.06,h); cy(.15,.15,.05,14,rim,0,.22,-s*1.3,h); for(const a of [.8,2.35,3.9,5.5]) bx(.16,.04,.16,rim,Math.cos(a)*.86,.21,-s*1.3+Math.sin(a)*.86,h);
      for(const q of [-1,1]) cy(.08,.08,.06,10,light,x+q*1.66,T+.09,s*2.55); }
    bx(.07,.06,5.4,seam,X0-(i-.5)*DX,T+.09,0); }
  for(const s of [1,-1]){ bx(39,.06,.08,light,-1,T+.09,s*2.92); for(let x=-19;x<17;x+=4.45) bx(1.4,.05,.07,mark,x,T+.1,s*3.02); } bx(37,.07,.1,light,-1,T+.1,0);
  // hatches and mooring fittings
  const access = (x,z,r=.45) => { const y = Math.max(x>-45&&x<21?ct(x):0,topY(x)); cy(r,r+.06,.16,24,lid,x,y+.08,z); ring(x,y+.18,z,r+.28,.055,mark); cy(r+.42,r+.46,.12,24,walk,x,y+.05,z); bx(.5,.08,.09,light,x,y+.2,z); };
  access(18.9,0,.42); access(-22.4,0); access(-29,0); access(45.5,0);
  for(const x of [55,50.5,42,-25.5,-32,-36.5]) for(const s of [1,-1]){ const cs = x>30, z = cs?1.6:Math.min(1.8,cw(x)-1.2), y = cs?CY+Math.sqrt(R(x)**2-z*z):ct(x); bx(1,.12,.35,rim,x,y+.03,s*z); for(const q of [-.3,.3]) cy(.1,.12,.32,12,light,x+q,y+.16,s*z); }
  for(const x of [57.5,53,-27,-34]) { const y = x>0?topY(x):ct(x); bx(.7,.12,.5,rim,x,y+.03,0); }
  // intercept sonar blisters on the foredeck and by the sail
  for(const [x,sz] of [[60,.42],[48.8,.36]]) { const m = add(memo('bl0',()=>new THREE.SphereGeometry(1,18,12)),rim,x,topY(x),0); m.scale.set(sz*1.9,sz,sz); }
  // foredeck walkway, draught marks
  { const xs = [40,43,46,48,50.5,53,55,57]; for(const s of [1,-1]) surf(xs.map(x=>[[x,CY+Math.sqrt((R(x)+.05)**2-1),s*1],[x,CY+R(x)+.05,0]]),walk,root,s<0); }
  for(const s of [1,-1]) for(let k=0;k<4;k++){ const y = 10.4+k*.4; if(side(52,y)>.5) bx(.32,.15,.12,mark,52,y,s*(side(52,y)+.01)); if(side(-33,y)>.5) bx(.32,.15,.12,mark,-33,y,s*(side(-33,y)+.01)); }
  // torpedo shutters flush, flank sonar strips, ballast grilles
  for(const s of [1,-1]){ for(const [x,y] of [[60,4.6],[57.5,6.6]]) { const m = bx(2.8,.75,.12,seam,x,y,s*side(x,y)); m.rotation.y = s*Math.atan2(side(x-1,y)-side(x+1,y),2); } bx(44,1.5,.24,hull,4,6.2,s*(RM+.02)); for(let x=-16;x<26;x+=5) bx(.1,1.55,.28,seam,x,6.2,s*(RM+.02)); for(const x of [43,-29,-35]) for(let k=0;k<3;k++) bx(.8,.12,.5,slot,x+k*1.2,.35+(RM-R(x)),s*1.2); }
  // towed-array fairing on the port quarter
  { const xs = [-8,-9.5,-12,-20,-30,-38,-43,-45]; surf(xs.map((x,i)=>{ const r = [.03,.2,.3,.3,.3,.28,.2,.03][i], a = .7, o = []; for(let j=0;j<=10;j++){ const q = j/10*PI*2, rr = R(x)+.12; o.push([x,CY+Math.sin(a)*rr+Math.sin(q)*r,-Math.cos(a)*rr+Math.cos(q)*r]); } return o; }),hull,root,true); }

  // ===== SAIL ===== slim, tall, filleted foot, planes high on the front half
  const ST = 20.9, SX = 22.6; vfin([[11.4,SX-1.6,SX+15,2.1],[12.7,SX-1,SX+14.2,1.85],[13.2,SX-.5,SX+13.5,1.62],[14,SX,SX+12.9,1.48],[17,SX+.35,SX+12.4,1.4],[20,SX+.7,SX+11.9,1.32],[20.6,SX+.9,SX+11.6,1.2],[ST,SX+1.3,SX+11.1,.95]],hull);
  vfin([[ST-.04,SX+1.7,SX+10.7,.86],[ST+.1,SX+1.8,SX+10.6,.8]],team); vfin([[19.45,SX+.57,SX+12.05,1.385],[19.75,SX+.6,SX+12.02,1.38]],team);
  for(const y of [15.4,18.1]) vfin([[y,SX+.1+(y-14)*.1,SX+12.82-(y-14)*.16,1.475],[y+.06,SX+.1+(y-14)*.1,SX+12.82-(y-14)*.16,1.475]],seam);
  for(const s of [1,-1]){ for(let k=0;k<11;k++) bx(.42,.06,.1,light,SX+3.6,14+k*.5,s*(1.2-k*.004)); bx(.75,1.5,.1,seam,SX+7.6,15,s*1.46); for(const q of [-.45,.45]) bx(.07,1.65,.14,light,SX+7.6+q,15,s*1.45); for(let k=0;k<4;k++) bx(.9,.1,.1,slot,SX+5.4,17.5+k*.24,s*1.38); bx(.22,.22,.2,grey,SX+10.4,18.7,s*1.05); for(let k=0;k<2;k++) bx(.45,.26,.12,glass,SX+10.6-k*.8,20.15,s*(.92+k*.12));
    const f = group(SX+8,17.4,s*1.15); f.name = 'plane_'+(s>0?1:2); hfin([[0,-1.7,1.7,.3],[s*2.2,-1.55,1.4,.26],[s*4.1,-1.4,1.1,.2],[s*4.3,-1.2,.8,.1]],casing,f,s>0); bx(.06,.31,3.3,seam,-.55,0,s*2.2,f); cy(.55,.55,.2,20,seam,0,0,s*.26,f).rotation.x = PI/2; bx(1.8,.06,.09,mark,-.15,.26,s*3.3,f); }
  // bridge well with a low screen, closed mast covers
  bx(1.4,.12,1,slot,SX+9.2,ST+.09,0); bx(.05,.42,1,glass,SX+9.95,ST+.28,0); for(const s of [1,-1]) bx(1.4,.28,.06,hull,SX+9.2,ST+.22,s*.53);
  for(const [x,r] of [[7.9,.28],[6.1,.34],[4.9,.3],[3.8,.24]]) { cy(r,r,.1,16,rim,SX+x,ST+.12,0); cy(r*.7,r*.7,.14,16,light,SX+x,ST+.12,0); }
  { const g = group(SX+7,ST,.05); g.name = 'mast_1'; cy(.2,.24,.5,14,rim,0,.2,0,g); cy(.12,.14,3.3,12,grey,0,1.85,0,g); cy(.17,.14,.55,14,light,0,3.7,0,g); bx(.08,.2,.18,glass,.16,3.75,0,g);
    const h = group(SX+5.5,ST,0); h.name = 'mast_2'; cy(.22,.26,.5,14,rim,0,.2,0,h); cy(.13,.16,2,12,light,0,1.2,0,h); const r = group(0,2.3,0,h); r.name = 'radar_1'; cy(.1,.12,.25,12,rim,0,0,0,r); bx(.16,.2,1.6,grey,0,.2,0,r);
    const w = group(SX+8.2,ST,-.42); w.name = 'mast_3'; cy(.025,.045,3.4,6,light,0,1.7,0,w); }

  // ===== TAIL: cruciform with end plates, shrouded pump-jet =====
  vfin([[7.6,-61,-53.6,.55],[11,-60.8,-54.6,.45],[14,-60.5,-55.7,.36],[14.5,-60.4,-56,.2]],hull); vfin([[13.65,-60.6,-55.45,.4],[14.15,-60.52,-55.7,.36],[14.57,-60.3,-56.05,.2]],team);
  bx(.07,4,.6,seam,-58.6,12,0); for(const s of [1,-1]) for(let k=0;k<6;k++) bx(.3,.14,.1,mark,-57,11+k*.4,s*.42); cy(.05,.06,.9,8,light,-58.6,14.9,0); cy(.12,.12,.2,12,mark,-58.6,15.4,0);
  { const g = group(-58,CY,0); g.name = 'rudder_1'; vfin([[-1.2,-3,4,.5],[-4,-2.8,2.8,.4],[-5.8,-2.6,1.8,.25],[-6.02,-2.3,1.4,.08]],bottom,g); }
  for(const s of [1,-1]){ const g = group(-57.6,CY,s*.8); g.name = 'sternplane_'+(s>0?1:2); hfin([[0,-3.4,3.6,.5],[s*2.6,-3.2,2.7,.4],[s*5.3,-3,1.9,.28]],bottom,g,s>0); const e = group(0,0,s*5.3,g); vfin([[-2.5,-3.1,.9,.07],[-2.3,-3.3,1.5,.18],[2.3,-3.3,1.5,.18],[2.5,-3.1,.9,.07]],bottom,e); bx(.07,.72,4.6,seam,-1.5,0,s*2.7,g); }
  // open duct: outer skin, inner skin, stators, rotor
  add(memo('duct',()=>lathe([[2.05,-2.6],[2.2,-2.7],[2.35,-2.5],[2.75,-.6],[2.95,1],[2.9,1.9],[2.7,2.1],[2.5,1.8],[2.45,.6],[2.3,-.8],[2.05,-2.6]],36)),bottom,-65.6,CY,0).rotation.z = -PI/2;
  for(let k=0;k<9;k++){ const g = group(-64.4,CY,0); g.rotation.x = k*PI*2/9; bx(1,1.9,.12,rim,0,1.65,0,g); }
  const pr = group(-66.3,CY,0); pr.name = 'propeller_1'; add(memo('hb',()=>lathe([[0,-2.6],[.2,-2.3],[.55,-1.2],[.9,.4],[1.12,2.4],[1.16,3.4],[0,3.4]])),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<11;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/11; bx(.14,1.5,.75,brass,.3,1.45,0,b).rotation.y = .7; }
  // recognition bars across bow and after casing
  { const xs = [52.2,52.9,53.6]; for(const s of [1,-1]) surf(xs.map(x=>{ const o = []; for(let j=0;j<=6;j++){ const q = j/6*.6, r = R(x)+.12; o.push([x,CY+Math.cos(q)*r,s*Math.sin(q)*r]); } return o; }),team,root,s>0); }
  for(const s of [1,-1]) surf([-26.8,-25.7].map(x=>[[x,ct(x)+.12,s*(cw(x)-1.4)],[x,ct(x)+.14,0]]),team,root,s<0);
}});
