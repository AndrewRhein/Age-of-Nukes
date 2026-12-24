registerVehicle({
  id:'combine', nation:'United States', name:'Combine Harvester', role:'Big yellow grain harvester with a seven-metre reel header',
  build(K){
    const {THREE, root, mats, M, paint, add, box, cyl, extrude, plate, frustum, group} = K;
    const PI = Math.PI, V = (x,y,z) => new THREE.Vector3(x,y,z);
    const chrome = M(0xc3c8cc,{roughness:.35}), silver = M(0x9aa0a2,{roughness:.5}), iron = M(0x4a4e50,{roughness:.7}),
          black = M(0x1d1f20,{roughness:.6}), white = M(0xf1eee4,{roughness:.6}), amber = M(0xf08a1c,{roughness:.4}),
          tail = M(0xc8261c,{roughness:.4}), lampW = M(0xfff6d8,{roughness:.3}),
          glass = M(0x6fb0cc,{roughness:.2, transparent:true, opacity:.5}), hose = M(0x141414);
    // straight round bar / square tube between two points
    function rod(p, q, r, mat, parent=root, seg=8){
      const a = V(...p), b = V(...q), m = add(cyl(r,r,a.distanceTo(b),seg), mat, 0,0,0, parent);
      m.position.copy(a).lerp(b,.5); m.quaternion.setFromUnitVectors(V(0,1,0), b.clone().sub(a).normalize()); return m;
    }
    function beam(p, q, h, w, mat, parent=root, bev=.02){
      const a = V(...p), b = V(...q), m = add(box(a.distanceTo(b),h,w,bev), mat, 0,0,0, parent);
      m.position.copy(a).lerp(b,.5);
      const X = b.clone().sub(a).normalize(), Z = X.clone().cross(Math.abs(X.y)>.98 ? V(-X.y,0,0) : V(0,1,0)).normalize(), Y = Z.clone().cross(X);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z)); return m;
    }
    const pipe = (pts, r, mat, parent=root, n=14) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))), n, r, 7, false), mat, 0,0,0, parent);
    const cz = (r,h,mat,x,y,z,parent=root,seg=14,r2=r) => { const m = add(cyl(r,r2,h,seg), mat, x,y,z, parent); m.rotation.x = PI/2; return m; };
    const cx = (r,h,mat,x,y,z,parent=root,seg=14,r2=r) => { const m = add(cyl(r,r2,h,seg), mat, x,y,z, parent); m.rotation.z = -PI/2; return m; };
    const bx = (w,h,d,mat,x,y,z,parent=root,bev=.03) => add(box(w,h,d,bev), mat, x,y,z, parent);
    // farm wheel: chevron-lugged tyre, deep dished rim, hub and bolts. s = +1 when the outboard face looks to +Z
    let wn = 0;
    function farmWheel(x, y, z, R, w, rr, s, lugs, rimMat, parent=root){
      const g = group(x,y,z,parent); g.name = 'wheel_' + (++wn);
      const lh = R*.075, Rb = R - lh;
      const prof = [[rr,-.36*w],[rr+.03,-.45*w],[(rr+Rb)/2,-.5*w],[Rb-.05,-.47*w],[Rb,-.36*w],[Rb+.012,0],[Rb,.36*w],[Rb-.05,.47*w],[(rr+Rb)/2,.5*w],[rr+.03,.45*w],[rr,.36*w]];
      const t = add(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])), 36), mats.rubber, 0,0,0, g); t.rotation.x = PI/2;
      const L = w*.56, th = R*.055, lg = box(lh+.05, th, L, .012);
      for(let i=0;i<lugs;i++) for(const k of [-1,1]){
        const a = -PI/2 + (i + (k>0?.5:0))/lugs*PI*2, rad = R - (lh+.05)/2 - .003;
        const m = add(lg, mats.track, Math.cos(a)*rad, Math.sin(a)*rad, k*w*.235, g);
        m.rotation.order = 'ZXY'; m.rotation.z = a; m.rotation.x = k*.62;
      }
      const tread = m => { m.rotation.x = PI/2; return m; };
      tread(add(new THREE.CylinderGeometry(rr+.01,rr+.01,w*.74,28,1,true), rimMat.dbl, 0,0,0, g));
      for(const k of [-1,1]) add(new THREE.TorusGeometry(rr+.005,.028,6,28), rimMat.m, 0,0,k*w*.37, g);
      tread(add(cyl(rr,rr,.05,28), rimMat.m, 0,0,s*w*.06, g));
      const cone = add(cyl(rr*.42,rr*.72,.1,20), rimMat.m, 0,0,s*(w*.06+.06), g); cone.rotation.x = s*PI/2;
      cz(rr*.27, .2, iron, 0,0,s*(w*.06+.14), g, 14);
      cz(rr*.15, .08, silver, 0,0,s*(w*.06+.26), g, 10);
      for(let i=0;i<8;i++){ const a = i/8*PI*2; cz(.022,.05, iron, Math.cos(a)*rr*.35, Math.sin(a)*rr*.35, s*(w*.06+.125), g, 6); }
      return g;
    }
    const yel = paint(0xf2b912), yelD = paint(0xcf960c), grain = paint(0xd6ad62), grainD = paint(0xc4964a), seatM = M(0x3b3f42), red = M(0xb3261d);
    const rimC = 0xd9d6cc, rim = {m: M(rimC,{roughness:.6}), dbl: M(rimC,{roughness:.6, side:THREE.DoubleSide})};
    const flightM = M(0xaeb4b6,{roughness:.4, side:THREE.DoubleSide});
    // screw flighting round an axis along Z
    function screw(z0,z1,r0,r1,turns,dir,mat,x,y,parent){
      const n=Math.round(turns*16), pos=[], ix=[];
      for(let i=0;i<=n;i++){ const a=dir*i/n*turns*PI*2, z=z0+(z1-z0)*i/n; pos.push(Math.cos(a)*r0,Math.sin(a)*r0,z, Math.cos(a)*r1,Math.sin(a)*r1,z); if(i<n){ const k=i*2; ix.push(k,k+1,k+2, k+1,k+3,k+2); } }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array((n+1)*4).fill(0),2)); g.setIndex(ix); g.computeVertexNormals();
      return add(g,mat,x,y,0,parent);
    }

    // ---- wheels and axles ----
    const RF=1.02, FX=1.3, RR=.7, BXR=-3.35;
    for(const s of [-1,1]) farmWheel(FX,RF,s*1.78,RF,.86,.52,s,18,rim);
    for(const s of [-1,1]) farmWheel(BXR,RR,s*1.42,RR,.54,.36,s,14,rim);
    bx(.42,.4,2.7,black,FX,RF,0); for(const s of [-1,1]){ bx(.5,.62,.2,iron,FX,RF+.05,s*1.24); cz(.26,.3,iron,FX,RF,s*1.4); cz(.2,.2,silver,FX,RF,s*1.62); }
    bx(.26,.24,2.2,black,BXR,RR,0); cz(.1,2.7,iron,BXR,RR,0); bx(.5,.75,.5,black,BXR,1.1,0);
    for(const s of [-1,1]){ cz(.17,.14,iron,BXR,RR,s*1.12); rod([BXR+.26,RR,s*1.05],[BXR+.26,RR,s*.3],.035,chrome); bx(.36,.09,.1,iron,BXR+.14,RR,s*1.07); }

    // ---- body ----
    extrude([[1.75,1.3],[1.9,2.4],[-4.2,2.4],[-4.4,1.75],[-2.3,1.4],[-1.5,1.05],[.6,1.05]], 2.06, black, 0, root, .05);
    extrude([[1.85,2.2],[1.85,3.72],[-3.7,3.72],[-4.5,3.42],[-4.95,2.6],[-4.7,1.85],[-2.55,1.72],[-2.1,2.2]], 3.02, yel, 0, root, .07);
    for(const s of [-1,1]){
      const z=s*1.59;
      // swept hinged panels with seams
      extrude([[1.75,2.3],[1.75,3.62],[-.25,3.62],[-.4,2.3]], .08, yel, z, root, .02);
      extrude([[-.36,3.62],[-3.6,3.62],[-4.3,3.36],[-4.72,2.62],[-4.52,1.98],[-2.6,1.85],[-2.15,2.3],[-.5,2.3]], .08, yel, z, root, .02);
      // team stripe running back
      extrude([[1.7,2.66],[1.7,3.12],[-.31,3.12],[-.355,2.66]], .05, mats.team, s*1.635, root, .01);
      extrude([[-.42,3.12],[-3.2,3.12],[-4.42,2.96],[-4.62,2.62],[-3.4,2.72],[-.465,2.66]], .05, mats.team, s*1.635, root, .01);
      extrude([[1.7,2.56],[1.7,2.62],[-.36,2.62],[-.365,2.56]], .05, white, s*1.632, root, .01);
      extrude([[-.472,2.62],[-3.4,2.68],[-4.62,2.58],[-4.6,2.52],[-3.4,2.6],[-.48,2.56]], .05, white, s*1.632, root, .01);
      // vents, handles, hinges, reflectors
      bx(1.0,.3,.05,black,-2.3,2.36,s*1.63,root,.01); for(let i=0;i<4;i++) bx(.94,.03,.04,iron,-2.3,2.26+i*.065,s*1.66,root,.005);
      for(const x of [1.4,-.7,-3.5]) bx(.22,.05,.05,black,x,3.3,s*1.65,root,.01);
      for(const x of [1.5,.2,-.8,-3.0]) bx(.14,.06,.05,iron,x,3.62,s*1.62,root,.01);
      for(const x of [1.55,-.65]) bx(.12,.07,.03,amber,x,2.42,s*1.64,root,.008);
      bx(.1,.14,.03,tail,-4.5,2.36,s*1.645,root,.008);
      // underside: elevator, belts and pulleys
      cz(.34,.09,iron,-.7,1.72,s*1.09,root,20); cz(.12,.13,silver,-.7,1.72,s*1.1); cz(.2,.09,iron,-1.75,1.78,s*1.09,root,18); cz(.08,.13,silver,-1.75,1.78,s*1.1);
      rod([-.72,2.05,s*1.1],[-1.76,1.97,s*1.1],.022,hose); rod([-.68,1.39,s*1.1],[-1.74,1.59,s*1.1],.022,hose);
      bx(.5,.12,.4,black,-2.35,1.78,s*1.2);
      // front mudguards over the wheels
      extrude([[2.35,2.0],[2.3,2.26],[.2,2.26],[.2,2.2],[2.1,2.18],[2.25,1.98]], .76, black, s*1.72, root, .01);
    }
    // ---- grain tank ----
    const tb=[[-1.75,-1.4],[1.7,-1.4],[1.7,1.4],[-1.75,1.4]], tt=[[-2.0,-1.68],[1.85,-1.68],[1.85,1.68],[-2.0,1.68]];
    frustum(tb,tt,3.7,4.42,yelD);
    for(let i=0;i<4;i++){ const a=tt[i], b=tt[(i+1)%4], c=tb[i];
      beam([a[0],4.46,a[1]],[b[0],4.46,b[1]],.2,.09,yel); rod([c[0],3.72,c[1]],[a[0],4.44,a[1]],.05,yel);
      const A=tb[i], B2=tb[(i+1)%4]; for(const t of [.25,.5,.75]){ const L=(p,q)=>p+(q-p)*t; rod([L(A[0],B2[0]),3.74,L(A[1],B2[1])],[L(a[0],b[0]),4.4,L(a[1],b[1])],.03,yel); } }
    frustum([[-1.94,-1.62],[1.79,-1.62],[1.79,1.62],[-1.94,1.62]],[[-.8,-.6],[.6,-.6],[.6,.6],[-.8,.6]],4.42,4.86,grain);
    frustum([[-.85,-.65],[.65,-.65],[.65,.65],[-.85,.65]],[[-.25,-.12],[.1,-.12],[.1,.12],[-.25,.12]],4.83,5.02,grainD);
    rod([1.2,4.4,.2],[.3,5.12,.05],.12,silver,root,12); cx(.15,.14,iron,.25,5.14,.05);                 // filling auger
    { let r=5; const q=()=>(r=(r*16807)%2147483647)/2147483647; const kg=new THREE.DodecahedronGeometry(.05,0);
      for(let i=0;i<40;i++){ const x=-1.7+q()*3.3, z=-1.4+q()*2.8, k=Math.max((Math.abs(x+.08)-.7)/1.15,(Math.abs(z)-.6)/1.02,0); if(k>.92) continue; const m=add(kg,i%2?grain:grainD,x,4.86-.44*Math.min(1,k)+(k?0:.0),z); m.rotation.set(q()*3,q()*3,0); } }

    // ---- engine deck ----
    bx(1.55,.42,2.3,black,-2.95,3.86,0,root,.07); extrude([[-2.2,4.02],[-2.2,4.16],[-3.4,4.16],[-3.75,3.98]],1.7,mats.team,0,root,.03);
    for(let i=0;i<5;i++) bx(.06,.05,1.3,black,-2.45-i*.2,4.2,0,root,.01);
    bx(.62,.14,2.5,iron,-4.05,3.67,0).rotation.z=.36;
    add(cyl(.1,.1,.5,14),chrome,-2.35,4.3,-.98); for(const y of [4.2,4.32,4.44]) add(cyl(.108,.108,.03,14),iron,-2.35,y,-.98); pipe([[-2.35,4.5,-.98],[-2.36,4.72,-.98],[-2.45,4.85,-.98],[-2.6,4.88,-.98]],.075,chrome);
    add(cyl(.13,.13,.3,14),black,-2.4,4.2,.95); add(cyl(.2,.16,.14,16),black,-2.4,4.4,.95); add(cyl(.06,.2,.06,16),iron,-2.4,4.49,.95);
    // rotary radiator screen, right side
    cz(.56,.12,black,-1.75,3.02,1.68,root,28); cz(.48,.05,silver,-1.75,3.02,1.75,root,28); cz(.12,.07,black,-1.75,3.02,1.77);
    for(let i=0;i<12;i++){ const a=i/12*PI*2; rod([-1.75+Math.cos(a)*.1,3.02+Math.sin(a)*.1,1.775],[-1.75+Math.cos(a)*.47,3.02+Math.sin(a)*.47,1.775],.012,iron); }
    // deck rails
    for(const s of [-1,1]){ for(const x of [-2.25,-3.0,-3.7]) rod([x,3.68,s*1.42],[x,4.42,s*1.42],.024,black); rod([-2.25,4.42,s*1.42],[-3.7,4.42,s*1.42],.026,black); rod([-2.25,4.08,s*1.42],[-3.7,4.08,s*1.42],.02,black); }
    // ---- tail: straw hood, chopper, spreaders, ladder ----
    extrude([[-4.35,2.0],[-4.75,2.7],[-5.3,2.15],[-5.35,1.45],[-4.55,1.3]],2.1,black,0,root,.05);
    extrude([[-4.6,2.68],[-4.86,2.8],[-5.42,2.2],[-5.32,2.1]],2.5,yel,0,root,.03);
    for(let i=0;i<9;i++) extrude([[-4.7,1.42],[-5.3,1.42],[-5.62,1.12],[-5.55,1.08],[-5.2,1.3],[-4.7,1.3]],.03,iron,-.96+i*.24,root,.004);
    for(const s of [-1,1]){ add(cyl(.42,.42,.04,20),iron,-5.05,1.1,s*.5); add(cyl(.09,.12,.26,12),black,-5.05,1.24,s*.5); for(let i=0;i<4;i++){ const m=bx(.36,.1,.02,silver,-5.05+Math.cos(i*PI/2)*.22,1.03,s*.5+Math.sin(i*PI/2)*.22,root,.004); m.rotation.y=-i*PI/2; }
      bx(.08,.2,.42,black,-4.82,2.98,s*1.2,root,.02); bx(.04,.15,.18,tail,-4.87,2.98,s*1.3,root,.01); bx(.04,.15,.15,amber,-4.87,2.98,s*1.1,root,.01); }
    { const gr=group(-4.79,3.05,-.2); gr.rotation.z=-.5; bx(.08,.62,.95,black,0,0,0,gr); for(let i=0;i<6;i++) bx(.05,.035,.86,iron,-.045,-.23+i*.092,0,gr,.006); }
    { const s=new THREE.Shape([[-.26,-.15],[.26,-.15],[0,.29]].map(p=>new THREE.Vector2(...p))), g=new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false});
      bx(.4,.06,.06,black,-5.25,1.95,0); for(const [m,k,x] of [[tail,1,-5.44],[amber,.66,-5.455]]){ const t=add(g,m,x,1.8,-.0); t.rotation.y=-PI/2; t.scale.setScalar(k); } }
    { const p=t=>[-5.75+1.2*t,1.7+2.3*t];                                                   // rear ladder
      for(const z of [.52,.9]){ rod([...p(0),z],[...p(1),z],.03,black); rod([...p(1),z],[-3.7,4.05,z],.026,black); rod([...p(.8),z],[-4.4,3.42,z],.024,black); rod([...p(.12),z],[-5.25,1.95,z],.024,black); }
      for(let i=0;i<8;i++){ const q=p(.05+i*.12); rod([...q,.52],[...q,.9],.024,silver); } }

    // ---- cab ----
    bx(1.9,.3,2.1,black,2.75,2.2,0); bx(.6,.5,1.6,black,2.1,1.95,0);
    frustum([[1.8,-1.02],[3.45,-1.02],[3.55,-.8],[3.55,.8],[3.45,1.02],[1.8,1.02]],[[1.8,-1.04],[3.5,-1.04],[3.62,-.8],[3.62,.8],[3.5,1.04],[1.8,1.04]],2.32,2.58,yel);
    { const B=[[2.02,-1.0],[3.42,-1.0],[3.56,-.78],[3.56,.78],[3.42,1.0],[2.02,1.0]], T=[[2.02,-1.06],[3.62,-1.06],[3.82,-.8],[3.82,.8],[3.62,1.06],[2.02,1.06]], y0=2.57, y1=4.06;
      frustum(B.map(p=>[p[0],p[1]*.985]),T.map(p=>[p[0],p[1]*.985]),y0,y1,glass);
      for(let i=0;i<6;i++){ const j=(i+1)%6,a=B[i],b=B[j],c=T[i],d=T[j]; const th=(i==2||i==3)?.028:.045;
        rod([a[0],y0,a[1]],[c[0],y1,c[1]],th,black); rod([a[0],y0,a[1]],[b[0],y0,b[1]],.04,black); rod([c[0],y1,c[1]],[d[0],y1,d[1]],.045,black); }
      for(const s of [-1,1]) rod([2.5,y0,s*1.0],[2.55,y1,s*1.06],.035,black);
      rod([2.62,2.9,-1.03],[2.63,3.3,-1.05],.02,chrome); for(const y of [2.92,3.28]) rod([2.625,y,-.98],[2.625,y,-1.05],.014,chrome); }
    bx(.12,1.5,2.0,black,1.95,3.3,0);
    bx(.55,.2,.6,seatM,2.55,2.86,0); bx(.3,.3,.3,black,2.55,2.66,0); bx(.15,.75,.56,seatM,2.24,3.28,0).rotation.z=.1; bx(.12,.2,.32,seatM,2.2,3.74,0);
    rod([3.3,2.55,0],[3.08,3.12,0],.05,black); add(new THREE.TorusGeometry(.2,.026,6,20),black,3.06,3.16,0).rotation.set(-1.0,PI/2,0,'YXZ'); rod([3.06,3.16,-.2],[3.06,3.16,.2],.018,black);
    bx(.6,.14,.18,black,2.75,3.02,.46); bx(.2,.36,.16,black,2.6,2.78,.46); rod([2.95,3.05,.46],[3.0,3.26,.46],.02,black); add(new THREE.SphereGeometry(.045,8,6),tail,3.0,3.28,.46); bx(.05,.26,.36,black,3.1,3.3,.62).rotation.y=.5; rod([2.98,3.05,.5],[3.1,3.2,.62],.018,black);
    plate([[1.72,-1.1],[3.86,-1.18],[4.08,-.9],[4.08,.9],[3.86,1.18],[1.72,1.1]],4.04,4.15,white,root,.03);
    plate([[1.88,-1.05],[3.8,-1.13],[4.02,-.87],[4.02,.87],[3.8,1.13],[1.88,1.05]],4.14,4.34,mats.team,root,.05);
    bx(1.0,.05,1.3,mats.team,2.85,4.35,0); bx(.5,.05,.7,white,2.75,4.39,0,root,.015);
    for(const z of [.28,.56,.84]) for(const s of [-1,1]){ bx(.1,.12,.2,black,4.05,4.09,s*z,root,.015); bx(.03,.09,.16,lampW,4.105,4.09,s*z,root,.008); }
    for(const s of [-1,1]){ add(cyl(.06,.08,.06,12),black,2.15,4.36,s*.85); add(cyl(.075,.085,.16,12),amber,2.15,4.46,s*.85);
      rod([3.6,3.95,s*1.06],[4.1,3.85,s*1.62],.024,black); rod([4.1,3.2,s*1.62],[4.1,3.92,s*1.62],.02,black); bx(.07,.55,.3,black,4.1,3.55,s*1.7,root,.02); bx(.02,.48,.24,chrome,4.06,3.55,s*1.7,root,.005);
      bx(.1,.14,.3,black,3.58,2.44,s*.6,root,.015); bx(.03,.1,.24,lampW,3.64,2.44,s*.6,root,.008); }
    add(new THREE.SphereGeometry(.16,14,8,0,PI*2,0,PI/2),white,3.65,4.33,0); rod([2.0,4.3,.4],[1.92,5.2,.42],.012,black);
    rod([3.6,2.6,.1],[3.76,3.5,.42],.014,black);
    // platform and ladder (left)
    bx(1.5,.08,.92,black,2.75,2.3,-1.45); for(let i=0;i<5;i++) bx(1.4,.02,.05,silver,2.75,2.35,-1.17-i*.15,root,.004);
    for(const x of [2.72,3.2]) beam([x,.55,-2.2],[x,2.32,-1.88],.06,.08,black);
    for(let i=0;i<5;i++) bx(.46,.05,.24,silver,2.96,.62+i*.36,-2.17+i*.065,root,.012);
    for(const x of [2.62,3.32]) pipe([[x,1.35,-2.08],[x,2.3,-1.98],[x,3.1,-1.9],[x-.0,3.28,-1.78]],.024,chrome);
    for(const x of [2.62,3.32]) rod([x,1.55,-2.07],[x+(x<3?.1:-.12),1.55,-2.03],.018,chrome);
    for(const x of [2.62,3.32]) rod([x,2.34,-1.98],[x,2.3,-1.86],.024,chrome);
    rod([2.05,2.32,-1.86],[2.05,3.25,-1.86],.024,black); rod([2.05,3.25,-1.86],[2.62,3.25,-1.8],.024,black); rod([2.05,2.8,-1.86],[2.62,2.8,-1.93],.02,black);
    rod([3.45,2.32,-1.86],[3.45,3.2,-1.86],.024,black); rod([3.45,3.2,-1.86],[3.45,3.2,-1.1],.024,black); rod([3.45,2.8,-1.86],[3.45,2.8,-1.05],.02,black); rod([3.45,2.32,-1.1],[3.45,3.2,-1.1],.024,black); rod([3.32,3.1,-1.9],[3.45,3.1,-1.86],.02,black);

    // ================= UNLOADING AUGER (own group: turns about Y to swing out) =================
    const AX=1.25, AZ=-1.98;
    add(cyl(.27,.3,1.3,18),yel,AX,3.35,AZ); add(cyl(.34,.34,.12,18),black,AX,3.98,AZ); bx(.6,.5,.42,yelD,AX,3.05,AZ+.3); bx(.5,.16,.4,black,AX,2.72,AZ+.24);
    const AU=group(AX,4.04,AZ); AU.name='auger';
    add(cyl(.3,.3,.14,18),yelD,0,.04,0,AU); add(cyl(.25,.27,.4,18),yel,0,.26,0,AU); add(new THREE.SphereGeometry(.27,16,10),yel,0,.5,0,AU);
    const ay=x=>.5+(-x)*.03, tube=(a,b,r,m)=>rod([a,ay(a),0],[b,ay(b),0],r,m,AU,18);
    tube(0,-6.3,.21,yel); tube(-.35,-.5,.27,black); tube(-3.0,-3.16,.25,black); tube(-3.4,-4.7,.222,mats.team); tube(-3.3,-3.38,.224,white); tube(-4.72,-4.8,.224,white); tube(-6.2,-6.36,.25,black);
    for(let i=0;i<6;i++){ const a=i/6*PI*2; rod([-2.94,ay(-3)+Math.cos(a)*.225,Math.sin(a)*.225],[-3.22,ay(-3.2)+Math.cos(a)*.225,Math.sin(a)*.225],.02,silver,AU,6); }
    extrude([[-6.2,ay(-6.3)+.22],[-6.62,ay(-6.3)+.14],[-6.78,ay(-6.3)-.3],[-6.3,ay(-6.3)-.42],[-6.12,ay(-6.3)-.16]],.42,black,0,AU,.04);
    bx(.42,.3,.32,hose,-6.56,ay(-6.3)-.48,0,AU); rod([-2.0,ay(-2)-.2,0],[-.25,.1,0],.035,chrome,AU);
    bx(.08,.08,.12,lampW,-6.0,ay(-6)-.24,0,AU,.01);
    // rest cradle
    beam([-3.4,3.6,-1.5],[-3.4,4.35,AZ],.09,.1,black); bx(.12,.12,.4,black,-3.4,4.4,AZ);

    // ---- feeder house ----
    extrude([[1.55,1.15],[1.55,1.98],[2.2,1.98],[4.35,1.36],[4.35,.52]],1.36,yel,0,root,.05);
    extrude([[2.3,2.0],[4.2,1.44],[4.2,1.36],[2.3,1.9]],.9,yelD,0,root,.02);
    for(const s of [-1,1]){ rod([1.7,.98,s*.5],[2.7,.95,s*.5],.075,black); rod([2.7,.95,s*.5],[3.6,.78,s*.5],.04,chrome); cz(.2,.08,iron,3.95,1.02,s*.74,root,18); cz(.26,.08,iron,2.1,1.62,s*.74,root,18);
      rod([2.12,1.88,s*.75],[3.96,1.22,s*.75],.02,hose); rod([2.08,1.36,s*.75],[3.94,.82,s*.75],.02,hose); bx(.3,.06,.05,black,3.1,1.35,s*.73,root,.01); }

    // ================= HEADER (own group: pivots at the feeder) =================
    const HX=4.3, HY=.9, H=group(HX,HY,0); H.name='header'; const h=(x,y,z=0)=>[x-HX,y-HY,z], W=3.5;
    const hex=(pts,d,m,z,b)=>extrude(pts.map(p=>[p[0]-HX,p[1]-HY]),d,m,z,H,b), hb=(w,hh,d,m,x,y,z,b)=>bx(w,hh,d,m,x-HX,y-HY,z,H,b);
    const HR=(a,b,r,m,s)=>rod(h(...a),h(...b),r,m,H,s);
    hex([[4.34,.3],[4.34,1.6],[4.44,1.6],[4.5,.72],[4.72,.4],[5.0,.3],[5.85,.2],[5.85,.12],[4.6,.14]],2*W,yel,0,.02);
    hb(.24,.2,2*W+.06,mats.team,4.36,1.62,0); hb(.16,.18,2*W-.1,yelD,4.3,.5,0);
    for(let i=0;i<11;i++) hb(.09,1.1,.09,yelD,4.29,1.05,-3.4+i*.68);
    for(const z of [-3.1,-1.6,1.6,3.1]) hex([[4.5,.18],[5.5,.14],[5.6,.06],[5.3,0],[4.7,0],[4.45,.08]],.3,iron,z,.01);     // skid shoes
    // cross auger
    const ax=4.94, ay2=.76;
    cz(.15,2*W-.06,silver,ax-HX,ay2-HY,0,H,16); screw(-3.42,-.7,.14,.35,5,1,flightM,ax-HX,ay2-HY,H); screw(.7,3.42,.14,.35,5,1,flightM,ax-HX,ay2-HY,H).scale.x=-1;
    for(let i=0;i<12;i++){ const a=i*2.1; HR([ax,ay2,-.6+i*.11],[ax+Math.cos(a)*.34,ay2+Math.sin(a)*.34,-.6+i*.11],.014,chrome,6); }
    // cutter bar
    hb(.08,.05,2*W-.05,iron,5.88,.2,0,.01); hb(.1,.02,2*W-.1,silver,5.93,.225,0,.004);
    const gg=new THREE.ConeGeometry(.04,.26,5); for(let i=0;i<46;i++){ const m=add(gg,i%2?iron:silver,6.02-HX,.2-HY,-3.4+i*6.8/45,H); m.rotation.z=-PI/2; }
    // end sheets and crop dividers
    for(const s of [-1,1]){
      hex([[4.3,.16],[4.3,1.66],[4.7,1.66],[5.2,1.1],[6.1,.62],[6.35,.22],[6.0,.1]],.07,yel,s*3.53,.015);
      const D=[[5.7,s*3.42],[5.7,s*3.66],[6.2,s*3.64],[6.2,s*3.44]];
      frustum([[5.5,3.44],[5.5,3.66],[6.85,3.57],[6.85,3.53]].map(p=>[p[0]-HX,p[1]*s]),[[5.5,3.47],[5.5,3.63],[6.2,3.57],[6.2,3.53]].map(p=>[p[0]-HX,p[1]*s]),.1-HY,.62-HY,mats.team,H);
      HR([5.6,.66,s*3.55],[6.75,.2,s*3.55],.025,chrome);
      hb(.5,.5,.12,black,4.75,.9,s*3.6); cz(.18,.06,iron,4.94-HX,.76-HY,s*3.68,H,16); hb(.1,.14,.05,amber,4.45,1.45,s*3.59,.01);
      // reel arms and lift rams
      const p=[[4.32,1.68],[4.32,1.8],[5.2,1.74],[5.9,1.58],[5.9,1.46],[5.2,1.6]]; hex(p,.07,black,s*3.42,.01);
      HR([4.5,1.2,s*3.42],[4.85,1.4,s*3.42],.05,black); HR([4.85,1.4,s*3.42],[5.15,1.62,s*3.42],.028,chrome); }
    for(const s of [-1,1]) hb(.16,.2,.2,black,4.36,1.74,s*3.4);
    // ---- reel (own group: spins about Z) ----
    const RX=5.82, RY=1.52, RD=.62, R=group(RX-HX,RY-HY,0,H); R.name='reel';
    cz(.075,6.76,yelD,0,0,0,R,14); for(const s of [-1,1]) cz(.12,.1,silver,0,0,s*3.36,R,12);
    const LR=3.24, zs=[-3.2,-1.6,0,1.6,3.2], tg=cyl(.012,.018,.24,5);
    for(const z of zs){ cz(.17,.07,mats.team,0,0,z,R,12);
      for(let i=0;i<6;i++){ const a=i*PI/3+.26, b=a+PI/3; beam([0,0,z],[Math.cos(a)*RD,Math.sin(a)*RD,z],.07,.035,mats.team,R,.005); beam([Math.cos(a)*RD,Math.sin(a)*RD,z],[Math.cos(b)*RD,Math.sin(b)*RD,z],.05,.03,mats.team,R,.005); } }
    for(let i=0;i<6;i++){ const a=i*PI/3+.26, c=Math.cos(a), s=Math.sin(a);
      cz(.045,2*LR,yel,c*RD,s*RD,0,R,8);
      const b=bx(.16,.025,2*LR-.06,yel,c*(RD+.02),s*(RD+.02),0,R,.005); b.rotation.z=a;
      for(let k=0;k<25;k++){ const t=add(tg,black,c*(RD+.11)+s*.03,s*(RD+.11)-c*.03,-3.12+k*.26,R); t.rotation.z=a-PI/2+PI-.25; } }
    // hoses to the header
    for(const s of [-1,1]) pipe([[3.4,1.6,s*.4],[3.9,1.85,s*.5],[4.36,1.72,s*.6]],.022,hose);
  }
});
