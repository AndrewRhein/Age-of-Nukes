// Missile silo: 84 x 84 m (7 tiles). Raised hardened launch complex with an open shaft, two sliding blast-door halves and the missile standing in it.
// Named groups for animation, same names as the game's current silo: east, west (slide along X; closed = position.x 0), missile (lifts along Y).
registerVehicle({ id:'silo-rts', name:'Missile Silo', zoom:.85, nation:'United States', role:'Hardened launch complex with sliding blast doors', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team, root}=K, PI=Math.PI, TAU=PI*2, cos=Math.cos, sin=Math.sin;
  const Y1=7, Y2=13, RS=12, OPEN=15.6;                                   // lower tier, upper deck, shaft radius, door travel
  const C={conc:paint(0xb3ada0), concL:paint(0xc9c3b5), concD:paint(0x8d887d), deck:paint(0x9a968b), deckL:paint(0xaca79b), dark:paint(0x3a3d3f), steel:paint(0x6f777b), steelL:paint(0x99a1a4), olive:paint(0x5c6440), oliveD:paint(0x454c31), blk:paint(0x1c1e1f), pit:M(0x2a2d2f,{roughness:.9}),
    yel:M(0xf2b727,{roughness:.65}), white:M(0xf3f1e9,{roughness:.6}), red:M(0xc9321f,{roughness:.6}), glass:M(0x1d4d60,{roughness:.2,metalness:.3}), glow:M(0xfff0c0,{emissive:0xffdf96,emissiveIntensity:.9}), hot:M(0xff9a3c,{emissive:0xff7a1a,emissiveIntensity:.8}), hred:M(0xff5a48,{emissive:0xff2a18,emissiveIntensity:.8})};
  const cache={}, bx=(w,h,d,b=0)=>cache[[w.toFixed(3),h.toFixed(3),d.toFixed(3),b]]??=(b?box(w,h,d,b):new THREE.BoxGeometry(w,h,d));
  const B=(m,x0,x1,y0,y1,z0,z1,b=0,p)=>add(bx(x1-x0,y1-y0,z1-z0,b),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);
  const oct=(w,c)=>[[w,-w+c],[w,w-c],[w-c,w],[-w+c,w],[-w,w-c],[-w,-w+c],[-w+c,-w],[w-c,-w]];      // chamfered square (x,z)
  // sloped tier with a round hole for the shaft
  function tier(bot,top,y0,y1,hole,m,mt){
    const v=[]; for(let i=0;i<bot.length;i++){const j=(i+1)%bot.length,a=[bot[i][0],y0,bot[i][1]],b=[bot[j][0],y0,bot[j][1]],c=[top[j][0],y1,top[j][1]],d=[top[i][0],y1,top[i][1]]; v.push(...a,...c,...b,...a,...d,...c);}
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(v.length/3*2).fill(0),2)); g.computeVertexNormals(); add(g,m,0,0,0);
    const s=new THREE.Shape(top.map(p=>new THREE.Vector2(p[0],-p[1]))); s.holes.push(new THREE.Path().absarc(0,0,hole,0,TAU,true)); const c=new THREE.ExtrudeGeometry(s,{depth:.4,bevelEnabled:false,curveSegments:24}); c.rotateX(-PI/2); add(c,mt,0,y1-.4,0);
  }
  const ring=(m,r0,r1,y0,y1,a0=0,a1=TAU,p)=>{const s=new THREE.Shape(); s.absarc(0,0,r1,a0,a1,false); if(a1-a0>6.28) s.holes.push(new THREE.Path().absarc(0,0,r0,0,TAU,true)); else s.absarc(0,0,r0,a1,a0,true);
    const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:a1-a0>6.28?48:a1-a0>1?24:4}); g.rotateX(-PI/2); return add(g,m,0,y0,0,p);};

  // ===== tiers =====
  B(C.concD,-42,42,0,.5,-42,42);
  tier(oct(41,15),oct(38,14),.3,Y1,RS+.6,C.conc,C.concD); tier(oct(33.5,15),oct(31,14),Y1-.2,Y2,RS+.6,C.conc,C.deck);
  const edges=o=>o.map((p,i)=>{const q=o[(i+1)%8];return {x:(p[0]+q[0])/2,z:(p[1]+q[1])/2,len:Math.hypot(q[0]-p[0],q[1]-p[1]),a:Math.atan2(-(q[1]-p[1]),q[0]-p[0])};});
  const along=(m,o,y,h,t,segs=1,gap=0,out=0)=>edges(o).forEach(e=>{const g=group(e.x,y,e.z); g.rotation.y=e.a; const L=e.len/segs; for(let k=0;k<segs;k++) add(bx(L-gap,h,t),m,-e.len/2+(k+.5)*L,0,-out,g);});
  along(C.concD,oct(38.1,14),Y1+.45,1.1,.9); along(team,oct(38.6,14.2),Y1-.75,1.5,.6,5,.35); along(C.concD,oct(31.1,14),Y2+.4,1,.8); along(team,oct(31.6,14.2),Y2-.8,1.4,.6,4,.35);
  // sloped buttresses + deep panels on the lower walls
  edges(oct(39.5,14.5)).forEach((e,i)=>{const g=group(e.x,0,e.z); g.rotation.y=e.a; const n=Math.round(e.len/5); for(let k=0;k<=n;k++){const o=add(bx(1.5,6.2,2.2,.12),C.concL,-e.len/2+1+k*(e.len-2)/n,3.3,0,g); o.rotation.x=.42;}
    for(let k=0;k<n;k++){const o=add(bx((e.len-2)/n-2.4,2.6,.5),k%2?C.concD:C.dark,-e.len/2+1+(k+.5)*(e.len-2)/n,2.9,.1,g); o.rotation.x=.42;}});

  // ===== shaft =====
  add(new THREE.CylinderGeometry(RS+.6,RS+.6,Y2-.6,40,1,true),(()=>{const m=C.pit.clone();m.side=THREE.BackSide;return m;})(),0,Y2/2-.1,0); add(cyl(RS+.6,RS+.6,.5,40),C.dark,0,.7,0);
  for(let i=0;i<24;i++){const a=i*TAU/24; const o=add(bx(.5,Y2-1,.9),i%2?C.steel:C.concD,cos(a)*(RS+.35),Y2/2,-sin(a)*(RS+.35)); o.rotation.y=a; }
  for(const y of [4,7.2,10.4]){ ring(C.steelL,RS-.7,RS+.65,y,y+.3); for(let i=0;i<16;i++){const a=(i+.5)*TAU/16; add(new THREE.SphereGeometry(.28,8,6),C.hot,cos(a)*(RS-.45),y+.45,sin(a)*(RS-.45));} }
  ring(C.steel,RS,RS+1.3,Y2-.1,Y2+1.3); for(let i=0;i<40;i++) ring(i%2?C.yel:C.blk,RS+1.3,RS+3.3,Y2-.1,Y2+.22,i*TAU/40,(i+1)*TAU/40);
  for(let i=0;i<32;i++){const a=(i+.5)*TAU/32; add(cyl(.2,.2,.35,6),C.steelL,cos(a)*(RS+.65),Y2+1.4,sin(a)*(RS+.65));}

  // deck: slab joints, inspection plates and painted keep-clear marks
  for(let i=0;i<16;i++){const a=(i+.5)*TAU/16, g=group(0,0,0); g.rotation.y=a; const e=Math.min(30,30/Math.max(Math.abs(cos(a)),Math.abs(sin(a))),36.5/(Math.abs(cos(a))+Math.abs(sin(a)))+3); B(C.concD,RS+3.4,e,Y2-.05,Y2+.08,-.12,.12,0,g);}
  ring(C.concD,20.6,20.9,Y2-.05,Y2+.08); ring(C.white,24.6,25.2,Y2-.05,Y2+.1,PI*.26,PI*.74); ring(C.white,24.6,25.2,Y2-.05,Y2+.1,PI*1.26,PI*1.74);
  for(const s of [-1,1]){ for(let k=0;k<3;k++) for(const q of [-1,1]){const o=add(bx(3.4,.12,.8),C.yel,q*1.05,Y2+.05,s*(17.6+k*1.9)); o.rotation.y=q*s*.72;} for(const x of [-9,9]) { B(C.deckL,x-2.4,x+2.4,Y2-.05,Y2+.3,s*26.6-1.7,s*26.6+1.7,.05); B(C.steel,x-1.9,x+1.9,Y2+.2,Y2+.42,s*26.6-1.2,s*26.6+1.2,.04); } }

  // ===== blast doors: two half discs on rails =====
  const DR=RS+2.6, trefoil=(p,x,y,z,s)=>{ add(cyl(s*1.32,s*1.32,.18,28),C.yel,x,y,z,p); add(cyl(s*.24,s*.24,.3,16),C.blk,x,y+.08,z,p);
    for(let k=0;k<3;k++){const a=k*TAU/3+PI/2; const g=ring(C.blk,s*.4,s*1.12,y+.02,y+.24,a-PI/6,a+PI/6,p); g.position.x=x; g.position.z=z;} };
  for(const s of [1,-1]){
    const g=group(s*OPEN,0,0); g.name=s>0?'east':'west'; const a0=s>0?-PI/2:PI/2, y=Y2+1.55;
    ring(C.steel,.01,DR,y,y+2.6,a0,a0+PI,g); ring(C.oliveD,.01,DR-1.2,y+2.5,y+3.1,a0,a0+PI,g); ring(C.steelL,DR-1.25,DR+.15,y+2.5,y+2.85,a0,a0+PI,g);
    for(let i=0;i<20;i++) ring(i%2?C.yel:C.blk,DR-.1,DR+.3,y+.5,y+2.1,a0+i*PI/20,a0+(i+1)*PI/20,g);
    for(let i=0;i<11;i++) B(i%2?C.yel:C.blk,s>0?-.35:0,s>0?0:.35,y+.3,y+2.4,-DR+.8+i*(2*DR-1.6)/11,-DR+.8+(i+1)*(2*DR-1.6)/11,0,g);            // toothed meeting edge
    for(const z of [-9.4,9.4]) B(C.steelL,s>0?.4:-7.6,s>0?7.6:-.4,y+3,y+3.7,z-.5,z+.5,.08,g);
    trefoil(g,s*6.6,y+3.2,0,3.9); B(team,s>0?.3:-1.7,s>0?1.7:-.3,y+3,y+3.4,-11.6,11.6,0,g);
    for(let i=0;i<15;i++){const a=a0+(i+.5)*PI/15; add(cyl(.28,.32,.4,6),C.steelL,cos(a)*(DR-.6),y+3,-sin(a)*(DR-.6),g);}
    for(const z of [-10,10]) for(const x of [2,6]) { const w=add(cyl(.6,.6,.8,12),C.blk,s*x,y-.5,z,g); w.rotation.x=PI/2; }
    for(const z of [-10,10]){ B(C.steel,s>0?3:-30,s>0?30:-3,Y2-.1,Y2+.4,z-1.1,z+1.1); B(C.steelL,s>0?3:-30,s>0?30:-3,Y2+.35,Y2+.48,z-.28,z+.28); B(C.red,s>0?29.6:-30.8,s>0?30.8:-29.6,Y2,Y2+2,z-.9,z+.9,.1); }
    // hydraulic rams that push the door
    for(const z of [-4,4]){ const x=s*29.8; B(C.olive,s>0?29.2:-32,s>0?32:-29.2,Y2-.1,Y2+3,z-1.2,z+1.2,.15); }
  }

  // ===== missile: Titan II, enlarged 1.92x for RTS scale; the group lifts straight up =====
  { const {THREE, box, cyl, group, paint, M, mats, team}=K, PI=Math.PI, TAU=PI*2, cos=Math.cos, sin=Math.sin, N=48;
  const bone=paint(0xd6d3c8), boneD=paint(0xbdbab0), blk=paint(0x1a1c1e), blk2=paint(0x26292b), dark=paint(0x34383a), steel=paint(0x737b7f), steelL=paint(0xa0a7aa), yel=M(0xd99f24,{roughness:.7}), red=M(0xa81f14,{roughness:.6}), bell=M(0x4c4641,{roughness:.4,metalness:.55}), burnt=M(0x6d4f3b,{roughness:.45,metalness:.5}), sootA=paint(0x232120), sootB=paint(0x3c3834), stencil=M(0xe9e6da,{roughness:.8}), void0=M(0x070707);
  let m; const cg={}, geo=(k,f)=>cg[k]??=f(); let sd=11; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const put=(g,mat,x,y,z,p=m)=>K.add(g,mat,x,y,z,p);
  // --- hull ---
  const S=(mat,r0,r1,y0,y1,g=0)=>put(new THREE.CylinderGeometry(r1+g,r0+g,y1-y0,N),mat,0,(y0+y1)/2,0);
  const lathe=(mat,p)=>put(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),N),mat,0,0,0);
  const quad=(mat,r,y0,y1,a,w,g=.012)=>{const h=y1-y0, o=put(geo(['q',(r+g).toFixed(3),h.toFixed(3),w.toFixed(4)],()=>new THREE.CylinderGeometry(r+g,r+g,h,Math.max(1,Math.ceil(w/.13)),1,true,0,w)),mat,0,(y0+y1)/2,0); o.rotation.y=a; return o;};
  const rivets=(r,y,n,s=.045)=>{for(let i=0;i<n;i++){const a=i*TAU/n; const o=put(geo('rv'+s,()=>new THREE.BoxGeometry(s,s,s)),steelL,cos(a)*(r+.012),y,-sin(a)*(r+.012)); o.rotation.y=a;}};
  const joint=(r,y,n=40,mat=steel)=>{S(mat,r,r,y-.09,y+.09,.035); rivets(r+.03,y,n);};                                       // bolted flange
  const seams=(r,...ys)=>ys.forEach(y=>S(blk2,r,r,y-.02,y+.02,.01));
  const panels=(r,y0,y1,n,o=0)=>{for(let i=0;i<n;i++) quad(blk2,r,y0,y1,o+i*TAU/n,.03/r,.01);};                               // vertical skin seams
  const patch=(mat,r,y0,y1,n,rows,p)=>{const h=(y1-y0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++) if(rnd()<p) quad(mat,r,y0+j*h+.03,y0+(j+1)*h-.03,i*TAU/n+.02,TAU/n-.04,.006);};
  const ribs=(mat,r0,r1,y0,y1,n)=>{const h=y1-y0,t=Math.atan2(r1-r0,h); for(let i=0;i<n;i++){const g=group(0,0,0,m); g.rotation.y=i*TAU/n; const o=put(geo(['rb',h.toFixed(2)],()=>new THREE.BoxGeometry(.09,h,.07)),mat,(r0+r1)/2+.03,(y0+y1)/2,0,g); o.rotation.z=-t;}};
  const check=(mat,r,y0,y1,n,rows=2)=>{const h=(y1-y0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++) if((i+j)%2) quad(mat,r,y0+j*h,y0+(j+1)*h,i*TAU/n,TAU/n,.016);};
  const soot=(r,y,h,n=30)=>{for(let i=0;i<n;i++){const a=i*TAU/n+rnd()*.08; quad(sootB,r,y,y+h*(.55+.45*rnd()),a,TAU/n*.8,.016); quad(sootA,r,y,y+h*(.2+.3*rnd()),a+.03,TAU/n*.95,.02);}};
  const streaks=(r,y,h,n,mat=sootB)=>{for(let i=0;i<n;i++) quad(mat,r,y-h*(.3+.7*rnd()),y,rnd()*TAU,.02+.03*rnd(),.009);};
  // --- fittings ---
  const duct=(mat,r,y0,y1,a,w=.24,d=.2)=>{const g=group(0,0,0,m); g.rotation.y=a; const L=y1-y0,k=Math.max(2,Math.round(L/1.6)); put(box(d,L,w,.04),mat,r+d*.3,(y0+y1)/2,0,g); put(box(d*1.2,.4,w*1.25,.08),mat,r+d*.3,y1,0,g); put(box(d*1.2,.4,w*1.25,.08),mat,r+d*.3,y0,0,g);
    for(let i=0;i<=k;i++){ put(geo('dc'+d+w,()=>new THREE.BoxGeometry(d*1.35,.1,w*1.7)),steel,r+d*.3,y0+L*i/k,0,g); } };
  const pipe=(r,y0,y1,a,t=.05)=>{const g=group(0,0,0,m); g.rotation.y=a; put(cyl(t,t,y1-y0,6),steel,r+t*.8,(y0+y1)/2,0,g); for(let y=y0+.3;y<y1;y+=1.3) put(geo('pc'+t,()=>new THREE.BoxGeometry(t*3,.07,t*4)),dark,r+t*.6,y,0,g);};
  const hatches=(mat,r,y,n,w=.34,h=.42,o=0)=>{for(let i=0;i<n;i++){const g=group(0,0,0,m); g.rotation.y=o+i*TAU/n; put(geo('hf'+w+h,()=>new THREE.BoxGeometry(.05,h+.1,w+.1)),steel,r+.0,y,0,g); put(geo('hp'+w+h,()=>new THREE.BoxGeometry(.08,h,w)),mat,r+.005,y,0,g); for(const [q,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]) put(geo('hb',()=>new THREE.BoxGeometry(.03,.04,.04)),steelL,r+.05,y+q*(h/2-.05),t*(w/2-.05),g);}};
  const retros=(r,y,n,o=0)=>{for(let i=0;i<n;i++){const g=group(0,0,0,m); g.rotation.y=o+i*TAU/n; const q=put(cyl(.1,.13,.75,10),dark,r+.1,y,0,g); q.rotation.z=.12; put(new THREE.ConeGeometry(.1,.25,10),dark,r+.055,y+.48,0,g); put(cyl(.1,.06,.16,10),burnt,r+.16,y-.44,0,g); put(box(.14,.5,.3,.03),steel,r+.03,y,0,g);}};
  const fins=(mat,n,r,pts,t=.12,o=0)=>{for(let i=0;i<n;i++){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]+r,p[1]))); const e=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}); e.translate(0,0,-t/2); put(e,mat,0,0,0).rotation.y=o+i*TAU/n;}};
  // engine: contoured bell with stiffening hoops, dark throat, heat-shield collar
  const bells=(n,off,rt,rb,h,top,mat=bell,o=PI/4)=>{for(let i=0;i<n;i++){const a=i*TAU/n+o,g=group(n>1?cos(a)*off:0,top-h,n>1?sin(a)*off:0,m); const rr=t=>rb+(rt-rb)*Math.pow(t,1.7);
    put(new THREE.LatheGeometry(Array.from({length:9},(_,k)=>new THREE.Vector2(rr(k/8),h*k/8)),24),mat,0,0,0,g); for(const t of [0,.18,.4,.65]) put(new THREE.TorusGeometry(rr(t)+.01,.028+.02*(t===0),6,24),t?burnt:steelL,0,h*t,0,g).rotation.x=PI/2; put(cyl(rb*.9,rb*.9,.03,24),void0,0,.03,0,g); put(cyl(rt*1.25,rt*1.25,.16,18),dark,0,h,0,g);}};
  const ogive=(mat,r,y0,y1,tip,pw=.6,k=14)=>{const f=t=>tip+(r-tip)*Math.pow(1-t,pw); lathe(mat,[...Array.from({length:k+1},(_,i)=>[f(i/k),y0+(y1-y0)*i/k]),[.004,y1+tip*.4]]); return y=>f((y-y0)/(y1-y0));};
  const nring=(mat,f,y,h=.05,g=.012)=>S(mat,f(y-h/2),f(y+h/2),y-h/2,y+h/2,g);
  const split=(f,y0,y1,n,o=0,mat=blk2)=>{const k=10,h=(y1-y0)/k; for(let i=0;i<n;i++) for(let j=0;j<k;j++){const a=f(y0+j*h),b=f(y0+(j+1)*h); const q=put(new THREE.CylinderGeometry(b+.012,a+.012,h,1,1,true,0,.04/Math.max(.2,a)),mat,0,y0+(j+.5)*h,0); q.rotation.y=o+i*TAU/n;}};   // shroud split lines
  const rv=(x,y,z,r,h)=>{const g=group(x,y,z,m); put(cyl(r*1.02,r*1.08,.12,18),steelL,0,.06,0,g); put(new THREE.CylinderGeometry(r*.16,r,h,20),blk,0,.1+h/2,0,g); put(new THREE.SphereGeometry(r*.165,10,6),steelL,0,.1+h,0,g); put(cyl(r*.83,r*.86,.05,20),red,0,.1+h*.2,0,g);};
  const tb=(r,y,h=.55)=>{S(team,r,r,y,y+h,.022); S(team,r,r,y-.26,y-.13,.022); S(team,r,r,y+h+.13,y+h+.26,.022);};                 // team colour: one band with two pinstripes
  const FONT={0:'757575757',1:'262227',A:'25755',C:'74447',D:'65556',E:'74647',F:'74644',G:'74557',I:'72227',L:'44447',M:'57755',N:'65555',O:'75557',P:'75744',R:'65655',S:'74717',T:'72222',U:'55557',V:'55552',X:'55255',Y:'55222',H:'55755',K:'55655',B:'65656',W:'55775','-':'00700',' ':'00000'}; Object.assign(FONT,{0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'74757',7:'71122',8:'75757',9:'75717'});
  const text=(s,r,y,a,sz,mat=stencil,vert=false)=>{[...s].forEach((c,i)=>{const f=FONT[c]; if(!f) return; const p=sz/5, w=p/r; [...f].forEach((d,j)=>{const b=parseInt(d,8).toString(2).padStart(3,'0'); let k=0; while(k<3){ if(b[k]==='0'){k++;continue;} let e=k; while(e<3&&b[e]==='1') e++; const col=vert?k:i*4+k, row=vert?i*6.2+j:j; quad(mat,r,y-(row+1)*p,y-row*p,a+col*w,(e-k)*w,.03); k=e; } }); });};
  const nuke=(r,y,a,s=.3)=>{const g=group(0,0,0,m); g.rotation.y=a-PI/2; const d=put(cyl(s,s,.03,20),yel,r+.03,y,0,g); d.rotation.z=PI/2; const c=put(cyl(s*.18,s*.18,.05,10),blk,r+.04,y,0,g); c.rotation.z=PI/2; for(let k=0;k<3;k++){const sh=new THREE.Shape(); const q=k*TAU/3+PI/2; sh.absarc(0,0,s*.86,q-PI/6,q+PI/6,false); sh.absarc(0,0,s*.3,q+PI/6,q-PI/6,true); const e=new THREE.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:false,curveSegments:5}); e.rotateY(PI/2); put(e,blk,r+.035,y,0,g);}};
  m=group(0,5,0); m.name='missile'; m.scale.setScalar(1.92);
  const al=paint(0x7d8689), al2=paint(0x8b9497), al3=paint(0x6b7376), R=1.52;
  bells(2,.74,.34,.74,1.95,.35,burnt); for(const a of [PI/4+PI/2,5*PI/4+PI/2]) { put(cyl(.32,.42,.7,14),dark,cos(a)*.7,.1,sin(a)*.7); put(cyl(.09,.09,1.5,8),steelL,cos(a)*.5,-.5,sin(a)*.5); } S(dark,R,R,0,.45); joint(R,.45,56); S(al,R,R,.45,10); patch(al2,R,.6,9.9,14,8,.38); patch(al3,R,.6,9.9,14,8,.16); panels(R,.45,10,14); joint(R,10,56); S(al,R,R,10,19.6); patch(al2,R,10.2,19.5,14,8,.38); patch(al3,R,10.2,19.5,14,8,.16); panels(R,10,19.6,14);
  joint(R,19.55,56); S(blk,R,R,19.6,21.4); check(bone,R,19.75,21.25,16); joint(R,21.45,56); S(al,R,R,21.4,27.2); patch(al2,R,21.6,27.1,14,5,.38); patch(al3,R,21.6,27.1,14,5,.16); panels(R,21.5,27.2,14); joint(R,27.2,52,red); lathe(al3,[[R,27.2],[1.1,28.1],[.82,28.5]]); ribs(dark,R-.03,1.12,27.28,28.05,36); S(steel,.82,.82,28.45,28.65,.05); rivets(.88,28.55,28);
  lathe(blk,[[.82,28.6],[.76,29.2],[.42,31],[.14,31.7],[.01,31.8]]); S(red,.71,.67,29.45,29.62,.02); S(dark,.56,.53,30.3,30.4,.02); S(steelL,.2,.14,31.52,31.7,.02);
  soot(R,.02,3,38); streaks(R,9.8,4,24); streaks(R,19.4,4.6,24); streaks(R,27,3,18); seams(R,1.7,2.9,4.1,5.3,6.5,7.7,8.9,11.2,12.4,13.6,14.8,16,17.2,18.4,22.6,23.8,25,26.2); tb(R,8,.8); tb(R,24.2,.65); for(const a of [.35,.35+PI]) duct(al3,R,.9,19.3,a,.4,.26); duct(al3,R,21.7,26.9,.35,.32,.2); pipe(R,.9,19.2,.75,.07); pipe(R,.9,19.2,.9,.05); retros(R,20.5,8,.2); hatches(dark,R,18.8,8,.4,.5,.3); hatches(steel,R,22.3,6,.44,.55,.4); hatches(dark,R,1.3,6,.4,.5,.1); text('62',R,17.4,.52,1.4,blk2,true); text('DANGER',R,6.6,.28,.36,red); text('B-70',R,26.6,.4,.45,blk2); nuke(R,23.2,.74,.36);
  }
  for(let k=0;k<4;k++){const g=group(0,0,0); g.rotation.y=k*PI/2+PI/4; B(C.steel,2.5,4.6,1.8,5.6,-.55,.55,.1,g); B(C.red,2.7,4.8,5.0,5.5,-.6,.6,.05,g);}
  add(cyl(5.4,6,1.1,28),C.steel,0,1.4,0);                                                         // launch table in the shaft
  for(let k=0;k<4;k++){const a=k*PI/2+PI/4, g=group(0,0,0); g.rotation.y=a;                       // steadying arms folded onto the collar and touching the hull
    B(C.yel,2.98,RS+.8,Y2-1.2,Y2-.5,-.45,.45,.06,g); B(C.steel,2.92,3.8,Y2-2.2,Y2+.3,-.8,.8,.08,g); B(C.olive,RS-.4,RS+1.6,Y2-1.8,Y2+2.2,-1,1,.1,g); }

  // ===== corner exhaust vents (big louvred flame ducts) =====
  for(const sx of [-1,1]) for(const sz of [-1,1]){ const g=group(sx*23.2,Y1,sz*23.2+0); g.rotation.y=Math.atan2(-sz,sx);
    B(C.concD,5.0,12.6,-.2,5.2,-6,6,.2,g); B(C.concL,4.8,12.9,5,6,-6.3,6.3,.15,g); B(C.blk,5.8,12,5.9,6.15,-5.4,5.4,0,g);
    for(let i=0;i<9;i++){const o=add(bx(.2,1.3,10.6),C.steelL,6.3+i*.66,6.35,0,g); o.rotation.z=-.7;}
    for(const z of [-5.75,5.75]) B(C.yel,5.4,12.4,5.95,6.7,z-.3,z+.3,0,g); B(team,12.5,12.95,2.2,4.4,-5,5,0,g); for(let i=0;i<5;i++) B(C.dark,12.45,12.8,.3,1.6,-4.6+i*2,-3.4+i*2,0,g); }

  // ===== launch-control block on the street side: blast portal, slits, radome, mast =====
  B(C.conc,31,41.4,0,11.5,-11,11,.3); B(C.concL,30.6,41.8,11.3,12.5,-11.6,11.6,.2); B(team,41.3,41.75,8.9,10.6,-10.4,10.4); B(C.blk,41.2,41.6,.5,6.9,-3.6,3.6);
  for(let k=0;k<2;k++){ B(C.olive,41.4,41.85,.6,6.6,k?.08:-3.3,k?3.3:-.08,.06); for(let i=0;i<3;i++) B(C.steelL,41.7,41.98,1.4+i*1.9,1.8+i*1.9,k?.4:-3,k?3:-.4); }
  for(let i=0;i<8;i++) B(i%2?C.yel:C.blk,41.3,41.9,6.9,7.7,-4+i,-3+i); for(const s of [-1,1]) for(let i=0;i<7;i++) B(i%2?C.yel:C.blk,41.3,41.9,.5+i*.92,1.42+i*.92,s*3.8-.3,s*3.8+.3);
  for(const s of [-1,1]) for(let i=0;i<2;i++){ B(C.concL,41.2,41.7,3.6,6,s*(6.2+i*3)-1.2,s*(6.2+i*3)+1.2); B(C.glass,41.5,41.85,4.2,5.4,s*(6.2+i*3)-.95,s*(6.2+i*3)+.95); }
  for(const s of [-1,1]) for(let i=0;i<3;i++) B(C.glass,33+i*2.8,35+i*2.8,8,9.6,s>0?10.8:-11.25,s>0?11.25:-10.8);
  add(cyl(3,3.2,1.6,20),C.concD,36.4,13.2,5.6); add(cyl(3.05,3.05,.5,20),team,36.4,14.2,5.6); add(new THREE.IcosahedronGeometry(3.3,2),C.white,36.4,16.4,5.6);
  { const x=36.4,z=-6.2; B(C.concD,x-1.8,x+1.8,12.4,13.2,z-1.8,z+1.8,.1); for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const o=add(cyl(.11,.16,15,6),C.red,x+a*.72,20.4,z+b*.72); o.rotation.set(-b*.05,0,a*.05);} 
    B(C.red,x-.55,x+.55,26.3,26.7,z-.55,z+.55);
    for(let k=0;k<9;k++){const w=2.1-k*.17,y=13.6+k*1.6; for(const r of [0,1]) for(const q of [-1,1]) B(k%2?C.white:C.red,r?x-w/2:x+q*w/2-.07,r?x+w/2:x+q*w/2+.07,y,y+.14,r?z+q*w/2-.07:z-w/2,r?z+q*w/2+.07:z+w/2);} add(cyl(.08,.1,4,6),C.steelL,x,28.3,z); add(new THREE.SphereGeometry(.42,10,8),C.hred,x,30.4,z); add(cyl(.9,.9,.35,14),C.white,x+.9,24,z).rotation.z=PI/2; }
  for(const [x,z] of [[33.4,0],[33.4,3]]){ B(C.steelL,x-1.1,x+1.1,12.4,14,z-1.1,z+1.1,.1); add(cyl(.8,.8,.12,14),C.blk,x,14.05,z); }

  // ===== rear plant: propellant spheres/tanks in cradles and a pipe ring round the upper tier =====
  for(const z of [-9.6,0,9.6]){ const t=add(new THREE.CylinderGeometry(2.5,2.5,6.4,24),C.white,-35.2,Y1+3.4,z); t.rotation.x=PI/2; for(const s of [-1,1]){const h=add(new THREE.SphereGeometry(2.5,20,12),C.white,-35.2,Y1+3.4,z+s*3.2); h.scale.z=.4; B(C.olive,-37.4,-33,Y1-.1,Y1+2.2,z+s*2-.4,z+s*2+.4,.06);} const b=add(new THREE.CylinderGeometry(2.56,2.56,1.3,24),team,-35.2,Y1+3.4,z); b.rotation.x=PI/2; B(C.steel,-32.9,-30.4,Y1+3.1,Y1+3.7,z-.3,z+.3); }
  B(C.steel,-32.9,-32.3,Y1+2.8,Y1+3.4,-13.5,13.5);
  // stairs up both flanks, floodlights, railings, hatches
  for(const s of [-1,1]){ for(let i=0;i<14;i++) B(C.steelL,-3.6,-.2,0+i*.5,.5+i*.5,s>0?41.9-i*.36-.4:-41.9+i*.36,s>0?41.9-i*.36:-41.9+i*.36+.4); for(let i=0;i<12;i++) B(C.steelL,.6,3.4,Y1+i*.5,Y1+.5+i*.5,s>0?35.6-i*.36-.4:-35.6+i*.36,s>0?35.6-i*.36:-35.6+i*.36+.4); 
    for(const x of [-14,14]){ add(cyl(.22,.3,9,8),C.steel,x,Y1+4.4,s*36.4); B(C.blk,x-1.6,x+1.6,Y1+8.6,Y1+10,s*36.4-.35,s*36.4+.35,.06); for(const d of [-.8,.8]) B(C.glow,x+d-.6,x+d+.6,Y1+8.8,Y1+9.8,s>0?s*36.4-.5:s*36.4+.3,s>0?s*36.4-.3:s*36.4+.5); }
    for(const x of [-8,8]) { add(cyl(1.5,1.7,.7,16),C.oliveD,x,Y1+.3,s*36.2); add(new THREE.TorusGeometry(.6,.1,6,14),C.steelL,x,Y1+.75,s*36.2).rotation.x=PI/2; } }
  along(C.yel,oct(30.7,14),Y2+1.9,.14,.14); edges(oct(30.7,14)).forEach(e=>{const g=group(e.x,Y2+.9,e.z); g.rotation.y=e.a; const n=Math.round(e.len/2.4); for(let k=0;k<=n;k++) add(bx(.14,2,.14),C.yel,-e.len/2+k*e.len/n,0,0,g);});
  for(let i=0;i<12;i++){const a=i*TAU/12+PI/12; if(Math.abs(sin(a))<.6) continue; const x=cos(a)*21,z=sin(a)*21; add(cyl(.9,1,.9,12),C.steel,x,Y2+.35,z); add(new THREE.SphereGeometry(.45,10,8),C.hred,x,Y2+1,z); }
}});
