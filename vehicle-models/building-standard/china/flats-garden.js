// Hutong Courtyard Flats (cn-flats-garden), 4 × 4 tiles: the Chinese counterpart of the Garden Apartments on the same plan.
// Kept: two four-storey wings round an open green court, five-storey corner pavilion with a small lantern on top, gabled entry bays, open
// stair breezeways, stacked balconies, the little clubhouse in the court. Chinese: Beijing courtyard housing of the Ju'er Hutong kind, white
// render over a grey brick ground floor, curved grey tile roofs with upturned corners, red lattice windows, red columned porch with lanterns,
// a pavilion lantern, a tea house and a moon gate in the garden wall.
{
// fallen roof tiles lying on a rubble heap: height follows the dome of the heap
const tileheap=(H,C,x0,x1,z0,z1,n,cols,h)=>{ const {R,J,PI,at,GEO,THREE,shade,pick,mesh}=H,L=[],q=C.BURNTILE(cols).concat(cols,cols); for(let i=0;i<n;i++){ const u=R(),v=R(),g=R()<.5?new THREE.CylinderGeometry(.3,.32,1,5,1,false,-PI/2,PI):GEO(.9,1,.09); L.push([at(g,x0+.6+(x1-x0-1.2)*u,.16+h*.8*Math.sin(PI*u)*Math.sin(PI*v),z0+.6+(z1-z0-1.2)*v,PI/2+J(.7),J(1),R()*6),shade(pick(q),.3)]); } mesh(L); };
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.2, P0=.9, E=P0+4*FL, RISE=3.6;                        // storey, ground floor level, wing eave, wing roof rise
const PX0=-20, PX1=-8, PZ0=-20, PZ1=-8, PE=P0+5*FL+.4, PR=6.2;      // corner pavilion: 5 storeys, pyramid roof
const WX0=-20, WX1=-8, WZ0=-8, WZ1=20;                             // west wing, ridge along z, court face at x=WX1
const NX0=-8, NX1=20, NZ0=-20, NZ1=-8;                             // north wing, ridge along x, court face at z=NZ1
const WB=[3,7], NB=[4,8];                                          // breezeways: z span in the west wing, x span in the north wing
const BAYW=[10.2,15.8], BAYN=[12.2,17.8], BD=1.3;                  // gabled bays on the court faces and how far they stand out
const CU=4.0, CUY=PE+PR-2.5;                                       // cupola size and base height
const MG=[18.9,-6.6,.8];                                           // garden wall with the moon gate: x, z span
const CX0=5, CX1=14, CZ0=7, CZ1=16, CH=5.4;                         // clubhouse in the court
const wy=f=>P0+f*FL+1.65;                                          // window centre of floor f
const SAGE=[[226,223,212],[218,215,204],[232,229,219],[212,208,197],[222,220,210]], STONE=[[112,118,118],[102,108,109],[123,129,128],[94,100,102],[117,121,119]];
const SLATE=[[84,92,102],[96,104,112],[74,82,92],[108,114,122]], W=[98,104,106], RB=[126,44,33], WW=RB, DK=[44,50,56], LT=[255,226,160];

// rubble heap like the kit's, but every chunk is lifted so nothing sinks below the grass (keeps the ruin on the ground)
const heap=(H,x0,x1,z0,z1,h,n,{cols=null,ember=.04}={})=>{ const {R,J,PI,at,GEO,shade,pick,mesh,m,BURNT}=H, C=cols||[...BURNT,[150,146,138],[132,120,106]], L=[],Q=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<.02) g.translate(0,.02-g.boundingBox.min.y,0); return g; };
  for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+1+(x1-x0-2)*u,z=z0+1+(z1-z0-2)*v,f=Math.sin(PI*u)*Math.sin(PI*v),y=h*f*(.25+R()*.6),k=R(); const g=k<.5?GEO(.6+R()*1.5,.18+R()*.25,.5+R()*1.1):k<.8?GEO(.35+R()*.8,.3+R()*.6,.35+R()*.8):GEO(1.4+R()*2,.2,.2); L.push([up(at(g,x,Math.max(.15,y),z,J(.9),R()*3,J(.9))),k>=.8?shade([112,70,50],.4):shade(pick(C),.35)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,Math.max(.15,y)+.3,z,0,R()*3,0),[255,122,32]]); }
  for(let i=0;i<14;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4,hh=h*.5*Math.sin(PI*u)*Math.sin(PI*v)+.2; L.push([at(GEO((x1-x0)/4,hh,(z1-z0)/4),x0+(x1-x0)*u,hh/2,z0+(z1-z0)*v,0,J(.5),0),shade([70,66,62],.3)]); }
  mesh(L); if(Q.length) mesh(Q,m.sign); };

// local helpers shared by the six states
const kit=H=>{ const C=CN(H);
  const {m,R,bb,shade,pick,mesh,face,at,GEO,THREE,add,PI,GLASS,WARM}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const paint=m.W(0xffffff,{vc:1,amt:.18,gain:1.3}), stoneM=m.W(0xffffff,{vc:1,t:'stone',amt:.3,gain:1.45});
  // horizontal courses of small pieces (lap boards, stone): staggered joints, gaps show the black core behind
  const courses=(F,s0,s1,y0,y1,{th=.42,lmin=1.2,lmax=2.4,cols=SAGE,holes=[],top=null,d0=.05,d1=.15,dj=.02,mt=paint,gap=.05,v=.16}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]];
      for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ let x=a-R()*lmin; while(x<b){ let l=lmin+R()*(lmax-lmin); if(top&&top(x+l/2)<d+.3) l=Math.min(l,.55); const p=Math.max(a,x),q=Math.min(b,x+l); x+=l; if(q-p<.12) continue; const up=top?Math.min(d,top((p+q)/2)):d; if(up-c<.1) continue; const o=d1+(R()-.5)*dj*2;
        F.bb(L,p+gap/2,q-gap/2,c+gap/2,up-gap/2,d0,o,shade(pick(cols),v)); } } }
    mesh(L,mt); };
  const lap=(F,s0,s1,y0,y1,o={})=>{ if(!o.top) courses(F,s0,s1,y0,y1,{th:.4,lmin:1.2,lmax:2,v:.1,...o}); };   // render panels; the roofs close their own gables
  const stone=(F,s0,s1,y0,y1,o={})=>courses(F,s0,s1,y0,y1,{th:.4,lmin:.85,lmax:1.05,cols:STONE,d0:.05,d1:.2,dj:.03,mt:paint,gap:.06,v:.2,...o});
  // red lattice windows with a stone sill and a brick hood; shut=1 hangs an air conditioner under some of them. Returns holes for the walls
  let nac=0; const punch=(F,S,Ys,w=1.3,h=1.8,{warm=.16,shut=0}={})=>{ const B=[],P=[],Q=[],A=[],holes=[],q=()=>shade(RB,.14); S.forEach(s=>Ys.forEach(y=>{ const a=s-w/2,b=s+w/2,c=y-h/2,d=y+h/2; F.bb(B,a,b,c,d,-.05,.04,[14,16,18]);
      for(let j=0;j<2;j++) for(let i=0;i<2;i++) F.bb(P,a+i*w/2+.05,a+(i+1)*w/2-.05,c+j*h/2+.05,c+(j+1)*h/2-.05,.02,.09,shade(pick(R()<warm?WARM:GLASS),.4));
      [[a-.1,a+.06,c,d],[b-.06,b+.1,c,d],[a,b,c,c+.12],[a,b,d-.12,d+.08],[s-.06,s+.06,c,d],[a,b,y-.05,y+.05],[a,b,d-.5,d-.42],[s-w*.25-.03,s-w*.25+.03,y,d],[s+w*.25-.03,s+w*.25+.03,y,d]].forEach(([e,f,g,k])=>F.bb(Q,e,f,g,k,.02,.2,q()));
      F.bb(Q,a-.26,b+.26,c-.2,c,0,.4,shade([186,183,172],.08)); F.bb(Q,a-.22,b+.22,d+.1,d+.3,0,.32,shade(W,.12));
      if(shut&&y>P0+FL&&nac++%3===0){ F.bb(A,s-.5,s+.5,c-.95,c-.3,.12,.62,shade([222,223,218],.06)); F.bb(A,s-.36,s+.14,c-.86,c-.4,.62,.66,[70,76,78]); F.bb(A,s-.56,s+.56,c-1.05,c-.95,0,.66,[90,96,98]); }
      holes.push([a-.14,b+.14,c-.14,d+.14]); }));
    mesh(B); mesh(P,m.pane); mesh(Q,paint); if(A.length) mesh(A,paint); return holes; };
  // sliding patio door behind a balcony
  const slider=(F,s,y0,w=2.4,h=2.4)=>{ const B=[],P=[],Q=[]; F.bb(B,s-w/2,s+w/2,y0,y0+h,-.05,.04,[14,16,18]); for(let i=0;i<2;i++) F.bb(P,s-w/2+i*w/2+.08,s-w/2+(i+1)*w/2-.08,y0+.08,y0+h-.08,.02,.08,shade(pick(R()<.18?WARM:GLASS),.4)); F.bb(Q,s-w/2-.15,s+w/2+.15,y0+h,y0+h+.22,0,.24,RB); [-1,0,1].forEach(k=>F.bb(Q,s+k*w/2-.07,s+k*w/2+.07,y0,y0+h,0,.14,RB)); mesh(B); mesh(P,m.pane); mesh(Q,paint); return [s-w/2-.15,s+w/2+.15,y0-.1,y0+h+.22]; };
  // balcony: slab with white edge, square-picket railing, two brackets
  const balcony=(F,s,y,w=3.2,d=1.5)=>{ const L=[]; F.bb(L,s-w/2,s+w/2,y-.22,y,0,d,[198,196,188]); F.bb(L,s-w/2-.05,s+w/2+.05,y-.32,y-.18,0,d+.06,RB); F.bb(L,s-w/2,s+w/2,y+1.0,y+1.1,d-.08,d+.02,RB); F.bb(L,s-w/2-.04,s-w/2+.06,y,y+1.1,0,d,RB); F.bb(L,s+w/2-.06,s+w/2+.04,y,y+1.1,0,d,RB);
    [-1,1].forEach(k=>F.bb(L,s+k*w/2-.06,s+k*w/2+.06,y,y+1.1,.05,.15,RB)); F.bb(L,s-w/2,s+w/2,y+.72,y+.79,d-.07,d,RB); const n=Math.round(w/.4); for(let i=0;i<n;i++){ const a=s-w/2+i*w/n,e=w/n; F.bb(L,a-.035,a+.035,y,y+1.0,d-.07,d,RB); if(i%2) [[a,a+e,y+.3,y+.37],[a+e/2-.03,a+e/2+.03,y+.3,y+.75]].forEach(([p,q,u,v])=>F.bb(L,p,q,u,v,d-.06,d-.01,RB)); else F.bb(L,a+e/2-.03,a+e/2+.03,y,y+.75,d-.06,d-.01,RB); } [-1,1].forEach(k=>F.bar(L,[s+k*(w/2-.3),y-.25],[s+k*(w/2-.3)+.001,y-1.0],.12,.6,RB)); mesh(L,paint); };
  // white corner board, frieze under the eave, water table between stone and siding, gutter and downpipe
  const boards=(F,s0,s1,yTop,{dp=[],wt=1}={})=>{ const L=[]; [s0,s1].forEach(s=>F.bb(L,s-.14,s+.14,P0+FL,yTop,0,.24,W)); F.bb(L,s0-.1,s1+.1,yTop-.5,yTop,0,.22,W); if(wt) F.bb(L,s0-.08,s1+.08,P0+FL-.08,P0+FL+.16,0,.32,W);
    dp.forEach(s=>{ F.bb(L,s-.1,s+.1,.1,yTop,.22,.42,W); F.bb(L,s-.16,s+.16,.05,.3,.22,.7,W); }); mesh(L,paint); };
  const gutter=()=>{};   // the tile eaves carry their own dark edge
  // ---- curved tile roofs. One place for every size, so the frame, the finished roof and the ruin line up. Wings run on into the pavilion ----
  const rspec=(x0,x1,z0,z1,y,rise,ax)=>{ const wide=ax==='z'?x1-x0:z1-z0, o={x0,x1,z0,z1,y,ax,cols:C.GREY_TILE}; if(wide>9){ ax==='z'?o.z0-=1.6:o.x0-=1.6; return {...o,h:rise+.7,over:.95,lift:.8,kind:'hipgable',tw:.85,th:.9,band:1}; }
    if(wide>3){ ax==='z'?o.z0-=2.6:o.x0-=2.6; return {...o,h:rise,over:.6,lift:.5,kind:'hipgable',tw:.7,th:.7,band:0}; } return {...o,h:rise,over:.35,lift:.2,kind:'gable',tw:.6,th:.6,band:0,rs:.5}; };
  const groof=(...a)=>C.tileroof(rspec(...a));
  const pspec=()=>({x0:PX0,x1:PX1,z0:PZ0,z1:PZ1,y:PE,h:PR,over:.95,lift:.9,kind:'hip',cols:C.GREY_TILE,tw:.85,th:.9,band:1}), cspec=()=>({x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:CH,h:3.3,over:.9,lift:.7,kind:'hipgable',ax:'x',cols:C.GREY_TILE,tw:.7,th:.75,band:1});
  // garden wall with a round moon gate, tile coping (cop 0 leaves it bare)
  const moon=(cop=1,hf=null)=>{ const x=MG[0],z0=MG[1],z1=MG[2],c=(z0+z1)/2,r=1.55,yc=1.6,h=3.5,L=[],n=Math.round((z1-z0)/.3),e=(z1-z0)/n; for(let i=0;i<n;i++){ const a=z0+i*e,s=a+e/2,t=hf?hf(s):h,o=Math.abs(s-c)<r?Math.sqrt(r*r-(s-c)*(s-c)):0; (o?[[0,yc-o],[yc+o,t]]:[[0,t]]).forEach(([u,v])=>{ for(let y=u;y<v-.05;){ const w=Math.min(v,y<.8?.8:y+.9); bb(L,x-.2,x+.2,y,w,a+.01,a+e-.01,shade(pick(y<.8?STONE:SAGE).map(v=>hf?v*.62:v),.1)); y=w; } }); }
    for(let i=0;i<26;i++){ const a=i/26*2*PI,y=yc+Math.sin(a)*(r+.05); if(y<.1||hf&&y>hf(c+Math.cos(a)*r)) continue; L.push([at(GEO(.52,.24,.42),x,y,c+Math.cos(a)*(r+.05),Math.PI/2-a,0,0),shade([150,150,144],.1)]); } mesh(L,paint);
    if(cop) C.tileroof({x0:x-.2,x1:x+.2,z0,z1,y:h,h:.55,over:.4,lift:.15,flare:0,kind:'gable',ax:'z',cols:C.GREY_TILE,tw:.6,th:.6,band:0,rs:.4,rafters:0}); };
  const bamboo=(x,z,h=4.4,n=9,sp=1.2)=>{ const L=[],G=[]; for(let i=0;i<n;i++){ const a=[x+(R()-.5)*sp,0,z+(R()-.5)*sp*1.4]; L.push([H.bg(a,[a[0]+(R()-.5)*.5,h+R(),a[2]+(R()-.5)*.5],.05,.04,5),[104,128,62]]); } H.bush(G,x,h*.5,z,sp*.9,h*.55,sp*1.1,n*2); mesh(L); mesh(G,m.leaf); };
  // open stair breezeway: dark side walls with unit doors, a landing at each floor, flights rising across the opening, white rails
  const breeze=(ax,a,b,c0,c1,top,front=1,burnt=0)=>{ const L=[],Q=[],K=[],St=[],W=burnt?[88,84,80]:WW,D=q=>burnt?q.map(v=>v*.45):q,T=(A,p,q,u,v,w,z,col)=>ax==='z'?bb(A,p,q,u,v,w,z,col):bb(A,w,z,u,v,p,q,col), P=(s,y,u)=>ax==='z'?[u,y,s]:[s,y,u], fr=front?c1:c0, sg=front?1:-1;
    // a,b: span along the wing; c0,c1: across it. Corridor landings behind, the stair in a strip along the open face
    T(L,c0,c1,0,.25,a,b,D([176,172,164])); [[a,a+.06],[b-.06,b]].forEach(([p,q])=>T(L,c0,c1,0,top,p,q,D([70,78,82])));
    for(let f=1;f<=4;f++){ const y=P0+f*FL,lo=Math.min(fr-sg*1.6,fr-sg*.1),hi=Math.max(fr-sg*1.6,fr-sg*.1); T(Q,c0+.2,c1-.2,y-.26,y,a+.06,b-.06,D([196,194,188])); if(f<4) T(Q,lo,hi,y-.26,y,a+.06,b-.06,D([196,194,188])); }
    for(let f=0;f<=4;f++){ const y=P0+f*FL; [a+.06,b-.12].forEach(z=>{ T(St,c0+2.2,c0+3.2,y,y+2.2,z,z+.06,D([62,96,86])); T(St,c1-3.6,c1-2.6,y,y+2.2,z,z+.06,D([62,96,86])); }); }
    // one flight per storey across the opening, switching direction, with a white stringer and handrail
    for(let f=0;f<4;f++){ const y0=f?P0+f*FL:.25,y1=P0+(f+1)*FL,n=14,s0=f%2?b-.7:a+.7,s1=f%2?a+.7:b-.7,u0=fr-sg*1.5,u1=fr-sg*.3; for(let k=0;k<n;k++){ const t=k/n,s=s0+(s1-s0)*t,yy=y0+(y1-.26-y0)*t; T(St,Math.min(u0,u1),Math.max(u0,u1),yy,yy+.12,Math.min(s,s+(s1-s0)/n),Math.max(s,s+(s1-s0)/n),D([200,198,192])); }
      K.push([H.bg(P(s0,y0-.05,fr-sg*.25),P(s1,y1-.3,fr-sg*.25),.09,.09,4),W],[H.bg(P(s0,y0+1.0,fr-sg*.25),P(s1,y1+.75,fr-sg*.25),.05,.05,4),W]); for(let k=1;k<5;k++){ const t=k/5; K.push([H.bg(P(s0+(s1-s0)*t,y0+(y1-y0)*t-.2,fr-sg*.25),P(s0+(s1-s0)*t,y0+(y1-y0)*t+.9,fr-sg*.25),.03,.03,4),W]); } }
    for(let f=1;f<4;f++){ const y=P0+f*FL; T(K,fr-sg*.3,fr-sg*.2,y+1.0,y+1.08,a+.06,b-.06,W); }
    mesh(L); mesh(Q); mesh(K,paint); mesh(St); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.16,s+.16,y-.3,y+.3,0,.3,DK); F.bb(Q,s-.12,s+.12,y-.24,y+.18,.08,.34,LT); mesh(L); mesh(Q,m.sign); };
  const hedge=(x0,x1,z0,z1,h=.9)=>{ const L=[],n=Math.max(1,Math.round((x1-x0)*(z1-z0)*1.6)); for(let i=0;i<n;i++){ const s=.4+R()*.32; L.push([at(GEO(s,s,s),x0+R()*(x1-x0),.2+R()*(h-.3),z0+R()*(z1-z0),R()*3,R()*3,R()*3),shade([62,110,44],.6)]); } mesh(L,m.leaf); };
  // ---------- construction: timber platform frame, trusses, sheathing, wrap ----------
  const TIM=[[178,176,170],[167,165,159],[188,186,180]], OSB=[[158,158,152],[148,148,143],[168,167,160],[140,141,137]];   // concrete frame, grey block
  const studs=(x0,x1,z0,z1,f0,f1,{deck=1,sp=2.6,top=1}={})=>{ const L=[],D=[]; for(let f=f0;f<f1;f++){ const y0=f?P0+f*FL:P0,y1=P0+(f+1)*FL-.28;
      [[x0,z0,x1,z0],[x1,z0,x1,z1],[x0,z1,x1,z1],[x0,z0,x0,z1]].forEach(([a,b,c,d])=>{ const n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/sp)); for(let i=0;i<=n;i++){ const x=a+(c-a)*i/n,z=b+(d-b)*i/n; bb(L,x-.18,x+.18,y0,y1,z-.18,z+.18,shade(pick(TIM),.12)); }
        bb(L,Math.min(a,c)-.18,Math.max(a,c)+.18,y1-.12,y1+.14,Math.min(b,d)-.18,Math.max(b,d)+.18,shade(pick(TIM),.1)); bb(L,Math.min(a,c)-.08,Math.max(a,c)+.08,y0,y0+.12,Math.min(b,d)-.08,Math.max(b,d)+.08,shade(pick(TIM),.1)); });
      if(deck&&(f<f1-1||top)){ const nx=Math.round((x1-x0)/2.4),nz=Math.round((z1-z0)/2.4); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(D,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,y1+.14,y1+.28,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade(pick(OSB),.14)); } }
    mesh(L,paint); if(D.length) mesh(D,paint); };
  const trusses=(x0,x1,z0,z1,y,rise,ax,{part=0}={})=>C.roofframe({...(x0===CX0?cspec():rspec(x0,x1,z0,z1,y,rise,ax)),part});
  const osb=(F,s0,s1,y0,y1,o={})=>courses(F,s0,s1,y0,y1,{th:.6,lmin:1.2,lmax:1.2,cols:OSB,d0:.02,d1:.1,dj:0,gap:.06,v:.12,...o});
  const wrap=(F,s0,s1,y0,y1,o={})=>o.top?0:courses(F,s0,s1,y0,y1,{th:1.5,lmin:2.8,lmax:3.2,cols:[[190,188,180],[180,178,171],[198,196,188]],d0:.02,d1:.13,dj:0,gap:.03,v:.06,...o});
  const pallets=(x,z,n,q,h=.9)=>{ const L=[]; for(let i=0;i<n;i++){ const X=x+(i%3)*1.5,Z=z+(i/3|0)*1.4; bb(L,X-.6,X+.6,0,.15,Z-.55,Z+.55,[176,140,96]); bb(L,X-.55,X+.55,.15,.15+h,Z-.5,Z+.5,shade(q,.2)); } mesh(L,paint); };
  const lumber=(x,z,len,ax='x',k=3)=>{ const L=[]; for(let j=0;j<k;j++) for(let i=0;i<5;i++){ const o=-.6+i*.3; ax==='x'?bb(L,x-len/2,x+len/2,.12+j*.3,.38+j*.3,z+o-.12,z+o+.12,shade([196,150,92],.15)):bb(L,x+o-.12,x+o+.12,.12+j*.3,.38+j*.3,z-len/2,z+len/2,shade([196,150,92],.15)); } ax==='x'?bb(L,x-len/2+.5,x-len/2+.7,0,.12,z-.8,z+.8,[150,120,84]):bb(L,x-.8,x+.8,0,.12,z-len/2+.5,z-len/2+.7,[150,120,84]); mesh(L,paint); };
  const BS=STONE.map(q=>q.map(v=>v*.72)), BSIDE=[[116,112,104],[84,81,76],[132,127,118],[66,64,60]];
  return {C,rspec,pspec,cspec,moon,bamboo,TIM,OSB,studs,trusses,osb,wrap,pallets,lumber,BS,BSIDE,flip,paint,stoneM,courses,lap,stone,punch,slider,balcony,boards,gutter,groof,breeze,lamp,hedge};
};

// window columns on each face (court faces skip the breezeways and bays)
const WCZ=[-5.6,-3.2,0.6,9.0,17.4], WCN=[-5.4,-2.8,1.6,10.0,19.0], GXN=[-17.6,-10.4], GZW=[-17.6,-10.4];
const BKW=[-5.6,-3.2,-.6,1.6,8.6,11.2,13.8,16.4], BKN=[-5.4,-2.8,-.2,2.2,9.6,12.2,14.8,17.4], BKP=[-17.6,-14,-10.4];

registerBuilding({ id:'cn-flats-garden', name:'Hutong Courtyard Flats', role:'Courtyard flats round a garden and tea house · 4 × 4 tiles', dist:104, ty:11, seed:1102,

build(H){
  const {m,face,block,bb,shade,pick,mesh,gable,unit,trim,add,cy,at,GEO,PI,THREE,bg}=H, K=kit(H), {flip,paint,lap,stone,punch,slider,balcony,boards,gutter,groof,breeze,lamp,hedge}=K, C=K.C;
  const YS=[0,1,2,3].map(wy);
  // ---------- cores (black, so every gap between boards reads dark) ----------
  block(PX0,PX1,PZ0,PZ1,0,PE,m.black);
  block(WX0,WX1,WZ0,WB[0],0,E,m.black); block(WX0,WX1,WB[1],WZ1,0,E,m.black); block(WX0,WX1,WB[0],WB[1],E-.5,E,m.black);
  block(NX0,NB[0],NZ0,NZ1,0,E,m.black); block(NB[1],NX1,NZ0,NZ1,0,E,m.black); block(NB[0],NB[1],NZ0,NZ1,E-.5,E,m.black);
  block(WX1,WX1+BD,BAYW[0],BAYW[1],0,E,m.black); block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,E,m.black);
  // plinth all round
  { const L=[]; [[WX0-.15,WX1+.15,WZ0,WZ1+.15],[NX0,NX1+.15,NZ0-.15,NZ1+.15],[PX0-.15,PX1,PZ0-.15,PZ1]].forEach(([a,b,c,d])=>bb(L,a,b,0,.35,c,d,[150,146,138])); mesh(L); }

  // ---------- west wing: court face (+X, sunlit) ----------
  { const F=face('x',WX1), wz=WCZ.filter(z=>z<WB[0]||z>WB[1]);
    const h0=punch(F,wz,[wy(0)]), h1=punch(F,wz.filter(z=>z!==WCZ[2]),YS.slice(1)); const hs=[1,2,3].map(f=>slider(F,WCZ[2],P0+f*FL+.1,2.2));
    const holes=[...h0,...h1,...hs,[WB[0],WB[1],0,E+1],[BAYW[0],BAYW[1],0,E+1]];
    stone(F,WZ0+.05,WZ1-.05,.35,P0+FL,{holes}); lap(F,WZ0+.05,WZ1-.05,P0+FL,E-.5,{holes}); boards(F,WZ0,WB[0],E,{dp:[WZ0+.5]}); boards(F,WB[1],WZ1,E,{dp:[WZ1-.4]});
    [1,2,3].forEach(f=>balcony(F,WCZ[2],P0+f*FL)); gutter(F,WZ0,WZ1,E);
    // gabled entry bay: stacked windows, gable over the eave, porch with columns
    const G=face('x',WX1+BD), c=(BAYW[0]+BAYW[1])/2, hb=[...punch(G,[c-1.4,c+1.4],YS.slice(1),1.2,1.8,{shut:1})], hd=[c-1.1,c+1.1,0,2.9];
    stone(G,BAYW[0]+.05,BAYW[1]-.05,.35,P0+FL,{holes:[hd]}); lap(G,BAYW[0]+.05,BAYW[1]-.05,P0+FL,E,{holes:hb}); const rise=2.9,mid=c,half=(BAYW[1]-BAYW[0])/2;
    lap(G,BAYW[0]+.1,BAYW[1]-.1,E,E+rise-.2,{top:z=>E+rise-.15-Math.abs(z-mid)/half*rise,lmax:1.4});
    groof(WX1-2.6,WX1+BD,BAYW[0],BAYW[1],E,rise,'x',{ov:.5,eo:.5,ends:[0,1]});
    [BAYW[0],BAYW[1]].forEach(z=>{ const S=z<c?flip(face('z',z)):face('z',z); lap(S,WX1,WX1+BD,P0+FL,E,{}); stone(S,WX1,WX1+BD,.35,P0+FL,{}); });
    boards(G,BAYW[0],BAYW[1],E,{wt:1});
    // entrance: double door, porch roof on white columns, steps
    { const L=[],px=WX1+BD; C.reddoors(G,c,1.9,2.4,{y0:.35}); for(let i=0;i<3;i++) bb(L,px,px+3.3-i*.45,0,.12+i*.12,c-1.9,c+1.9,shade([176,173,163],.06)); [c-1.95,c+1.95].forEach(z=>bb(L,px,px+2.4,3.0,3.4,z-.12,z+.12,shade(RB,.1))); C.painted(L,face('x',px+2.1),c-2.0,c+2.0,2.95,3.45,0,.36); mesh(L,paint);
      C.pillars([[px+2.3,c-1.95],[px+2.3,c+1.95]],.0,3.45,.2); C.tileroof({x0:px-.4,x1:px+2.5,z0:c-2.2,z1:c+2.2,y:3.5,h:1.35,over:.5,lift:.45,kind:'hipgable',ax:'x',cols:C.GREY_TILE,tw:.6,th:.6,band:0}); C.lanterns(face('x',px+2.4),[c-1.2,c+1.2],2.55,{r:.3,d:.1}); lamp(G,c-1.6,2.4); }
    breeze('z',WB[0],WB[1],WX0,WX1,E-.5); }

  // ---------- west wing: gable end (+Z, shade) and back (-X) ----------
  { const F=face('z',WZ1), cx=(WX0+WX1)/2, half=(WX1-WX0)/2; const h=punch(F,GXN,YS,1.3,1.8,{shut:1}), hs=[1,2,3].map(f=>slider(F,cx,P0+f*FL+.1,2.2)), hd=slider(F,cx,.4,2.2);
    stone(F,WX0+.05,WX1-.05,.35,P0+FL,{holes:[...h,hd]}); lap(F,WX0+.05,WX1-.05,P0+FL,E,{holes:[...h,...hs]}); [1,2,3].forEach(f=>balcony(F,cx,P0+f*FL,3.0)); boards(F,WX0,WX1,E,{dp:[WX0+.4]});
    lap(F,WX0+.2,WX1-.2,E,E+RISE-.2,{top:x=>E+RISE-.15-Math.abs(x-cx)/half*RISE,lmax:1.5});
    const B=flip(face('x',WX0)), hb=punch(B,BKW,[0,1,2,3].map(wy)); stone(B,WZ0+.05,WZ1-.05,.35,P0+FL,{holes:hb}); lap(B,WZ0+.05,WZ1-.05,P0+FL,E,{holes:hb}); boards(B,WZ0,WZ1,E,{dp:[WZ1-.4,4.9]}); gutter(B,WZ0,WZ1,E);
    groof(WX0,WX1,WZ0,WZ1,E,RISE,'z',{ov:.8,ends:[0,1]});
    }

  // ---------- north wing: court face (+Z, shade) ----------
  { const F=face('z',NZ1), wx=WCN.filter(x=>x<NB[0]||x>NB[1]); const h0=punch(F,wx,[wy(0)]), h1=punch(F,wx.filter(x=>x!==WCN[2]),YS.slice(1)), hs=[1,2,3].map(f=>slider(F,WCN[2],P0+f*FL+.1,2.2));
    const holes=[...h0,...h1,...hs,[NB[0],NB[1],0,E+1],[BAYN[0],BAYN[1],0,E+1]];
    stone(F,NX0+.05,NX1-.05,.35,P0+FL,{holes}); lap(F,NX0+.05,NX1-.05,P0+FL,E-.5,{holes}); boards(F,NX0,NB[0],E,{}); boards(F,NB[1],NX1,E,{dp:[NX1-.4]}); [1,2,3].forEach(f=>balcony(F,WCN[2],P0+f*FL)); gutter(F,NX0,NX1,E);
    const G=face('z',NZ1+BD), c=(BAYN[0]+BAYN[1])/2, half=(BAYN[1]-BAYN[0])/2, rise=2.9; const hb=punch(G,[c-1.4,c+1.4],YS,1.2,1.8,{shut:1});
    stone(G,BAYN[0]+.05,BAYN[1]-.05,.35,P0+FL,{holes:hb}); lap(G,BAYN[0]+.05,BAYN[1]-.05,P0+FL,E,{holes:hb}); lap(G,BAYN[0]+.1,BAYN[1]-.1,E,E+rise-.2,{top:x=>E+rise-.15-Math.abs(x-c)/half*rise,lmax:1.4}); boards(G,BAYN[0],BAYN[1],E,{});
    groof(BAYN[0],BAYN[1],NZ1-2.6,NZ1+BD,E,rise,'z',{ov:.5,eo:.5,ends:[0,1]});
    [BAYN[0],BAYN[1]].forEach(x=>{ const S=x<c?flip(face('x',x)):face('x',x); lap(S,NZ1,NZ1+BD,P0+FL,E,{}); stone(S,NZ1,NZ1+BD,.35,P0+FL,{}); });
    breeze('x',NB[0],NB[1],NZ0,NZ1,E-.5);
    }

  // ---------- north wing: gable end (+X, sunlit) with stacked balconies, back (-Z) ----------
  { const F=face('x',NX1), cz=(NZ0+NZ1)/2, half=(NZ1-NZ0)/2; const h=punch(F,GZW,YS,1.3,1.8,{shut:1}), hs=[1,2,3].map(f=>slider(F,cz,P0+f*FL+.1,2.2)), hd=slider(F,cz,.4,2.2);
    stone(F,NZ0+.05,NZ1-.05,.35,P0+FL,{holes:[...h,hd]}); lap(F,NZ0+.05,NZ1-.05,P0+FL,E,{holes:[...h,...hs]}); [1,2,3].forEach(f=>balcony(F,cz,P0+f*FL,3.0)); boards(F,NZ0,NZ1,E,{dp:[NZ0+.4]});
    lap(F,NZ0+.2,NZ1-.2,E,E+RISE-.2,{top:z=>E+RISE-.15-Math.abs(z-cz)/half*RISE,lmax:1.5});
    const B=flip(face('z',NZ0)), hb=punch(B,BKN,[0,1,2,3].map(wy)); stone(B,NX0+.05,NX1-.05,.35,P0+FL,{holes:hb}); lap(B,NX0+.05,NX1-.05,P0+FL,E,{holes:hb}); boards(B,NX0,NX1,E,{dp:[NX1-.4,6]}); gutter(B,NX0,NX1,E);
    groof(NX0,NX1,NZ0,NZ1,E,RISE,'x',{ov:.8,ends:[0,1]}); }

  // ---------- corner pavilion: five storeys, pyramid roof, cupola ----------
  { const FX=face('x',PX1), FZ=face('z',PZ1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0)), Y5=[0,1,2,3,4].map(wy);
    [[FX,PZ0,PZ1],[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>{ const h=punch(F,BKP,Y5,1.3,1.8,{shut:1}); stone(F,a+.05,b-.05,.35,P0+FL,{holes:h}); lap(F,a+.05,b-.05,P0+FL,PE,{holes:h,cols:SAGE.map(q=>q.map(v=>v*1.06))}); boards(F,a,b,PE,{}); gutter(F,a,b,PE,.8); });
   
    const cx=(PX0+PX1)/2, cz=(PZ0+PZ1)/2; C.tileroof(K.pspec());
    // lantern on the roof: red lattice pavilion with its own curved cap and finial
    { const y0=CUY, y1=y0+3.4, h2=CU/2, L=[],Q=[]; block(cx-h2,cx+h2,cz-h2,cz+h2,y0,y1,m.black);
      [face('x',cx+h2),face('z',cz+h2),flip(face('x',cx-h2)),flip(face('z',cz-h2))].forEach((F,k)=>{ const s=k%2?cx:cz; F.bb(L,s-h2-.1,s+h2+.1,y0,y0+1.3,0,.18,[150,146,136]); F.bb(L,s-h2-.15,s+h2+.15,y1-.35,y1,0,.3,RB); [-1,1].forEach(o=>F.bb(L,s+o*(h2-.15)-.15,s+o*(h2-.15)+.15,y0,y1,0,.24,RB)); F.bb(L,s-.1,s+.1,y0+.9,y1-.35,0,.2,RB);
        for(let i=0;i<7;i++) [-1,1].forEach(o=>F.bb(Q,s+o*.15,s+o*(h2-.3),y0+1.0+i*.3,y0+1.12+i*.3,.04,.14+(i%2)*.02,[150,62,46])); });
      mesh(L,paint); mesh(Q,paint); trim(face('x',cx+h2),cz-h2,cz+h2,y0+.5,.22); trim(face('z',cz+h2),cx-h2,cx+h2,y0+.5,.22); trim(flip(face('x',cx-h2)),cz-h2,cz+h2,y0+.5,.22); trim(flip(face('z',cz-h2)),cx-h2,cx+h2,y0+.5,.22);
      C.tileroof({x0:cx-h2,x1:cx+h2,z0:cz-h2,z1:cz+h2,y:y1,h:2.1,over:.75,lift:.6,kind:'hip',cols:C.GREY_TILE,tw:.6,th:.6,band:0}); } }

  // ---------- roof plant: vent stacks along the ridges, a satellite dish ----------
  { const L=[]; [[-16,1],[-16,9],[2,-16.4],[12,-16.4]].forEach(([x,z])=>{ L.push([at(cy(.16,.16,2.4,8),x,E+2.4,z),[214,214,210]]); }); mesh(L); }

  // ---------- solar water heaters on stands on the sunlit slope of the west wing, dormers on the north wing's court slope ----------
  { const L=[]; [-6.4,-2.6,8.6].forEach(z=>{ bb(L,-10.9,-8.9,E+.3,E+1.55,z-1.6,z+1.6,shade([92,98,100],.1)); C.solarheater(-9.9,E+1.55,z,{w:2.6}); }); mesh(L); }
  { const k=RISE/((NZ1-NZ0)/2); [0,9.8].forEach(c=>{ const zf=NZ1-1.4,yb=E+.1,yt=E+2.6; block(c-1.1,c+1.1,zf-2.6,zf,yb,yt,m.black); const F=face('z',zf); lap(F,c-1.05,c+1.05,yb,yt,{lmin:.8,lmax:1.4,holes:[[c-.6,c+.6,yb+1,yt-.3]]}); { const L=[]; F.bb(L,c-.6,c+.6,yb+1,yt-.3,-.02,.06,[96,140,150]); [-.6,0,.6].forEach(o=>F.bb(L,c+o-.06,c+o+.06,yb+1,yt-.3,.04,.2,RB)); [1,1.5].forEach(o=>F.bb(L,c-.6,c+.6,yb+o,yb+o+.1,.04,.2,RB)); [c-1.1,c+1.1].forEach(x=>F.bb(L,x-.1,x+.1,yb,yt,0,.2,W)); mesh(L,paint); }
      [c-1.1,c+1.1].forEach(x=>lap(x<c?flip(face('x',x)):face('x',x),zf-2.4,zf-.05,yb,yt,{lmin:.6,lmax:1.2})); groof(c-1.1,c+1.1,zf-2.6,zf,yt,1.0,'z',{ov:.25,eo:.3,ends:[0,1]}); }); }

  // ---------- clubhouse: one tall storey, hip roof, glass to the court, pergola terrace ----------
  { const x0=CX0,x1=CX1,z0=CZ0,z1=CZ1,ch=CH; block(x0,x1,z0,z1,0,ch,m.black); const L=[];
    const FX=face('x',x1), FZ=face('z',z1), BX=flip(face('x',x0)), BZ=flip(face('z',z0));
    // stone piers between tall glass panels on the two court sides
    [[FX,z0,z1],[FZ,x0,x1]].forEach(([F,a,b])=>{ const n=4,w=(b-a)/n; for(let i=0;i<n;i++){ const p=a+i*w+.55,q=a+(i+1)*w-.55; H.glaze(F,p,q,.6,ch-1.3,3,2,{warm:.3,fr:0}); F.bb(L,p-.05,q+.05,ch-1.3,ch-1.1,0,.3,W); F.bb(L,p-.1,q+.1,.4,.6,0,.4,W); } for(let i=0;i<=n;i++) stone(F,a+i*w-.55,a+i*w+.55,.3,ch-.9,{d1:.3}); lap(F,a+.05,b-.05,ch-1.1,ch,{lmin:1,lmax:1.8}); });
    [[BX,z0,z1],[BZ,x0,x1]].forEach(([F,a,b])=>{ const h=punch(F,[a+(b-a)*.3,a+(b-a)*.7],[2.6],1.3,1.8); stone(F,a+.05,b-.05,.3,1.6,{holes:h}); lap(F,a+.05,b-.05,1.6,ch,{holes:h}); });
    mesh(L,paint); boards(FX,z0,z1,ch,{wt:0}); boards(FZ,x0,x1,ch,{wt:0}); gutter(FX,z0,z1,ch,.7); gutter(FZ,x0,x1,ch,.7);
    C.tileroof(K.cspec()); C.vsign(FX,z0+.05,4.1,'茶楼',{size:.95,d:.5}); C.lanterns(FX,[z0+1.2,z1-.6],3.3,{r:.34,d:.75});
    // pergola on the sunlit side: red posts and rafters, a few vines
    const P=[],V=[]; [z0+.6,(z0+z1)/2,z1-.6].forEach(z=>{ bb(P,x1+3.3,x1+3.6,0,3.3,z-.15,z+.15,shade(RB,.1)); bb(P,x1+3.25,x1+3.65,0,.3,z-.25,z+.25,shade(RB,.1)); }); bb(P,x1+3.2,x1+3.7,3.3,3.6,z0,z1,shade(RB,.1)); for(let i=0;i<11;i++) bb(P,x1,x1+4.1,3.6,3.85,z0+.4+i*(z1-z0-.8)/10-.07,z0+.4+i*(z1-z0-.8)/10+.07,shade(RB,.1)); mesh(P,paint);
    for(let i=0;i<40;i++){ const s=.3+H.R()*.25; V.push([at(GEO(s,s,s),x1+3.45+(H.R()-.5)*.5,.4+H.R()*3.4,z0+.6+Math.floor(H.R()*3)*(z1-z0-1.2)/2+(H.R()-.5)*.6,H.R()*3,H.R()*3,0),shade([70,120,48],.5)]); } mesh(V,m.leaf);
    { const Q=[]; for(let i=0;i<5;i++) for(let j=0;j<7;j++) bb(Q,x1+.2+i*.75+.03,x1+.2+(i+1)*.75-.03,0,.08,z0+.2+j*(z1-z0-.4)/7+.03,z0+.2+(j+1)*(z1-z0-.4)/7-.03,shade([196,190,178],.12)); mesh(Q); }
    // door on the shaded side with a small sign board
    { const D=[],c=(x0+x1)/2; FZ.bb(D,c-1,c+1,0,2.7,-.02,.08,[14,16,18]); [-1,1].forEach(k=>FZ.bb(D,c+k*.5-.45,c+k*.5+.45,.05,2.6,.04,.14,[96,140,150])); mesh(D); } }

  // ---------- court: lawn paths, clipped hedges, community garden beds ----------
  { const L=[],G=[]; for(let i=0;i<8;i++) bb(L,WX1+BD+3.2+i*1.0+.04,WX1+BD+3.2+(i+1)*1.0-.04,0,.06,(BAYW[0]+BAYW[1])/2-.7,(BAYW[0]+BAYW[1])/2+.7,shade([196,192,182],.08));
    for(let i=0;i<13;i++) bb(L,(BAYN[0]+BAYN[1])/2+.8,(BAYN[0]+BAYN[1])/2+2.2,0,.06,NZ1+BD+.4+i*1.0+.04,NZ1+BD+.4+(i+1)*1.0-.04,shade([196,192,182],.08));
    // raised timber beds with green rows
    [[-1.5,-2.5],[3,-2.5],[-1.5,1.6],[3,1.6]].forEach(([x,z])=>{ bb(L,x-1.8,x+1.8,0,.5,z-1.1,z+1.1,shade([150,108,70],.15)); bb(L,x-1.6,x+1.6,.5,.56,z-.9,z+.9,[84,64,46]); for(let r=0;r<3;r++) for(let k=0;k<6;k++){ const s=.3+H.R()*.2; G.push([at(GEO(s,s,s),x-1.35+k*.54,.7,z-.6+r*.6,H.R()*3,H.R()*3,0),shade(r===1?[96,140,56]:[70,122,48],.4)]); } });
    mesh(L); mesh(G,m.leaf); }
  K.moon(); K.bamboo(1.2,18.0,4.0,9); K.bamboo(-5.6,18.6,4.8,10); K.bamboo(10.6,-5.2,4.4,8); K.bamboo(17.2,2.2,3.8,7);
  hedge(WX1+.3,WX1+1.2,WZ0+.6,WB[0]-.4); hedge(WX1+.3,WX1+1.2,WB[1]+.4,BAYW[0]-.3); hedge(WX1+BD+.3,WX1+BD+1.0,BAYW[1]+.2,WZ1-.3);
  hedge(NX0+.6,NB[0]-.4,NZ1+.3,NZ1+1.2); hedge(NB[1]+.4,BAYN[0]-.3,NZ1+.3,NZ1+1.2); hedge(BAYN[1]+.3,NX1-.4,NZ1+.3,NZ1+1.2);
},

// 1: foundations poured, ground-floor frame going up on the west wing and pavilion, materials stacked in the court
build1(H){
  const {m,block,face,skin,CONC,siteboard,bb,mesh,shade,pick,PRIMER,YEL}=H, K=kit(H), {studs,pallets,lumber,STONE:_s,flip}=K, conc={tw:2.3,th:.85,cols:CONC,mt:m.any};
  [[PX0,PX1,PZ0,PZ1],[WX0,WX1,WZ0,WZ1],[NX0,NX1,NZ0,NZ1],[CX0,CX1,CZ0,CZ1]].forEach(([a,b,c,d],i)=>{ const y=i<3?P0:.4; block(a,b,c,d,0,y,m.slab); skin(face('x',b),c+.05,d-.05,.02,y,conc); skin(face('z',d),a+.05,b-.05,.02,y,conc); skin(flip(face('x',a)),c+.05,d-.05,.02,y,conc); skin(flip(face('z',c)),a+.05,b-.05,.02,y,conc); });
  block(WX1,WX1+BD,BAYW[0],BAYW[1],0,P0,m.slab); block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,P0,m.slab);
  studs(WX0+.1,WX1-.1,WZ0,6,0,1,{deck:0}); studs(PX0+.1,PX1-.1,PZ0+.1,PZ1-.1,0,1,{deck:0});
  // anchor bolts and stub walls along the north wing, stone and lumber in the court
  { const L=[]; for(let x=NX0+1;x<NX1;x+=2.4) [NZ0+.2,NZ1-.2].forEach(z=>bb(L,x-.05,x+.05,P0,P0+.4,z-.05,z+.05,[90,96,100])); [[CX0+.3,CZ0+.3],[CX1-.3,CZ0+.3],[CX0+.3,CZ1-.3],[CX1-.3,CZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); }
  lumber(2,-2,6,'x'); lumber(2,1,6,'x',2); lumber(-3,4,5,'z'); pallets(9,-4,6,[176,164,144],.8); pallets(-4,14,3,[92,98,108],.7); siteboard(17,4,0);
},

// 2: every mass framed to the eaves, floor by floor, trusses on the west wing, scaffold up the court face, breezeway stairs in
build2(H){
  const {m,block,face,skin,CONC,siteboard,scaffold,bb,mesh,shade,pick}=H, K=kit(H), {studs,trusses,osb,stone,breeze,flip,pallets,lumber}=K, conc={tw:2.3,th:.85,cols:CONC,mt:m.any};
  [[PX0,PX1,PZ0,PZ1],[WX0,WX1,WZ0,WZ1],[NX0,NX1,NZ0,NZ1]].forEach(([a,b,c,d])=>{ block(a,b,c,d,0,P0,m.slab); skin(face('x',b),c+.05,d-.05,.02,P0,conc); skin(face('z',d),a+.05,b-.05,.02,P0,conc); });
  block(CX0,CX1,CZ0,CZ1,0,.4,m.slab); block(WX1,WX1+BD,BAYW[0],BAYW[1],0,P0,m.slab); block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,P0,m.slab);
  studs(PX0+.1,PX1-.1,PZ0+.1,PZ1-.1,0,5); studs(WX0+.1,WX1-.1,WZ0+.1,WZ1-.1,0,4); studs(NX0+.1,NX1-.1,NZ0+.1,NZ1-.1,0,4,{top:0}); studs(WX1,WX1+BD,BAYW[0],BAYW[1],0,4,{deck:0}); studs(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,3,{deck:0});
  trusses(WX0,WX1,WZ0,WZ1,E,RISE,'z'); trusses(NX0,NX1,NZ0,NZ1,E,RISE,'x');
  // pavilion hip rafters
  K.C.roofframe(K.pspec());
  // first sheathing and stone low on the west wing court face, scaffold along it
  const F=face('x',WX1); osb(F,WZ0+.1,WB[0],P0,P0+2*FL); osb(F,WB[1],BAYW[0],P0,P0+2*FL,{holes:[[-5.6-.8,-5.6+.8,P0+1,P0+3],[-3.2-.8,-3.2+.8,P0+1,P0+3]]}); stone(F,WZ0+.1,WB[0],.35,P0+FL,{holes:[[-5.6-.8,-5.6+.8,P0+.8,P0+2.6],[-3.2-.8,-3.2+.8,P0+.8,P0+2.6]]});
  osb(face('z',WZ1),WX0+.1,WX1-.1,P0,P0+FL);
  breeze('z',WB[0],WB[1],WX0+.1,WX1-.1,.3); breeze('x',NB[0],NB[1],NZ0+.1,NZ1-.1,.3);
  scaffold(face('z',NZ1),NX0+.5,NB[0]-.3,E-2.5); lumber(2,6,6,'x'); pallets(6,10,5,[92,98,108],.7); pallets(10,14,3,[176,164,144],.8); siteboard(17,4,0);
},

// 3: closed in and mostly clad; north wing court face still in house wrap, north roof half shingled, cupola still a frame
build3(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,scaffold,trim,at,GEO,add,THREE}=H, K=kit(H), {flip,paint,lap,stone,punch,slider,balcony,boards,gutter,groof,breeze,wrap,osb,trusses,studs}=K, C=K.C;
  const YS=[0,1,2,3].map(wy);
  block(PX0,PX1,PZ0,PZ1,0,PE,m.black); block(WX0,WX1,WZ0,WB[0],0,E,m.black); block(WX0,WX1,WB[1],WZ1,0,E,m.black); block(WX0,WX1,WB[0],WB[1],E-.5,E,m.black);
  block(NX0,NB[0],NZ0,NZ1,0,E,m.black); block(NB[1],NX1,NZ0,NZ1,0,E,m.black); block(NB[0],NB[1],NZ0,NZ1,E-.5,E,m.black); block(WX1,WX1+BD,BAYW[0],BAYW[1],0,E,m.black); block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,E,m.black);
  { const L=[]; [[WX0-.15,WX1+.15,WZ0,WZ1+.15],[NX0,NX1+.15,NZ0-.15,NZ1+.15],[PX0-.15,PX1,PZ0-.15,PZ1]].forEach(([a,b,c,d])=>bb(L,a,b,0,.35,c,d,[150,146,138])); mesh(L); }
  // west wing: finished outside
  { const F=face('x',WX1), wz=WCZ.filter(z=>z<WB[0]||z>WB[1]); const h0=punch(F,wz,[wy(0)]), h1=punch(F,wz.filter(z=>z!==WCZ[2]),YS.slice(1)), hs=[1,2,3].map(f=>slider(F,WCZ[2],P0+f*FL+.1,2.2)), holes=[...h0,...h1,...hs,[WB[0],WB[1],0,E+1],[BAYW[0],BAYW[1],0,E+1]];
    stone(F,WZ0+.05,WZ1-.05,.35,P0+FL,{holes}); lap(F,WZ0+.05,WZ1-.05,P0+FL,E-.5,{holes}); boards(F,WZ0,WB[0],E,{}); boards(F,WB[1],WZ1,E,{}); [1,2].forEach(f=>balcony(F,WCZ[2],P0+f*FL)); gutter(F,WZ0,WZ1,E);
    const G=face('x',WX1+BD), c=(BAYW[0]+BAYW[1])/2, hb=punch(G,[c-1.4,c+1.4],YS.slice(1),1.2,1.8); wrap(G,BAYW[0]+.05,BAYW[1]-.05,.35,E,{holes:[...hb,[c-1.1,c+1.1,0,2.9]]}); groof(WX1-2.6,WX1+BD,BAYW[0],BAYW[1],E,2.9,'x',{ov:.5,eo:.5,ends:[0,1]});
    breeze('z',WB[0],WB[1],WX0,WX1,E-.5);
    const Z=face('z',WZ1), cx=(WX0+WX1)/2, h=punch(Z,GXN,YS,1.3,1.8,{shut:1}), hz=[1,2,3].map(f=>slider(Z,cx,P0+f*FL+.1,2.2)); stone(Z,WX0+.05,WX1-.05,.35,P0+FL,{holes:h}); lap(Z,WX0+.05,WX1-.05,P0+FL,E,{holes:[...h,...hz]}); boards(Z,WX0,WX1,E,{});
    wrap(Z,WX0+.2,WX1-.2,E,E+RISE-.2,{top:x=>E+RISE-.15-Math.abs(x-cx)/6*RISE,lmin:.8,lmax:1.2}); groof(WX0,WX1,WZ0,WZ1,E,RISE,'z',{ov:.8,ends:[0,1]}); }
  // north wing: court face in white wrap above a stone ground floor, windows set, no balconies yet
  { const F=face('z',NZ1), wx=WCN.filter(x=>x<NB[0]||x>NB[1]); const h0=punch(F,wx,YS), hs=[1,2,3].map(f=>slider(F,WCN[2],P0+f*FL+.1,2.2)), holes=[...h0,...hs,[NB[0],NB[1],0,E+1],[BAYN[0],BAYN[1],0,E+1]];
    stone(F,NX0+.05,NB[0],.35,P0+FL,{holes}); wrap(F,NX0+.05,NX1-.05,P0+FL,E-.1,{holes}); wrap(F,NB[1],NX1-.05,.35,P0+FL,{holes}); breeze('x',NB[0],NB[1],NZ0,NZ1,E-.5);
    const G=face('z',NZ1+BD); wrap(G,BAYN[0]+.05,BAYN[1]-.05,.35,E); groof(BAYN[0],BAYN[1],NZ1-2.6,NZ1+BD,E,2.9,'z',{ov:.5,eo:.5,ends:[0,1]});
    const X=face('x',NX1), cz=(NZ0+NZ1)/2, h=punch(X,GZW,YS,1.3,1.8); osb(X,NZ0+.05,NZ1-.05,.35,E,{holes:[...h,[cz-1.3,cz+1.3,.3,E]]}); X.bx(cz-1.3,cz+1.3,.35,E,-.05,.02,m.black); scaffold(X,NZ0+.4,NZ1-.4,E-1.5,.4);
    // north roof: bare rafters ahead of the tiles
    trusses(NX0,NX1,NZ0,NZ1,E,RISE,'x',{part:.5}); }
  // pavilion: clad and roofed, cupola still a timber frame
  { const FX=face('x',PX1), FZ=face('z',PZ1), Y5=[0,1,2,3,4].map(wy); [[FX,PZ0,PZ1],[FZ,PX0,PX1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b])=>{ const h=punch(F,BKP,Y5,1.3,1.8,{shut:1}); stone(F,a+.05,b-.05,.35,P0+FL,{holes:h}); lap(F,a+.05,b-.05,P0+FL,PE,{holes:h}); boards(F,a,b,PE,{}); gutter(F,a,b,PE,.8); });
    const cx=(PX0+PX1)/2, cz=(PZ0+PZ1)/2; C.tileroof(K.pspec()); { const L=[],h2=CU/2,y0=CUY; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b])=>bb(L,cx+a*h2-.12,cx+a*h2+.12,y0,y0+3.4,cz+b*h2-.12,cz+b*h2+.12,[214,184,138])); bb(L,cx-h2-.1,cx+h2+.1,y0+3.3,y0+3.5,cz-h2-.1,cz+h2+.1,[204,174,128]); bb(L,cx-h2,cx+h2,y0-.1,y0+.1,cz-h2,cz+h2,[188,160,110]); mesh(L,paint); } }
  // north and west back walls, clubhouse walls up under bare trusses
  { const B=flip(face('x',WX0)), hb=punch(B,BKW,YS); lap(B,WZ0+.05,WZ1-.05,P0+FL,E,{holes:hb}); stone(B,WZ0+.05,WZ1-.05,.35,P0+FL,{holes:hb}); const N=flip(face('z',NZ0)), hn=punch(N,BKN,YS); wrap(N,NX0+.05,NX1-.05,.35,E,{holes:hn}); }
  { block(CX0,CX1,CZ0,CZ1,0,CH,m.black); [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>osb(F,a+.05,b-.05,.3,CH)); trusses(CX0,CX1,CZ0,CZ1,CH,2.6,'x'); K.moon(0); }
  siteboard(17,4,0);
},

// destroyed 1: roofs burnt off, siding charred and torn to ragged heights, cupola fallen into the court, stair towers still standing
destroyed1(H){
  const {m,face,block,bb,mesh,shade,pick,rubble,scorch,trim,at,GEO,add,THREE,BURNT,R,J,bg,PI}=H, K=kit(H), {flip,paint,breeze}=K, C=K.C;
  scorch(WX0,WX1+2,WZ0,WZ1); scorch(NX0,NX1,NZ0,NZ1+2); scorch(PX0,PX1,PZ0,PZ1); scorch(CX0-1,CX1+3,CZ0-1,CZ1+1);
  const sw=s=>Math.sin(s*.7)*1.6+Math.sin(s*.23)*2.2;
  // charred walls in courses: the stone ground floor grimed but whole, the lap siding above it sage at the foot and
  // smoke-black toward the ragged top, every window a burnt-out hole with soot licked up over it
  const SG=[[184,179,168],[172,167,156],[192,187,176]], CH=[[62,64,60],[56,58,54],[68,70,64]], STN=[[98,102,101],[88,92,92],[108,111,109]];
  const L=[],Hh=[];
  const mix=(a,b,q)=>a.map((v,i)=>v+(b[i]-v)*q);
  const wall=(F,s0,s1,hf,{cut=null}={})=>{ const n=Math.max(1,Math.round((s1-s0)/1.2)),e=(s1-s0)/n;
    for(let i=0;i<n;i++){ const a=s0+i*e,c=a+e/2; if(cut&&c>cut[0]&&c<cut[1]) continue; const top=Math.max(P0+.4,hf(c)+J(.6));
      for(let y=0;y<top-.02;y+=y<P0+FL-.01?.5:.42){ const y1=Math.min(top,y+(y<P0+FL-.01?.5:.42)), st=y<P0+FL-.01, q=st?.15:Math.min(1,Math.max(0,(y-P0-FL)/Math.max(1.5,top-P0-FL))*1.1+.15);
        F.bb(L,a+.03+(st?0:J(.08)),a+e-.03,y+.03,y1,-.5,.06+R()*.03,shade(st?pick(STN):mix(pick(SG),pick(CH),q),.05)); }
      // the window of each floor this strip still reaches
      for(let f=1;f<4;f++){ const y=wy(f); if(y+.9<top&&(i%2===1)) { F.bb(Hh,c-.6,c+.6,y-.9,y+.9,.08,.11,shade([20,18,16],.15)); F.bb(Hh,c-.7,c+.7,y+.9,Math.min(top,y+1.6),.08,.1,shade([40,38,34],.15)); } } } };
  // west wing: court face torn open at the breezeway, a gable end still standing on the street end
  wall(face('x',WX1),WZ0,WZ1,s=>9+sw(s)-(s>12?4:0),{cut:WB}); wall(face('z',WZ1),WX0,WX1,s=>E+RISE*(1-Math.abs(s-(WX0+WX1)/2)/((WX1-WX0)/2))*.85-.4); wall(flip(face('x',WX0)),WZ0,WZ1,s=>10+sw(s));
  // north wing and the pavilion, tallest, its top floor open to the sky
  wall(face('x',NX1),NZ0,NZ1,s=>E+RISE*(1-Math.abs(s-(NZ0+NZ1)/2)/((NZ1-NZ0)/2))*.8-.6); wall(face('z',NZ1),NX0,NX1,s=>8.5+sw(s),{cut:NB}); wall(flip(face('z',NZ0)),NX0,NX1,s=>9.5+sw(s));
  [[face('x',PX1),PZ0,PZ1],[face('z',PZ1),PX0,PX1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b],i)=>wall(F,a,b,s=>13.5+sw(s)*1.2-(i===1?Math.max(0,s+12)*.9:0)));
  mesh(L,paint); mesh(Hh); L.length=0;
  // inside: black voids behind the walls, charred floor plates, roof trusses left standing on both wings
  { const V=[],P=[]; [[WX0+.5,WX1-.5,WZ0+.5,WZ1-.5],[NX0+.5,NX1-.5,NZ0+.5,NZ1-.5],[PX0+.5,PX1-.5,PZ0+.5,PZ1-.5]].forEach(([a,b,c,d])=>{ bb(V,a,b,0,P0+.3,c,d,[26,24,22]); [P0+FL,P0+2*FL].forEach(y=>{ for(let k=0;k<6;k++){ const u=a+1.5+(b-a-3)*R(),v=c+1.4+(d-c-2.8)*R(); bb(P,u-1.4,u+1.4,y-.25,y,v-1.2,v+1.2,shade(pick(BURNT),.2)); } }); });
    // torn tile roofs hang on over both street ends and the pavilion
    C.brokenroof({...K.rspec(WX0,WX1,WZ0,WZ1,E,RISE,'z'),z0:8.6,keep:.42,sag:.8,drop:3}); C.brokenroof({...K.rspec(NX0,NX1,NZ0,NZ1,E,RISE,'x'),x0:8.8,keep:.42,sag:.8,drop:3}); C.brokenroof({...K.pspec(),y:PE-1.4,h:PR-1,keep:.34,sag:.8,drop:5});
    mesh(V); mesh(P); }
  breeze('z',WB[0],WB[1],WX0+.4,WX1,2.4,1,1); breeze('x',NB[0],NB[1],NZ0+.4,NZ1,2.4,1,1);
  // the cupola, knocked off and lying in the court on its side, smoke-stained, a scrap of team band on its base
  { const g=H.group(-4.2,1.6,-3.6); g.rotation.set(.2,.7,1.15); const Cu=[],h2=CU/2; Cu.push([at(GEO(CU,3.4,CU),0,0,0),[96,50,42]]); for(let i=0;i<7;i++) Cu.push([at(GEO(CU-.6,.12,.2),0,-1+i*.3,h2+.05),[84,40,32]]); Cu.push([at(new THREE.ConeGeometry(h2*1.6,1.8,4).rotateY(PI/4),0,2.5,0),[84,88,90]]); const q=add(H.merge(Cu),m.any,0,0,0,g); q.castShadow=true; add(new THREE.BoxGeometry(CU+.1,.25,1.2),m.team,0,-1.3,h2-.55,g); }
  // clubhouse: stone piers knee high, one pergola post
  { const P=[]; [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>{ for(let s=a+.05;s<b-.3;s+=1.1){ const hh=1.2+Math.max(0,Math.sin(s*1.3))*1.6+J(.3); for(let y=0;y<hh;y+=.5) F.bb(P,s,s+1.05,y+.03,Math.min(hh,y+.5),-.5,.05,shade(pick(STN).map(v=>v*.8),.06)); } }); bb(P,CX1+3.3,CX1+3.6,0,3.3,CZ0+.45,CZ0+.75,[70,66,62]); mesh(P,paint); }
  rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.4,160,{ember:.08}); rubble(NX0+.5,NX1-.5,NZ0+.5,NZ1-.5,3.4,170,{ember:.08}); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,4.4,90,{ember:.1}); rubble(CX0,CX1,CZ0,CZ1,1.4,40); K.moon(0,s=>1.0+Math.max(0,-2-s)*.55+Math.sin(s*3)*.3); C.tilefall(WX1,WX1+3,WZ0+1,WZ1-1,60,C.GREY_TILE,.2); C.tilefall(NX0+3,NX1-1,NZ1,NZ1+3,60,C.GREY_TILE,.2); tileheap(H,C,CX0,CX1,CZ0,CZ1,40,C.GREY_TILE,1);
  trim(face('x',NX1),NZ0+1,NZ0+5.5,8.2,.3);
},

// destroyed 2: low heaps on the L of the wings, a stub of stone wall, the toppled cupola, one stair flight
destroyed2(H){
  const {m,face,bb,mesh,shade,pick,broken,rubble,scorch,at,GEO,add,THREE,BURNT}=H, K=kit(H), {flip,BS,BSIDE,paint}=K, C=K.C;
  scorch(WX0,WX1+2,WZ0,WZ1); scorch(NX0,NX1,NZ0,NZ1+2); scorch(PX0,PX1,PZ0,PZ1); scorch(CX0-1,CX1+1,CZ0-1,CZ1+1);
  broken(face('x',WX1),WZ0,WZ1,s=>1.2+Math.max(0,Math.sin(s*.4))*2.4,{cols:BS,t:.6,w:.8}); broken(face('z',NZ1),NX0,NX1,s=>1.0+Math.max(0,Math.sin(s*.5+1))*2.2,{cols:BS,t:.6,w:.8}); broken(face('x',PX1),PZ0,PZ1,s=>3.0+Math.sin(s)*1.0,{cols:BSIDE}); broken(face('z',PZ1),PX0,PX1,s=>2.8+Math.sin(s*1.3)*.9,{cols:BSIDE});
  heap(H,WX0,WX1,WZ0,WZ1,2.4,220); heap(H,NX0,NX1,NZ0,NZ1,2.4,220); heap(H,PX0,PX1,PZ0,PZ1,3.2,130); heap(H,CX0,CX1,CZ0,CZ1,1.1,50);
  tileheap(H,K.C,WX0,WX1+2,WZ0,WZ1,110,K.C.GREY_TILE,1.6); tileheap(H,K.C,NX0,NX1,NZ0,NZ1+2,110,K.C.GREY_TILE,1.6); tileheap(H,K.C,CX0,CX1,CZ0,CZ1,40,K.C.GREY_TILE,.8);
  // the lantern, charred, tipped against the heap
  { const g=H.group(-4.2,0,-3.6); g.rotation.set(.15,.7,1.5); g.scale.set(.8,.8,.8); const L=[]; L.push([at(GEO(CU,3.4,CU),0,0,0),[104,48,38]]); for(let i=0;i<7;i++) L.push([at(GEO(CU-.6,.12,.2),0,-1+i*.3,CU/2+.05),[70,66,62]]); L.push([at(new THREE.ConeGeometry(CU*.8,1.8,4).rotateY(Math.PI/4),0,2.6,0),[54,58,62]]); const q=add(H.merge(L),m.any,0,0,0,g); g.updateMatrixWorld(true); const bx3=new THREE.Box3().setFromObject(q); g.position.y+=.05-bx3.min.y; }
  // one steel stair flight left standing against the west wing breezeway
  { const L=[],z0=WB[0]+.7,z1=WB[1]-.7; for(let k=0;k<14;k++){ const t=k/14; bb(L,WX1-1.5,WX1-.3,.25+t*2.9,.37+t*2.9,z0+(z1-z0)*t,z0+(z1-z0)*(t+1/14),[150,148,144]); } L.push([H.bg([WX1-.25,.2,z0],[WX1-.25,3.1,z1],.09,.09,4),[110,108,104]]); mesh(L); }
},
}); }
