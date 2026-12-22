// Suburban garden apartments: H-shaped walk-up, stone + siding, many shingle gables, open stair breezeways.
registerVehicle({ id:'flats-garden', name:'Garden Apartments', nation:'United States', role:'Walk-up apartment block', build(K){
  const {THREE, add, cyl, group, paint, M, mats, team} = K;
  const PI = Math.PI;
  let seed = 11; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
  // ---- materials
  const sage = paint(0x8d9c80), sageL = paint(0x9dab90), cream = paint(0xe9dfc6), creamL = paint(0xd8cdb2), white = paint(0xf6f3ea);
  const stones = [paint(0xa8977c), paint(0x94846b), paint(0xb9a98d)], stoneB = paint(0x9c8c72), cap = paint(0xd9cfba);
  const sh = [paint(0x6e5140), paint(0x624737), paint(0x7a5b48), paint(0x694c3b)], shB = paint(0x543c2f);
  const conc = paint(0xc3bdae), pad = paint(0xcfc7b4), wood = paint(0x8f6238), doorM = paint(0x6d2f22), grey = paint(0xb9bbb6);
  const {glass, steel, dark, lamp} = mats, teamD = team, blind = M(0x9fb4b8, {roughness:.6});
  // ---- helpers (cached boxes)
  const cache = {};
  const bx = (w,h,d,b=.03) => cache[[w.toFixed(3),h.toFixed(3),d.toFixed(3),b]] || (cache[[w.toFixed(3),h.toFixed(3),d.toFixed(3),b]] = K.box(w,h,d,b));
  const B = (g,m,x,y,z,w,h,d,b) => add(bx(w,h,d,b), m, x,y,z, g);           // centred box
  const BB = (g,m,x0,x1,y0,y1,z0,z1,b) => B(g,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,b);
  // face frame: local x along the wall, y up, +z out of the wall
  const face = (x,z,r) => { const g = group(x,0,z); g.rotation.y = r; return g; };

  const F = 3.25, G0 = .35, N = 5, E = G0+N*F+.2;             // storey, plinth, floors, eave
  const fl = i => G0+i*F;
  const WX = 12.6, ZI = 8.6, ZO = 22.4, ZC = (ZI+ZO)/2, HS = (ZO-ZI)/2, CX = 6.2, BW = 2.2, CB = 2.7;

  // ---- wall dressings
  function siding(g,x0,x1,y0,y1,m){ for(let y=y0+.25;y<y1-.1;y+=.68) B(g,m,(x0+x1)/2,y,.03,x1-x0,.07,.09,0); }
  function stone(g,x0,x1,y0,y1,z=0){
    for(let y=y0;y<y1-.3;y+=.62) for(let x=x0+rnd()*.5;x<x1-.5;){ const w=Math.min(.7+rnd()*.9,x1-x);
      if(rnd()<.45) B(g,stones[rnd()*3|0],x+w/2,y+.29,z,w-.07,.54,.12+(rnd()*3|0)*.04,.03); x+=w; } }
  function windowU(g,x,y,w=1.5,h=1.75,z=0,shut=false){
    B(g,white,x,y,z+.05,w+.3,h+.3,.18); 
    for(const s of [-1,1]) B(g,glass,x,y+s*h*.25,z+(s>0?.13:.11),w,h/2-.06,.1,0);
    B(g,white,x,y,z+.17,.07,h,.08,0); B(g,cap,x,y-h/2-.2,z+.14,w+.5,.13,.36); B(g,white,x,y+h/2+.24,z+.1,w+.46,.2,.28);
    if(rnd()<.4) B(g,blind,x,y+h*.37,z+.17,w-.04,h*.2,.05,0);
    if(shut) for(const s of [-1,1]) B(g,doorM,x+s*(w/2+.42),y,z+.08,.46,h+.1,.12);
  }
  function rail(g,x0,x1,y,z,h=1.05,step=.6){
    BB(g,white,x0,x1,y+h-.09,y+h,z-.06,z+.06,0); BB(g,white,x0,x1,y+.1,y+.17,z-.04,z+.04,0);
    const n=Math.max(1,Math.round((x1-x0)/step)); for(let i=0;i<=n;i++) B(g,white,x0+.04+(x1-x0-.08)*i/n,y+h/2-.02,z,.055,h,.055,0);
  }
  // gable roof: ridge along local z from z0 to z1, w = wall-to-wall span
  function gable(g,cx,w,y,rise,z0,z1,over,o={}){
    const a = Math.atan2(rise,w/2), L = (w/2+over)/Math.cos(a), yr = y+rise, len = z1-z0, zc=(z0+z1)/2;
    for(const s of [-1,1]){
      const q = group(cx,yr,0,g); q.rotation.z = -s*a;
      B(q,o.team?team:shB,s*L/2,-.02,zc,L,.2,len,.02);
      if(o.team){ for(let z=z0+.12;z<=z1-.05;z+=(len-.24)/Math.round(len/.75)) B(q,teamD,s*L/2,.12,z,L,.12,.08,0); }
      else { const n=Math.round(L/1.02), c=L/n;
        for(let i=0;i<n;i++){ let z=z0; while(z<z1-.05){ let d=2.4+rnd()*3.2; if(z1-z-d<1.6) d=z1-z;
          const t=B(q,sh[rnd()*4|0],s*(i+.5)*c,.125,z+d/2,c+.02,.09,d-.02,0); t.rotation.z=s*.07; z+=d; } } }
      B(q,white,s*(L+.02),-.12,zc,.16,.34,len+.04);                             // fascia gutter
      for(const [e,on] of [[z1,1],[z0,o.back]]) if(on){ const d=e===z1?1:-1; B(q,white,s*L/2,-.14,e+d*.05,L+.06,.4,.14); }
    }
    B(g,o.team?teamD:shB,cx,yr+.13,zc,.44,.16,len+.06);
  }
  // triangular gable wall with siding, vent and base beam (face plane at z)
  function gableWall(g,cx,w,y,rise,z,m,ml,o={}){
    const s=new THREE.Shape([[-w/2,0],[w/2,0],[0,rise]].map(p=>new THREE.Vector2(...p)));
    const geo=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false}); add(geo,m,cx,y,z-.3,g);
    for(let k=.5;k<rise-.5;k+=.5){ const ww=w*(1-k/rise)-.35; if(ww>.4) B(g,ml,cx,y+k,z+.03,ww,.07,.09,0); }
    const r=o.r||w*.09, vy=y+rise*.42;
    if(o.win) windowU(g,cx,y+rise*.36,1.7,1.7,z);
    else { const c=add(cyl(r+.16,r+.16,.16,16),white,cx,vy,z+.06,g); c.rotation.x=PI/2; const c2=add(cyl(r,r,.2,16),dark,cx,vy,z+.08,g); c2.rotation.x=PI/2;
      for(let i=-2;i<=2;i++) B(g,white,cx,vy+i*r*.36,z+.19,2*r*Math.sqrt(1-(i*.36)**2)-.04,.06,.06,0); }
    // king-post timber at the apex
    B(g,white,cx,y+rise*.8,z+.16,w*.24,.14,.14,0); B(g,white,cx,y+rise*.86,z+.16,.14,rise*.2,.14,0);
  }
  // gabled bay with a stack of balconies between two piers. p = projection
  function balconyBay(g,cx,w,p,back,o={}){
    const top=E+.75, pw=.75, rise=w/2*.95;
    for(const s of [-1,1]){ const x=cx+s*(w/2-pw/2);
      B(g,stoneB,x,fl(2)/2+.1,p/2,pw,fl(2)+.2,p); B(g,cream,x,(fl(2)+top)/2,p/2,pw-.12,top-fl(2),p-.1);
      B(g,cap,x,fl(2)+.2,p/2+.03,pw+.18,.22,p+.16);
      for(let y=.4;y<fl(2)-.3;y+=.62) if(rnd()<.55) B(g,stones[rnd()*3|0],x,y+.29,p/2+.03,pw+.07,.5,p+.02); }
    const x0=cx-w/2+pw, x1=cx+w/2-pw, iw=x1-x0;
    for(let i=0;i<N;i++){ const y=fl(i);
      if(i){ BB(g,conc,x0-.05,x1+.05,y-.26,y,0,p-.02); BB(g,white,x0-.02,x1+.02,y-.32,y+.03,p-.05,p+.07); }
      rail(g,x0,x1,y,p-.12,1.05,.62);
      // sliding door + window on the back wall
      const dx=cx-iw*.2; B(g,white,dx,y+1.2,.05,2.1,2.4,.16); for(const s of [-1,1]) B(g,glass,dx+s*.49,y+1.17,s>0?.13:.1,.9,2.2,.1,0);
      const wx=cx+iw*.31; B(g,white,wx,y+1.45,.05,1.15,1.6,.16); B(g,glass,wx,y+1.45,.11,.92,1.36,.1,0); B(g,lamp,cx+iw*.1,y+2.2,.09,.16,.26,.2,0);
      if(i%2===(o.alt|0)) B(g,grey,x1-.45,y+.38,.45,.75,.7,.5);                 // balcony condenser
    }
    BB(g,team,cx-w/2-.03,cx+w/2+.03,top-.8,top,.02,p+.05);                       // team beam
    BB(g,white,cx-w/2-.1,cx+w/2+.1,top-.02,top+.16,.02,p+.14);
    B(g,white,cx-iw/2+.05,top-1.02,p-.2,.14,.5,.14,0); B(g,white,cx+iw/2-.05,top-1.02,p-.2,.14,.5,.14,0);
    gableWall(g,cx,w,top+.1,rise,p,cream,creamL);
    gable(g,cx,w,top+.1,rise,-back,p+.42,.42,o);
  }
  // open breezeway: slabs, one-flight-per-floor zigzag stairs, railings. z=0 is the front opening plane
  function stairs(g,cx,w,depth,doors){
    const x0=cx-w/2, x1=cx+w/2, sw=1.25, run=w-1.5;
    for(let i=1;i<N;i++){ const y=fl(i); BB(g,conc,x0,x1,y-.24,y,-depth,-sw-.05); const s=i%2?1:-1;
      BB(g,conc,s>0?x1-.8:x0,s>0?x1:x0+.8,y-.24,y,-sw-.1,-.02);               // arrival landing
      BB(g,conc,s>0?x0:x1-.8,s>0?x0+.8:x1,y-.24,y,-sw-.1,-.02);               // departure landing
      rail(g,x0,x1,y,-sw-.08,1.05,.9);
      for(const q of [x0+.4,x1-.4]) rail(g,q-.4,q+.4,y,-.1,1.05,.4); }
    for(let i=0;i<N-1;i++){ const s=i%2?-1:1, y=fl(i), a=Math.atan2(F,run), L=Math.hypot(F,run);
      for(const z of [-.1,-sw+.05]){ const m=B(g,steel,cx,y+F/2-.12,z,L,.3,.09,0); m.rotation.z=s*a;
        const h=B(g,white,cx,y+F/2+.95,z,L,.09,.08,0); h.rotation.z=s*a; }
      for(let k=0;k<=5;k++) B(g,white,cx+s*run*(k/5-.5)*.96,y+F*(.5+(k/5-.5)*.96)+.42,-.1,.06,1.05,.06,0);
      for(let k=0;k<9;k++) B(g,conc,cx+s*run*((k+.5)/9-.5),y+F*(k+.7)/9,-sw/2,run/9+.06,.1,sw-.12,0); }
    if(doors) for(let i=0;i<N;i++){ for(const s of [-1,1]){ B(g,white,cx+s*w*.25,fl(i)+1.12,-depth+.05,1.2,2.3,.14); B(g,doorM,cx+s*w*.25,fl(i)+1.08,-depth+.1,.96,2.12,.14);
        B(g,lamp,cx+s*.0+s*.25,fl(i)+2.1,-depth+.1,.16,.28,.2,0); } }
  }

  // ---- pad and walks
  B(group(),pad,0,.1,0,30,.2,50); const R=group();
  for(const s of [-1,1]){ BB(R,conc,s>0?CX:-14.4,s>0?14.4:-CX,.19,.26,-2.2,2.2); for(let i=0;i<4;i++) B(R,pad,s*(8.6+i*1.7),.27,0,.06,.05,4.4,0);
    BB(R,conc,-2.3,2.3,.19,.26,s>0?22:-24.7,s>0?24.7:-22); }

  // ---- wings
  for(const s of [1,-1]){
    const o=face(0,s*ZO,s>0?0:PI), D=ZO-ZI, H0=fl(2);
    for(const [m,y0,y1,e] of [[stoneB,.15,H0,.05],[sage,H0,E,0]]){
      BB(o,m,-WX-e,WX+e,y0,y1,-D-e,-3.6); for(const t of [-1,1]) BB(o,m,t>0?BW:-WX-e,t>0?WX+e:-BW,y0,y1,-3.7,e); }
    BB(o,cap,-WX-.16,-BW,H0-.05,H0+.2,-D-.16,.16); BB(o,cap,BW,WX+.16,H0-.05,H0+.2,-D-.16,.16); BB(o,cap,-BW-.1,BW+.1,H0-.04,H0+.19,-D-.15,-3.62);
    // outer flank
    for(const t of [-1,1]){
      const a=t>0?9.3:-WX, b=t>0?WX:-9.3; siding(o,a,b,H0+.2,E-.9,sageL); stone(o,a,b,.3,H0-.1,.08);
      for(let i=0;i<N;i++) windowU(o,t*11,fl(i)+1.6,1.5,1.75,.04,i>1);
      BB(o,team,t>0?9.2:-WX-.06,t>0?WX+.06:-9.2,E-.85,E-.1,-.1,.09);
      balconyBay(o,t*6.05,6.3,1.6,6.2,{alt:t>0?1:0});
      BB(o,white,t*WX-.16,t*WX+.16,H0+.2,E,-.14,.12);
      const q=add(cyl(.09,.09,E-.4,8),white,t*2.62,E/2,.12,o);
    }
    stairs(o,0,2*BW,3.6,true);
    BB(o,white,-2.5,-2.12,.2,E+.6,-.2,.5); BB(o,white,2.12,2.5,.2,E+.6,-.2,.5);
    BB(o,white,-2.6,2.6,E-.45,E+.75,-.1,.55); BB(o,team,-2.0,2.0,E-.2,E+.5,.4,.62);
    gableWall(o,0,5,E+.7,3.1,.5,white,cream,{r:.5}); gable(o,0,5,E+.7,3.1,-6.2,.95,.3,{team:1});
    B(o,stoneB,0,.25,.9,4.6,.16,1.6);
    // main roof, ridge along X; gable ends face the street and the back
    const e=face(WX,s*ZC,PI/2), RS=5.3; gable(e,0,2*HS,E,RS,-2*WX-.75,.75,.55,{back:1});
    for(const f of [e,face(-WX,s*ZC,-PI/2)]){
      gableWall(f,0,2*HS,E,RS,.05,sage,sageL);
      siding(f,-HS,HS,H0+.2,E-.9,sageL); for(const t of [-1,1]) stone(f,t>0?3.4:-HS,t>0?HS:-3.4,.3,H0-.1,.08);
      for(const t of [-1,1]){ for(let i=0;i<N;i++) windowU(f,t*5.1,fl(i)+1.6,1.6,1.75,.04,i>1); BB(f,team,t>0?3.4:-HS-.04,t>0?HS+.04:-3.4,E-.85,E-.1,-.1,.09);
        BB(f,white,t*HS-.16,t*HS+.16,H0+.2,E,-.12,.13); }
      balconyBay(f,0,6.6,1.35,5.2,{});
    }
    // inner flanks along the courts
    const n=face(0,s*ZI,s>0?PI:0);
    for(const t of [-1,1]){ siding(n,t>0?CX:-WX,t>0?WX:-CX,H0+.2,E-.1,sageL); stone(n,t>0?CX+.2:-WX,t>0?WX:-CX-.2,.3,H0-.1,.08);
      for(let i=0;i<N;i++) windowU(n,t*10,fl(i)+1.6,1.7,1.75,.04,i>1); }
    // roof kit: stone chimneys, vents, skylights
    const slope=(x,z)=>E+RS-Math.abs(z-ZC)/HS*RS;
    const cg=group(0,0,0); 
    for(const [x,z] of [[-9.8,ZC-2.2],[9.2,ZC-2.6]]){ B(cg,stoneB,x,E+4.6,s*z,1.7,5.4,1.3); B(cg,cap,x,E+7.35,s*z,2.05,.28,1.65);
      for(let k=0;k<8;k++) for(const q of [-1,1]) B(cg,stones[k%3],x+q*.42*(k%2?1:.8),E+2.6+k*.56,s*z,.75,.48,1.4);
      for(const q of [-.4,.4]) add(cyl(.2,.24,.6,8),doorM,x+q,E+7.75,s*z,cg); }
    for(let k=0;k<7;k++){ const x=-6.5+k*2.1, z=ZC+(k%2?1.5:-2.4); add(cyl(.11,.11,1,8),grey,x,slope(x,z)+.4,s*z,cg); add(cyl(.2,.2,.12,8),grey,x,slope(x,z)+.92,s*z,cg); }
    for(let k=0;k<6;k++) { const x=-10+k*4; B(cg,shB,x,E+RS+.25,s*ZC,1.8,.24,.7); }
    // louvred cupola on each wing
    B(cg,white,0,E+RS+.5,s*ZC,2.5,1.5,2.5); B(cg,cap,0,E+RS+1.3,s*ZC,2.9,.2,2.9); B(cg,white,0,E+RS+2.05,s*ZC,2.05,1.4,2.05);
    for(const r of [0,1,2,3]){ const v=group(0,E+RS+2.05,s*ZC,cg); v.rotation.y=r*PI/2; B(v,dark,0,0,1.0,1.4,1.1,.12,0); for(let k=-2;k<=2;k++) B(v,white,0,k*.22,1.07,1.36,.07,.1,0); }
    B(cg,white,0,E+RS+2.8,s*ZC,2.5,.18,2.5);
    const cr=add(cyl(.06,1.75,1.6,4),team,0,E+RS+3.65,s*ZC,cg); cr.rotation.y=PI/4; add(new THREE.SphereGeometry(.2,8,6),cap,0,E+RS+4.5,s*ZC,cg);
  }

  // ---- crossbar with an open breezeway right through the middle
  for(const s of [1,-1]) for(const [m,y0,y1,e] of [[stoneB,.15,fl(2),.05],[sage,fl(2),E,0]]) BB(R,m,-CX-e,CX+e,y0,y1,s>0?CB:-ZI-.1,s>0?ZI+.1:-CB);
  const top=face(0,-1,0); gable(top,0,2*CX,E,4.9,-ZC+1,ZC+1,.5);
  for(const t of [1,-1]){
    const f=face(t*CX,0,t*PI/2);
    for(const s of [-1,1]){
      const cx=s*5.75; siding(f,s>0?CB:-ZI,s>0?ZI:-CB,fl(2)+.2,E-.9,sageL);
      balconyBay(f,cx,5.0,1.5,5.5,{alt:s>0?1:0});
    }
    stairs(f,0,2*CB,6.5,false);
    for(let i=0;i<N;i++) for(const s of [-1,1]){ // apartment doors facing into the breezeway
      const x=s*(CB-.04); B(f,white,x,fl(i)+1.12,-3.2,.14,2.3,1.2); B(f,doorM,x-s*.05,fl(i)+1.08,-3.2,.14,2.12,.96); B(f,lamp,x-s*.06,fl(i)+2.0,-2.3,.2,.28,.16,0); }
    // tall central portal: stone piers, arch board, sign, team roof
    for(const s of [-1,1]){ const x=s*(CB+.25), P=2.2; BB(f,stoneB,x-.5,x+.5,.15,E+1.6,-.2,P); stone(f,x-.55,x+.55,.3,E+1.4,P);
      for(let y=.4;y<E-.6;y+=.62) B(f,stones[rnd()*3|0],x-s*.03,y+.29,P/2,1.04,.5,1.2+rnd()*.7);
      B(f,cap,x,E+1.65,P/2,1.3,.26,P+.3); B(f,lamp,x,3.0,P+.16,.3,.6,.3); B(f,steel,x,3.36,P+.14,.4,.1,.4); }
    BB(f,white,-CB-.8,CB+.8,E+.1,E+1.7,.8,2.25); BB(f,team,-2.35,2.35,E+.35,E+1.4,2.1,2.36);
    for(let k=-3;k<=3;k++) B(f,white,k*.62,E+.87,2.36,.3,.5,.1,0);
    gableWall(f,0,7,E+1.75,3.1,2.2,cream,creamL,{r:.7}); gable(f,0,7,E+1.75,3.1,-CX,2.75,.35,{team:1});
    // entrance canopy
    BB(f,white,-2.15,2.15,3.1,3.4,1.1,2.9); BB(f,team,-2.2,2.2,3.36,3.55,1.0,3.0); for(const s of [-1,1]) BB(f,white,s*2.0-.1,s*2.0+.1,.2,3.15,2.65,2.85);
    B(f,lamp,0,3.06,2,.9,.1,.5,0);
  }
}});
