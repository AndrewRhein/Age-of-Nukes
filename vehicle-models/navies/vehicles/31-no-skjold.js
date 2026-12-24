(() => {
const kit = K => {
  const {THREE:T, root, add, group, box, cyl, frustum, M, paint, mats} = K, PI = Math.PI, C = {}, G = (k,f) => C[k] || (C[k] = f()), S = {flatShading:false};
  const V = (x,y,z) => new T.Vector3(x,y,z), lerp = (a,b,t) => a+(b-a)*t, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }, mix = (a,b,t) => a.map((q,i) => lerp(q,b[i],t));
  // low-contrast straight-edged splinter camouflage, 'span' metres per repeat
  const splinter = (cols,seed,span,big=1) => { let s = seed; const r = () => (s = s*16807%2147483647)/2147483647, N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = cols[0]; g.fillRect(0,0,N,N);
    for(let k=0;k<30;k++){ const x = r()*N, y = r()*N, a = [.5,-.62,.22,-1.05][k%4]+r()*.25, L = (100+r()*130)*big, W = (34+r()*56)*big, j = r()*.8-.4; g.fillStyle = cols[1+k%(cols.length-1)];
      const p = [[-L,-W*.35],[L*j,-W],[L,-W*.1],[L*.55,W*.75],[-L*.5,W*.5]].map(([u,v]) => [u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)]);
      for(const ox of [-N,0,N]) for(const oy of [-N,0,N]){ g.beginPath(); p.forEach(([u,v],i) => g[i?'lineTo':'moveTo'](x+ox+u,y+oy+v)); g.closePath(); g.fill(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.repeat.set(1/span,1/span); return t; };
  const bx = (w,h,d,m,x,y,z,p=root,b=.02) => add(G('b'+[w,h,d,b],() => box(w,h,d,b)),m,x,y,z,p), cy = (a,b,h,m,x,y,z,p=root,n=14) => add(G('c'+[a,b,h,n],() => cyl(a,b,h,n)),m,x,y,z,p);
  const lie = (r,l,m,x,y,z,p=root,n=14,r2=r) => { const o = cy(r2,r,l,m,x,y,z,p,n); o.rotation.z = PI/2; return o; }, ball = (r,m,x,y,z,p=root) => add(G('s'+r,() => new T.SphereGeometry(r,18,12)),m,x,y,z,p);
  const beam = (a,b,r,m,p=root,n=5) => { a = V(...a); b = V(...b); const d = b.clone().sub(a), l = d.length(), o = add(G('u'+n,() => cyl(1,1,1,n)),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,p); o.scale.set(r,l,r); o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o; };
  const surf = (rows,mat,flip=false,p=root) => { const n = rows[0].length, pos = [], ix = []; rows.forEach(r => r.forEach(q => pos.push(...q)));
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){ const a = i*n+j, b = a+n, c = b+1, d = a+1; flip ? ix.push(a,c,b,a,d,c) : ix.push(a,b,c,a,c,d); }
    const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)); g.setIndex(ix); g.computeVertexNormals(); return add(g,mat,0,0,0,p); };
  // raised patch lying on any surface F(u,v) (F.o = outward hint)
  const patch = (F,u0,u1,v0,v1,off,mat,n=1,p=root) => { const e = 1e-3, vv = q => V(...F(...q)), nr = (u,v) => { const a = vv([u,v]), du = vv([u+(u1-u0)*e,v]).sub(a), dv = vv([u,v+(v1-v0)*e]).sub(a); return du.cross(dv).normalize(); };
    const fl = nr((u0+u1)/2,(v0+v1)/2).dot(F.o) < 0, g = new T.BoxGeometry(1,1,1,n,1,1), P = g.attributes.position; g.userData = {}; if(p !== root) root.updateMatrixWorld(true);
    for(let i=0;i<P.count;i++){ const k = P.getX(i)+.5, u = fl ? lerp(u1,u0,k) : lerp(u0,u1,k), v = lerp(v0,v1,P.getY(i)+.5), q = vv([u,v]).addScaledVector(nr(u,v).multiplyScalar(fl?-1:1),P.getZ(i)<0?-.06:off); if(p !== root) p.worldToLocal(q); P.setXYZ(i,q.x,q.y,q.z); }
    g.computeVertexNormals(); return add(g,mat,0,0,0,p); };
  const quad = (a,b,c,d,o) => { const F = (u,v) => mix(mix(a,b,u),mix(d,c,u),v); F.o = V(...o); F.w = V(...a).distanceTo(V(...b)); F.h = V(...a).distanceTo(V(...d)); return F; };
  // faceted block from half outlines [[x,z]...] listed bow to stern; faces addressed so that u always runs bow to stern
  const block = (b,t,y0,y1,mat,p=root) => { const m = h => [...h,...h.map(([x,z]) => [x,-z]).reverse()], P = m(b), Q = m(t), n = b.length, N = 2*n; if(mat) frustum(P,Q,y0,y1,mat,p); const cx = P.reduce((s,q) => s+q[0],0)/N;
    const f = (i,j) => { const a = [P[i][0],y0,P[i][1]], c = [P[j][0],y0,P[j][1]]; return quad(a,c,[Q[j][0],y1,Q[j][1]],[Q[i][0],y1,Q[i][1]],[(a[0]+c[0])/2-cx,0,(a[2]+c[2])/2]); };
    return {side:(k,s) => s>0 ? f(k,k+1) : f(N-1-k,N-2-k), front:f(N-1,0), aft:f(n-1,n)}; };
  const c = { cab:paint(0x66716f,S), lid:paint(0x545f5e,S), pale:paint(0x828c8a,S), rail:M(0x7d8886,S), steel:M(0x3b4143,S), dark:M(0x1f2325,S), seam:M(0x3f4846,S), glass:M(0x14212a,{roughness:.22}), mark:M(0xbcc0bb,S), dome:paint(0x9aa29f,S), bronze:M(0x6e5736,{roughness:.5,flatShading:false}), lens:M(0x20343c,{roughness:.2,flatShading:false}), buoy:M(0x9c5a34,S) };
  const mu = (F,m) => m/F.w, mv = (F,m) => m/F.h;
  const win = (F,a,b,d,e,p) => { patch(F,a,b,d,e,.05,c.cab,1,p); patch(F,a+mu(F,.07),b-mu(F,.07),d+mv(F,.07),e-mv(F,.07),.075,c.glass,1,p); };
  const louvre = (F,a,b,d,e,k) => { patch(F,a,b,d,e,.05,c.cab); const h = (e-d)/(k+.5); for(let i=0;i<k;i++) patch(F,a+mu(F,.06),b-mu(F,.06),d+h*(i+.4),d+h*(i+.9),.085,c.dark); };
  const door = (F,a,d,skin,w=.8,h=1.85) => { const b = a+mu(F,w), e = d+mv(F,h), q = mu(F,.05), r = mv(F,.05); patch(F,a,b,d,e,.05,c.seam); patch(F,a+q,b-q,d+r,e-r,.085,skin); patch(F,b-q*3.6,b-q*2,lerp(d,e,.48),lerp(d,e,.56),.14,c.steel); for(const k of [.15,.5,.82]) patch(F,a-q*.6,a+q*1.4,lerp(d,e,k),lerp(d,e,k+.05),.11,c.steel); };
  const ladder = (F,a,d,e,w=.42) => { const n = Math.round(F.h*(e-d)/.32); for(let i=0;i<=n;i++) patch(F,a,a+mu(F,w),lerp(d,e,i/n),lerp(d,e,i/n)+mv(F,.03),.075,c.rail); };
  // shut flush door on its hinge group
  const lid = (F,name,u0,u1,v0,v1,hinge,skin,ribs=3) => { const h = F(...hinge), g = group(...h); g.name = name; patch(F,u0,u1,v0,v1,.045,c.seam,1,g); const a = Math.sign(u1-u0)*mu(F,.06), b = mv(F,.06); patch(F,u0+a,u1-a,v0+b,v1-b,.085,skin,1,g);
    for(let i=1;i<ribs;i++){ const u = lerp(u0,u1,i/ribs); patch(F,u,u+a*.6,v0+b,v1-b,.1,c.seam,1,g); } for(const k of [.12,.5,.85]) patch(F,lerp(u0,u1,k),lerp(u0,u1,k)+a*3.6,v1-b*1.2,v1+b*1.2,.13,c.steel,1,g); return g; };
  const rl = (P,h=.95) => { P.forEach(p => beam(p,[p[0],p[1]+h,p[2]],.022,c.rail)); for(let i=0;i<P.length-1;i++) for(const k of [.35,.68,.99]){ const a = P[i], b = P[i+1]; beam([a[0],a[1]+h*k,a[2]],[b[0],b[1]+h*k,b[2]],.015,c.rail,root,4); } };
  const run = (f,n) => Array.from({length:n+1},(_,i) => f(i/n));
  const bitt = (x,y,z,r=0) => { const g = group(x,y,z); g.rotation.y = r; bx(.7,.06,.26,c.steel,0,.03,0,g); for(const d of [-.19,.19]){ cy(.075,.085,.3,c.cab,d,.18,0,g,12); cy(.105,.105,.04,c.steel,d,.34,0,g,12); } };
  const hatch = (x,y,z,w,d) => { bx(w,.12,d,c.cab,x,y+.05,z); bx(w-.12,.07,d-.12,c.lid,x,y+.13,z); for(const e of [-.3,.3]) bx(.09,.06,.12,c.steel,x-w/2,y+.14,z+e*d); cy(.09,.09,.05,c.steel,x+w*.25,y+.18,z,root,12); };
  const vent = (x,y,z,r=.16) => { cy(r*.7,r*.8,.34,c.cab,x,y+.15,z); cy(r*1.15,r*1.15,.09,c.cab,x,y+.34,z,root,16); }, whip = (x,y,z,h,l=0,q=0) => { cy(.05,.07,.28,c.steel,x,y+.12,z,root,8); beam([x,y+.2,z],[x+l,y+h,z+q],.018,c.steel); };
  const raft = (x,y,z) => { lie(.24,1.05,c.dome,x,y+.42,z,root,18); for(const d of [-.3,.3]){ lie(.25,.045,c.steel,x+d,y+.42,z,root,18); bx(.07,.3,.46,c.steel,x+d,y+.13,z); } }, buoy = (x,y,z) => { add(G('ring',() => new T.TorusGeometry(.27,.05,8,18)),c.buoy,x,y+.5,z); bx(.07,.6,.05,c.rail,x,y+.3,z); };
  const SEG = {a:[0,1,.84,1],b:[.74,1,.5,1],c:[.74,1,0,.5],d:[0,1,0,.16],e:[0,.26,0,.5],f:[0,.26,.5,1],g:[0,1,.42,.58]}, DG = {1:'bc',2:'abged',3:'abgcd',6:'afgedc',9:'abcdfg'};
  // painted number: G(a,b) maps metres along and up to the surface
  const digits = (str,F,h) => [[.05,c.dark,.05,-.05],[0,c.mark,.085,0]].forEach(([dx,m,o,dy]) => [...str].forEach((ch,i) => [...DG[ch]].forEach((q,j) => { const s = SEG[q], x = i*h*.72+dx*h*1.2, w = h*.52; patch(F,x+s[0]*w,x+s[1]*w,s[2]*h+dy*h,s[3]*h+dy*h,o+j*.002,m); })));
  // camouflage runs unbroken over sides and decks
  const unfold = (set,edge) => { root.updateMatrixWorld(true); const a = [0,0,0].map(() => V(0,0,0)), N = V(0,0,0), e = V(0,0,0);
    root.traverse(o => { if(!o.isMesh || !set.includes(o.material)) return; const g = o.geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), P = g.attributes.position, uv = [];
      for(let i=0;i<P.count;i+=3){ a.forEach((v,k) => v.fromBufferAttribute(P,i+k).applyMatrix4(o.matrixWorld)); N.copy(a[1]).sub(a[0]).cross(e.copy(a[2]).sub(a[0])).normalize();
        a.forEach(v => Math.abs(N.x) > .8 ? uv.push(v.x+v.y,v.z) : Math.abs(N.y) > .75 ? uv.push(v.x,v.z) : uv.push(v.x,Math.sign(N.z||1)*(Math.abs(v.z)+edge-v.y))); }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.userData = {}; }); };
  // chined hull: line(j,t) gives longitudinal line j; side(k,s) is the plate between lines k and k+1 as F(x,v)
  const hull = (line,XA,xe) => { const at = (j,x) => line(j,Math.max(0,Math.min(1,(x-XA)/(xe[j]-XA)))); return { at, side:(k,s) => { const F = (x,v) => { const t = Math.max(0,(x-XA)/(xe[k+1]-XA)), p = mix(line(k,t),line(k+1,t),v); return [p[0],p[1],p[2]*s]; }; F.o = V(0,0,s); return F; } }; };
  // water jet with reversing bucket, tail at x
  const jet = (x,y,z,r,i) => { lie(r*1.12,.7,c.steel,x+.1,y,z,root,24); lie(r*1.2,.12,c.cab,x-.2,y,z,root,24); lie(r*.95,.05,c.dark,x-.3,y,z,root,24); const p = group(x-.28,y,z); p.name = 'propeller_'+i; lie(r*.24,.24,c.bronze,-.05,0,0,p); for(let k=0;k<6;k++){ const h = group(-.05,0,0,p); h.rotation.x = k*PI/3; bx(.05,r*.68,r*.42,c.bronze,0,r*.52,0,h).rotation.y = .6; }
    const b = group(x-.1,y+r*1.15,z); b.name = 'rudder_'+i; bx(.62,.07,r*2.2,c.cab,-.35,0,0,b); for(const e of [-1,1]) bx(.62,r*1.1,.06,c.cab,-.35,-r*.5,e*r*1.07,b); lie(.05,.6,c.steel,.15,.12,0,b,8); };
  const nav = (x,y,z,name,ry,w=1.5) => { const g = group(x,y,z); g.name = name; g.rotation.y = ry; cy(.1,.14,.24,c.pale,0,.1,0,g); bx(.12,.14,w,c.dome,0,.28,0,g,.03); bx(.03,.08,w*.94,c.steel,.07,.28,0,g); return g; };
  // stabilised camera and radar gun director
  const director = (x,y,z,name) => { const g = group(x,y,z); g.name = name; cy(.42,.5,.45,c.cab,0,.2,0,g,20); for(const e of [-1,1]) bx(.55,.8,.13,c.cab,0,.75,e*.48,g); ball(.42,c.pale,0,.9,0,g); const d = lie(.46,.14,c.dome,.38,.92,0,g,24); lie(.07,.35,c.steel,.55,.92,0,g,10); bx(.35,.3,.22,c.cab,.12,.95,.66,g); bx(.04,.18,.14,c.lens,.31,.97,.66,g); };
  const decoy = (x,y,z,s,name) => { const g = group(x,y,z); g.name = name; cy(.34,.4,.22,c.steel,0,.1,0,g,18); bx(.5,.3,.35,c.cab,0,.32,0,g); const b = group(0,.6,0,g); b.rotation.x = s*.7; bx(1,.5,.6,c.cab,0,0,0,b,.03); for(let i=0;i<6;i++) for(const e of [-.15,.15]){ cy(.062,.062,.1,c.dark,-.4+i*.16,.27,e,b,10); } return g; };
  return {T,PI,V,G,lerp,sm,mix,splinter,bx,cy,lie,ball,beam,surf,patch,quad,block,c,win,louvre,door,ladder,lid,rl,run,bitt,hatch,vent,whip,raft,buoy,digits,unfold,hull,jet,nav,director,decoy,mu,mv,S};
};
registerVehicle({ id:'no-skjold', nation:'Norway', name:'Skjold class', role:'Surface-effect stealth missile boat', naval:true, draft:1.3,
build(K){
  const {root,add,group,extrude,paint,M,mats} = K, {T,PI,V,G,lerp,sm,mix,splinter,bx,cy,lie,ball,beam,surf,patch,quad,block,c,win,louvre,door,ladder,lid,rl,run,bitt,hatch,vent,whip,raft,buoy,digits,unfold,hull,jet,nav,director,decoy,mu,mv,S} = kit(K), team = mats.team;
  const tex = splinter(['#7f8b86','#5a6864','#909b96','#6a7772','#46524f','#75827d'],9091,26,1.05), camo = paint(0xffffff,{map:tex}), camoS = paint(0xffffff,{map:tex,flatShading:false}), red = paint(0x57302a,S), boot = M(0x1a1d1f,S), camoD = paint(0x8a918e,{map:tex}), deckM = paint(0x4a5452,S), deckD = paint(0x353e3a,S), under = paint(0x3d4642,S), rub = M(0x17191a,S);
  // ===== body bridging the two hulls, 47.5 x 13.5 m, blunt faceted bow =====
  const XA = -23, xe = [22.2,23.75,22.8], ta = t => Math.max(0,Math.min(1.05,(t-.56)/.44));
  const line = (j,t) => { const x = lerp(XA,xe[j],t), a = ta(t), zk = 6.75-4.45*Math.pow(a,1.85); return j==0 ? [x,2.3+.5*a*a,zk-.3] : j==1 ? [x,3.5+.05*a,zk] : [x,5.05-.6*sm((t-.5)/.5),zk-.95+.3*a]; };
  const H = hull(line,XA,xe), DY = x => H.at(2,x)[1], ZD = x => H.at(2,x)[2], TT = run(u => u,48);
  for(const s of [1,-1]){ for(const k of [0,1]) surf(TT.map(t => [line(k,t),line(k+1,t)].map(p => [p[0],p[1],p[2]*s])),camoS,s<0);
    surf(TT.map(t => { const p = line(2,t); return [[p[0],p[1],p[2]*s],[p[0],p[1]+.05,0]]; }),deckM,s<0); surf(TT.map(t => { const p = line(0,t); return [[p[0],p[1],0],[p[0],p[1],p[2]*s]]; }),under,s<0); }
  const endF = (t,k,o) => { const a = line(k,t), b = line(k+1,t), Q = [[a[0],a[1],-a[2]],[a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1],-b[2]]]; surf([[Q[0],Q[1]],[Q[3],Q[2]]],camo,o<0); return quad(...Q,[o,0,0]); };
  const N0 = endF(1,0,1), N1 = endF(1,1,1), A0 = endF(0,0,-1), A1 = endF(0,1,-1);
  // ===== two slim side hulls =====
  const hw = (t,y) => { const q = [[0,.28],[.35,.62],[.9,.95],[1.5,1.12],[2.35,1.25]]; let w = 1.25; for(let i=1;i<5;i++) if(y<=q[i][0]){ w = lerp(q[i-1][1],q[i][1],(y-q[i-1][0])/(q[i][0]-q[i-1][0])); break; } return Math.max(.03,w*Math.pow(Math.max(0,Math.min(1,(1-t)/.42)),.8)); }, he = y => lerp(17.2,21.3,Math.pow(y/2.35,.8)), HX = (t,y) => lerp(XA,he(y),t);
  const hp = (t,y,q,s) => { const x = HX(t,y), zo = H.at(0,x)[2]-.02, w = hw(t,2.35), w2 = hw(t,y); return [x,y,s*(zo-w+q*w2)]; }, hT = run(u => 1-Math.pow(1-u,1.4),30);
  for(const s of [1,-1]){ for(const [ys,m] of [[[0,.35,.9,1.08],red],[[1.08,1.5],boot],[[1.5,1.9,2.35],camoS]]) for(const q of [1,-1]) surf(hT.map(t => ys.map(y => hp(t,y,q,s))),m,s*q<0);
    surf(hT.map(t => [hp(t,0,-1,s),hp(t,0,1,s)]),red,s<0); for(const [ys,m] of [[[0,.35,.9,1.08],red],[[1.08,1.5],boot],[[1.5,2.35],camo]]) surf(ys.map(y => [hp(0,y,-s,s),hp(0,y,s,s)]),m,true);
    jet(XA-.05,1.1,s*(6.45-1.25),.52,s>0?1:2); for(const x of [-16,-3]) bx(3.2,.35,.07,red,x,.5,s*(5.2+.72)).rotation.x = -s*.8; for(let i=0;i<4;i++){ const p = hp(.86,1.55+i*.2,1,s); bx(.18,.07,.06,c.mark,p[0],p[1],p[2]); } }
  // rubber air-cushion seals, bow fingers and stern bag, tucked under the body
  for(let i=0;i<9;i++){ const z = -2.6+i*.65; beam([17.8-Math.abs(z)*.35,2.55,z],[16-Math.abs(z)*.35,.75,z*.98],.36,rub,root,14); } for(let i=0;i<3;i++) beam([-21.6+i*.5,2.1-i*.55,-3.9],[-21.6+i*.5,2.1-i*.55,3.9],.42,rub,root,14);
  // ===== side details =====
  for(const s of [1,-1]){ const D = H.side(0,s), U = H.side(1,s);
    patch(U,XA+.04,22.75,.73,.88,.055,team,50); patch(U,XA,22.75,.97,1.02,.05,c.cab,50); patch(U,XA,22.75,-.01,.022,.035,c.cab,50);
    for(let x=-21.4;x<21;x+=2.9){ patch(U,x,x+.045,.03,.71,.045,c.seam); if(x<19) patch(D,x+1.3,x+1.345,.05,.96,.045,c.seam); }
    for(const x of [-19.6,-17.9]){ patch(U,x,x+1.35,.12,.62,.05,c.cab); for(let i=0;i<6;i++) patch(U,x+.08,x+1.27,.16+i*.075,.2+i*.075,.085,c.dark); } patch(D,-20.4,-17,.15,.85,.06,c.dark); for(let i=0;i<5;i++) patch(D,-20.3+i*.66,-19.74+i*.66,.2,.8,.09,c.steel);
    for(const x of [-9.6,-1.2,6.2]){ patch(U,x,x+1.3,.12,.62,.055,c.seam); patch(U,x+.06,x+1.24,.15,.59,.085,camoS); } for(const x of [-6.4,3.4]) { patch(U,x,x+1.1,.2,.55,.05,c.cab); for(let i=0;i<4;i++) patch(U,x+.07,x+1.03,.235+i*.08,.275+i*.08,.085,c.dark); }
    for(let i=0;i<13;i++) patch(U,-22+i*3.4,-21.75+i*3.4,.9,.945,.065,c.dark); for(const x of [-22.6,18.5]) patch(U,x,x+.5,.3,.52,.06,c.dark);
    { patch(U,19.6,20.7,.08,.6,.05,c.dark); const p = U(20.15,.5), q = U(20.15,.14), z = .1*s; beam([p[0]+.05,p[1],p[2]+z],[q[0]+.05,q[1],q[2]+z],.045,c.steel); const a = U(19.85,.16), b = U(20.45,.16); beam([a[0],a[1],a[2]+z],[b[0],b[1],b[2]+z],.06,c.steel); }
    { const R = (a,b) => U(s>0?11.3+a:13.1-a,.12+b/1.55); R.o = V(0,0,s); digits('962',R,.8); }
    for(const [F,k] of [[N1,.73],[A1,.73]]) if(s>0){ patch(F,0,1,k,k+.15,.055,team); patch(F,0,1,.95,1.01,.06,c.cab); }
  }
  patch(N1,.3,.7,.15,.6,.05,c.cab); patch(N0,0,1,.95,1.03,.06,c.cab); for(const u of [.33,.66]) patch(N1,u,u+.01,0,.7,.05,c.seam); for(const u of [.08,.86]) patch(N1,u,u+.06,.3,.5,.07,c.dark);
  { for(const u of [.1,.76]) louvre(A1,u,u+.14,.12,.62,6); lid(A1,'ramp',.36,.64,.06,.66,[.5,.06],camo,3); louvre(A0,.42,.58,.15,.85,6); for(const u of [.04,.3,.69,.94]) patch(A1,u,u+.02,.3,.5,.08,c.dark); ladder(A1,.3,0,.7); }
  // ===== decks =====
  const dk = (a,b,w0,w1,h,m,n=2) => { const F = (x,w) => [x,DY(x)+.05*(1-Math.abs(w)),w*ZD(x)]; F.o = V(0,1,0); return patch(F,a,b,w0,w1,h,m,n); };
  dk(16.8,20.6,-.72,.72,.06,deckD,4); dk(21.1,21.5,-.92,.92,.08,team); dk(-22.75,-22.4,-.95,.95,.08,team); for(const s of [1,-1]) for(let i=0;i<9;i++) dk(-21.8+i*2.4,-19.6+i*2.4,s>0?.83:-.97,s>0?.97:-.83,.06,deckD);
  for(const s of [1,-1]){ const F = (u,v) => [18-u*1.7,DY(17.4)+.02+v*.4,s*u*2.9]; F.o = V(1,0,0); patch(F,.02,1,0,1,.05,c.cab); hatch(11.6,DY(11.6),s*3.7,.8,.8); hatch(-21.4,5.06,s*4.6,1,1);
    for(const x of [21.6,16.6,8.6,-9.8,-19.6,-22.2]) bitt(x,DY(x)+.02,s*(ZD(x)-.34),x>12?s*.35:0); vent(10.4,DY(10),s*4.3); vent(18.9,DY(18.9),s*2.6,.14); for(const x of [20.3,13.5]) bx(.42,.15,.15,c.steel,x,DY(x)+.08,s*(ZD(x)-.1));
    // lift-fan intake grilles, flush in the foredeck
    { const x = 8.5+.6, y = DY(9.1); bx(1.9,.18,1.5,c.cab,x,y+.09,s*4.75-(s*.15)); bx(1.65,.05,1.25,c.dark,x,y+.19,s*4.6); for(let i=0;i<9;i++) bx(.05,.08,1.25,c.steel,x-.72+i*.18,y+.22,s*4.6); }
    const E = (a,b,n) => rl(run(t => { const x = lerp(a,b,t); return [x,DY(x)-.02,s*(ZD(x)-.1)]; },n),.95); E(6.6,22.6,10); E(-22.7,5.4,17); for(const x of [15,-3.2,-20.6]) buoy(x,DY(x),s*(ZD(x)-.13)); }
  rl(run(t => [22.62,DY(22.6)-.02,lerp(-1.55,1.55,t)],3),.95); rl(run(t => [-22.85,5.03,lerp(-5.65,5.65,t)],7),.95); beam([22.62,DY(22.6),0],[22.7,DY(22.6)+1.7,0],.028,c.rail); ball(.06,mats.lamp,22.7,DY(22.6)+1.73,0);
  { const y = DY(19.6); bx(.8,.1,.7,c.cab,19.6,y+.08,0); const w = cy(.12,.12,.56,c.steel,19.6,y+.26,0); w.rotation.x = PI/2; for(const z of [-.28,.28]) cy(.17,.17,.06,c.cab,19.6,y+.26,z).rotation.x = PI/2; for(let i=0;i<11;i++) bx(.14,.05,i%2?.05:.1,c.dark,20.05+i*.16,DY(20+i*.16)+.08,0); }
  // ===== 76 mm gun in its faceted low-signature shield =====
  { const X = 13.9, y = DY(X); cy(1.6,1.68,.16,c.cab,X,y+.1,0,root,36); for(let i=0;i<18;i++) bx(.08,.06,.08,c.steel,X+1.63*Math.cos(i*PI/9),y+.18,1.63*Math.sin(i*PI/9)); const g = group(X,y+.17,0); g.name = 'turret_1'; cy(1.38,1.45,.2,c.steel,0,.08,0,g,32);
    const a = [[1.7,.55],[1,1.2],[-1.4,1.2],[-1.75,.85]], b = [[1.85,.5],[1.1,1.32],[-1.5,1.32],[-1.9,.9]], d = [[.75,.42],[.2,.78],[-1.15,.8],[-1.4,.6]]; block(a,b,.18,.6,camo,g); block(b,d,.6,2,camo,g); bx(.85,.05,1,team,-.45,2.02,0,g); for(const s of [1,-1]) bx(.75,.42,.05,c.cab,-.55,.4,s*1.29,g); bx(.05,.45,.55,c.cab,-1.84,.6,0,g);
    const h = group(1.2,1.12,0,g); h.name = 'barrel_1'; h.rotation.z = .06; bx(.95,.55,.5,c.cab,.05,0,0,h,.05); lie(.17,.9,c.pale,.9,0,0,h,18,.13); lie(.075,2.9,c.steel,2.6,0,0,h,16); lie(.11,.4,c.dark,4.15,0,0,h,16); }
  // ===== faceted superstructure =====
  const R1 = 7.3, R2 = 9.15, A = block([[11,1.15],[6.9,4.35],[-1.5,4.75],[-8,4.75],[-8.7,4.2]],[[7.4,1.05],[5,3.3],[-1.5,3.6],[-7,3.6],[-7.6,3.2]],4.8,R1,camo), B = block([[7.25,1.03],[4.85,3.1],[-2.2,3.1],[-2.9,2.6]],[[5.7,.9],[3.6,2.3],[-1.6,2.3],[-2.2,1.95]],R1-.04,R2,camo);
  for(const u of [.03,.515]) win(B.front,u,u+.455,.4,.85); patch(B.front,0,1,.89,.96,.11,c.cab); for(const u of [.25,.74]) patch(B.front,u,u+.014,.4,.68,.11,c.dark);
  let hn = 0;
  for(const s of [1,-1]){ const p = B.side(0,s), q = B.side(1,s), a = A.side(0,s), b = A.side(1,s), d = A.side(2,s), e = A.side(3,s), r = B.side(2,s);
    for(let i=0;i<4;i++){ win(p,.02+i*.245,.235+i*.245,.4,.85); patch(p,.12+i*.245,.125+i*.245,.4,.68,.11,c.dark); } for(let i=0;i<4;i++) win(q,.02+i*.12,.128+i*.12,.4,.85); for(const F of [p,q,r]) patch(F,0,1,.89,.96,.1,c.cab); louvre(q,.56,.72,.35,.8,6); door(q,.78,.03,camo,.72,1.65); patch(q,.515,.54,.5,.62,.12,s>0?M(0x2d6a48,S):M(0x7a2d27,S)); patch(p,0,1,.3,.32,.07,c.rail); patch(q,0,.76,.29,.31,.07,c.rail);
    for(const u of [.33,.66]) patch(a,u,u+.006,0,1,.05,c.seam); patch(a,0,1,.5,.514,.05,c.seam); ladder(a,.42,.05,1); louvre(a,.7,.92,.55,.85,5); patch(a,.05,.95,.88,.893,.1,c.rail); patch(a,.08,.26,.15,.42,.055,c.cab);
    louvre(b,.05,.33,.35,.85,9); door(b,.44,.04,camo); louvre(b,.62,.76,.55,.85,5); patch(b,.8,.95,.15,.5,.055,c.cab); patch(b,.02,.98,.9,.913,.1,c.rail); louvre(d,.1,.42,.35,.85,9); door(d,.6,.04,camo); patch(d,.03,.97,.9,.913,.1,c.rail); patch(d,.76,.94,.2,.55,.055,c.cab); patch(b,.38,.385,0,1,.05,c.seam); patch(d,.5,.505,0,1,.05,c.seam); patch(e,.2,.8,.3,.6,.055,c.cab); }
  patch(A.front,0,1,.5,.514,.05,c.seam); patch(A.front,.18,.82,.6,.9,.055,c.cab); patch(A.front,.15,.85,.12,.4,.055,c.seam); patch(A.front,.18,.82,.15,.37,.08,camo);
  { const F = A.aft; door(F,.18,.04,camo); door(F,.7,.04,camo); louvre(F,.38,.62,.3,.8,7); ladder(F,.9,.04,1); for(const u of [.12,.32,.85]) patch(F,u,u+.025,.85,.93,.15,mats.lamp); louvre(B.aft,.3,.7,.3,.75,6); }
  // roofs
  { const o = (x0,x1,w,y,m,h=.06) => bx(x1-x0,h,w,m,(x0+x1)/2,y+h/2-.01,0); o(-7.1,-3.1,5.6,R1,deckD); o(-1.6,3.3,3.9,R2,deckD); o(3.7,4.2,3,R2,team,.09); o(-6.95,-6.55,6.2,R1,team,.09); o(4.6,5.3,1.2,R2,deckD);
    const q = block([[-3.5,.8],[-6,.8]],[[-3.7,.65],[-5.8,.65]],R1,R1+.95,camo); for(const s of [1,-1]) louvre(q.side(0,s),.1,.9,.2,.8,6); for(let i=0;i<7;i++) bx(.06,.1,1.2,c.dark,-5.6+i*.28,R1+.99,0);
    for(const s of [1,-1]){ decoy(-6,R1,s*2.1,s,'turret_'+(s>0?2:3)); raft(-3.3,R1,s*3.2); raft(-4.55,R1,s*3.2); cy(.28,.33,.3,c.cab,2.2,R2+.14,s*1.75,root,20); ball(.36,c.dome,2.2,R2+.5,s*1.75); whip(-1.8,R2-.02,s*1.9,3,-.4,s*.2); whip(-7,R1,s*3,3.8,-.5,s*.2); whip(3.2,R2,s*2.1,1.9,-.15,s*.1); vent(-3.5,R1+.05,s*1.6); vent(-.4,R2+.05,s*1.8,.13);
      cy(.05,.06,.22,c.steel,5,R2+.1,s*.85,root,10); lie(.13,.2,c.cab,5.05,R2+.3,s*.85); lie(.11,.03,mats.lamp,5.17,R2+.3,s*.85); bx(.5,.4,.4,c.cab,-6.8,R1+.2,s*1.0); lie(.03,3.6,c.steel,-4.9,R1+.08,s*2.85,root,6); bx(3.2,.03,.03,c.steel,.8,R2+.07,s*1.3);
      rl(run(t => [lerp(-7.2,-3,t),R1,s*3.48],3),.85); rl(run(t => [lerp(-1.4,2.6,t),R2,s*2.2],3),.8); } }
  director(2.6,R2,0,'director_1');
  // ===== mast, 3-D radar, navigation radar, yard =====
  { const m = block([[1.2,.6],[.4,1.05],[-1.5,1.05],[-2,.6]],[[.35,.35],[.05,.5],[-.8,.5],[-1.05,.35]],R2-.04,12.5,camo); for(const s of [1,-1]){ const w = m.side(1,s); patch(w,.15,.85,.1,.5,.05,c.cab); patch(w,.2,.8,.14,.46,.08,c.pale); for(const F of [w,m.side(0,s),m.side(2,s)]) patch(F,0,1,.8,.88,.055,team); louvre(w,.2,.8,.56,.72,4); } for(const F of [m.front,m.aft]) patch(F,0,1,.8,.88,.055,team); ladder(m.aft,.2,.04,.98,.36);
    bx(1.9,.08,1.5,c.cab,-.35,12.52,0); const g = group(-.3,12.56,0); g.name = 'radar_1'; cy(.32,.4,.34,c.cab,0,.16,0,g,20); cy(.22,.22,.2,c.steel,0,.4,0,g,18); g.rotation.y = -.55; const h = block([[.35,.95],[-.45,.7]],[[.12,.9],[-.4,.65]],.5,1.65,c.dome,g); const L = quad([.35,.5,-.95],[.35,.5,.95],[.12,1.65,.9],[.12,1.65,-.9],[1,0,0]); 
    { const f = add(new T.BoxGeometry(.05,1,1.65),c.steel,.25,1.08,0,g); f.rotation.z = .197; for(let i=0;i<7;i++){ const b = bx(.03,.03,1.6,c.cab,.385-i*.0265,.66+i*.14,0,g,0); } }
    bx(.9,.08,.6,c.cab,.95,11.2,0); nav(1.15,11.25,0,'radar_2',.5,1.4); beam([.4,10.6,0],[1.25,11.15,0],.03,c.cab);
    cy(.035,.06,2.2,c.cab,-1.15,13.6,0,root,10); bx(.07,.07,2.6,c.cab,-1.05,12.1,0); for(const s of [1,-1]){ cy(.13,.13,.35,c.dome,-1.05,12.3,s*1.2,root,14); cy(.013,.013,1.1,c.steel,-1.05,12.65,s*.85,root,5); beam([-1.05,12.1,s*1.15],[-.9,11.3,s*.55],.02,c.cab); ball(.15,c.dome,-1.05,11.95,s*1.05); beam([-1.05,12.1,s*1.25],[-1.9,R2,s*1.85],.01,c.steel,root,4); } bx(.05,.05,.9,c.cab,-1.15,14.3,0); for(const z of [-.42,.42]) cy(.03,.03,.3,c.dome,-1.15,14.42,z,root,8); cy(.055,.055,.11,mats.red,-1.15,14.72,0,root,10); }
  // ===== aft deck: two sunk missile bays, both pairs of doors shut flush =====
  const F0 = 5.08; for(const [i,x] of [[0,-12.2],[1,-17]]){ bx(4.4,.14,8.1,c.lid,x,F0+.05,0); bx(4.16,.06,7.86,c.dark,x,F0+.11,0);
    for(const s of [1,-1]){ const g = group(x,F0+.13,s*3.9); g.name = 'hatch_'+(++hn); bx(4.06,.1,3.84,camoD,0,.04,-s*1.95,g); for(const u of [-1,0,1]) bx(.05,.13,3.7,c.seam,u*1.01,.04,-s*1.95,g); bx(3.95,.13,.05,c.seam,0,.04,-s*1.95,g); for(const u of [-1.5,-.5,.5,1.5]) lie(.07,.42,c.steel,u,.06,s*.02,g,12); for(const u of [-1.5,1.5]) bx(.22,.06,.1,c.steel,u,.11,-s*3.6,g); for(const u of [-1.52,-.5,.5,1.52]) for(const z of [.6,3.2]) cy(.045,.045,.04,c.steel,u,.11,-s*z,g,8); } }
  for(const s of [1,-1]){ for(const x of [-9.7,-14.6,-19.5]) vent(x,F0-.02,s*4.45,.13); bx(1.1,.5,.5,c.cab,-9.2,F0+.2,s*2.2); lie(.035,11,c.steel,-14.6,F0+.04,s*4.28,root,6); for(const x of [-12.2,-17]) bx(.4,.3,.3,c.cab,x,F0+.13,s*4.75); }
  hatch(-21,F0-.02,0,1.1,1.1); for(const z of [-2.4,2.4]){ cy(.18,.22,.36,c.cab,-21.6,F0+.16,z,root,16); cy(.26,.26,.05,c.steel,-21.6,F0+.36,z,root,16); }
  unfold([camo,camoS,camoD],5.05);
}});
})();
