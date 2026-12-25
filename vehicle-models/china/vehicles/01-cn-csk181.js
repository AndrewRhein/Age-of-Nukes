// CSK-181 Mengshi
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-csk181', nation:'China', name:'CSK-181 Mengshi', role:'Recon vehicle — armoured 4×4 scout, shielded 12.7 mm roof gun', build(K){
  const {THREE, add, box, extrude, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, HP = PI/2, SIDES = [-1, 1];
  const V = (x,y,z) => new THREE.Vector3(x,y,z);

  // ---------- modelling helpers: cached primitives, fused assemblies, rods, cables, lofts ----------
  const cache = {};
  const memo = (k, f) => cache[k] || (cache[k] = f());
  const bx = (w,h,d,v=0) => memo('b'+[w,h,d,v], () => v ? box(w,h,d,v) : new THREE.BoxGeometry(w,h,d));
  const cy = (a,b,h,s=18) => memo('c'+[a,b,h,s], () => new THREE.CylinderGeometry(a,b,h,s));
  const tor = (r,t,a=6,s=16,arc=PI*2) => memo('t'+[r,t,a,s,arc], () => new THREE.TorusGeometry(r,t,a,s,arc));
  const put = (g,mat,x,y,z,par,rx=0,ry=0,rz=0) => { const m = add(g,mat,x,y,z,par); m.rotation.set(rx,ry,rz); return m; };
  const at = (g,x,y,z,rx=0,ry=0,rz=0) => ({g, m:new THREE.Matrix4().compose(V(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), V(1,1,1))});
  const spanM = (p,q,axis) => new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(axis, q.clone().sub(p).normalize()), V(1,1,1));
  const rodAt = (p,q,r,s=8) => ({g:cy(r,r,+p.distanceTo(q).toFixed(4),s), m:spanM(p,q,V(0,1,0))});
  function fuse(list, mat, par){
    const P=[], N=[], U=[];
    list.forEach(({g,m}) => { const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
      const a=q.attributes; for(let i=0;i<a.position.array.length;i++){ P.push(a.position.array[i]); N.push(a.normal.array[i]); } for(let i=0;i<a.uv.array.length;i++) U.push(a.uv.array[i]); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2));
    return mat ? add(g, mat, 0,0,0, par) : g;
  }
  const rod = (p,q,r,mat,par,s=8) => { const e = rodAt(V(...p),V(...q),r,s), m = add(e.g,mat,0,0,0,par); m.applyMatrix4(e.m); return m; };
  const beam = (p,q,h,w,mat,par) => { const a=V(...p), b=V(...q), m = add(bx(+a.distanceTo(b).toFixed(4),h,w), mat, (p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2, par); m.rotation.order='YZX'; m.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x); m.rotation.z=Math.atan2(b.y-a.y, Math.hypot(b.x-a.x,b.z-a.z)); return m; };
  const cable = (pts,r,mat,par,n=30) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))), n, r, 6), mat, 0,0,0, par);
  // bolt heads: one fused mesh per row. dir = axis they stand on
  const bolts = (pts,dir,mat,par,r=.013) => fuse(pts.map(p => at(cy(r,r,.018,6), p[0],p[1],p[2], dir==='z'?HP:0, 0, dir==='x'?HP:0)), mat, par);
  const row = (x0,x1,n,f) => Array.from({length:n}, (_,i) => f(x0+(x1-x0)*i/(n-1)));
  const grab = (p,q,up,mat,par) => { const a=V(...p), b=V(...q), u=V(...up); return fuse([rodAt(a,a.clone().add(u),.009,6), rodAt(b,b.clone().add(u),.009,6), rodAt(a.clone().add(u),b.clone().add(u),.009,6)], mat, par); };
  const lathe = (pts,s=24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0],p[1])), s);
  // ---------- materials shared by every part ----------
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x47433b, {roughness:.68, metalness:.3}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x4d4a36, {roughness:.95}), CANV2 = paint(0x55523f, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);

  // ---------- fittings ----------
  // sheet-metal stowage bin with overlapping lid, hinges and hasps; y = underside
  // flat fuel cell with pressed ribs, filler cap and tie-down straps
  // round crew hatch with hinge, handle, locking bolts
  // vision block: hooded housing with a dark prism facing direction a
  // 12.7 mm machine gun: receiver, ribbed barrel, muzzle brake, feed, ammunition box. origin at the trunnion, muzzle +x
  function kord(par,mat,ammoSide=1){
    add(bx(.52,.105,.085,.012),STEEL,.02,0,0,par); add(bx(.3,.03,.09),STEEL,-.02,.062,0,par); put(cy(.03,.03,.2,12),STEEL,.36,.005,0,par,0,0,HP);
    put(cy(.0165,.019,.92,12),STEEL,.9,.005,0,par,0,0,-HP); put(cy(.028,.028,.1,12),STEEL,1.38,.005,0,par,0,0,HP); fuse([0,1].map(i=>at(bx(.014,.04,.06),1.355+i*.04,.005,0)),DARK,par);
    put(cy(.011,.011,.5,8),STEEL,.62,-.035,0,par,0,0,HP); add(bx(.012,.05,.012),STEEL,1.26,.04,0,par);
    add(bx(.3,.2,.14,.012),mat,-.02,-.05,ammoSide*.17,par); add(bx(.31,.014,.15),mat,-.02,.055,ammoSide*.17,par); add(bx(.09,.03,.1),STEEL,.06,.03,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.14,8),-.28,.03,0,HP), at(bx(.06,.05,.03),-.26,0,0)],STEEL,par);
  }
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
  // main gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet
  // flat-bar cage: thin horizontal slats on posts between plan points
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  // louvred grille: dark well, frame, thin angled blades. long axis z
  function grille(x,y,z,lx,lz,n,mat,par){
    add(bx(lx,.012,lz),GAP,x,y+.004,z,par);
    add(bx(.035,.034,lz+.03),mat,x-lx/2,y+.014,z,par); add(bx(.035,.034,lz+.03),mat,x+lx/2,y+.014,z,par); add(bx(lx,.034,.035),mat,x,y+.014,z-lz/2,par); add(bx(lx,.034,.035),mat,x,y+.014,z+lz/2,par);
    for(let i=0;i<n;i++) put(bx(+(lx/n*.5).toFixed(4),.007,lz-.03),mat,x-lx/2+lx*(i+.5)/n,y+.02,z,par,0,0,.32);
    const m=Math.max(1,Math.round(lz/.6)); for(let i=1;i<m;i++) add(bx(lx,.03,.02),mat,x,y+.02,z-lz/2+lz*i/m,par);
  }
  // bolted deck plate
  // gunner's sight in an armoured box: bolted roof, hinged door folded out, two windows
  // digital three-tone woodland scheme: 8 cm square cells, projected from world space so it runs across plates
  const camoTex = (() => { const n=64, a=document.createElement('canvas'); a.width=a.height=512; const g=a.getContext('2d'); let s=5113; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const field=(fx,fy)=>{ const L=Array.from({length:fx*fy},r), f=t=>t*t*(3-2*t); return (x,y)=>{ const u=x/n*fx, v=y/n*fy, i=Math.floor(u), j=Math.floor(v), p=f(u-i), q=f(v-j), k=(c,d)=>L[(d%fy)*fx+c%fx]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const d1=field(6,9), d2=field(15,21), e1=field(5,8), e2=field(16,20), f1=field(9,13);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const d=d1(x,y)*.72+d2(x,y)*.28+(r()-.5)*.05, e=e1(x,y)*.72+e2(x,y)*.28+(r()-.5)*.05;
      g.fillStyle = d>.6?'#2b3126':e>.62?'#5f5a43':f1(x,y)>.72?'#4b523a':'#414931'; g.fillRect(x*8,y*8,8,8); }
    const t=new THREE.CanvasTexture(a); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  const G = cam({}), GS = cam({flatShading:false}), P1 = paint(0x525a3c), W = paint(0x4d5639), BAG = paint(0x565640,{roughness:.95}), NET = paint(0x434a33,{roughness:.98});
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // tubular stowage basket round the bustle: plan points, rail heights
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  // laser warning receiver: small drum with slit windows
  // commander's panoramic sight: pedestal, rotating head with a hooded window
  function projectCamo(){ K.root.updateMatrixWorld(true); const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------
  // makeWheel({r,w,rim,lugs,skew,studs,wm}) builds shared geometry once; placeWheel(W,x,z,sd) puts one on the ground, outboard side = sd
  function makeWheel(c){
    const {r,w,rim}=c, h=w/2, n=c.lugs||24, sk=c.skew===undefined?.42:c.skew, d=.026, q=r-d, face=c.face===undefined?.1:c.face, p=PI*2/n, wd=PI*2*r/n;   // lathe axis +y = outboard
    const casing=lathe([[rim-.012,-h*.74],[rim+.012,-h*.8],[rim+.05,-h*.93],[(rim+r)/2,-h],[q-.05,-h*.95],[q-.012,-h*.84],[q,-h*.7],[q,h*.7],[q-.012,h*.84],[q-.05,h*.95],[(rim+r)/2,h],[rim+.05,h*.93],[rim+.012,h*.8],[rim-.012,h*.74]],40);
    const M4=(a,x,y,z,rx,rz)=>new THREE.Matrix4().makeRotationY(a).multiply(at(null,x,y,z,rx,0,rz).m), L=[];
    for(let i=0;i<n;i++) [-1,1].forEach(s=>{ const a=(i+(s>0?.5:0))*p;
      L.push({g:bx(d+.012,+(h*.86).toFixed(3),+(wd*.46).toFixed(3)),m:M4(a,r-d/2-.007,s*h*.44,0,s*sk,0)});                                                   // tread bar
      L.push({g:bx(.022,.075,+(wd*.44).toFixed(3)),m:M4(a+s*0+(-sk*h*.42/r),q-.034,s*h*.905,0,0,s*.62)}); });                                                                // shoulder block
    const tread=fuse(L);
    // raised moulding rings and lettering bars on the sidewall
    const mr=(rim+r)/2, side=fuse([at(tor(rim+.055,.005,5,40),0,h*.945,0,HP),at(tor(q-.055,.005,5,40),0,h*.955,0,HP),...Array.from({length:22},(_,i)=>{ const a=(i<11?i:i+7)*.17; return {g:bx(.03,.006,.018),m:M4(a,mr,h+.0,0,0,0)}; })]);
    const f=h*.74, rimG=lathe([[rim-.05,f-.09],[rim-.035,f-.03],[rim-.012,f-.012],[rim+.012,f+.012],[rim+.014,f+.03],[rim-.004,f+.032],[rim-.02,f+.012],[rim-.045,f-.004],[rim-.055,face-.03],[rim-.07,face-.045],[.17,face-.055],[.165,face-.03]],36);
    const backG=lathe([[.14,-.03],[rim-.05,-.05],[rim-.03,-f+.03],[rim+.012,-f-.02],[rim+.012,-f],[rim-.02,-f+.01]].reverse(),32);
    const boltG=fuse(Array.from({length:c.studs||12},(_,i)=>{ const a=i/(c.studs||12)*PI*2; return at(cy(.013,.013,.03,6),Math.cos(a)*(rim-.062),face-.028,Math.sin(a)*(rim-.062)); }));
    const slotG=fuse(Array.from({length:6},(_,i)=>{ const a=(i+.5)/6*PI*2; return at(cy(.03,.03,.008,16),Math.cos(a)*(rim*.72+.01),face-.047,Math.sin(a)*(rim*.72+.01)); }));
    // planetary hub reducer: stepped drum, bolted cover, filler plug
    const hubG=lathe([[.17,face-.07],[.168,face+.01],[.152,face+.03],[.145,face+.075],[.128,face+.09],[.085,face+.096],[.078,face+.116],[.03,face+.12],[0,face+.12]],28);
    const hubB=fuse(Array.from({length:12},(_,i)=>{ const a=i/12*PI*2; return at(cy(.009,.009,.02,6),Math.cos(a)*.112,face+.096,Math.sin(a)*.112); }).concat(Array.from({length:8},(_,i)=>{ const a=i/8*PI*2; return at(cy(.011,.011,.03,6),Math.cos(a)*.158,face+.03,Math.sin(a)*.158); })));
    // inflation hose from the hub to the valve on the rim, under a guard strap
    const v=(x,y)=>V(x,face+y,0), hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.02,.125),v(.09,.13),v(.17,.07),v(rim-.05,.0)]),14,.009,6), valve=fuse([at(cy(.022,.022,.03,12),.015,face+.13,0),at(cy(.018,.018,.05,10),rim-.045,face+.0,0),at(bx(.1,.006,.05),.19,face+.052,0,0,0,-.62)]);
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; wheelParts(W,o); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});

  function wheelParts(W,o){ const p=(a,m)=>add(a,m,0,0,0,o); p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); }
  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  const M2=M(0x7d5a2a);
  // =====================================================================
  // CSK-181: 5.4 m long, 2.4 m wide, 3.3 m wheelbase. High square bonnet, four-door armoured cab, short sloped load cover
  // =====================================================================
  const FX=1.7, RX=-1.62, RD=2.17;
  const WH=makeWheel({r:.52,w:.34,rim:.235,lugs:24,studs:12,wm:W,face:.06});
  // ---------- chassis, suspension, wheels ----------
  SIDES.forEach(sd=>add(bx(5.0,.16,.1,.01),DARK,-.02,.68,sd*.42)); [2.2,.9,-.9,-2.3].forEach(x=>add(bx(.1,.12,.84),DARK,x,.68,0));
  add(bx(.9,.26,.5,.04),DARK,.3,.6,0); rod([1.7,.52,0],[-1.62,.52,0],.045,STEEL,undefined,12);
  [FX,RX].forEach(x=>{ add(bx(.36,.28,.36,.05),W,x,.52,0); SIDES.forEach(sd=>{ placeWheel(WH,x,sd*1.0,sd,undefined,0,(x>0?0:HP)+(sd>0?PI:0));
    rod([x,.51,sd*.15],[x,.49,sd*.92],.035,STEEL,undefined,12); put(cy(.12,.14,.16,18),W,x,.49,sd*.82,undefined,HP);
    [-.18,.18].forEach(k=>{ beam([x+k,.5,sd*.36],[x+k*.3,.38,sd*.86],.05,.06,W); beam([x+k,.76,sd*.42],[x+k*.3,.63,sd*.84],.045,.05,W); });
    rod([x+.06,.42,sd*.72],[x+.06,1.02,sd*.6],.032,STEEL,undefined,12); fuse(row(.62,.96,7,y=>at(tor(.07,.012,6,14),x+.06,y,sd*(.72-(y-.42)*.2),HP)),DARK); }); });
  // ---------- body tub: shallow V floor, lower cab, engine box, load box ----------
  solid([[1.0,.5,.3],[-1.0,.5,.3]],[[1.05,.76,1.06],[-1.02,.76,1.06]],G);
  solid([[1.05,.76,1.08],[-1.04,.76,1.08]],[[1.05,1.34,1.18],[-1.04,1.34,1.18]],G);
  solid([[2.46,.78,.8],[.98,.78,.8]],[[2.46,1.3,.82],[.98,1.42,.82]],G); solid([[-1.0,.74,.8],[-2.58,.78,.8]],[[-1.0,1.34,.83],[-2.6,1.34,.83]],G);
  const arch=(cx,a0,a1)=>row(a0,a1,15,a=>[cx+.6*Math.cos(a),.49+.6*Math.sin(a)]);
  SIDES.forEach(sd=>{
    extrude([[1.03,.78],...arch(FX,PI-.504,.504),[2.44,.8],[2.54,.95],[2.5,1.31],[1.03,1.42]],.39,G,sd*.995,undefined,.018);
    extrude([[-1.02,.78],...arch(RX,.504,PI-.504),[-2.5,.82],[-2.62,.95],[-2.62,1.34],[-1.02,1.34]],.39,G,sd*.995,undefined,.018);
    // rubber arch lips and dark liners
    [FX,RX].forEach(x=>{ const s=[...row(.3,PI-.3,17,a=>[x+.645*Math.cos(a),.49+.645*Math.sin(a)]),...row(PI-.3,.3,17,a=>[x+.6*Math.cos(a),.49+.6*Math.sin(a)])];
      extrude(s,.09,P1,sd*1.195,undefined,.008); bolts(row(.4,PI-.4,8,a=>[x+.62*Math.cos(a),.49+.62*Math.sin(a),sd*1.24]),'z',STEEL,undefined,.01); add(bx(1.0,.02,.36),GAP,x,1.082,sd*.98); });
    put(bx(.014,.36,.34),RUB,RX-.66,.62,sd*1.0,undefined,0,0,-.08); put(bx(.014,.3,.32),RUB,FX-.62,.64,sd*1.0,undefined,0,0,-.08);
  });
  // ---------- bonnet ----------
  solid([[2.5,1.29,.98],[.9,1.4,1.0]],[[2.42,1.39,.88],[.8,1.55,.93]],G);
  const HD=front(1.65,1.466,Math.atan2(.16,1.62)); add(bx(1.16,.03,1.12,.012),G,-.02,.012,0,HD);
  fuse([at(bx(1.2,.008,.012),-.02,.002,.6),at(bx(1.2,.008,.012),-.02,.002,-.6),at(bx(.012,.008,1.7),.6,.004,0),at(bx(.012,.008,1.8),-.66,.004,0)],GAP,HD);
  grille(.18,.026,0,.42,.62,9,P1,HD); SIDES.forEach(sd=>{ grille(-.32,.026,sd*.42,.26,.3,6,P1,HD); fuse([-.4,.35].map(k=>at(bx(.09,.03,.05),k,.012,sd*.63)),STEEL,HD); grab([.45,.028,sd*.4-.07],[.45,.028,sd*.4+.07],[0,.035,0],STEEL,HD);
    put(tor(.035,.011,6,14),STEEL,.66,.03,sd*.72,HD,0,HP); });
  add(bx(.3,.012,.44),TEAM,-.34,.034,0,HD); bolts(row(-.55,.5,7,x=>[x,.03,-.53]).concat(row(-.55,.5,7,x=>[x,.03,.53]),row(-.4,.4,5,z=>[.53,.03,z])),'y',STEEL,HD,.011);
  // ---------- nose: slatted grille, lamp boxes, winch bumper ----------
  add(bx(.03,.38,1.14),GAP,2.475,1.08,0); [-.58,0,.58].forEach(z=>add(bx(.07,.4,.04,.008),P1,2.495,1.08,z)); [.875,1.285].forEach(y=>add(bx(.07,.04,1.2,.008),P1,2.495,y,0)); for(let i=0;i<7;i++) put(bx(.05,.016,1.12),P1,2.49,.93+i*.05,0,undefined,0,0,-.45);
  SIDES.forEach(sd=>{ const z=sd*.86; add(bx(.05,.3,.46,.012),P1,2.525,1.1,z); add(bx(.012,.23,.38),GAP,2.55,1.1,z);
    [-.09,.09].forEach(k=>{ put(lathe([[.082,-.02],[.09,.0],[.082,.02],[.075,.012]],20),P1,2.555,1.12,z+k,undefined,0,0,-HP); put(cy(.076,.076,.014,20),LAMP,2.557,1.12,z+k,undefined,0,0,HP); });
    add(bx(.02,.04,.3),M(0x7d5a2a),2.553,1.01,z); fuse([-.1,.0,.1].map(k=>rodAt(V(2.585,.97,z+k),V(2.585,1.23,z+k),.006,6)).concat([.97,1.23].map(y=>rodAt(V(2.585,y,z-.19),V(2.585,y,z+.19),.006,6)),[-.19,.19].map(k=>rodAt(V(2.53,1.1,z+k),V(2.585,1.1,z+k),.006,6)),[-.19,.19].map(k=>rodAt(V(2.585,.97,z+k),V(2.585,1.23,z+k),.006,6))),STEEL);
    put(tor(.055,.02,8,14,PI*1.5),STEEL,2.76,.66,sd*.62,undefined,0,0,-.8); add(bx(.08,.12,.1,.01),P1,2.72,.7,sd*.62); });
  // bumper: deep centre section with swept corners, lamps let into it, tubular guard above
  solid([[2.36,.62,1.1],[2.48,.62,1.08],[2.68,.6,.66]],[[2.36,.87,1.16],[2.5,.87,1.14],[2.7,.87,.68]],P1); solid([[2.3,.52,.6],[2.5,.52,.58]],[[2.3,.62,.9],[2.67,.6,.64]],P1);
  SIDES.forEach(sd=>{ const g=group(2.61,.75,sd*.92); g.rotation.y=-sd*Math.atan2(.2,.46); add(bx(.05,.12,.17,.008),P1,.0,0,0,g); put(cy(.045,.045,.02,18),LAMP,.03,0,0,g,0,0,HP); bolts([-.2,.17].flatMap(z=>[-.06,.06].map(y=>[.006,y,z])),'x',STEEL,g);
    rod([2.62,.85,sd*.5],[2.67,1.2,sd*.5],.022,P1,undefined,12); rod([2.67,1.2,sd*.5],[2.52,1.24,sd*.55],.018,P1,undefined,12); add(bx(.07,.012,.3),DARK,2.62,.874,sd*.82);
    put(cy(.016,.016,.14,8),STEEL,2.74,.7,sd*.62,undefined,HP); });
  rod([2.67,1.2,-.51],[2.67,1.2,.51],.022,P1,undefined,12); rod([2.645,1.03,-.51],[2.645,1.03,.51],.018,P1,undefined,12);
  add(bx(.02,.14,.5),GAP,2.702,.74,0); fuse([-.06,.06].map(z=>at(cy(.014,.014,.13,8),2.712,.74,z)),STEEL); fuse([.69,.79].map(y=>at(cy(.014,.014,.2,8),2.712,y,0,HP)),STEEL); put(tor(.03,.01,6,12),STEEL,2.73,.74,0,undefined,HP);
  bolts([-.6,-.36,.36,.6].flatMap(z=>[.68,.81].map(y=>[2.705,y,z])),'x',STEEL); put(bx(.02,.3,1.5,.006),P1,2.36,.56,0,undefined,0,0,-.75);
  // ---------- cab: raked split windscreen, sides leaning in ----------
  solid([[1.0,1.34,.98],[.86,1.34,1.18],[-1.1,1.34,1.18]],[[.5,RD,.8],[.4,RD,.93],[-1.1,RD,.93]],G);
  const SA=Math.atan(.25/.83), zU=y=>1.18-.25*(y-1.34)/.83, LA=-Math.atan(.1/.58);
  const up=(x,sd)=>{ const g=group(x,1.34,sd*1.18); g.rotation.x=-sd*SA; return g; };      // y runs up the leaning cab side
  const lo=(x,sd)=>{ const g=group(x,.76,sd*1.08); g.rotation.x=-sd*LA; return g; };
  const AW=Math.atan2(.83,.5), WS=front(.745,1.763,AW);
  SIDES.forEach(sd=>{ const z=sd*.405; add(bx(.62,.05,.76,.012),P1,-.05,.012,z,WS); add(bx(.52,.012,.66),GAP,-.05,.038,z,WS); add(bx(.48,.012,.62),GLASS,-.05,.043,z,WS); bolts([-.33,.23].flatMap(x=>[-.32,-.11,.11,.32].map(k=>[x,.04,z+k])),'y',STEEL,WS,.01);
    rod([.24,.055,z+.1],[-.1,.055,z-.12],.007,DARK,WS); rod([.06,.056,z-.2],[-.24,.056,z-.05],.008,RUB,WS); put(cy(.022,.022,.03,10),DARK,.24,.05,z+.1,WS); });
  add(bx(.06,.03,1.62),P1,.33,.03,0,WS);
  const trap=(pts,k)=>{ const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length, cyy=pts.reduce((a,p)=>a+p[1],0)/pts.length; return pts.map(([x,y])=>{ const dx=x-cx, dy=y-cyy; return [x-Math.sign(dx)*Math.min(k,Math.abs(dx)),y-Math.sign(dy)*k]; }); };
  SIDES.forEach(sd=>{ const o=sd, U0=up(0,sd), D0=lo(0,sd);
    // doors: upper leaf with window, lower leaf with ribs; dark joints all round
    const DU=[[[.8,.0],[.44,.79],[-.09,.79],[-.09,.0]],[[-.14,.0],[-.14,.79],[-1.0,.79],[-1.0,.0]]], WN=[[[.62,.12],[.36,.68],[-.0,.68],[-.0,.12]],[[-.24,.12],[-.24,.68],[-.88,.68],[-.88,.12]]];
    DU.forEach((p,i)=>{ extrude(p,.012,GAP,o*.002,U0,0); extrude(trap(p,.014),.044,G,o*.012,U0,.006); extrude(WN[i],.05,P1,o*.034,U0,.01); extrude(trap(WN[i],.05),.012,GAP,o*.058,U0,0); extrude(trap(WN[i],.062),.012,GLASS,o*.061,U0,0);
      const xs=WN[i].map(q=>q[0]), a=Math.min(...xs), b=xs[3]>xs[0]?xs[3]:xs[0]; bolts(row(a+.05,b-.05,5,v=>[v,.145,o*.06]).concat(row(a+.05,(i?b:.36)-.04,4,v=>[v,.657,o*.06])),'z',STEEL,U0,.009); });
    [[-.09,.86],[-1.0,-.14]].forEach(([a,b],i)=>{ const c=(a+b)/2,l=b-a; add(bx(l,.5,.012),GAP,c,.32,o*.002,D0); add(bx(l-.028,.475,.04,.006),G,c,.325,o*.012,D0);
      add(bx(l-.2,.2,.02,.006),G,c,.19,o*.034,D0); bolts([-1,1].flatMap(k=>[.12,.26].map(y=>[c+k*(l/2-.13),y,o*.045])),'z',STEEL,D0,.01);
      add(bx(.17,.05,.035,.008),DARK,a+.14,.37,o*.036,D0); put(cy(.018,.018,.012,10),STEEL,a+.3,.37,o*.034,D0,HP); [.12,.4].forEach(y=>put(cy(.02,.02,.13,10),STEEL,b-.005,y,o*.035,D0)); put(cy(.018,.018,.14,10),STEEL,(i?-.14:.76),.12,o*.035,U0); });
    // side step on brackets
    add(bx(1.7,.035,.2,.008),DARK,0,.55,sd*1.1); [-.7,0,.7].forEach(x=>beam([x,.56,sd*1.02],[x,.72,sd*.86],.03,.05,DARK)); fuse(row(-.8,.8,13,x=>at(bx(.03,.012,.17),x,.572,sd*1.1)),STEEL);
    // gutter, grab rails, lifting rings, roof smoke tubes, mirror
    add(bx(1.5,.025,.03),P1,-.33,RD-.012,sd*.94); [-.8,.0].forEach(x=>grab([x-.12,RD,sd*.86],[x+.12,RD,sd*.86],[0,.04,0],STEEL)); [.3,-1.02].forEach(x=>put(tor(.035,.011,6,14),STEEL,x,RD+.03,sd*.8,undefined,0,HP));
    smoke(.3,RD+.1,sd*.66,sd*.25,3,1,P1);
    { const x=.84,z=sd*1.37; rod([.82,1.4,sd*1.16],[x,1.5,z],.011,STEEL); rod([.62,1.78,sd*1.05],[x,1.8,z],.011,STEEL); rod([x,1.46,z],[x,1.86,z],.012,STEEL); add(bx(.06,.34,.2,.02),P1,x+.01,1.66,z); add(bx(.008,.29,.16),GLASS,x-.024,1.66,z); }
    // front wing: marker lamp, vents behind the wheel arch, bolts
    add(bx(.09,.035,.05,.008),P1,2.36,1.35,sd*1.1); put(cy(.022,.022,.05,12),M(0x7d5a2a),2.36,1.385,sd*1.1); add(bx(.1,.05,.012),STEEL,1.12,1.12,sd*1.192);
    // continuous team band
    add(bx(4.98,.065,.03),TEAM,-.05,1.262,sd*1.183);
    // rear quarter: panel, filler, bolt rows
    add(bx(.3,.22,.012),P1,-2.42,1.09,sd*1.193); bolts([-.12,.12].flatMap(k=>[1.01,1.17].map(y=>[-2.42+k,y,sd*1.2])),'z',STEEL);
  });
  put(cy(.075,.075,.03,20),P1,-1.12,1.14,1.19,undefined,HP); put(cy(.03,.03,.05,10),STEEL,-1.12,1.14,1.2,undefined,HP);
  // intake snorkel up the right windscreen pillar; exhaust under the left sill
  { rod([1.2,1.4,1.04],[1.2,1.5,1.1],.06,DARK,undefined,16); rod([1.2,1.5,1.1],[.9,1.58,1.15],.05,DARK,undefined,16); rod([.9,1.56,1.15],[.52,2.14,1.0],.05,DARK,undefined,16); rod([.52,2.12,1.0],[.52,2.3,.99],.05,DARK,undefined,16); put(lathe([[.05,0],[.095,.02],[.1,.05],[.1,.15],[.08,.18],[0,.19]],20),DARK,.52,2.28,.99); put(cy(.103,.103,.05,20),GAP,.52,2.37,.99); [.35,.75].forEach(t=>add(bx(.03,.05,.09),STEEL,.9-.38*t,1.56+.58*t,1.11-.15*t)); }
  rod([.9,.63,-.7],[-.7,.63,-.72],.07,SOOT,undefined,16); rod([-.7,.63,-.72],[-.98,.6,-1.08],.04,SOOT,undefined,12);
  // ---------- roof ----------
  fuse([at(bx(.012,.01,1.7),-.98,RD+.002,0),at(bx(1.3,.01,.012),-.35,RD+.002,.72),at(bx(1.3,.01,.012),-.35,RD+.002,-.72)],P1);
  whip(-1.0,RD,-.72,1.9); whip(-1.0,RD,.72,1.5); put(lathe([[.07,0],[.07,.03],[.05,.055],[0,.06]],20),BAG,-.98,RD,-.42); add(bx(.16,.1,.22,.012),P1,.32,RD+.05,0); add(bx(.012,.05,.16),GLASS,.404,RD+.055,0);
  // observation head on a stub mast: the scout's day and thermal sight
  { put(cy(.07,.09,.05,18),P1,-.97,RD+.02,.4); put(cy(.04,.04,.1,16),STEEL,-.97,RD+.07,.4); add(bx(.12,.06,.3,.012),P1,-.97,RD+.1,.4); put(lathe([[0,-.13],[.1,-.12],[.125,-.06],[.125,.06],[.1,.12],[0,.13]],22),P1,-.95,RD+.23,.4); [-.055,.06].forEach((k,i)=>{ put(cy(i?.04:.03,i?.04:.03,.05,16),DARK,-.835,RD+.25-i*.03,.4+k,undefined,0,0,HP); put(cy(i?.034:.025,i?.034:.025,.006,16),GLASS,-.807,RD+.25-i*.03,.4+k,undefined,0,0,HP); }); [-1,1].forEach(k=>add(bx(.08,.2,.02),P1,-.96,RD+.18,.4+k*.135)); }
  // roof: bolt rows, side rails, netting roll, searchlight and lead
  bolts(row(-.95,.3,9,x=>[x,RD+.004,.89]).concat(row(-.95,.3,9,x=>[x,RD+.004,-.89]),row(-.6,.6,7,z=>[-1.07,RD+.004,z])),'y',STEEL,undefined,.011);
  { const x=.36,z=-.3; put(cy(.02,.03,.08,10),STEEL,x,RD+.03,z); put(lathe([[0,-.07],[.05,-.065],[.07,-.02],[.075,.03],[.069,.035]],18),P1,x,RD+.13,z,undefined,0,0,-HP); put(cy(.067,.067,.012,18),LAMP,x+.027,RD+.13,z,undefined,0,0,HP); }
  { const g=group(-.35,RD+.085,-.81); g.rotation.y=HP; put(lathe([[0,-.42],[.06,-.415],[.075,-.38],[.07,-.15],[.077,.05],[.072,.25],[.075,.38],[.06,.415],[0,.42]],16),NET,0,0,0,g,HP); [-.28,0,.28].forEach(k=>put(tor(.078,.007,5,16),RUB,0,0,k,g)); }
  // ---------- load cover, spare wheel, tail ----------
  solid([[-1.08,1.34,1.18],[-2.62,1.34,1.18]],[[-1.08,2.0,.98],[-2.56,1.56,1.113]],G);
  const CA=Math.atan2(.44,1.48), CV=group(-1.82,1.78,0); CV.rotation.z=CA;
  fuse([-.6,.6].map(z=>at(bx(1.4,.022,.04),0,.01,z)).concat([-.66,.66].map(x=>at(bx(.04,.022,1.86),x,.01,0))),P1,CV); fuse([at(bx(1.5,.006,.014),0,.002,0)],GAP,CV);
  { const g=group(-.02,.14,0,CV); wheelParts(WH,g); add(bx(.06,.03,1.1),RUB,0,.165,0,CV).position.y=.305; rod([0,.3,.55],[0,.01,.74],.012,RUB,CV); rod([0,.3,-.55],[0,.01,-.74],.012,RUB,CV); }
  SIDES.forEach(sd=>{ // jerrycan pairs strapped to the cover's edge
    [-.28,.1].forEach((k,i)=>{ const x=.38-i*.0+(i?-.86:.0), g=group(x,.0,sd*.8,CV); add(bx(.34,.17,.24,.03),i?P1:BAG,0,.1,0,g); add(bx(.36,.012,.03),RUB,0,.19,0,g); add(bx(.03,.012,.26),RUB,-.08,.19,0,g); if(i) put(cy(.024,.024,.04,10),STEEL,.18,.14,.05,g,0,0,HP); });
    const S=group(-1.8,1.45,sd*1.147); S.rotation.x=-sd*.33; bolts(row(-.7,.6,8,x=>[x,-.05,sd*.004]),'z',STEEL,S); if(sd<0){ rod([-.6,.03,sd*.03],[.3,.03,sd*.03],.016,WOOD,S); add(bx(.24,.18,.012),STEEL,.4,.03,sd*.03,S); [-.4,.1].forEach(x=>add(bx(.03,.06,.04),STEEL,x,.03,sd*.015,S)); } else { rod([-.6,.02,sd*.03],[.45,.02,sd*.03],.013,STEEL,S); [-.4,.2].forEach(x=>add(bx(.03,.05,.04),STEEL,x,.02,sd*.015,S)); }
    add(bx(.03,.24,.13,.01),P1,-2.63,1.12,sd*1.05); [0,1,2].forEach(i=>put(cy(.034,.034,.014,14),i===1?M2:TAIL,-2.65,1.2-i*.078,sd*1.05,undefined,0,0,HP)); put(tor(.055,.02,8,14,PI*1.5),STEEL,-2.76,.7,sd*.55,undefined,0,PI,-.8); add(bx(.12,.12,.1,.01),P1,-2.68,.72,sd*.55); });
  add(bx(.012,.5,1.7),GAP,-2.6,1.08,0); add(bx(.05,.47,1.67,.01),G,-2.615,1.08,0); fuse([-.6,-.2,.2,.6].map(z=>at(bx(.02,.38,.05),-2.645,1.08,z)),G); fuse([-.7,.7].map(z=>at(cy(.022,.022,.14,10),-2.64,.86,z,HP)),STEEL); grab([-2.65,1.24,-.1],[-2.65,1.24,.1],[-.035,0,0],STEEL);
  add(bx(.16,.16,2.1,.02),P1,-2.6,.72,0); put(cy(.05,.05,.12,14),STEEL,-2.72,.72,0,undefined,0,0,HP); add(bx(.09,.13,.2,.01),P1,-2.63,1.42,0); [-.62,.62].forEach(z=>{ grab([-2.64,1.2,z-.09],[-2.64,1.2,z+.09],[-.05,0,0],STEEL); put(cy(.03,.03,.04,12),STEEL,-2.66,1.0,z*1.18,undefined,0,0,HP); }); number('27',.55,1.05,1.222,1,undefined,.15); number('27',.55,1.05,-1.222,-1,undefined,.15);
  // ---------- small fittings: firing ports in the glass, cover latches, tie-downs, tanks and boxes under the sills, brake hoses ----------
  add(bx(.2,.09,.16,.015),DARK,1.24,1.42,1.03); put(cy(.066,.066,.02,16),STEEL,1.2,1.5,1.1,undefined,-.3,0,.5);
  SIDES.forEach(sd=>{ const U1=up(0,sd);
    [.17,-.56].forEach(x=>{ put(cy(.055,.06,.03,18),P1,x,.27,sd*.07,U1,HP); put(cy(.03,.03,.05,12),STEEL,x,.27,sd*.085,U1,HP); });
    [-.55,-.05,.45].forEach(x=>{ add(bx(.07,.045,.04,.006),P1,x,.01,sd*1.0,CV); put(cy(.012,.012,.07,8),STEEL,x,.036,sd*1.0,CV,0,0,HP); });
    [-.62,.62].forEach(x=>put(tor(.032,.01,6,14),STEEL,x,.03,sd*.52,CV,0,HP));
    add(bx(.62,.26,.24,.03),P1,-.52,.6,sd*.74); [-.7,-.34].forEach(x=>add(bx(.03,.27,.255),STEEL,x,.6,sd*.74)); add(bx(.4,.2,.2,.02),DARK,.72,.6,sd*.76);
    [FX,RX].forEach(x=>{ cable([[x-.1,1.0,sd*.68],[x-.16,.86,sd*.8],[x-.12,.66,sd*.8],[x-.04,.56,sd*.82]],.01,RUB,undefined,14); put(cy(.17,.17,.05,22),DARK,x,.52,sd*.79,undefined,HP); });
    // reflectors, wing tread plates, bonnet hinges, windscreen-pillar handle
    [2.38,-2.52].forEach(x=>add(bx(.07,.035,.012),x>0?M2:TAIL,x,1.17,sd*1.193)); add(bx(.42,.012,.13),DARK,1.95,1.352,sd*1.07); fuse(row(1.78,2.12,7,x=>at(bx(.012,.012,.11),x,1.358,sd*1.07)),STEEL);
    [.99,1.0].forEach((x,i)=>add(bx(.1,.035,.07,.006),STEEL,x,1.545,sd*(.25+i*.35))); rod([.93,1.5,sd*1.07],[.62,2.0,sd*.93],.011,STEEL,undefined,6);
    put(cy(.028,.028,.02,12),STEEL,-2.67,.72,sd*.82,undefined,0,0,HP); add(bx(.05,.05,.12,.008),P1,-2.64,1.36,sd*.72);
  });
  number('27',0,.0,0,1,(()=>{ const g=group(2.703,.66,.78); g.rotation.y=HP; g.position.set(2.655,.67,.0); return g; })(),.08);
  // =====================================================================
  // ROOF STATION: ring, armoured shield, 12.7 mm gun
  // =====================================================================
  const T=group(-.32,2.17,0);
  put(cy(.5,.53,.06,36),P1,0,.03,0,T); put(tor(.47,.022,8,36),STEEL,0,.065,0,T,HP); put(cy(.41,.41,.012,32),GAP,0,.064,0,T); bolts(Array.from({length:16},(_,i)=>[Math.cos(i*PI/8)*.5,.06,Math.sin(i*PI/8)*.5]),'y',STEEL,T,.009);
  add(bx(.24,.03,.3,.006),DARK,-.08,.075,0,T); // sling seat
  [[.12,-.36],[-.12,-.38]].forEach(([x,z],i)=>{ add(bx(.2,.17,.11,.012),P1,x,.155,z,T); add(bx(.21,.02,.12),P1,x,.245,z,T); grab([x-.05,.25,z],[x+.05,.25,z],[0,.025,0],STEEL,T); });
  SIDES.forEach(sd=>{ // front leaves either side of the gun, side leaves with ballistic glass, short rear leaves
    beam([.1,.075,sd*.46],[.62,.09,sd*.36],.035,.05,P1,T);
    const leaf=(p,q,h,win,lean)=>{ const L=Math.hypot(q[0]-p[0],q[1]-p[1]), g=group((p[0]+q[0])/2,.07,(p[1]+q[1])/2*sd,T); g.rotation.order='YXZ'; g.rotation.y=-Math.atan2((q[1]-p[1])*sd,q[0]-p[0]); g.rotation.x=sd*lean; const l=+L.toFixed(3);
      add(bx(l,h,.022,.004),G,0,h/2,0,g); if(win){ add(bx(+(l*.62).toFixed(3),.2,.06,.008),P1,0,h*.64,0,g); add(bx(+(l*.5).toFixed(3),.14,.068),GLASS,0,h*.64,0,g); } bolts([-1,1].flatMap(k=>[.05,h-.04].map(y=>[k*(l/2-.04),y,0])),'z',STEEL,g,.014); };
    leaf([.68,.09],[.62,.4],.5,true,0); leaf([.61,.41],[.16,.57],.46,true,0); leaf([.14,.575],[-.36,.55],.42,true,0); leaf([-.38,.545],[-.56,.3],.34,false,0);
    beam([-.36,.08,sd*.36],[-.4,.1,sd*.54],.03,.05,P1,T); beam([-.0,.08,sd*.47],[-.0,.1,sd*.57],.03,.05,P1,T); });
  put(cy(.21,.21,.03,24),G,-.6,.3,0,T,0,0,HP-.12); put(cy(.02,.02,.3,10),STEEL,-.53,.09,0,T,HP); add(bx(.05,.18,.24),P1,-.56,.15,0,T); // folded-back lid
  put(cy(.05,.06,.05,16),P1,.42,.09,0,T); put(cy(.03,.036,.2,14),STEEL,.42,.2,0,T); add(bx(.18,.03,.14,.006),P1,.42,.3,0,T); [-.06,.06].forEach(k=>add(bx(.14,.11,.014),P1,.42,.355,k,T)); add(bx(.34,.03,.1,.006),P1,.25,.09,0,T);
  const GN=group(.42,.39,0,T); kord(GN,P1,1); put(cy(.016,.016,.15,8),STEEL,0,0,0,GN,HP); add(bx(.16,.05,.05,.008),DARK,-.05,.1,0,GN);
  add(bx(.26,.012,.62),TEAM,-.97,RD+.01,-.02);
  projectCamo();
}});
