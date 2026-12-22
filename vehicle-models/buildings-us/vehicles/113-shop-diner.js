registerVehicle({ id:'shop-diner', name:'Chrome Diner', nation:'United States', role:'1950s stainless-steel diner with a giant three-sided roof sign', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats, team} = K, PI=Math.PI;
  const chrome=M(0xaab4b9,{roughness:.32,metalness:.2}), chromeD=M(0x737f85,{roughness:.4,metalness:.15}), red=M(0xc4231c,{roughness:.45}),
    redD=M(0x8a1712,{roughness:.6}), cream=paint(0xf1e8d2), mint=paint(0x62a893), mintD=paint(0x4a8977), black=M(0x1c1d1f), white=M(0xf6f2e6),
    glow=M(0xfff3cf,{emissive:0xffdf96,emissiveIntensity:.55}), bulb=M(0xffe9a6,{emissive:0xffcf5a,emissiveIntensity:.8}), glass=mats.glass,
    warm=M(0x3f7f94,{roughness:.3}), conc=paint(0xb9b2a3), concD=paint(0x968f82), grey=paint(0xa9adaa), dark=mats.dark, steel=mats.steel;

  // ---- rounded-rectangle path, walked front -> +Z -> back -> -Z ; at(s) gives point + outward normal
  function path(x0,x1,hz,rf,rb){
    const S=[]; let L=0; const line=(ax,az,bx,bz,nx,nz)=>{const l=Math.hypot(bx-ax,bz-az); S.push({l,s0:L,f:t=>[ax+(bx-ax)*t,az+(bz-az)*t,nx,nz]}); L+=l;};
    const arc=(cx,cz,r,a0)=>{const l=r*PI/2; S.push({l,s0:L,arc:1,f:t=>{const a=a0+t*PI/2; return [cx+Math.cos(a)*r,cz+Math.sin(a)*r,Math.cos(a),Math.sin(a)];}}); L+=l;};
    line(x1,0,x1,hz-rf,1,0); arc(x1-rf,hz-rf,rf,0); line(x1-rf,hz,x0+rb,hz,0,1); arc(x0+rb,hz-rb,rb,PI/2);
    line(x0,hz-rb,x0,-hz+rb,-1,0); arc(x0+rb,-hz+rb,rb,PI); line(x0+rb,-hz,x1-rf,-hz,0,-1); arc(x1-rf,-hz+rf,rf,PI*1.5); line(x1,-hz+rf,x1,0,1,0);
    const at=s=>{s=((s%L)+L)%L; const g=S.find(g=>s<=g.s0+g.l+1e-9)||S[S.length-1]; return g.f((s-g.s0)/g.l);};
    const P=[]; S.forEach(g=>{const n=g.arc?12:1; for(let i=0;i<n;i++) P.push(g.f(i/n));});
    return {L,at,P};
  }
  // skin lofted round a path; prof = [[inset,y],...]
  function loft(p,prof,mat,cap){
    const pos=[],uv=[],P=p.P,n=P.length, v=(i,k)=>{const q=P[i%n],o=prof[k][0]; return [q[0]-q[2]*o,prof[k][1],q[1]-q[3]*o];};
    const tri=(...a)=>a.forEach(q=>{pos.push(...q); uv.push(q[0]+q[1]*.3,q[2]+q[1]*.7);});
    for(let k=0;k<prof.length-1;k++) for(let i=0;i<n;i++){const a=v(i,k),b=v(i+1,k),c=v(i+1,k+1),d=v(i,k+1); tri(a,d,c); tri(a,c,b);}
    if(cap){const k=prof.length-1,c=[0,prof[k][1],0]; for(let i=0;i<n;i++) tri(c,v(i+1,k),v(i,k));}
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
    return add(g,mat);
  }
  const put=(p,s,off,y,geo,mat)=>{const [x,z,nx,nz]=p.at(s),m=add(geo,mat,x+nx*off,y,z+nz*off); m.rotation.y=Math.atan2(nx,nz); return m;};
  const each=(p,step,fn,ph=0)=>{const n=Math.round(p.L/step); for(let i=0;i<n;i++) fn((i+ph)*p.L/n,i,p.L/n);};
  const tube=(p,off,y,r,mat)=>loft(p,[[-off+.02,y-r],[-off-r*.8,y-r*.6],[-off-r,y],[-off-r*.8,y+r*.6],[-off+.02,y+r]],mat);
  function ribs(p,step,prof,w,t,mat,skip){
    const G=prof.slice(1).map((q,k)=>{const a=prof[k],du=a[0]-q[0],dy=q[1]-a[1],l=Math.hypot(du,dy); return {g:new THREE.BoxGeometry(w,l+.04,t),phi:Math.atan2(du,dy),o:-(a[0]+q[0])/2,y:(a[1]+q[1])/2};});
    each(p,step,s=>{const [x,z,nx,nz]=p.at(s); if(skip&&skip(x,z)) return; const g=group(x,0,z); g.rotation.y=Math.atan2(nx,nz); G.forEach(e=>{add(e.g,mat,0,e.y,e.o,g).rotation.x=e.phi;});},.5);
  }

  // ---- lettering
  const LT={D:[.7,[[0,0],[.42,0],[.7,.25],[.7,.75],[.42,1],[0,1]],[[.2,.19],[.36,.19],[.5,.32],[.5,.68],[.36,.81],[.2,.81]]], I:[.22,[[0,0],[.22,0],[.22,1],[0,1]]],
    N:[.72,[[0,0],[.2,0],[.2,.6],[.52,0],[.72,0],[.72,1],[.52,1],[.52,.4],[.2,1],[0,1]]], E:[.6,[[0,0],[.6,0],[.6,.19],[.2,.19],[.2,.41],[.52,.41],[.52,.59],[.2,.59],[.2,.81],[.6,.81],[.6,1],[0,1]]],
    R:[.7,[[0,0],[.2,0],[.2,.36],[.3,.36],[.48,0],[.7,0],[.5,.4],[.68,.52],[.68,.86],[.54,1],[0,1]],[[.2,.55],[.42,.55],[.48,.6],[.48,.77],[.42,.81],[.2,.81]]]};
  function word(w,h,x,y,z,par,d,face,back){
    const gap=.2; let tot=-gap; for(const c of w) tot+=LT[c][0]+gap; let cx=-tot/2;
    for(const c of w){ const V=q=>q.map(a=>new THREE.Vector2((a[0]+cx)*h,(a[1]-.5)*h)), sh=new THREE.Shape(V(LT[c][1])); if(LT[c][2]) sh.holes.push(new THREE.Path(V(LT[c][2])));
      if(back) add(new THREE.ExtrudeGeometry(sh,{depth:d*.4,bevelEnabled:true,bevelThickness:.02,bevelSize:h*.045,bevelSegments:1}),back,x,y,z,par);
      add(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),face,x,y,z+.03,par); cx+=LT[c][0]+gap; }
  }

  // ================= pad =================
  const pad=path(-21.9,21.9,15.9,9.5,2.5); loft(pad,[[0,0],[0,.2],[.08,.26]],conc,true);
  const A=path(-20.9,19.3,14.7,12,4), B=path(-16,14.6,11,9.6,7.6);
  each(pad,2.6,s=>put(pad,s,-.5,.27,box(.05,.03,.95,0),concD));

  // ================= ground floor =================
  loft(A,[[-.12,.2],[-.12,.7],[0,.75]],black);
  loft(A,[[0,.7],[0,1.9],[.3,1.95],[.3,4.9],[0,4.95],[0,7.3],[.45,7.3],[.45,6.9]],chrome);
  loft(A,[[.27,1.95],[.27,4.9]],glass);
  loft(A,[[.4,6.9],[.4,6.92]],mint,true);
  const front=(x,z)=>x>17&&Math.abs(z)<2.9, kdoor=(x,z)=>x<-20&&Math.abs(z)<4.2;
  tube(A,0,1.0,.13,red); tube(A,0,1.36,.13,red); tube(A,.02,1.93,.14,chromeD);
  { const fl=box(.1,.98,.12,.02); each(A,.62,s=>{const [x,z]=A.at(s); if(!front(x,z)&&!kdoor(x,z)) put(A,s,.04,1.24,fl,chromeD);}); }
  { const mu=box(.16,2.98,.34,.03), tr=box(1.75,.09,.2,.02), bl=box(1.5,.62,.08,0), hd=box(1.5,.09,.1,0);
    each(A,1.95,(s,i,st)=>{const [x,z]=A.at(s),[x2,z2]=A.at(s+st/2); if(!front(x,z)&&!kdoor(x,z)) put(A,s,-.14,3.42,mu,chrome);
      if(!front(x2,z2)&&!kdoor(x2,z2)){ put(A,s+st/2,-.2,4.05,tr,chrome); put(A,s+st/2,-.25,4.55,bl,i%2?white:red); put(A,s+st/2,-.26,2.62,hd,redD); put(A,s+st/2,-.27,2.25,box(1.3,.62,.1,0),red);} }); }
  { const j=box(.05,.5,.1,0), q=box(.24,.24,.05,0); each(A,1.3,s=>{put(A,s,.4,7.32,j,chromeD);}); each(A,1.95,(s)=>{const [x,z]=A.at(s); if(!front(x,z)&&!kdoor(x,z)) put(A,s,.03,4.92,box(.34,.3,.16,.04),chromeD);}); each(B,1.0,s=>{put(B,s,.02,7.72,q,chromeD).rotation.z=PI/4;}); }
  // fascia: neon tube, checkerboard, team band, neon tube, chrome bullnose
  tube(A,.06,4.98,.14,red);
  loft(A,[[0,5.12],[-.05,5.14],[-.05,6.26],[0,6.28]],white);
  { const t=box(.55,.55,.06,0); each(A,.56,(s,i)=>put(A,s,.06,i%2?5.42:5.98,t,black)); }
  loft(A,[[0,6.3],[-.1,6.34],[-.1,7.12],[0,7.16]],team);
  tube(A,.1,6.3,.1,chrome); loft(A,[[-.08,7.12],[-.34,7.18],[-.42,7.32],[-.34,7.46],[.1,7.52],[.45,7.5],[.45,6.9]],chrome);
  tube(A,.38,7.32,.08,red);

  // ================= entrance =================
  { const V=path(17.5,21.1,2.9,1.5,.2);
    loft(V,[[0,.25],[0,.8],[.12,.82],[.12,4.7],[0,4.75],[0,5.0]],chrome); loft(V,[[.09,.85],[.09,4.68]],warm);
    [-1.5,0,1.5].forEach(z=>add(box(.12,3.9,.12,.02),chrome,21.02,2.78,z));
    [-.75,.75].forEach(z=>{ add(box(.07,2.5,1.34,.02),red,21.04,1.62,z); add(box(.08,1.9,.96,.02),glass,21.05,1.78,z); add(box(.1,.1,1.44,.02),chrome,21.04,2.98,z); add(cyl(.035,.035,1.1,6),chrome,21.12,1.6,z-Math.sign(z)*.52); });
    [1.2,2.0,2.8].forEach(x=>[-1,1].forEach(k=>add(box(.1,3.9,.1,.02),chrome,16.8+x,2.78,k*2.83)));
    const C=path(17,21.85,3.7,2.6,.3); loft(C,[[.5,4.85],[0,4.95],[0,5.6],[.4,5.75]],red,true); tube(C,0,5.1,.09,chrome); tube(C,0,5.5,.09,chrome); loft(C,[[.5,4.86],[3,4.84]],glow);
    each(C,.62,s=>{const [x]=C.at(s); if(x>18.5) put(C,s,.03,5.3,new THREE.SphereGeometry(.12,6,5),bulb);});
    add(box(1.2,.14,4.4,.03),concD,21.2,.3,0);
    // round clock over the door
    const g=group(19.55,6.6,0); g.rotation.y=PI/2; const c=(r,h,m,z)=>{add(cyl(r,r,h,28),m,0,0,z,g).rotation.x=PI/2;};
    c(1.62,.5,red,0); c(1.42,.56,chrome,0); c(1.24,.62,white,0); for(let i=0;i<12;i++){const a=i*PI/6; add(box(.1,.24,.06,0),black,Math.sin(a)*1.02,Math.cos(a)*1.02,.32,g).rotation.z=-a;}
    let h=add(box(.11,.7,.05,0),black,.24,.18,.35,g); h.rotation.z=-.92; h=add(box(.08,.95,.05,0),black,-.32,.28,.39,g); h.rotation.z=.85; }

  // ================= upper dining deck =================
  loft(B,[[0,6.85],[0,8.1],[.25,8.15],[.25,10.2],[0,10.25],[0,10.9]],chrome); loft(B,[[.22,8.15],[.22,10.2]],glass);
  tube(B,0,7.55,.13,red); tube(B,0,7.92,.13,red); tube(B,.02,10.35,.12,red);
  loft(B,[[0,10.45],[-.08,10.48],[-.08,10.95],[0,11]],team);
  { const mu=box(.15,2.06,.3,.03), tr=box(1.7,.08,.16,.02); each(B,1.9,(s,i,st)=>{put(B,s,-.1,9.18,mu,chrome); put(B,s+st/2,-.16,9.55,tr,chrome);}); }
  { const RP=[[-.75,11],[-.85,11.25],[-.55,11.6],[.35,11.95],[1.8,12.25],[3.8,12.5],[6.2,12.62]];
    loft(B,[[0,10.92],[-.75,11],...RP.slice(1)],chrome,true); ribs(B,1.55,RP,.13,.12,chromeD); tube(B,.84,11.25,.08,red); }

  // ================= three-sided roof sign =================
  { const T=[[10.2,0],[-4.6,10.3],[-4.6,-10.3]], y0=13.55, H=6, ym=y0+H/2, mx=(10.2-9.2)/3;
    const inset=k=>T.map(([x,z])=>[mx+(x-mx)*k,z*k]);
    K.plate(inset(.99),y0,y0+H,redD); K.plate(inset(.8),y0+H-.1,y0+H+.16,cream);
    for(const k of [.93,.68]) { const q=inset(k); q.forEach((a,i)=>{const b=q[(i+1)%3],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=add(box(l,.3,k>.9?1.3:.35,.03),k>.9?team:red,(a[0]+b[0])/2,y0+H+.13+(k>.9?0:.1),(a[1]+b[1])/2); m.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);}); }
    T.forEach(([x,z])=>{ add(cyl(.42,.42,H+.8,14),chrome,x,ym,z); add(new THREE.SphereGeometry(.55,12,8),red,x,y0+H+.6,z); [y0-.2,y0+H+.2].forEach(y=>add(cyl(.55,.55,.25,14),chromeD,x,y,z)); });
    const E=[[1,0],[0,2],[2,1]]; const sp=new THREE.SphereGeometry(.17,6,5);
    E.forEach(([i,j],q)=>{ const a=T[i],b=T[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]),g=group((a[0]+b[0])/2,ym,(a[1]+b[1])/2); g.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      add(box(l-.6,H-.5,.3,.03),red,0,0,.05,g); [-1,1].forEach(k=>{add(box(l,.36,.62,.05),chrome,0,k*(H/2-.05),.1,g); const n=Math.round(l/.62); for(let e=1;e<n;e++) add(sp,bulb,-l/2+e*l/n,k*(H/2-.05),.44,g); add(box(l-1.2,.1,.12,.02),glow,0,k*(H/2-.55),.24,g);});
      word('DINER',q<2?4.15:4.4,0,0,.2,g,.42,glow,redD);
      // scaffold legs and braces down to the roof
      const n=6; for(let e=0;e<=n;e++){const u=(-l/2+.6)+e*(l-1.2)/n; add(cyl(.11,.11,2.0,6),steel,u,-H/2-.75,-.5,g); if(e<n){const w=(l-1.2)/n, d=add(box(Math.hypot(w,1.1),.1,.1,0),steel,u+w/2,-H/2-.62,-.5,g); d.rotation.z=(e%2?1:-1)*Math.atan2(1.1,w);} }
      add(box(l-1,.14,.14,0),steel,0,-H/2-.05,-.5,g); });
    // hatch, roof vents and sign transformer box
    add(box(1.3,.3,1.3,.05),chromeD,-1.6,y0+H+.25,-3.2); add(box(1.05,.12,1.05,.03),red,-1.6,y0+H+.42,-3.2);
    // atomic starburst on the front corner
    const S=group(mx,y0+H+.1,0); add(cyl(.5,.9,.7,12),chrome,0,.3,0,S); add(cyl(.13,.2,3,8),chrome,0,1.9,0,S); const c=group(0,4.3,0,S); add(new THREE.SphereGeometry(.85,14,10),team,0,0,0,c);
    const sg=new THREE.ConeGeometry(.16,1.7,6), tip=new THREE.SphereGeometry(.19,6,5), up=new THREE.Vector3(0,1,0);
    for(let i=0;i<26;i++){const y=1-2*(i+.5)/26,r=Math.sqrt(1-y*y),a=i*2.39996,v=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r); if(y<-.8) continue; const m=add(sg,i%2?chrome:red,v.x*1.55,v.y*1.55,v.z*1.55,c); m.quaternion.setFromUnitVectors(up,v); add(tip,bulb,v.x*2.38,v.y*2.38,v.z*2.38,c);} }

  // ridge of the top roof behind the sign: three streamlined ventilators and a cable duct
  [-7.2,-9.6,-12].forEach((x,i)=>{ const y=[12.6,12.45,12.15][i]; add(box(1.5,.35,3.6,.06),chromeD,x,y+.1,0); add(cyl(.75,.75,3.4,12,1),chrome,x,y+.3,0).rotation.x=PI/2; [-1.72,1.72].forEach(z=>add(cyl(.6,.6,.08,12),red,x,y+.3,z).rotation.x=PI/2); for(let e=0;e<8;e++) add(cyl(.79,.79,.07,12),chromeD,x,y+.3,-1.4+e*.4).rotation.x=PI/2; });

  // ================= lower roof kit =================
  { const D=6.92; each(A,2.1,s=>put(A,s,-1.95,D+.01,box(.07,.05,2.9,0),mintD));
    const fan=(x,y,z,r)=>{add(cyl(r,r,.16,16),dark,x,y+.06,z); add(cyl(r*.3,r*.3,.2,8),chromeD,x,y+.09,z); [0,1].forEach(i=>add(box(r*1.8,.05,.09,0),chromeD,x,y+.17,z).rotation.y=i*PI/2+.4);};
    const hvac=(x,z,w,d,h=1.25)=>{add(box(w+.2,.2,d+.2,.02),concD,x,D+.1,z); add(box(w,h,d,.05),cream,x,D+.2+h/2,z); const n=Math.max(1,Math.round(w/1.4)); for(let i=0;i<n;i++) fan(x-w/2+(i+.5)*w/n,D+.2+h,z,Math.min(w/n,d)*.38);
      for(let i=0;i<5;i++) [-1,1].forEach(k=>add(box(w*.8,.07,.05,0),chromeD,x,D+.45+i*.17,z+k*(d/2+.02)));};
    [-1,1].forEach(k=>{ hvac(-9,k*12.6,3,1.5); hvac(-2,k*12.6,3,1.5); hvac(5,k*12.5,2.6,1.4);
      [-12.2,-5.5,1.6].forEach(x=>{add(cyl(.16,.16,.9,8),chromeD,x,D+.4,k*12.6); add(cyl(.3,.3,.14,8),chrome,x,D+.88,k*12.6);}); });
    hvac(-18.2,-8,2.2,3.4,1.5);
    // kitchen exhaust stacks: three fat chrome mushrooms
    [-3.4,0,3.4].forEach(z=>{add(box(1.7,.4,1.7,.04),concD,-18.3,D+.2,z); add(cyl(.6,.6,2.6,14),chrome,-18.3,D+1.6,z); [.9,2.2].forEach(y=>add(cyl(.66,.66,.12,14),chromeD,-18.3,D+y,z)); add(cyl(.45,1.1,.6,14),red,-18.3,D+3.2,z); add(cyl(1.1,1.1,.14,14),chromeD,-18.3,D+2.88,z);});
    add(box(1.5,.35,1.5,.04),chromeD,-18.4,D+.17,8); add(box(1.3,.16,1.3,.04),chrome,-18.4,D+.42,8); }

  // ================= rear kitchen service side =================
  { const x=-20.95; add(box(.3,4.2,8.6,.05),chrome,x+.05,2.9,0); for(let i=0;i<17;i++) add(box(.1,3.4,.1,.02),chromeD,x-.12,2.75,-4+i*.5);
    add(box(.12,2.5,2.5,.03),chromeD,x-.18,1.5,-1.6); [-1,1].forEach(k=>{add(box(.1,2.25,1.08,.03),red,x-.25,1.4,-1.6+k*.57); add(box(.08,.5,.5,.02),glass,x-.3,2.0,-1.6+k*.57); add(box(.1,.3,.06,0),chrome,x-.33,1.35,-1.6+k*.14);});
    add(box(.95,.16,3.4,.04),red,x-.42,3.15,-1.6); add(box(.9,.3,3.2,.04),concD,x-.42,.4,-1.6); add(box(.2,.35,.45,.03),glow,x-.25,3.6,-1.6);
    add(box(.12,1.2,2.4,.03),dark,x-.18,3.4,2.2); for(let i=0;i<6;i++) add(box(.12,.09,2.3,0),chromeD,x-.24,2.95+i*.18,2.2);
    add(box(.4,.9,.8,.04),grey,x-.3,1.4,1.9); add(cyl(.06,.06,1.2,6),steel,x-.3,.75,1.9);
    // roof ladder
    const L=(a,b,z,xx)=>{[-.28,.28].forEach(k=>add(box(.07,b-a,.07,0),steel,xx,(a+b)/2,z+k)); for(let y=a+.3;y<b;y+=.33) add(box(.05,.05,.56,0),steel,xx,y,z);};
    L(.26,8.5,3.75,x-.55); [2,4,6].forEach(y=>[-.28,.28].forEach(k=>add(box(.5,.06,.06,0),steel,x-.3,y,3.75+k)));
    [[5.2,6],[-5.2,6]].forEach(([z])=>{add(cyl(.12,.12,6.6,8),chromeD,x-.22,3.55,z); [1.5,3.5,5.5].forEach(y=>add(cyl(.17,.17,.12,8),chrome,x-.22,y,z));}); }
  // wall lamps between windows on both long sides
  [-1,1].forEach(k=>{ for(let i=0;i<7;i++){const x=-14+i*3.6; add(box(.26,.12,.5,.02),chromeD,x,7.42,k*14.95); add(cyl(.3,.14,.3,10),red,x,7.3,k*15.3); add(new THREE.SphereGeometry(.17,8,6),glow,x,7.14,k*15.3);} });
}});
