// Farmhouse (city style `home-farmhouse`), 2 × 2 tiles. Replaces B-096.
// Shape comes from the job: a two-storey country house in white board and batten with a steep charcoal metal roof.
// Twin gables face the street over a full-length porch on the sunlit +X front, a lower kitchen wing runs off the
// shaded +Z side, a fieldstone chimney climbs the far gable, and a steel windpump that fills the house tank
// stands on the sunny corner as the tall skyline feature.
{
// ---------- shared by every state (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, FL=.8, E=8.4, RI=5.0;               // main block, floor, eaves, ridge rise
const CG=[[-4.6,1.9],[2.2,1.9]], CR=3.1;                            // front cross gables: centre and half width; rise
const WX0=-4.4, WX1=1.6, WZ1=11.4, WE=5.0, WR=3.2;                  // kitchen wing off the +Z gable
const PX=6.9, PY=4.8, PY1=4.0, PZ0=-8.5, PZ1=5.4;                   // porch: outer edge, roof at wall and at edge, ends
const CHX=[-2.3,-.1], CHZ=Z0-.9, CHT=E+RI+1.6;                      // fieldstone chimney on the -Z gable
const WP=[7.7,-6.6], WPH=16.4, WPB=1.15, WPT=.32;                   // windpump: base centre, tower top, half widths
const DOOR=-1.2, GWIN=[-6.4,-3.6,.9,3.6], UWIN=[-5.3,-3.9,1.5,2.9];  // front door and window lines
const WH=[[238,238,232],[230,230,224],[244,244,238],[224,224,218]], TRIM=[246,246,242], BLK=[34,36,38], ROOF=[[60,64,68],[54,58,62],[66,70,74],[58,62,67]];
const STONE=[[150,140,124],[128,120,108],[168,158,140],[120,110,98],[142,130,112]], DECK=[[168,124,80],[156,114,72],[178,134,88]], CEIL=[[190,146,98],[176,132,86]], GALV=[[176,182,184],[164,170,172],[188,192,194]];
const LT=[255,222,150];
const slope=x=>E+RI*(1-Math.abs(x-(X0+X1)/2)/((X1-X0)/2));            // main roof height over the walls

const kit=H=>{ const {m,THREE,V,R,J,shade,pick,mesh,glaze,GEO}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.08&&D-C>.08); return P; };
  // board and batten: tall narrow boards with a raised batten over every joint
  const boards=(F,s0,s1,y0,y1,{w=.52,h=2.3,cols=WH,holes=[],top=null,batt=1,mt=m.any}={})=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/w)),e=(s1-s0)/n,rows=Math.max(1,Math.round((y1-y0)/h)),k=(y1-y0)/rows;
    for(let i=0;i<n;i++){ const a=s0+i*e,b=a+e,up=top?Math.min(y1,top((a+b)/2)):y1; for(let j=0;j<=rows;j++){ const c=Math.max(y0,y0+(j-(i%2)*.5)*k),d=Math.min(up,y0+(j+1-(i%2)*.5)*k); if(d-c<.1) continue; const q=shade(pick(cols),.12); cut([[a,b,c,d]],holes).forEach(([A,B,C,D])=>F.bb(L,A+.03,B-.03,C+.03,D-.02,.02,.1+R()*.02,q)); }
      if(batt&&i){ const t=top?Math.min(y1,top(a)):y1; cut([[a-.06,a+.06,y0,t]],holes).forEach(([A,B,C,D])=>F.bb(L,A,B,C,D,.1,.2,shade(TRIM,.04))); } } mesh(L,mt); };
  // stone in random courses
  const stones=(F,s0,s1,y0,y1,{cols=STONE,holes=[],top=null,w=.75,h=.38}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/rows; for(let j=0;j<rows;j++){ const c=y0+j*e; let s=s0-R()*w*.6; while(s<s1-.02){ const ww=w*(.6+R()*.8),a=Math.max(s0,s),b=Math.min(s1,s+ww); s+=ww; const up=top?Math.min(c+e,top((a+b)/2)):c+e; if(up-c<.1||b-a<.08) continue; const q=shade(pick(cols),.25); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+.03,B-.03,C+.03,D-.03,.02,.14+R()*.06,q)); } } mesh(L); };
  // standing-seam metal: long narrow panels down the slope. o top corner, u along the eave, v down the slope
  const seam=(o,u,v,{w=.55,h=3.2,cols=ROOF,lift=.18,ribs=1}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); if(n.y<0) n.negate(); const B=new THREE.Vector3().crossVectors(e,n),M=new THREE.Matrix4().makeBasis(e,n,B),L=[],nc=Math.max(1,Math.round(lu/w)),cw=lu/nc,rows=Math.max(1,Math.round(lv/h)),rh=lv/rows;
    const put=(g,a,t,l)=>{ g.applyMatrix4(M); const P=O.clone().addScaledVector(e,a).addScaledVector(d,t).addScaledVector(n,l); g.translate(P.x,P.y,P.z); return g; };
    for(let i=0;i<nc;i++){ const q=shade(pick(cols),.14); for(let j=0;j<rows;j++) L.push([put(GEO(cw-.06,.1,rh-.05),(i+.5)*cw,(j+.5)*rh,lift),shade(q,.06)]); if(ribs) L.push([put(GEO(.07,.12,lv),i*cw,lv/2,lift+.08),shade(q,.1)]); }
    mesh(L); const g=GEO(lu,.14,lv); H.add(put(g,lu/2,lv/2,0),m.black); };
  const band=(F,s0,s1,y,d=.3)=>{ F.bx(s0,s1,y-.13,y+.13,0,d,m.black); const L=[],n=Math.max(1,Math.round((s1-s0)/.9)),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.06,s0+(i+1)*w-.06,y-.09,y+.09,.05,d+.05,[1,1,1]); H.add(H.merge(L.map(e=>e[0])),m.team); };
  // tall black-framed window with a white casing
  const win=(F,s,y0,w,h,{nx=2,ny=3,warm=.06}={})=>{ glaze(F,s-w/2,s+w/2,y0,y0+h,nx,ny,{warm,fr:0,d:.03}); const L=[]; F.bb(L,s-w/2-.08,s+w/2+.08,y0-.06,y0,0,.14,BLK); F.bb(L,s-w/2-.08,s+w/2+.08,y0+h,y0+h+.06,0,.14,BLK); [-1,1].forEach(o=>F.bb(L,s+o*(w/2+.04)-.04,s+o*(w/2+.04)+.04,y0,y0+h,0,.14,BLK));
    F.bb(L,s-w/2-.22,s-w/2-.08,y0,y0+h,0,.22,TRIM); F.bb(L,s+w/2+.08,s+w/2+.22,y0,y0+h,0,.22,TRIM); F.bb(L,s-w/2-.3,s+w/2+.3,y0+h+.06,y0+h+.3,0,.26,TRIM); F.bb(L,s-w/2-.3,s+w/2+.3,y0-.22,y0-.06,0,.34,TRIM); mesh(L); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.16,s+.16,y-.05,y+.5,0,.38,BLK); F.bb(Q,s-.12,s+.12,y,y+.36,.06,.42,LT); mesh(L); mesh(Q,m.sign); };
  return {flip,cut,boards,stones,seam,band,win,lamp}; };

// openings
const UY=[5.5,3.1];                                                   // upper windows rise into the cross gables
const frontHoles=()=>[...GWIN.map(z=>[z-.62,z+.62,1.6,4.0]),[DOOR-.7,DOOR+.7,FL,3.6],...UWIN.map(z=>[z-.55,z+.55,UY[0],UY[0]+UY[1]]),[DOOR-.45,DOOR+.45,5.6,7.4]];
const gableTop=x=>Math.max(E,...CG.map(([c,w])=>E+CR*(1-Math.abs(x-c)/w)));

registerBuilding({ id:'home-farmhouse', name:'Farmhouse', role:'Country house with porch and windpump · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the windpump wheel turns slowly in the breeze; 18 blades, so two blade pitches loop seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },

build(H){
  const {m,face,block,bb,bx,bg,mesh,shade,pick,glaze,cy,at,GEO,R,J,THREE,extrude,root,PI}=H, K=kit(H), {flip,boards,stones,seam,band,win,lamp}=K;
  const L=[], Q=[];
  const FX=face('x',X1), BXf=flip(face('x',X0)), FZ=face('z',Z1), NZ=flip(face('z',Z0));
  // ---------- main block ----------
  block(X0,X1,Z0,Z1,0,E,m.dark);
  { const g=extrude([[X0,E-.05],[X1,E-.05],[(X0+X1)/2,E+RI-.15]],Z1-Z0,m.dark,(Z0+Z1)/2,root,0); }
  stones(FX,Z0,Z1,0,FL); stones(BXf,Z0,Z1,0,FL); stones(FZ,X0,X1,0,FL); stones(NZ,X0,X1,0,FL);
  boards(FX,Z0,Z1,FL,E+CR,{holes:frontHoles(),top:gableTop}); boards(BXf,Z0,Z1,FL,E,{holes:[-6,-2.6,1,3.6].flatMap(z=>[[z-.55,z+.55,1.6,3.9],[z-.55,z+.55,5.3,7.4]])});
  boards(FZ,X0,X1,FL,E+RI,{top:slope,holes:[[-1.6,-.4,9.6,11.6],[2.2,3.2,5.3,7.4]]}); boards(NZ,X0,X1,FL,E+RI,{top:slope,holes:[[CHX[0]-.1,CHX[1]+.1,0,20],[1.4,2.6,1.6,3.9],[1.4,2.6,5.3,7.4],[-4.0,-2.9,5.3,7.4]]});
  GWIN.forEach(z=>win(FX,z,1.6,1.24,2.4)); UWIN.forEach(z=>win(FX,z,UY[0],1.1,UY[1],{ny:4})); win(FX,DOOR,5.6,.9,1.8,{nx:1,ny:2});
  [-6,-2.6,1,3.6].forEach(z=>{ win(BXf,z,1.6,1.1,2.3); win(BXf,z,5.3,1.1,2.1); }); win(FZ,-1.0,9.6,1.2,2.0,{nx:2,ny:2}); win(FZ,2.7,5.3,1.0,2.1); [[2.0,1.6,2.3],[2.0,5.3,2.1],[-3.45,5.3,2.1]].forEach(([x,y,h])=>win(NZ,x,y,1.1,h));
  // cross gables: steep little roofs that slide back into the main slope
  CG.forEach(([c,w])=>{ const g=extrude([[c-w,E-.05],[c+w,E-.05],[c,E+CR-.1]],3.6,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=X1-1.8; g.position.z=0;
    const k=CR/w, ov=.55; [1,-1].forEach(s=>seam([X1+.45,E+CR+.12,c],[-4.2,0,0],[0,-(w+ov)*k,s*(w+ov)],{w:.5,h:2.4})); L.push([at(GEO(4.4,.26,.32),X1-1.75,E+CR+.32,c),shade(ROOF[2],.05)]);
    // verge boards, gable peak vent
    [1,-1].forEach(s=>L.push([bg([X1+.5,E+CR+.08,c],[X1+.5,E-.55,c+s*(w+.55)],.14,.14,4),TRIM])); FX.bb(L,c-.4,c+.4,E+1.45,E+2.15,0,.22,TRIM); for(let k2=0;k2<3;k2++) FX.bb(L,c-.3,c+.3,E+1.55+k2*.2,E+1.65+k2*.2,.2,.3,shade(WH[0],.1)); });
  // main roof: charcoal standing seam, ridge cap
  { const hw=(X1-X0)/2,c=(X0+X1)/2,ov=.6,k=RI/hw,t1=(RI-CR+.2)/RI*hw/(hw+ov); seam([c,E+RI+.1,Z0-ov],[0,0,Z1-Z0+2*ov],[-(hw+ov),-(hw+ov)*k,0]); seam([c,E+RI+.1,Z0-ov],[0,0,Z1-Z0+2*ov],[(hw+ov)*t1,-(hw+ov)*k*t1,0]);
    const segs=[[Z0-ov,CG[0][0]-CG[0][1]],[CG[0][0]+CG[0][1],CG[1][0]-CG[1][1]],[CG[1][0]+CG[1][1],Z1+ov]]; segs.forEach(([a,b])=>seam([c+(hw+ov)*t1,E+RI+.1-(hw+ov)*k*t1,a],[0,0,b-a],[(hw+ov)*(1-t1),-(hw+ov)*k*(1-t1),0])); L.push([at(GEO(.5,.3,Z1-Z0+1.3),c,E+RI+.35,(Z0+Z1)/2),shade(ROOF[2],.05)]);
    [Z0-.6,Z1+.6].forEach(z=>[1,-1].forEach(s=>L.push([bg([c,E+RI+.15,z],[c+s*(hw+.6),E-.55,z],.15,.15,4),TRIM])));
    // gutters along both eaves, downpipes at the corners
    [[X1+.75,1],[X0-.75,-1]].forEach(([x,s])=>{ (s>0?segs:[[Z0-.5,Z1+.5]]).forEach(([a,b])=>L.push([bg([x,E-.62,a],[x,E-.62,b],.16,.16,8),TRIM])); [Z0-.3,Z1+.3].forEach(z=>L.push([bg([x,E-.7,z],[x-s*.5,E-1.4,z],.08,.08,6),TRIM],[bg([x-s*.5,E-1.4,z],[x-s*.5,FL,z],.08,.08,6),TRIM])); });
    // snow guards, roof vent pipe
    for(let z=Z0+.6;z<Z1;z+=1.6) if(!CG.some(([c2,w])=>Math.abs(z-c2)<w+.3)) L.push([at(GEO(.3,.12,.5),X1-.2,E+.55,z),shade(ROOF[1],.05)]); L.push([bg([-2.4,E+3.2,-.4],[-2.4,E+4.4,-.4],.12,.12,8),[60,62,64]]); }
  [[Z0,CG[0][0]-CG[0][1]],[CG[0][0]+CG[0][1],CG[1][0]-CG[1][1]],[CG[1][0]+CG[1][1],Z1]].forEach(([a,b])=>band(FX,a,b,E-.35,.28)); band(BXf,Z0,Z1,E-.35,.26);
  // ---------- porch ----------
  { const F=face('x',PX); stones(face('x',PX),PZ0,PZ1,0,FL,{h:.4}); stones(flip(face('z',PZ0)),X1,PX,0,FL); stones(face('z',PZ1),X1,PX,0,FL);
    const D=[]; for(let z=PZ0;z<PZ1-.05;z+=.28) D.push([at(GEO(PX-X1+.1,.12,.24),(X1+PX)/2,FL+.06,z+.14),shade(pick(DECK),.18)]); mesh(D);
    // steps down to the lawn
    for(let k=0;k<3;k++) bb(L,PX+k*.42,PX+(k+1)*.42,0,FL-k*.26,DOOR-1.4,DOOR+1.4,shade(DECK[0],.1));
    const posts=[PZ0+.25,-5.2,-2.65,.25,2.9,PZ1-.25]; posts.forEach(z=>{ bb(L,PX-.5,PX-.08,FL,PY1,z-.21,z+.21,TRIM); bb(L,PX-.58,PX,FL,FL+.5,z-.29,z+.29,TRIM); bb(L,PX-.58,PX,PY1-.4,PY1-.25,z-.29,z+.29,TRIM); });
    // railings between posts, open at the steps
    for(let i=0;i<posts.length-1;i++){ const a=posts[i]+.25,b=posts[i+1]-.25; if(a<DOOR+1.4&&b>DOOR-1.4) continue; bb(L,PX-.36,PX-.2,FL+1.0,FL+1.12,a,b,TRIM); bb(L,PX-.36,PX-.2,FL+.15,FL+.25,a,b,TRIM); for(let z=a+.15;z<b;z+=.22) bb(L,PX-.32,PX-.24,FL+.25,FL+1.0,z-.03,z+.03,TRIM); }
    [[PZ0,flip(face('z',PZ0+.2))],[PZ1,face('z',PZ1-.2)]].forEach(([z,G])=>{ G.bb(L,X1,PX-.5,FL+1.0,FL+1.12,0,.12,TRIM); for(let x=X1+.2;x<PX-.5;x+=.22) G.bb(L,x-.03,x+.03,FL+.25,FL+1.0,0,.08,TRIM); });
    // shed roof, beam with the team band, wood ceiling
    bb(L,X1,PX+.1,PY1-.3,PY1,PZ0,PZ1,TRIM); band(face('x',PX+.1),PZ0,PZ1,PY1-.15,.1);
    seam([X1,PY+.2,PZ0-.35],[0,0,PZ1-PZ0+.7],[PX-X1+.55,PY1-PY-.15,0],{w:.5,h:3.3});
    const C=[]; for(let z=PZ0;z<PZ1-.1;z+=.36) C.push([at(GEO(PX-X1,.08,.3),(X1+PX)/2,PY1-.05,z+.18,0,0,Math.atan2(PY-PY1,PX-X1)),shade(pick(CEIL),.12)]); mesh(C);
    L.push([bg([PX+.55,PY1-.25,PZ0-.3],[PX+.55,PY1-.25,PZ1+.3],.14,.14,8),TRIM],[bg([PX+.55,PY1-.3,PZ0-.2],[PX+.55,FL,PZ0-.2],.08,.08,6),TRIM]);
    // front door: black, half glazed, sconces, mat
    FX.bb(L,DOOR-.7,DOOR+.7,FL,3.6,.02,.12,BLK); glaze(FX,DOOR-.48,DOOR+.48,2.1,3.35,2,3,{fr:0,d:.12,warm:.4}); FX.bb(L,DOOR-.85,DOOR+.85,3.6,3.85,0,.22,TRIM); [-1,1].forEach(s=>{ FX.bb(L,DOOR+s*.78-.08,DOOR+s*.78+.08,FL,3.6,0,.2,TRIM); lamp(FX,DOOR+s*1.15,2.5); }); FX.bb(L,DOOR-.6,DOOR+.6,FL+.12,FL+.16,.1,1.0,[60,52,44]);
    // planters at the steps
    [DOOR-1.75,DOOR+1.75].forEach(z=>{ bb(L,PX-.95,PX-.35,FL+.12,FL+.75,z-.3,z+.3,[48,50,52]); H.bush(Q,PX-.65,FL+.75,z,.25,.35,.25,5); }); }
  // ---------- kitchen wing off the +Z gable ----------
  { const F=face('x',WX1), Ez=face('z',WZ1), B=flip(face('x',WX0)), hw=(WX1-WX0)/2, c=(WX0+WX1)/2, wt=x=>WE+WR*(1-Math.abs(x-c)/hw);
    block(WX0,WX1,Z1,WZ1,0,WE,m.dark); { const g=extrude([[WX0,WE-.05],[WX1,WE-.05],[c,WE+WR-.1]],WZ1-Z1,m.dark,(Z1+WZ1)/2,root,0); }
    stones(F,Z1,WZ1,0,FL); stones(Ez,WX0,WX1,0,FL); stones(B,Z1,WZ1,0,FL);
    const hF=[[6.6,7.8,1.6,3.9],[9.2,10.3,FL,3.4]]; boards(F,Z1,WZ1,FL,WE,{holes:hF}); boards(B,Z1,WZ1,FL,WE,{holes:[[7.4,8.6,1.6,3.6]]}); boards(Ez,WX0,WX1,FL,WE+WR,{top:wt,holes:[[c-1.3,c+1.3,1.6,3.9],[c-.5,c+.5,5.4,6.9]]});
    win(F,7.2,1.6,1.1,2.3); win(B,8.0,1.6,1.1,2.0); win(Ez,c,1.6,2.4,2.3,{nx:4,ny:3}); win(Ez,c,5.4,.9,1.5,{nx:1,ny:2});
    // mudroom door with a little stoop and canopy
    F.bb(L,9.15,10.35,FL,3.4,.02,.12,[52,72,62]); glaze(F,9.35,10.15,2.2,3.2,1,2,{fr:0,d:.12}); F.bb(L,9.0,10.5,3.4,3.6,0,.22,TRIM); bb(L,WX1,WX1+1.1,0,FL-.05,9.0,10.5,shade(STONE[2],.1)); bb(L,WX1,WX1+1.2,3.9,4.05,8.8,10.7,shade(ROOF[0],.05)); [8.9,10.6].forEach(z=>L.push([bg([WX1,3.4,z],[WX1+1.1,3.95,z],.06,.06,4),BLK])); lamp(F,8.6,2.6);
    const k=WR/hw, ov=.5; [1,-1].forEach(s=>seam([c,WE+WR+.1,Z1+.2],[0,0,WZ1-Z1+.3],[s*(hw+ov),-(hw+ov)*k,0],{w:.5,h:2.6})); L.push([at(GEO(.45,.26,WZ1-Z1+.4),c,WE+WR+.3,(Z1+WZ1)/2+.1),shade(ROOF[2],.05)]);
    [1,-1].forEach(s=>L.push([bg([c,WE+WR+.1,WZ1+.5],[c+s*(hw+.5),WE-.45,WZ1+.5],.14,.14,4),TRIM])); L.push([bg([WX1+.6,WE-.5,Z1+.3],[WX1+.6,WE-.5,WZ1+.4],.14,.14,8),TRIM]); band(F,Z1,WZ1,WE-.3,.26); band(Ez,WX0,WX1,WE-.3,.26);
    // the kitchen's flue and a skylight pair on the lit slope
    L.push([bg([-3.2,WE+2,9.6],[-3.2,WE+3.6,9.6],.16,.16,8),[70,72,74]]); { const S=[]; [7.0,8.6].forEach(z=>S.push([at(GEO(1.3,.12,.9),c+1.2,WE+WR-1.1,z,0,0,-Math.atan(k)),shade([86,132,144],.2)])); mesh(S,m.pane); } }
  // ---------- fieldstone chimney on the far gable ----------
  { const [a,b]=CHX, z0=CHZ, z1=Z0, Fz=flip(face('z',z0)), S0=flip(face('x',a)), S1=face('x',b); block(a,b,z0,z1,0,CHT,m.dark); const w=x=>x;
    stones(Fz,a,b,0,CHT); [S0,S1].forEach(G=>stones(G,z0,z1,0,CHT,{w:.5})); block(a+.2,b-.2,z1,z1+1.8,slope(b)-.2,CHT,m.dark); stones(face('x',b-.2),z1,z1+1.8,slope(b-.2)-.3,CHT,{w:.5}); stones(face('z',z1+1.8),a+.2,b-.2,slope(b)-.3,CHT,{w:.5});
    bb(L,a-.12,b+.12,CHT,CHT+.25,z0-.12,z1+1.9,[150,146,140]); bb(L,(a+b)/2-.3,(a+b)/2+.3,CHT+.25,CHT+.75,z0+.5,z0+1.1,[70,72,74]); }
  // ---------- windpump on the sunny corner, with its tank ----------
  { const [x,z]=WP, b=WPB, t=WPT, G=[], lv=n=>n/7*WPH, wd=y=>b+(t-b)*y/WPH, C=[[1,1],[1,-1],[-1,-1],[-1,1]];
    C.forEach(([i,j])=>{ G.push([bg([x+i*b,0,z+j*b],[x+i*t,WPH,z+j*t],.07,.07,4),GALV[0]]); bb(G,x+i*b-.22,x+i*b+.22,0,.35,z+j*b-.22,z+j*b+.22,[170,168,162]); });
    for(let n=1;n<=7;n++){ const y=lv(n),w=wd(y),y0=lv(n-1),w0=wd(y0); C.forEach(([i,j],k)=>{ const [p,q]=C[(k+1)%4]; G.push([bg([x+i*w,y,z+j*w],[x+p*w,y,z+q*w],.045,.045,4),GALV[1]],[bg([x+i*w0,y0,z+j*w0],[x+p*w,y,z+q*w],.03,.03,4),GALV[2]],[bg([x+p*w0,y0,z+q*w0],[x+i*w,y,z+j*w],.03,.03,4),GALV[2]]); }); }
    bb(G,x-.55,x+.55,WPH-.1,WPH+.05,z-.55,z+.55,[150,154,156]); for(let k=0;k<8;k++) G.push([bg([x,WPH-6+k*.75,z+.42],[x,WPH-6+k*.75,z+.62],.03,.03,4),GALV[0]]);
    // head, wheel facing +X, tail vane with the team band
    const hy=WPH+.75; bb(G,x-.4,x+.6,WPH+.05,hy+.25,z-.28,z+.28,[90,96,100]); G.push([bg([x+.6,hy,z],[x+1.05,hy,z],.14,.14,8),[70,74,78]]);
    const W=[]; for(let k=0;k<18;k++){ const a=k/18*PI*2; W.push([at(GEO(.06,1.5,.34),x+1.1,hy+Math.cos(a)*1.25,z+Math.sin(a)*1.25,a,.0,0),shade(GALV[2],.1)]); } for(const r of [.55,1.95]){ for(let k=0;k<18;k++){ const a=k/18*PI*2,a2=(k+1)/18*PI*2; W.push([bg([x+1.1,hy+Math.cos(a)*r,z+Math.sin(a)*r],[x+1.1,hy+Math.cos(a2)*r,z+Math.sin(a2)*r],.035,.035,4),GALV[1]]); } }
    { const g=H.group(x+1.1,hy,z); g.name='wheel'; const M=H.merge(W); M.translate(-(x+1.1),-hy,-z); H.add(M,m.any,0,0,0,g); } G.push([at(cy(.22,.22,.3,10),x+1.12,hy,z,0,0,PI/2),[60,62,64]]);
    G.push([bg([x-.4,hy,z],[x-3.0,hy+.2,z],.06,.06,4),[80,84,88]]); bb(G,x-3.9,x-2.5,hy-.55,hy+.75,z-.04,z+.04,[214,218,220]); mesh(G);
    { const T=face('z',z+.05),V=[]; T.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,0,.06,[1,1,1]); T.bb(V,x-3.85,x-2.55,hy+.1,hy+.3,-.14,-.08,[1,1,1]); H.add(H.merge(V.map(e=>e[0])),m.team); H.bx(x-.6,x+.6,WPH-.08,WPH+.0,z-.6,z+.6,m.team); }
    // pump rod, pump head, galvanised stock tank
    L.push([bg([x,1.1,z],[x,WPH,z],.04,.04,4),[70,74,78]]); bb(L,x-.25,x+.25,0,1.4,z-.25,z+.25,[58,90,74]); L.push([bg([x,1.0,z+.2],[x,1.0,z+1.6],.07,.07,6),[70,74,78]]);
    const S=[]; for(let k=0;k<16;k++){ const a=k/16*PI*2; S.push([at(GEO(.42,.85,.08),x+Math.cos(a)*1.2,.43,z+2.6+Math.sin(a)*1.2,0,-a+PI/2,0),shade(pick(GALV),.12)]); } mesh(S); H.add(cy(1.18,1.18,.75,16),m.black,x,.4,z+2.6); H.add(cy(1.25,1.25,.08,16),m.steel,x,.86,z+2.6); H.add(cy(1.1,1.1,.04,16),m.signG,x,.72,z+2.6); }
  mesh(L); if(Q.length) mesh(Q,m.leaf);
},

// 1: stone foundation, floor deck, first studs, lumber on site
build1(H){
  const {m,face,block,bb,mesh,shade,pick,siteboard,at,GEO}=H, K=kit(H), {flip,stones}=K, L=[];
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); });
  [face('x',WX1),flip(face('x',WX0)),face('z',WZ1)].forEach(F=>{ const s=F.ax==='x'?[Z1,WZ1]:[WX0,WX1]; stones(F,s[0],s[1],0,FL); });
  block(X0,X1,Z0,Z1,0,FL-.1,m.dark); block(WX0,WX1,Z1,WZ1,0,FL-.1,m.dark);
  // subfloor sheets
  for(let x=X0;x<X1-.1;x+=1.2) for(let z=Z0;z<Z1-.1;z+=2.4) bb(L,x+.02,Math.min(X1,x+1.2)-.02,FL-.1,FL,z+.02,Math.min(Z1,z+2.4)-.02,shade([200,170,120],.12));
  for(let x=WX0;x<WX1-.1;x+=1.2) for(let z=Z1;z<WZ1-.1;z+=2.4) bb(L,x+.02,Math.min(WX1,x+1.2)-.02,FL-.1,FL,z+.02,Math.min(WZ1,z+2.4)-.02,shade([200,170,120],.12));
  // first bottom plates and studs on the front wall
  bb(L,X1-.15,X1,FL,FL+.1,Z0,Z1,[196,150,92]); for(let z=Z0+.1;z<-1;z+=.6) bb(L,X1-.15,X1,FL,FL+1.4,z,z+.1,shade([196,150,92],.15));
  // chimney base stones, porch piers, lumber stacks
  { const [a,b]=CHX; block(a,b,CHZ,Z0,0,1.8,m.dark); stones(flip(face('z',CHZ)),a,b,0,1.8); }
  [PZ0+.25,-2.65,2.9,PZ1-.25].forEach(z=>bb(L,PX-.6,PX,0,FL,z-.3,z+.3,shade(STONE[0],.2)));
  for(let k=0;k<6;k++) bb(L,4.8,8.4,k*.2,k*.2+.18,-6.6+(k%2)*.1,-5.0,shade([196,150,92],.2)); for(let k=0;k<4;k++) bb(L,4.8,7.2,k*.14,k*.14+.12,6.4,7.6,shade([208,176,124],.15));
  mesh(L); siteboard(7.6,-1.2,0);
},

// 2: full timber frame of the house, wing and cross gables, porch posts, half the windpump tower
build2(H){
  const {m,face,block,bb,bg,mesh,shade,pick,siteboard,scaffold,at,GEO}=H, K=kit(H), {flip,stones}=K, L=[], WD=[196,150,92], wd=()=>shade(WD,.15);
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); }); [face('x',WX1),face('z',WZ1)].forEach(F=>{ const s=F.ax==='x'?[Z1,WZ1]:[WX0,WX1]; stones(F,s[0],s[1],0,FL); });
  block(X0,X1,Z0,Z1,0,FL-.05,m.dark); block(WX0,WX1,Z1,WZ1,0,FL-.05,m.dark);
  // stud walls: x walls along z, z walls along x, plates at each floor, openings framed
  const studs=(ax,p,s0,s1,y0,y1,top)=>{ for(let s=s0;s<=s1+.01;s+=.6){ const t=top?Math.min(y1,top(s)):y1; ax==='x'?bb(L,p-.15,p,y0,t,s-.05,s+.05,wd()):bb(L,s-.05,s+.05,y0,t,p-.15,p,wd()); } [y0,y1-.1].forEach(y=>ax==='x'?bb(L,p-.15,p,y,y+.1,s0,s1,wd()):bb(L,s0,s1,y,y+.1,p-.15,p,wd())); };
  [[FL,4.4],[4.6,E]].forEach(([y0,y1])=>{ studs('x',X1,Z0,Z1,y0,y1); studs('x',X0+.15,Z0,Z1,y0,y1); studs('z',Z1,X0,X1,y0,y1); studs('z',Z0+.15,X0,X1,y0,y1); bb(L,X0,X1,y1,y1+.25,Z0,Z1,[200,170,120]); });
  studs('z',Z1,X0,X1,E,E+RI,slope); studs('z',Z0+.15,X0,X1,E,E+RI,slope); CG.forEach(([c,w])=>studs('x',X1,c-w,c+w,E,E+CR,z=>E+CR*(1-Math.abs(z-c)/w)));
  // rafters
  { const c=(X0+X1)/2; for(let z=Z0;z<=Z1;z+=.6) [1,-1].forEach(s=>L.push([bg([c,E+RI,z],[c+s*((X1-X0)/2+.5),E-.5,z],.08,.08,4),wd()])); L.push([at(GEO(.12,.35,Z1-Z0),c,E+RI,(Z0+Z1)/2),wd()]); }
  // wing frame
  { const c=(WX0+WX1)/2,hw=(WX1-WX0)/2; studs('x',WX1,Z1,WZ1,FL,WE); studs('x',WX0+.15,Z1,WZ1,FL,WE); studs('z',WZ1,WX0,WX1,FL,WE+WR,x=>WE+WR*(1-Math.abs(x-c)/hw)); for(let z=Z1;z<=WZ1;z+=.6) [1,-1].forEach(s=>L.push([bg([c,WE+WR,z],[c+s*(hw+.4),WE-.4,z],.07,.07,4),wd()])); }
  // porch posts and beam
  [PZ0+.25,-5.2,-2.65,.25,2.9,PZ1-.25].forEach(z=>{ bb(L,PX-.6,PX,0,FL,z-.3,z+.3,shade(STONE[0],.2)); bb(L,PX-.45,PX-.15,FL,PY1,z-.15,z+.15,wd()); }); bb(L,PX-.5,PX-.1,PY1-.3,PY1,PZ0,PZ1,wd());
  // chimney half up, windpump tower half up
  { const [a,b]=CHX; block(a,b,CHZ,Z0,0,6.2,m.dark); stones(flip(face('z',CHZ)),a,b,0,6.2); [flip(face('x',a)),face('x',b)].forEach(G=>stones(G,CHZ,Z0,0,6.2,{w:.5})); }
  { const [x,z]=WP, w=y=>WPB+(WPT-WPB)*y/WPH, C=[[1,1],[1,-1],[-1,-1],[-1,1]], G=[]; C.forEach(([i,j])=>G.push([bg([x+i*WPB,0,z+j*WPB],[x+i*w(7),7,z+j*w(7)],.07,.07,4),GALV[0]])); for(let y=2.3;y<7.1;y+=2.3) C.forEach(([i,j],k)=>{ const [p,q]=C[(k+1)%4]; G.push([bg([x+i*w(y),y,z+j*w(y)],[x+p*w(y),y,z+q*w(y)],.045,.045,4),GALV[1]]); }); mesh(G); }
  scaffold(flip(face('x',X0)),Z0+.4,Z1-.4,7.6,.3);
  for(let k=0;k<4;k++) bb(L,4.8,8.0,k*.2,k*.2+.18,7.0+(k%2)*.1,8.4,shade([196,150,92],.2));
  mesh(L); siteboard(7.6,-1.2,0);
},

// 3: sheathed and wrapped, main roof half done, wing roof in black felt, porch roof framed, windpump without its wheel
build3(H){
  const {m,face,block,bb,bg,mesh,shade,pick,siteboard,scaffold,extrude,root,at,GEO,PI}=H, K=kit(H), {flip,boards,stones,seam,win}=K, L=[], OSB=[[204,176,128],[192,164,116],[214,188,140]], WRAP=[[232,234,236],[222,226,228]];
  const FX=face('x',X1), FZ=face('z',Z1), NZ=flip(face('z',Z0));
  block(X0,X1,Z0,Z1,0,E,m.dark); extrude([[X0,E-.05],[X1,E-.05],[(X0+X1)/2,E+RI-.15]],Z1-Z0,m.dark,(Z0+Z1)/2,root,0);
  [FX,flip(face('x',X0)),FZ,NZ].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); });
  // front already in board and batten below, white wrap above; gable ends in OSB
  boards(FX,Z0,Z1,FL,4.5,{holes:frontHoles()}); boards(FX,Z0,Z1,4.5,E+CR,{cols:WRAP,w:1.4,h:2.7,batt:0,top:gableTop,holes:frontHoles()});
  GWIN.forEach(z=>win(FX,z,1.6,1.24,2.4)); UWIN.forEach(z=>FX.bx(z-.55,z+.55,UY[0],UY[0]+UY[1],0,.04,m.black));
  boards(FZ,X0,X1,FL,E+RI,{cols:OSB,w:1.2,h:2.4,batt:0,top:slope}); boards(NZ,X0,X1,FL,E+RI,{cols:OSB,w:1.2,h:2.4,batt:0,top:slope,holes:[[CHX[0]-.1,CHX[1]+.1,0,20]]}); boards(flip(face('x',X0)),Z0,Z1,FL,E,{cols:OSB,w:1.2,h:2.4,batt:0});
  CG.forEach(([c,w])=>{ const g=extrude([[c-w,E-.05],[c+w,E-.05],[c,E+CR-.1]],3.6,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=X1-1.8; const k=CR/w; [1,-1].forEach(s=>seam([X1+.45,E+CR+.12,c],[-4.2,0,0],[0,-(w+.55)*k,s*(w+.55)],{cols:[[30,30,32],[38,38,40]],w:1.0,h:1.2,ribs:0})); });
  // main roof: back slope finished, front slope still black felt with battens
  { const hw=(X1-X0)/2,c=(X0+X1)/2,ov=.6,k=RI/hw; seam([c,E+RI+.1,Z0-ov],[0,0,Z1-Z0+2*ov],[-(hw+ov),-(hw+ov)*k,0]); seam([c,E+RI+.1,Z0-ov],[0,0,Z1-Z0+2*ov],[hw+ov,-(hw+ov)*k,0],{cols:[[30,30,32],[38,38,40]],w:1.0,h:1.2,ribs:0}); for(let t=.6;t<hw;t+=.9) bb(L,c+t-.06,c+t+.06,E+RI-t*k+.2,E+RI-t*k+.32,Z0-.5,Z1+.5,[196,150,92]); }
  // wing: roof in felt
  { const c=(WX0+WX1)/2,hw=(WX1-WX0)/2,k=WR/hw; block(WX0,WX1,Z1,WZ1,0,WE,m.dark); extrude([[WX0,WE-.05],[WX1,WE-.05],[c,WE+WR-.1]],WZ1-Z1,m.dark,(Z1+WZ1)/2,root,0); boards(face('z',WZ1),WX0,WX1,FL,WE+WR,{cols:OSB,w:1.2,h:2.4,batt:0,top:x=>WE+WR*(1-Math.abs(x-c)/hw)}); boards(face('x',WX1),Z1,WZ1,FL,WE,{cols:WRAP,w:1.4,h:2.7,batt:0}); stones(face('x',WX1),Z1,WZ1,0,FL); stones(face('z',WZ1),WX0,WX1,0,FL);
    [1,-1].forEach(s=>seam([c,WE+WR+.1,Z1+.2],[0,0,WZ1-Z1+.3],[s*(hw+.5),-(hw+.5)*k,0],{cols:[[30,30,32],[38,38,40]],w:1.0,h:1.2,ribs:0})); }
  // porch: posts, beam, rafters, no roof yet
  { const D=[]; stones(face('x',PX),PZ0,PZ1,0,FL,{h:.4}); for(let z=PZ0;z<PZ1-.05;z+=.28) D.push([at(GEO(PX-X1+.1,.12,.24),(X1+PX)/2,FL+.06,z+.14),shade(pick(DECK),.18)]); mesh(D); [PZ0+.25,-5.2,-2.65,.25,2.9,PZ1-.25].forEach(z=>bb(L,PX-.5,PX-.08,FL,PY1,z-.21,z+.21,TRIM)); bb(L,X1,PX+.1,PY1-.25,PY1,PZ0,PZ1,TRIM);
    for(let z=PZ0;z<=PZ1;z+=.9) L.push([bg([X1,PY,z],[PX+.4,PY1+.1,z],.07,.07,4),[196,150,92]]); }
  // chimney topped out, windpump tower done but no wheel
  { const [a,b]=CHX; block(a,b,CHZ,Z0,0,CHT-1.4,m.dark); stones(flip(face('z',CHZ)),a,b,0,CHT-1.4); [flip(face('x',a)),face('x',b)].forEach(G=>stones(G,CHZ,Z0,0,CHT-1.4,{w:.5})); }
  { const [x,z]=WP, w=y=>WPB+(WPT-WPB)*y/WPH, C=[[1,1],[1,-1],[-1,-1],[-1,1]], G=[]; C.forEach(([i,j])=>G.push([bg([x+i*WPB,0,z+j*WPB],[x+i*WPT,WPH,z+j*WPT],.07,.07,4),GALV[0]])); for(let n=1;n<=7;n++){ const y=n/7*WPH,y0=(n-1)/7*WPH; C.forEach(([i,j],k)=>{ const [p,q]=C[(k+1)%4]; G.push([bg([x+i*w(y),y,z+j*w(y)],[x+p*w(y),y,z+q*w(y)],.045,.045,4),GALV[1]],[bg([x+i*w(y0),y0,z+j*w(y0)],[x+p*w(y),y,z+q*w(y)],.03,.03,4),GALV[2]]); }); } bb(G,x-.55,x+.55,WPH-.1,WPH+.05,z-.55,z+.55,[150,154,156]); mesh(G); }
  scaffold(face('z',Z1+.05),X1-3.4,X1,E-.6,.1);
  mesh(L); siteboard(7.6,-1.2,0);
},

// 1: burnt out, roof gone, black frame and sooty boards, the stone chimney stands, the windpump buckled
destroyed1(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,broken,at,GEO,R,J,BURNT,cy,PI}=H, K=kit(H), {flip,boards,stones,band}=K, L=[];
  const SOOT=[[96,92,86],[70,66,62],[120,116,108],[56,52,48]], CHAR=[[44,38,34],[58,50,44],[36,32,30]], SST=STONE.map(q=>q.map(v=>v*.62+18));
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.5);
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL); });
  // ragged walls: boards burnt to different heights, window holes still in them
  boards(face('x',X1),Z0,Z1,FL,E,{cols:SOOT,batt:0,top:z=>4.2+Math.sin(z*1.7)*1.6+Math.cos(z*3.3)*.8+(z<-3?1.8:0),holes:frontHoles()});
  boards(face('x',X1-.3),Z0,Z1,FL,E,{cols:CHAR,batt:0,top:z=>3.4+Math.sin(z*2.3)*1.1});
  boards(flip(face('x',X0)),Z0,Z1,FL,E,{cols:CHAR,batt:0,top:z=>3+Math.sin(z*1.3)*1.5});
  boards(face('z',Z1),X0,X1,FL,E,{cols:SOOT,batt:0,top:x=>5.2+Math.sin(x*1.9)*1.4}); boards(flip(face('z',Z0)),X0,X1,FL,E,{cols:SOOT,batt:0,top:x=>6+Math.sin(x*2.1)*1.6,holes:[[CHX[0]-.1,CHX[1]+.1,0,20]]});
  // charred studs and rafters still standing
  for(let z=Z0+.4;z<Z1;z+=1.3){ const t=4+R()*3.5; bb(L,X1-.4,X1-.25,FL,t,z,z+.12,pick(CHAR)); }
  for(let k=0;k<5;k++){ const z=Z0+1.5+k*2.6; L.push([bg([X1-.3,4.6,z],[X1-2.6,1.2,z+J(1)],.1,.1,4),pick(CHAR)]); }
  // porch: posts partly standing, roof fallen onto the deck
  { const D=[]; for(let z=PZ0;z<PZ1-.05;z+=.28) D.push([at(GEO(PX-X1+.1,.12,.24),(X1+PX)/2,FL+.06,z+.14),shade(pick(CHAR),.2)]); mesh(D); stones(face('x',PX),PZ0,PZ1,0,FL,{h:.4,cols:SOOT});
    [[PZ0+.25,PY1],[-5.2,2.6],[.25,PY1],[2.9,1.8],[PZ1-.25,3.2]].forEach(([z,t])=>bb(L,PX-.5,PX-.08,FL,t,z-.21,z+.21,shade([150,146,138],.2))); for(let i=0;i<5;i++) L.push([at(GEO(PX-X1+.4,.14,2.6),(X1+PX)/2+.2,FL+.4+R()*.9,PZ0+1.5+i*2.8,J(.4),J(.3),.3+J(.3)),shade(pick(ROOF),.2)]); }
  // wing: low ragged walls
  boards(face('x',WX1),Z1,WZ1,FL,WE,{cols:SOOT,batt:0,top:z=>2.6+Math.sin(z*2.1)*1.2}); boards(face('z',WZ1),WX0,WX1,FL,WE+2,{cols:SOOT,batt:0,top:x=>3.6+Math.sin(x*1.6)*1.4}); stones(face('x',WX1),Z1,WZ1,0,FL); stones(face('z',WZ1),WX0,WX1,0,FL);
  // the chimney stands to the top, sooted
  { const [a,b]=CHX; block(a,b,CHZ,Z0,0,CHT-.6,m.dark); stones(flip(face('z',CHZ)),a,b,0,CHT-.6,{cols:SST}); [flip(face('x',a)),face('x',b)].forEach(G=>stones(G,CHZ,Z0,0,CHT-.6,{w:.5,cols:SST})); block(a+.2,b-.2,Z0,Z0+1.2,0,CHT-.6,m.dark); stones(face('x',b-.2),Z0,Z0+1.2,0,CHT-.6,{w:.5,cols:SST}); stones(face('z',Z0+1.2),a+.2,b-.2,0,CHT-.6,{w:.5,cols:SST}); stones(flip(face('x',a+.2)),Z0,Z0+1.2,0,CHT-.6,{w:.5,cols:SST}); }
  // windpump buckled at mid height, the top leaning over the porch, wheel bent
  { const [x,z]=WP, C=[[1,1],[1,-1],[-1,-1],[-1,1]], G=[], kh=7.2, w=y=>WPB+(WPT-WPB)*y/WPH, top=[x-4.2,kh+5.4,z+2.6];
    C.forEach(([i,j])=>G.push([bg([x+i*WPB,0,z+j*WPB],[x+i*w(kh),kh,z+j*w(kh)],.07,.07,4),[120,124,126]])); for(let y=2.3;y<kh;y+=2.3) C.forEach(([i,j],k)=>{ const [p,q]=C[(k+1)%4]; G.push([bg([x+i*w(y),y,z+j*w(y)],[x+p*w(y),y,z+q*w(y)],.045,.045,4),[130,134,136]]); });
    C.forEach(([i,j])=>G.push([bg([x+i*w(kh),kh,z+j*w(kh)],[top[0]+i*.3,top[1],top[2]+j*.3],.06,.06,4),[110,114,116]])); for(let t=.25;t<1;t+=.25) C.forEach(([i,j],k)=>{ const [p,q]=C[(k+1)%4],P=(a,b)=>[x+a*w(kh)+(top[0]+a*.3-x-a*w(kh))*t,kh+(top[1]-kh)*t,z+b*w(kh)+(top[2]+b*.3-z-b*w(kh))*t]; G.push([bg(P(i,j),P(p,q),.04,.04,4),[120,124,126]]); });
    for(let k=0;k<12;k++){ const a=k/12*PI*2; G.push([at(GEO(.06,1.3,.32),top[0]-.2,top[1]+Math.cos(a)*1.0,top[2]+Math.sin(a)*1.0+J(.2),a+J(.4),J(.5),J(.3)),[150,154,156]]); } mesh(G); }
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.6,220,{ember:.1}); rubble(WX0+.3,WX1-.3,Z1,WZ1-.3,2.0,80);
  { const S=[]; for(let k=0;k<5;k++) S.push([at(GEO(.42,.85,.08),WP[0]+Math.cos(k)*1.2,.43,WP[1]+2.6+Math.sin(k)*1.2,0,-k+PI/2,0),[140,144,146]]); mesh(S); }
  band(face('z',Z1),X0+.4,X0+2.4,3.4,.2);
  mesh(L);
},

// 2: a low heap on the stone foundation, the chimney stump and the windpump wheel in the grass
destroyed2(H){
  const {m,face,block,bb,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J,PI}=H, K=kit(H), {flip,stones}=K, L=[];
  const SOOT=[[96,92,86],[70,66,62],[120,116,108],[56,52,48]];
  scorch(X0-.5,PX+.5,Z0-.5,WZ1+.5);
  [face('x',X1),flip(face('x',X0)),face('z',Z1),flip(face('z',Z0))].forEach(F=>{ const s=F.ax==='x'?[Z0,Z1]:[X0,X1]; stones(F,s[0],s[1],0,FL,{cols:SOOT}); }); stones(face('x',PX),PZ0,PZ1,0,FL,{h:.4,cols:SOOT}); stones(face('z',WZ1),WX0,WX1,0,FL,{cols:SOOT});
  { const [a,b]=CHX; block(a,b,CHZ,Z0,0,3.0,m.dark); stones(flip(face('z',CHZ)),a,b,0,3.0,{cols:SOOT,top:x=>3.0-(x-a)*.5}); [flip(face('x',a)),face('x',b)].forEach(G=>stones(G,CHZ,Z0,0,2.4,{w:.5,cols:SOOT})); }
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.6,300); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.6,120); rubble(X1,PX,PZ0,PZ1,1.0,70);
  // windpump: stub legs and the wheel lying in the grass
  { const [x,z]=WP, G=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>G.push([bg([x+i*WPB,0,z+j*WPB],[x+i*WPB*.9+J(.4),1.2+R(),z+j*WPB*.9],.07,.07,4),[120,124,126]])); const cx=x-1.6,cz=z+2.2; for(let k=0;k<14;k++){ const a=k/14*PI*2; G.push([at(GEO(1.3,.06,.3),cx+Math.cos(a)*1.0,.12+Math.abs(Math.sin(a))*.08,cz+Math.sin(a)*1.0,0,-a,0),[150,154,156]]); } mesh(G); }
}}); }
