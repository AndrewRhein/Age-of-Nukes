registerVehicle({
  id:'crane', nation:'United States', name:'Mobile Crane', role:'Lifts heavy loads on a long telescopic boom',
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
    const wht=paint(0xdedcd2), ver=paint(0xcf3f1b), char=paint(0x35393c), hz=hazard('#e9e6dc','#c5301a'), hy=hazard('#f2b81a','#1b1b1b');
    // ---------- chassis ----------
    bx(13.2,.5,1.05,char,-.2,1.05,0); 
    bx(12.2,.17,2.72,wht,-.85,1.55,0,root,.04); bx(11.9,.03,2.4,char,-.85,1.645,0,root,0);
    both(s=>{ bx(12.0,.12,.03,team,-.85,1.55,s*1.365,root,0);
      // lockers, tank, battery box between the axles
      bx(1.25,.72,.42,wht,-.35,1.08,s*1.12); both(q=>{ bx(.56,.58,.03,char,-.35+q*.3,1.08,s*1.335,root,.01); bx(.14,.05,.05,chrome,-.35+q*.3,1.22,s*1.36,root,0); });
      for(let i=0;i<13;i++) bx(.05,.02,.5,iron,1.2+i*.27,1.665,s*.92,root,0);
      for(let i=0;i<5;i++) bx(.14,.07,.03,i%2?amber:lamp,-5.9+i*2.05,1.42,s*1.34,root,0);
      // ladder and handrail to the deck
      both(q=>rod([1.95+q*.17,.5,s*1.4],[1.95+q*.17,1.6,s*1.4],.025,steel)); for(let i=0;i<4;i++) rod([1.78,.58+i*.27,s*1.4],[2.12,.58+i*.27,s*1.4],.022,steel);
      rail([[2.2,1.63,s*1.28],[2.2,2.3,s*1.28],[4.7,2.3,s*1.28],[4.7,1.63,s*1.28]],.025,ver); rod([3.4,1.63,s*1.28],[3.4,2.3,s*1.28],.025,ver); rod([2.2,1.98,s*1.28],[4.7,1.98,s*1.28],.02,ver);
      // mudguards between wheels
      for(const x of [3.775,-3.3,-4.7]) bx(.12,.34,.5,black,x,1.32,s*1.1,root,.01); });
    const fuel=cx(.29,1.0,chrome,1.95,.95,0); bx(.7,.55,.9,wht,4.55,1.92,.55); bx(.5,.4,.04,black,4.55,1.92,1.01,root,0); for(let i=0;i<5;i++) bx(.48,.03,.05,iron,4.55,1.78+i*.075,1.025,root,0);
    add(cyl(.1,.1,1.0,12),iron,4.95,2.15,-.95); add(cyl(.065,.065,.55,10),chrome,4.95,2.85,-.95); const tp=add(cyl(.06,.06,.2,10),black,4.9,3.16,-.95); tp.rotation.z=.6;
    // boom rest
    both(s=>bar([4.0,1.62,s*.45],[4.0,2.55,s*.3],.12,.1,char)); bx(.2,.12,.9,char,4.0,2.58,0); both(s=>bx(.2,.25,.1,ver,4.0,2.72,s*.42));
    // cable reel and slings on the deck
    cz(.3,.5,ver,2.9,1.95,-.45,root,16); both(s=>cz(.36,.05,char,2.9,1.99,-.45+s*.27,root,16)); 
    // ---------- wheels ----------
    let wn=0; const tyreG=cyl(.61,.61,.46,24), wallG=cyl(.5,.5,.5,24), rimG=cyl(.38,.38,.52,18), lugG=box(.09,.06,.21,0), nutG=cyl(.025,.025,.03,6);
    for(const x of [4.6,2.95,-2.6,-4.0,-5.4]){ cz(.11,2.0,steel,x,.66,0,root,10); bx(.42,.4,.42,steel,x,.7,0); both(s=>{ bar([x-.45,.86,s*.62],[x+.45,.86,s*.62],.07,.12,iron); add(cyl(.09,.09,.4,8),ver,x,.92,s*.74);
      const w=group(x,.66,s*1.13); w.name='wheel_'+(++wn);
      const a=(g,m,z=0)=>{ const q=add(g,m,0,0,z,w); q.rotation.x=PI/2; return q; };
      a(tyreG,rubber); a(wallG,black); a(rimG,wht); 
      for(let i=0;i<18;i++) both(q=>{ const an=-PI/2+(i+(q>0?.5:0))*PI/9, l=add(lugG,track,.63*Math.cos(an),.63*Math.sin(an),q*.115,w); l.rotation.z=an-PI/2; });
      cz(.3,.03,char,0,0,s*.262,w,18); cz(.15,.12,team,0,0,s*.3,w,14); cz(.08,.05,chrome,0,0,s*.37,w,10);
      for(let i=0;i<8;i++) { const an=i*PI/4, n=add(nutG,chrome,.23*Math.cos(an),.23*Math.sin(an),s*.285,w); n.rotation.x=PI/2; } }); }
    // ---------- outriggers ----------
    let on=0; for(const x of [1.15,-6.6]){ bx(.62,.44,2.66,char,x,1.02,0); both(s=>bx(.66,.5,.12,ver,x,1.02,s*1.3,root,.02));
      both(s=>{ const g=group(x,1.02,s*1.3); g.name='outrigger_'+(++on);
        bx(.4,.3,2.0,wht,0,0,s*.75,g); both(q=>{ const h=bx(1.55,.2,.02,hz,q*.205,0,s*.9,g,0); h.rotation.y=PI/2; }); { const h=bx(1.5,.02,.3,hz,0,.155,s*.88,g,0); h.rotation.y=PI/2; }
        const z=s*1.8; bx(.44,.52,.4,ver,0,.02,z,g,.04); add(cyl(.15,.15,1.0,14),wht,0,.2,z,g); add(cyl(.17,.17,.08,14),char,0,.72,z,g); add(cyl(.17,.17,.08,14),black,0,-.32,z,g);
        add(cyl(.09,.09,.62,12),chrome,0,-.62,z,g); add(cyl(.14,.2,.12,12),steel,0,-.88,z,g); add(cyl(.42,.46,.1,16),ver,0,-.97,z,g); add(cyl(.05,.05,.12,8),amber,0,.8,z,g); }); }
    // tail
    bx(.12,.34,2.5,hz,-6.98,1.38,0,root,0); bx(.2,.5,1.6,char,-6.9,1.05,0); both(s=>{ bx(.05,.16,.4,red,-7.05,1.05,s*.95); bx(.05,.1,.14,amber,-7.05,1.05,s*1.22,root,0); bx(.2,.2,.9,char,-6.93,1.05,s*.85); }); cz(.1,.14,steel,-7.05,.9,0);
    // ---------- road cab ----------
    extrude([[5.35,.62],[6.95,.62],[7.02,1.0],[7.0,1.55],[6.72,2.62],[5.35,2.62]],2.52,glass,0,root,.03);
    extrude([[5.3,.55],[6.98,.55],[7.08,.9],[7.05,1.5],[5.3,1.6]],2.64,wht,0,root,.04);
    bx(.34,1.2,2.64,wht,5.47,2.1,0,root,.03); bx(1.5,.14,2.66,wht,6.05,2.68,0,root,.05); bx(1.15,.08,2.1,team,6.0,2.78,0,root,.02);
    both(s=>{ bar([7.02,1.5,s*1.27],[6.72,2.65,s*1.27],.13,.12,wht); bar([6.2,1.5,s*1.28],[6.2,2.65,s*1.28],.09,.1,wht);
      bx(1.55,.14,.03,team,6.2,1.32,s*1.35,root,0); bx(.7,.02,.03,black,6.55,1.58,s*1.33,root,0); bx(.02,.9,.03,black,6.22,1.1,s*1.36,root,0); bx(.16,.05,.05,steel,6.35,1.18,s*1.37,root,0); bx(.7,.07,.2,steel,6.0,.52,s*1.24,root,.01);
      rod([6.12,1.65,s*1.38],[6.12,2.4,s*1.38],.02,steel); both(q=>rod([6.12,2.02+q*.36,s*1.3],[6.12,2.02+q*.36,s*1.38],.018,steel));
      rail([[6.8,2.55,s*1.28],[7.1,2.55,s*1.55]],.022,black); bx(.08,.55,.24,black,7.1,2.28,s*1.6); bx(.02,.48,.19,chrome,7.05,2.28,s*1.6,root,0);
      bx(.06,.2,.42,black,7.13,.98,s*.98); bx(.05,.14,.2,lamp,7.16,.98,s*.9,root,0); bx(.05,.14,.12,amber,7.16,.98,s*1.1,root,0); 
      add(cyl(.09,.1,.15,12),amber,5.6,2.86,s*1.0); bar([6.98,1.62,s*.2],[6.84,2.2,s*.75],.03,.03,black); });
    bar([7.02,1.52,0],[6.75,2.6,0],.06,.05,black); bx(.06,.34,1.4,black,7.12,1.26,0,root,.01); for(let i=0;i<4;i++) bx(.04,.03,1.3,chrome,7.16,1.15+i*.08,0,root,0);
    bx(.24,.26,2.7,char,7.12,.62,0,root,.05); bx(.03,.12,1.5,hy,7.25,.62,0,root,0); both(s=>rod([7.24,.62,s*.95],[7.32,.62,s*.95],.06,ver));
    // ---------- turret ----------
    const T=group(-1.6,1.63,0); T.name='turret';
    add(cyl(1.02,1.1,.22,28),steel,0,.09,0,T); add(cyl(1.16,1.16,.06,28),iron,0,.03,0,T); for(let i=0;i<22;i++) add(cyl(.035,.035,.05,6),chrome,1.1*Math.cos(i*PI/11),.08,1.1*Math.sin(i*PI/11),T);
    bx(4.3,.22,2.3,char,-.85,.3,0,T,.05);
    both(s=>{ extrude([[-2.5,.3],[1.45,.3],[1.45,.75],[.2,1.0],[-1.1,1.75],[-1.85,1.75],[-2.5,1.1]],.1,wht,s*.52,T,.02); cz(.22,.08,ver,-1.5,1.42,s*.6,T,16); extrude([[-2.2,.55],[-.9,.55],[-1.3,1.05],[-2.2,1.0]],.03,char,s*.58,T,0); });
    cz(.13,1.3,steel,-1.5,1.42,0,T); cz(.12,1.16,steel,1.15,.55,0,T);
    for(const [x,y] of [[-2.15,.72],[-.75,.72]]){ cz(.25,.7,iron,x,y,0,T,18); for(let i=0;i<7;i++) cz(.275,.05,black,x,y,-.27+i*.09,T,18); both(s=>cz(.36,.04,ver,x,y,s*.38,T,18)); }
    // counterweight slabs
    for(let i=0;i<4;i++) plate([[-2.45,-1.36],[-3.2,-1.36],[-3.55,-1.0],[-3.55,1.0],[-3.2,1.36],[-2.45,1.36]],.22+i*.37,.56+i*.37,i==2?team:i==3?wht:char,T,.05);
    bx(.03,.2,1.7,hy,-3.56,.39,0,T,0); both(s=>{ rail([[-3.0,1.66,s*.8],[-3.0,1.82,s*.8],[-3.0,1.82,s*1.1],[-3.0,1.66,s*1.1]],.03,steel,T); bx(.05,.1,.2,red,-3.57,.75,s*.85,T,0); });
    bx(.5,.02,1.2,team,-2.95,1.68,0,T,0);
    // power pack, right side
    bx(2.0,.85,.68,wht,-1.2,.82,.95,T,.05); bx(1.5,.03,.45,team,-1.2,1.26,.95,T,0); bx(1.0,.5,.03,black,-1.4,.85,1.3,T,0); for(let i=0;i<6;i++) bx(.98,.03,.05,iron,-1.4,.66+i*.08,1.31,T,0); bx(.4,.6,.03,char,-.5,.82,1.3,T,.01); add(cyl(.07,.07,.5,10),steel,-1.95,1.45,.95,T);
    bx(1.1,.45,.62,char,.55,.62,.92,T); rail([[.05,.84,1.2],[.05,1.5,1.2],[1.05,1.5,1.2],[1.05,.84,1.2]],.025,ver,T);
    // operator cab, left side
    const cz0=-1.0; extrude([[.1,.45],[1.5,.45],[1.72,.95],[1.4,2.0],[.1,2.0]],.8,glass,cz0,T,.03); extrude([[.05,.42],[1.5,.42],[1.68,.85],[.05,.95]],.86,wht,cz0,T,.03); bx(.3,1.2,.86,wht,.2,1.42,cz0,T,.03); bx(1.55,.12,.96,team,.75,2.06,cz0,T,.03);
    both(s=>{ const z=cz0+s*.41; bar([1.7,.9,z],[1.4,2.02,z],.08,.07,black,T); bar([.95,.9,z],[.95,2.02,z],.07,.07,black,T); }); bar([1.6,1.3,cz0-.4],[1.6,1.3,cz0+.4],.05,.05,black,T); lampBox(1.52,2.18,cz0,T,.17); bx(.16,.05,.05,steel,1.1,1.0,cz0-.45,T,0); bx(1.3,.06,.24,steel,.75,.38,cz0-.48,T,.01);
    // ---------- telescopic boom ----------
    const A=.9, B=group(-1.5,1.42,0,T); B.name='boom'; B.rotation.z=A;
    const prism=(w,h,x0,x1,mat,par,y=0)=>{ const c=w*.2,d=w*.3,p=[[-w/2+d,-h/2],[w/2-d,-h/2],[w/2,-h/2+d],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c],[-w/2,-h/2+d]];
      const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:x1-x0,bevelEnabled:false}); g.rotateY(PI/2); g.translate(x0,y,0); return add(g,mat,0,0,0,par); };
    const c0=.35; prism(.9,1.06,-.35,7,ver,B,c0); prism(1.0,1.18,6.65,7.03,char,B,c0); prism(.98,1.14,3.2,3.7,char,B,c0); prism(.93,1.1,-.4,-.15,char,B,c0);
    both(s=>{ bx(2.4,.34,.03,team,5.1,c0+.02,s*.455,B,0); bx(2.3,.14,.03,wht,1.7,c0+.02,s*.455,B,0); lampBox(6.4,c0-.35,s*.5,B,.2); rail([[.2,c0+.3,s*.485],[6.7,c0+.3,s*.485]],.03,black,B); for(let i=0;i<5;i++) bx(.1,.12,.08,char,.6+i*1.25,c0+.3,s*.47,B,0); });
    const S2=group(7,c0,0,B); S2.name='boom_2'; prism(.78,.94,-1.5,2.9,wht,S2); prism(.88,1.04,2.6,2.93,char,S2);
    const S3=group(2.9,0,0,S2); S3.name='boom_3'; prism(.67,.82,-1.2,2.7,ver,S3); prism(.77,.92,2.42,2.73,char,S3);
    const S4=group(2.7,0,0,S3); S4.name='boom_4'; prism(.56,.7,-1,2.35,wht,S4); prism(.66,.8,2.1,2.35,ver,S4);
    both(s=>{ bx(1.5,.24,.03,team,1.2,0,s*.395,S2,0); bx(1.2,.2,.03,wht,1.2,0,s*.34,S3,0); bx(1.1,.2,.03,team,1.1,0,s*.285,S4,0);
      extrude([[2.15,-.5],[2.85,-.45],[2.95,-.1],[2.6,.62],[2.3,.62],[2.15,.3]],.06,ver,s*.31,S4,.01); });
    const sheave=(x,y,r,z,par)=>{ cz(r,.07,iron,x,y,z,par,18); cz(r*.8,.1,black,x,y,z,par,14); };
    for(const z of [-.13,0,.13]){ sheave(2.62,-.2,.24,z,S4); } sheave(2.45,.42,.19,0,S4); cz(.05,.76,chrome,2.62,-.2,0,S4,8); cz(.05,.76,chrome,2.45,.42,0,S4,8);
    add(cyl(.05,.05,.3,8),black,2.4,.7,.31,S4); add(cyl(.09,.1,.16,10),amber,2.4,.9,.31,S4);
    // hoist rope over the top guides
    const tipX=12.6+2.45, ty=c0+.42+.2; rod(inGroup(T,[-2.15,.98,0],B),[.3,1.03,0],.028,black,B,6); rod([.3,1.06,0],[tipX,ty,0],.028,black,B,6); bx(.2,.2,.24,char,.3,.93,0,B,.01); bx(.12,.1,.2,char,6.84,.94,0,B,0);
    for(const [g,x,y] of [[S2,2.76,.5],[S3,2.57,.45]]) both(s=>bx(.1,.24,.05,char,x,y,s*.07,g,0));
    // luffing ram
    ram([1.15,.55,0],inGroup(B,[3.45,-.24,0],T),.19,wht,T,.5); both(s=>bx(.5,.3,.08,char,3.45,-.22,s*.26,B,.01)); cz(.1,.62,steel,3.45,-.24,0,B);
    // ---------- hook block ----------
    const HK=group(2.62,-.2,0,S4); HK.name='hook'; HK.rotation.z=-A; const L=6.4;
    both(s=>both(q=>rod([q*.2,0,s*.13],[q*.2,-L,s*.13],.024,black,HK,6)));
    for(const z of [-.13,.13]) sheave(0,-L-.02,.27,z,HK); 
    both(s=>{ plate([[-.4,-.05],[.4,-.05],[.4,.05],[-.4,.05]],-L-.62,-L+.3,paint(0xf2b81a),HK,.02).position.z=s*.27; bx(.6,.2,.02,hy,0,-L-.42,s*.342,HK,0); cz(.1,.08,steel,0,-L-.02,s*.35,HK,10); });
    bx(.7,.34,.56,paint(0xf2b81a),0,-L-.52,0,HK,.04); add(cyl(.13,.16,.2,12),steel,0,-L-.78,0,HK); add(cyl(.08,.08,.24,10),iron,0,-L-.94,0,HK);
    const hk=add(new THREE.TorusGeometry(.27,.085,8,16,4.5),ver,0,-L-1.3,0,HK); hk.rotation.z=-2.95;
  }
});
