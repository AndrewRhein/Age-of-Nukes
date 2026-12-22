// White board-and-batten farmhouse: twin steep front gables, deep full-width porch, dark metal roof, stone chimney. Front = +X.
registerVehicle({ id:'home-farmhouse', name:'Farmhouse', nation:'United States', role:'White board-and-batten country house', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K, T = mats.team;
  const white = paint(0xf3efe4), batt = paint(0xe2dccd), trim = paint(0xfbf8ef), roof = paint(0x3b4146), rib = paint(0x2a2f33), black = M(0x23272a,{roughness:.6}),
        wood = paint(0xa8703f), woodD = paint(0x7f512b), deck = paint(0x9b8468), lawn = paint(0x6f9a45), path = paint(0xcfc6b2), zinc = paint(0x8d959a), glass = mats.glass, lamp = mats.lamp,
        mortar = paint(0x8a8378), stones = [0xa59c8c,0x8f8778,0xb9af9c,0x7a746a,0xa08a6e].map(c=>paint(c));
  const cache = {}, B = (w,h,d,b=0) => { w=+w.toFixed(3); h=+h.toFixed(3); d=+d.toFixed(3); return cache[[w,h,d,b]] || (cache[[w,h,d,b]] = box(w,h,d,b)); };
  const C = (a,b,h,s=10) => cache['c'+[a,b,h,s]] || (cache['c'+[a,b,h,s]] = cyl(a,b,h,s));
  let seed = 23; const rnd = () => (seed = (seed*16807)%2147483647)/2147483647;
  const face = (x,y,z,ry,p) => { const g = group(x,y,z,p); g.rotation.y = ry; return g; };   // local x along wall, y up, z outward
  const V = (x,y,z) => new THREE.Vector3(x,y,z), UP = V(0,1,0), P2 = Math.PI/2;
  function bar(G,a,b,r,mat,s=6){ const p=V(...a), q=V(...b), d=q.clone().sub(p); const m=add(cyl(r,r,d.length(),s),mat,0,0,0,G); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP,d.normalize()); return m; }
  function beam(G,a,b,w,mat){ const dx=b[0]-a[0], dy=b[1]-a[1], m=add(B(Math.hypot(dx,dy),w,w),mat,(a[0]+b[0])/2,(a[1]+b[1])/2,a[2],G); m.rotation.z=Math.atan2(dy,dx); return m; }

  // main levels
  const F0=.7, F1=4.1, EV=7.0, RI=12.6, MX=-1.7, MS=3.9, FX=MX+MS, BX=MX-MS, ZE=8.5, GX=2.95, GZ=5.1, GS=3.1, GP=12.0;

  // ---- parts
  function win(G,x,y,w,h,o={}){
    add(B(w,h,.07),glass,x,y+h/2,.035,G);
    for(const s of [-1,1]){ add(B(.08,h,.15),black,x+s*(w/2-.03),y+h/2,.075,G); add(B(.15,h+.1,.12),trim,x+s*(w/2+.08),y+h/2,.06,G); }
    for(const v of [.04,h-.04]) add(B(w,.08,.15),black,x,y+v,.075,G);
    add(B(w-.08,.07,.13),black,x,y+h/2,.065,G); const n=o.cols||2; for(let i=1;i<n;i++) add(B(.045,h-.1,.11),black,x-w/2+w*i/n,y+h/2,.055,G);
    add(B(w+.42,.1,.24),trim,x,y-.05,.12,G); add(B(w+.38,.2,.14),trim,x,y+h+.1,.07,G); add(B(w+.5,.07,.24),trim,x,y+h+.23,.12,G);
    if(o.shut) for(const s of [-1,1]){ const sx=x+s*(w/2+.42); add(B(.44,h+.06,.09),black,sx,y+h/2,.045,G); for(const q of [.2,.5,.8]) add(B(.44,.09,.13),rib,sx,y+h*q,.065,G); }
  }
  function battens(G,x0,x1,y0,topf,step=.42){ const n=Math.round((x1-x0)/step); for(let i=0;i<=n;i++){ const x=x0+(x1-x0)*i/n, h=topf(x)-y0; if(h>.15) add(B(.075,h,.045),batt,x,y0+h/2,.0225,G); } }
  // gable roof with ridge on local x: slabs, standing seams, white bargeboards, ridge cap
  function gable(G,L,s,r,ov,o={}){
    const a=Math.atan2(r,s), len=(s+ov)/Math.cos(a), n=Math.round(L/(o.step||.5));
    for(const q of [-1,1]){ const g=group(0,0,0,G); g.rotation.x=q*a;
      add(B(L,.16,len),roof,0,.04,q*len/2,g);
      for(let i=0;i<=n;i++) add(B(.06,.09,len),rib,-L/2+.03+(L-.06)*i/n,.16,q*len/2,g);
      for(const e of o.ends||[-1,1]){ add(B(.1,.34,len),trim,e*(L/2+.03),-.04,q*len/2,g); add(B(.16,.1,len),rib,e*(L/2+.03),.17,q*len/2,g); }
      const gt=(o.gut||{})[q]===undefined?[-L/2,L/2]:o.gut[q]; if(gt) add(B(gt[1]-gt[0],.18,.16),trim,(gt[0]+gt[1])/2,-.06,q*(len+.05),g);
      if(o.team) { const k=Math.round(L/1.5); for(let i=0;i<k;i++) add(B(L/k-.14,.05,.7),T,-L/2+L*(i+.5)/k,.2,q*.75,g); }
    }
    add(B(L+.16,.14,.3),rib,0,.2,0,G);
  }
  function shed(G,L,len,a,o={}){ // single slope going down along +z of G; ridge edge at origin
    const g=group(0,0,0,G); g.rotation.x=a; add(B(L,.14,len),roof,0,0,len/2,g); const n=Math.round(L/.5);
    for(let i=0;i<=n;i++) add(B(.06,.09,len),rib,-L/2+.03+(L-.06)*i/n,.11,len/2,g);
    for(const e of [-1,1]) add(B(.09,.3,len),trim,e*(L/2+.02),-.06,len/2,g); add(B(L+.1,.24,.1),trim,0,-.08,len+.04,g); add(B(L,.1,.14),rib,0,.1,.07,g);
    if(o.team){ const k=o.team; for(let i=0;i<k;i++) add(B(L/k-.2,.05,.6),T,-L/2+L*(i+.5)/k,.15,len-.55,g); }
    return g;
  }
  function stoneWall(G,x0,x1,y0,y1,rh=.32){ const rows=Math.max(1,Math.round((y1-y0)/rh)), h=(y1-y0)/rows;
    for(let r=0;r<rows;r++){ let x=x0; while(x<x1-.05){ let w=.38+rnd()*.42; if(x1-x-w<.3) w=x1-x; add(B(w-.05,h-.05,.1+Math.floor(rnd()*3)*.03),stones[Math.floor(rnd()*5)],x+w/2,y0+h*(r+.5),.03,G); x+=w; } } }
  function lantern(G,x,y){ add(B(.14,.3,.06),black,x,y,.05,G); add(B(.08,.06,.2),black,x,y+.12,.14,G); add(B(.15,.24,.15),lamp,x,y-.05,.22,G); add(B(.2,.05,.2),black,x,y+.09,.22,G); add(B(.18,.04,.18),black,x,y-.18,.22,G); }

  // ================= ground =================
  add(B(14,.1,20),lawn,0,.05,0);
  add(B(1.1,.06,2.6),path,6.45,.12,0);

  // ================= main block =================
  const body=(s,ev,pk,y0)=>[[-s,y0],[s,y0],[s,ev],[0,pk],[-s,ev]];
  { const g=group(MX,0,0); extrude(body(MS,EV,RI-.08,0),2*ZE,white,0,g,0); }
  for(const s of [-1,1]){ const g=group(FX,0,s*GZ); g.rotation.y=P2; const d=GX-FX+2.6; const m=extrude(body(GS,EV,GP-.08,0),d,white,GX-FX-d/2,g,0); }
  const mainTop=x=>EV+(RI-EV)*(1-Math.abs(x)/MS)-.12, gabTop=x=>EV+(GP-EV)*(1-Math.abs(x)/GS)-.12;
  const Fm=face(FX,0,0,P2), Rr=face(BX,0,0,-P2), Sp=face(MX,0,ZE,0), Sn=face(MX,0,-ZE,Math.PI), Fg=[-1,1].map(s=>face(GX,0,s*GZ,P2));
  // siding
  battens(Rr,-ZE+.1,ZE-.1,F0,()=>EV-.3); battens(Fm,-1.95,1.95,F0,()=>EV-.3); battens(Sp,-MS+.1,MS-.1,F0,mainTop); battens(Sn,-MS+.1,MS-.1,F0,mainTop); for(const f of Fg) battens(f,-GS+.1,GS-.1,F0,gabTop);
  // stone foundation, corner boards, team colour belly band
  const band=(G,w,y,n,k)=>{ const W=h=>k?w-2*Math.max(0,y+h-k[0])/k[1]-.06:w, q=W(.22);   // k=[eave height, gable slope] trims the band under the roof
    add(B(W(-.22),.09,.14),trim,0,y-.27,.07,G); add(B(W(.34),.09,.14),trim,0,y+.27,.07,G); add(B(W(.25),.46,.07),trim,0,y,.035,G); for(let i=0;i<n;i++) add(B(q/n-.12,.4,.05),T,-q/2+q*(i+.5)/n,y,.09,G); };
  for(const [G,a] of [[Rr,ZE],[Sp,MS],[Sn,MS]]){ stoneWall(G,-a,a,.08,F0-.04); add(B(2*a+.1,.1,.2),trim,0,F0,.1,G); for(const s of [-1,1]) add(B(.24,EV-F0-.1,.1),trim,s*(a-.12),(EV+F0)/2-.05,.05,G); }
  for(const f of Fg){ for(const s of [-1,1]) add(B(.24,EV-F0,.1),trim,s*(GS-.12),(EV+F0)/2,.05,f); band(f,2*GS,EV+.12,4,[EV,(GP-EV)/GS]); }
  band(Sp,2*MS,EV+.05,6,[EV,(RI-EV)/MS]); band(Sn,2*MS,EV+.05,6,[EV,(RI-EV)/MS]); band(Rr,2*ZE,F1+.45,12);

  // ================= roofs =================
  { const g=face(MX,RI,0,P2); gable(g,2*ZE+1.0,MS,RI-EV,.42,{gut:{1:[-1.6,1.6]}}); }
  for(const s of [-1,1]){ const x0=-1.35, x1=GX+.6; gable(group((x0+x1)/2,GP,s*GZ),x1-x0,GS,GP-EV,.32,{ends:[1],team:true,gut:{1:[(x1-x0)/2-.85,(x1-x0)/2],'-1':[(x1-x0)/2-.85,(x1-x0)/2]}}); }
  // team panels on the main roof slopes, between the gables and on the rear
  { const a=Math.atan2(RI-EV,MS), g=face(MX,RI,0,P2); for(const q of [-1,1]){ const h=group(0,0,0,g); h.rotation.x=q*a; const xs=q>0?[]:[-7.5,-6,-4.5,-3,-1.5,0,1.5,3,4.5,6,7.5]; for(const x of xs) add(B(q>0?.9:1.3,.05,.7),T,x,.2,q*1.0,h);
      // snow guards
      for(let i=0;i<(q>0?4:16);i++) add(B(.16,.12,.06),zinc,q>0?-1.25+i*.8:-7.75+i*1.03,.17,q*(MS/Math.cos(a)-.4),h); } }
  // timber trusses in the front gables
  for(const f of Fg){ const z=.5, t=GP-.35, k=(GP-EV)/GS, y=GP-1.75, w=(GP-.3-y)/k;
    beam(f,[-w,y,z],[w,y,z],.17,wood); beam(f,[0,y-.35,z],[0,t,z],.17,wood); beam(f,[-w*.55,y,z],[0,y+.75,z],.12,wood); beam(f,[w*.55,y,z],[0,y+.75,z],.12,wood);
    for(const s of [-1,1]) { add(B(.16,.16,.6),wood,s*(w-.05),y-.02,.27,f); const bx=s*(GS-.12); add(B(.14,.7,.14),wood,bx,EV-.85,.1,f); add(B(.14,.14,.5),wood,bx,EV-.5,.28,f); const d=add(B(.11,.11,.6),wood,bx,EV-.78,.27,f); d.rotation.x=-.85; }
    // louvred attic vent
    add(B(.62,.8,.08),black,0,GP-2.75,.04,f); for(let i=0;i<5;i++) add(B(.56,.05,.14),trim,0,GP-3.05+i*.15,.07,f); for(const s of [-1,1]) add(B(.1,.9,.14),trim,s*.34,GP-2.75,.07,f); add(B(.8,.09,.18),trim,0,GP-3.2,.09,f); add(B(.8,.09,.18),trim,0,GP-2.3,.09,f);
  }
  // cupola on the ridge with team colour roof and a plain arrow vane
  { const g=group(MX,RI-.55,0); add(B(1.5,1.75,1.5),white,0,.05,0,g); add(B(1.62,.12,1.62),trim,0,.62,0,g); add(B(1.7,.12,1.7),trim,0,.95,0,g); add(B(1.1,.9,1.1),black,0,1.45,0,g);
    for(const sx of [-1,1]) for(const sz of [-1,1]) add(B(.2,.95,.2),trim,sx*.58,1.45,sz*.58,g);
    for(let r=0;r<4;r++){ const f=face(0,0,0,r*P2,g); for(let i=0;i<5;i++){ const m=add(B(1.0,.04,.18),trim,0,1.1+i*.17,.58,f); m.rotation.x=.5; } }
    add(B(1.8,.12,1.8),trim,0,1.97,0,g); const m=add(new THREE.ConeGeometry(1.32,1.0,4),T,0,2.52,0,g); m.rotation.y=Math.PI/4;
    add(C(.045,.045,.95,6),black,0,3.4,0,g); add(new THREE.SphereGeometry(.1,8,6),mats.brass,0,3.05,0,g); add(B(.95,.08,.08),black,0,3.62,0,g); const h=add(new THREE.ConeGeometry(.12,.28,4),black,.55,3.62,0,g); h.rotation.z=-P2; add(B(.28,.22,.04),black,-.42,3.62,0,g); add(B(.05,.05,.6),black,0,3.35,0,g); }

  // ================= porch =================
  const PX=5.75, PZ=8.75;
  add(B(PX-FX,.14,2*PZ),deck,(PX+FX)/2,F0-.04,0); for(let i=0;i<58;i++) add(B(PX-FX+.06,.05,.24),i%3?deck:woodD,(PX+FX)/2+.03,F0+.03,-PZ+.15+i*.302);
  { const S=face(PX-.1,0,0,P2); add(B(2*PZ,.56,.12),mortar,0,.33,-.06,S); stoneWall(S,-PZ,-1.35,.08,F0-.12); stoneWall(S,1.35,PZ,.08,F0-.12);
    for(const s of [-1,1]){ const e=face((PX+FX)/2,0,s*(PZ-.08),s>0?0:Math.PI); add(B(PX-FX-.1,.56,.12),mortar,0,.33,-.06,e); stoneWall(e,-(PX-FX)/2+.05,(PX-FX)/2-.05,.08,F0-.12); } }
  for(let k=1;k<=3;k++){ add(B(.36,.175*k,2.5),stones[2],PX+.04+(3-k)*.32+.16,.0875*k,0); add(B(.38,.05,2.6),path,PX+.05+(3-k)*.32+.16,.175*k,0); }
  const a=Math.atan2(.85,3.3), pl=(6.2-FX)/Math.cos(a);
  shed(face(FX,4.72,0,P2),2*PZ+.3,pl,a,{team:12});
  const posts=[-8.55,-6.2,-3.85,-1.5,1.5,3.85,6.2,8.55], px=5.5;
  add(B(.24,.36,2*PZ-.1),trim,px,3.62,0); for(let i=0;i<14;i++) add(B(.05,.24,1.05),T,px+.14,3.62,-8.06+i*1.24);
  for(const s of [-1,1]){ add(B(px-FX,.3,.2),trim,(px+FX)/2,3.62,s*(PZ-.2)); add(B(2.4,.2,.05),T,(px+FX)/2,3.62,s*(PZ-.08)); const g=group(FX,3.7,s*(PZ-.2)); extrude([[0,0],[px-FX,0],[0,.88]],.14,white,0,g,0); }
  posts.forEach((z,i)=>{ add(B(.26,2.75,.26),wood,px,F0+1.37,z); add(B(.38,.3,.38),wood,px,F0+.18,z); add(B(.36,.12,.36),wood,px,3.4,z);
    for(const s of [-1,1]){ if((i===0&&s<0)||(i===7&&s>0)) continue; const m=add(B(.12,.8,.12),wood,px,3.17,z+s*.3); m.rotation.x=s*.785; } });
  const prail=(G,x0,x1)=>{ const n=Math.round((x1-x0)/.17); add(B(x1-x0,.09,.12),trim,(x0+x1)/2,F0+.98,0,G); add(B(x1-x0,.07,.08),trim,(x0+x1)/2,F0+.2,0,G); for(let i=1;i<n;i++) add(B(.045,.76,.045),trim,x0+(x1-x0)*i/n,F0+.58,0,G); };
  { const g=face(px,0,0,P2); for(let i=0;i<7;i++) if(i!==3) prail(g,posts[i]+.12,posts[i+1]-.12); for(const s of [-1,1]) prail(group(0,0,s*8.55),FX+.1,px-.12); }
  for(const s of [-1,1]){ const z=s*1.3; add(B(.13,1.0,.13),wood,6.62,.6,z); bar(undefined,[px+.1,F0+.98,z],[6.62,1.06,z],.045,wood); for(let i=0;i<4;i++){ const t=(i+.5)/4, x=px+.2+t*1.0, y0=x<PX?F0:.175*Math.max(1,3-Math.floor((x-PX-.04)/.32)); add(B(.045,F0+.98-t*.58-y0,.045),trim,x,(F0+.98-t*.58+y0)/2,z); } }
  for(const z of [-5.1,0,5.1]){ add(C(.02,.02,.45,6),black,4.1,3.92,z); add(C(.07,.2,.16,10),black,4.1,3.68,z); add(new THREE.SphereGeometry(.09,8,6),lamp,4.1,3.6,z); }

  // ================= front openings =================
  { const f=Fm; add(B(1.1,2.3,.09),T,0,F0+1.15,.045,f); for(const s of [-1,1]){ add(B(.36,.95,.06),glass,s*.25,F0+1.65,.1,f); add(B(.36,.75,.05),T,s*.25,F0+.6,.11,f); add(B(.36,2.2,.08),glass,s*.86,F0+1.15,.04,f); for(const y of [.6,1.15,1.7]) add(B(.36,.05,.12),black,s*.86,F0+y,.06,f);
      add(B(.12,2.4,.18),trim,s*.61,F0+1.2,.09,f); add(B(.14,2.4,.18),trim,s*1.12,F0+1.2,.09,f); lantern(f,s*1.5,F0+1.75); }
    add(B(2.1,.32,.08),glass,0,F0+2.55,.04,f); for(let i=-2;i<3;i++) add(B(.05,.32,.12),black,i*.42,F0+2.55,.06,f); add(B(2.4,.1,.18),trim,0,F0+2.36,.09,f); add(B(2.5,.18,.2),trim,0,F0+2.8,.1,f); add(B(.05,.35,.1),mats.brass,.42,F0+1.05,.13,f);
    for(const s of [-.85,.85]) win(f,s,4.98,1.0,1.4); }
  for(const f of Fg){ for(const x of [-1.35,1.35]) win(f,x,F0+.55,1.15,2.0,{cols:2,shut:1}); for(const x of [-.98,0,.98]) win(f,x,5.02,.82,1.45); for(const s of [-1,1]) add(B(.42,1.5,.1),black,s*1.78,5.75,.05,f); win(f,0,7.55,1.25,1.1,{cols:3}); }

  // ================= +Z end: big stone chimney =================
  { const g=group(MX,0,ZE), blk=(w,y0,y1,d)=>{ add(B(w,y1-y0,d),mortar,0,(y0+y1)/2,d/2-.02,g); stoneWall(face(0,0,d-.02,0,g),-w/2,w/2,y0,y1); for(const s of [-1,1]) stoneWall(face(s*w/2,0,d/2-.02,s*P2,g),-d/2,d/2,y0,y1); };
    blk(2.9,.08,4.3,1.1); blk(1.75,4.9,14.1,.95); { const m=extrude([[-1.5,4.25],[1.5,4.25],[.9,5.0],[-.9,5.0]],1.08,stones[2],.52,g,0); }
    stoneWall(face(0,0,-.02,Math.PI,g),-.87,.87,11.6,14.1); add(B(2.05,.5,1.32),T,0,13.0,.46,g); add(B(2.14,.1,1.42),stones[2],0,12.72,.46,g); add(B(2.14,.1,1.42),stones[2],0,13.28,.46,g);
    add(B(2.15,.2,1.35),stones[2],0,14.15,.46,g); add(B(2.35,.14,1.45),path,0,14.32,.46,g); for(const s of [-.5,.5]){ add(C(.2,.24,.5,10),paint(0xb8623a),s,14.62,.46,g); add(C(.25,.25,.08,10),paint(0xb8623a),s,14.86,.46,g); }
  }
  for(const s of [-1,1]){ win(Sp,s*2.65,F0+.75,1.0,1.8,{}); win(Sp,s*2.45,5.0,.95,1.35,{}); win(Sp,s*1.65,7.7,.62,1.05,{}); }
  // ================= -Z end: box bay =================
  { const d=.85,w=2.9; add(B(w,3.0,d),white,0,1.6,d/2-.02,Sn); stoneWall(face(0,0,d-.02,0,Sn),-w/2,w/2,.08,F0-.04); const f=face(0,0,d-.02,0,Sn); add(B(w+.1,.1,.2),trim,0,F0,.0,f); for(const x of [-.95,0,.95]) win(f,x,F0+.6,.75,1.55,{}); for(const s of [-1,1]) win(face(s*w/2,0,d/2,s*P2,Sn),0,F0+.6,.42,1.55,{cols:1}); shed(group(0,3.72,0,Sn),w+.5,1.2,.5); add(B(w+.02,.3,.06),T,0,2.98,.03,f);
    for(const s of [-1,1]) win(Sn,s*2.9,F0+.75,.85,1.7); for(const x of [-2.45,0,2.45]) win(Sn,x,5.0,1.0,1.35,x?{}:{shut:1}); for(const s of [-.62,.62]) win(Sn,s,7.75,.85,1.35);
    add(B(.62,.7,.08),black,0,10.6,.04,Sn); for(let i=0;i<4;i++) add(B(.56,.05,.14),trim,0,10.36+i*.16,.07,Sn); add(B(.8,.09,.16),trim,0,10.2,.08,Sn); add(B(.8,.09,.16),trim,0,11,.08,Sn); }

  // ================= rear =================
  // lean-to kitchen (R coords: +x = world +z)
  { const lx=-2.8, lw=10.6, d=1.15; add(B(lw,3.0,d),white,lx,1.5,d/2-.02,Rr); const f=face(lx,0,d-.02,0,Rr); battens(f,-lw/2+.1,lw/2-.1,F0,()=>2.95); stoneWall(f,-lw/2,lw/2,.08,F0-.04); add(B(lw,.1,.16),trim,0,F0,.08,f); for(const s of [-1,1]) add(B(.2,2.3,.09),trim,s*(lw/2-.1),1.85,.045,f);
    for(const x of [-4.2,-2.6,0,1.1,4.1]) win(f,x,F0+.75,.95,1.15); shed(group(lx,3.55,0,Rr),lw+.3,1.35,.42);
    for(const s of [-1,1]) battens(face(lx+s*lw/2,0,d/2-.02,s*P2,Rr),-.5,.5,F0,()=>2.9);
    // back door with hood and steps
    const x=5.0; add(B(1.0,2.15,.08),T,x,F0+1.07,.04,Rr); add(B(.7,.9,.05),glass,x,F0+1.5,.1,Rr); for(const s of [-1,1]){ add(B(.13,2.25,.15),trim,x+s*.57,F0+1.12,.075,Rr); beam(Rr,[x+s*.75,2.6,.06],[x+s*.75,3.2,.06],.12,wood); const m=add(B(.1,.1,.95),wood,x+s*.75,2.95,.36,Rr); m.rotation.x=-.75; lantern(Rr,x+s*1.1,F0+1.7); }
    add(B(1.3,.14,.18),trim,x,F0+2.25,.09,Rr); shed(group(x,3.62,0,Rr),2.0,1.05,.4);
    for(let k=1;k<=3;k++) add(B(1.6,.2*k+.05,.36),stones[k%2?2:0],x,.1*k+.05,1.2-.32*(k-.5)-.03,Rr);
    for(const s of [-1,1]) win(Rr,x+s*2.3,F0+.85,.95,1.5);
    for(const wx of [-7,-4.7,-2.3,0,2.3,4.7,7]) win(Rr,wx,5.02,1.0,1.3); }
  // rear dormers
  for(const z of [-5.2,0,5.2]){ const x0=-5.0, g=group(x0,0,z), L=2.3; g.rotation.y=-P2; const W=1.0; extrude(body(W,9.35,10.75,7.6),L,white,-L/2,g,0); const f=group(0,0,0,g); win(f,0,8.0,1.0,1.25); band(f,2,9.68,1,[9.35,1.4]); 
    const r=face(x0+L/2-.15,10.83,z,Math.PI); gable(r,L+.3,W,1.4,.25,{ends:[1],step:.4,gut:{1:null,'-1':null}}); }
  // downspouts, plumbing vents
  for(const [x,z] of [[BX-.16,ZE-.08],[BX-.16,-ZE+.08],[GX+.08,2.25],[GX+.08,-2.25],[GX+.08,8],[GX+.08,-8]]){ const lo=x>0?4.6:.1; bar(undefined,[x,lo,z],[x,6.45,z],.06,zinc,8); for(let y=lo+.5;y<6.4;y+=1.6) add(B(.16,.06,.2),zinc,x,y,z); }
  for(const [x,z] of [[-3.1,2.6],[-3.4,-2.7],[-4,-7.4]]){ const y=RI-(RI-EV)/MS*Math.abs(x-MX); add(C(.09,.09,1.1,8),zinc,x,y+.3,z); add(C(.16,.16,.1,8),zinc,x,y+.85,z); }
}});
