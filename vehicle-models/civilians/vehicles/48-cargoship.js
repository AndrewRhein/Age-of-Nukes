registerVehicle({ id:'cargoship', nation:'United States', name:'Container Ship', role:'Carries stacked containers between ports', naval:true, draft:3.6, build(K){
  const { THREE, root, add, box, cyl, extrude, plate, frustum, group, M, paint, mats } = K;
  const lerp = (a,b,t) => a+(b-a)*t, cl = (v,a=0,b=1) => Math.max(a, Math.min(b, v)), V = (x,y,z) => new THREE.Vector3(x,y,z);
  // ---- helpers ----
  function geoFrom(pos){
    const g = new THREE.BufferGeometry(), n = pos.length/3, uv = new Float32Array(n*2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    for(let i=0;i<n;i++){ uv[i*2] = pos[i*3]+pos[i*3+2]*0.7; uv[i*2+1] = pos[i*3+1]+pos[i*3+2]*0.7; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
  // several placed geometries joined into one: list of [geo, x, y, z]
  function join(list){
    const pos = [];
    list.forEach(([g,x=0,y=0,z=0]) => { const p = (g.index ? g.toNonIndexed() : g).attributes.position; for(let i=0;i<p.count;i++) pos.push(p.getX(i)+x, p.getY(i)+y, p.getZ(i)+z); });
    return geoFrom(pos);
  }
  function rod(a, b, r, mat, parent=root, seg=6){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), m = add(cyl(r, r, d.length(), seg), mat, 0, 0, 0, parent);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); return m;
  }
  const rot = (m, x=0, y=0, z=0) => { m.rotation.set(x,y,z); return m; };
  const quad = (o,a,b,c,d) => o.push(...a,...b,...c, ...a,...c,...d);
  // ---- hull surface: H.xs/xb = stern/bow x at level y, H.W(t,y) = half width, H.sheer(x,y) = rise ----
  const hw = (x,y) => Math.max(0, H.W(cl((x-H.xs(y))/(H.xb(y)-H.xs(y))), y));
  function hp(s, y, side, o, x0, x1){
    const x = lerp(x0 === undefined ? H.xs(y) : x0, x1 === undefined ? H.xb(y) : x1, s);
    return [x, y + H.sheer(x,y), side*Math.max(0, hw(x,y)+o)];
  }
  // strip of hull side between two levels; th > 0 makes it a free-standing bulwark with an inside face
  function band(y0, y1, mat, {x0, x1, off=0, th=0, n=30, parent=root}={}){
    const o = [], S = []; for(let i=0;i<=n;i++) S.push(0.5-0.5*Math.cos(Math.PI*i/n));
    const P = (s,y,d,e=0) => hp(s, y, d, off-e, x0, x1);
    for(let i=0;i<n;i++) for(const d of [1,-1]){
      const [a,b] = d > 0 ? [S[i],S[i+1]] : [S[i+1],S[i]];
      quad(o, P(a,y0,d), P(b,y0,d), P(b,y1,d), P(a,y1,d));
      if(th || off > 0) quad(o, P(a,y1,d), P(b,y1,d), P(b,y1,d,th||off+0.05), P(a,y1,d,th||off+0.05));
      if(!th && off > 0) quad(o, P(a,y0,d,off+0.05), P(b,y0,d,off+0.05), P(b,y0,d), P(a,y0,d));
      if(th) quad(o, P(b,y0,d,th), P(a,y0,d,th), P(a,y1,d,th), P(b,y1,d,th));
    }
    for(const [s,f] of [[0,-1],[1,1]]){
      const full = !th || P(s,y1,1)[2] < 1;
      if(full){ const a = P(s,y0,f), b = P(s,y0,-f), c = P(s,y1,-f), e = P(s,y1,f); quad(o, a, b, c, e); }
      else for(const d of [1,-1]){ const e1 = P(s,y0,d), e2 = P(s,y0,d,th), e3 = P(s,y1,d,th), e4 = P(s,y1,d); d*f > 0 ? quad(o,e1,e2,e3,e4) : quad(o,e2,e1,e4,e3); }
    }
    return add(geoFrom(o), mat, 0, 0, 0, parent);
  }
  function deck(y, mat, {x0, x1, off=0, down=false, n=30}={}){
    const o = [];
    for(let i=0;i<n;i++){ const a = 0.5-0.5*Math.cos(Math.PI*i/n), b = 0.5-0.5*Math.cos(Math.PI*(i+1)/n), P = (s,d) => hp(s,y,d,off,x0,x1);
      down ? quad(o, P(a,-1), P(b,-1), P(b,1), P(a,1)) : quad(o, P(a,1), P(b,1), P(b,-1), P(a,-1)); }
    return add(geoFrom(o), mat);
  }
  // hand rail through points [x,y,z]: posts plus two bars
  function rail(pts, h, mat, {step=2, r=0.06, bars=[1,0.52], parent=root}={}){
    for(let i=0;i<pts.length-1;i++){
      const a = pts[i], b = pts[i+1], L = Math.hypot(b[0]-a[0], b[2]-a[2]), n = Math.max(1, Math.round(L/step));
      for(const k of bars) rod([a[0],a[1]+h*k,a[2]], [b[0],b[1]+h*k,b[2]], r, mat, parent, 5);
      for(let j=i?1:0;j<=n;j++){ const x = lerp(a[0],b[0],j/n), y = lerp(a[1],b[1],j/n), z = lerp(a[2],b[2],j/n); rod([x,y-0.05,z],[x,y+h,z], r, mat, parent, 5); }
    }
  }
  function prop(x, y, z, r, mat, hubMat){
    const g = group(x,y,z); g.name = 'propeller'; rot(add(cyl(r*0.16,r*0.2,r*0.6,10), hubMat, 0,0,0, g), 0,0,Math.PI/2);
    for(let i=0;i<4;i++){ const b = group(0,0,0,g); b.rotation.x = i*Math.PI/2; const m = add(box(r*0.1,r*0.9,r*0.6,0.03), mat, 0,r*0.53,0, b); m.rotation.y = 0.6; }
    return g;
  }
  const ramp = (y,ks) => { for(let i=1;i<ks.length;i++) if(y <= ks[i][0]) return lerp(ks[i-1][1], ks[i][1], cl((y-ks[i-1][0])/(ks[i][0]-ks[i-1][0]))); return ks[ks.length-1][1]; };
  const H = {
    xs: y => ramp(y, [[0,-36],[2.6,-36.3],[5,-44],[20,-44]]),
    xb: y => ramp(y, [[0,37],[3.6,38],[9,42],[13,45.2]]),
    sheer: () => 0,
    W(t,y){
      const base = 8.6*ramp(y, [[0,.7],[.9,.92],[2,1],[9,1]]);
      const ts = ramp(y, [[0,.32],[2.6,.3],[5,.14],[20,.12]]), e = ramp(y, [[0,.06],[2.6,.08],[5,.8],[9,.86]]);
      const tb = ramp(y, [[0,.66],[3.6,.7],[9,.77],[13,.79]]), p = ramp(y, [[0,1.6],[3.6,1.8],[9,2.4],[13,2.7]]);
      const a = cl((ts-t)/ts), u = cl((t-tb)/(1-tb));
      return base*(1-(1-e)*a*a)*(1-Math.pow(u,p));
    } };
  const T = mats.team, white = paint(0xf1efe6), cream = paint(0xd9d5c6), hull = paint(0x2b333c), red = paint(0xa03a2a), deckM = paint(0x7c4a3a), hatch = paint(0x6f7b78),
    yellow = paint(0xe8b32c), orange = paint(0xf0641e), rust = paint(0x8a4a26), grey = paint(0x9aa19f), glass = mats.glass, dark = mats.dark, steel = mats.steel, bronze = M(0xb8893a,{roughness:.5}), rope = M(0xcdb98a);
  const DK = 9, FC = 11.6;

  // ---- hull ----
  [[0,.9],[.9,2],[2,2.6],[2.6,3.6],[3.6,4.2]].forEach(([a,b]) => band(a,b,red));
  band(4.2,4.55,white,{off:.06}); band(4.2,5,hull); band(5,7.2,hull); band(7.2,DK,T);
  band(7.05,7.25,white,{off:.08});
  deck(0,red,{down:true}); deck(DK,deckM,{x1:35});
  band(DK,FC,T,{x0:33.6}); deck(FC,deckM,{x0:33.6});
  band(FC,FC+1.3,white,{x0:35.4,th:.22}); band(FC+1.28,FC+1.45,T,{x0:35.3,off:.08,th:.38});
  band(DK-.02,DK+.22,steel,{x1:33.6,off:.05,th:.3});            // gunwale
  rot(add(cyl(.2,.2,8.0,8),steel,42.6,9.6,0),0,0,-.69).scale.set(1,1,1);
  // bulbous bow
  const bulb = add(new THREE.SphereGeometry(1,16,12), red, 38.6,2.1,0); bulb.scale.set(5.6,2.08,1.9);
  const ring = add(new THREE.TorusGeometry(1.62,.09,6,18), white, 41.6,2.1,0); ring.rotation.y = Math.PI/2; ring.scale.y = 1.1;
  // propeller, rudder
  prop(-37.4,1.75,0,1.6,bronze,bronze); rot(add(cyl(.28,.28,2,8),steel,-36.4,1.75,0),0,0,Math.PI/2);
  extrude([[-41,.3],[-38.9,.3],[-38.7,4.2],[-41.4,4.7]],.4,red);
  // draught marks, rust streaks, scuppers, anchors
  for(const s of [1,-1]){
    for(const x of [-33,0,29]) for(let i=0;i<4;i++) add(box(.55,.12,.08),white,x,5+i*.45,s*(hw(x,5+i*.45)+.02));
    [-27,-15,-3,9,21].forEach((x,i) => { add(box(.8,.3,.1),dark,x,8.55,s*(hw(x,8.5)+.02)); add(box(.35,1.5+(i%3)*.6,.06),rust,x+.1,6.3-(i%3)*.3,s*(hw(x,6)+.01)); });
    for(let i=0;i<9;i++){ const x = -30+i*7; add(box(.14,2.2,.1),hull,x,6,s*(hw(x,6)+.02)); }
    // anchor in its hawse pocket, lying along the flare
    const x = 37.2, w0 = hw(x,7), w1 = hw(x,10), a = group(x,8.5,s*(w0+w1)/2); a.rotation.x = s*Math.atan2(w1-w0,3); a.rotation.y = s*.42;
    rot(add(cyl(.62,.62,.3,12),steel,0,1.3,s*.05,a),Math.PI/2); rot(add(cyl(.82,.82,.2,12),white,0,1.3,s*.04,a),Math.PI/2); add(box(.3,2.3,.26),dark,0,.1,s*.3,a);
    rot(add(box(.34,1.5,.3),dark,.5,-.75,s*.32,a),0,0,-.85); rot(add(box(.34,1.5,.3),dark,-.5,-.75,s*.32,a),0,0,.85); add(box(.7,.5,.42),dark,0,-1.1,s*.28,a);
    for(const k of [1,-1]) rot(add(box(.75,.7,.24),dark,k*1.05,-.28,s*.36,a),0,0,k*-.85);
  }

  // ---- deck rails ----
  for(const s of [1,-1]){
    const pts = []; for(let x=-43.6;x<=33.3;x+=6.4) pts.push([x,DK+.2,s*(hw(x,DK)-.15)]); pts.push([33.4,DK+.2,s*(hw(33.4,DK)-.15)]);
    rail(pts,1.15,white,{step:2.15,r:.055});
  }
  rail([[-43.7,DK+.2,-hw(-43.6,DK)+.15],[-43.7,DK+.2,hw(-43.6,DK)-.15]],1.15,white,{r:.055});

  // ---- containers ----
  const CW = 2.44, CH = 2.65, PZ = 2.55, PY = 2.65;
  const cols = [0xb5482f,0xd98a2b,0x2f7f78,0xe4ddca,0x7d3b34,0x5d7f45,0x8a9296,0xd8b645,0x3f5a78].map(c => paint(c)); cols.push(T);
  const bars = M(0xd6d6d0), plateM = M(0xf0ece0);
  function conGeo(L){
    const n = Math.round(L/1.15), p = L-.3, st = p/n, zo = CW/2-.05, zi = CW/2-.19, a = [], b = [];
    for(let i=0;i<n;i++){ const x = -p/2+i*st; a.push([x,zo],[x+st*.38,zo],[x+st*.5,zi],[x+st*.88,zi]); }
    a.push([p/2,zo]); a.forEach(q => b.unshift([q[0],-q[1]]));
    const s = new THREE.Shape([...a,...b].map(q => new THREE.Vector2(q[0],-q[1]))), g = new THREE.ExtrudeGeometry(s,{depth:CH-.12,bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0,.05,0);
    const B = (w,h,d) => new THREE.BoxGeometry(w,h,d), F = [[g]];
    for(const i of [1,-1]) for(const k of [1,-1]) F.push([B(.2,CH,.2),i*(L/2-.1),CH/2,k*(CW/2-.1)]);
    for(const k of [1,-1]) for(const y of [.1,CH-.09]) F.push([B(L-.2,.18,.14),0,y,k*(CW/2-.07)]);
    for(const k of [1,-1]) for(const y of [.1,CH-.09]) F.push([B(.16,.18,CW-.2),k*(L/2-.08),y,0]);
    const R = []; for(let i=0;i<n;i++) R.push([B(st*.5,.09,CW-.34),-p/2+(i+.5)*st,CH-.03,0]);
    const D = []; for(const z of [-.8,-.35,.35,.8]) D.push([B(.09,CH-.3,.08),L/2+.01,CH/2,z]); for(const z of [-.58,.58]) D.push([B(.1,.1,.5),L/2+.03,1.1,z]);
    return { body:join(F), roof:join(R), door:join(D), solid:B(L-.1,CH-.04,CW-.06) };
  }
  const G40 = conGeo(12.1), G20 = conGeo(5.95);
  let sd = 41; const rn = () => (sd = (sd*16807)%2147483647)/2147483647;
  let last = -1; const pickC = () => { let c; do c = Math.floor(rn()*cols.length*1.02)%cols.length; while(c === last); last = c; return cols[c]; };
  function bay(cx, heights, twenty){
    const n = heights.length, hatW = n*PZ+.3, y0 = DK+1.25, g = group(cx,0,0); g.name = 'cargo';
    add(box(12.6,1.0,hatW-.7,.08),hatch,cx,DK+.5,0); add(box(12.9,.26,hatW,.06),grey,cx,DK+1.12,0);
    for(const s of [1,-1]) for(let i=-4;i<=4;i++) add(box(.18,.9,.3),hatch,cx+i*1.5,DK+.45,s*(hatW/2-.28));
    heights.forEach((h,c) => {
      const z = (c-(n-1)/2)*PZ, nb = Math.min(heights[c-1]===undefined?0:heights[c-1], heights[c+1]===undefined?0:heights[c+1]);
      for(let t=0;t<h;t++){
        const seen = t >= nb, y = y0+t*PY, top = t === h-1;
        const parts = twenty(c,t) ? [[G20,-3.06,5.95],[G20,3.06,5.95]] : [[G40,0,12.1]];
        parts.forEach(([G,dx,L]) => {
          const m = pickC(); add(seen || top ? G.body : G.solid, m, dx, seen||top ? y : y+CH/2, z, g);
          if(top) add(G.roof, m, dx, y, z, g);
          if(dx >= 0) add(G.door, bars, dx, y, z, g);
          if((c === 0 || c === n-1) && rn() > .45) add(box(L*.36,.85,.06,.01), m === cols[3] ? cols[2] : plateM, dx+L*.16*(rn()>.5?1:-1), y+1.45, z+(c?1:-1)*(CW/2-.03), g);
        });
        // corner twist-locks between tiers on the outside stacks
        if(t && (c === 0 || c === n-1)) for(const i of [1,-1]) add(box(.24,.12,.24,0),steel,i*5.95,y-.03,z+(c?1:-1)*(CW/2-.12),g);
      }
    });
    // lashing frames at both ends of the bay
    for(const i of [1,-1]){
      const x = cx+i*6.5;
      for(let k=0;k<=n;k+=1){ const z = (k-n/2)*PZ; add(box(.16,4.6,.16,0),steel,x,DK+2.3,z*.985); }
      add(box(.5,.14,hatW-.1,0),grey,x,DK+4.6,0); add(box(.14,.14,hatW-.1,0),steel,x,DK+2.6,0);
     
    }
  }
  bay(-21.7,[4,5,5,4,5,4],(c,t)=>(c+t)%4===1);
  bay(-4.7,[3,4,4,4,3,4],(c,t)=>(c*2+t)%5===0);
  bay(8.5,[4,4,3,4,4,3],(c,t)=>(c+t*2)%4===2);
  bay(25.7,[2,3,3,3,2],(c,t)=>(c+t)%3===0);

  // ---- deck cranes ----
  function crane(cx, name, yaw, up){
    const py = 22.6;
    add(box(3.5,1.4,4.2,.12),yellow,cx,DK+.7,0); add(cyl(1.15,1.4,py-DK-1.4,14),yellow,cx,(py+DK+1.4)/2-.1,0); add(cyl(1.75,1.2,1.1,14),yellow,cx,py-.55,0);
    add(cyl(1.27,1.27,.5,14),T,cx,DK+7,0); add(cyl(1.27,1.27,.3,14),dark,cx,DK+2.2,0);
    for(const z of [.28,-.28]) rod([cx-1.55,DK+1.3,z],[cx-1.45,py-1,z],.05,steel); for(let i=0;i<20;i++) add(box(.07,.07,.56,0),steel,cx-1.54+i*.004,DK+2+i*.55,0);
    for(const y of [DK+3,DK+8,DK+12]) add(box(.5,.12,.6,0),steel,cx-1.35,y,0);
    const g = group(cx,py,0); g.name = name; g.rotation.y = yaw;
    add(cyl(1.9,1.9,.35,16),dark,0,.17,0,g);
    extrude([[-2.1,.3],[1.5,.3],[1.5,2.2],[.6,3.6],[-1.4,3.6],[-2.1,2.9]],2.9,yellow,0,g,.1);
    add(box(1.5,.12,2.3),T,-.4,3.72,0,g); add(box(.12,1.3,2.0),grey,-2.2,1.7,0,g); for(let i=0;i<4;i++) add(box(.1,.1,1.8,0),dark,-2.27,1.25+i*.3,0,g);
    // operator cab
    add(box(1.6,1.9,1.2,.1),white,1.0,1.7,2.0,g); add(box(.1,1.2,1.0),glass,1.82,1.85,2.0,g); add(box(1.2,1.0,.1),glass,1.0,1.95,2.61,g); add(box(1.9,.14,1.4),T,1.05,2.72,2.0,g);
    // A-frame head
    for(const s of [1,-1]){ rod([-.9,3.4,s*.9],[-.3,5.6,s*.5],.16,yellow,g,8); rod([.4,3.4,s*.9],[-.3,5.6,s*.5],.13,yellow,g,8); }
    rot(add(cyl(.32,.32,1.3,12),dark,-.3,5.6,0,g),Math.PI/2);
    // jib
    const j = group(1.3,1.0,0,g); j.name = 'jib_'+name.slice(-1); j.rotation.z = up; const L = 16.2;
    rot(add(cyl(.3,.3,2.7,10),steel,0,0,0,j),Math.PI/2);
    const zf = x => lerp(1.12,.42,x/L);
    for(const s of [1,-1]){ const m = add(box(Math.hypot(L,.7),.62,.3,.05),yellow,L/2,0,s*(zf(0)+zf(L))/2,j); m.rotation.y = s*Math.atan2(.7,L); }
    for(let i=1;i<9;i++){ const x = i*L/9; add(box(.2,.36,2*zf(x),.02),yellow,x,0,0,j); if(i<8){ const s = i%2?1:-1; rod([x,.05,s*zf(x)],[x+L/9,.05,-s*zf(x+L/9)],.08,yellow,j); } }
    add(box(2.0,.72,1.3,.06),T,L-.8,0,0,j); rot(add(cyl(.5,.5,.5,14),dark,L+.1,.15,0,j),Math.PI/2); add(box(.3,.3,.3),mats.red,L-.6,.5,0,j);
    // luffing wires, in slew-group space
    const c = Math.cos(up), n = Math.sin(up), tx = 1.3+(L-1.4)*c-.35*n, ty = 1+(L-1.4)*n+.35*c;
    for(const s of [.4,-.4]) rod([-.3,5.75,s],[tx,ty,s],.05,dark,g);
    // hook block
    const hx = 1.3+(L+.1)*c-.15*n+.5, hy = 1+(L+.1)*n+.15*c, h = group(hx,hy,0,g); h.name = 'hook_'+name.slice(-1);
    for(const s of [.17,-.17]) rod([0,.1,s],[0,-3.2,s],.045,dark,h);
    add(box(.7,1.0,.6,.08),yellow,0,-3.5,0,h); add(box(.74,.2,.64,.02),dark,0,-3.5,0,h); rod([0,-4,0],[0,-4.5,0],.1,steel,h); rot(add(new THREE.TorusGeometry(.32,.1,6,12,4.4),steel,0,-4.8,0,h),0,0,2.6);
  }
  crane(-13.2,'crane_1',0,.36); crane(17.1,'crane_2',0,.36);

  // ---- superstructure ----
  const winM = glass;
  add(box(11.4,2.7,14.4,.1),white,-34.9,DK+1.35,0); add(box(12.2,.25,15.8,.06),cream,-34.9,DK+2.75,0);
  const by = DK+2.8, dh = 2.65, nd = 5, bx0 = -38.6, bx1 = -30.2, bz = 5.9;
  for(let d=0;d<nd;d++){
    const y = by+d*dh; add(box(bx1-bx0,dh,bz*2,.06),white,(bx0+bx1)/2,y+dh/2,0);
    add(box(bx1-bx0+(d<nd-1?1.4:.3),.2,bz*2+.5,.04),d===nd-1?T:cream,(bx0+bx1)/2-(d<nd-1?.6:0),y+dh,0);
    for(let i=0;i<8;i++) add(box(.12,1.05,.85,.02),winM,bx1+.03,y+1.4,-4.9+i*1.4);
    for(const s of [1,-1]){ for(let i=0;i<5;i++) if(!(i===0 && d%2===0)) add(box(.85,1.05,.12,.02),winM,bx0+1.3+i*1.5,y+1.4,s*(bz+.03)); else add(box(.95,1.9,.14,.03),T,bx0+1.3,y+1.05,s*(bz+.03));
      add(box(.12,1.9,.9,.03),cream,bx0-.04,y+1.05,s*4.2); add(box(.12,.8,.8,.02),winM,bx0-.03,y+1.5,s*2.7);
      if(d<nd-1){ rail([[bx0-1.15,y+dh+.1,s*3.3],[bx0-1.15,y+dh+.1,s*(bz+.1)],[bx0-.1,y+dh+.1,s*(bz+.1)]],1,white,{r:.05,step:1.3}); }
      // outside stairs, zigzag on the aft face
      if(d<nd-1){ const a = d%2, z0 = s*(a?3.6:5.6), z1 = s*(a?5.6:3.6); for(const x of [bx0-.35,bx0-.95]) rod([x,y+.1,z0],[x,y+dh,z1],.07,steel); for(let i=1;i<8;i++) add(box(.6,.06,.24,0),steel,bx0-.65,y+.1+(dh-.1)*i/8,lerp(z0,z1,i/8)); }
    }
  }
  rail([[-29,DK+2.9,-7.7],[-29,DK+2.9,7.7]],1,white,{r:.05});
  // team stripe down the front of the tower
  for(const z of [-5.62,5.62]) add(box(.12,nd*dh-.5,.45,.02),T,bx1+.05,by+nd*dh/2,z);
  // bridge deck with full-width wings
  const wy = by+nd*dh+.1;
  add(box(6.2,.3,18.6,.06),cream,-33.2,wy+.1,0);
  const wh = group(-33.6,wy+.2,0); wh.name = 'bridge';
  frustum([[-3.9,-6],[3.1,-6],[3.1,6],[-3.9,6]],[[-3.9,-6],[3.1,-6],[3.1,6],[-3.9,6]],0,1.1,white,wh);
  frustum([[-3.8,-5.9],[3.0,-5.9],[3.0,5.9],[-3.8,5.9]],[[-3.8,-6.1],[3.7,-6.1],[3.7,6.1],[-3.8,6.1]],1.1,2.5,winM,wh);
  for(let i=0;i<=9;i++) rod([3.1,1.05,-5.9+i*11.8/9],[3.78,2.55,-6.1+i*12.2/9],.09,white,wh); for(const s of [1,-1]) for(let i=0;i<5;i++) rod([-3.7+i*1.65,1.05,s*5.95],[-3.7+i*1.75,2.55,s*6.15],.09,white,wh);
  add(box(8.4,.5,13,.1),white,-.1,2.72,0,wh); add(box(7.6,.14,12.2,.04),T,-.1,3.02,0,wh); add(box(.14,.35,11.9,.03),T,3.14,.55,0,wh);
  for(const s of [1,-1]){
    // wing: solid front bulwark, wind screen, rail, lamp, bracket below
    add(box(.18,1.2,3.1,.04),white,-30.2,wy+.8,s*7.65); add(box(6.0,1.2,.18,.04),white,-33.2,wy+.8,s*9.15); add(box(.2,.3,3.1,.03),T,-30.16,wy+1.3,s*7.65); add(box(6.1,.3,.2,.03),T,-33.2,wy+1.3,s*9.17);
    rail([[-36.1,wy+.2,s*6.1],[-36.1,wy+.2,s*9.1]],1.1,white,{r:.05,step:1.4});
    add(box(.6,.7,.35,.05),s>0?M(0x25a050):mats.red,-31.4,wy+1.6,s*9.15); add(cyl(.12,.18,1.0,8),steel,-32.4,wy+.7,s*8.5); add(box(.5,.35,.6),grey,-32.4,wy+1.3,s*8.5);
    for(const x of [-35,-31.6]) rod([x,wy,s*8.9],[x,wy-2.2,s*5.85],.15,white);
  }
  // roof kit: mast, radars, domes, aerials
  const ry = wy+3.2;
  frustum([[-35.6,-.9],[-34,-.9],[-34,.9],[-35.6,.9]],[[-35.1,-.35],[-34.4,-.35],[-34.4,.35],[-35.1,.35]],ry,ry+5.2,white);
  add(box(1.9,.16,2.6),grey,-34.2,ry+2.7,0); add(cyl(.22,.26,.6,8),grey,-33.6,ry+3,0); add(box(.4,.34,3.6,.05),white,-33.6,ry+3.4,0); add(box(.1,.16,3.5,0),mats.red,-33.38,ry+3.4,0);
  add(box(.16,.16,5,.02),white,-34.75,ry+4.4,0); for(const s of [2.4,1.2,-1.2,-2.4]) rod([-34.75,ry+4.4,s],[-34.75,ry+5.6+Math.abs(s)*.3,s],.045,dark); add(cyl(.18,.18,.4,8),mats.red,-34.75,ry+5.35,0);
  add(cyl(.2,.25,.5,8),grey,-32,ry+.2,-1.8); add(box(.3,.26,2.4,.04),white,-32,ry+.55,-1.8);
  for(const [x,z,r] of [[-36.3,4,.95],[-32.2,4.3,.6],[-36.3,-4,.7]]){ add(cyl(r*.5,r*.6,.6,10),grey,x,ry+.2,z); add(new THREE.SphereGeometry(r,12,9),white,x,ry+.4+r*.9,z); }
  rail([[-29.9,ry,-6],[-29.9,ry,6],[-37.4,ry,6],[-37.4,ry,-6],[-29.9,ry,-6]],.9,white,{r:.05,step:2.4});
  for(const z of [-3,0,3]) add(box(.4,.45,.6,.05),bars,-29.95,ry+.05,z);
  // funnel and casing
  add(box(3.3,3.1,7,.1),white,-41.7,DK+1.5,0);
  const fT = 26.6, fs = (x0,x1,z) => [[x0,-z+.6],[x0+.6,-z],[x1-.6,-z],[x1,-z+.6],[x1,z-.6],[x1-.6,z],[x0+.6,z],[x0,z-.6]];
  frustum(fs(-43.3,-40.05,2.5),fs(-43.2,-40.3,2.2),DK+3,fT,T); frustum(fs(-43.27,-40.3,2.32),fs(-43.27,-40.32,2.3),21.4,23.2,white); frustum(fs(-43.3,-40.2,2.32),fs(-43.3,-40.2,2.32),fT-1.4,fT+.15,dark);
  for(const z of [-1.2,-.4,.4,1.2]) add(cyl(.28,.28,1.6,10),steel,-41.8+(Math.abs(z)<1?.5:-.3),fT+.7,z);
  for(const s of [1,-1]) for(let i=0;i<5;i++) add(box(1.6,.14,.12,0),dark,-41.7,16+i*.4,s*2.42);
  for(const y of [14.6,19.9]) add(box(2.6,.25,1.2),white,-39.5,y,0);
  // lifeboats on davits
  for(const s of [1,-1]){
    const g = group(-34.6,by+1.75,s*7.35); g.name = 'lifeboat';
    const b = add(new THREE.SphereGeometry(1,12,8),orange,0,0,0,g); b.scale.set(3.5,1.05,1.15); add(box(4,.8,1.5,.15),orange,-.3,.85,0,g); add(box(4.1,.3,1.54,.03),winM,-.3,.92,0,g); add(box(6.2,.16,2.2,.04),white,0,.05,0,g); add(box(1.2,.5,1.0,.08),orange,-1.4,1.4,0,g);
    for(const x of [-2.3,2.3]){ add(box(.3,.9,1.5),steel,x,-1.35,-s*.1,g); rod([x,-1.7,-s*.95],[x,2.2,-s*1.15],.13,white,g); rod([x,2.2,-s*1.15],[x,2.5,s*.1],.13,white,g); rod([x,2.5,0],[x,.5,0],.05,dark,g); }
    add(new THREE.TorusGeometry(.42,.13,6,14),orange,-30.6,DK+1.7,s*7.27);
    for(const x of [-39,-36.5,-33.5]) rot(add(cyl(.36,.36,.14,12),winM,x,DK+1.6,s*7.22),Math.PI/2); add(box(1,2,.14,.03),T,-32.2,DK+1.2,s*7.22);
  }
  for(let i=0;i<8;i++) add(box(.12,.9,.9,.02),winM,-29.17,DK+1.55,-5.6+i*1.6);

  // ---- mooring gear ----
  function winch(x,y,z,k=1){ add(box(1.5*k,.3,2.4*k),steel,x,y+.15,z); rot(add(cyl(.5*k,.5*k,1.3*k,12),rope,x,y+.75*k,z),Math.PI/2); for(const s of [.75,-.75]) rot(add(cyl(.72*k,.72*k,.14,12),T,x,y+.75*k,z+s*k),Math.PI/2); add(box(.8*k,.9*k,.5*k),grey,x,y+.6*k,z+1.1*k); }
  const bitt = (x,y,z) => { add(box(1.3,.18,.6,.02),dark,x,y+.09,z); for(const s of [.38,-.38]){ add(cyl(.2,.2,.8,8),dark,x+s,y+.5,z); add(cyl(.27,.27,.12,8),dark,x+s,y+.9,z); } };
  for(const s of [1,-1]){ winch(-41.8,DK,s*5.2,.9); bitt(-42.6,DK,s*6.6); bitt(-28.9+.2,DK,s*7.9); bitt(34.6,FC,s*5.6); bitt(39.4,FC,s*3.2);
    winch(37.2,FC,s*2.3,1.15); add(cyl(.42,.5,.5,10),steel,39.2,FC+.25,s*1.5); for(let i=0;i<5;i++) rot(add(new THREE.TorusGeometry(.17,.06,5,8),dark,38.1+i*.24,FC+.62-i*.05,s*1.5),i%2?Math.PI/2:0,0,0);
    add(cyl(.32,.32,1.1,10),white,35,FC+.5,s*3.6); const c = add(cyl(.42,.42,.5,10),white,35.12,FC+1.15,s*3.6); c.rotation.z = Math.PI/2; }
  // breakwater, fore mast, forecastle ladder front
  for(const s of [1,-1]){ const m = add(box(.25,1.9,6.2,.05),T,34.4,FC+.9,s*2.95); m.rotation.y = s*.12; add(box(.12,.9,.12,0),white,34.15,FC+.5,s*3); }
  add(box(.2,2.6,2*hw(33.6,DK)-.5,.04),white,33.62,DK+1.25,0); for(const z of [-4,4]){ add(box(.12,1.9,.95,.03),T,33.5,DK+1.05,z); }
  for(const z of [1,1.6]) rod([33.35,DK,z],[33.35,FC+1,z],.05,steel); for(let i=0;i<6;i++) add(box(.06,.06,.6,0),steel,33.35,DK+.4+i*.42,1.3);
  add(cyl(.22,.36,7.6,10),white,36,FC+3.8,0); add(box(.9,.14,1.4),grey,36.2,FC+5.4,0); add(box(.14,.14,2.6,.02),white,36,FC+6.4,0); for(const z of [-1.1,1.1]) add(box(.45,.35,.45),bars,36.1,FC+6.1,z); add(cyl(.16,.16,.35,8),bars,36,FC+7.7,0);
  for(const s of [1,-1]) rod([36,FC+6.6,0],[34.7,FC,s*4.4],.05,dark);
  rod([44,FC,0],[44.4,FC+3.2,0],.08,white);
  add(box(1.6,.5,1.6,.06),hatch,41,FC+.25,0);
}});
