registerVehicle({
  id:'tractor', nation:'United States', name:'Farm Tractor', role:'Red row-crop tractor pulling a five-furrow plough',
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
    const red = paint(0xc4231a), redD = paint(0x9c1a14), rimC = 0xe9dfc4;
    const rim = {m: M(rimC,{roughness:.6}), dbl: M(rimC,{roughness:.6, side:THREE.DoubleSide})};
    const seatM = M(0x3b3f42);

    // ---- wheels ----
    const RR = 1.12, RF = .76, FX = 2.72;
    for(const s of [-1,1]) farmWheel(0, RR, s*1.24, RR, .72, .6, s, 20, rim);
    for(const s of [-1,1]) farmWheel(FX, RF, s*1.12, RF, .5, .4, s, 16, rim);

    // ---- driveline ----
    cz(.17, 2.1, iron, 0,RR,0);
    for(const s of [-1,1]){ cz(.27,.3,iron,0,RR,s*.55); cz(.21,.12,silver,0,RR,s*.74); }
    bx(1.75,.86,.86, iron, .15,1.12,0);
    bx(.3,.55,.7, black, -.8,1.12,0);
    bx(2.4,.6,.66, iron, 2.05,1.12,0);
    bx(2.6,.16,.5, black, 2.3,.8,0);                       // frame rail
    bx(.32,.24,1.5, iron, FX,RF,0); cz(.09,1.9,silver,FX,RF,0);
    for(const s of [-1,1]){ cz(.19,.16,iron,FX,RF,s*.78); rod([FX-.28,RF,s*.72],[FX-.28,RF+.02,s*.2],.035,chrome);
      bx(.36,.1,.12,iron,FX-.18,RF,s*.76); }
    cx(.05,1.5,silver,1.8,.66,0);
    for(let i=0;i<5;i++) for(const s of [-1,1]) bx(.24,.36,.08, i%2?silver:iron, 1.35+i*.34,1.15,s*.35);  // engine ribs

    // ---- hood ----
    extrude([[.95,1.36],[3.5,1.36],[3.74,1.5],[3.78,1.92],[3.62,2.12],[3.1,2.24],[.95,2.42]], .96, red, 0, root, .07);
    extrude([[1.0,2.34],[1.0,2.47],[3.05,2.3],[3.45,2.2],[3.4,2.1]], .5, redD, 0, root, .03);   // raised spine
    for(const s of [-1,1]){
      extrude([[2.35,1.44],[3.5,1.44],[3.62,1.54],[3.66,1.86],[3.5,1.98],[2.55,2.0]], .06, black, s*.485, root, .015);
      for(let i=0;i<6;i++){ const m = bx(.92,.028,.04, iron, 3.03+i*.012,1.52+i*.08,s*.515,root,.005); }
      extrude([[1.0,2.0],[2.42,2.0],[2.52,2.2],[1.0,2.32]], .05, mats.team, s*.49, root, .012);  // team stripe
      extrude([[1.0,1.94],[2.39,1.94],[2.41,1.985],[1.0,1.985]], .05, white, s*.49, root, .01);
      for(let i=0;i<7;i++) bx(.05,.3,.03, black, 1.2+i*.15,1.66,s*.487,root,.005);     // louvres
      bx(.1,.05,.03, chrome, 2.2,1.86,s*.49,root,.008);
    }
    // nose: grille, headlights
    bx(.06,.44,.72, black, 3.85,1.68,0);
    for(let i=0;i<5;i++) bx(.04,.03,.66, silver, 3.89,1.52+i*.08,0,root,.006);
    bx(.05,.4,.05, chrome, 3.9,1.68,0,root,.01);
    for(const s of [-1,1]){
      extrude([[3.6,1.98],[3.84,1.94],[3.84,2.04],[3.72,2.15]], .3, black, s*.27, root, .015);
      bx(.05,.09,.24, lampW, 3.845,2.0,s*.27,root,.015).rotation.z = .25;
      cx(.075,.06,lampW,3.9,1.6,s*.22); cx(.092,.05,chrome,3.885,1.6,s*.22);
    }
    // front weights
    bx(.52,.16,.5, black, 3.7,1.0,0); bx(.1,.34,1.06, black, 3.86,1.02,0);
    for(let i=0;i<11;i++) extrude([[3.88,.76],[4.12,.72],[4.22,.82],[4.22,1.16],[4.14,1.24],[3.88,1.24]], .086, i%2?iron:seatM, (i-5)*.096, root, .012);
    cz(.03,1.14,chrome,4.05,1.0,0);

    // ---- exhaust stack and air cleaner ----
    const ex = 1.38, ez = .3;
    add(cyl(.12,.14,.1,14), iron, ex,2.42,ez);
    add(cyl(.115,.115,.72,16), chrome, ex,2.8,ez);
    for(let i=0;i<5;i++) add(cyl(.122,.122,.03,16), iron, ex,2.54+i*.13,ez);
    add(cyl(.07,.1,.1,14), chrome, ex,3.2,ez); add(cyl(.068,.068,.55,14), chrome, ex,3.5,ez);
    pipe([[ex,3.75,ez],[ex-.01,3.84,ez],[ex-.09,3.93,ez],[ex-.2,3.96,ez]], .068, chrome);
    cx(.055,.02,mats.dark,ex-.205,3.96,ez);
    add(cyl(.05,.05,.3,12), black, ex+.1,2.5,-.28); add(cyl(.13,.1,.12,16), black, ex+.1,2.68,-.28); add(cyl(.06,.14,.06,16), iron, ex+.1,2.77,-.28);

    // ---- cab ----
    bx(1.75,.3,1.5, black, .08,1.62,0);
    frustum([[-.78,-.74],[.98,-.74],[.98,.74],[-.78,.74]], [[-.8,-.75],[1.0,-.75],[1.0,.75],[-.8,.75]], 1.74,1.98, red);
    const B = [[-.76,-.72],[.96,-.72],[.96,.72],[-.76,.72]], T = [[-.84,-.78],[.8,-.78],[.8,.78],[-.84,.78]], y0=1.97, y1=3.12;
    frustum(B.map(p=>[p[0]*.985,p[1]*.985]), T.map(p=>[p[0]*.985,p[1]*.985]), y0, y1, glass);
    for(let i=0;i<4;i++){ const j=(i+1)%4, a=B[i], b=B[j], c=T[i], d=T[j];
      rod([a[0],y0,a[1]],[c[0],y1,c[1]],.045,black); rod([a[0],y0,a[1]],[b[0],y0,b[1]],.04,black); rod([c[0],y1,c[1]],[d[0],y1,d[1]],.045,black); }
    for(const s of [-1,1]){ rod([.05,y0,s*.725],[-.02,y1,s*.785],.035,black);          // door post
      rod([.12,2.25,s*.77],[.1,2.6,s*.785],.018,chrome); for(const k of [2.27,2.58]) rod([.115,k,s*.72],[.115,k,s*.78],.014,chrome); }
    // interior
    bx(.5,.16,.52,seatM,-.3,2.02,0); bx(.14,.62,.5,seatM,-.56,2.36,0).rotation.z=.12; bx(.1,.2,.3,seatM,-.62,2.76,0);
    rod([.6,1.95,0],[.42,2.32,0],.04,black); { const m = add(new THREE.TorusGeometry(.19,.024,6,20), black, .4,2.36,0); m.rotation.set(-1.05,PI/2,0,'YXZ'); }
    rod([.4,2.36,-.19],[.4,2.36,.19],.016,black); bx(.25,.35,.7,black,.72,2.1,0); bx(.5,.2,.16,black,-.2,2.2,.42); rod([.02,2.28,.42],[.05,2.46,.42],.018,black); add(new THREE.SphereGeometry(.035,8,6),tail,.05,2.47,.42);
    // roof
    plate([[-1.02,-.8],[-.9,-.92],[.92,-.92],[1.08,-.76],[1.08,.76],[.92,.92],[-.9,.92],[-1.02,.8]], 3.1,3.2, white, root, .03);
    plate([[-.98,-.76],[-.87,-.88],[.88,-.88],[1.03,-.73],[1.03,.73],[.88,.88],[-.87,.88],[-.98,.76]], 3.19,3.36, mats.team, root, .05);
    bx(.95,.05,1.0, mats.team, -.1,3.37,0); bx(.5,.04,.55,white,-.1,3.4,0,root,.015);
    for(const s of [-1,1]) for(const z of [.35,.68]){
      bx(.09,.11,.2,black,1.06,3.13,s*z,root,.015); bx(.03,.08,.16,lampW,1.105,3.13,s*z,root,.008);
      bx(.09,.11,.2,black,-1.0,3.13,s*z,root,.015); bx(.03,.08,.16,lampW,-1.045,3.13,s*z,root,.008); }
    add(cyl(.05,.07,.06,12),black,-.72,3.38,-.6); add(cyl(.065,.075,.14,12),amber,-.72,3.47,-.6);
    add(new THREE.SphereGeometry(.14,14,8,0,PI*2,0,PI/2),white,.72,3.35,0); rod([-.75,3.33,.6],[-.85,4.0,.62],.01,black);
    // wiper
    rod([.965,2.02,.1],[.875,2.7,.4],.012,black);
    // mirrors
    for(const s of [-1,1]){ rod([.84,2.9,s*.76],[1.0,2.9,s*1.22],.02,black); rod([.88,2.55,s*.74],[1.0,2.62,s*1.22],.016,black);
      rod([1.0,2.5,s*1.22],[1.0,2.95,s*1.22],.018,black); bx(.07,.38,.24,black,1.0,2.74,s*1.3,root,.02); bx(.02,.32,.19,chrome,.96,2.74,s*1.3,root,.005); }

    // ---- rear fenders ----
    for(const s of [-1,1]){
      const arc = [], a0=.42, a1=2.72, n=12, r0=1.2, r1=1.28;
      for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; arc.push([Math.cos(a)*r1, RR+Math.sin(a)*r1]); }
      for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; arc.push([Math.cos(a)*r0, RR+Math.sin(a)*r0]); }
      extrude(arc, .74, red, s*1.2, root, .02);
      const seg=[]; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; seg.push([Math.cos(a)*1.26, RR+Math.sin(a)*1.26]); }
      extrude(seg, .08, redD, s*.8, root, .01);
      const arc2=[]; for(let i=3;i<=9;i++){ const a=a0+(a1-a0)*i/n; arc2.push([Math.cos(a)*1.3, RR+Math.sin(a)*1.3]); } for(let i=9;i>=3;i--){ const a=a0+(a1-a0)*i/n; arc2.push([Math.cos(a)*1.25, RR+Math.sin(a)*1.25]); }
      extrude(arc2, .2, mats.team, s*1.36, root, .01);
      bx(.07,.13,.3,black,-1.14,1.72,s*1.34,root,.015); bx(.04,.1,.14,tail,-1.185,1.72,s*1.41,root,.01); bx(.04,.1,.1,amber,-1.185,1.72,s*1.27,root,.01);
      bx(.1,.08,.1,amber,.98,1.98,s*1.45,root,.015);
      rod([-.45,2.32,s*.95],[-.05,2.55,s*.95],.018,black); rod([.2,2.36,s*.95],[-.05,2.55,s*.95],.018,black);   // grab rail
    }

    // ---- steps (left), tank (right) ----
    bx(.7,.07,.62, black, 1.42,1.5,-.76);
    for(let i=0;i<3;i++){ bx(.46,.05,.26, silver, 1.5,.56+i*.31,-1.12+i*.03,root,.012); for(let k=0;k<3;k++) bx(.42,.02,.03,black,1.5,.59+i*.31,-1.2+i*.03+k*.08,root,.004); }
    for(const x of [1.25,1.75]) beam([x,.5,-1.1],[x,1.52,-1.02],.05,.07,black);
    pipe([[1.76,1.5,-1.0],[1.8,2.1,-.98],[1.6,2.3,-.9],[1.02,2.35,-.75]],.022,chrome);
    bx(.72,.6,.36,black,1.44,1.12,-.6); bx(.1,.3,.02,silver,1.44,1.15,-.785,root,.004);
    bx(.82,.72,.56,black,1.45,1.02,.68,root,.08); for(const x of [1.22,1.68]) bx(.06,.76,.6,silver,x,1.02,.68,root,.015); cz(.06,.05,tail,1.45,1.42,.8); add(cyl(.06,.06,.08,10),tail,1.45,1.41,.75);

    // ---- slow vehicle triangle ----
    { const s = new THREE.Shape([[-.2,-.12],[.2,-.12],[0,.22]].map(p=>new THREE.Vector2(...p)));
      const t = add(new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}), tail, -.88,1.86,-.45); t.rotation.y=-PI/2;
      const u = add(new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}), amber, -.895,1.865,-.45); u.rotation.y=-PI/2; u.scale.setScalar(.68); }

    // ---- three-point hitch ----
    const HX=-1.72, HY=.78;
    bx(.3,.5,.5,black,-.98,1.45,0);
    cz(.06,1.0,silver,-.98,1.62,0);
    for(const s of [-1,1]){
      beam([-.7,.86,s*.3],[HX,HY,s*.48],.1,.05,black); cz(.075,.09,silver,HX,HY,s*.48);
      beam([-.98,1.62,s*.46],[-1.42,1.52,s*.46],.09,.06,red); rod([-1.4,1.52,s*.46],[-1.36,.82,s*.42],.03,chrome);
      rod([-.9,1.1,s*.24],[-1.2,1.55,s*.44],.045,iron);
    }
    rod([-1.1,1.4,0],[HX,1.42,0],.03,chrome); cx(.055,.28,red,-1.42,1.41,0);
    cx(.045,.3,silver,-1.05,.92,0); bx(.8,.08,.16,black,-1.05,.74,0);

    // ================= PLOUGH (own group: rotate to lift) =================
    const P = group(HX,HY,0); P.name='plough';
    const pr = (x,y,z) => [x-HX,y-HY,z];
    const steel = M(0xb4b9bb,{roughness:.35, side:THREE.DoubleSide}), steelD = M(0x6d7375,{roughness:.5});
    const BY = 1.16, A = [-2.05,BY,.98], Z = [-5.75,BY,-1.2];
    const at = t => [A[0]+(Z[0]-A[0])*t, BY, A[2]+(Z[2]-A[2])*t];
    beam(pr(...A),pr(...Z),.2,.2,mats.team,P,.03);
    bx(.2,.2,2.1,mats.team,-1.98-HX,BY-HY,.05,P);               // headstock cross beam
    for(const s of [-1,1]){ beam(pr(HX,HY-.06,s*.4),pr(-1.98,BY+.05,s*.4),.16,.05,redD,P); beam(pr(-1.96,BY,s*.38),pr(HX,1.46,s*.05),.09,.06,redD,P);
      cz(.035,.2,silver,0,0,s*.45,P,10); }
    cz(.035,.18,silver,0,1.42-HY,0,P,10);
    beam(pr(HX-.02,1.44,0),pr(...at(.42).map((v,i)=>i==1?v+.1:v)),.08,.08,redD,P);
    beam(pr(-1.98,BY,-.85),pr(...at(.5)),.12,.12,redD,P);
    // plough bottoms
    function board(){
      const nu=8,nv=6,pos=[],ix=[];
      for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const u=i/nu,v=j/nv;
        const lean = .34*u*u*v*v - .1*Math.sin(PI*v)*(1-.4*u);
        pos.push(-.88*u + .12*v*(1-u) - .16*v*v*(1-u), .14+v*(.5+.1*Math.sin(PI*u))*(1-.12*u) + .06*u, .5*u + lean); }
      for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=i*(nv+1)+j,b=a+nv+1; ix.push(a,a+1,b, b,a+1,b+1); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(pos.length/3*2).fill(0),2)); g.setIndex(ix); g.computeVertexNormals(); return g;
    }
    const bg = board(), N=5;
    for(let i=0;i<N;i++){
      const p = at(.07+i*.215), q = group(p[0]-HX,-HY,p[2],P); q.name='bottom_'+(i+1);
      bx(.3,.28,.3,redD,0,BY,0,q);                                        // clamp
      for(const k of [-1,1]) for(const l of [-1,1]) cz(.022,.34,silver,k*.1,BY+l*.09,0,q,6);
      extrude([[.12,BY-.05],[-.14,BY-.05],[-.32,.75],[-.32,.16],[-.04,.1],[-.12,.3],[-.12,.75]], .09, red, -.045, q, .015);
      add(bg, steel, .34,0,-.07,q);
      // share: wedge along the ground
      frustum([[.52,-.12],[-.55,.43],[-.68,.4],[-.1,-.1]], [[.4,-.11],[-.52,.44],[-.6,.42],[0,-.1]], 0,.17, steelD, q);
      bx(.85,.16,.05,steelD,-.12,.1,-.13,q,.01);                               // landside
      rod([-.12,.55,.02],[-.2,.45,.14],.028,iron,q);
      // disc coulter
      const c = [.62,.4,-.12];
      cz(.29,.022,steel,...c,q,22); cz(.07,.12,iron,...c,q,10);
      beam([.12,BY,-.05],[.62,BY-.05,-.2],.07,.07,redD,q); beam([.62,BY-.03,-.2],[.62,.38,-.2],.06,.05,redD,q);
      cz(.035,.16,silver,.62,.4,-.15,q,8);
    }
    // tail wheel
    { const w = at(1); 
      const wg = group(w[0]-.42-HX, .34-HY, w[2]-.1, P); wg.name='wheel_5';
      const ty = add(new THREE.LatheGeometry([[.2,-.07],[.3,-.1],[.34,-.06],[.34,.06],[.3,.1],[.2,.07]].map(p=>new THREE.Vector2(...p)),24),mats.rubber,0,0,0,wg); ty.rotation.x=PI/2;
      cz(.205,.08,rim.m,0,0,0,wg,20); cz(.07,.2,iron,0,0,0,wg,10); for(let i=0;i<5;i++){const a=i/5*PI*2; cz(.018,.1,iron,Math.cos(a)*.12,Math.sin(a)*.12,0,wg,6);}
      beam(pr(w[0]+.1,BY,w[2]),pr(w[0]-.42,BY+.02,w[2]+.08),.14,.12,redD,P);
      beam(pr(w[0]-.42,BY+.2,w[2]+.08),pr(w[0]-.42,.32,w[2]+.08),.09,.06,redD,P);
      cz(.035,.24,silver,w[0]-.42-HX,.34-HY,w[2]-.0,P,8); rod(pr(w[0]-.42,BY+.15,w[2]+.08),pr(w[0]-.42,BY+.42,w[2]+.08),.025,chrome,P); }
    // hydraulic hoses
    for(let i=0;i<4;i++){ const z=-.15+i*.1; pipe([[-1.08,1.62-(i%2)*.1,z],[-1.4,1.86,z*1.3],[-1.75,1.7,z],[-2.0,BY+.1,z*1.4]].map(p=>pr(...p)),.018,i%2?hose:tail,P); cx(.03,.1,silver,-1.12-HX,1.62-(i%2)*.1-HY,z,P,8); }
  }
});
