// Craftsman Bungalow (city style `home-craftsman`), 2 × 2 tiles. Replaces B-097.
// Shape comes from the job: a low, broad house under one wide, shallow gable that faces the street on the sunlit
// +X side, with deep eaves, exposed rafter tails and knee braces. An offset porch under its own lower gable stands
// on fieldstone piers with tapered columns. Sage lap siding below, cedar shingles in the gables and the shed
// dormer on the +Z slope; a fieldstone chimney climbs past the eave as the one tall feature.
{
// ---------- shared by every state (metres) ----------
const X0=-7, X1=6, Z0=-8.5, Z1=8.5, FL=.9, E=5.4, RI=4.4, OVG=1.1, OVE=1.2;  // main block, floor, eaves, rise, gable and eave overhangs
const PX=9.6, PZ0=-8.3, PZ1=.7, PE=4.5, PR=2.5;                           // porch: front edge, ends, beam height, gable rise
const PIERH=2.1;                               // stone piers at the porch corners, their height
const DM=[-.6,4.2], DZ=6.6, DT=8.5;                                         // shed dormer on the +Z slope: x span, front face, top
const CH=[-4.4,-2.4], CHD=1.0, CHT=11.6;                                    // fieldstone chimney on the +Z wall: x span, depth, top
const RX0=-9.6, RZ=[-6.2,1.8], RE=4.0;                                      // rear kitchen bump-out
const DOOR=-4.2, ROOFC=[[84,74,64],[74,66,58],[94,82,70],[80,72,64],[70,64,60]];
const SAGE=[[124,140,108],[116,132,100],[132,148,114],[120,136,104]], CEDAR=[[152,106,72],[140,96,64],[162,116,80],[146,102,70]], CREAM=[236,228,206], SASH=[96,54,40];
const ROCK=[[150,138,118],[128,118,104],[168,154,130],[116,106,94],[142,124,100],[158,150,136]], WOOD=[[172,124,78],[160,114,70],[184,134,86]];
const LT=[255,222,150];
const gtop=x=>E+RI*(1-Math.abs(x)/((Z1-Z0)/2));       // main roof height over z
const ptop=z=>PE+PR*(1-Math.abs(z-(PZ0+PZ1)/2)/((PZ1-PZ0)/2));

const kit=H=>{ const {m,THREE,V,R,J,shade,pick,mesh,glaze,GEO}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.08&&D-C>.08); return P; };
  // lap siding: long narrow boards, joints staggered, each board's lower edge proud of the one above
  const lap=(F,s0,s1,y0,y1,{h=.32,len=3.4,cols=SAGE,holes=[],top=null}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/rows; for(let j=0;j<rows;j++){ const c=y0+j*e; let s=s0-R()*len; while(s<s1){ const a=Math.max(s0,s),b=Math.min(s1,s+len*(.7+R()*.6)); s=b; const up=top?Math.min(c+e,top((a+b)/2)):c+e; if(up-c<.06||b-a<.1) continue; const q=shade(pick(cols),.1); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>{ F.bb(L,A+.02,B-.02,C+.035,D,.02,.09,q); F.bb(L,A+.02,B-.02,C+.035,C+.1,.09,.14,shade(q,.05)); }); } } mesh(L); };
  // cedar shingles in staggered courses
  const shingles=(F,s0,s1,y0,y1,{cols=CEDAR,holes=[],top=null,h=.36}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/rows; for(let j=0;j<rows;j++){ const c=y0+j*e; let s=s0-R()*.4; while(s<s1-.02){ const a=Math.max(s0,s),b=Math.min(s1,s+.3+R()*.35); s=b; const up=top?Math.min(c+e+.05,top((a+b)/2)):c+e+.05; if(up-c<.08||b-a<.06) continue; const q=shade(pick(cols),.22); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+.025,B-.025,C,D,.02,.12+R()*.03,q)); } } mesh(L); };
  const stones=(F,s0,s1,y0,y1,{cols=ROCK,holes=[],top=null,w=.6,h=.34}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/rows; for(let j=0;j<rows;j++){ const c=y0+j*e; let s=s0-R()*w*.6; while(s<s1-.02){ const ww=w*(.6+R()*.8),a=Math.max(s0,s),b=Math.min(s1,s+ww); s+=ww; const up=top?Math.min(c+e,top((a+b)/2)):c+e; if(up-c<.1||b-a<.08) continue; const q=shade(pick(cols),.25); cut([[a,b,c+J(.06),up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+.035,B-.035,C+.035,D-.035,.02,.16+R()*.08,q)); } } mesh(L); };
  // small lapped shingles on a slope. o top corner, u along the eave, v down the slope
  const tiles=(o,u,v,{w=.8,h=.44,cols=ROOFC,lift=.18}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); if(n.y<0) n.negate(); const B=new THREE.Vector3().crossVectors(e,n),M=new THREE.Matrix4().makeBasis(e,n,B),fl=B.dot(d)<0?-1:1,L=[],rows=Math.max(1,Math.round(lv/h)),nc=Math.max(1,Math.round(lu/w)),cw=lu/nc,rh=lv/rows;
    for(let j=0;j<rows;j++) for(let i=-(j%2);i<nc;i++){ const a=Math.max(0,i*cw+(j%2)*cw/2),b=Math.min(lu,(i+1)*cw+(j%2)*cw/2); if(b-a<.15) continue; const g=GEO(b-a-.1,.1,rh+.05); g.applyMatrix4(new THREE.Matrix4().makeRotationX(fl*.13+J(.02))).applyMatrix4(M); const P=O.clone().addScaledVector(e,(a+b)/2).addScaledVector(d,(j+.5)*rh).addScaledVector(n,lift); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(cols),.3)]); }
    mesh(L); const g=GEO(lu,.16,lv); g.applyMatrix4(M); const C=O.clone().addScaledVector(U,.5).addScaledVector(D,.5).addScaledVector(n,.02); g.translate(C.x,C.y,C.z); H.add(g,m.black); };
  const band=(F,s0,s1,y,d=.3)=>{ F.bx(s0,s1,y-.13,y+.13,0,d,m.black); const L=[],n=Math.max(1,Math.round((s1-s0)/.9)),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.06,s0+(i+1)*w-.06,y-.09,y+.09,.05,d+.05,[1,1,1]); H.add(H.merge(L.map(e=>e[0])),m.team); };
  // craftsman window: three tall lights over one big one, wide flat casing with a capped head
  const win=(F,s,y0,w,h,{warm=.07,lights=3}={})=>{ const k=y0+h*.62; glaze(F,s-w/2,s+w/2,k,y0+h,lights,1,{warm,fr:0,d:.03}); glaze(F,s-w/2,s+w/2,y0,k-.08,1,1,{warm:warm*.7,fr:0,d:.03}); const L=[]; F.bb(L,s-w/2,s+w/2,k-.1,k,.0,.16,SASH); [-1,1].forEach(o=>F.bb(L,s+o*(w/2+.04)-.05,s+o*(w/2+.04)+.05,y0,y0+h,0,.16,SASH));
    F.bb(L,s-w/2-.3,s-w/2-.05,y0,y0+h,0,.2,CREAM); F.bb(L,s+w/2+.05,s+w/2+.3,y0,y0+h,0,.2,CREAM); F.bb(L,s-w/2-.32,s+w/2+.32,y0+h,y0+h+.3,0,.22,CREAM); F.bb(L,s-w/2-.45,s+w/2+.45,y0+h+.3,y0+h+.42,0,.36,CREAM); F.bb(L,s-w/2-.4,s+w/2+.4,y0-.18,y0,0,.38,CREAM); mesh(L); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.18,s+.18,y-.06,y+.55,0,.4,[46,40,34]); F.bb(Q,s-.13,s+.13,y,y+.42,.06,.44,LT); mesh(L); mesh(Q,m.sign); };
  return {flip,cut,lap,shingles,stones,tiles,band,win,lamp}; };

// openings in the walls
const FRONT=[[1.6,7.4,1.9,4.4],[DOOR-.6,DOOR+.6,FL,3.4],[-7.5,-6.3,2.2,4.1],[-2.3,-1.1,2.2,4.1]];
const SIDEZ=[[1.2,3.8,1.9,4.4],[-5.9,-4.9,3.3,4.6],[-1.9,-.9,3.3,4.6]];

registerBuilding({ id:'home-craftsman', name:'Craftsman Bungalow', role:'Low bungalow with stone-pier porch · 2 × 2 tiles', dist:52, ty:4.4, seed:977,

build(H){
  const {m,face,block,bb,bx,bg,mesh,shade,pick,glaze,cy,at,GEO,R,J,extrude,root,PI}=H, K=kit(H), {flip,lap,shingles,stones,tiles,band,win,lamp}=K;
  const L=[], Q=[], FX=face('x',X1), BX=flip(face('x',X0)), FZ=face('z',Z1), NZ=flip(face('z',Z0)), hw=(Z1-Z0)/2;
  // ---------- main body: stone plinth, sage lap siding ----------
  block(X0,X1,Z0,Z1,0,E,m.dark); { const g=extrude([[Z0,E-.05],[Z1,E-.05],[0,E+RI-.1]],X1-X0,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; }
  stones(FX,Z0,Z1,0,FL,{holes:[[DOOR-1.3,DOOR+1.3,0,FL]]}); stones(BX,Z0,Z1,0,FL); stones(FZ,X0,X1,0,FL,{holes:[[CH[0],CH[1],0,FL]]}); stones(NZ,X0,X1,0,FL);
  lap(FX,Z0,Z1,FL,E,{holes:FRONT}); lap(FZ,X0,X1,FL,E,{holes:[...SIDEZ,[CH[0],CH[1],0,E]]}); lap(NZ,X0,X1,FL,E,{holes:[[-5,-3,2.2,4.2],[1,3.6,2.2,4.2]]}); lap(BX,Z0,Z1,FL,E,{holes:[[-7.6,-6.4,2.2,4.2],[3.4,5.8,2.2,4.2]]});
  // gable ends in cedar shingles, attic windows, belt with the team band
  shingles(FX,Z0,Z1,E,E+RI,{top:gtop,holes:[[-1.6,1.6,6.2,7.7]]}); shingles(BX,Z0,Z1,E,E+RI,{top:gtop,holes:[[-1,1,6.3,7.5]]});
  win(FX,0,6.2,3.0,1.5,{lights:6}); win(BX,0,6.3,2.0,1.2,{lights:4});
  [FX,BX].forEach(F=>{ F.bb(L,Z0-.1,Z1+.1,E-.2,E+.12,0,.34,CREAM); band(F,Z0+.2,Z1-.2,E-.42,.3); });
  // windows: grouped front triple, door, side pairs, small lights by the chimney
  win(FX,3.0,1.9,1.3,2.5); win(FX,4.5,1.9,1.3,2.5); win(FX,6.0,1.9,1.3,2.5); win(FX,-6.9,2.2,1.1,1.9); win(FX,-1.7,2.2,1.1,1.9);
  win(FZ,1.85,1.9,1.2,2.5); win(FZ,3.15,1.9,1.2,2.5); win(FZ,-5.4,3.3,.9,1.3,{lights:2}); win(FZ,-1.4,3.3,.9,1.3,{lights:2});
  [-4,-2.6+1.6,2.3].forEach((x,i)=>i===1?0:win(NZ,x,2.2,i?2.4:1.8,2.0)); [-7.0,4.6].forEach((z,i)=>win(BX,z,2.2,i?2.2:1.0,2.0));
  // front door: stained wood, three small lights, sidelight trim, lamp
  FX.bb(L,DOOR-.6,DOOR+.6,FL,3.4,.02,.14,WOOD[1]); glaze(FX,DOOR-.42,DOOR+.42,2.7,3.15,3,1,{fr:0,d:.14,warm:.5}); for(let k=0;k<3;k++) FX.bb(L,DOOR-.42,DOOR+.42,1.2+k*.45,1.4+k*.45,.14,.2,shade(WOOD[0],.06)); FX.bb(L,DOOR-.9,DOOR-.6,FL,3.4,0,.2,CREAM); FX.bb(L,DOOR+.6,DOOR+.9,FL,3.4,0,.2,CREAM); FX.bb(L,DOOR-1.0,DOOR+1.0,3.4,3.75,0,.26,CREAM); lamp(FX,DOOR+1.25,2.4);
  // ---------- main roof: wide shallow gable, deep eaves ----------
  { const ov=OVE, k=RI/hw; [1,-1].forEach(s=>tiles([X1+OVG,E+RI+.12,0],[-(X1-X0+2*OVG),0,0],[0,-(hw+ov)*k,s*(hw+ov)]));
    L.push([at(GEO(X1-X0+2*OVG+.1,.28,.5),(X0+X1)/2,E+RI+.32,0),shade(ROOFC[0],.05)]);
    // wide barge boards, knee braces and purlin ends on both gables
    [[X1+OVG,1],[X0-OVG,-1]].forEach(([x,sx])=>{ [1,-1].forEach(s=>{ L.push([bg([x,E+RI+.05,0],[x,E-(ov)*k-.05,s*(hw+ov)],.2,.2,4),CREAM]); L.push([bg([x-sx*.05,E+RI-.25,0],[x-sx*.05,E-(ov)*k-.35,s*(hw+ov)],.16,.16,4),shade(WOOD[1],.05)]); });
      for(const z of [-hw+.4,0,hw-.4]){ const y=gtop(z)-.1; L.push([at(GEO(OVG+.6,.28,.28),x-sx*(OVG+.6)/2+sx*.05,y-.25,z),shade(WOOD[0],.05)],[bg([x-sx*OVG,y-1.7,z],[x-sx*.15,y-.35,z],.11,.11,4),shade(WOOD[0],.05)],[at(GEO(.2,1.9,.22),x-sx*(OVG-.08),y-1.2,z),shade(WOOD[0],.05)]); } });
    // exposed rafter tails under both eaves, fascia-free like the real thing; gutters with round downpipes
    [1,-1].forEach(s=>{ for(let x=X0-.6;x<=X1+.6;x+=.6) L.push([bg([x,E-.12,s*(hw-.1)],[x,E-ov*k-.2,s*(hw+ov-.1)],.09,.09,4),shade(WOOD[0],.08)]); L.push([bg([X0-OVG,E-ov*k-.32,s*(hw+ov)],[X1+OVG,E-ov*k-.32,s*(hw+ov)],.13,.13,8),[150,112,76]]); [X0+.3,X1-.3].forEach(x=>L.push([bg([x,E-ov*k-.35,s*(hw+ov-.05)],[x,E-.6,s*(hw+.15)],.07,.07,6),[150,112,76]],[bg([x,E-.6,s*(hw+.15)],[x,FL,s*(hw+.15)],.07,.07,6),[150,112,76]])); }); }
  // ---------- shed dormer on the +Z slope ----------
  { const [a,b]=DM, F=face('z',DZ), S0=flip(face('x',a)), S1=face('x',b), z0=1.2, yb=gtop(DZ)-.2, back=gtop(z0)-.2, dr=y=>DT-(DT-back+.3)*0;
    block(a,b,z0,DZ,E,DT,m.dark); const ctop=z=>DT+(back-.25-DT)*(DZ-z)/(DZ-z0);
    shingles(F,a,b,yb,DT,{holes:[[a+.5,b-.5,yb+.35,DT-.35]]}); [S0,S1].forEach(G=>shingles(G,z0,DZ,gtop(DZ)-.3,DT+.5,{top:z=>Math.min(DT,ctop(z)),h:.3}));
    win(F,(a+b)/2-1.25,yb+.35,1.15,DT-yb-.75,{lights:2}); win(F,(a+b)/2,yb+.35,1.15,DT-yb-.75,{lights:2}); win(F,(a+b)/2+1.25,yb+.35,1.15,DT-yb-.75,{lights:2});
    tiles([a-.35,back-.1,z0],[b-a+.7,0,0],[0,DT+.25-back+.1,DZ+.55-z0]); for(let x=a-.3;x<=b+.3;x+=.6) L.push([bg([x,DT,DZ-.1],[x,DT+.3,DZ+.85],.08,.08,4),shade(WOOD[0],.08)]); band(F,a+.1,b-.1,DT-.2,.25); }
  // ---------- fieldstone chimney climbing past the +Z eave ----------
  { const [a,b]=CH, z=Z1, w=b-a, F=face('z',z+CHD), S0=flip(face('x',a)), S1=face('x',b), sh=3.2, nb=[a+.35,b-.35];
    block(a,b,z,z+CHD,0,sh,m.dark); stones(F,a,b,0,sh); [S0,S1].forEach(G=>stones(G,z,z+CHD,0,sh,{w:.4}));
    for(let k=0;k<3;k++) bb(L,a+k*.12,b-k*.12,sh+k*.2,sh+(k+1)*.2,z,z+CHD-k*.05,shade(ROCK[1],.1));
    block(nb[0],nb[1],z,z+CHD-.15,sh,CHT,m.dark); stones(face('z',z+CHD-.15),nb[0],nb[1],sh+.6,CHT,{w:.5}); [flip(face('x',nb[0])),face('x',nb[1])].forEach(G=>stones(G,z,z+CHD-.15,sh+.6,CHT,{w:.4}));
    bb(L,nb[0]-.12,nb[1]+.12,CHT,CHT+.25,z-.12,z+CHD-.03,[160,152,140]); bb(L,nb[0]+.25,nb[1]-.25,CHT+.25,CHT+.7,z+.15,z+CHD-.35,[70,66,62]); band(face('z',z+CHD-.15),nb[0],nb[1],CHT-1.0,.22); }
  // ---------- porch: stone piers, tapered columns, its own gable ----------
  { const F=face('x',PX), c=(PZ0+PZ1)/2, ph=(PZ1-PZ0)/2;
    block(X1,PX,PZ0,PZ1,0,FL-.05,m.dark); stones(F,PZ0,PZ1,0,FL,{holes:[[DOOR-1.3,DOOR+1.3,0,FL]]}); stones(flip(face('z',PZ0)),X1,PX,0,FL); stones(face('z',PZ1),X1,PX,0,FL);
    { const D=[]; for(let z=PZ0;z<PZ1-.05;z+=.26) D.push([at(GEO(PX-X1+.15,.1,.22),(X1+PX)/2,FL+.05,z+.13),shade(pick(WOOD),.14)]); mesh(D); }
    for(let k=0;k<3;k++){ bb(L,PX+k*.4,PX+(k+1)*.4,0,FL-k*.3,DOOR-1.25,DOOR+1.25,shade(ROCK[2],.1)); } [DOOR-1.5,DOOR+1.5].forEach(z=>{ block(PX,PX+1.2,z-.25,z+.25,0,FL+.25,m.dark); stones(face('x',PX+1.2),z-.25,z+.25,0,FL+.25,{w:.4}); stones(face('z',z+.25),PX,PX+1.2,0,FL+.25,{w:.45}); stones(flip(face('z',z-.25)),PX,PX+1.2,0,FL+.25,{w:.45}); bb(L,PX,PX+1.3,FL+.25,FL+.37,z-.32,z+.32,shade(ROCK[2],.05)); });
    [PZ0+.55,PZ1-.55].forEach(z=>{ const x=PX-.55, P=face('x',x+.55); block(x-.55,x+.55,z-.55,z+.55,FL,PIERH,m.dark); stones(P,z-.55,z+.55,FL,PIERH,{w:.45}); stones(face('z',z+.55),x-.55,x+.55,FL,PIERH,{w:.45}); stones(flip(face('z',z-.55)),x-.55,x+.55,FL,PIERH,{w:.45}); bb(L,x-.62,x+.62,PIERH,PIERH+.18,z-.62,z+.62,shade(ROCK[2],.05));
      const G=[]; G.push([at(new H.THREE.CylinderGeometry(.24,.42,PE-PIERH-.4,4,1).rotateY(PI/4),x,(PE+PIERH)/2-.1,z),CREAM]); mesh(G); bb(L,x-.45,x+.45,PE-.42,PE-.3,z-.45,z+.45,CREAM); bb(L,x-.5,x+.5,PIERH+.18,PIERH+.3,z-.5,z+.5,CREAM); });
    // railing between piers and wall, open at the steps
    [[PZ0+1.1,DOOR-1.45],[DOOR+1.45,PZ1-1.1]].forEach(([a,b])=>{ bb(L,PX-.4,PX-.2,FL+.95,FL+1.08,a,b,CREAM); for(let z=a+.12;z<b;z+=.36) bb(L,PX-.36,PX-.24,FL,FL+.95,z-.05,z+.05,CREAM); });
    // heavy beam, gable with shingles, brackets, roof
    bb(L,X1,PX+.15,PE-.3,PE+.1,PZ0+.05,PZ1-.05,CREAM); band(face('x',PX+.15),PZ0+.1,PZ1-.1,PE-.1,.12);
    { const g=extrude([[PZ0,PE+.05],[PZ1,PE+.05],[c,PE+PR-.05]],PX-X1,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=(X1+PX)/2; }
    shingles(face('x',PX),PZ0,PZ1,PE+.1,PE+PR,{top:ptop}); { const Q2=[]; const F2=face('x',PX); for(let z=c-1.0;z<=c+1.0;z+=.4) F2.bb(Q2,z-.08,z+.08,PE+.4,PE+1.5,.12,.22,CREAM); F2.bb(Q2,c-1.15,c+1.15,PE+1.5,PE+1.62,0,.26,CREAM); mesh(Q2); }
    const k=PR/ph, ov=.75; [1,-1].forEach(s=>tiles([PX+ov,PE+PR+.12,c],[-(PX-X1+ov),0,0],[0,-(ph+ov)*k,s*(ph+ov)])); L.push([at(GEO(PX-X1+ov,.24,.42),(X1+PX+ov)/2,PE+PR+.3,c),shade(ROOFC[0],.05)]);
    [1,-1].forEach(s=>{ L.push([bg([PX+ov,PE+PR+.05,c],[PX+ov,PE-ov*k-.05,c+s*(ph+ov)],.18,.18,4),CREAM]); for(let x=X1+.3;x<=PX+.4;x+=.6) L.push([bg([x,PE+.05,c+s*(ph-.1)],[x,PE-ov*k-.15,c+s*(ph+ov-.1)],.08,.08,4),shade(WOOD[0],.08)]); });
    for(const z of [PZ0+.5,c,PZ1-.5]){ const y=ptop(z)-.1; L.push([bg([PX+ov,y-1.3,z],[PX+.1,y-.3,z],.1,.1,4),shade(WOOD[0],.05)],[at(GEO(ov+.4,.24,.24),PX+ov/2-.1,y-.2,z),shade(WOOD[0],.05)]); }
    // porch ceiling boards, a hanging lantern
    { const C=[]; for(let z=PZ0+.1;z<PZ1-.1;z+=.3) C.push([at(GEO(PX-X1-.1,.06,.26),(X1+PX)/2,PE-.33,z+.15),shade(pick(WOOD),.1)]); mesh(C); L.push([bg([PX-1.8,PE-.33,DOOR],[PX-1.8,PE-1.0,DOOR],.03,.03,4),[40,36,32]]); bb(L,PX-2.0,PX-1.6,PE-1.5,PE-1.0,DOOR-.2,DOOR+.2,[46,40,34]); bb(Q,PX-1.95,PX-1.65,PE-1.45,PE-1.05,DOOR-.15,DOOR+.15,LT); mesh(Q,m.sign); Q.length=0; } }
  // ---------- rear kitchen bump-out ----------
  { const [a,b]=RZ, F=flip(face('x',RX0)); block(RX0,X0,a,b,0,RE,m.dark); stones(F,a,b,0,FL); lap(F,a,b,FL,RE,{holes:[[-4.8,-2.0,2.0,3.6]]}); win(F,-3.4,2.0,2.4,1.6,{lights:4}); lap(face('z',b),RX0,X0,FL,RE); stones(face('z',b),RX0,X0,0,FL); lap(flip(face('z',a)),RX0,X0,FL,RE);
    tiles([X0+.2,RE+1.2,a-.6],[0,0,b-a+1.2],[RX0-X0-.8,-1.6,0]); }
  mesh(L);
},

// 1: stone foundation and porch piers, floor deck, chimney footing, lumber on site
build1(H){
  const {m,face,block,bb,mesh,shade,siteboard}=H, K=kit(H), {flip,stones}=K, L=[];
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); }); block(X0,X1,Z0,Z1,0,FL-.08,m.dark);
  block(X1,PX,PZ0,PZ1,0,FL-.05,m.slab); stones(face('x',PX),PZ0,PZ1,0,FL); [PZ0+.55,PZ1-.55].forEach(z=>{ block(PX-1.1,PX,z-.55,z+.55,FL,1.5,m.dark); stones(face('x',PX),z-.55,z+.55,FL,1.5,{w:.45}); stones(face('z',z+.55),PX-1.1,PX,FL,1.5,{w:.45}); });
  for(let x=X0;x<X1-.1;x+=1.2) for(let z=Z0;z<Z1-.1;z+=2.4) bb(L,x+.02,Math.min(X1,x+1.2)-.02,FL-.08,FL,z+.02,Math.min(Z1,z+2.4)-.02,shade([200,170,120],.12));
  block(CH[0],CH[1],Z1,Z1+CHD,0,1.6,m.dark); stones(face('z',Z1+CHD),CH[0],CH[1],0,1.6); block(RX0,X0,RZ[0],RZ[1],0,FL-.1,m.dark); stones(flip(face('x',RX0)),RZ[0],RZ[1],0,FL);
  for(let k=0;k<5;k++) bb(L,7.0,9.8,k*.2,k*.2+.18,2.0+(k%2)*.1,3.6,shade([196,150,92],.2)); for(let k=0;k<4;k++) bb(L,7.2,8.8,k*.3,k*.3+.28,5.0,6.4,shade(ROCK[k%5],.15));
  mesh(L); siteboard(8.8,-6.6,0);
},

// 2: stud walls, shallow rafters and ridge beam, porch posts on the piers, chimney half way
build2(H){
  const {m,face,block,bb,bg,mesh,shade,siteboard,scaffold,at,GEO}=H, K=kit(H), {flip,stones}=K, L=[], WD=[196,150,92], wd=()=>shade(WD,.15), hw=(Z1-Z0)/2;
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); }); block(X0,X1,Z0,Z1,0,FL-.05,m.dark);
  const studs=(ax,p,s0,s1,y0,y1,top)=>{ for(let s=s0;s<=s1+.01;s+=.6){ const t=top?Math.min(y1,top(s)):y1; ax==='x'?bb(L,p-.15,p,y0,t,s-.05,s+.05,wd()):bb(L,s-.05,s+.05,y0,t,p-.15,p,wd()); } [y0,y1-.12].forEach(y=>ax==='x'?bb(L,p-.15,p,y,y+.12,s0,s1,wd()):bb(L,s0,s1,y,y+.12,p-.15,p,wd())); };
  studs('x',X1,Z0,Z1,FL,E); studs('x',X0+.15,Z0,Z1,FL,E); studs('z',Z1,X0,X1,FL,E); studs('z',Z0+.15,X0,X1,FL,E); studs('x',X1,Z0,Z1,E,E+RI,gtop); studs('x',X0+.15,Z0,Z1,E,E+RI,gtop);
  for(let x=X0;x<=X1;x+=.6) [1,-1].forEach(s=>L.push([bg([x,E+RI,0],[x,E-OVE*RI/hw,s*(hw+OVE)],.08,.08,4),wd()])); L.push([at(GEO(X1-X0+2*OVG,.4,.25),(X0+X1)/2,E+RI,0),wd()]);
  // dormer frame
  for(let x=DM[0];x<=DM[1];x+=.6) bb(L,x-.05,x+.05,E,DT,DZ-.15,DZ,wd());
  // porch: stone piers done, posts and beam
  block(X1,PX,PZ0,PZ1,0,FL-.05,m.dark); stones(face('x',PX),PZ0,PZ1,0,FL); [PZ0+.55,PZ1-.55].forEach(z=>{ block(PX-1.1,PX,z-.55,z+.55,FL,PIERH,m.dark); stones(face('x',PX),z-.55,z+.55,FL,PIERH,{w:.45}); stones(face('z',z+.55),PX-1.1,PX,FL,PIERH,{w:.45}); bb(L,PX-.75,PX-.35,PIERH,PE-.3,z-.2,z+.2,wd()); }); bb(L,PX-.8,PX-.3,PE-.3,PE,PZ0+.1,PZ1-.1,wd()); for(let z=PZ0+.3;z<PZ1;z+=.6) bb(L,X1,PX-.3,PE-.25,PE-.05,z-.05,z+.05,wd());
  // chimney half way, scaffold beside it
  block(CH[0],CH[1],Z1,Z1+CHD,0,4.6,m.dark); stones(face('z',Z1+CHD),CH[0],CH[1],0,4.6); [flip(face('x',CH[0])),face('x',CH[1])].forEach(G=>stones(G,Z1,Z1+CHD,0,4.6,{w:.4})); scaffold(face('z',Z1+.05),CH[1]+.3,CH[1]+4.2,5.0,.05);
  for(let k=0;k<4;k++) bb(L,7.2,9.8,k*.2,k*.2+.18,2.2+(k%2)*.1,3.6,shade([196,150,92],.2));
  mesh(L); siteboard(8.8,-6.6,0);
},

// 3: closed in, siding on the street side, back slope shingled, front slope and porch roof in felt, dormer open
build3(H){
  const {m,face,block,bb,bg,mesh,shade,pick,siteboard,scaffold,extrude,root,at,GEO,PI}=H, K=kit(H), {flip,lap,shingles,stones,tiles,win}=K, L=[], OSB=[[204,176,128],[192,164,116],[214,188,140]], FELT=[[34,34,36],[42,42,44]], hw=(Z1-Z0)/2;
  const FX=face('x',X1), FZ=face('z',Z1);
  block(X0,X1,Z0,Z1,0,E,m.dark); { const g=extrude([[Z0,E-.05],[Z1,E-.05],[0,E+RI-.1]],X1-X0,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; }
  [FX,flip(face('x',X0)),FZ,flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); });
  lap(FX,Z0,Z1,FL,E,{holes:FRONT}); win(FX,3.0,1.9,1.3,2.5); win(FX,4.5,1.9,1.3,2.5); win(FX,6.0,1.9,1.3,2.5); shingles(FX,Z0,Z1,E,E+RI,{top:gtop,cols:OSB,h:1.2});
  shingles(FZ,X0,X1,FL,E,{cols:OSB,h:1.2,holes:[...SIDEZ,[CH[0],CH[1],0,E]]}); SIDEZ.forEach(([a,b,c,d])=>FZ.bx(a,b,c,d,0,.04,m.black));
  { const ov=OVE,k=RI/hw; tiles([X1+OVG,E+RI+.12,0],[-(X1-X0+2*OVG),0,0],[0,-(hw+ov)*k,-(hw+ov)]); tiles([X1+OVG,E+RI+.12,0],[-(X1-X0+2*OVG),0,0],[0,-(hw+ov)*k,hw+ov],{cols:FELT,w:2.2,h:1.0}); }
  { const [a,b]=DM; block(a,b,1.2,DZ,E,DT,m.dark); shingles(face('z',DZ),a,b,gtop(DZ)-.2,DT,{cols:OSB,h:1.2,holes:[[a+.5,b-.5,gtop(DZ)+.15,DT-.35]]}); face('z',DZ).bx(a+.5,b-.5,gtop(DZ)+.15,DT-.35,0,.04,m.black); }
  // porch: piers and columns done, roof in felt, gable open framing
  block(X1,PX,PZ0,PZ1,0,FL-.05,m.dark); stones(face('x',PX),PZ0,PZ1,0,FL); [PZ0+.55,PZ1-.55].forEach(z=>{ const x=PX-.55; block(x-.55,x+.55,z-.55,z+.55,FL,PIERH,m.dark); stones(face('x',PX),z-.55,z+.55,FL,PIERH,{w:.45}); stones(face('z',z+.55),x-.55,x+.55,FL,PIERH,{w:.45}); const G=[]; G.push([at(new H.THREE.CylinderGeometry(.24,.42,PE-PIERH-.4,4,1).rotateY(PI/4),x,(PE+PIERH)/2-.1,z),[236,228,206]]); mesh(G); });
  bb(L,X1,PX+.15,PE-.3,PE+.1,PZ0+.05,PZ1-.05,[236,228,206]); { const c=(PZ0+PZ1)/2,ph=(PZ1-PZ0)/2,k=PR/ph; [1,-1].forEach(s=>tiles([PX+.75,PE+PR+.12,c],[-(PX-X1+.75),0,0],[0,-(ph+.75)*k,s*(ph+.75)],{cols:FELT,w:2.2,h:1.0})); for(let z=PZ0+.3;z<PZ1;z+=.6) bb(L,PX-.1,PX,PE,ptop(z),z-.05,z+.05,[196,150,92]); }
  // chimney nearly topped out
  { const [a,b]=CH; block(a,b,Z1,Z1+CHD,0,3.2,m.dark); stones(face('z',Z1+CHD),a,b,0,3.2); block(a+.35,b-.35,Z1,Z1+CHD-.15,3.2,CHT-1.6,m.dark); stones(face('z',Z1+CHD-.15),a+.35,b-.35,3.2,CHT-1.6,{w:.5}); }
  scaffold(FZ,X0+.4,CH[0]-.3,E,.05);
  mesh(L); siteboard(8.8,-6.6,0);
},

// 1: roof burnt away, walls ragged, the stone piers and the chimney stand, porch roof slid onto the piers
destroyed1(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J,PI}=H, K=kit(H), {flip,lap,shingles,stones,band}=K, L=[];
  const SOOT=[[84,90,80],[64,68,60],[100,104,92],[52,54,50]], CHAR=[[44,38,34],[58,50,44],[36,32,30]], SR=ROCK.map(q=>q.map(v=>v*.6+24));
  scorch(X0-.5,PX+.5,Z0-.5,Z1+1.2);
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL,{cols:SR}); });
  lap(face('x',X1),Z0,Z1,FL,E,{cols:SOOT,holes:FRONT,top:z=>3.4+Math.sin(z*1.3)*1.3+Math.cos(z*3.1)*.6}); lap(flip(face('x',X1-.3)),Z0,Z1,FL,E,{cols:CHAR,top:z=>2.8+Math.sin(z*2.2)*.9});
  lap(face('z',Z1),X0,X1,FL,E,{cols:SOOT,holes:[...SIDEZ,[CH[0],CH[1],0,E]],top:x=>3.8+Math.sin(x*1.7)*1.2}); lap(flip(face('z',Z0)),X0,X1,FL,E,{cols:SOOT,top:x=>3.2+Math.sin(x*2.3)*1.1}); lap(flip(face('x',X0)),Z0,Z1,FL,E,{cols:SOOT,top:z=>2.6+Math.cos(z*1.9)*1.0});
  for(let z=Z0+.6;z<Z1;z+=1.5){ const t=2.4+R()*3; bb(L,X1-.45,X1-.3,FL,t,z,z+.12,pick(CHAR)); }
  // porch: piers whole, one column standing, beam and roof fallen
  block(X1,PX,PZ0,PZ1,0,FL-.05,m.dark); stones(face('x',PX),PZ0,PZ1,0,FL,{cols:SR}); [PZ0+.55,PZ1-.55].forEach((z,i)=>{ const x=PX-.55; block(x-.55,x+.55,z-.55,z+.55,FL,PIERH,m.dark); stones(face('x',PX),z-.55,z+.55,FL,PIERH,{w:.45,cols:SR}); stones(face('z',z+.55),x-.55,x+.55,FL,PIERH,{w:.45,cols:SR}); if(i){ const G=[]; G.push([at(new H.THREE.CylinderGeometry(.3,.42,1.7,4,1).rotateY(PI/4),x,PIERH+.85,z),[150,146,136]]); mesh(G); } });
  { const c=(PZ0+PZ1)/2; for(let i=0;i<4;i++) L.push([at(GEO(PX-X1+.6,.16,2.4),(X1+PX)/2,1.4+i*.35,PZ0+1.4+i*2.2,J(.3),J(.2),-.35+J(.3)),shade(pick(ROOFC),.2)]); L.push([bg([X1,2.8,PZ0+.3],[PX+.2,PIERH+.2,PZ0+.6],.2,.2,4),pick(CHAR)]); }
  // chimney stands whole
  { const [a,b]=CH, nb=[a+.35,b-.35]; block(a,b,Z1,Z1+CHD,0,3.2,m.dark); stones(face('z',Z1+CHD),a,b,0,3.2,{cols:SR}); [flip(face('x',a)),face('x',b)].forEach(G=>stones(G,Z1,Z1+CHD,0,3.2,{w:.4,cols:SR})); block(nb[0],nb[1],Z1,Z1+CHD-.15,3.2,CHT-.4,m.dark); stones(face('z',Z1+CHD-.15),nb[0],nb[1],3.2,CHT-.4,{w:.5,cols:SR}); [flip(face('x',nb[0])),face('x',nb[1])].forEach(G=>stones(G,Z1,Z1+CHD-.15,3.2,CHT-.4,{w:.4,cols:SR})); band(face('z',Z1+CHD-.15),nb[0],nb[1],CHT-1.4,.22); }
  // a charred gable truss leaning against the chimney
  L.push([bg([-2.6,FL,Z1-2.5],[-3.4,7.2,Z1-.2],.13,.13,4),CHAR[0]],[bg([-3.4,7.2,Z1-.2],[1.2,4.4,Z1-1.4],.12,.12,4),CHAR[1]]);
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.0,220,{ember:.1}); rubble(RX0+.2,X0,RZ[0],RZ[1],1.6,50);
  mesh(L);
},

// 2: a low heap, the porch piers and the chimney stump
destroyed2(H){
  const {m,face,block,mesh,rubble,scorch}=H, K=kit(H), {flip,stones}=K;
  const SR=ROCK.map(q=>q.map(v=>v*.55+22));
  scorch(X0-.5,PX+.5,Z0-.5,Z1+1.2);
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL,{cols:SR}); });
  block(X1,PX,PZ0,PZ1,0,FL-.05,m.dark); stones(face('x',PX),PZ0,PZ1,0,FL,{cols:SR}); [PZ0+.55,PZ1-.55].forEach(z=>{ block(PX-1.1,PX,z-.55,z+.55,FL,1.9,m.dark); stones(face('x',PX),z-.55,z+.55,FL,1.9,{w:.45,cols:SR,top:q=>1.9-Math.abs(q-z)*.5}); stones(face('z',z+.55),PX-1.1,PX,FL,1.9,{w:.45,cols:SR}); });
  { const [a,b]=CH; block(a,b,Z1,Z1+CHD,0,2.3,m.dark); stones(face('z',Z1+CHD),a,b,0,2.3,{cols:SR,top:x=>2.3-(x-a)*.4}); }
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,1.6,300); rubble(X1,PX-1.2,PZ0+1.2,PZ1-1.2,.9,60);
}}); }
