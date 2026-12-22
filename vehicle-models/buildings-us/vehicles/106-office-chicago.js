registerVehicle({ id:'office-chicago', name:'Chicago Block Office', nation:'United States', role:'Large office: early-1900s brick and terracotta block', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats, team} = K;
  // ---- materials
  const brick = paint(0x96543a), brickD = paint(0x7a412d), tc = paint(0xeddfc2), tc2 = paint(0xd2c09c), copper = paint(0x74ab95), copperD = paint(0x578a77),
        gravel = paint(0xa7a196), path = paint(0x7f7b73), glazed = paint(0xf3f1e9), iron = paint(0x33393b), wood = paint(0x9a6a42), woodD = paint(0x6f4a2d),
        unit = paint(0xcfd1cc), pad = paint(0xc3bba9), padLine = paint(0x9f9888), bronze = paint(0x6d5230),
        glass = M(0x1d4152,{roughness:.4}), glass2 = M(0x39687a,{roughness:.35}), blind = M(0xb9b394,{roughness:.7}), lit = M(0xe9cf8e,{roughness:.6}), sky = M(0x86c3cd,{roughness:.3});
  let sd = 5; const rnd = () => (sd = sd*16807%2147483647)/2147483647;
  const gc = {}, key = a => a.map(v=>v.toFixed(3)).join();
  const B = (w,h,d,b=0) => gc[key([w,h,d,b])] || (gc[key([w,h,d,b])] = box(w,h,d,b));
  const put = (p,m,w,h,d,x,y,z,b) => add(B(w,h,d,b), m, x,y,z, p);
  const C = (a,b,h,s=12) => gc['c'+key([a,b,h,s])] || (gc['c'+key([a,b,h,s])] = cyl(a,b,h,s));
  const face = (x,z,ry,y=0) => { const g = group(x,y,z); g.rotation.y = ry; return g; };
  const U = undefined;
  // half-round arch ring and its glass, both facing +z, springing at y=0
  const arch = (ro,ri,d) => { const s = new THREE.Shape(); s.absarc(0,0,ro,0,Math.PI,false); if(ri){ s.lineTo(-ri,0); s.absarc(0,0,ri,Math.PI,0,true); }
    return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}); };

  // ---- levels
  const H = 15.5, WL = 6, BT = 9, F = 3.6, NS = 6, AT = BT+NS*F, R = 34.6;     // glass plane, half light well, base top, attic floor 30.6, roof
  put(U, pad, 36,.3,36, 0,.15,0,.05);
  for(let i=-5;i<=5;i++) for(const s of [-1,1]) { put(U, padLine, 1.4,.04,.08, s*17.2,.31,i*3.2); put(U, padLine, .08,.04,1.4, i*3.2,.31,s*17.2); }

  // ---- body: base + ring round the light well
  const T = H-WL;
  put(U, glass, 2*H,BT-.3,2*H, 0,(BT+.3)/2,0);
  for(const s of [-1,1]){ put(U, glass, 2*H,R-BT,T, 0,(R+BT)/2,s*(WL+T/2)); put(U, glass, T,R-BT,2*WL, s*(WL+T/2),(R+BT)/2,0); }

  // ---- facades
  const bays = 5, cp = 2.4, span = 2*(16.1-cp), bw = span/bays, pw = 1.15, ow = bw-pw;
  const aRing = arch(.74,.52,.32), aGlass = arch(.53,0,.06);
  const orielPts = (w,d,o=0) => [[-w/2-o,0],[w/2+o,0],[w/2-.95+o*.5,d+o],[-w/2+.95-o*.5,d+o]].map(([x,z])=>[x,z]);
  function facade(g, kind){
    const front = kind==='front', rear = kind==='rear';
    // shaft piers
    for(let i=1;i<bays;i++){ const x=-span/2+bw*i;
      put(g, brick, pw,AT-BT,.55, x,(AT+BT)/2,.275); put(g, tc, pw+.24,.55,.72, x,AT-.5,.36,.03); put(g, tc, pw+.16,.7,.68, x,BT+.35,.34,.03);
      put(g, brickD, .3,AT-BT-2.4,.1, x,(AT+BT)/2,.59); }
    for(const s of [-1,1]){ put(g, brick, .66,R-BT,.5, s*(span/2-.3),(R+BT)/2,.25); put(g, tc, .66,BT-.3,.62, s*(span/2-.3),(BT+.3)/2,.31); }
    for(let b=0;b<bays;b++){
      const x = -span/2+bw*(b+.5), oriel = !rear && (b===1||b===3);
      if(oriel){
        const o = group(x,0,.04,g);
        plate(orielPts(ow,1.35), BT+.4, AT-.1, glass, o, 0);
        for(let f=0;f<=NS;f++) { const y=BT+f*F; plate(orielPts(ow,1.35,.1), f?y-.55:y+.05, f===NS?y-.05:y+.65, tc, o, .03);
          if(f<NS){ put(o, tc2, 1.7,.5,.08, 0,y+.3-(f?.24:0),1.47); 
            put(o, tc, 2.3,.09,.12, 0,y+2.3,1.38);
            for(const s of [-1,1]) { const m = put(o, tc, .1,.1,1.55, s*(ow/2-.47),y+1.85,.7); m.rotation.y = -s*.61; }
            if(rnd()<.7) put(o, rnd()<.18?lit:blind, 2.1,.5+rnd()*.9,.05, 0,y+2.35,1.365); } }
        for(const s of [-1,1]) { put(o, tc, .26,AT-BT-.5,.26, s*(ow/2-.95),(AT+BT)/2,1.3); put(o, tc, .2,AT-BT-.5,.3, s*(ow/2-.02),(AT+BT)/2,.14); put(o, tc, .1,AT-BT-.5,.1, s*.38,(AT+BT)/2,1.38); }
        // tapered foot and little copper roof
        const foot = new THREE.CylinderGeometry(1.75,.5,1.0,4,1); foot.rotateY(Math.PI/4); foot.scale(1.55,1,.95); add(foot, tc, 0,BT-.35,.15, o);
        plate(orielPts(ow,1.35,.22), AT-.05, AT+.25, copper, o, .03);
      } else for(let f=0;f<NS;f++){
        const y = BT+f*F, wy = y+1.0, wh = F-1.35;
        put(g, brick, ow,1.0,.36, x,y+.5,.18); put(g, brick, ow,.35,.36, x,y+F-.175,.18);
        put(g, tc, ow,.2,.52, x,wy,.26,.02);                                       // sill
        put(g, tc2, ow-1.2,.42,.07, x,y+.45,.39);                                  // ornamental panel
        put(g, tc, ow,.2,.44, x,y+F-.4,.22);                                       // lintel
        for(const s of [-1,1]){ put(g, tc, .24,wh,.3, x+s*1.05,wy+wh/2,.15); put(g, tc, .82,.1,.14, x+s*1.62,wy+wh*.5,.07); }
        put(g, tc, 1.9,.08,.12, x,wy+wh*.74,.06);
        if(rnd()<.75){ const h=.4+rnd()*1.1; put(g, rnd()<.16?lit:blind, 1.84,h,.06, x,y+F-.5-h/2,.03); }
        
      }
      // attic: three small arched windows per bay
      put(g, tc, bw,.45,.6, x,AT+.12+(oriel?.18:0),.3); put(g, brick, bw,.62,.4, x,R-.75,.2); put(g, brick, bw,R-AT,.06, x,(R+AT)/2,0);
      for(const s of [-1,0,1]){ const ax=x+s*1.48;
        put(g, glass2, 1.04,1.5,.05, ax,AT+1.2,.03); add(aGlass, glass2, ax,AT+1.95,.0, g); add(aRing, tc, ax,AT+1.95,.08, g);
        put(g, tc, .08,1.9,.12, ax,AT+1.4,.06); }
      for(const s of [-1.5,-.5,.5,1.5]) { put(g, tc, .4,1.65,.42, x+s*1.48,AT+1.15,.21); }
      // base: storefront and mezzanine
      if(front && b===2) continue;
      put(g, tc, ow,.65,.42, x,.62,.21); put(g, tc2, ow,.3,.5, x,1.0,.25);
      for(const s of [-1,1]) { put(g, bronze, .14,3.3,.2, x+s*1.05,2.7,.1); put(g, tc, .26,2.0,.32, x+s*1.05,7.0,.16); put(g, tc, .8,.1,.14, x+s*1.62,7.0,.07); }
      put(g, bronze, ow,.14,.22, x,3.35,.11); 
      for(let k=0;k<5;k++) put(g, bronze, .07,.75,.12, x-1.7+k*.85,3.85,.06);
      put(g, sky, ow-.1,.75,.05, x,3.85,.025);
      put(g, tc, ow,.35,.55, x,6.0,.28); put(g, tc, ow,.5,.42, x,8.15,.21);
      if(rnd()<.7) put(g, blind, 1.8,.7,.06, x,7.5,.03);
      // sloping awning
      if(!rear){ const a = put(g, b%2?tc:copperD, ow-.2,.1,1.35, x,3.55,.72); a.rotation.x = .5; put(g, b%2?tc2:copper, ow-.2,.32,.07, x,3.12,1.28); }
      else if(b!==2){ put(g, iron, 1.6,2.5,.12, x,1.55,.46); put(g, unit, 1.9,.12,.8, x,2.95,.45); }
    }
    // base piers with rusticated joints
    for(let i=1;i<bays;i++){ const x=-span/2+bw*i; put(g, tc, pw,BT-.3,.7, x,(BT+.3)/2,.35);
      for(let k=0;k<4;k++) put(g, tc2, pw+.1,.1,.8, x,1.1+k*1.0,.36); put(g, mats.lamp, .3,.55,.3, x,4.0,.85); put(g, iron, .36,.1,.4, x,4.33,.82); }
    // blue sign band and base cornice
    put(g, team, span+.3,.95,.86, 0,5.2,.43,.03); put(g, tc, span+.3,.16,1.02, 0,5.75,.51); put(g, tc, span+.3,.16,1.02, 0,4.66,.51);
    put(g, tc, span+.4,.35,1.1, 0,8.6,.55,.04); put(g, tc2, span+.4,.18,.86, 0,8.33,.43);
  }
  const fF = face(H,0,Math.PI/2), fR = face(-H,0,-Math.PI/2), fA = face(0,H,0), fB = face(0,-H,Math.PI);
  facade(fF,'front'); facade(fR,'rear'); facade(fA,'side'); facade(fB,'side');

  // ---- corner piers with terracotta quoins
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const c = 16.2-cp/2, x=sx*c, z=sz*c;
    put(U, tc, cp+.2,BT-.3,cp+.2, x,(BT+.3)/2,z,.05); put(U, brick, cp,R-BT,cp, x,(R+BT)/2,z,.05);
    put(U, team, cp+.45,.95,cp+.45, x,5.2,z,.03); put(U, tc, cp+.7,.35,cp+.7, x,8.6,z,.04); put(U, tc, cp+.5,.16,cp+.5, x,5.75,z); put(U, tc, cp+.5,.16,cp+.5, x,4.66,z);
    for(let k=0;k<4;k++) put(U, tc2, cp+.3,.1,cp+.3, x,1.1+k*1.0,z);
    for(let k=0;k<12;k++) put(U, tc, k%2?1.5:.95,.8,k%2?1.5:.95, sx*(16.32-(k%2?.75:.475)),BT+.9+k*1.8,sz*(16.32-(k%2?.75:.475)),.03);
    put(U, tc, cp+.4,.45,cp+.4, x,AT+.12,z,.03); put(U, tc, cp+.2,1.5,cp+.2, x,AT+1.7,z,.03); put(U, tc2, 1.1,1.0,cp+.34, x,AT+1.7,z); put(U, tc2, cp+.34,1.0,1.1, x,AT+1.7,z);
  }

  // ---- huge overhanging cornice
  const ring = (m,o,i,y0,y1,b=.03) => { const w=o-i, c=(o+i)/2; for(const s of [-1,1]){ put(U, m, 2*o,y1-y0,w, 0,(y0+y1)/2,s*c,b); put(U, m, w,y1-y0,2*i, s*c,(y0+y1)/2,0,b); } };
  ring(tc, 16.45,15.3, R-.5,R+.1); ring(tc2, 16.7,15.3, R+.1,R+.35); ring(brick, 16.1,15.3, R+.3,R+1.05,0); ring(tc, 17.6,15.3, R+1.0,R+1.3); ring(team, 17.95,15.3, R+1.3,R+1.85); ring(tc, 18,15.25, R+1.85,R+2.05);
  // sloped copper top
  for(let k=0;k<4;k++){ const g = face(0,0,k*Math.PI/2); const o=17.85,i=15.6,y0=R+2.05,y1=R+2.75;
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([-o,y0,o, o,y0,o, i,y1,i, -o,y0,o, i,y1,i, -i,y1,i, -i,y1,i, i,y1,i, i,y0,i, -i,y1,i, i,y0,i, -i,y0,i],3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0).map((v,j)=>j%5),2)); G.computeVertexNormals(); add(G, copper, 0,0,0, g);
    const tl = Math.atan2(y1-y0,o-i), sl = Math.hypot(o-i,y1-y0);
    for(let j=0;j<=20;j++){ const m = put(g, copperD, .1,.12,sl-.1, -15.4+j*1.54,(y0+y1)/2+.03,(o+i)/2); m.rotation.x = tl; }
    put(g, copperD, 2*i+.3,.18,.36, 0,y1,i-.1,.03);
    for(let j=0;j<=22;j++) put(g, tc, .5,.68,1.15, -16.4+j*32.8/22,R+.68,16.85,.03);          // brackets
    for(let j=0;j<=16;j++) put(g, copper, .5,.42,.2, -17+j*34/16,R+2.2,17.72,.04);              // crest tiles
  }
  for(const sx of [-1,1]) for(const sz of [-1,1]){ put(U, copper, 1.0,.8,1.0, sx*17.2,R+2.4,sz*17.2,.05); add(C(.05,.55,.6,4), copperD, sx*17.2,R+3.05,sz*17.2).rotation.y=Math.PI/4; }

  // ---- roof deck and light well
  const y = R+.12;
  for(const s of [-1,1]){ put(U, gravel, 31,.12,T-.1, 0,R+.06,s*(WL+T/2)); put(U, gravel, T-.1,.12,2*WL, s*(WL+T/2),R+.06,0); }
  for(let k=0;k<4;k++){ const w = face(0,0,k*Math.PI/2), z=-WL;         // each wall faces the middle of the well
    for(let f=0;f<7;f++){ const y0=BT+f*F, h=f===6?R-y0:F;
      put(w, glazed, 2*WL,1.3,.34, 0,y0+.65,z+.17); put(w, glazed, 2*WL,h-3.0,.34, 0,y0+3.0+(h-3)/2,z+.17);
      for(let i=0;i<=4;i++) put(w, glazed, .95,1.75,.34, -WL+.3+i*(2*WL-.6)/4,y0+2.15,z+.17);
      for(let i=0;i<4;i++) put(w, tc2, 1.95,.1,.5, -4.28+i*2.85,y0+1.33,z+.25), put(w, glazed, .1,1.7,.12, -4.28+i*2.85,y0+2.15,z+.06); }
    put(w, tc, 2*WL+1.0,1.1,.5, 0,R+.55,z-.25,.03); put(w, copper, 2*WL+1.3,.2,.8, 0,R+1.18,z-.25,.03);
    put(w, iron, 12.6,.06,.06, 0,R+1.85,z-.4); for(let i=0;i<=8;i++) put(w, iron, .07,.7,.07, -6.2+i*1.55,R+1.55,z-.4);
  }
  // glass roof over the lobby at the bottom of the well
  { const p = new THREE.CylinderGeometry(.01,8.1,2.4,4,1); p.rotateY(Math.PI/4); add(p, sky, 0,BT+1.2,0); put(U, glazed, 11.6,.4,11.6, 0,BT+.15,0);
    for(let i=0;i<4;i++) for(const o of [-3,0,3]){ const g = face(0,0,i*Math.PI/2), l = (5.7-Math.abs(o))*1.08; const m = put(g, glazed, .12,.12,l, o,BT+1.2-Math.abs(o)*.21+.05,(5.7+Math.abs(o))/2); m.rotation.x=.397; } }

  // ---- water tank on legs
  { const tx=-10.6, tz=-10.6, ly=y+2.7, r=3.1, th=4.0;
    for(const sx of [-1,1]) for(const sz of [-1,1]){ put(U, iron, .3,2.7,.3, tx+sx*1.7,y+1.35,tz+sz*1.7); put(U, path, .8,.2,.8, tx+sx*1.7,y+.1,tz+sz*1.7); }
    for(const s of [-1,1]) for(const d of [-1,1]){ let m = put(U, iron, 4.1,.12,.12, tx,y+1.35,tz+s*1.7); m.rotation.z=d*.6; m = put(U, iron, .12,.12,4.1, tx+s*1.7,y+1.35,tz); m.rotation.x=d*.6; }
    for(let i=-2;i<=2;i++) put(U, woodD, 5.6,.26,.3, tx,ly,tz+i*1.05); put(U, iron, .3,.24,5, tx-1.7,ly-.22,tz); put(U, iron, .3,.24,5, tx+1.7,ly-.22,tz);
    add(C(r,r+.05,th,24), wood, tx,ly+.1+th/2,tz);
    for(let i=0;i<24;i++){ const a=i/24*Math.PI*2; const m = put(U, woodD, .07,th,.1, tx+Math.sin(a)*(r+.0),ly+.1+th/2,tz+Math.cos(a)*(r+.0)); m.rotation.y=a; }
    for(const h of [.4,.95,3.6]) add(C(r+.1,r+.1,.1,24), iron, tx,ly+h,tz);
    add(C(r+.13,r+.13,1.3,24), team, tx,ly+2.3,tz);
    add(C(.12,r+.45,1.7,24), copperD, tx,ly+.1+th+.85,tz); add(C(.2,.25,.4,8), iron, tx,ly+th+1.95,tz);
    add(C(.2,.2,2.8,8), iron, tx,y+1.35,tz);
    for(const s of [-.25,.25]) put(U, iron, .07,6.6,.07, tx+r+.32,y+3.3,tz+s); for(let i=0;i<16;i++) put(U, iron, .05,.05,.5, tx+r+.32,y+.3+i*.4,tz); for(const h of [3.6,6.2]) put(U, iron, .4,.06,.5, tx+r+.12,y+h,tz); }

  // ---- roof houses: lift machine room, stair head, chimney
  function house(x,z,w,d,h){
    put(U, brick, w,h,d, x,y+h/2,z); put(U, tc, w+.4,.35,d+.4, x,y+h+.1,z,.03); put(U, copper, w+.1,.3,d+.1, x,y+h+.35,z,.04); put(U, tc, w+.12,.25,d+.12, x,y+.5,z);
    for(const s of [-1,1]) for(let i=0;i<2;i++){ const q=(i-.5)*w*.5; put(U, tc, 1.35,1.5,.12, x+q,y+h*.56,z+s*(d/2+.04)); put(U, glass2, 1.05,1.2,.12, x+q,y+h*.56,z+s*(d/2+.08)); put(U, tc, .08,1.2,.12, x+q,y+h*.56,z+s*(d/2+.12)); }
    for(const s of [-1,1]){ put(U, tc, .12,2.3,1.3, x+s*(w/2+.04),y+1.15,z); put(U, copperD, .12,2.1,1.0, x+s*(w/2+.09),y+1.05,z); }
  }
  house(-10.7, 9.6, 6.6,5.4,3.9); house(9.2,-10.7, 6.0,4.8,3.2);
  put(U, brickD, 1.9,5.6,1.9, -13.3,y+2.8,0,.04); put(U, tc, 2.3,.4,2.3, -13.3,y+5.5,0,.04); for(const s of [-.45,.45]) add(C(.28,.34,.8,10), brick, -13.3,y+6.0,s);
  // hipped skylights along the +Z side, units, vents, walkways
  for(let i=0;i<4;i++){ const x=-4.6+i*3.6, z=10.9; put(U, tc, 2.6,.6,4.2, x,y+.3,z,.03);
    const s = new THREE.Shape([[-1.2,0],[1.2,0],[0,1.0]].map(p=>new THREE.Vector2(...p))); const g = gc.sk||(gc.sk=new THREE.ExtrudeGeometry(s,{depth:3.9,bevelEnabled:false}).translate(0,0,-1.95)); add(g, sky, x,y+.6,z);
    for(let k=0;k<5;k++) for(const q of [-1,1]){ const m = put(U, tc, 1.6,.08,.1, x+q*.6,y+1.12,z-1.9+k*.95); m.rotation.z = -q*.695; } put(U, copperD, .22,.16,4.0, x,y+1.62,z); }
  for(let i=0;i<3;i++){ const z=-1.5+i*3.4-1.8; put(U, unit, 2.0,1.4,2.2, 10.2,y+.75,z,.05); add(C(.72,.72,.12,16), mats.dark, 10.2,y+1.48,z); put(U, unit, 1.4,.06,.12, 10.2,y+1.56,z); put(U, unit, .12,.06,1.4, 10.2,y+1.56,z); for(let k=0;k<5;k++) put(U, path, .07,.09,1.8, 11.22,y+.4+k*.2,z); }
  for(let i=0;i<6;i++){ add(C(.14,.14,.9,8), iron, -5+i*2.1,y+.45,-13.9); add(C(.27,.27,.14,8), iron, -5+i*2.1,y+.95,-13.9); }
  for(let i=0;i<14;i++){ put(U, path, 1.0,.06,1.1, -7.4+i*1.1,y+.03,7.5); put(U, path, 1.1,.06,1.0, 7.6,y+.03,-7.4+i*1.05); }
  for(let i=0;i<4;i++) { put(U, copperD, 1.0,.7,1.0, -4+i*2.3,y+.35,-10,.04); add(C(.5,.42,.4,10), unit, -4+i*2.3,y+.85,-10); }

  // ---- roof sign: OFFICES in block strokes on a steel frame
  { const g = face(14.1,0,Math.PI/2,R+.1), w=1.75, h=2.7, t=.42, by=2.75, S = {O:'abcdef',F:'aefg',I:'i',C:'adef',E:'adefg',S:'afgcd'};
    [...'OFFICES'].forEach((ch,i)=>{ const x=(i-3)*2.45; for(const q of S[ch]){
      const [sw,sh,sx,sy] = {a:[w,t,0,h-t/2],d:[w,t,0,t/2],g:[w-.1,t,0,h/2],b:[t,h/2,w/2-t/2,h*.75],c:[t,h/2,w/2-t/2,h*.25],e:[t,h/2,-w/2+t/2,h*.25],f:[t,h/2,-w/2+t/2,h*.75],i:[t+.1,h,0,h/2]}[q];
      put(g, mats.lamp, sw,sh,.35, x+sx,by+sy,.2); } 
      put(g, iron, .14,by+h,.14, x,(by+h)/2,-.1); const m = put(g, iron, .1,4.4,.1, x,2.1,-.95); m.rotation.x=.42; });
    put(g, copperD, 17.4,h+.8,.2, 0,by+h/2,-.08); for(const yy of [-.4,h+.4]) put(g, tc, 17.7,.18,.34, 0,by+yy,-.06); for(const s of [-1,1]) put(g, tc, .18,h+.9,.34, s*8.76,by+h/2,-.06); for(let i=-3;i<4;i++) put(g, iron, .12,h+.6,.12, i*2.45,by+h/2,-.23); }

  // ---- street entrance: two-storey terracotta arch and hung canopy
  { const g = fF; for(const s of [-1,1]){ put(g, tc, 1.1,6.1,1.35, s*2.35,3.3,.67,.04); for(let k=0;k<5;k++) put(g, tc2, 1.2,.1,1.45, s*2.35,1.1+k*1.05,.68); }
    add(arch(2.9,1.8,1.35), tc, 0,6.1,0, g); add(arch(2.35,2.15,1.45), tc2, 0,6.1,0, g); add(arch(1.82,0,.1), glass2, 0,6.1,0, g); put(g, tc2, .7,1.2,1.6, 0,8.4,.8,.05);
    for(const a of [-1.05,-.52,0,.52,1.05]){ const m = put(g, bronze, .09,1.8,.14, Math.sin(a)*-.9,6.1+Math.cos(a)*.9,.14); m.rotation.z=a; }
    put(g, bronze, 3.6,.25,.3, 0,6.05,.15); put(g, bronze, 3.6,.2,.3, 0,3.4,.15); for(let i=0;i<=4;i++) put(g, bronze, .12,5.7,.2, -1.76+i*.88,3.2,.1);
    for(let i=0;i<4;i++){ put(g, sky, .7,2.1,.05, -1.32+i*.88,5.0-.35,.03); put(g, wood, .74,2.8,.12, -1.32+i*.88,1.75,.08); put(g, glass2, .48,1.7,.06, -1.32+i*.88,2.05,.15); put(g, mats.lamp, .06,.5,.1, -1.32+i*.88+(i%2?-.28:.28),1.6,.18); }
    put(g, team, 5.2,.5,2.2, 0,3.95,1.35,.04); put(g, tc, 5.35,.12,2.26, 0,4.26,1.35); put(g, bronze, 5.3,.12,2.24, 0,3.68,1.35);
    for(const s of [-1,1]){ const m = put(g, iron, .09,.09,2.35, s*2.3,5.2,1.35); m.rotation.x=.93; } }

  // ---- iron fire escape on the rear
  { const g = fR, x0=0; for(let f=0;f<NS+0;f++){ const yy=BT+f*F+.95;
      put(g, iron, 4.6,.1,1.2, x0,yy,1.05); for(const s of [-1,1]) put(g, iron, .1,.1,1.5, x0+s*2.1,yy-.12,.8);
      for(const h of [.5,1.0]) put(g, iron, 4.6,.06,.06, x0,yy+h,1.62); for(let i=0;i<=6;i++) put(g, iron, .05,1.0,.05, x0-2.28+i*.76,yy+.5,1.62);
      for(const s of [-1,1]) put(g, iron, .06,.06,1.1, x0+s*2.28,yy+1.0,1.07);
      if(f<NS-1) for(const q of [.75,1.35]){ const m = put(g, iron, .1,4.75,.14, x0,yy+F/2,q); m.rotation.z=(f%2?1:-1)*.71; }
      if(f<NS-1) for(let k=1;k<11;k++) put(g, iron, .3,.05,.6, x0+(f%2?-1:1)*(k/11-.5)*3.1,yy+k*F/11,1.05); }
    put(g, iron, 1.5,2.6,.14, 0,1.6,.46); put(g, unit, 1.9,.12,1.0, 0,3.05,.5); }
}});
