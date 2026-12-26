registerVehicle({ id:'cn-type094', nation:'China', name:'Type 094 (Jin class)', role:'Nuclear ballistic missile submarine', naval:true, draft:9.3,
build(K){
  const { THREE, root, add, cyl, group, M, paint, mats } = K, PI = Math.PI, S0 = {flatShading:false};
  const hull = paint(0x1f2325,S0), casing = paint(0x2b3033,S0), walk = M(0x1e2123,S0), lid = M(0x2d3134,S0), rim = M(0x181b1c,S0), seam = M(0x1b1e20,S0), light = M(0x3d4245,S0), slot = M(0x0c0d0e,S0), bottom = M(0x4f2a24,S0), mark = M(0xb9b9b1,S0), grey = M(0x7b8285,S0), brass = M(0x8a7440,{flatShading:false,roughness:.5}), glass = M(0x30434c,{roughness:.3}), team = mats.team;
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


  // ===== HULL: 135 m long, 11.8 m across =====
  const CY = 5.9, RM = 5.9, B0 = 51, BE = 67.3, S1 = -19, WL = 8.8, SE = -65.2;
  const R = x => x>B0 ? RM*Math.pow(Math.max(0,1-Math.pow((x-B0)/(BE-B0),2.2)),.55) : x<S1 ? RM-(RM-.7)*Math.pow(Math.min(1,(S1-x)/(S1-SE)),1.7) : RM;
  const topY = x => CY+R(x), side = (x,y) => Math.sqrt(Math.max(0,R(x)**2-(y-CY)**2));
  const XS = []; for(let i=0;i<=22;i++) XS.push(SE+i*2.1); for(let x=-15;x<=50;x+=5) XS.push(x); for(let i=0;i<=22;i++) XS.push(B0+(BE-B0)*Math.sin(i/22*PI/2));
  const clampA = v => Math.asin(Math.max(-1,Math.min(1,v)));
  const band = (y0,y1,mat,n,dr=0,xs=XS) => { const row = (x,s) => { const r = R(x)+dr, a0 = clampA((y0-CY)/r), a1 = clampA((y1-CY)/r), o = []; for(let j=0;j<=n;j++){ const a = a0+(a1-a0)*j/n; o.push([x,CY+Math.sin(a)*r,s*Math.cos(a)*r]); } return o; }; for(const s of [1,-1]) surf(xs.map(x=>row(x,s)),mat,root,s<0); };
  band(-9,WL,bottom,16); band(WL,99,hull,10);
  for(const x of [-46,-41,37,43,49,55,60]) band(WL,99,seam,10,.05,[x,x+.12]);
  // panel lying on the round hull, a = angle from the crown
  const skin = (x0,x1,a0,a1,o,mat,s,n=2,k=3) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n, r = R(x)+o, l = []; for(let j=0;j<=k;j++){ const q = a0+(a1-a0)*j/k; l.push([x,CY+Math.cos(q)*r,s*Math.sin(q)*r]); } return l; }),mat,root,s>0);

  // ===== HUMP: tall slab-sided missile casing, sloping away aft =====
  const T = 15.3, H0 = 26, FA = -9, HE = -39, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  const fw = x => sm((x-17.6)/(H0-17.6)), af = x => Math.max(0,Math.min(1,(FA-x)/(FA-HE)));
  const ct = x => x>17.6 ? T-(T-CY-RM+.25)*fw(x) : T+(topY(x)-.12-T)*(.55*sm(af(x))+.45*af(x));
  const cb = x => 4.35-2.3*fw(x)-3.1*sm(af(x)*.98), cw = x => cb(x)-.95*(1-fw(x))*(1-sm(af(x)));       // half width at foot and shoulder
  const CX = [H0,24.6,23.2,21.8,20.4,19,17.6]; for(let x=14;x>=-8;x-=4.4) CX.push(x); for(let x=FA;x>=HE;x-=2) CX.push(x); CX.push(HE); CX.reverse();
  const foot = x => Math.min(ct(x)-.5, CY+Math.sqrt(Math.max(0,R(x)**2-cb(x)**2))-.15);
  const sect = (x,s) => { const b = cb(x), w = cw(x), t = ct(x), h = foot(x), d = Math.min(.8,(t-h)*.5), y1 = t-d; return [[x,h,s*(b+.03)],[x,(h+y1)/2,s*((b+w)/2+.1)],[x,y1,s*w],[x,t-d*.45,s*(w-.13)],[x,t-d*.12,s*(w-.42)],[x,t,s*Math.max(.1,w-.8)],[x,t+.02,0]]; };
  for(const s of [1,-1]) surf(CX.map(x=>sect(x,s)),casing,root,s<0);
  const zs = (x,y) => { const p = sect(x,1); for(let i=0;i<5;i++) if(y<=p[i+1][1]) return p[i][2]+(p[i+1][2]-p[i][2])*Math.max(0,(y-p[i][1])/(p[i+1][1]-p[i][1])); return 0; };
  // plate lying on the hump side
  const onSide = (x0,x1,f0,f1,o,mat,s,n=1) => surf(Array.from({length:n+1},(_,i)=>{ const x = x0+(x1-x0)*i/n, l = [], a = f0(x), b = f1(x); for(let j=0;j<=2;j++){ const y = a+(b-a)*j/2; l.push([x,y,s*(zs(x,y)+o)]); } return l; }),mat,root,s<0);
  for(const s of [1,-1]) surf(CX.filter(x=>x>-34&&x<19).map(x=>[[x,ct(x)+.05,s*Math.max(.15,cw(x)-.85)],[x,ct(x)+.07,0]]),walk,root,s<0);
  // long rows of flood slots, plate joints, slim team stripe
  for(const s of [1,-1]){
    for(let x=-30;x<20;x+=1.55) { const h = foot(x)+.45; if(ct(x)-h>1.5) onSide(x,x+.95,()=>h,()=>h+.42,.07,slot,s); }
    for(let x=-10;x<16;x+=1.55) onSide(x+.2,x+.75,()=>foot(x)+1.25,()=>foot(x)+1.5,.07,slot,s);
    for(let x=-24;x<19;x+=4.2) onSide(x,x+.09,q=>foot(q)+.1,q=>ct(q)-.8,.05,seam,s);
    onSide(-26,18,()=>12.35,()=>12.42,.05,seam,s,18);
    onSide(-33,18.6,q=>ct(q)-Math.min(.8,(ct(q)-foot(q))*.5)-.3,q=>ct(q)-Math.min(.8,(ct(q)-foot(q))*.5)+.06,.08,team,s,30);
    for(let x=28;x<54;x+=1.8) skin(x,x+1,.83,.88,.06,slot,s,1,1);
    for(let x=-12;x>-44;x-=1.8) skin(x,x+1,.92,.965,.06,slot,s,1,1);
  }

  // ===== 12 MISSILE HATCHES, all shut =====
  const X0 = 15.2, DX = 4.25; let hn = 0;
  for(let i=0;i<6;i++){ const x = X0-i*DX; bx(.08,.06,5.2,seam,x+DX/2,T+.08,0);
    for(const s of [1,-1]){ const z = s*1.36; hn++; cy(1.27,1.31,.14,32,rim,x,T+.08,z);
      const h = group(x,T+.13,s*2.5); h.name = 'hatch_'+hn; add(memo('lid',()=>lathe([[1.15,0],[1.15,.09],[1,.15],[0,.2]],32)),(hn*7)%5===0?casing:lid,0,.03,-s*1.14,h); cy(1.1,1.1,.04,32,rim,0,.05,-s*1.14,h); bx(.7,.14,.36,rim,0,.04,0,h); for(const q of [-.22,.22]) bx(.1,.08,.9,light,q,.2,-s*.4,h); cy(.13,.13,.05,14,rim,0,.22,-s*1.14,h);
      for(const q of [-1,1]) cy(.08,.08,.06,10,light,x+q*1.45,T+.09,s*2.35); } }
  for(const s of [1,-1]) for(const [a,b] of [[-11,17.4]]) bx(b-a,.06,.08,light,(a+b)/2,T+.1,s*2.68);
  // escape trunks and access hatches with thin rings, bitts, deck fittings
  const dy = x => x<H0&&x>HE ? Math.max(ct(x),topY(x)) : topY(x), tilt = x => Math.atan((dy(x+.5)-dy(x-.5)));
  const access = (x,r=.45) => { const g = group(x,dy(x),0); g.rotation.z = tilt(x); cy(r+.42,r+.46,.12,24,walk,0,.05,0,g); cy(r,r+.06,.16,24,lid,0,.08,0,g); ring(0,.18,0,r+.28,.05,mark,g); bx(.5,.08,.09,light,0,.2,0,g); };
  access(-10.6); access(-24); access(37.5); access(47,.5); access(-43,.4);
  for(const x of [57,52,40.5,-20,-29]) for(const s of [1,-1]){ const cs = x>30, z = cs?1.6:cw(x)-1, y = cs?CY+Math.sqrt(R(x)**2-z*z):ct(x); if(z<.5) continue; const g = group(x,y,s*z); g.rotation.z = tilt(x); bx(1,.12,.35,rim,0,.03,0,g); for(const q of [-.3,.3]) cy(.1,.12,.32,12,light,q,.16,0,g); }
  for(const x of [55,50,42,-33]) { const g = group(x,dy(x),0); g.rotation.z = tilt(x); bx(.7,.12,.5,rim,0,.03,0,g); }
  for(const s of [1,-1]) skin(35.5,57,0,.19,.05,walk,s,12,2);
  for(const s of [1,-1]) for(let k=0;k<4;k++) for(const x of [53,-41]) { const y = 9.0+k*.38; if(side(x,y)>.6) bx(.32,.15,.12,mark,x,y,s*(side(x,y)+.01)); }
  // torpedo shutters shut flush, flank sonar panels, bilge keels
  for(const s of [1,-1]){ for(const [x,y] of [[56,5],[56.5,7.2]]) { const m = bx(2.8,.75,.12,seam,x,y,s*side(x,y)); m.rotation.y = s*Math.atan2(side(x-1,y)-side(x+1,y),2); }
    for(const x of [24,2,-14]) skin(x,x+7,1.42,1.72,.08,seam,s,2,3); for(const x of [44,-28]) for(let k=0;k<3;k++) bx(.8,.12,.5,slot,x+k*1.2,.35+(RM-R(x)),s*1.2); }

  // ===== SAIL: tall, upright leading edge, set right against the hump =====
  const ST = 20.4, SX0 = 19.9, SX1 = 32.6; vfin([[11.2,18.4,35.2,2.1],[12.05,19,34,1.75],[12.6,19.5,33.2,1.52],[13.4,SX0,SX1,1.4],[17,SX0+.25,SX1-.12,1.32],[19.7,SX0+.45,SX1-.25,1.24],[20.15,SX0+.6,SX1-.45,1.12],[ST,SX0+.9,SX1-.8,.9]],hull);
  vfin([[ST-.04,SX0+1.2,SX1-1.1,.83],[ST+.1,SX0+1.3,SX1-1.2,.79]],team);
  for(const y of [14.6,17.6]) vfin([[y,SX0+.05,SX1,1.38],[y+.06,SX0+.05,SX1,1.38]],seam);
  const fz = (x,o=0) => { const u = (SX1-.2-x)/(SX1-SX0-.55); return 1.26*8.55*1.17*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)+o; };
  for(const s of [1,-1]){
    // bridge windows round the leading edge
    for(const [a,b] of [[32.36,32.08],[31.98,31.45],[31.33,30.7]]) surf([18.95,19.45].map(y=>[a,(a+b)/2,b].map(x=>[x+.03,y,s*fz(x,.05)])),glass,root,s<0);
    for(let k=0;k<11;k++) bx(.42,.06,.12,light,22.6,12.9+k*.55,s*(fz(22.6)+.05)); bx(.8,1.6,.1,seam,28.6,13.9,s*(fz(28.6)+.09)); for(const q of [-.47,.47]) bx(.06,1.7,.12,light,28.6+q,13.9,s*(fz(28.6)+.09));
    for(const x of [24.6,26.2]) for(const y of [15.4,16.1]) bx(.9,.28,.1,slot,x,y,s*(fz(x)+.02)); bx(.24,.2,.2,grey,30.9,18.2,s*(fz(30.9)));
    for(const x of [23.6,27.2,30]) bx(.06,5.8,.06,seam,x,16.6,s*(fz(x)+.035));
    const f = group(27.4,17,s*1.1); f.name = 'plane_'+(s>0?1:2); hfin([[0,-1.6,1.6,.27],[s*2.2,-1.45,1.35,.23],[s*3.9,-1.3,1.1,.18],[s*4.1,-1.1,.8,.09]],casing,f,s>0); bx(.06,.3,3.2,seam,-.5,0,s*2.1,f); cy(.5,.5,.16,20,seam,0,0,s*.24,f).rotation.x = PI/2; bx(1.7,.06,.08,mark,-.15,.24,s*3.3,f); }
  bx(1.4,.12,.95,slot,30.1,ST+.09,0); bx(.05,.4,.95,glass,30.85,ST+.28,0); for(const s of [1,-1]) bx(1.4,.28,.06,hull,30.1,ST+.2,s*.5);
  for(const [x,r] of [[28.7,.28],[27,.36],[25.8,.26],[24.8,.3],[23.6,.2]]) { cy(r,r,.1,16,rim,x,ST+.12,0); cy(r*.7,r*.7,.14,16,light,x,ST+.12,0); }
  { const g = group(27.9,ST,0); g.name = 'mast_1'; cy(.2,.24,.5,14,rim,0,.2,0,g); cy(.12,.14,3.2,12,grey,0,1.8,0,g); cy(.17,.14,.55,14,light,0,3.6,0,g); bx(.08,.2,.18,glass,.16,3.65,0,g);
    const h = group(26.4,ST,0); h.name = 'mast_2'; cy(.22,.26,.5,14,rim,0,.2,0,h); cy(.13,.16,1.9,12,light,0,1.1,0,h); const r = group(0,2.15,0,h); r.name = 'radar_1'; cy(.1,.12,.25,12,rim,0,0,0,r); bx(.16,.2,1.5,grey,0,.2,0,r);
    const w = group(29.1,ST,-.35); w.name = 'mast_3'; cy(.025,.045,3.4,6,light,0,1.7,0,w); }

  // ===== TAIL: cruciform fins and seven-blade propeller =====
  vfin([[6.6,-62.2,-55.6,.5],[10,-62,-56.3,.42],[13.6,-61.7,-57.4,.32],[14.05,-61.5,-57.8,.18]],hull); vfin([[13.2,-61.76,-57.25,.36],[13.7,-61.7,-57.4,.33],[14.12,-61.45,-57.85,.18]],team);
  bx(.06,4.6,.5,seam,-59.9,11,0); for(const s of [1,-1]) for(let k=0;k<7;k++) bx(.3,.15,.1,mark,-58.6,9.7+k*.4,s*.35); cy(.05,.06,.8,8,light,-59.8,14.4,0); cy(.12,.12,.18,12,mark,-59.8,14.85,0);
  { const g = group(-59.2,4.3,0); g.name = 'rudder_1'; vfin([[1.2,-3,3,.48],[-2.2,-2.7,2.2,.38],[-3.7,-2.5,1.5,.25],[-3.9,-2.2,1.1,.08]],bottom,g); }
  for(const s of [1,-1]){ const g = group(-58.6,CY,s*.6); g.name = 'sternplane_'+(s>0?1:2); hfin([[0,-3.4,3.2,.5],[s*2.8,-3.2,2.3,.4],[s*5.2,-3,1.5,.28],[s*5.4,-2.8,1.2,.1]],bottom,g,s>0); }
  const pr = group(SE-.25,CY,0); pr.name = 'propeller_1'; add(memo('hb',()=>lathe([[0,-1.75],[.25,-1.5],[.55,-.7],[.72,.2],[.71,.6],[0,.6]])),brass,0,0,0,pr).rotation.z = -PI/2;
  for(let k=0;k<7;k++){ const b = group(0,0,0,pr); b.rotation.x = k*PI*2/7; const f = add(memo('bl',()=>{ const rows = []; for(let i=0;i<=8;i++){ const u = i/8, r = .5+2.5*u, c = .55+.75*Math.sin(u*PI*.8)*(1-u*.35)-(u>.9?.5:0), sk = 1.5*u*u, a = .95-.55*u; rows.push([[-c,-1],[0,-1],[c,1],[0,1],[-c,-1]].map(q=>{ const d = q[0], y = r, zz = sk+d*Math.sin(a), xx = d*Math.cos(a)+(q[0]===0?q[1]*.07:0); return [xx,y,zz]; })); } return surf(rows,null); }),brass,0,0,0,b); f.userData = {}; }
  // recognition bars across the bow and the after end of the hump
  for(const s of [1,-1]){ skin(58.2,59.4,0,.6,.11,team,s,2,5); surf([-15.2,-14.2].map(x=>[[x,ct(x)+.12,s*(cw(x)-.8)],[x,ct(x)+.14,0]]),team,root,s<0); }
}});
