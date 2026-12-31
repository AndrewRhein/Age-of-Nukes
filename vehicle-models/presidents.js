// Shared suit and portrait rig for the presidential hero.
// US Marine 71 joint hierarchy, IK, fingers, shoes and shoulder taper.
// +X forward, +Y up, +Z right. Unarmed throughout.
function presidentModel(style){
const pose=style.pose;
const D = Math.PI / 180;
const LUA = 0.30, LFA = 0.26, LTH = 0.425, LSH = 0.40;       // upper arm, forearm, thigh, shin (m)
// finger: [x on hand, knuckle y, proximal length, distal length, radius]
const FING = {
  index:  [ 0.029, -0.093, 0.043, 0.041, 0.0098],
  middle: [ 0.0095,-0.097, 0.047, 0.045, 0.0102],
  ring:   [-0.0095,-0.093, 0.044, 0.042, 0.0097],
  pinky:  [-0.027, -0.085, 0.034, 0.032, 0.0087],
};
// ---------- skeleton: joints + rest pose (pure maths, no meshes) ----------
function rig(THREE, root){
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = {_order:[]};
  const joint = (name, parent, x, y, z) => {
    const g = new THREE.Group(); g.name = name; g.position.set(x,y,z);
    (parent ? J[parent] : root).add(g); g.userData.parentName = parent || null;
    J[name] = g; J._order.push(name); return g;
  };
  joint('hips', null, 0, 0.952, 0);
  joint('spine', 'hips', -0.005, 0.10, 0);
  joint('chest', 'spine', 0, 0.17, 0);
  joint('neck', 'chest', 0.004, 0.272, 0);
  joint('head', 'neck', 0.012, 0.112, 0);
  for(const s of [-1, 1]){
    const p = s > 0 ? 'r_' : 'l_';
    joint(p+'clavicle', 'chest', 0.02, 0.212, 0.022*s);
    joint(p+'upperarm', p+'clavicle', -0.02, -0.006, 0.192*s);   // set outboard so the bulked torso never swallows the arm
    joint(p+'forearm', p+'upperarm', 0, -LUA, 0);
    joint(p+'hand', p+'forearm', 0, -LFA, 0);
    joint(p+'thumb', p+'hand', 0.03, -0.022, -0.008*s);
    joint(p+'thumb2', p+'thumb', 0, -0.040, 0);
    for(const f of Object.keys(FING)){
      const [fx, fy, l1] = FING[f];
      joint(p+f, p+'hand', fx, fy, 0);
      joint(p+f+'2', p+f, 0, -l1, 0);
    }
    joint(p+'thigh', 'hips', 0, -0.045, 0.095*s);
    joint(p+'shin', p+'thigh', 0, -LTH, 0);
    joint(p+'foot', p+'shin', 0, -LSH, 0);
    joint(p+'toes', p+'foot', 0.145, -0.068, 0);
  }
  const setWQ = (o, q) => { const pq = new THREE.Quaternion(); o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(q)); };
  const qEuler = (x,y,z,o) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o||'XYZ'));
  function ik2(up, lo, W, pole, L1, L2, bend){
    root.updateMatrixWorld(true);
    const S = new THREE.Vector3(); up.getWorldPosition(S);
    const Dv = W.clone().sub(S); let d = Dv.length(); const Dn = Dv.clone().normalize();
    d = Math.max(Math.abs(L1-L2)+1e-3, Math.min(d, (L1+L2)*0.9995));
    const a = (L1*L1 - L2*L2 + d*d)/(2*d), h = Math.sqrt(Math.max(0, L1*L1 - a*a));
    const pp = pole.clone().sub(Dn.clone().multiplyScalar(pole.dot(Dn))).normalize();
    const E = S.clone().addScaledVector(Dn, a).addScaledVector(pp, h);
    const u = E.clone().sub(S).normalize();
    const f = S.clone().addScaledVector(Dn, d).sub(E).normalize();
    const X = pp.clone().multiplyScalar(-bend); X.sub(u.clone().multiplyScalar(X.dot(u))).normalize();
    const Y = u.clone().negate(), Z = new THREE.Vector3().crossVectors(X, Y);
    setWQ(up, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)));
    lo.quaternion.setFromAxisAngle(V(0,0,1), bend*Math.acos(Math.max(-1, Math.min(1, u.dot(f)))));
    root.updateMatrixWorld(true);
  }

  J.spine.rotation.z=.016;
  J.neck.rotation.z=-.025;
  J.head.rotation.y=.04;
  // legs: feet planted (ankle 0.095 m above ground, soles flat)
  ik2(J.l_thigh, J.l_shin, V(0.10, 0.095, -0.13), V(1, 0, -0.12), LTH, LSH, -1);
  ik2(J.r_thigh, J.r_shin, V(-0.075, 0.095, 0.145), V(1, 0, 0.45), LTH, LSH, -1);
  setWQ(J.l_foot, qEuler(0, 6*D, 0)); setWQ(J.r_foot, qEuler(0, -24*D, 0));
  root.updateMatrixWorld(true);

  // Keep props and gestures in the idle pose. All seven use the same running stride.
  const arm=(s,at,pole,angles)=>{
    const p=s>0?'r_':'l_';
    ik2(J[p+'upperarm'],J[p+'forearm'],V(...at),V(...pole),LUA,LFA,1);
    setWQ(J[p+'hand'],qEuler(...angles));
  };
  for(const s of [-1,1]){
    const p=s>0?'r_':'l_';
    J[p+'upperarm'].rotation.set(-s*.145,0,-.145);
    J[p+'forearm'].rotation.z=.276;
    const fist=(pose==='point'||pose==='thumb')&&s===1;
    const open=(pose==='wave'||pose==='salute')&&s===1;
    const grip=pose==='sax'||(pose==='folder'&&s<0);
    let spread=0;
    for(const f of Object.keys(FING)){
      const raised=pose==='point'&&s===1&&f==='index';
      J[p+f].rotation.x=raised||open?-.04:s*(fist?1.35:grip?.84:.28);
      J[p+f+'2'].rotation.x=raised||open?.02:s*(fist?1.46:grip?.92:.47);
      if(open&&pose==='wave')J[p+f].rotation.z=.17-.115*spread++;
    }
    J[p+'thumb'].rotation.set(s*.79,0,.43);
    J[p+'thumb2'].rotation.set(s*.61,0,-.63);
    J[p+'hand'].scale.setScalar(1.09);
  }
  if(pose==='point')arm(1,[.247,1.435,.313],[-.05,-1,.27],[0,-.2,Math.PI-.14]);
  if(pose==='thumb'){
    arm(1,[.345,1.322,.295],[-.25,-1,.4],[0,0,1.6]);
    J.r_thumb.rotation.set(.58,0,1.42);
    J.r_thumb2.rotation.set(-.5,0,.17);
  }
  if(pose==='wave')arm(1,[.208,1.612,.427],[-.3,-1,.83],[0,-1.38,3.04]);
  if(pose==='hips')for(const s of [-1,1])arm(s,[.055,1.086,.245*s],[-.4,.06,s],[s*.25,0,.74]);
  if(pose==='sax'){
    arm(1,[.303,1.048,.157],[0,-1,.65],[0,-.4,.37]);
    arm(-1,[.301,1.274,-.084],[-.2,-1,-.5],[.55,0,.07]);
  }
  if(pose==='folder'){
    arm(-1,[.243,1.07,-.26],[0,-1,-.5],[-2.12,0,.12]);
    arm(1,[.236,1.114,.137],[-.1,-1,.83],[0,1.35,1.45]);
  }
  if(pose==='salute')arm(1,[.14,1.63,.295],[.2,-.2,1],[1.93,0,-.19]);
  if(style.stance)style.stance(J,arm);
  J.head.scale.set(...style.head);
  J.head.position.y-=.014;
  root.updateMatrixWorld(true);
  return J;
}
function describe(THREE, J){
  const r4 = v => +v.toFixed(4), p = new THREE.Vector3();
  return J._order.map(n => { const g = J[n]; g.getWorldPosition(p);
    return {name:n, parent:g.userData.parentName, pos:[r4(p.x), r4(p.y), r4(p.z)],
      local:[r4(g.position.x), r4(g.position.y), r4(g.position.z)],
      quat:[r4(g.quaternion.x), r4(g.quaternion.y), r4(g.quaternion.z), r4(g.quaternion.w)]}; });
}
const SKEL = (!style.finish && typeof THREE !== 'undefined') ? describe(THREE, rig(THREE, new THREE.Group())) : [];

return {
  ...(style.finish?{}:{skeleton:SKEL}),
  build(K){
  const {THREE, add, cyl, plate, frustum, M, mats} = K;
  const root = K.root;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const J = rig(THREE, root);
  root.updateMatrixWorld(true);

  const cloth=c=>M(c,{roughness:.88,flatShading:false});
  const [uni,lapel,welt,shadow]=style.suit.map(cloth);
  const shirt=cloth(0xf6f4eb), silk=cloth(style.tie), tieShade=cloth(0x401822);
  const [skin,skinD,skinHi,blush]=style.skin.map(cloth);
  const mouth=cloth(0x582d26),lip=cloth(style.lip),brow=cloth(style.brow),glove=skin;
  const bootM=M(0x17191c,{roughness:.37}), bootD=cloth(0x27282b), sole=cloth(0x0d0e10), lace=cloth(0x393837);
  const metal=M(0xb59b66,{roughness:.34}), team=mats.team;
  const A=add;
  const lathe = (pts, seg=16) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.0004), p[1])), seg);
  function capsule(len, r0, r1, seg=16, mids=[]){
    const pts = [];
    for(let i=0;i<=4;i++){ const a = -Math.PI/2 + i/4*Math.PI/2; pts.push([r1*Math.cos(a), -len + r1*Math.sin(a)]); }
    mids.slice().sort((a,b) => a[1]-b[1]).forEach(p => pts.push(p));
    for(let i=0;i<=4;i++){ const a = i/4*Math.PI/2; pts.push([r0*Math.cos(a), r0*Math.sin(a)]); }
    return lathe(pts, seg);
  }
  const ell = (rx, ry, rz, ws=18, hs=12) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz);
  function rbox(w, h, d, r=0.005){
    r = Math.min(r, w*0.45, h*0.45, d*0.45); const hw = w/2-r, hh = h/2-r, s = new THREE.Shape();
    s.moveTo(-hw,-hh); s.lineTo(hw,-hh); s.lineTo(hw,hh); s.lineTo(-hw,hh); s.lineTo(-hw,-hh);
    const g = new THREE.ExtrudeGeometry(s, {depth:Math.max(0.0004, d-2*r), bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:2});
    g.translate(0, 0, -Math.max(0.0004, d-2*r)/2); return g;
  }
  const C = (r, h, n=12, r2) => cyl(r2 === undefined ? r : r2, r, h, n);

  function curve(parent,pts,r,mat,segments=9){
    const path=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)));
    return A(new THREE.TubeGeometry(path,segments,r,6,false),mat,0,0,0,parent);
  }
  // Tailored panels follow cross sections from hem to shoulder.
  // Each row holds the left and right edge and depth of the fold.
  function panel(parent,rows,mat){
    const a=[],ix=[];
    for(const [y,x,l,r,rise=0] of rows){
      const k=a.length/3;
      a.push(x,y,l,x+rise,y,(l+r)/2,x,y,r);
      if(k)for(let j=k;j<k+2;j++)ix.push(j-3,j,j+1,j-3,j+1,j-2);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
    g.setIndex(ix);g.computeVertexNormals();
    return A(g,mat,0,0,0,parent);
  }
  const H = J.hips;
  A(ell(0.112, 0.108, 0.162, 20, 14), uni, -0.014, -0.018, 0, H);                // seat
  A(ell(0.075, 0.065, 0.10, 14, 10), uni, 0.0, -0.085, 0, H);                    // crotch
  A(lathe([[0.168,-0.078],[0.184,-0.07],[0.186,-0.05],[0.178,0.0],[0.168,0.05],[0.162,0.08],[0.0004,0.081]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // blouse skirt
  A(lathe([[0.18,-0.082],[0.19,-0.078],[0.19,-0.064],[0.186,-0.06]], 24).scale(0.7, 1, 1), uni, -0.004, 0, 0, H); // hem
  const SP = J.spine;
  A(lathe([[0,-0.135],[0.152,-0.13],[0.158,-0.06],[0.155,0.04],[0.152,0.12],[0.156,0.2],[0,0.205]], 24).scale(0.7, 1, 1), uni, 0, 0, 0, SP);
  const CH = J.chest;
  A(lathe([[0,-0.10],[0.152,-0.095],[0.162,-0.02],[0.171,0.07],[0.174,0.14],[0.168,0.19],[0.148,0.232],[0.11,0.262],[0.07,0.28],[0,0.286]], 24).scale(0.66, 1, 1), uni, 0, 0, 0, CH);

  if(!style.plain){
    const collar=lathe([[.062,.248],[.078,.268],[.072,.312],[.06,.309]],24).scale(.93,1,.89);
    A(collar,shirt,.004,-.012,0,CH);
    panel(CH,[[-.023,.111,-.012,.012,.008],[.09,.113,-.05,.05,.009],[.18,.11,-.062,.062,.008],[.258,.084,-.055,.055,.006],[.284,.064,-.047,.047,.007]],shirt);
    for(const side of [-1,1]){
      const face=(rows,mat)=>panel(CH,rows.map(([y,x,l,r,d])=>[y,x,side<0?-r:l,side<0?-l:r,d]),mat);
      face([[-.054,.113,.006,.009],[.045,.116,.018,.068,.004],[.176,.101,.047,.115,.006],[.20,.098,.055,.093,.004],[.215,.094,.057,.069]],lapel);
      face([[.172,.105,.05,.115,.003],[.205,.097,.054,.11,.002],[.247,.076,.058,.084,.002],[.28,.059,.056,.064]],lapel);
      face([[.186,.119,.034,.037],[.248,.091,.012,.058,.005],[.287,.074,.024,.047,.003]],shirt);
      curve(CH,[[.115,-.045,.007*side],[.121,.04,.022*side],[.113,.16,.047*side],[.088,.234,.058*side]],.0015,welt);
      const flap=A(rbox(.01,.032,.103,.003),lapel,.082,.011,.105*side,SP);
      flap.rotation.y=-side*.67;
      A(rbox(.012,.004,.099,.001),shadow,.084,.028,.106*side,SP).rotation.y=-side*.67;
      curve(H,[[.128,.055,.004*side],[.132,-.008,.009*side],[.123,-.07,.045*side]],.003,shadow);
    }
  }
  if(style.tie){
    // Long crimson silk tie, separate knot and dimple.
    panel(CH,[[-(pose==='point'?.266:.198),.154,0,.001],[-(pose==='point'?.230:.164),.151,-.032,.032,.003],[-.094,.137,-.029,.029,.005],[.11,.133,-.024,.024,.006],[.213,.123,-.012,.012,.004],[.24,.111,-.015,.015,.005]],silk);
    panel(CH,[[.209,.129,-.013,.013,.004],[.25,.114,-.026,.026,.009],[.263,.1,-.021,.021,.005]],silk);
    curve(CH,[[.13,.18,0],[.129,.208,-.002],[.131,.213,0]],.0016,tieShade);
    for(const y of [-.019,.073])A(C(.009,.004,12),shadow,.113,y,.036,SP).rotation.z=Math.PI/2;
    if(style.stripe)for(let i=0;i<8;i++){
      const y=.16-.041*i,w=.013+.0015*i,x=.146-.039*y;
      panel(CH,[[y-.01,x,-w,-w+.003],[y-.004,x,-w,w,.003],[y+.002,x,w-.003,w]],cloth(style.stripe));
    }
  }
  if(!style.finish){
    // Enamel flag pin, pocket piping and a folded square.
    const pin=new THREE.Group();CH.add(pin);pin.position.set(.102,.172,-.078);pin.rotation.y=.55;
    A(rbox(.005,.020,.029,.001),metal,0,0,0,pin);
    for(let i=-3;i<=3;i++)A(new THREE.BoxGeometry(.002,.0025,.026),i%2?silk:shirt,.003,i*.0025,0,pin);
    A(new THREE.BoxGeometry(.002,.01,.012),team,.004,.004,.007,pin);
    A(rbox(.01,.012,.059,.001),welt,.089,.11,-.103,CH).rotation.y=.6;
    A(rbox(.007,.014,.052,.002),shirt,.089,.117,-.103,CH).rotation.y=.6;
  }
  const NK=J.neck,HD=J.head;
  A(lathe([[0,-.04],[.059,-.036],[.057,.09],[.061,.116],[0,.119]],18),skin,0,0,0,NK);
  // Broaden the jaw and cut eye sockets into the face. The last field
  // on each horizontal loop is the depth of the orbital recess.
  const skull=[
    [-.029,.021,.049,.029],[-.02,.042,.041,.059],[-.01,.066,.02,.082],
    [.006,.075,.012,.09],[.025,.079,.008,.092],[.046,.083,.005,.093],
    [.059,.087,.004,.094],[.072,.088,.003,.095,.005],[.081,.089,.003,.096,.012],
    [.092,.089,.003,.097,.011],[.103,.089,.004,.099,.004],[.114,.088,.004,.101],
    [.135,.087,.003,.098],[.16,.081,.002,.092],[.18,.069,.001,.077],
    [.197,.048,.001,.058],[.21,.001,0,.001]];
  const xyz=[],indices=[],count=48;
  for(const [y,w,c,d,depth=0] of skull){
    const start=xyz.length/3;
    for(let j=0;j<count;j++){
      const a=j*2*Math.PI/count,cos=Math.cos(a),z=w*Math.sin(a);
      const recess=cos>0?depth*Math.exp(-(((Math.abs(z)-.035)/.023)**2)):0;
      const x=c+d*(cos>0?Math.pow(cos,.74):cos)-recess;
      const jaw=1+(style.jaw-1)*Math.max(0,1-y/.073);
      xyz.push(x,y,z*jaw);
      if(start){
        const k=start+j,l=start+(j+1)%count;
        indices.push(k-count,k,l,k-count,l,l-count);
      }
    }
  }
  const mask=new THREE.BufferGeometry();
  mask.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));mask.setIndex(indices);mask.computeVertexNormals();
  A(mask,skin,0,0,0,HD);
  const ivory=cloth(0xede5d9),iris=cloth(0x446075),lash=cloth(0x503e35);
  const [ochre,gold,light]=style.hair.map(cloth),honey=cloth(0xe6b452);
  for(const s of [-1,1]){
    const line=(pts,r,m)=>curve(HD,pts.map(([x,y,z])=>[x,y,z*s]),r,m);
    A(ell(.018,.031*style.ears,.011*style.ears),blush,-.004,.066,.088*s,HD);
    A(ell(.01,.02,.005),skinD,-.005,.067,.096*s,HD);
    line([[.008,.062,.096],[.004,.084,.097],[-.006,.091,.096],[-.016,.079,.093],[-.013,.057,.094]],.003,skinHi);
    // Hooded eyes and a heavy upswept brow.
    A(ell(.009,.0067,.019),ivory,.078,.083,.035*s,HD).rotation.y=-.31*s;
    A(ell(.003,.0056,.0057),iris,.0878,.083,.033*s,HD);
    A(ell(.002,.004,.0033),bootM,.089,.083,.033*s,HD);
    A(ell(.001,.0014,.0014,8,6),shirt,.091,.085,.031*s,HD);
    line([[.094,.081,.016],[.087,.088,.034],[.076,.087,.049],[.071,.085,.055]],.0017,lash);
    line([[.094,.08,.016],[.088,.077,.034],[.078,.078,.048],[.07,.082,.057]],.0024,skinHi);
    line([[.088,.069,.028],[.081,.068,.042],[.071,.074,.055]],.001,skinD);
    line([[.101,.098,.012],[.099,.099,.023],[.091,.104,.041],[.078,.105,.059]],.007,skinHi);
    const up=style.smile*.009;
    line([[.104,.098+up,.014],[.104,.1+up,.026],[.095,.105+up*.6,.044],[.081,.107,.058],[.074,.105,.064]],.004,brow);
    line([[.105,.1,.017],[.1,.106,.038],[.089,.109,.05]],.0016,ochre);
    line([[.101,.04,.016],[.097,.034,.024],[.092,.022,.032],[.088,.011,.036]],.0014,skinD);
    A(ell(.011,.007,.008),blush,.105,.047,.012*s,HD);
    A(ell(.004,.002,.0036),mouth,.111,.043,.011*s,HD);
  }
  for(let j=0;j<2;j++)curve(HD,[[.094,.119+j*.009,-.045],[.102,.122+j*.009,-.017],[.104,.122+j*.009,0],[.102,.122+j*.009,.017],[.094,.119+j*.009,.045]],.0008,skinD);
  A(ell(.013,.035,.01),skinHi,.101,.077,0,HD).rotation.z=.266;
  A(ell(.017,.013,.013*style.nose),skin,.112,.055,0,HD);
  A(ell(.014,.013,.028),skin,.093,-.004,0,HD);
  if(style.smile){
    const h=.016+.012*style.smile;
    curve(HD,[[.093,h,-.035],[.102,.015,-.02],[.105,.013,0],[.102,.015,.02],[.093,h,.035]],.0057,lip);
    curve(HD,[[.093,h,-.034],[.104,.019,-.018],[.106,.018,0],[.104,.019,.018],[.093,h,.034]],.0038,mouth);
    if(style.smile>.5)curve(HD,[[.098,h-.003,-.03],[.107,.02,-.014],[.108,.019,0],[.107,.02,.014],[.098,h-.003,.03]],.003,shirt);
  }else{
    curve(HD,[[.097,.013,-.026],[.103,.019,-.008],[.104,.018,0],[.103,.019,.008],[.097,.013,.026]],.0033,lip);
    curve(HD,[[.097,.012,-.023],[.104,.012,0],[.097,.012,.023]],.0037,blush);
    curve(HD,[[.094,.01,-.03],[.101,.014,-.013],[.105,.015,0],[.101,.014,.013],[.094,.01,.03]],.0016,mouth);
  }
  // Tapered, overlapping locks swept from the part over the forehead.
  function lock(path,r,mat){
    const spline=new THREE.CatmullRomCurve3(path.map(v=>V(...v)));
    const geo=new THREE.TubeGeometry(spline,13,r,8,false);
    const p=geo.attributes.position,q=V(0,0,0);
    for(let i=0;i<p.count;i++){
      const t=Math.floor(i/9)/13,c=spline.getPointAt(t);
      q.fromBufferAttribute(p,i).sub(c).multiplyScalar(.04+.96*Math.pow(Math.sin(t*Math.PI),.52)).add(c);
      p.setXYZ(i,q.x,q.y,q.z);
    }
    geo.computeVertexNormals();A(geo,mat,0,0,0,HD);
  }
  // Hairlines, temples and crown have separate profiles. Keep the part
  // visible from the high battlefield camera, even on a dark suit.
  const [deep,base,lit]=style.hair.map(cloth);
  const hair=style.cut;
  if(hair==='sweep'){
    A(ell(.104,.074,.094,32,18),gold,-.008,.155,0,HD);
    A(ell(.058,.082,.086,24,14),ochre,-.055,.117,0,HD);
    for(const s of [-1,1]){
      for(let i=0;i<12;i++){
        const f=i/11;
        lock([[.067,.151+.047*f,.054*s],[.041,.132+.045*f,.082*s],[-.017,.105+.067*f,.086*s],[-.083,.057+.07*f,.052*s]],.012,[ochre,gold,honey][i%3]);
      }
      lock([[.062,.174,.066*s],[.058,.145,.075*s],[.041,.113,.086*s],[.031,.083,.083*s]],.013,gold);
    }
    for(let j=0;j<25;j++){
      const f=j/24;
      lock([[.045-.095*f,.15,.076],[.092-.13*f,.182+.037*f,.058],[.111-.16*f,.164+.061*f,.009],[.097-.163*f,.158+.044*f,-.052],[.055-.13*f,.132+.008*f,-.076]],.015,[honey,light,honey,gold][j%4]);
    }
    for(let i=0;i<8;i++){
      const f=i/7;
      lock([[.065,.16,.069],[.11,.18+.013*f,.046],[.119,.15+.022*f,0],[.105,.148+.016*f,-.042],[.07,.137,-.073]],.006,[honey,gold,light,honey][i%4]);
    }
  }else if(hair!=='bare'){
    const white=hair==='silver',crop=hair==='crop',wave=hair==='waves',pompadour=hair==='pompadour';
    const rise=white?.008:crop?.003:wave?.038:pompadour?.035:.016;
    A(ell(.099,.063+rise,.094,26,16),base,-.012,.151,0,HD);
    A(ell(.055,.085,.085),deep,-.055,.117,0,HD);
    for(const s of [-1,1]){
      A(ell(.062,.052,.017),base,-.022,.125,.076*s,HD);
      for(let j=0;j<8;j++){
        const f=j/7;
        lock([[.044,.104+.049*f,.08*s],[.014,.105+.069*f,.089*s],[-.052,.081+.089*f,.077*s],[-.088,.055+.069*f,.047*s]],.009,[deep,base,lit,base][j%4]);
      }
      lock([[.036,.147,.081*s],[.04,.121,.083*s],[.026,.082,.088*s]],.009,deep);
    }
    if(crop){
      A(ell(.097,.054,.091,30,16),base,.002,.153,0,HD);
      // A tightly clipped, salt-and-pepper fade.
      for(let i=0;i<65;i++){
        const t=i*2.39996,r=Math.sqrt(i/65);
        A(ell(.013,.006,.013,8,5),i%5?base:deep,-.011+.088*r*Math.cos(t),.152+.065*Math.sqrt(1-r*r),.087*r*Math.sin(t),HD);
      }
      for(const s of [-1,1])for(let i=0;i<6;i++)
        lock([[.042,.133,.08*s],[.021,.116+.004*i,.089*s],[-.024,.098+.005*i,.084*s]],.003,lit);
    }else if(wave){
      // Curl clusters, with a full forelock and rolled-back sides.
      for(let i=0;i<30;i++){
        const t=i*2.39996,r=Math.sqrt(i/30);
        const x=.091*r*Math.cos(t),z=.085*r*Math.sin(t),y=.168+.064*Math.sqrt(1-r*r);
        A(ell(.031,.027,.026,12,8),i%4?base:lit,x,y,z,HD);
        lock([[x+.021,y-.012,z-.013],[x+.027,y+.013,z],[x+.008,y+.026,z+.008],[x-.019,y+.022,z]],.006,i%3?lit:deep);
      }
    }else{
      const seam=hair==='part'?-1:1;
      for(let i=0;i<20;i++){
        const f=i/19,x=.08-.159*f,y=.158+.042*Math.sin(f*Math.PI);
        const z=seam*.061;
        const tuft=pompadour?.033*Math.cos(f*Math.PI):0;
        lock([[x*.77,y-.028,z],[x+.008,y+rise+tuft,z*.59],[x+.014,y+rise+.016+tuft,0],[x-.004,y+rise-.005,-z*.86],[x-.027,y-.036,-z*1.34]],white?.009:.014,[base,base,lit,base,base][i%5]);
        lock([[x*.81,y-.026,z],[x*.77,y-.007,z*1.18],[x*.46-.031,y-.039,z*1.32]],.009,i%3?base:lit);
      }
      if(pompadour)for(let i=0;i<9;i++){
        const z=.055-i*.012;
        lock([[.074,.14,z],[.101,.178,z],[.066,.22,z-.01],[.014,.234,z-.023],[-.043,.213,z-.028]],.011,i%3?base:lit);
      }
    }
  }
  if(style.glasses){
    const shades=style.glasses==='aviator',rim=shades?metal:bootD;
    const glass=cloth(0x142232);
    for(const s of [-1,1]){
      const lens=new THREE.Group();HD.add(lens);
      lens.position.set(.099,.081,.042*s);lens.rotation.y=-s*.29;
      if(shades){
        A(ell(.006,.026,.036,20,12),rim,0,0,0,lens);
        A(ell(.006,.024,.034,20,12),glass,.003,0,0,lens);
        curve(lens,[[.007,.006,-.022],[.009,.014,0],[.006,.013,.019]],.0016,welt);
      }else{
        curve(lens,[[0,.019,0],[0,.018,.031],[0,-.013,.028],[0,-.016,-.02],[0,.015,-.031],[0,.019,0]],.0029,rim,22);
      }
      curve(HD,[[.09,.091,.073*s],[.047,.09,.095*s],[-.01,.088,.093*s]],.0027,rim);
    }
    curve(HD,[[.109,.089,-.016],[.112,.092,0],[.109,.089,.016]],.0028,rim);
  }
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const CL = J[p+'clavicle'], UA = J[p+'upperarm'], FAr = J[p+'forearm'], HA = J[p+'hand'];
    A(ell(0.05, 0.035, 0.085, 14, 10), uni, -0.012, -0.0, 0.08*s, CL);             // trapezius / shoulder top
    // upper arm
    A(ell(0.058, 0.072, 0.056, 16, 12), uni, 0, -0.035, 0.008*s, UA);              // deltoid
    A(capsule(LUA, 0.052, 0.043, 16, [[0.055,-0.11],[0.05,-0.2]]).scale(1, 1, 0.95), uni, 0, 0, 0, UA);

    A(C(.056,.038,22),team,0,-.17,0,UA);
    for(const y of [-.192,-.148])A(C(.0565,.004,22),welt,0,y,0,UA);
    A(capsule(.213,.046,.039,16,[[.047,-.061],[.042,-.188]]),uni,0,0,0,FAr);
    A(C(.04,.039,20,.042),uni,0,-.219,0,FAr);
    A(C(.036,.024,20),shirt,0,-.245,0,FAr);
    for(let j=0;j<4;j++)A(ell(.005,.005,.003,8,5),bootD,-.014,-.217+.014*j,.038*s,FAr);
    A(ell(.006,.005,.004,8,5),metal,0,-.246,.035*s,FAr);
    for(let j=0;j<3;j++)A(C(.045,.011,16,.047),lapel,0,-.025-.015*j,0,FAr).rotation.z=-.08;
    A(ell(.036,.04,.025),skin,.002,-.014,0,HA);
    A(rbox(.079,.089,.034,.015),skin,0,-.053,0,HA);
    A(ell(0.02, 0.03, 0.016, 10, 8), glove, 0.026, -0.036, -0.009*s, HA);              // thenar
    for(const f of Object.keys(FING)){
      const [, , l1, l2, r] = FING[f];
      A(capsule(l1, r, r*0.96, 10), glove, 0, 0, 0, J[p+f]);
      A(capsule(l2, r*0.95, r*0.85, 10), glove, 0, 0, 0, J[p+f+'2']);
    }
    A(capsule(0.04, 0.012, 0.0115, 10), glove, 0, 0, 0, J[p+'thumb']);
    A(capsule(0.032, 0.011, 0.0095, 10), glove, 0, 0, 0, J[p+'thumb2']);

    for(const f of Object.keys(FING)){
      const [fx,fy,l1,l2,r]=FING[f];
      A(ell(r,r*1.16,r),skinHi,fx,fy,0,HA);
      A(ell(r*.7,r*.91,r*.24,8,5),skinHi,0,-l2+.007,r*.82*s,J[p+f+'2']);
    }
  }
  for(const s of [-1,1]){
    const p = s > 0 ? 'r_' : 'l_';
    const TH = J[p+'thigh'], SH = J[p+'shin'], FT = J[p+'foot'], TO = J[p+'toes'];
    A(capsule(LTH, 0.088, 0.06, 18, [[0.09,-0.09],[0.082,-0.22],[0.07,-0.33]]).scale(1, 1, 0.93), uni, 0, 0, 0, TH);

    A(capsule(.359,.061,.053,16,[[.068,-.112],[.055,-.28]]),uni,0,0,0,SH);
    A(C(.056,.058,20,.054),uni,0,-.36,0,SH);
    A(C(.039,.09,16),shadow,0,-.397,0,SH);
    for(let j=0;j<3;j++)A(C(.058,.022,18,.056),uni,0,-.294-j*.023,0,SH).rotation.z=.13*(j%2?1:-1);
    curve(TH,[[.086,-.1,0],[.081,-.22,0],[.059,-.398,0]],.002,welt);
    curve(SH,[[.06,-.04,0],[.066,-.119,0],[.055,-.28,0]],.0016,welt);
    // foot: sole, welt, lower upper and sloped instep (toe box is on the toes joint)
    const fo = [[-0.076,0],[-0.07,0.028],[-0.052,0.041],[-0.01,0.045],[0.06,0.048],[0.152,0.052],[0.152,-0.052],[0.06,-0.048],[-0.01,-0.045],[-0.052,-0.041],[-0.07,-0.028]];
    const grow = (pts, k, cx) => pts.map(([x,z]) => [cx + (x-cx)*k, z*k]);
    plate(grow(fo, 1.05, 0.04), -0.095, -0.081, sole, FT, 0.003);
    plate(grow(fo, 1.025, 0.04), -0.084, -0.077, bootD, FT, 0.002);
    plate(fo, -0.084, -0.046, bootM, FT, 0.01);
    frustum([[-0.074,0],[-0.068,0.027],[-0.05,0.04],[0.06,0.047],[0.15,0.05],[0.15,-0.05],[0.06,-0.047],[-0.05,-0.04],[-0.068,-0.027]],
            [[-0.062,0],[-0.058,0.026],[-0.045,0.038],[0.02,0.042],[0.05,0.03],[0.05,-0.03],[0.02,-0.042],[-0.045,-0.038],[-0.058,-0.026]], -0.05, 0.02, bootM, FT);
    A(ell(0.016, 0.03, 0.04, 12, 8), bootD, -0.066, -0.055, 0, FT);                  // heel counter
    const sn = V(0.573, 0.819, 0), sd = Math.atan2(-0.07, 0.1);
    const tg = A(rbox(0.115, 0.006, 0.03, 0.002), bootD, 0.1 + sn.x*0.002, -0.015 + sn.y*0.002, 0, FT); tg.rotation.z = sd;   // tongue
    for(const t of [0.12, 0.38, 0.64, 0.88]){ const x = 0.05 + 0.1*t + sn.x*0.006, y = 0.02 - 0.07*t + sn.y*0.006;
      for(const k of [-1,1]){ const l = A(rbox(0.004, 0.0035, 0.042, 0.0012), lace, x, y, 0, FT); l.rotation.set(k*0.5, 0, sd, 'ZYX'); }
      for(const k of [-1,1]) add(C(0.0032, 0.006, 6), metal, x - sn.x*0.002, y - sn.y*0.002, 0.021*k, FT).rotation.x = Math.PI/2; }
    for(const k of [-1,1]){ const l = A(rbox(0.004, 0.03, 0.004, 0.0015), lace, 0.05, 0.016, 0.012*k, FT); l.rotation.set(0, 0, 0.5); }
    A(rbox(0.008, 0.006, 0.03, 0.002), lace, 0.048, 0.03, 0, FT);                    // bow
    const hw = x => x < -0.05 ? 0.041 : x < 0.06 ? 0.045 : 0.05;
    // toe box
    const to = [[-0.006,0.052],[0.05,0.05],[0.085,0.04],[0.102,0.022],[0.107,0],[0.102,-0.022],[0.085,-0.04],[0.05,-0.05],[-0.006,-0.052]];
    plate(grow(to, 1.05, 0.0), -0.027, -0.013, sole, TO, 0.003);
    plate(grow(to, 1.025, 0.0), -0.016, -0.009, bootD, TO, 0.002);
    plate(to, -0.016, 0.003, bootM, TO, 0.008);
    frustum(to, [[-0.006,0.046],[0.03,0.044],[0.05,0.034],[0.062,0.018],[0.066,0],[0.062,-0.018],[0.05,-0.034],[0.03,-0.044],[-0.006,-0.046]], 0.0, 0.024, bootM, TO);
    A(ell(0.03, 0.017, 0.043, 14, 8), bootD, 0.078, 0.002, 0, TO);                   // toe cap
  }

  const BULK = {hips:[1.38,1.30], spine:[1.48,1.39], chest:[1.42,1.31], neck:[1.32,1.35], clavicle:[1.3,1.6],
    upperarm:[1.3,1.3], forearm:[1.24,1.24], thigh:[1.28,1.28], shin:[1.2,1.2], foot:[1.08,1.12], toes:[1.08,1.12]};
  const bulkOf = n => BULK[n.replace(/^[lr]_/, '')];
  // a man's torso widens toward the shoulders: extra side-to-side scale near the top of the chest
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t); };
  const shoulderK = y => 1 + 0.30*sstep(0.08, 0.235, y) - 0.12*sstep(0.27, 0.30, y);
  {
    root.updateMatrixWorld(true);
    const isJoint = o => o && o.name && J[o.name] === o;
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push(o); });
    const inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), S = new THREE.Matrix4();
    for(const m of meshes){
      let b = m.parent; while(b && !isJoint(b)) b = b.parent;
      if(!b || !bulkOf(b.name)) continue;
      const [x,z] = bulkOf(b.name);
      const trim=[J.chest,J.spine,J.hips].includes(b)?style.bulk:1;
      const kx=x*trim,kz=z*trim;
      inv.copy(b.matrixWorld).invert(); rel.multiplyMatrices(inv, m.matrixWorld);
      S.makeScale(kx, 1, kz);
      const g = m.geometry.clone(); g.applyMatrix4(rel); g.applyMatrix4(S);
      if(rel.determinant() < 0){                       // mirrored part: keep faces pointing outward
        if(g.index){ const a = g.index.array; for(let i=0;i<a.length;i+=3){ const t=a[i+1]; a[i+1]=a[i+2]; a[i+2]=t; } g.index.needsUpdate = true; }
        else for(const key of Object.keys(g.attributes)){ const at = g.attributes[key], n = at.itemSize, arr = at.array;
          for(let i=0;i<at.count;i+=3) for(let c=0;c<n;c++){ const t = arr[(i+1)*n+c]; arr[(i+1)*n+c] = arr[(i+2)*n+c]; arr[(i+2)*n+c] = t; } at.needsUpdate = true; }
      }
      if(b === J.chest){ const P = g.attributes.position; for(let i=0;i<P.count;i++) P.setZ(i, P.getZ(i)*shoulderK(P.getY(i))); P.needsUpdate = true; g.computeVertexNormals(); }
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g; m.position.set(0,0,0); m.quaternion.identity(); m.scale.set(1,1,1);
      b.add(m);
    }
    root.updateMatrixWorld(true);
  }
  // The folder and instrument travel with the chest. The baker stows
  // them as the arms leave their resting pose.
  if(pose==='folder'||pose==='sax'){
    const prop=new THREE.Group();prop.name='accessory';root.add(prop);
    const brass=M(0xf6bc48,{roughness:.32}),leather=cloth(0x7f3225);
    if(pose==='folder'){
      prop.position.set(.222,1.187,-.096);prop.rotation.x=-.15;
      A(rbox(.054,.348,.277,.009),leather,0,0,0,prop);
      A(rbox(.032,.335,.271,.004),shirt,0,0,.007,prop);
      A(rbox(.014,.342,.022,.005),bootD,.026,0,-.12,prop);
      A(C(.044,.007,18),brass,.029,.049,0,prop).rotation.z=Math.PI/2;
      A(C(.035,.009,18),lapel,.03,.049,0,prop).rotation.z=Math.PI/2;
    }else{
      const tube=(pts,r,m)=>curve(prop,pts,r,m,18);
      for(const s of [-1,1])tube([[.056,1.5,s*.086],[.196,1.334,s*.065],[.274,1.157,.006]],.009,bootD);
      tube([[.178,1.451,-.062],[.29,1.444,-.09],[.32,1.346,-.066],[.315,1.26,-.03]],.023,brass);
      tube([[.165,1.454,-.062],[.226,1.454,-.074]],.019,bootM);
      tube([[.315,1.292,-.043],[.313,1.118,.05],[.31,.854,.195],[.35,.816,.253],[.407,.855,.283],[.429,.976,.297]],.041,brass);
      const bell=new THREE.Group();prop.add(bell);bell.position.set(.426,.955,.295);bell.rotation.z=-.41;bell.rotation.x=.29;
      A(lathe([[.041,-.033],[.048,.028],[.066,.083],[.104,.117],[.108,.124],[.097,.124],[.058,.088],[.045,.045]],26),brass,0,0,0,bell);
      A(C(.06,.013,24),cloth(0x764017),0,.079,0,bell);
      for(let i=0;i<10;i++){
        const y=1.278-.043*i,z=-.04+i*.023;
        A(C(.017,.025,10),i%2?metal:shirt,.356,y,z,prop).rotation.z=Math.PI/2;
      }
    }
    root.updateMatrixWorld(true);
    CH.attach(prop);
  }
  if(style.finish)style.finish({THREE,root,J,A,M,cloth,team,curve,lathe,C,ell,rbox,V,uni,lapel,shadow,skin,shirt,bootM,base,deep,lit,lock});
  else root.userData.skeleton = describe(THREE, J);
  }
};
}
