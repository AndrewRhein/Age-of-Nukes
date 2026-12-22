registerVehicle({ id:'armory-rts', name:'Armory', nation:'United States', role:'Stores and issues weapons and ammunition', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  const PI = Math.PI;
  // ---------- materials ----------
  const brick = paint(0x9c3f2a), brickD = paint(0x7d3022), brickL = paint(0xb04c34), stone = paint(0xd9cba8), stoneD = paint(0xb5a681),
    roofA = paint(0x5f6b3c), roofB = paint(0x535e34), rib = paint(0x737f4b), deck = paint(0x4b4d4b), conc = paint(0xb9b2a2), concD = paint(0x9b9588),
    doorM = paint(0x49552f), doorD = paint(0x39432a), steelL = paint(0x9aa0a0), white = paint(0xeee9dc), brass = M(0xc79a3c,{roughness:.45,metalness:.25}), yellow = paint(0xd9a520);
  // ---------- helpers ----------
  const cache = {};
  const G = (k,f) => cache[k] || (cache[k] = f());
  const B = (w,h,d,b=.03) => G('b'+[w,h,d,b].map(v=>v.toFixed(3)),()=>box(w,h,d,b));
  const C = (a,b,h,s=12) => G('c'+[a,b,h,s].map(v=>v.toFixed(3)),()=>cyl(a,b,h,s));
  const bx = (w,h,d,m,x,y,z,p,b) => add(B(w,h,d,b),m,x,y,z,p);          // centred box
  const bb = (w,h,d,m,x,y,z,p,b) => add(B(w,h,d,b),m,x,y+h/2,z,p);      // box standing on y
  const shp = (pts) => new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
  const ext = (s,d) => { const g = new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:24}); return g; };
  const arcPts = (r,a0,a1,n,cy=0) => Array.from({length:n+1},(_,i)=>{ const a=a0+(a1-a0)*i/n; return [r*Math.cos(a),cy+r*Math.sin(a)]; });
  const ring = (ri,ro,d,a0=0,a1=PI,n=20) => G('r'+[ri,ro,d,a0,a1].map(v=>v.toFixed(3)),()=>ext(shp([...arcPts(ro,a0,a1,n),...arcPts(ri,a1,a0,n)]),d));
  const archGeo = (w,h,d) => G('a'+[w,h,d].map(v=>v.toFixed(3)),()=>ext(shp([[-w/2,0],[w/2,0],...arcPts(w/2,0,PI,14,h-w/2)]),d)); // round-topped slab, back at z=0
  // face group: local +Z points out of the wall, local X runs along it
  const face = (x,y,z,dir,p) => { const g = group(x,y,z,p); g.rotation.y = {px:PI/2,nx:-PI/2,pz:0,nz:PI}[dir]; return g; };
  // round-topped window
  function archWin(f,x,y,w,h,cols=2){
    const r = w/2, sp = y+h-r;
    add(archGeo(w,h,.06),mats.glass,x,y,0,f);
    add(ring(r,r+.3,.2),stone,x,sp,0,f);
    for(const s of [-1,1]) bb(.3,h-r,.2,stone,x+s*(r+.15),y,.1,f);
    bb(w+1,.24,.36,stone,x,y-.24,.18,f);
    bx(.36,.56,.34,stoneD,x,y+h+.18,.17,f);
    for(let i=1;i<cols;i++){ const u=-r+w*i/cols; bb(.09,h-r+Math.sqrt(r*r-u*u)-.03,.12,white,x+u,y,.06,f); }
    const n = Math.max(2,Math.round((h-r)/1.15)); for(let i=1;i<=n;i++) bx(w,.09,.13,white,x,y+(h-r)*i/n,.065,f);
  }
  // narrow slit window
  function slit(f,x,y,w,h){
    bb(w,h,.08,mats.glass,x,y,.04,f,0);
    for(const s of [-1,1]) bb(.2,h,.18,stone,x+s*(w/2+.1),y,.09,f);
    bb(w+.7,.22,.3,stone,x,y-.22,.15,f); bb(w+.7,.34,.26,stone,x,y+h,.13,f);
    bb(.07,h,.12,white,x,y,.07,f,0); bx(w,.07,.12,white,x,y+h/2,.075,f,0);
  }
  // crenellated parapet round a rectangle (outer size w along x, d along z)
  function crown(cx,cz,w,d,y,nx,nz,t=.7,ph=1.1,mh=1.2,p){
    for(const s of [-1,1]){
      bb(w,ph,t,brick,cx,y,cz+s*(d/2-t/2),p); bb(t,ph,d-2*t,brick,cx+s*(w/2-t/2),y,cz,p);
      bb(w+.16,.16,t+.2,stone,cx,y+ph,cz+s*(d/2-t/2),p); bb(t+.2,.16,d-2*t-.1,stone,cx+s*(w/2-t/2),y+ph,cz,p);
      const mer = (n,L,f,mw) => { for(let i=0;i<n;i++) f(-L/2+mw/2+(L-mw)*i/(n-1),mw); };
      mer(nx,w,(u,mw)=>{ bb(mw,mh,t,brickL,cx+u,y+ph+.16,cz+s*(d/2-t/2),p); bb(mw+.2,.24,t+.22,stone,cx+u,y+ph+.16+mh,cz+s*(d/2-t/2),p); },w/(nx*2-1)*1.18);
      mer(nz,d,(u,mw)=>{ if(Math.abs(u)>d/2-mw) return; bb(t,mh,mw,brickL,cx+s*(w/2-t/2),y+ph+.16,cz+u,p); bb(t+.22,.24,mw+.2,stone,cx+s*(w/2-t/2),y+ph+.16+mh,cz+u,p); },d/(nz*2-1)*1.18);
    }
  }
  // ---------- pad ----------
  const P = .3;
  bb(40,P,30,conc,0,0,0,undefined,.05);
  for(let i=-3;i<=3;i++) if(i) bb(.08,.04,1.0,concD,i*5.4,P,14.45), bb(.08,.04,1.0,concD,i*5.4,P,-14.45);
  // ---------- drill hall ----------
  const X0=-18.4, X1=10.5, HW=12.4, WT=P+8.6, A=12.9, RISE=8.2, R=(A*A+RISE*RISE)/(2*RISE), CY=WT+RISE-R, AM=Math.asin(A/R), XL=X1-X0, XC=(X0+X1)/2;
  bb(XL,WT-P,HW*2,brick,XC,P,0);
  bb(XL+.3,1.5,HW*2+.5,stoneD,XC,P,0); bb(XL+.36,.2,HW*2+.66,stone,XC,P+1.5,0);
  const seg = (r,d) => ext(shp(arcPts(r,PI/2-AM,PI/2+AM,40,0)),d);
  const alongX = (g,m,x,p) => { const o = add(g,m,x,CY,0,p); o.rotation.y = PI/2; return o; };
  alongX(seg(R,XL),roofB,X0);
  const nR=24, dx=XL/nR, ribG = ring(R-.1,R+.2,.16,PI/2-AM,PI/2+AM,40);
  for(let i=0;i<=nR;i++) alongX(ribG,rib,X0+dx*i-(i===nR?.16:i?.08:0));
  const onRoof = (x,a,h=0) => { const g = group(x,CY+(R+h)*Math.cos(a),(R+h)*Math.sin(a)); g.rotation.x = a; return g; };
  const panG = {}; // curved panels between ribs
  const pan = (i,a0,a1,h,m) => { const k=[a0,a1,h].join(); panG[k] = panG[k]||ring(R-.05,R+h,dx-.24,PI/2+a0,PI/2+a1,6); alongX(panG[k],m,X0+dx*i+.12); };
  for(let i=0;i<nR;i++) for(const s of [-1,1]){
    const q=(a,b)=> s>0?[a,b]:[-b,-a];
    pan(i,...q(.62,.8),.13,(i%6===0||i%6===5)?roofA:team);
    pan(i,...q(.81,.98),.09,roofA); pan(i,...q(.22,.36),.07,roofA);
    if(i%3===1){ const g=onRoof(X0+dx*(i+.5),s*.485,0); bx(dx*1.9,.5,2.9,steelL,0,.15,0,g); bx(dx*1.9-.3,.1,2.6,mats.glass,0,.44,0,g); for(const u of [-.8,0,.8]) bx(dx*1.9-.24,.08,.09,white,0,.5,u,g); bx(.09,.08,2.64,white,0,.51,0,g); }
    else pan(i,...q(.37,.6),.07,roofA);
  }
  // ridge monitor
  { const g=group(XC,CY+R-.5,0), L=XL-5; bb(L,2.1,4.4,brickD,0,0,0,g);
    for(const s of [-1,1]){ const f=face(0,0,s*2.2,s>0?'pz':'nz',g); const n=16; for(let i=0;i<n;i++){ const x=-L/2+L*(i+.5)/n; bx(L/n-.35,.9,.08,mats.glass,x,1.45,.04,f,0); bx(L/n-.25,.1,.16,white,x,1.95,.08,f); bx(L/n-.25,.1,.2,white,x,.96,.1,f); bx(.08,.9,.13,white,x,1.45,.07,f,0);} }
    const r2=(2.7*2.7+1)/2, a2=Math.asin(2.7/r2), cg=ext(shp(arcPts(r2,PI/2-a2,PI/2+a2,16)),L+.8), o=add(cg,roofA,-L/2-.4,2.1+1-r2,0,g); o.rotation.y=PI/2;
    const rg=ring(r2-.05,r2+.12,.14,PI/2-a2,PI/2+a2,16); for(let i=0;i<=16;i++){ const q=add(rg,rib,-L/2-.4+(L+.66)*i/16,2.1+1-r2,0,g); q.rotation.y=PI/2; }
    for(let i=0;i<5;i++){ const x=-L/2+L*(i+.5)/5; add(C(.62,.75,.7,14),steelL,x,3.35,0,g); add(C(.5,.5,.4,14),mats.dark,x,3.85,0,g); add(C(.3,1.0,.5,14),steelL,x,4.25,0,g); add(C(.12,.12,.3,8),steelL,x,4.6,0,g); }
  }
  // long side walls: buttressed bays, arched windows, team band, gutter
  const nB=7, bay=XL/nB;
  for(const s of [-1,1]){
    const f=face(XC,0,s*HW,s>0?'pz':'nz');
    bb(XL,.75,.14,team,0,WT-1.25,.07,f); bb(XL,.22,.3,stone,0,WT-1.5,.15,f); bb(XL,.3,.5,stone,0,WT-.42,.25,f);
    bx(XL,.24,.32,steelL,0,WT+.03,.72,f);
    for(let i=0;i<=nB;i++){ const x=-XL/2+bay*i, xx=Math.max(-XL/2+.6,Math.min(XL/2-.6,x));
      bb(1.2,2.3,1.5,stoneD,xx,P,.75,f); bb(1.0,3.2,1.1,brickD,xx,P+2.3,.55,f); bb(1.16,.24,1.3,stone,xx,P+5.5,.65,f); bb(1.0,1.6,.6,brickD,xx,P+5.74,.3,f); bb(1.2,.24,1.62,stone,xx,P+2.3,.81,f);
      add(C(.09,.09,WT-P-.2,8),steelL,xx+.75,P+(WT-P-.2)/2,.72,f); for(const y of [2.6,5,7.6]) bx(.3,.1,.7,steelL,xx+.75,y,.4,f);
    }
    for(let i=0;i<nB;i++){ const x=-XL/2+bay*(i+.5);
      if(s>0&&i===3||s<0&&i===2){ // side loading door with canopy
        bb(2.8,3.7,.4,doorM,x,P,.2,f); for(let k=0;k<7;k++) bx(2.8,.08,.1,doorD,x,P+.4+k*.48,.42,f); for(const q of [-1,1]) bb(.3,3.8,.6,stone,x+q*1.55,P,.3,f);
        bb(3.4,.35,.4,stone,x,P+3.8,.2,f); bb(3.5,.16,1.4,steelL,x,P+4.3,.7,f); bx(.12,.12,1.2,mats.steel,x-1.5,P+4.2,.6,f); bx(.12,.12,1.2,mats.steel,x+1.5,P+4.2,.6,f);
        bb(3.4,.14,1.2,concD,x,P,.6,f); slit(f,x-.7,P+5.1,.7,1.5); slit(f,x+.7,P+5.1,.7,1.5);
      } else { archWin(f,x-.0,P+2.35,2.0,4.2,3); }
      bb(bay-1.4,.18,.12,stone,x,P+2.0,.06,f); 
      bx(.22,.3,.25,mats.lamp,x,P+7.05-.2+.25,.13,f);
    }
  }
  // curved brick gables at both ends of the hall
  const gab = (x,out) => {
    const t=.8, r=R+.75, am=Math.asin(Math.min(.999,(HW+.35)/r)), g=ext(shp([[-HW-.35,WT-.6-CY],[HW+.35,WT-.6-CY],...arcPts(r,PI/2-am,PI/2+am,40)]),t);
    alongX(g,brick,x); alongX(ring(r-.02,r+.24,t+.3,PI/2-am,PI/2+am,40),stone,x-.15);
    alongX(ring(r-1.5,r-1.15,.16,PI/2-am+.13,PI/2+am-.13,40),stone,out<0?x-.16:x+t);
    for(let i=0;i<9;i++){ const a=-am*.86+am*1.72*i/8, m=group(x+t/2,CY+(r+.2)*Math.cos(a),(r+.2)*Math.sin(a)); m.rotation.x=a; bb(t,1.0,1.5,brickL,0,-.1,0,m); bb(t+.22,.22,1.7,stone,0,.9,0,m); }
  };
  gab(X1-1.2,1); gab(X0-.2,-1);
  // rear wall
  { const f=face(X0-.2,0,0,'nx');
    bb(24.8,WT-P-.4,.2,brick,0,P,-.1+.1,f); bb(25,1.6,.3,stoneD,0,P,.05,f);
    bb(17,.8,.14,team,0,WT-1.3,.17,f); bb(17.4,.2,.3,stone,0,WT-1.52,.2,f); bb(17.4,.2,.3,stone,0,WT-.48,.2,f);
    // fan window high in the gable
    const y=WT+.7; add(ring(.01,4.3,.08,0,PI,24),mats.glass,0,y,.02,f); add(ring(4.3,4.9,.3,0,PI,28),stone,0,y,0,f); bb(10,.4,.5,stone,0,y-.4,.2,f);
    for(let i=1;i<8;i++){ const a=PI*i/8, b=bx(4.3,.12,.14,white,2.15*Math.cos(a),y+2.15*Math.sin(a),.1,f); b.rotation.z=a; }
    for(const r of [1.4,2.9]) add(ring(r-.06,r+.06,.17,0,PI,24),white,0,y,.02,f);
    for(let i=0;i<=10;i++){ const a=PI*i/10, k=bx(.75,.5,.42,i%2?stone:stoneD,4.62*Math.cos(a),y+4.62*Math.sin(a),.2,f); k.rotation.z=a; }
    { const f2=group(0,0,.11,f); for(const x of [-7,7]) archWin(f2,x,P+2.3,1.8,3.9,2); }
    bb(5,4.7,.4,doorM,0,P,.14,f); for(let i=0;i<9;i++) bx(4.9,.1,.12,doorD,0,P+.35+i*.5,.36,f); for(const q of [-1,1]) bb(.5,4.8,.6,stone,q*2.7,P,.25,f); bb(6.2,.6,.55,stone,0,P+4.7,.22,f);
    for(const x of [-3.9,3.9]) bx(.3,.5,.4,mats.lamp,x,P+4.3,.3,f);
  }
  // rear corner turrets
  for(const s of [-1,1]){ const cx=-17.3, cz=s*12.5, w=3.9, H=13.6; bb(w,H-P,w,brick,cx,P,cz); bb(w+.4,2.2,w+.4,stoneD,cx,P,cz); bb(w+.5,.22,w+.5,stone,cx,P+2.2,cz);
    for(const y of [8.2,11.0]) bb(w+.24,.28,w+.24,stone,cx,y,cz); bb(w+.2,.8,w+.2,team,cx,11.5,cz); bb(w+.5,.7,w+.5,stone,cx,12.9,cz); bb(w-.6,.2,w-.6,deck,cx,H,cz);
    crown(cx,cz,w+.6,w+.6,H,3,3,.5,.7,.9);
    for(const d of ['nx',s>0?'pz':'nz','px']){ const f=face(cx+(d==='nx'?-w/2:d==='px'?w/2:0),0,cz+(d.endsWith('z')?s*w/2:0),d); if(d!=='px') slit(f,0,3.8,.7,2.6); if(d!=='px') slit(f,0,8.95,.7,1.5); }
  }
  // ---------- gatehouse ----------
  const GX=16.4, GT=15.4, gw=12.6;
  bb(GX-1.6-9.2,GT-P,gw,brick,(GX-1.6+9.2)/2,P,0);
  { // front skin with a true arched opening
    const dw=3.5, sp=5.4, s=shp([[-gw/2,0],[-dw,0],[-dw,sp],...arcPts(dw,PI,0,24,sp),[dw,0],[gw/2,0],[gw/2,GT-P],[-gw/2,GT-P]]);
    const f=face(GX-1.6,P,0,'px'); add(ext(s,1.6),brick,0,0,0,f);
    const o=group(0,0,1.6,f); // outer face
    const wedge=box(1.15,.72,.45,.04); for(let i=0;i<=16;i++){ const a=PI*i/16, k=add(wedge,i%2?stone:stoneD,(dw+.5)*Math.cos(a),sp+(dw+.5)*Math.sin(a),.12,o); k.rotation.z=a; }
    for(const q of [-1,1]) for(let i=0;i<8;i++) bb(i%2?.8:1.1,.66,.4,i%2?stone:stoneD,q*(dw+(i%2?.4:.55)),i*.67,.1,o);
    bb(1.1,1.7,.75,stone,0,sp+dw-.05,.25,o);
    // olive armoured doors deep in the arch
    add(archGeo(dw*2-.06,sp+dw-.03,.12),doorM,0,0,.05,f); bb(.12,sp+dw-.1,.12,mats.dark,0,0,.17,f);
    for(const q of [-1,1]){ for(let r=0;r<4;r++) for(let c=0;c<2;c++){ bb(1.35,1.15,.12,doorD,q*(.95+c*1.55),.35+r*1.4,.2,f); for(const u of [-.5,.5]) for(const v of [.2,.95]) bx(.12,.12,.1,steelL,q*(.95+c*1.55)+u,.35+r*1.4+v,.29,f,0); }
      for(const y of [.18,3.0,5.9]) bx(3.1,.16,.16,steelL,q*1.75,y,.22,f); bx(.12,1.2,.25,brass,q*.3,2.6,.3,f); }
    // sign ARMORY in raised letters on a stone tablet
    bb(9.6,1.75,.22,stone,0,sp+dw+1.55-.0,.08,o); 
    const F={A:['01110','10001','11111','10001','10001'],R:['11110','10001','11110','10010','10001'],M:['10001','11011','10101','10001','10001'],O:['01110','10001','10001','10001','01110'],Y:['10001','01010','00100','00100','00100']};
    const c=.24, y0=sp+dw+1.55+.27; [...'ARMORY'].forEach((ch,n)=>F[ch].forEach((row,r)=>{ for(let i=0;i<5;i++) if(row[i]==='1'&&row[i-1]!=='1'){ let e=i; while(row[e+1]==='1') e++; bb(c*(e-i+1),c+.002,.12,brickD,(n-2.5)*1.5+(i+e-4)/2*c,y0+(4-r)*c,.22,o,0); } }));
    // crossed rifles on a stone shield, breaking the parapet
    const sy=GT-P+2.25, sh=shp([[-2.5,1.9],[2.5,1.9],[2.5,-.3],[1.7,-1.6],[0,-2.5],[-1.7,-1.6],[-2.5,-.3]]), sh2=shp([[-2.15,1.58],[2.15,1.58],[2.15,-.2],[1.45,-1.35],[0,-2.1],[-1.45,-1.35],[-2.15,-.2]]);
    bb(6.4,4.55,1.2,brick,0,GT-P-.05,-.6,o); bb(6.8,.3,1.5,stone,0,GT-P+4.5,-.6,o);
    add(ext(sh,.24),stone,0,sy,-.02,o); add(ext(sh2,.12),team,0,sy,.22,o);
    for(const q of [-1,1]){ const r=group(0,sy+.05,.4+(q>0?.13:0),o); r.scale.x=q; const rr=group(0,0,0,r); rr.rotation.z=.72; rr.scale.set(.86,.86,1);
      bx(1.0,.44,.12,white,-1.45,-.1,0,rr); bx(1.5,.24,.12,white,-.3,0,0,rr); bx(1.9,.12,.12,white,1.2,.05,0,rr); bx(.2,.5,.12,white,-.65,-.32,0,rr); bx(.24,.6,.12,white,-.1,-.36,0,rr); bx(.1,.2,.12,white,1.95,.17,0,rr,0); }
    for(const q of [-1,1]){ slit(o,q*5.4,sp+dw+2.0-.4,.55,1.4); bx(.45,.7,.5,mats.lamp,q*4.95,sp+dw-.6,.2,o); }
    // corbel course
    for(let i=0;i<14;i++) bb(.45,.7,.45,stone,-5.85+i*.9,GT-P-1.3,.15,o); bb(gw,.3,.7,stone,0,GT-P-.62,.3,o);
  }
  { const y=GT; for(const z of [-4.8,4.8]) for(const u of [-1,0,1]){ if(Math.abs(z+u)<3.3) continue; bb(.8,1.6,.95,brickL,GX-.35,y,z+u*1.55); bb(1,.22,1.1,stone,GX-.35,y+1.6,z+u*1.55); }
    bb(5.2,.12,gw-.4,deck,12.2,GT-.02,0); for(const z of [-3,3]){ bb(1.9,1.1,1.9,steelL,12.4,GT+.05,z); add(C(.65,.65,.16,16),mats.dark,12.4,GT+1.2,z); bx(1.4,.06,.1,steelL,12.4,GT+1.3,z); bx(.1,.06,1.4,steelL,12.4,GT+1.31,z); } }
  // ---------- twin towers ----------
  const TW=8, TH=22.4, TX=14.35;
  for(const s of [-1,1]){
    const cz=s*10.3, T=group(TX,0,cz);
    bb(TW,TH-P,TW,brick,0,P,0,T);
    K.frustum([[-4.35,-4.35],[4.35,-4.35],[4.35,4.35],[-4.35,4.35]],[[-4.12,-4.12],[4.12,-4.12],[4.12,4.12],[-4.12,4.12]],P,P+3.0,stoneD,T);
    bb(TW+.5,.3,TW+.5,stone,0,P+3,0,T);
    for(const y of [8.8,14.6]) bb(TW+.3,.36,TW+.3,stone,0,y,0,T);
    bb(TW+.24,1.35,TW+.24,team,0,18.1,0,T); bb(TW+.36,.24,TW+.36,stone,0,17.86,0,T); bb(TW+.36,.24,TW+.36,stone,0,19.45,0,T);
    for(let i=0;i<13;i++){ const y=4.4+i*1.0; if(Math.abs(y-8.95)>.4&&Math.abs(y-14.8)>.4) bb(TW+.08,.1,TW+.08,brickD,0,y,0,T); }
    for(const a of [-1,1]) for(let i=0;i<7;i++){ bb(.62,.62,.12,brickD,-3.6+i*1.2,21.95,a*4.47,T); bb(.12,.62,.62,brickD,a*4.47,21.95,-3.6+i*1.2,T); }
    // quoins up every corner
    for(const a of [-1,1]) for(const b of [-1,1]) for(let i=0;i<21;i++){ const y=3.7+i*.68; if(y>17.3) break; const l=i%2; bb(l?1.3:.85,.6,l?.85:1.3,i%2?stone:stoneD,a*(TW/2-(l?1.3:.85)/2+.09),y,b*(TW/2-(l?.85:1.3)/2+.09),T); }
    // corbels and projecting head
    bb(TW+1.0,.5,TW+1.0,stone,0,21.0,0,T); bb(TW+.9,TH-21.5+.02,TW+.9,brick,0,21.48,0,T);
    for(const d of ['px','nx','pz','nz']){ const f=face(d==='px'?4:d==='nx'?-4:0,0,d==='pz'?4:d==='nz'?-4:0,d,T);
      for(let i=0;i<8;i++){ const x=-3.5+i; bb(.5,.75,.42,stone,x,20.25,.2,f); bb(.38,.45,.26,stoneD,x,19.8,.13,f); }
      const outer = d==='px' || d===(s>0?'pz':'nz');
      if(outer){ archWin(f,0,4.3,1.9,3.5,2); archWin(f,0,10.2,1.9,3.5,2); for(const x of [-2.2,2.2]){ slit(f,x,4.6,.6,2.4); slit(f,x,10.5,.6,2.4);} for(const x of [-1.7,0,1.7]) slit(f,x,15.35,.7,1.8);
        const v=G('vent',()=>cyl(.1,.1,.3,8)); for(const x of [-2.9,2.9]) bx(.35,.5,.35,mats.lamp,x,8.0,.2,f); }
      else if(d==='nx') for(const x of [-1.7,0,1.7]) slit(f,x,15.35,.7,1.8);
      else for(const x of [-1.7,0,1.7]) slit(f,x,19.45-3.9,.7,1.7);
    }
    crown(0,0,TW+1.1,TW+1.1,TH,5,5,.8,1.0,1.4,T);
    bb(TW-.6,.14,TW-.6,deck,0,TH,0,T);
    // roof hatch house with olive hipped cap
    bb(3.6,1.9,3.6,brickD,0,TH,0,T); K.frustum([[-2.2,-2.2],[2.2,-2.2],[2.2,2.2],[-2.2,2.2]],[[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]],TH+1.9,TH+4.0,roofA,T); bb(4.5,.18,4.5,stone,0,TH+1.78,0,T);
    add(C(.12,.18,1.1,8),steelL,0,TH+4.4,0,T); add(G('ball',()=>new THREE.SphereGeometry(.28,10,8)),brass,0,TH+5.0,0,T);
    for(const a of [-1,1]){ bx(.1,1.4,.8,doorD,a*1.83,TH+.85,0,T); bx(1.6,.8,.1,mats.dark,0,TH+1.1,a*1.83,T); for(let i=0;i<4;i++) bx(1.6,.08,.16,steelL,0,TH+.8+i*.2,a*1.85,T); }
    // great brass artillery shell on a stone plinth beside the door
    const S=group(18.15,0,s*5.0); bb(2.5,.5,2.5,stoneD,0,P,0,S); bb(2.15,.5,2.15,stone,0,P+.5,0,S);
    let y=P+1; const c=(a,b,h,m)=>{ add(C(a,b,h,20),m,0,y+h/2,0,S); y+=h; };
    c(1.0,1.0,.22,brass); c(.84,.84,.16,mats.dark); c(.93,.96,3.1,brass); c(.99,.99,.2,steelL); c(.9,.93,.5,doorM); c(.94,.94,.3,yellow);
    const pr=[.9,.86,.76,.6,.38,.2]; for(let i=0;i<5;i++) c(pr[i+1],pr[i],.46,doorM); c(.1,.24,.4,brass);
  }
  // ---------- entrance ramp ----------
  bb(3.3,.12,7,concD,18.25,P,0); for(const z of [-3.3,3.3]) bb(3.3,.05,.2,yellow,18.25,P+.12,z);
  for(let i=0;i<5;i++) bb(.1,.05,6.2,conc,17+i*.62,P+.11,0);
}});
