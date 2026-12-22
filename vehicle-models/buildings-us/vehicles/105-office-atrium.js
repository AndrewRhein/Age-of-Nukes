registerVehicle({ id:'office-atrium', name:'Atrium Office', nation:'United States', role:'Large office: twin slabs joined by a sloping glass atrium', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats, team} = K;
  // ---- materials
  const stone = paint(0xe6dfd0), stone2 = paint(0xcfc6b4), bronze = paint(0x8a5a34), white = paint(0xf2f1ec),
        deck = paint(0x565d61), paver = paint(0xb9b4a6), wood = paint(0xa97c4f), louv = paint(0x8f979b), louvD = paint(0x5d666b),
        unit = paint(0xd6d8d4), pad = paint(0xc3bba9), padLine = paint(0x9f9888),
        gCore = M(0x1c4254,{roughness:.4}), gBlind = M(0x6d8f9b,{roughness:.4}), gLit = M(0xe9cf8e,{roughness:.5}),
        aq = [0x7cc4d2, 0x93d3dd, 0x69b2c4, 0xa9e0e6].map(c => M(c,{roughness:.25})), aqCore = M(0x3f8799,{roughness:.3});
  let sd = 11; const rnd = () => (sd = sd*16807%2147483647)/2147483647;
  const gc = {}; const B = (w,h,d,b=0) => gc[[w,h,d,b].map(v=>v.toFixed(3))] || (gc[[w,h,d,b].map(v=>v.toFixed(3))] = box(w,h,d,b));
  const put = (p,m,w,h,d,x,y,z,b) => add(B(w,h,d,b), m, x,y,z, p);

  // ---- levels
  const G = 5, F = 3.8, N = 9, R = G + (N-1)*F;              // roof deck 35.4
  const W = 7, D = 10.1, X0 = -17, X1 = 8, XF = 17;          // half atrium, slab depth, slab back/front, street front
  const S0 = [XF, 5.2], S1 = [-7, 39.4];                     // glass slope, bottom and top
  const slopeY = x => S0[1] + (S0[0]-x)*(S1[1]-S0[1])/(S0[0]-S1[0]);
  const lvl = i => i ? G + (i-1)*F : .3;

  // ---- pad
  put(null||undefined, pad, 36,.3,36, 0,.15,0,.05);
  for(let i=-5;i<=5;i++) put(undefined, padLine, .9,.04,.08, 17.5,.31,i*3.2);

  // ---- a window wall in a local frame: x along, y up, z outward. keep(x,y) drops hidden bays
  function wall(p, L, bays, from, to, keep){
    const bw = L/bays, k = keep || (() => true);
    for(let f=from; f<to; f++){
      const y = lvl(f), h = (f ? F : G-.3), top = y+h, wh = h-1.15, wy = y+.15+wh/2;
      if(!keep) put(p, stone, L,1.0,.42, 0, top-.5,.21);
      for(let b=0;b<bays;b++){
        const x = -L/2+bw*(b+.5); if(!k(x,top)) continue;
        if(keep) put(p, stone, bw,1.0,.42, x, top-.5,.21);
        const r = rnd(), dh = r<.3 ? 0 : wh*(.18+.3*rnd());
        if(dh) put(p, r>.92?gLit:gBlind, bw-.3, r>.92?wh-.1:dh, .08, x, r>.92?wy:top-1.0-dh/2, .04);
        put(p, white, bw,.14,.26, x, y+.07,.13);                     // sill
        put(p, white, .09,wh,.18, x, wy,.09);                        // mullion
        put(p, bronze, bw-.36,.08,.62, x, top-1.05,.31);             // sunshade blade
      }
    }
  }
  const fins = (p, L, bays, y0, y1, y0f) => { for(let b=0;b<=bays;b++){ const x=-L/2+L/bays*b, a=y0f?Math.max(y0,y0f(x)):y0; if(y1-a>1) put(p, bronze, .3,y1-a,.72, x,(a+y1)/2,.36); } };
  const face = (x,z,ry) => { const g = group(x,0,z); g.rotation.y = ry; return g; };

  // ---- twin slabs
  const LX = X1-X0, CX = (X0+X1)/2;
  for(const s of [-1,1]){
    const cz = s*(W+D/2), zo = s*(W+D), out = s>0?0:Math.PI, inn = s>0?Math.PI:0;
    put(undefined, gCore, LX,R-.3,D, CX,(R+.3)/2,cz);
    let g = face(CX, zo, out); wall(g, LX, 10, 0, N); fins(g, LX, 10, .3, R);
    g = face(X0, cz, -Math.PI/2); wall(g, D, 4, 0, N); fins(g, D, 4, .3, R);
    g = face(X1, cz, Math.PI/2); wall(g, D, 4, 2, N); fins(g, D, 4, 8.6, R);
    // atrium-side wall, only where it shows above the sloping glass
    const wx = x => CX + (s>0 ? -x : x);
    g = face(CX, s*W, inn); g.position.z = s*W;
    wall(g, LX, 10, 2, N, (x,t) => wx(x) > -5.5 && t > slopeY(wx(x))-1.5);
    for(let b=0;b<=10;b++){ const x=-LX/2+LX/10*b, a=slopeY(wx(x))-.5; if(R-a>1) put(g, bronze, .3,R-a,.6, x,(a+R)/2,.3); }
    // corner posts
    for(const x of [X0,X1]) for(const z of [s*W, zo]){
      const y0 = x===X1 ? 8.6 : .3, inner = z===s*W;
      put(undefined, stone, 1.1,R-y0,1.1, x+(x===X1?-.1:.1), (R+y0)/2, z+(inner? s*.3 : -s*.1), .05);
    }
    // ---- roof edge: team fascia all round, white cap
    const ex = LX+1, ez = D+.55, zc = cz+s*.27, y = R;
    for(const [w,d,x,z] of [[ex,.5,CX,zc+s*(ez/2-.1)],[ex,.4,CX,s*(W+.2)],[.5,ez,X0-.4,zc],[.5,ez,X1+.4,zc]]){
      put(undefined, team, w,1.5,d, x,y+.05,z);
      put(undefined, white, w+.24,.24,d+.2, x,y+.92,z,.04);
    }
    put(undefined, deck, LX,.12,D, CX,R+.06,cz);
    roof(s, cz);
    podium(s, cz, zo);
  }

  // ---- slab roof: louvred plant room with big fans, pavers, skylights, units, rails
  function roof(s, cz){
    const y = R+.12, px = -9, pl = 11.5, pd = 5.6, ph = 2.9;
    put(undefined, louvD, pl,ph,pd, px,y+ph/2,cz);
    for(const sd of [-1,1]){
      for(let i=0;i<=23;i++) put(undefined, louv, .16,ph,.22, px-pl/2+pl/23*i, y+ph/2, cz+sd*(pd/2+.08));
      for(let i=0;i<=11;i++) put(undefined, louv, .22,ph,.16, px+sd*(pl/2+.08), y+ph/2, cz-pd/2+pd/11*i);
      put(undefined, white, pl+.7,.3,.36, px,y+ph+.05,cz+sd*(pd/2+.1),.03);
      put(undefined, white, .36,.3,pd+.7, px+sd*(pl/2+.1),y+ph+.05,cz,.03);
    }
    put(undefined, unit, pl-.1,.1,pd-.1, px,y+ph+.04,cz);
    const ring = gc.ring||(gc.ring=cyl(1.12,1.22,.5,20)), disc = gc.disc||(gc.disc=cyl(.98,.98,.06,20)), hub = gc.hub||(gc.hub=cyl(.24,.24,.16,8));
    for(let i=0;i<4;i++) { const x = px-4.2+i*2.8;
      add(ring, louv, x,y+ph+.3,cz-.0); add(disc, mats.dark, x,y+ph+.57,cz); add(hub, unit, x,y+ph+.65,cz);
      for(const a of [0,1]) { const m = put(undefined, unit, 1.86,.04,.2, x,y+ph+.63,cz); m.rotation.y = a*Math.PI/2+.4; }
      put(undefined, unit, .9,.35,.7, x,y+ph+.25,cz+s*2.1,.03); }
    // paver walk
    for(let i=0;i<9;i++) put(undefined, paver, 1.0,.06,1.2, -1.9+i*1.05,y+.03,cz-s*3.9);
    for(let i=0;i<18;i++) put(undefined, paver, 1.0,.06,.9, -16+i*1.05,y+.03,cz+s*4.1);
    // skylights
    for(let i=0;i<3;i++) for(const q of [-1,1]){ const x=-.9+i*2.9, z=cz+q*1.35;
      put(undefined, white, 2.2,.5,2.0, x,y+.25,z,.03); put(undefined, aq[(i+q+1)%4], 1.9,.14,1.7, x,y+.55,z,.03);
      put(undefined, white, .1,.1,1.72, x,y+.64,z); put(undefined, white, 1.92,.08,.1, x,y+.64,z); }
    // vents + units behind the plant room
    for(let i=0;i<5;i++){ add(gc.v||(gc.v=cyl(.14,.14,.8,8)), unit, -15.5+i*4.2,y+.4,cz-s*3.6); add(gc.vc||(gc.vc=cyl(.26,.26,.12,8)), louvD, -15.5+i*4.2,y+.84,cz-s*3.6); }
    put(undefined, louv, .1,ph+.9,.1, px+pl/2+.35,y+(ph+.9)/2,cz-.3); put(undefined, louv, .1,ph+.9,.1, px+pl/2+.35,y+(ph+.9)/2,cz+.3);
    for(let i=0;i<9;i++) put(undefined, louv, .06,.06,.6, px+pl/2+.35,y+.3+i*.35,cz);
    // roof edge rail on the outer side
    for(let i=0;i<=16;i++) put(undefined, louv, .07,.9,.07, X0+.3+i*(LX-.6)/16, R+1.45, cz+s*(D/2+.45));
    for(const h of [1.45,1.86]) put(undefined, louv, LX-.5,.07,.07, CX,R+h,cz+s*(D/2+.45));
  }

  // ---- two-storey front podium with a roof terrace
  function podium(s, cz, zo){
    const T = 8.6, L = XF-X1, cx = (XF+X1)/2;
    put(undefined, gCore, L,T-.3,D, cx,(T+.3)/2,cz);
    for(const [g,LL,n] of [[face(XF,cz,Math.PI/2),D,4],[face(cx,zo,s>0?0:Math.PI),L,3]]){
      put(g, stone, LL,1.5,.5, 0,T-.7,.25); put(g, stone2, LL,.55,.5, 0,.57,.25);
      put(g, team, LL-.8,.75,.12, 0,4.75,.56); put(g, white, LL,1.0,.5, 0,4.75,.25);
      for(let i=0;i<=n;i++) put(g, stone, .85,T-.3,.6, -LL/2+LL/n*i+(i===0?.3:i===n?-.3:0),(T+.3)/2,.3,.04);
      for(let i=0;i<n;i++){ const x=-LL/2+LL/n*(i+.5), w=LL/n;
        for(const q of [-.5,.5]) put(g, white, .1,T-2.2,.2, x+q*w*.33,4.1,.1);
        put(g, white, w-.8,.1,.2, x,3.2,.1); put(g, white, w-.8,.12,.3, x,5.35,.15);
        put(g, bronze, w-.7,.1,.85, x,T-1.55,.43); put(g, gBlind, w-1,.7,.08, x,T-1.85,.04);
        put(g, mats.lamp, .3,.3,.16, x,7.9,.55); }
    }
    put(undefined, stone, 1.2,T,1.2, XF-.05,T/2+.0,zo-s*.05,.05);
    // terrace
    put(undefined, wood, L-.2,.14,D-.2, cx,T+.07,cz);
    for(let i=0;i<8;i++) put(undefined, stone2, L-1.6,.05,.1, cx,T+.16,cz-D/2+1.2+i*1.15);
    for(const [w,d,x,z] of [[L+.6,.5,cx+.3,zo+s*.25],[.5,D+.4,XF+.3,cz+s*.2]]){
      put(undefined, white, w,.35,d, x,T+.2,z,.03);
      const n = 7; for(let i=0;i<=n;i++) put(undefined, bronze, .08,1.0,.08, w>d? x-w/2+.2+i*(w-.4)/n : x, T+.8, w>d? z : z-d/2+.2+i*(d-.4)/n);
      put(undefined, bronze, w>d?w-.2:.12,.1,w>d?.12:d-.2, x,T+1.3,z);
      put(undefined, aq[1], w>d?w-.4:.05,.72,w>d?.05:d-.4, x,T+.8,z);
    }
    // terrace doors on the slab end + pergola fixed to it
    for(let i=0;i<5;i++) put(undefined, bronze, 4.6,.28,.2, X1+2.5,T+3.0,cz-3.6+i*1.8);
    for(const z of [-3.8,3.8]) put(undefined, bronze, .24,3.0,.24, X1+4.5,T+1.5,cz+z);
    put(undefined, bronze, .26,.3,8.2, X1+4.5,T+3.2,cz);
    for(let i=0;i<8;i++) put(undefined, white, .12,.1,8.4, X1+.9+i*.52,T+3.2,cz);
  }

  // ---- glass atrium body
  extrude([[XF,.3],[XF,S0[1]],[S1[0],S1[1]],[-11.5,S1[1]],[-11.5,R],[-16.4,R],[-16.4,.3]], 2*W, aqCore, 0, undefined, 0);
  // sloping face: local x runs up the slope, local -y points out
  const dx = S1[0]-S0[0], dy = S1[1]-S0[1], SL = Math.hypot(dx,dy), sl = group(S0[0],S0[1],0); sl.rotation.z = Math.atan2(dy,dx);
  const rows = 15, cols = 6, iw = 2*W-1.6, cw = iw/cols, rh = SL/rows;
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++)
    put(sl, aq[(rnd()*4)|0], rh-.02,.12,cw-.02, rh*(r+.5),-.06,-iw/2+cw*(c+.5));
  for(let r=0;r<=rows;r++) put(sl, white, r%3?.14:.42, r%3?.26:.5, iw, rh*r,r%3?-.13:-.25,0);
  for(let c=1;c<cols;c++) put(sl, white, SL,c===3?.5:.3,c===3?.4:.15, SL/2,c===3?-.26:-.16,-iw/2+cw*c);
  for(const s of [-1,1]){
    put(sl, team, SL+.5,1.0,.9, SL/2,-.35,s*(W-.42),.05);                  // bold blue edge ribs
    put(sl, white, SL+.5,.16,.3, SL/2,-.9,s*(W-.42));
  }
  // crest
  put(undefined, white, 5.2,.5,14.3, -9.2,S1[1]+.2,0,.05);
  put(undefined, team, 4.0,.3,12.6, -9.2,S1[1]+.55,0,.05);
  for(let i=0;i<5;i++){ put(undefined, louv, 2.8,.2,1.5, -9.2,S1[1]+.78,-4.8+i*2.4,.03); for(let k=0;k<4;k++) put(undefined, louvD, .3,.06,1.3, -10.2+k*.66,S1[1]+.9,-4.8+i*2.4); }
  // crest back + sides
  for(let i=0;i<=7;i++) put(undefined, white, .2,S1[1]-R,.16, -11.55,(R+S1[1])/2,-6.8+i*13.6/7);
  put(undefined, white, .18,.16,13.8, -11.55,37.3,0);
  for(const s of [-1,1]){
    for(let x=-11.3;x<-5;x+=1.25){ const t=Math.min(S1[1],slopeY(x)); put(undefined, white, .14,t-R,.16, x,(t+R)/2,s*(W+.02)); }
    put(undefined, white, 5.3,.14,.18, -8.8,37.3,s*(W+.02));
    // front side glass above the podium terrace
    for(let k=0;k<=5;k++){ const x=X1+.8+k*1.35, t=slopeY(x)-.2; if(t-8.6>.4) put(undefined, white, .16,t-8.6,.2, x,(t+8.6)/2,s*(W+.05)); }
    for(let y=10.6;y<17;y+=1.9){ const xe = XF-(y-S0[1])/((S1[1]-S0[1])/(XF-S1[0])); put(undefined, white, xe-X1,.13,.18, (xe+X1)/2,y,s*(W+.05)); }
  }
  // flat link roof behind the crest
  put(undefined, deck, 5.0,.12,13.8, -14,R+.06,0);
  put(undefined, white, .5,.7,14, -16.4,R+.25,0,.04);
  for(const z of [-4.8,4.8]){ put(undefined, unit, 2.6,1.4,2.2, -13.6,R+.8,z,.05); for(let k=0;k<5;k++) put(undefined, louvD, .08,.16,1.8, -14.93,R+.45+k*.2,z); add(gc.disc, mats.dark, -13.6,R+1.52,z); }

  // ---- rear glass wall and lift tower
  const rg = face(-16.4,0,-Math.PI/2);
  for(let f=1;f<=N;f++) put(rg, white, 13.6,.4,.3, 0,lvl(f)-.1,.15);
  for(let c=0;c<=10;c++) put(rg, white, .16,R-.3,.24, -6.6+c*1.32,(R+.3)/2,.12);
  for(let f=0;f<N;f++) for(let c=0;c<10;c++){ const y0=lvl(f)+.15,y1=lvl(f+1)-.35; if(c<3||c>6) put(rg, aq[(rnd()*4)|0], 1.14,y1-y0,.08, -5.94+c*1.32,(y0+y1)/2,.04); }
  put(undefined, stone, 2.4,38.4,4.8, -16.6,19.5,0,.08);
  put(undefined, team, .16,32,1.5, -17.84,20.5,0);
  for(let i=0;i<9;i++) for(const s of [-1,1]) put(undefined, stone2, .08,.08,1.5, -17.82,4.6+i*3.8,s*1.6);
  put(undefined, white, 2.7,.35,5.2, -16.5,38.8,0,.04); 
  for(const s of [-1,1]) { put(undefined, louvD, .1,2.5,1.0, -17.82,1.55,s*.55); }
  put(undefined, bronze, .7,.2,3, -17.65,3.1,0);

  // ---- street entrance
  const eg = face(XF,0,Math.PI/2);
  for(let c=0;c<=8;c++) put(eg, white, .2,4.8,.26, -6.4+c*1.6,2.7,.13);
  put(eg, white, 13,.16,.24, 0,3.1,.12); put(eg, white, 13.4,.4,.5, 0,5.0,.2);
  for(let c=0;c<8;c++) put(eg, aq[c%4], 1.36,1.5,.08, -5.6+c*1.6,3.98,.04);
  for(const x of [-4,4]) for(const q of [-.6,.6]) { put(eg, bronze, 1.05,2.6,.14, x+q,1.6,.1); put(eg, aq[1], .75,2.1,.08, x+q,1.65,.17); put(eg, white, .06,1.0,.1, x+q-Math.sign(q)*.38,1.5,.25); }
  put(undefined, team, 1.0,.5,9.4, 17.5,3.5,0,.05); put(undefined, white, 1.0,.14,9.6, 17.48,3.82,0,.03);
  const rev = cyl(1.0,1.0,2.7,16); add(rev, aq[3], 16.95,1.65,0); add(cyl(1.05,1.05,.25,16), bronze, 16.94,3.05,0);
  for(let i=0;i<5;i++){ const a=-1+i*.5; put(undefined, bronze, .1,2.7,.1, 16.95+Math.cos(a)*1.0,1.65,Math.sin(a)*1.0); }
}});
