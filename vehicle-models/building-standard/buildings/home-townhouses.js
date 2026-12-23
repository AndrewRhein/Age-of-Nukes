// Townhouses (city style `home-townhouses`), 2 × 2 tiles. Replaces B-095.
// Shape comes from the job: a row of three attached city houses, each one bay of its own. A brownstone with a
// two-storey bay and a bracketed cornice, a red brick house with a slate mansard and dormers, a buff brick house
// with a three-storey oriel and a glass roof room. High stoops with iron rails step down to the street on the
// sunlit +X front; party-wall chimney stacks and a tall end chimney break the skyline.
{
// ---------- shared by every state (metres) ----------
const XF=6.4, XB=-7.4, XM=-3.4, BASE=2.0, MT=17.6, MI=1.1;              // front and rear wall, parlour floor, mansard top and inset
const HS=[{z0:-9.9,z1:-3.3,E:12.9,nf:3,el:5.7,ne:1,cols:[-8.5,-6.6,-4.7],door:0},  // brownstone
          {z0:-3.3,z1:3.3,E:12.9,nf:3,el:9.3,ne:2,cols:[-1.9,0,1.9],door:2},      // red brick, mansard above
          {z0:3.3,z1:9.9,E:16.2,nf:4,el:9.3,ne:2,cols:[4.7,6.6,8.5],door:0}];     // buff brick
const FLY=[2.0,5.7,9.3,12.9,16.2], WROW=[[2.75,2.45],[6.3,2.35],[9.85,2.2],[13.4,1.95]]; // floor levels; window bottom and height per floor
const ABAY=[-7.55,-3.75], AB=1.1, CBAY=[5.65,9.45], CB=.95;     // brownstone bay (floors 0-1), buff oriel (floors 1-3)
const CHX=[-1.6,.6], CHO=.75, CHT=21.0;                         // end chimney breast on the +Z wall: span, depth, top
const STP=[1.1,8,.25,.4], SW=.95;                               // stoop: landing depth, risers, rise, run; half width
const STOOPX=XF+STP[0]+(STP[1]-1)*STP[3];                       // front edge of the stoops

const BROWN=[[118,82,64],[108,74,58],[128,90,70],[114,80,62]], RED=[[152,70,50],[140,62,46],[162,80,58],[134,60,45]], BUFF=[[214,192,152],[204,180,142],[222,202,164],[196,174,138]];
const GRAN=[[160,158,152],[146,144,140],[170,168,162],[152,150,146]], CREAM=[232,226,210], IRON=[36,38,40], SLATE=[[78,86,96],[88,96,106],[70,78,88],[96,102,110]];
const DECKC=[[76,78,80],[68,70,72],[84,86,88],[72,74,77]], WALLS=[BROWN,RED,BUFF], DOORS=[[46,76,60],[36,58,92],[30,32,34]], LT=[255,222,150];

// ---------- local parts ----------
const kit=H=>{ const {m,THREE,V,R,J,bb,shade,pick,mesh,glaze,GEO,at,bg}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.08&&D-C>.08); return P; };
  // brick and stone in running bond: every unit its own shade, thin dark joint
  const courses=(F,s0,s1,y0,y1,{w=.9,h=.42,cols,mt=m.any,holes=[],top=null,d=.13,g=.05,sh=.22,vary=.15}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*e; let s=s0-(j%2)*w*.5; while(s<s1-.02){ const ww=w*(1+J(vary)),a=Math.max(s0,s),b=Math.min(s1,s+ww); s+=ww; const up=top?Math.min(c+e,top((a+b)/2)):c+e; if(up-c<.1||b-a<.08) continue; const q=shade(pick(cols),sh); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+g/2,B-g/2,C+g/2,D-g/2,.02,d+R()*.03,q)); } } mesh(L,mt); };
  // small lapped tiles on a slope: o is the top corner, u runs along the eave, v runs down the slope
  const tiles=(o,u,v,{w=.75,h=.5,cols=SLATE,mt=m.any,lift=.2}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); if(n.y<0) n.negate(); const B=new THREE.Vector3().crossVectors(e,n),M=new THREE.Matrix4().makeBasis(e,n,B),fl=B.dot(d)<0?-1:1,L=[],rows=Math.max(1,Math.round(lv/h)),nc=Math.max(1,Math.round(lu/w)),cw=lu/nc,rh=lv/rows;
    for(let j=0;j<rows;j++) for(let i=-(j%2);i<nc;i++){ const a=Math.max(0,i*cw+(j%2)*cw/2),b=Math.min(lu,(i+1)*cw+(j%2)*cw/2); if(b-a<.15) continue; const g=GEO(b-a-.07,.12,rh+.14); g.applyMatrix4(new THREE.Matrix4().makeRotationX(fl*.1+J(.03))).applyMatrix4(M); const P=O.clone().addScaledVector(e,(a+b)/2).addScaledVector(d,(j+.5)*rh).addScaledVector(n,lift); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(cols),.22)]); }
    mesh(L,mt); const g=GEO(lu,.16,lv); g.applyMatrix4(M); const C=O.clone().addScaledVector(U,.5).addScaledVector(D,.5).addScaledVector(n,.02); g.translate(C.x,C.y,C.z); H.add(g,m.black); };
  // thin team band: dark backing, segmented team strip
  const band=(F,s0,s1,y,d=.32)=>{ F.bx(s0,s1,y-.15,y+.15,0,d,m.black); const L=[],n=Math.max(1,Math.round((s1-s0)/.9)),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.06,s0+(i+1)*w-.06,y-.1,y+.1,.05,d+.05,[1,1,1]); H.add(H.merge(L.map(e=>e[0])),m.team); };
  // two-over-two sash with casing, sill and a stone lintel
  const sash=(F,s,y0,w,h,{warm=.07,cas=CREAM,head=null,sill=CREAM,ny=2}={})=>{ glaze(F,s-w/2,s+w/2,y0,y0+h,2,ny,{warm,fr:0,d:.03}); const L=[]; F.bb(L,s-w/2-.13,s-w/2,y0,y0+h,0,.24,cas); F.bb(L,s+w/2,s+w/2+.13,y0,y0+h,0,.24,cas); F.bb(L,s-w/2,s+w/2,y0+h*.5-.06,y0+h*.5+.06,0,.2,cas);
    F.bb(L,s-w/2-.26,s+w/2+.26,y0-.2,y0,0,.42,sill); if(head) F.bb(L,s-w/2-.3,s+w/2+.3,y0+h,y0+h+.42,0,.34,head); mesh(L); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.18,s+.18,y-.1,y+.55,0,.42,IRON); F.bb(Q,s-.13,s+.13,y,y+.42,.06,.46,LT); mesh(L); mesh(Q,m.sign); };
  // flat roof: dark membrane laid in small lapped sheets
  const deck=(x0,x1,z0,z1,y)=>{ H.bx(x0,x1,y-.12,y+.06,z0,z1,m.dark); const L=[],nx=Math.max(1,Math.round((x1-x0)/1.9)),nz=Math.max(1,Math.round((z1-z0)/1.15)),w=(x1-x0)/nx,e=(z1-z0)/nz; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const o=(j%2)*w*.5,a=Math.max(x0,x0+i*w-o),b=Math.min(x1,x0+(i+1)*w-o); L.push([H.at(GEO(b-a-.06,.08,e-.06),(a+b)/2,y+.1+R()*.02,z0+(j+.5)*e),shade(pick(DECKC),.2)]); if(i===nx-1&&o) L.push([H.at(GEO(o-.06,.08,e-.06),x1-o/2,y+.1,z0+(j+.5)*e),shade(pick(DECKC),.2)]); } mesh(L); };
  return {flip,cut,courses,tiles,band,sash,lamp,deck}; };

// openings in a house front: windows per floor, the door, and the bay
const holes=(h,i)=>{ const P=[]; WROW.forEach(([y,t],f)=>{ if(f>=h.nf) return; h.cols.forEach((c,k)=>{ if(f===0&&k===h.door) return; if(i===0&&f<2&&k>0) return; if(i===2&&f>0&&k>0) return; P.push([c-.62,c+.62,y,y+t]); }); }); const d=h.cols[h.door]; P.push([d-.85,d+.85,BASE,5.15]); return P; };

registerBuilding({ id:'home-townhouses', name:'Townhouses', role:'Row of three attached city homes · 2 × 2 tiles', dist:56, ty:8.2, seed:951,

build(H){
  const {m,face,block,frustum,bb,bx,bg,mesh,shade,pick,glaze,stairs,cy,at,GEO,R,J}=H, K=kit(H), {flip,courses,tiles,band,sash,lamp}=K;
  const X=face('x',XF), RB=flip(face('x',XB)), RM=flip(face('x',XM)), L=[], Q=[];
  // ---------- the three houses: tall front block, lower rear extension ----------
  HS.forEach((h,i)=>{ const {z0,z1,E,el,ne}=h, C=WALLS[i], top=E;
    block(XM,XF,z0,z1,0,E,m.dark); block(XB,XM,z0,z1,0,el,m.dark); K.deck(XB,XM,z0,z1,el); bx(XB,XB+.3,el,el+.55,z0,z1,m.slab); bb(L,XB-.12,XB+.42,el+.55,el+.7,z0,z1,CREAM);
    courses(X,z0,z1,0,BASE,{w:1.35,h:.5,cols:i===0?BROWN:GRAN,holes:h.cols.filter((c,k)=>k!==h.door&&!(i===0&&k>0)).map(c=>[c-.55,c+.55,.55,1.6])});
    courses(X,z0,z1,BASE,top,{cols:C,w:i===0?1.3:.9,h:i===0?.55:.42,holes:holes(h,i)});
    courses(RB,z0,z1,0,el,{cols:C,holes:h.cols.flatMap(c=>WROW.slice(0,ne).map(([y,t])=>[c-.55,c+.55,y,y+t*.9]))}); courses(RM,z0,z1,el,E,{cols:C,holes:h.cols.flatMap(c=>WROW.slice(ne,h.nf).map(([y,t])=>[c-.55,c+.55,y,y+t*.9]))});
    // windows
    WROW.forEach(([y,t],f)=>h.cols.forEach((c,k)=>{ if(f===0&&k===h.door) return; if(i===0&&f<2&&k>0) return; if(i===2&&f>0&&k>0) return; if(f>=h.nf) return; sash(X,c,y,1.24,t,{head:i===0?shade(BROWN[0],.1):i===1?[214,206,190]:[230,224,208],cas:i===0?[226,220,204]:CREAM}); }));
    h.cols.forEach(c=>{ WROW.slice(0,ne).forEach(([y,t])=>sash(RB,c,y,1.1,t*.9,{warm:.06})); WROW.slice(ne,h.nf).forEach(([y,t])=>sash(RM,c,y,1.1,t*.9,{warm:.06})); }); h.cols.filter((c,k)=>k!==h.door&&!(i===0&&k>0)).forEach(c=>sash(X,c,.55,1.1,1.05,{ny:1,head:null}));
    // door with transom, surround and lamp
    { const d=h.cols[h.door], D=DOORS[i]; glaze(X,d-.8,d+.8,4.45,5.1,3,1,{warm:.5,fr:0,d:.03}); X.bb(L,d-.8,d+.8,BASE,4.4,.02,.12,D); [-.4,.4].forEach(o=>{ X.bb(L,d+o-.34,d+o+.34,BASE+.25,BASE+1.2,.12,.18,shade(D,.1)); X.bb(L,d+o-.34,d+o+.34,BASE+1.45,4.1,.12,.18,shade(D,.1)); }); X.bb(L,d-.03,d+.03,BASE,4.4,.12,.2,IRON);
      if(i===0){ X.bb(L,d-1.25,d+1.25,5.2,5.75,0,.6,shade(BROWN[2],.08)); X.bb(L,d-1.35,d+1.35,5.75,5.95,0,.7,shade(BROWN[2],.08)); [-1,1].forEach(o=>X.bb(L,d+o*1.02-.18,d+o*1.02+.18,4.4,5.2,0,.5,shade(BROWN[2],.08))); }
      if(i===1){ X.bb(L,d-1.05,d+1.05,5.1,5.55,0,.36,[214,206,190]); X.bb(L,d-.22,d+.22,5.05,5.75,0,.42,[230,224,210]); [-1,1].forEach(o=>X.bb(L,d+o*.95-.12,d+o*.95+.12,BASE,5.1,0,.3,[214,206,190])); }
      if(i===2){ [-1,1].forEach(o=>X.bb(L,d+o*1.0-.2,d+o*1.0+.2,BASE,5.2,0,.36,CREAM)); X.bb(L,d-1.3,d+1.3,5.2,5.55,0,.5,CREAM); H.extrude([[d-1.3,5.55],[d+1.3,5.55],[d,6.25]],.45,m.white,0,H.root,0).rotation.y=0; }
      lamp(X,d+(h.door?-1.45:1.45),3.6); }
    // stoop: stone landing and steps, iron rails
    { const d=h.cols[h.door], s0=d-SW, s1=d+SW, col=i===0?BROWN[1]:GRAN[0]; X.bb(L,s0,s1,0,BASE,0,STP[0],shade(col,.1)); X.bb(L,s0-.05,s1+.05,BASE-.12,BASE+.02,0,STP[0]+.08,shade(col,.06)); stairs(X,s0,s1,STP[0],STP[1]-1,STP[2],STP[3],col);
      const d1=STOOPX; [s0+.1,s1-.1].forEach(s=>{ L.push([bg([XF+.05,BASE+.95,s],[XF+STP[0],BASE+.95,s],.05,.05,4),IRON],[bg([XF+STP[0],BASE+.95,s],[d1-.15,.9,s],.05,.05,4),IRON]); for(let k=0;k<=STP[1]-1;k++){ const x=XF+STP[0]+k*STP[3], y=STP[2]*(STP[1]-1-k); L.push([bg([x,y,s],[x,y+.95+(k?0:BASE-y-.0),s],.035,.035,4),IRON]); } L.push([bg([d1-.15,0,s],[d1-.15,1.15,s],.12,.12,6),IRON],[at(new H.THREE.SphereGeometry(.15,8,6),d1-.15,1.2,s),[180,150,80]]); }); }
    band(X,z0,z1,E-.55,.34); band(RM,z0,z1,E-.55,.3);
    // party walls show as a thin stone coping strip on the front
    X.bb(L,z0,z0+.12,BASE,E,0,.24,shade(GRAN[2],.06));
  });
  // ---------- brownstone: two-storey bay, bracketed cornice, roof with solar and hatch ----------
  { const h=HS[0],E=h.E,[a,b]=ABAY,x1=XF+AB,F=face('x',x1),S0=flip(face('z',a)),S1=face('z',b); block(XF,x1,a,b,0,FLY[2],m.dark);
    courses(F,a,b,0,BASE,{w:1.35,h:.5,cols:BROWN,holes:[[-6.6-.55,-6.6+.55,.55,1.6],[-4.7-.55,-4.7+.55,.55,1.6]]}); courses(F,a,b,BASE,FLY[2],{w:1.3,h:.55,cols:BROWN,holes:[-6.6,-4.7].flatMap(c=>[[c-.62,c+.62,2.75,5.2],[c-.62,c+.62,6.3,8.65]])});
    [S0,S1].forEach(G=>courses(G,XF,x1,0,FLY[2],{w:.55,h:.55,cols:BROWN,holes:[[XF+.25,x1-.25,2.9,5.1],[XF+.25,x1-.25,6.4,8.5]]})); [S0,S1].forEach(G=>{ glaze(G,XF+.25,x1-.25,2.9,5.1,1,2,{fr:0,d:.03}); glaze(G,XF+.25,x1-.25,6.4,8.5,1,2,{fr:0,d:.03}); });
    [-6.6,-4.7].forEach(c=>{ sash(F,c,2.75,1.24,2.45,{head:shade(BROWN[0],.1),cas:[226,220,204]}); sash(F,c,6.3,1.24,2.35,{head:shade(BROWN[0],.1),cas:[226,220,204]}); sash(F,c,.55,1.1,1.05,{ny:1}); });
    bb(L,XF,x1+.35,FLY[1]-.3,FLY[1],a-.15,b+.15,shade(BROWN[2],.06)); bb(L,XF,x1+.45,FLY[2]-.05,FLY[2]+.4,a-.3,b+.3,shade(BROWN[2],.06)); band(F,a,b,FLY[2]-.5,.32);
    tiles([XF+.1,FLY[2]+1.25,a-.2],[0,0,b-a+.4],[x1+.5-XF-.1,-.85,0],{w:.6,h:.4});
    // heavy cornice on brackets
    const Fx=face('x',XF); Fx.bb(L,h.z0-.2,h.z1,E-.25,E+.25,0,.5,shade(BROWN[2],.06)); Fx.bb(L,h.z0-.3,h.z1,E+.45,E+.95,0,1.0,shade(BROWN[2],.06)); Fx.bb(L,h.z0-.3,h.z1,E+.95,E+1.12,0,1.1,shade(BROWN[1],.06)); for(let z=h.z0+.15;z<h.z1-.1;z+=.82){ Fx.bb(L,z,z+.24,E+.05,E+.45,0,.85,shade(BROWN[2],.06)); Fx.bb(L,z,z+.24,E-.45,E+.05,0,.42,shade(BROWN[2],.06)); }
    // flat roof: parapet behind, hatch, vent stacks, a small solar array
    K.deck(XM,XF,h.z0,h.z1,E); bx(XM,XM+.35,E,E+.8,h.z0,h.z1,m.slab); bx(XM,XF,E,E+.8,h.z0,h.z0+.35,m.slab); bx(XM,XF,E,E+.8,h.z1-.3,h.z1,m.slab);
    bx(2.6,4.0,E+.12,E+.9,-9.0,-7.6,m.plateG); bx(2.5,4.1,E+.9,E+1.05,-9.1,-7.5,m.steel);
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) S.push([at(GEO(1.0,.1,1.15),-2.3+i*1.1,E+.95+i*.28,-9.0+j*1.22,0,0,.25),shade([34,52,80],.5)]); mesh(S,m.pane); for(let j=0;j<4;j++){ bb(L,-2.6,.2,E+.12,E+.3,-9.0+j*1.22-.08,-9.0+j*1.22+.08,[190,196,200]); } [-2.6,-.3].forEach(x=>bb(L,x-.08,x+.08,E+.12,E+.9+(x+2.6)*.3,-9.5,-5.2,[190,196,200])); }
  }
  // ---------- red brick: mansard with slate, dormers and cresting ----------
  { const h=HS[1],E=h.E,{z0,z1}=h,Fx=face('x',XF);
    Fx.bb(L,z0,z1,E-.1,E+.3,0,.55,[214,206,190]); Fx.bb(L,z0,z1,E+.3,E+.62,0,.8,[226,218,202]); for(let z=z0+.1;z<z1-.1;z+=.36) Fx.bb(L,z,z+.18,E-.32,E-.1,0,.42,[214,206,190]);
    RM.bb(L,z0,z1,E-.1,E+.5,0,.6,[214,206,190]);
    frustum([[XF,z0],[XF,z1],[XM,z1],[XM,z0]],[[XF-MI,z0],[XF-MI,z1],[XM+MI,z1],[XM+MI,z0]],E+.5,MT,m.dark); K.deck(XM+MI-.1,XF-MI+.1,z0+.05,z1-.05,MT+.06);
    tiles([XF-MI,MT,z0],[0,0,z1-z0],[MI+.3,-(MT-E-.5),0],{w:.62,h:.48}); tiles([XM+MI,MT,z0],[0,0,z1-z0],[-MI-.3,-(MT-E-.5),0],{w:.62,h:.48});
    for(let z=z0+.3;z<z1;z+=.6) L.push([bg([XF-MI+.15,MT+.2,z],[XF-MI+.15,MT+.75,z],.03,.03,4),IRON]); L.push([bg([XF-MI+.15,MT+.75,z0+.2],[XF-MI+.15,MT+.75,z1-.2],.04,.04,4),IRON]);
    h.cols.forEach(c=>{ const x0=XF-MI-.2,x1=XF-.15,y0=E+.75,y1=E+3.45,D=face('x',x1); bx(x0,x1,y0,y1,c-.72,c+.72,m.dark); sash(D,c,y0+.4,.95,1.8,{cas:CREAM,sill:CREAM}); D.bb(L,c-.72,c-.55,y0,y1,0,.1,CREAM); D.bb(L,c+.55,c+.72,y0,y1,0,.1,CREAM); [-1,1].forEach(s=>L.push([at(GEO(1.2,.16,x1-x0+.4),x1-(x1-x0)/2+.1,y1+.35,c+s*.42,s*.62,0,0),shade(SLATE[3],.1)])); D.bb(L,c-.85,c+.85,y1-.05,y1+.12,0,.25,CREAM); });
    // window boxes on the parlour floor
    h.cols.slice(0,2).forEach(c=>{ X.bb(L,c-.7,c+.7,2.25,2.6,.2,.62,[60,72,58]); H.bush(Q,XF+.45,2.6,c,.3,.3,1.1,6); });
  }
  // ---------- buff brick: oriel bay, roof room with rails ----------
  { const h=HS[2],E=h.E,[a,b]=CBAY,x1=XF+CB,F=face('x',x1),S0=flip(face('z',a)),S1=face('z',b),y0=FLY[1]-.2; block(XF,x1,a,b,y0,E-.6,m.dark);
    courses(F,a,b,y0,E-.6,{cols:BUFF,holes:[6.6,8.5].flatMap(c=>WROW.slice(1).map(([y,t])=>[c-.62,c+.62,y,y+t]))}); [S0,S1].forEach(G=>courses(G,XF,x1,y0,E-.6,{w:.5,cols:BUFF,holes:WROW.slice(1).map(([y,t])=>[XF+.2,x1-.2,y+.1,y+t-.1])}));
    [S0,S1].forEach(G=>WROW.slice(1).forEach(([y,t])=>glaze(G,XF+.2,x1-.2,y+.1,y+t-.1,1,2,{fr:0,d:.03}))); [6.6,8.5].forEach(c=>WROW.slice(1).forEach(([y,t])=>sash(F,c,y,1.24,t,{head:[230,224,208]})));
    for(let k=0;k<3;k++){ const z=a+.4+k*(b-a-.8)/2; L.push([bg([XF,y0-1.6,z],[x1-.1,y0,z],.12,.12,4),CREAM]); bb(L,XF,x1,y0-.3,y0,a,b,CREAM); }
    bb(L,XF,x1+.3,E-.6,E-.2,a-.2,b+.2,CREAM); band(F,a,b,E-1.1,.3);
    const Fx=face('x',XF); Fx.bb(L,h.z0,h.z1+.3,E-.2,E+.3,0,.55,CREAM); Fx.bb(L,h.z0,h.z1+.4,E+.3,E+.7,0,.8,[220,214,198]);
    K.deck(XM,XF,h.z0,h.z1,E); bx(XM,XM+.35,E,E+.8,h.z0,h.z1,m.slab); bx(XM,XF,E,E+.8,h.z1-.35,h.z1,m.slab);
    // glass roof room over the stair
    { const r0=-2.8,r1=.4,q0=4.6,q1=7.6,y=E+.12,t=y+2.7; bx(r0,r1,y,y+.4,q0,q1,m.slab); const G1=face('x',r1),G2=face('z',q1); glaze(G1,q0+.1,q1-.1,y+.4,t-.1,3,2,{warm:.3}); glaze(G2,r0+.1,r1-.1,y+.4,t-.1,3,2,{warm:.3}); bx(r0-.2,r1+.2,t,t+.3,q0-.2,q1+.2,m.steel); bx(r0,r1,t+.3,t+.4,q0,q1,m.deck);
      for(let z=h.z0+.6;z<h.z1-.4;z+=1.0) L.push([bg([XF-.4,E+.12,z],[XF-.4,E+1.1,z],.04,.04,4),IRON]); L.push([bg([XF-.4,E+1.1,h.z0+.4],[XF-.4,E+1.1,h.z1-.4],.05,.05,4),IRON]);
      bb(L,2.0,3.3,E+.12,E+1.1,7.8,8.8,[196,200,198]); bb(L,2.05,3.25,E+1.1,E+1.16,7.85,8.75,[60,66,70]); }
  }
  // ---------- end walls, party walls and chimneys ----------
  { const EZ=face('z',HS[2].z1), EN=flip(face('z',HS[0].z0)), E=HS[2].E, [c0,c1]=CHX;
    const zh=[[XF-2.9,XF-1.9],[XM-2.6,XM-1.6]], zw=s=>WROW.slice(1).map(([y,t])=>[s[0],s[1],y,y+t]), pz=(h,x)=>x<XM?h.el+.7:h.E+.8;
    courses(EZ,XB,XF,0,BASE,{w:1.35,h:.5,cols:GRAN}); courses(EZ,XB,XF,BASE,E+.8,{cols:BUFF,top:x=>pz(HS[2],x),holes:[...zw(zh[0]),...zw(zh[1]).slice(0,1),[c0,c1,BASE,E+.8]]}); [[zh[0],3],[zh[1],1]].forEach(([s,n])=>WROW.slice(1,1+n).forEach(([y,t])=>sash(EZ,(s[0]+s[1])/2,y,1.0,t*.9,{head:[230,224,208]})));
    courses(EN,XB,XF,0,BASE,{w:1.35,h:.5,cols:BROWN}); courses(EN,XB,XF,BASE,HS[0].E+.8,{cols:[[132,82,62],[122,74,58],[140,90,68]],top:x=>pz(HS[0],x),holes:zw(zh[0]).slice(0,2)}); WROW.slice(1,3).forEach(([y,t])=>sash(EN,XF-.9,y,1.0,t*.9));
    // tall chimney breast on the end wall: brick steps in, stone cap, pots, team band
    const B=face('z',HS[2].z1+CHO), BS=[flip(face('x',c0)),face('x',c1)]; block(c0,c1,HS[2].z1,HS[2].z1+CHO,0,CHT,m.dark); courses(B,c0,c1,0,CHT,{w:.7,h:.42,cols:BUFF}); BS.forEach(G=>courses(G,HS[2].z1,HS[2].z1+CHO,0,CHT,{w:.38,h:.42,cols:BUFF}));
    bb(L,c0-.15,c1+.15,CHT,CHT+.35,HS[2].z1-.9,HS[2].z1+CHO+.15,CREAM); block(c0,c1,HS[2].z1-.9,HS[2].z1,E+.8,CHT,m.dark); courses(face('x',c1),HS[2].z1-.9,HS[2].z1,E+.8,CHT,{w:.45,cols:BUFF}); band(B,c0,c1,CHT-1.4,.3); [c0+.45,c0+1.1,c0+1.75].forEach(x=>L.push([at(cy(.17,.22,.8,10),x,CHT+.75,HS[2].z1-.1),[178,96,62]]));
    // party-wall stacks
    [[-3.3,18.6,12.4],[3.3,19.6,15.6],[HS[0].z0+.6,15.4,12.4]].forEach(([z,t,b],k)=>{ const x0=-3.4,x1=-1.9,za=z-1.0,zb=z+1.0; block(x0,x1,za,zb,b,t,m.dark); [face('x',x1),flip(face('x',x0))].forEach(G=>courses(G,za,zb,b,t,{w:.7,cols:k===2?BROWN:RED})); [face('z',zb),flip(face('z',za))].forEach(G=>courses(G,x0,x1,b,t,{w:.75,cols:k===2?BROWN:RED})); bb(L,x0-.15,x1+.15,t,t+.3,za-.15,zb+.15,CREAM); [-.5,.5].forEach(o=>L.push([at(cy(.16,.2,.7,10),(x0+x1)/2,t+.65,z+o),[178,96,62]])); });
    // stone string courses at the floor lines, quoins on the street corner, skylights on the rear roofs
    FLY.slice(1,4).forEach(y=>{ EZ.bb(L,XM,c0,y-.18,y+.12,0,.3,CREAM); EZ.bb(L,c1,XF,y-.18,y+.12,0,.3,CREAM); if(y<HS[2].el) EZ.bb(L,XB,c0,y-.18,y+.12,0,.3,CREAM); });
    for(let y=BASE,k=0;y<E-.3;y+=.84,k++){ EZ.bb(L,XF-(k%2?.7:1.15),XF,y+.04,y+.8,0,.24,shade(CREAM,.06)); face('x',XF).bb(L,HS[2].z1-(k%2?.7:1.15),HS[2].z1,y+.04,y+.8,0,.24,shade(CREAM,.06)); }
    { const G=[]; HS.forEach(h=>{ const zc=(h.z0+h.z1)/2; bx(-6.2,-4.6,h.el+.06,h.el+.55,zc-.9,zc+.9,m.white); [-.42,.42].forEach(o=>G.push([at(GEO(1.5,.1,.76),-5.4,h.el+.72,zc+o,0,0,.22),shade([86,132,144],.3)])); }); mesh(G,m.pane); }
    // fire walls where the mansard meets its neighbours
    { const E=HS[1].E,G=flip(face('z',-3.32)),pr=x=>E+.5+(MT-E-.5)*Math.min(1,(XF-x)/MI,(x-XM)/MI)+.15; courses(G,XM,XF,E,MT+.2,{cols:RED,top:pr}); courses(G,XB,XM,HS[0].el,HS[1].el,{cols:RED}); courses(flip(face('z',3.28)),XM,XF,HS[1].E+.6,HS[2].E,{cols:BUFF,top:x=>HS[2].E-(MT-HS[2].E)*0+0}); }
    // rear: gutters and downpipes
    [HS[0].z0+.3,-3.3,3.3,HS[2].z1-.3].forEach(z=>{ L.push([bg([XB-.25,.1,z],[XB-.25,5.6,z],.1,.1,6),[60,64,66]]); });
  }
  mesh(L); if(Q.length) mesh(Q,m.leaf);
},

// 1: basements in stone, stoop landings, brick pallets and joists on the plot
build1(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,PLANK=[[196,150,92],[180,134,80]]}=H, K=kit(H), {flip,courses}=K, X=face('x',XF), L=[];
  block(XB-.3,XF+.3,HS[0].z0-.3,HS[2].z1+.3,0,.35,m.slab);
  HS.forEach((h,i)=>{ const col=i===0?BROWN:GRAN; courses(face('x',XF),h.z0,h.z1,.35,BASE,{w:1.35,h:.5,cols:col}); courses(flip(face('x',XB)),h.z0,h.z1,.35,1.4,{w:1.35,h:.5,cols:col});
    const d=h.cols[h.door]; X.bb(L,d-SW,d+SW,0,BASE,0,STP[0],shade(col[1],.1)); [h.z0,h.z1].forEach(z=>bb(L,XB,XF,.35,z===HS[0].z0||z===HS[2].z1?1.6:2.4,z-.25,z+.25,shade(pick(i===0?BROWN:RED),.1))); });
  courses(face('z',HS[2].z1+.25),XB,XF,.35,1.6,{w:1.35,h:.5,cols:GRAN}); courses(flip(face('z',HS[0].z0-.25)),XB,XF,.35,1.6,{w:1.35,h:.5,cols:BROWN});
  // first joists across the party walls
  for(let x=XB+.6;x<XF-.4;x+=1.2) bb(L,x-.1,x+.1,2.4,2.7,-3.6,3.6,shade([196,150,92],.2));
  // brick and stone pallets, joist stack
  [[8.6,-2.6,RED],[8.6,.2,BUFF],[8.6,7.2,BROWN]].forEach(([x,z,c])=>{ bb(L,x-.6,x+.6,0,.15,z-.6,z+.6,[150,120,84]); for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(L,x-.55,x+.55,.15+k*.3,.42+k*.3,z-.55+j*.37,z-.22+j*.37,shade(pick(c),.2)); });
  for(let k=0;k<5;k++) bb(L,7.6,10.0,.0+k*.24,.22+k*.24,3.4+(k%2)*.1,4.9,shade([196,150,92],.2));
  mesh(L); siteboard(9.2,-7.2,0);
},

// 2: brick walls rising house by house, party walls up full height with timber floors, scaffold on the front
build2(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,scaffold,bg}=H, K=kit(H), {flip,courses}=K, X=face('x',XF), L=[];
  block(XB-.3,XF+.3,HS[0].z0-.3,HS[2].z1+.3,0,.35,m.slab);
  const up=[FLY[2],FLY[3],7.4];
  HS.forEach((h,i)=>{ const col=i===0?BROWN:GRAN, t=up[i]; courses(X,h.z0,h.z1,.35,BASE,{w:1.35,h:.5,cols:col,holes:[[h.cols[h.door]-.85,h.cols[h.door]+.85,.4,BASE]]}); courses(X,h.z0+.25,h.z1-.25,BASE,t,{cols:WALLS[i],w:i===0?1.3:.9,h:i===0?.55:.42,holes:holes(h,i).concat(i===0?[[ABAY[0],ABAY[1],BASE,FLY[2]]]:i===2?[[CBAY[0],CBAY[1],FLY[1],FLY[4]]]:[])});
    courses(flip(face('x',XB)),h.z0+.25,h.z1-.25,.35,Math.min(h.el,t-1.6),{cols:WALLS[i],holes:h.cols.flatMap(c=>WROW.map(([y,tt])=>[c-.55,c+.55,y,y+tt*.9]))});
    const d=h.cols[h.door]; X.bb(L,d-SW,d+SW,0,BASE,0,STP[0],shade(col[1],.1));
    // timber floor joists at every level built so far
    FLY.slice(1).forEach(y=>{ if(y>t+.3) return; for(let x=XB+.5;x<XF-.3;x+=1.0) bb(L,x-.09,x+.09,y-.3,y,h.z0+.25,h.z1-.25,shade([196,150,92],.2)); bb(L,XB,XF,y-.32,y-.22,h.z0+.25,h.z1-.25,[178,138,88]); }); });
  // party and end walls in brick, full height (stepped where the mansard will sit)
  [[HS[0].z0,HS[0].E,BROWN],[-3.3,HS[1].E,RED],[3.3,HS[2].E,RED],[HS[2].z1,HS[2].E,BUFF]].forEach(([z,t,c],k)=>{ const z0=k===0?z:z-.25,z1=k===3?z:z+.25, e=Math.max(...HS.filter(h=>h.z0<=z+.3&&h.z1>=z-.3).map(h=>h.el)); block(XM,XF,z0,z1,.35,t,m.dark); block(XB,XM,z0,z1,.35,e,m.dark); [face('z',z1),flip(face('z',z0))].forEach(G=>courses(G,XB,XF,.35,t,{cols:c,w:.95,top:x=>x<XM?e:t,holes:k===3?WROW.slice(1).map(([y,tt])=>[XF-2.9,XF-1.9,y,y+tt]).concat([[XM-2.6,XM-1.6,6.3,8.65]]):[]})); bb(L,XM,XF,t,t+.15,z0-.05,z1+.05,[200,196,188]); });
  // chimney breast on the end wall half up
  { const [c0,c1]=CHX,z=HS[2].z1; block(c0,c1,z,z+CHO,.35,12.4,m.dark); courses(face('z',z+CHO),c0,c1,.35,12.4,{w:.7,cols:BUFF}); [flip(face('x',c0)),face('x',c1)].forEach(G=>courses(G,z,z+CHO,.35,12.4,{w:.38,cols:BUFF})); }
  scaffold(X,HS[0].z0+.3,HS[0].z1-.2,11.4,.4); scaffold(X,HS[2].z0+.3,HS[2].z1-.2,7.8,.4);
  // brick pallets and a hoist mast
  [[8.8,.4,RED],[8.8,-1.4,RED]].forEach(([x,z,c])=>{ bb(L,x-.6,x+.6,0,.15,z-.6,z+.6,[150,120,84]); for(let k=0;k<3;k++) bb(L,x-.55,x+.55,.15+k*.3,.42+k*.3,z-.55,z+.55,shade(pick(c),.2)); });
  L.push([bg([XF+1.6,0,-.4],[XF+1.6,15.2,-.4],.12,.12,6),[224,170,40]],[bg([XF+1.6,15.2,-.4],[XF-1.2,15.2,-.4],.1,.1,6),[224,170,40]],[bg([XF-1.0,15.2,-.4],[XF-1.0,12.0,-.4],.02,.02,4),[40,40,40]]);
  mesh(L); siteboard(9.6,-3.6,0);
},

// 3: all walls up, mansard half slated, oriel and its roof room still open, scaffold on the buff house
build3(H){
  const {m,face,block,frustum,bb,bx,bg,mesh,shade,glaze,siteboard,scaffold,stairs}=H, K=kit(H), {flip,courses,tiles,sash}=K, X=face('x',XF), RB=flip(face('x',XB)), L=[];
  HS.forEach((h,i)=>{ const {z0,z1,E,el}=h; block(XM,XF,z0,z1,0,E,m.dark); block(XB,XM,z0,z1,0,el,m.dark); K.deck(XB,XM,z0,z1,el); courses(flip(face('x',XM)),z0,z1,el,E,{cols:WALLS[i]}); courses(X,z0,z1,0,BASE,{w:1.35,h:.5,cols:i===0?BROWN:GRAN}); courses(X,z0,z1,BASE,E,{cols:WALLS[i],w:i===0?1.3:.9,h:i===0?.55:.42,holes:holes(h,i)}); courses(RB,z0,z1,0,el,{cols:WALLS[i]});
    WROW.forEach(([y,t],f)=>h.cols.forEach((c,k)=>{ if(f===0&&k===h.door) return; if(i===0&&f<2&&k>0) return; if(i===2&&f>0&&k>0) return; if(f>=h.nf) return; if(i===2&&f>1) return; sash(X,c,y,1.24,t,{head:i===0?shade(BROWN[0],.1):[226,218,204]}); }));
    const d=h.cols[h.door]; X.bb(L,d-SW,d+SW,0,BASE,0,STP[0],shade((i===0?BROWN:GRAN)[1],.1)); stairs(X,d-SW,d+SW,STP[0],STP[1]-1,STP[2],STP[3],(i===0?BROWN:GRAN)[0]); X.bb(L,d-.8,d+.8,BASE,4.4,.02,.1,[150,120,84]);
    K.deck(XM,XF,z0,z1,E); });
  // brownstone bay done, cornice done
  { const [a,b]=ABAY,x1=XF+AB,F=face('x',x1); block(XF,x1,a,b,0,FLY[2],m.dark); courses(F,a,b,0,FLY[2],{w:1.3,h:.55,cols:BROWN,holes:[-6.6,-4.7].flatMap(c=>[[c-.62,c+.62,2.75,5.2],[c-.62,c+.62,6.3,8.65]])}); [-6.6,-4.7].forEach(c=>{ sash(F,c,2.75,1.24,2.45); sash(F,c,6.3,1.24,2.35); }); [flip(face('z',a)),face('z',b)].forEach(G=>courses(G,XF,x1,0,FLY[2],{w:.55,h:.55,cols:BROWN}));
    X.bb(L,HS[0].z0-.3,HS[0].z1,HS[0].E+.4,HS[0].E+1.0,0,1.0,shade(BROWN[2],.06)); }
  // mansard: lower half slated, upper half bare battens
  { const h=HS[1],E=h.E; X.bb(L,h.z0,h.z1,E-.1,E+.6,0,.7,[214,206,190]); frustum([[XF,h.z0],[XF,h.z1],[XM,h.z1],[XM,h.z0]],[[XF-MI,h.z0],[XF-MI,h.z1],[XM+MI,h.z1],[XM+MI,h.z0]],E+.5,MT,m.dark);
    const k=(MT-E-.5), mid=E+.5+k*.45; tiles([XF-MI*.55,mid,h.z0],[0,0,h.z1-h.z0],[MI*.55+.3,-(mid-E-.5),0],{w:.62,h:.48}); tiles([XM+MI,MT,h.z0],[0,0,h.z1-h.z0],[-MI-.3,-(MT-E-.5),0],{w:.62,h:.48});
    for(let y=mid+.3;y<MT;y+=.45){ const x=XF-MI*(y-E-.5)/k; bb(L,x-.05,x+.12,y,y+.1,h.z0,h.z1,[196,150,92]); } }
  // buff oriel framed in timber, no cladding yet; roof room frame
  { const [a,b]=CBAY,x1=XF+CB; for(let y=FLY[1]-.2;y<HS[2].E;y+=3.5) bb(L,XF,x1,y,y+.25,a,b,[196,150,92]); [a,(a+b)/2,b].forEach(z=>bb(L,x1-.2,x1,FLY[1]-.2,HS[2].E-.6,z-.1,z+.1,[196,150,92]));
    const E=HS[2].E; [[-2.8,4.6],[.4,4.6],[-2.8,7.6],[.4,7.6]].forEach(([x,z])=>bb(L,x-.1,x+.1,E,E+2.8,z-.1,z+.1,[92,102,110])); bb(L,-2.9,.5,E+2.7,E+2.9,4.5,7.7,[92,102,110]); }
  // end walls and chimney (top courses still to go), stacks
  { const EZ=face('z',HS[2].z1),[c0,c1]=CHX; const hz=WROW.slice(1).map(([y,t])=>[XF-2.9,XF-1.9,y,y+t]).concat([[XM-2.6,XM-1.6,6.3,8.65]]); courses(EZ,XB,XF,0,HS[2].E,{cols:BUFF,top:x=>x<XM?HS[2].el:HS[2].E,holes:[[c0,c1,0,HS[2].E],...hz]}); hz.forEach(([a1,b1,y0,y1])=>EZ.bx(a1,b1,y0,y1,0,.04,m.black)); [flip(face('x',c0)),face('x',c1)].forEach(G=>courses(G,HS[2].z1,HS[2].z1+CHO,0,17.6,{w:.38,cols:BUFF})); courses(flip(face('z',HS[0].z0)),XB,XF,0,HS[0].E,{cols:[[132,82,62],[122,74,58]],top:x=>x<XM?HS[0].el:HS[0].E}); block(c0,c1,HS[2].z1,HS[2].z1+CHO,0,17.6,m.dark); courses(face('z',HS[2].z1+CHO),c0,c1,0,17.6,{w:.7,cols:BUFF}); }
  [[-3.3,12.4,17.0],[3.3,15.6,18.2]].forEach(([z,b,t])=>{ block(-3.4,-1.9,z-1,z+1,b,t,m.dark); courses(face('x',-1.9),z-1,z+1,b,t,{w:.7,cols:RED}); });
  scaffold(X,HS[2].z0+.3,HS[2].z1-.2,15.6,1.4);
  mesh(L); siteboard(9.4,-.6,0);
},

// 1: roofs burnt off, fronts ragged and black, stacks and stoops still standing
destroyed1(H){
  const {m,face,block,bb,bg,mesh,shade,pick,broken,rubble,scorch,stairs,BURNT,R,J}=H, K=kit(H), {flip,courses,band}=K, X=face('x',XF), XI=flip(face('x',XF-.42)), L=[];
  const SOOT=c=>c.map(q=>q.map(v=>v*.55+34)), DARK=c=>c.map(q=>q.map(v=>v*.32+26));
  scorch(XB-.5,XF+1.5,HS[0].z0-.5,HS[2].z1+.5);
  // burnt-out fronts: the window openings stay, tops are ragged, two skins so the walls have depth
  const tops=[z=>9.4-Math.abs(z+6.4)*.7+Math.sin(z*5.1)*.5,z=>10.2-Math.abs(z-.4)*.9+Math.sin(z*4.3)*.5,z=>13.6-Math.max(0,z-5.4)*1.2+Math.sin(z*3.7)*.6];
  HS.forEach((h,i)=>{ const hl=holes(h,i).concat(i===0?[[ABAY[0],ABAY[1],BASE,FLY[2]]]:[]), col=i===0?BROWN:GRAN, d=h.cols[h.door];
    courses(X,h.z0,h.z1,0,BASE,{w:1.35,h:.5,cols:SOOT(col)}); courses(X,h.z0,h.z1,BASE,14,{cols:SOOT(WALLS[i]),w:i===0?1.3:.9,h:i===0?.55:.42,holes:hl,top:tops[i]}); courses(XI,h.z0,h.z1,0,14,{cols:DARK(WALLS[i]),holes:hl,top:z=>tops[i](z)-.4});
    hl.forEach(([a,b,c,e])=>{ if(c<tops[i]((a+b)/2)) X.bb(L,a,b,c-.08,c+.02,-.42,.05,SOOT(col)[0]); });
    broken(flip(face('x',XB)),h.z0,h.z1,z=>h.el*.7,{cols:[...DARK(WALLS[i]),...BURNT]});
    X.bb(L,d-SW,d+SW,0,BASE,0,STP[0],shade(SOOT(col)[1],.1)); stairs(X,d-SW,d+SW,STP[0],STP[1]-1,STP[2],STP[3],SOOT(col)[0]);
    [d-SW+.1,d+SW-.1].forEach(s=>L.push([bg([XF+STP[0],BASE+.9,s],[STOOPX-.4,1.1,s+(R()-.5)*.6],.05,.05,4),IRON]));
    // charred joists hanging from the floor lines
    FLY.slice(1,3).forEach(y=>{ for(let k=0;k<3;k++){ const z=h.z0+1+k*2.1+J(.6); L.push([bg([XF-.4,y-.2,z],[XF-3.6,y-1.6-R()*2,z+J(1.2)],.11,.11,4),[44,38,34]]); } }); });
  // brownstone bay: the stone base and a ragged parlour storey
  { const [a,b]=ABAY,F=face('x',XF+AB); courses(F,a,b,0,BASE,{w:1.35,h:.5,cols:SOOT(BROWN)}); courses(F,a,b,BASE,6,{w:1.3,h:.55,cols:SOOT(BROWN),holes:[[-7.2,-6.0,2.75,5.2],[-5.3,-4.1,2.75,5.2]],top:z=>5.8-Math.abs(z+5.4)*.9}); }
  // buff end wall with its window holes, the chimney breast still standing
  { const EZ=face('z',HS[2].z1), EI=flip(face('z',HS[2].z1-.42)), [c0,c1]=CHX, hz=WROW.slice(1).map(([y,t])=>[XF-2.9,XF-1.9,y,y+t]), tp=x=>x<XM?HS[2].el-1.5+Math.sin(x*3)*.6:13.2-Math.abs(x-1.4)*.5+Math.sin(x*4)*.6;
    courses(EZ,XB,XF,0,BASE,{w:1.35,h:.5,cols:SOOT(GRAN)}); courses(EZ,XB,XF,BASE,14,{cols:SOOT(BUFF),top:tp,holes:[...hz,[c0,c1,0,20]]}); courses(EI,XB,XF,0,14,{cols:DARK(BUFF),top:x=>tp(x)-.4,holes:hz});
    const z=HS[2].z1; block(c0,c1,z,z+CHO,0,16.2,m.dark); courses(face('z',z+CHO),c0,c1,0,16.2,{w:.7,cols:SOOT(BUFF),top:x=>16.2-(x-c0)*1.4}); [flip(face('x',c0)),face('x',c1)].forEach(G=>courses(G,z,z+CHO,0,14.6,{w:.38,cols:SOOT(BUFF)})); band(face('z',z+CHO),c0,c1,10.4,.3);
    courses(flip(face('z',HS[0].z0)),XB,XF,0,9,{cols:DARK(BROWN),top:x=>x<XM?3.5:8.6-Math.abs(x-1)*.4}); }
  // party walls with their stacks
  [[-3.3,12.6],[3.3,14.8]].forEach(([z,t])=>{ broken(face('z',z+.25),XB,XF,x=>x<XM?t*.45:t-Math.abs(x-.5)*.5,{cols:[...DARK(RED),...BURNT],t:.5}); block(-3.4,-1.9,z-.9,z+.9,0,t+3.6,m.dark); courses(face('x',-1.9),z-.9,z+.9,6,t+3.6,{w:.7,cols:SOOT(RED)}); courses(flip(face('x',-3.4)),z-.9,z+.9,6,t+3.6,{w:.7,cols:SOOT(RED)}); });
  rubble(XB+.4,XF-.6,HS[0].z0+.4,HS[2].z1-.4,5.0,260,{ember:.08}); rubble(XF+.1,XF+2.4,HS[0].z0+.6,HS[2].z1-.6,1.2,50);
  mesh(L);
},

// 2: a low heap behind the three stoops and the stump of the end chimney
destroyed2(H){
  const {m,face,block,bb,mesh,shade,broken,rubble,scorch,stairs,BURNT}=H, K=kit(H), {flip,courses}=K, X=face('x',XF), L=[];
  const SOOT=c=>c.map(q=>q.map(v=>v*.45+36));
  scorch(XB-.5,XF+1.5,HS[0].z0-.5,HS[2].z1+.5);
  HS.forEach((h,i)=>{ const col=i===0?BROWN:GRAN, d=h.cols[h.door]; X.bb(L,d-SW,d+SW,0,BASE*.8,0,STP[0],shade(SOOT(col)[1],.1)); stairs(X,d-SW,d+SW,STP[0],STP[1]-2,STP[2],STP[3],SOOT(col)[0]); broken(X,h.z0,h.z1,z=>1.6+Math.sin(z*2.1)*.6,{cols:[...SOOT(WALLS[i]),...BURNT]}); });
  broken(flip(face('x',XB)),HS[0].z0,HS[2].z1,z=>1.4+Math.cos(z)*.5);
  { const [c0,c1]=CHX,z=HS[2].z1; block(c0,c1,z,z+CHO,0,3.6,m.dark); courses(face('z',z+CHO),c0,c1,0,3.6,{w:.7,cols:SOOT(BUFF),top:x=>3.6-(x-c0)*.6}); }
  rubble(XB+.2,XF-.2,HS[0].z0+.2,HS[2].z1-.2,3.2,320);
  mesh(L);
}}); }
