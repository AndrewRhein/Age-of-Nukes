// DF-5B. Real size in metres, nose up. Groups: "missile" (origin at its base, lifts along Y; swap it into the silo) and "stand" (launch mount and umbilical tower; hide it in the game).
registerVehicle({ id:'icbm-df5', name:'DF-5B', nation:'China', role:'Two-stage liquid-fuel heavy silo ICBM, 33 m', zoom:.8, build(K){
  const {THREE, box, cyl, group, paint, M, mats, team}=K, PI=Math.PI, TAU=PI*2, cos=Math.cos, sin=Math.sin, N=48;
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
  // --- launch mount: heavy ring table over a flame opening, hold-down posts, umbilical tower with swing arms ---
  const stand=group(0,0,0); stand.name='stand'; m=group(0,2.9,0); m.name='missile';
  { const P=(g,mat,x,y,z,p=stand)=>K.add(g,mat,x,y,z,p), conc=paint(0x8e8a80), concD=paint(0x6b6860), gun=paint(0x3a4043), W=1.68*2.3+1.6, bx=(mat,w,h,d,x,y,z,p,b=.05)=>P(box(w,h,d,b),mat,x,y,z,p);
    P(cyl(W,W+.35,.6,8),conc,0,.3,0).rotation.y=PI/8; P(cyl(W*.86,W*.9,.25,8),concD,0,.7,0).rotation.y=PI/8; P(new THREE.TorusGeometry(W*.88,.09,6,8),team,0,.82,0).rotation.set(PI/2,0,PI/8+PI/8);
    P(cyl(1.68*1.05,1.68*1.05,.06,28),void0,0,.84,0); for(let i=0;i<20;i++){const a=i*TAU/20,g=group(0,.86,0,stand); g.rotation.y=a; bx(i%2?yel:blk,.34,.06,TAU*(1.68*1.3)/20,1.68*1.3,0,0,g,.01);}
    for(let i=0;i<8;i++){const g=group(0,0,0,stand); g.rotation.y=i*TAU/8+TAU/16; const h=2.9-.75; bx(gun,.34,h,.34,1.68*1.02,.8+h/2,0,g); const o=bx(steel,.16,h*1.15,.16,1.68*1.32,.75+h/2,0,g); o.rotation.z=.38; bx(steel,.7,.12,.6,1.68*1.2,.88,0,g);}
    P(new THREE.TorusGeometry(1.68*1.1,.17,8,40),gun,0,2.9-.02,0).rotation.x=PI/2; P(new THREE.TorusGeometry(1.68*1.24,.07,6,40),steel,0,2.9+.12,0).rotation.x=PI/2;
    for(let i=0;i<4;i++){const g=group(0,0,0,stand); g.rotation.y=i*PI/2+PI/4; bx(gun,.6,1.0,.8,1.68+.42,2.9+.35,0,g,.08); bx(steelL,.42,.3,.5,1.68+.16,2.9+.72,0,g); bx(red,.2,.16,.82,1.68+.66,2.9+.62,0,g,.02); const c=P(cyl(.11,.11,1.5,10),steelL,1.68+1.05,2.9-.15,0,g); c.rotation.z=.6; }
    for(let i=0;i<8;i++){const a=i*TAU/8+PI/8, x=cos(a)*W*.93,z=sin(a)*W*.93; P(cyl(.05,.07,.9,6),yel,x,1,z); P(new THREE.SphereGeometry(.1,8,6),M(0xff5a3c,{emissive:0xff3018,emissiveIntensity:.8}),x,1.5,z);}
    // tower
    const D=1.68+2.3, H=30, w=.85, T=group(-D,.6,0,stand); bx(gun,2.5,.5,2.5,0,.25,0,T); for(const [x,z] of [[-w,-w],[w,-w],[w,w],[-w,w]]) bx(gun,.2,H,.2,x,H/2+.3,z,T,.02);
    const n=Math.round(H/1.9), s=H/n; for(let i=1;i<=n;i++){const y=i*s+.3; for(const q of [-w,w]){ bx(steel,2*w,.12,.12,0,y,q,T,.01); bx(steel,.12,.12,2*w,q,y,0,T,.01);
      const L=Math.hypot(2*w,s), t=Math.atan2(s,2*w)*(i%2?1:-1); const a=bx(steel,L,.08,.08,0,y-s/2,q,T,.01); a.rotation.z=t; const b=bx(steel,.08,.08,L,q,y-s/2,0,T,.01); b.rotation.x=t; } if(i%3===0) bx(dark,2*w+.7,.08,2*w+.7,0,y+.06,0,T,.01); }
    for(let y=1;y<H;y+=.42) bx(steelL,.05,.05,.5,-w-.16,y,0,T,.01); for(const z of [-.27,.27]) bx(steelL,.05,H,.05,-w-.16,H/2+.3,z,T,.01);
    for(const z of [-.4,-.15,.1,.35]) P(cyl(.07,.07,H*.92,8),z<0?steelL:dark,w+.17,H*.46+.3,z,T);
    for(const f of [7.6, 17.4, 24.2]){ const y=f+2.9-.6, L=D-w-1.68-.02; bx(gun,L+.3,.16,.12,w+L/2-.1,y,.42,T,.02); bx(gun,L+.3,.16,.12,w+L/2-.1,y,-.42,T,.02); bx(gun,L+.1,.1,.1,w+L/2-.1,y-.75,0,T,.02); for(let k=0;k<4;k++){const o=bx(steel,.07,.95,.07,w+.15+k*L/4,y-.36,0,T,.01); o.rotation.x=k%2?.5:-.5;} bx(yel,.3,.62,1.1,w+L-.12,y,0,T,.05); bx(blk,.16,.4,.7,w+L+.0,y,0,T,.03);
      for(const z of [-.2,.2]){ const h=P(new THREE.TorusGeometry(L*.36,.06,6,14,PI),blk,w+L*.5,y+.05,z,T); h.rotation.x=PI; } }
    bx(dark,2.3,.2,2.3,0,H+.4,0,T); for(const [x,z] of [[-.8,.8],[.8,-.8]]){ bx(blk,.5,.35,.6,x,H+.66,z,T); bx(M(0xfff0c4,{emissive:0xffe2a0,emissiveIntensity:.9}),.06,.25,.5,x+.26,H+.66,z,T,.01);} P(cyl(.05,.07,2.2,6),steelL,-.5,H+1.5,-.5,T); P(new THREE.SphereGeometry(.13,8,6),M(0xff5a3c,{emissive:0xff3018,emissiveIntensity:.9}),-.5,H+2.65,-.5,T);
  }
  // --- missile ---
  const R=1.68;
  bells(4,.86,.36,.68,1.75,.2); S(dark,R,R,0,.5); S(bone,R,R,.5,18.2); patch(boneD,R,.6,18.1,14,12,.42); panels(R,.5,18.2,14); joint(R,18.15,60);
  for(let i=0;i<12;i++) put(cyl(.075,.075,1.5,6),steel,cos(i*TAU/12)*(R-.1),18.9,sin(i*TAU/12)*(R-.1)); for(let i=0;i<24;i++){const a=(i+.5)*TAU/24,o=put(cyl(.045,.045,1.65,6),steelL,cos(a)*(R-.13),18.9,sin(a)*(R-.13)); o.rotation.set(0,-a,0); o.rotateX(i%2?.33:-.33);} S(blk,1.0,1.0,18.1,19.7); S(burnt,.62,.95,18.25,19.2,.06);
  joint(R,19.65,60); S(bone,R,R,19.7,27.2); patch(boneD,R,19.9,27.1,14,5,.42); panels(R,19.75,27.2,14); joint(R,27.2,56,red); lathe(boneD,[[R,27.2],[1.3,28.6],[1.1,29.2]]); S(steel,1.1,1.1,29.1,29.3,.04); lathe(blk,[[1.1,29.2],[.98,30],[.6,31.8],[.2,32.8],[.01,33]]); S(red,.9,.86,30.45,30.65,.015); S(steelL,.26,.2,32.6,32.8,.02);
  for(let i=0;i<4;i++) if(i%2){ quad(blk,R,.6,5.2,i*TAU/4,TAU/4,.02); quad(blk,R,14.2,18,i*TAU/4,TAU/4,.02); } else { quad(blk,R,9.4,13.4,i*TAU/4,TAU/4,.02); quad(blk,R,20,23.4,i*TAU/4,TAU/4,.02); }
  fins(boneD,4,R,[[-.03,.4],[1.5,-.3],[1.5,1.1],[-.03,3.9]],.18,PI/4); fins(blk,4,R,[[1.3,-.25],[1.56,-.36],[1.56,1.12],[1.3,1.45]],.24,PI/4); soot(R,.02,2.8,38); streaks(R,18,5,24); streaks(R,27,3,16); seams(R,2.8,5.2,7,9.4,11.4,13.4,15.8,21.8,23.4,25.4); tb(R,7.7,.75); tb(R,24.4,.7); duct(steel,R,1,17.9,.3,.42,.26); duct(steel,R,1,17.9,.3+PI,.42,.26); duct(steel,R,19.9,27,.3,.3,.2); pipe(R,1,17.8,.68,.07); retros(R,17.4,6,.5); hatches(dark,R,20.7,6,.44,.55,.9); hatches(steel,R,16.6,4,.4,.5,1.2); text('5B',R,13.0,.6,1.2,red,true); text('DF-05',R,24.1,.35,.5,red); nuke(R,26.4,.72,.42);
}});
