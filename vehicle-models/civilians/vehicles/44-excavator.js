registerVehicle({
  id:'excavator', nation:'United States', name:'Tracked Excavator', role:'Digs foundations with a jointed boom, stick and bucket',
  build(K){
    const {THREE, root, mats, M, paint, team, add, box, cyl, extrude, plate, frustum, group} = K;
    const {steel, dark, rubber, track, glass, lamp, red} = mats;
    const chrome = M(0xc4cacf,{roughness:.3}), amber = M(0xf08a18,{roughness:.4}), iron = M(0x55595a,{roughness:.6}), black = M(0x1c1d1e);
    const V = (x,y,z=0) => new THREE.Vector3(x,y,z), PI = Math.PI;
    const both = f => [-1,1].forEach(f);
    // round rod and flat bar between two points
    const rod = (a,b,r,mat,par=root,seg=8) => { const A=V(...a),B=V(...b),d=B.clone().sub(A); const m=add(cyl(r,r,d.length(),seg),mat,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,par); m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return m; };
    const bar = (a,b,h,w,mat,par=root) => { const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(); d.normalize(); const z0=Math.abs(d.z)>.95?V(1,0,0):V(0,0,1), y=z0.cross(d).normalize(), z=d.clone().cross(y); const m=add(box(l,h,w,.03),mat,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,par); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d,y,z)); return m; };
    const rail = (pts,r,mat,par=root) => { for(let i=1;i<pts.length;i++) rod(pts[i-1],pts[i],r,mat,par,6); };
    const cz = (r,h,mat,x,y,z,par=root,seg=14,r2=r) => { const m=add(cyl(r,r2,h,seg),mat,x,y,z,par); m.rotation.x=PI/2; return m; };
    const cx = (r,h,mat,x,y,z,par=root,seg=14,r2=r) => { const m=add(cyl(r,r2,h,seg),mat,x,y,z,par); m.rotation.z=-PI/2; return m; };
    const bx = (w,h,d,mat,x,y,z,par=root,bev=.03) => add(box(w,h,d,bev),mat,x,y,z,par);
    // hydraulic cylinder: barrel, chrome rod, collar and two eyes
    const ram = (a,b,r,mat,par,f=.58) => { const A=V(...a),B=V(...b),m=A.clone().lerp(B,f),g=group(0,0,0,par); rod(a,m.toArray(),r,mat,g,10); rod(m.toArray(),b,r*.55,chrome,g,8); rod(A.clone().lerp(B,f-.03).toArray(),A.clone().lerp(B,f+.01).toArray(),r*1.2,black,g,10); for(const p of [A,B]) cz(r*1.15,r*2.3,steel,p.x,p.y,p.z,g,10); return g; };
    const inGroup = (from,p,to) => { root.updateMatrixWorld(true); return to.worldToLocal(from.localToWorld(V(...p))).toArray(); };
    // yellow/black style hazard panels
    const hazard = (c1,c2) => { const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const g=cv.getContext('2d'); g.fillStyle=c1; g.fillRect(0,0,256,64); g.fillStyle=c2; for(let i=-1;i<5;i++){ g.beginPath(); g.moveTo(i*64,64); g.lineTo(i*64+32,64); g.lineTo(i*64+96,0); g.lineTo(i*64+64,0); g.fill(); } const t=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; return M(0xffffff,{map:t}); };
    const lampBox = (x,y,z,par,s=.16) => { bx(s*.6,s,s*1.25,black,x,y,z,par); bx(.04,s*.72,s*.95,lamp,x+s*.3,y,z,par,0); };
    // endless track round any set of circles [x,y,r]; pitch-spaced shoes with grousers and links
    const belt = (circles,z,width,pitch,par,gr=.05) => {
      const P=[]; circles.forEach(([x,y,r])=>{ for(let i=0;i<120;i++) P.push([x+r*Math.cos(i*PI/60),y+r*Math.sin(i*PI/60)]); });
      P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
      const half=q=>{ const h=[]; for(const p of q){ while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=1e-9) h.pop(); h.push(p); } h.pop(); return h; };
      const H=half(P).concat(half(P.slice().reverse())); H.push(H[0]);
      const L=[0]; for(let i=1;i<H.length;i++) L.push(L[i-1]+Math.hypot(H[i][0]-H[i-1][0],H[i][1]-H[i-1][1]));
      const T=L[L.length-1], n=Math.round(T/pitch), pt=s=>{ s=(s+T)%T; let i=1; while(L[i]<s) i++; const f=(s-L[i-1])/(L[i]-L[i-1]); return [H[i-1][0]+f*(H[i][0]-H[i-1][0]),H[i-1][1]+f*(H[i][1]-H[i-1][1])]; };
      const gS=box(T/n*.95,.05,width,.01), gG=box(.045,gr,width*.98,0), gL=box(T/n*.8,.09,width*.34,0);
      for(let k=0;k<n;k++){ const s=k*T/n, a=pt(s-T/n/2), b=pt(s+T/n/2), g=group((a[0]+b[0])/2,(a[1]+b[1])/2,z,par); g.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);
        add(gS,iron,0,-.025,0,g); add(gG,track,-T/n*.28,-.05-gr/2+.002,0,g); add(gL,black,0,.04,0,g); }
    };
    const yel=paint(0xf2b81a), yelD=paint(0xd39a12), char=paint(0x3b3e40), hz=hazard('#f2b81a','#1b1b1b');
    // ---------- undercarriage ----------
    both(s=>{
      const z=s*1.25, g=group(0,0,0); g.name=s<0?'track_left':'track_right';
      belt([[1.9,.5,.4],[-1.9,.5,.4]],z,.62,.2,g);
      bx(3.1,.3,.34,char,0,.5,z,g); bx(2.6,.12,.44,char,0,.62,z,g);
      for(let i=0;i<8;i++){ cz(.13,.4,steel,-1.4+i*.4,.31,z,g,10); cz(.07,.46,iron,-1.4+i*.4,.31,z,g,8); }
      both(q=>{ cz(.09,.3,steel,q*.75,.74,z,g,10); });
      cz(.32,.3,yelD,1.9,.5,z,g,18); cz(.13,.5,steel,1.9,.5,z,g,12); bx(.6,.16,.4,char,1.6,.5,z,g);
      cz(.3,.36,yelD,-1.9,.5,z,g,18); cz(.17,.52,steel,-1.9,.5,z,g,12);
      for(let i=0;i<14;i++){ const a=i*PI/7, t=bx(.09,.1,.14,steel,-1.9+.34*Math.cos(a),.5+.34*Math.sin(a),z,g,0); t.rotation.z=a; }
      for(let i=0;i<6;i++){ const a=i*PI/3; cz(.03,.4,chrome,-1.9+.22*Math.cos(a),.5+.22*Math.sin(a),z,g,6); }
      bx(.42,.06,.18,steel,.35,.72,s*1.47,g); bx(.42,.06,.18,steel,-.35,.72,s*1.47,g);
    });
    bx(1.7,.34,1.5,char,0,.66,0); 
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>bar([a*.35,.68,b*.4],[a*1.05,.56,b*1.18],.28,.4,char));
    add(cyl(.72,.78,.3,24),steel,0,.92,0); add(cyl(.86,.86,.09,28),iron,0,1.06,0);
    for(let i=0;i<20;i++) add(cyl(.03,.03,.05,6),chrome,.8*Math.cos(i*PI/10),1.01,.8*Math.sin(i*PI/10));
    // ---------- slewing house ----------
    const H=group(0,1.1,0); H.name='house';
    plate([[-2.3,-1.45],[1.7,-1.45],[1.75,-.4],[1.75,1.35],[1.65,1.45],[-2.3,1.45]],0,.2,char,H);
    // counterweight, rounded rear
    const cw=(o,y0,y1,m)=>plate([[-2.15,-1.47-o],[-2.55,-1.44-o],[-2.95-o,-.95],[-3.08-o,-.4],[-3.08-o,.4],[-2.95-o,.95],[-2.55,1.44+o],[-2.15,1.47+o]],y0,y1,m,H);
    cw(0,.02,1.18,yel); cw(.025,.56,.92,team); cw(.02,.02,.17,char);
    bx(.05,.18,1.5,hz,-3.1,.33,0,H,0);
    both(s=>{ bx(.06,.14,.24,red,-3.02,.72,s*.95,H); rail([[-2.6,1.16,s*.5],[-2.6,1.32,s*.5],[-2.6,1.32,s*.8],[-2.6,1.16,s*.8]],.025,steel,H); });
    // engine house
    bx(1.75,.95,2.84,yel,-1.3,.65,0,H,.06); bx(1.5,.2,1.7,yel,-1.42,1.2,-.1,H,.05);
    bx(1.0,.05,1.3,team,-1.5,1.31,-.1,H,.02);
    for(let i=0;i<5;i++) bx(.05,.04,1.1,black,-1.0+i*.07,1.32,-.1,H,0);
    both(s=>{ bx(.7,.55,.04,black,-1.7,.68,s*1.42,H,0); for(let i=0;i<7;i++) bx(.68,.03,.05,iron,-1.7,.46+i*.075,s*1.44,H,0);
      bx(.62,.72,.03,yelD,-.86,.66,s*1.43,H,.01); bx(.12,.05,.05,steel,-.68,.7,s*1.455,H,0); both(q=>bx(.06,.09,.05,steel,-1.12,.66+q*.24,s*1.45,H,0)); });
    add(cyl(.08,.08,.6,12),steel,-1.75,1.42,.95,H); add(cyl(.13,.13,.32,12),iron,-1.75,1.27,.95,H); const ex=add(cyl(.07,.07,.2,10),black,-1.8,1.74,.95,H); ex.rotation.z=.6;
    add(cyl(.12,.14,.2,14),black,-1.0,1.4,1.0,H); add(cyl(.17,.17,.07,14),iron,-1.0,1.5,1.0,H); add(cyl(.05,.05,.3,8),steel,-1.0,1.2,1.0,H);
    // right side: tank, tool box, steps
    bx(1.05,.95,.94,yel,.1,.65,.95,H,.05); bx(.62,.55,.94,yel,.93,.46,.95,H,.05); bx(.4,.28,.94,char,1.45,.33,.95,H,.03);
    bx(.95,.04,.8,black,.1,1.14,.95,H,0); bx(.54,.04,.8,black,.93,.75,.95,H,0); for(let i=0;i<4;i++) bx(.04,.02,.74,iron,-.2+i*.2,1.165,.95,H,0);
    add(cyl(.09,.09,.08,12),steel,-.15,1.2,.75,H); bx(.8,.3,.03,team,.1,.72,1.43,H,.01);
    rail([[1.6,.45,1.4],[1.35,1.15,1.4],[.55,1.62,1.4],[-.35,1.62,1.4],[-.35,1.1,1.4]],.027,black,H); rod([.55,1.12,1.4],[.55,1.62,1.4],.027,black,H); rod([.98,.7,1.4],[.98,1.37,1.4],.027,black,H);
    lampBox(1.66,.42,.75,H); 
    // cab
    const cabP=[[-.05,.2],[1.62,.2],[1.72,.75],[1.42,1.98],[-.05,1.98]];
    extrude(cabP.map(([x,y])=>[x*.95+.04,y]),.92,glass,-.95,H,.03);
    extrude([[-.08,.18],[1.66,.18],[1.72,.62],[-.08,.7]],.98,yel,-.95,H,.03);
    bx(.36,1.3,.98,yel,.1,1.28,-.95,H,.03);
    both(s=>{ const z=-.95+s*.46; bar([1.72,.6,z],[1.42,1.98,z],.09,.08,black,H); bar([.88,.65,z],[.88,1.98,z],.08,.07,black,H); bar([.2,1.95,z],[1.44,1.95,z],.1,.08,yel,H); bx(.2,.5,.02,glass,.06,1.45,-.95+s*.49,H,0); });
    bar([1.4,1.95,-1.4],[1.4,1.95,-.5],.1,.1,yel,H); bar([1.6,1.18,-1.4],[1.6,1.18,-.5],.05,.05,black,H);
    bx(1.75,.12,1.08,team,.7,2.05,-.95,H,.04); bx(.7,.06,.6,black,.55,2.13,-.95,H); bx(1.8,.05,1.1,yel,.7,1.98,-.95,H,.02);
    bx(.06,.05,.24,steel,1.0,1.05,-1.45,H,0); bx(.72,.03,.03,black,.5,.72,-1.44,H,0); rod([.32,.8,-1.48],[.32,1.6,-1.48],.022,steel,H); both(q=>rod([.32,1.2+q*.38,-1.4],[.32,1.2+q*.38,-1.48],.02,steel,H));
    bar([1.62,.95,-.75],[1.47,1.55,-1.15],.03,.03,black,H);
    both(s=>{ lampBox(1.56,2.1,-.95+s*.38,H,.15); }); add(cyl(.09,.1,.14,12),amber,.1,2.2,-1.2,H); add(cyl(.11,.11,.05,12),black,.1,2.12,-1.2,H);
    rail([[1.45,1.75,-1.42],[1.62,1.75,-1.66]],.018,black,H); bx(.05,.32,.2,black,1.62,1.66,-1.7,H); bx(.02,.27,.15,chrome,1.59,1.66,-1.7,H,0);
    rail([[1.45,.6,1.4],[1.5,1.3,1.55]],.018,black,H); bx(.05,.3,.2,black,1.5,1.3,1.56,H); bx(.02,.25,.15,chrome,1.47,1.3,1.56,H,0);
    // boom foot brackets
    both(s=>extrude([[-.2,.15],[1.0,.15],[.62,.95],[.35,1.1],[.08,.95]],.08,char,s*.31,H,.02));
    cz(.13,.78,steel,.35,.78,0,H,14); bx(.5,.24,.86,char,1.45,.28,0,H);
    // ---------- boom ----------
    const B=group(.35,.78,0,H); B.name='boom'; B.rotation.z=.52;
    extrude([[-.2,-.2],[.25,-.28],[2.2,.52],[2.75,.57],[4.7,-.17],[4.75,.28],[2.95,1.2],[1.95,1.17],[.1,.3],[-.2,.15]],.46,yel,0,B,.04);
    both(s=>{ extrude([[4.3,-.03],[5.0,-.24],[5.2,-.1],[5.2,.14],[5.0,.26],[4.3,.5]],.07,yel,s*.245,B,.015);
      extrude([[1.5,.52],[2.25,.72],[2.7,.76],[3.3,.56],[3.5,.7],[2.8,1.04],[2.1,1.03],[1.5,.78]],.03,team,s*.24,B,0);
      extrude([[1.85,.5],[2.3,.62],[2.3,.88],[2.05,.95],[1.85,.85]],.07,char,s*.26,B,.01);
      // hydraulic lines
      rail([[.2,.42,s*.12],[1.9,1.25,s*.12],[2.95,1.28,s*.12],[4.5,.5,s*.12]],.03,black,B); rail([[.2,.42,s*.17],[1.9,1.25,s*.19],[2.95,1.28,s*.19],[4.5,.5,s*.19]],.022,black,B);
      const c=inGroup(H,[1.5,.28,s*.34],H), t=inGroup(B,[2.08,.72,s*.34],H); ram(c,t,.085,yelD,H); 
      extrude([[1.75,1.05],[2.3,1.05],[2.1,1.7],[1.9,1.7]],.05,char,s*.12,B,.01);
      bx(.2,.14,.12,black,2.75,.72,s*.31,B); bx(.04,.1,.1,lamp,2.86,.72,s*.31,B,0);
    });
    cz(.09,.78,steel,2.08,.72,0,B); cz(.11,.62,steel,5,0,0,B); cz(.14,.05,iron,5,0,.3,B); cz(.14,.05,iron,5,0,-.3,B);
    [[.9,.68],[1.5,.98],[3.4,1.02],[4.0,.72]].forEach(([x,y])=>bx(.1,.12,.44,char,x,y,0,B,.01));
    // ---------- stick ----------
    const S=group(5,0,0,B); S.name='stick'; S.rotation.z=-1.77;
    extrude([[-.82,-.04],[-.8,.2],[.05,.38],[.55,.36],[2.55,.15],[2.82,.1],[2.84,-.1],[2.55,-.14],[.2,-.26],[-.2,-.2]],.36,yel,0,S,.03);
    both(s=>{ extrude([[.5,-.1],[2.0,-.04],[2.0,.08],[.5,.2]],.03,char,s*.18,S,0); extrude([[.05,.3],[.5,.3],[.4,.56],[.2,.56]],.05,char,s*.12,S,.01); });
    cz(.09,.44,steel,-.7,.08,0,S); cz(.1,.46,steel,2.7,0,0,S);
    ram([2.0,1.6,0],inGroup(S,[-.7,.08,0],B),.1,yelD,B,.55);
    const J=[2.35,.62,0]; ram([.3,.48,0],J,.08,yelD,S,.55);
    // ---------- bucket ----------
    const U=group(2.7,0,0,S); U.name='bucket'; U.rotation.z=1.25-.12;
    const sh=[[-.5,-.3],[.3,-.24],[.6,-.42],[.76,-.72],[.7,-1.02],[.45,-1.25],[.05,-1.36],[-.5,-1.34]];
    for(let i=1;i<sh.length;i++) bar([...sh[i-1],0],[...sh[i],0],.07,1.2,char,U);
    both(s=>{ extrude([...sh.slice().reverse(),[-.36,-.82]],.06,char,s*.58,U,.01); bar([-.5,-1.3,s*.63],[-.36,-.8,s*.63],.12,.05,steel,U); bar([-.36,-.8,s*.63],[-.5,-.32,s*.63],.1,.05,steel,U);
      extrude([[-.2,-.28],[.55,-.4],[.5,.1],[.36,.16],[.1,.12],[-.1,.13],[-.17,0]],.06,char,s*.24,U,.01);
      rod([J[0],J[1],s*.21],[2.3,.02,s*.21],.05,steel,S); rod([J[0],J[1],s*.3],inGroup(U,[.4,.04,s*.3],S),.05,steel,S); });
    cz(.06,.7,steel,.4,.04,0,U); cz(.07,.62,steel,0,0,0,U); cz(.08,.7,steel,J[0],J[1],0,S);
    bx(.16,.07,1.24,iron,-.54,-1.35,0,U,.01);
    for(let i=0;i<5;i++){ const z=-.5+i*.25; bx(.2,.1,.13,iron,-.64,-1.35,z,U,.02); const t=extrude([[-.98,-1.4],[-.7,-1.41],[-.7,-1.3]],.1,chrome,z,U,.01); }
    [-.35,0,.35].forEach(z=>{ bar([.8,-.7,z],[.74,-1.04,z],.04,.07,steel,U); bar([.74,-1.04,z],[.47,-1.3,z],.04,.07,steel,U); });
  }
});
