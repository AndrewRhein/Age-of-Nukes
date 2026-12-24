// Logging truck: long-nose day-cab tractor and pole trailer under a full load of logs
registerVehicle({ id:'logtruck', nation:'United States', name:'Logging Truck', role:'Hauls timber from the forest to the sawmill', build(K){
  const { THREE, root, mats, M, paint, add, box, extrude, plate, frustum, group } = K;
  const V = (x,y,z) => new THREE.Vector3(x,y,z), PI = Math.PI;
  const cyl = (a,b,h,s=10) => new THREE.CylinderGeometry(a,b,h,s);
  let seed = 11; const R = () => (seed = (seed*16807)%2147483647)/2147483647;
  // round bar between two points
  function tube(a, b, r, mat, parent=root, seg=6){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), m = add(cyl(r,r,d.length(),seg), mat, 0,0,0, parent);
    m.position.copy(A).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); return m;
  }
  // square bar between two points: h = thickness in the plane, w = across it
  function bar(a, b, h, w, mat, parent=root){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), g = group(0,0,0,parent);
    g.position.copy(A).addScaledVector(d,.5);
    g.rotation.order = 'YZX'; g.rotation.y = Math.atan2(-d.z, d.x); g.rotation.z = Math.atan2(d.y, Math.hypot(d.x,d.z));
    return add(box(d.length(),h,w,.02), mat, 0,0,0, g);
  }
  const zc = (r1,r2,h,s,mat,x,y,z,p=root) => { const m = add(cyl(r1,r2,h,s), mat, x,y,z, p); m.rotation.x = PI/2; return m; };
  const xc = (r1,r2,h,s,mat,x,y,z,p=root) => { const m = add(cyl(r1,r2,h,s), mat, x,y,z, p); m.rotation.z = -PI/2; return m; };
  // tyre ring about the Z axis, profile listed from -z to +z
  function tyre(r, w, ri, seg, mat, z, p){
    const h = w/2, g = new THREE.LatheGeometry([[ri,-h*.8],[r*.86,-h],[r*.96,-h*.92],[r,-h*.7],[r,h*.7],[r*.96,h*.92],[r*.86,h],[ri,h*.8]].map(q=>new THREE.Vector2(q[0],q[1])), seg);
    g.rotateX(PI/2); return add(g, mat, 0,0,z, p);
  }
  const org = paint(0xd9651c), orgD = paint(0xa84a14), cream = paint(0xf0e6cc), blk = M(0x232526), stl = M(0x5b6062,{roughness:.7}),
        chr = M(0xd3d8da,{roughness:.35,metalness:.25}), rub = M(0x1c1c1d), lug = M(0x2a2a2b), amber = M(0xff9a1c), link = M(0xaab0b2,{roughness:.5}),
        barks = [paint(0x6e4a30), paint(0x523624), paint(0x8a6242)], wood = paint(0xe6bd80), woodD = paint(0xb98748), team = mats.team;
  const RW = .53;

  // ---------- wheels: a dual pair is one group ----------
  let wn = 0;
  function wheel(x, s, dual){
    const zs = dual ? [1.1,.77] : [1.04], g = group(x,RW,s*zs[0]); g.name = 'wheel_' + (++wn);
    zs.forEach(z0 => { const z = s*(z0-zs[0]);
      tyre(RW-.02,.3,.3,24, rub, z, g); zc(.31,.31,.2,16, chr, 0,0,z, g);
      for(let i=0;i<18;i++){ const a = -PI/2+i/18*2*PI, m = add(box(.085,.05,.27,.01), lug, Math.cos(a)*(RW-.026), Math.sin(a)*(RW-.026), z, g); m.rotation.z = a-PI/2; } });
    const o = s*.1;
    add(new THREE.TorusGeometry(.29,.025,5,20), chr, 0,0,s*.13, g);
    if(dual){ zc(.2,.2,.05,14, blk, 0,0,o+s*.0, g); zc(.12,.14,.12,10, chr, 0,0,o+s*.04, g); }
    else { zc(.17,.2,.1,12, chr, 0,0,o+s*.04, g); zc(.09,.09,.1,10, org, 0,0,o+s*.11, g); }
    for(let i=0;i<8;i++){ const a=i/8*2*PI; zc(.02,.02,.06,6, dual?chr:stl, Math.cos(a)*.23, Math.sin(a)*.23, o+s*.02, g); }
  }
  const FX = 8.25, D = [3.55,2.3], T = [-5.95,-7.2];
  for(const s of [1,-1]) wheel(FX,s,false);
  for(const x of [...D,...T]) for(const s of [1,-1]) wheel(x,s,true);
  zc(.07,.07,1.9,8, stl, FX,RW,0);
  for(const x of [...D,...T]){ zc(.1,.1,2.0,10, stl, x,RW,0); }
  for(const x of D){ add(new THREE.SphereGeometry(.24,10,8), blk, x,RW,0); }
  tube([6.2,.78,0],[3.55,.6,0], .055, stl); tube([3.55,.6,0],[2.3,.6,0], .055, stl);

  // ---------- tractor frame ----------
  for(const s of [1,-1]){
    add(box(7.6,.24,.09), blk, 5.3,.92,s*.42);
    add(box(1.0,.07,.1), stl, FX,.74,s*.42); add(box(.1,.2,.1), stl, FX,.63,s*.42);              // front springs
    for(const x of D){ add(box(.12,.35,.14), stl, x,.7,s*.5); }
    add(box(1.35,.09,.12), stl, 2.92,.74,s*.5);
  }
  for(const x of [1.6,2.9,4.4]) add(box(.12,.2,.8), blk, x,.92,0);

  // ---------- nose ----------
  const hood = group(); hood.name = 'hood';
  frustum([[6.6,-.74],[6.6,.74],[9.08,.6],[9.08,-.6]], [[6.6,-.7],[6.6,.7],[9.05,.54],[9.05,-.54]], 1.05,1.98, org, hood);
  frustum([[6.6,-.7],[6.6,.7],[9.05,.54],[9.05,-.54]], [[6.6,-.5],[6.6,.5],[9.0,.36],[9.0,-.36]], 1.98,2.12, org, hood);
  plate([[6.6,-.27],[6.6,.27],[8.98,.2],[8.98,-.2]], 2.1,2.145, team, hood, .01);
  add(box(.16,1.22,1.24), chr, 9.12,1.5,0, hood); add(box(.05,1.02,1.02), blk, 9.2,1.5,0, hood);
  for(let i=0;i<9;i++) add(box(.05,1.0,.035), chr, 9.225,1.5,-.44+i*.11, hood);
  for(const s of [1,-1]){
    for(let i=0;i<6;i++){ const m = add(box(.05,.34,.03), blk, 7.05+i*.11,1.62,s*(.705-i*.006), hood); m.rotation.z = -.2; }
    add(box(1.1,.05,.03), chr, 8.2,1.88,s*.635, hood).rotation.y = s*.06;
    // fender: arch over the wheel sweeping down to the step
    const p = [], A = [-.02,.18,.38,.6,.8,1.0]; const O=.76, I=.64;
    for(const a of A) p.push([FX+Math.cos(a*PI*.93)*O, RW+.1+Math.sin(a*PI*.93)*O]);
    p.push([7.1,.66],[7.1,.56],[7.5,.56]);
    for(const a of [...A].reverse()) p.push([FX+Math.cos(a*PI*.93)*I, RW+.1+Math.sin(a*PI*.93)*I]);
    extrude(p, .5, org, s*1.02, hood, .03);
    add(box(1.0,.5,.3), org, 8.2,1.2,s*.72, hood);
    // headlight pods
    add(box(.2,.26,.4), chr, 9.0,1.22,s*.86, hood); for(const k of [-1,1]) xc(.085,.085,.06,10, mats.lamp, 9.11,1.22,s*.86+k*.095, hood);
    add(box(.1,.08,.16), amber, 8.72,1.36,s*1.08, hood); add(box(.14,.14,.1), chr, 8.9,1.1,s*.68, hood);
    // air cleaner cans
    add(cyl(.19,.19,.6,14), chr, 6.95,1.75,s*.93); add(cyl(.12,.19,.1,14), chr, 6.95,2.1,s*.93); add(cyl(.2,.2,.06,14), blk, 6.95,1.6,s*.93); add(box(.12,.12,.24), blk, 6.95,1.7,s*.76);
  }
  add(cyl(.03,.05,.12,8), chr, 9.05,2.16,0, hood);
  // bumper with a heavy bush guard
  add(box(.16,.38,2.45), chr, 9.32,.62,0); add(box(.3,.16,.12), blk, 9.15,.8,.42); add(box(.3,.16,.12), blk, 9.15,.8,-.42);
  for(const s of [1,-1]){ add(box(.05,.1,.2), amber, 9.41,.66,s*.98); add(box(.06,.12,.1), blk, 9.41,.55,s*.42);
    tube([9.42,.75,s*.62],[9.42,1.75,s*.62], .04, blk); tube([9.42,1.75,s*.62],[9.42,1.75,0], .04, blk); tube([9.42,1.1,s*.62],[9.42,1.28,s*1.15], .035, blk); tube([9.42,1.28,s*1.15],[9.42,.78,s*1.15], .035, blk);
    tube([9.42,1.7,s*.6],[9.12,1.8,s*.55], .03, blk); }
  tube([9.42,1.15,-.62],[9.42,1.15,.62], .035, blk);

  // ---------- day cab ----------
  extrude([[5.0,1.04],[6.68,1.04],[6.68,2.05],[6.36,2.8],[6.24,2.9],[5.0,2.9]], 1.96, org, 0, root, .05);
  add(box(1.72,.16,2.0), orgD, 5.84,1.1,0);
  plate([[5.1,-.7],[5.1,.7],[6.15,.7],[6.15,-.7]], 2.92,2.985, team, root, .015);
  for(const s of [1,-1]){
    bar([6.7,2.1,s*.45],[6.42,2.76,s*.45], .05,.8, mats.glass);
    const w = bar([6.75,2.12,s*.4],[6.58,2.5,s*.62], .02,.03, blk);
    // door, window, band
    extrude([[5.45,1.2],[6.55,1.2],[6.55,2.02],[6.28,2.72],[5.45,2.72]], .05, orgD, s*.985, root, .015);
    extrude([[5.55,2.08],[6.42,2.08],[6.18,2.63],[5.55,2.63]], .05, mats.glass, s*1.0, root, .01);
    add(box(.035,.56,.06), blk, 6.02,2.35,s*1.0);
    add(box(1.62,.26,.05), team, 5.84,1.62,s*1.0); add(box(1.62,.05,.05), cream, 5.84,1.79,s*1.0); add(box(1.62,.05,.05), cream, 5.84,1.45,s*1.0);
    add(box(.16,.05,.05), chr, 5.6,1.93,s*1.02); tube([5.32,1.25,s*1.04],[5.32,2.45,s*1.04], .022, chr); for(const y of [1.25,2.45]) add(box(.05,.05,.12), chr, 5.32,y,s*1.0);
    // mirrors
    for(const y of [2.05,2.62]) tube([6.52-(y-2.05)*.35,y,s*.96],[6.62,y,s*1.3], .02, chr); add(box(.07,.66,.2), chr, 6.62,2.33,s*1.32); add(box(.02,.56,.15), mats.glass, 6.575,2.33,s*1.32);
    // tanks and steps
    xc(.33,.33,1.5,18, chr, 5.75,.7,s*.95); for(const x of [5.2,6.3]) xc(.342,.342,.07,18, blk, x,.7,s*.95); for(const x of [5.2,6.3]) add(box(.1,.16,.4), blk, x,.86,s*.6);
    add(box(.7,.05,.24), blk, 5.95,1.02,s*1.12); add(box(.6,.04,.16), chr, 5.95,.72,s*1.3); for(const x of [5.72,6.18]) add(box(.04,.34,.04), chr, x,.88,s*1.28);
    add(box(.75,.05,.42), chr, 6.86,.6,s*1.02); add(box(.6,.03,.3), blk, 6.86,.63,s*1.02); add(box(.12,.3,.6), blk, 6.7,.72,s*.7); // step to the fender
    add(cyl(.06,.06,.06,8), blk, 5.45,1.05,s*1.02);
    // exhaust stacks
    add(cyl(.075,.075,2.75,10), chr, 4.84,2.3,s*1.06); add(cyl(.125,.125,1.15,12), chr, 4.84,2.15,s*1.06); for(const y of [1.75,2.15,2.55]) add(cyl(.132,.132,.05,12), blk, 4.84,y,s*1.06);
    const t = add(cyl(.075,.08,.22,10), chr, 4.79,3.74,s*1.06); t.rotation.z = .5; add(box(.1,.08,.3), blk, 4.84,1.35,s*.92);
    tube([4.84,.95,s*1.06],[4.84,.88,s*.45], .06, stl);
    // air horns, work lamps
    xc(.035,.035,.5,8, chr, 5.75,3.01,s*.4); xc(.08,.035,.14,8, chr, 6.05,3.01,s*.4); add(box(.08,.1,.08), chr, 5.65,2.95,s*.4);
  }
  // visor and roof lamps
  bar([6.62,2.72,0],[6.3,2.88,0], .05,1.94, team);
  for(let i=0;i<5;i++) add(box(.12,.07,.12), amber, 6.18,2.95,-.76+i*.38);
  // headache rack
  for(const z of [-.98,-.5,0,.5,.98]) add(box(.1,2.3,.09), blk, 4.6,2.2,z);
  for(const y of [1.1,1.8,2.5,3.3]) add(box(.12,.1,2.06), blk, 4.6,y,0);
  add(box(.05,.62,1.9), team, 4.61,2.93,0); add(box(.4,.12,1.4), blk, 4.6,1.06,0);
  for(const s of [1,-1]){ add(box(.12,.18,.24), blk, 4.6,3.43,s*.7); add(box(.03,.12,.18), mats.lamp, 4.67,3.43,s*.7); }
  for(let i=0;i<3;i++) add(new THREE.TorusGeometry(.13,.03,5,12), link, 4.72,1.42,-.5+i*.5).rotation.y = PI/2; // spare chain hung on the rack
  add(box(.3,.05,.7), stl, 4.35,1.06,0);

  // ---------- bunks with stakes ----------
  const BT = 1.42;
  function bunk(x, name){
    const g = group(x,0,0); g.name = name;
    add(cyl(.34,.4,.16,14), stl, 0,1.12,0, g); add(box(.34,.24,2.56), blk, 0,BT-.12,0, g); add(box(.36,.1,2.0), team, 0,BT-.13,0, g);
    for(const s of [1,-1]){
      add(box(.2,2.2,.12), team, 0,2.5,s*1.24, g); add(box(.26,.12,.18), blk, 0,3.62,s*1.24, g); add(box(.3,.34,.2), blk, 0,1.42,s*1.24, g);
      for(const y of [1.95,2.95]) add(box(.215,.07,.135), cream, 0,y,s*1.24, g);
      tube([.0,1.32,s*.9],[0,1.05,s*.42], .05, stl, g);
    }
  }
  bunk(2.92,'bunk_front'); bunk(-6.58,'bunk_rear');

  // ---------- pole trailer ----------
  add(box(6.9,.16,.16,.02), org, -1.9,.93,0); add(box(1.2,.22,.24), blk, -4.75,.93,0); add(box(.5,.2,.24), blk, 1.55,.93,0); xc(.1,.1,.2,10, chr, 1.25,.93,0);
  for(const x of [.2,-1.4,-3.0]) add(box(.12,.19,.19), blk, x,.93,0);
  tube([1.5,1.0,.2],[-.6,1.02,.12], .02, mats.red); tube([1.5,1.0,-.2],[-.6,1.02,-.12], .02, amber);
  for(const s of [1,-1]){
    add(box(3.3,.2,.1), blk, -6.65,.93,s*.45); tube([-4.4,.93,s*.05],[-5.1,.93,s*.45], .06, blk);
    for(const x of T) add(box(.12,.35,.14), stl, x,.7,s*.5); add(box(1.35,.09,.12), stl, -6.58,.74,s*.5);
    xc(.13,.13,.6,10, stl, -5.05,.72,s*.3);
  }
  for(const x of [-5.05,-6.58,-8.25]) add(box(.12,.18,.9), blk, x,.93,0);
  // fenders, flaps and lights behind both tandems
  for(const [x,n] of [[1.62,0],[-7.88,1]]) for(const s of [1,-1]){
    add(box(.06,.66,.66), n?team:blk, x-.04,.62,s*.93); add(box(.07,.06,.7), chr, x-.04,.3,s*.93); add(box(.08,.08,.86), blk, x-.03,.97,s*.86);
  }
  for(const [xs,n] of [[D,0],[T,1]]) for(const s of [1,-1]) for(const [x,a0,a1] of [[xs[0],.18,.62],[xs[1],.38,.86]]){
    const p=[]; for(let i=0;i<=4;i++){ const a=(a0+(a1-a0)*i/4)*PI; p.push([x+Math.cos(a)*.63,RW+Math.sin(a)*.63]); } for(let i=4;i>=0;i--){ const a=(a0+(a1-a0)*i/4)*PI; p.push([x+Math.cos(a)*.585,RW+Math.sin(a)*.585]); }
    extrude(p, .66, n?team:org, s*.93, root, .01); add(box(.08,.06,.3), blk, x,RW+.56,s*.58);
    add(box(.08,.2,.06), blk, x,RW+.46,s*.48);
  }
  add(box(.12,.22,1.5), blk, -8.3,.95,0);
  for(const s of [1,-1]){ for(const k of [0,1]) xc(.075,.075,.05,10, k?mats.red:amber, -8.38,.95,s*(.62-k*.2)); }
  add(box(.03,.16,.32), cream, -8.375,.95,0);

  // ---------- the load ----------
  const load = group(); load.name = 'load';
  const rows = [4,3,4,3,2], LR = .285; let n = 0;
  rows.forEach((c,r) => { for(let k=0;k<c;k++){
    const z = (k-(c-1)/2)*.565, y = BT+LR+r*.487, x1 = 4.3-R()*.45, x2 = (n===11?-9.5:-8.75-R()*.6), len = x1-x2, butt = R()<.6?1:-1, bark = barks[n%3];
    const g = new THREE.CylinderGeometry(LR+(butt>0?.012:-.03), LR+(butt>0?-.03:.012), len, 11, 9), P = g.attributes.position;
    // rough bark: the same nudge at matching seam vertices
    const nud = {}; for(let i=0;i<P.count;i++){ const key = [P.getX(i).toFixed(2),P.getY(i).toFixed(2),P.getZ(i).toFixed(2)].join(), h = nud[key] || (nud[key] = .92+R()*.12); P.setX(i,P.getX(i)*h); P.setZ(i,P.getZ(i)*h); }
    g.computeVertexNormals(); const m = add(g, bark, (x1+x2)/2,y,z, load); m.rotation.z = -PI/2; m.name = 'log_'+(n+1);
    for(const [x,s] of [[x1,1],[x2,-1]]){ const rr = LR*(s===butt?.93:.82); xc(rr,rr,.05,14, wood, x+s*.005,y,z, load); xc(rr*.62,rr*.62,.05,14, woodD, x+s*.012,y,z, load); xc(rr*.5,rr*.5,.05,14, wood, x+s*.019,y,z, load); xc(rr*.14,rr*.14,.05,8, woodD, x+s*.026,y,z, load); }
    // branch stubs and skinned patches on the logs you can see
    const outer = r===4 || k===0 || k===c-1;
    if(outer) for(let i=0;i<4;i++){ const a = (r===4 ? (R()-.5)*1.2 : (k===0?-1:1)*(.7+R()*.6)), x = x1-1-R()*(len-2);
      if(Math.abs(x-2.92)<.35 || Math.abs(x+6.58)<.35) continue;
      if(i<2){ const q = add(cyl(.06,.085,.12,7), bark, x,y+Math.cos(a)*(LR-.01),z+Math.sin(a)*(LR-.01), load); q.rotation.x = a; const e = add(cyl(.048,.048,.02,7), wood, x,y+Math.cos(a)*(LR+.055),z+Math.sin(a)*(LR+.055), load); e.rotation.x = a; }
      else { const q = add(box(.5+R()*.7,.03,.12), woodD, x,y+Math.cos(a)*(LR-.022),z+Math.sin(a)*(LR-.022), load); q.rotation.x = a; } }
    n++; } });

  // ---------- binder chains right round the load ----------
  const half = [[0,1.395],[.86,1.395],[1.07,1.5],[1.155,1.71],[1.155,2.68],[1.11,2.85],[.54,3.82],[.28,3.965],[0,3.965]];
  const loop = [...half, ...half.slice(1,-1).reverse().map(([z,y])=>[-z,y]), half[0]];
  for(const cx of [1.0,-1.9,-4.6,-8.35]){
    const g = group(cx,0,0,load); g.name = 'chain'; let i = 0, carry = 0;
    for(let k=0;k<loop.length-1;k++){ const [z0,y0] = loop[k],[z1,y1] = loop[k+1], L = Math.hypot(z1-z0,y1-y0), a = Math.atan2(y1-y0,z1-z0); let d = carry;
      for(; d<L; d+=.135){ const f = i++%2; const m = add(box(f?.04:.1,f?.09:.045,.17,.012), link, 0,y0+(y1-y0)*d/L,z0+(z1-z0)*d/L, g); m.rotation.x = -a; }
      carry = d-L; }
    add(box(.08,.42,.07), mats.red, .07,2.2,1.18, g); add(box(.12,.12,.1), stl, .03,2.0,1.18, g); // lever binder
  }
  // warning flag on the longest log
  tube([-9.4,3.13,-.565],[-9.4,3.12,-.95], .02, blk, load);
  const fl = add(box(.03,.5,.42), team, -9.42,2.9,-1.0, load); fl.rotation.z = -.06; fl.rotation.y = .15;
}});
