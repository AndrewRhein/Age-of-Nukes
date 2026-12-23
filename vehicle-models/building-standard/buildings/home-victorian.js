// Victorian House (city style `home-victorian`), 2 × 2 tiles. Replaces B-092.
// A Queen Anne house: a steep front gable with fish-scale shingles on the sunlit +X front, a cross gable with a
// canted bay window on the +Z side, a round corner turret with a tall candle-snuffer roof on the sunny corner,
// a wraparound porch with turned posts and spindle frieze, a tall corbelled chimney and a low kitchen lean-to behind.
// Butter-yellow clapboard, white gingerbread trim, deep red accents, plum-grey slate. Freshly painted.
{
// ---------- shared by every state (metres) ----------
const AX0=-6, AX1=6, AZ0=-5, AZ1=5, PL=1.0, E=9.9, AR=6.6;          // main block, plinth, eaves, gable rise (ridge along x)
const BX0=-5.2, BX1=1.8, BZ1=9.4, BR=4.9, BC=-1.7;                 // cross wing on +Z: box, rise, ridge line x
const TC=[5.7,-5.0], TRAD=2.45, TE=13.2, TRR=7.8, TN=16;            // turret: centre, radius, wall top, cone rise, sides
const PX1=8.6, PZ0=-2.6, PE=4.9;                                    // porch: front edge, start, roof plate height
const KX0=-9.2, KZ0=-3.6, KZ1=3.2, KE=5.6, KH=7.4;                  // kitchen lean-to: low and high eaves
const CHX=-2.6, CHZ=3.0, CHT=E+AR+2.4;                               // chimney
const Y1=3.5, Y2=7.6;                                               // window centres, ground and upper floor
const WALL=[[228,206,146],[220,198,138],[234,214,158],[214,192,134],[224,202,150]];
const SCALE=[[150,62,52],[138,56,48],[160,70,58],[128,52,46]];
const SLATE=[[92,80,88],[104,90,96],[82,72,80],[112,98,104],[96,84,92]];
const WHITE=[240,236,226], RED=[132,46,42], DOORC=[96,52,34], WOOD=[[196,150,92],[180,134,80],[208,164,106]], STONE=[[176,168,156],[164,156,146],[188,180,168]], BRICK=[[156,72,52],[144,64,48],[166,82,60],[134,60,46]];
const LT=[255,222,150];

// ---------- shared tools ----------
const tools=H=>{ const {THREE,add,m,V,at,shade,pick,mesh,GEO,R,face,bx,bb,bg}=H;
  const bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  // courses of boards, shingles or bricks, staggered, each its own shade; lap adds the drip edge that gives clapboard its lines
  const course=(F,s0,s1,y0,y1,{len=2.4,h=.42,cols=WALL,holes=[],top=null,mt=m.any,d0=.03,d1=.12,gap=.05,lap=0,v=.18}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh,d=c+rh; let a=s0-((j*7)%3)*len/3;
      while(a<s1-.02){ let b=a+len*(.8+R()*.4); if(s1-b<len*.3) b=s1; const A=Math.max(s0,a),B=Math.min(s1,b); a=b; const up=top?Math.min(d,top((A+B)/2)):d; if(up-c<.08||B-A<.08) continue;
        let P=[[A,B,c,up]]; for(const [p,q,u,w] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||w<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,w),D]]).filter(([A,B,C,D])=>B-A>.06&&D-C>.06);
        const t=shade(pick(cols),v); P.forEach(([p,q,u,w])=>{ F.bb(L,p+gap/2,q-gap/2,u+(lap?0:gap/2),w-gap/2,d0,d1,t); if(lap&&w-u>.2) F.bb(L,p+gap/2,q-gap/2,u,u+.1,d1,d1+lap,t.map(x=>x*.9)); }); } }
    mesh(L,mt); };
  // lapped tiles over a four-sided patch: A,B along the eave, D above A, C above B (C=D gives a triangle)
  const tiles=(A,B,C,D,{tw=.8,th=.55,cols=SLATE,mt=m.any,lift=.2,back=1}={})=>{ [A,B,C,D]=[A,B,C,D].map(p=>V(...p)); const L=[],sl=(A.distanceTo(D)+B.distanceTo(C))/2,rows=Math.max(1,Math.round(sl/th));
    for(let j=0;j<rows;j++){ const t=(j+.5)/rows,l=A.clone().lerp(D,t),r=B.clone().lerp(C,t),len=l.distanceTo(r); if(len<.12) continue; const e=r.clone().sub(l).normalize(),up=D.clone().lerp(C,.5).sub(A.clone().lerp(B,.5)).normalize(),n=new THREE.Vector3().crossVectors(up,e); if(n.y<0) n.negate(); const z=new THREE.Vector3().crossVectors(e,n),sg=z.dot(up)>0?-1:1,h=sl/rows,cnt=Math.max(1,Math.round(len/tw)),w=len/cnt,off=(j%2)*w/2;
      for(let i=-(j%2);i<cnt;i++){ const a=Math.max(0,i*w+off),b=Math.min(len,(i+1)*w+off); if(b-a<.1) continue; const g=GEO(b-a-.06,.12,h+.1); g.applyMatrix4(new THREE.Matrix4().makeRotationX(sg*.09+(R()-.5)*.03)); g.applyMatrix4(new THREE.Matrix4().makeBasis(e,n,z)); const P=l.clone().addScaledVector(e,(a+b)/2).addScaledVector(n,lift); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(cols),.3)]); } }
    mesh(L,mt); if(back){ const p=[],n=new THREE.Vector3().crossVectors(B.clone().sub(A),D.clone().sub(A)).normalize(); if(n.y<0) n.negate(); const o=[A,B,C,D].map(q=>q.clone().addScaledVector(n,.02)); p.push(...o[0].toArray(),...o[1].toArray(),...o[2].toArray(),...o[0].toArray(),...o[2].toArray(),...o[3].toArray(),...o[0].toArray(),...o[2].toArray(),...o[1].toArray(),...o[0].toArray(),...o[3].toArray(),...o[2].toArray()); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); add(g,m.black); } };
  const cap=(a,b,q=SLATE[1],r=.2)=>{ const A=V(...a),B=V(...b),n=Math.max(1,Math.round(A.distanceTo(B)/.8)),L=[]; for(let i=0;i<n;i++) L.push([bg(A.clone().lerp(B,i/n).toArray(),A.clone().lerp(B,(i+1.05)/n).toArray(),r,r,6),shade(q,.25)]); mesh(L); };
  const gwall=(x0,x1,z0,z1,y,rise,ax,mt)=>{ if(ax==='z'){ const c=(x0+x1)/2; H.extrude([[x0,y],[x1,y],[c,y+rise]],z1-z0,mt,(z0+z1)/2,H.root,0); } else { const c=(z0+z1)/2,g=H.extrude([[z0,y],[z1,y],[c,y+rise]],x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; } };
  // tall one-over-one sash: white casing with a bracketed hood, red sash bars
  const sash=(F,s,y,{w=1.15,h=2.9,hood=1}={})=>{ H.glaze(F,s-w/2,s+w/2,y-h/2,y+h/2,1,2,{warm:.14,fr:0}); const L=[]; F.bb(L,s-w/2,s+w/2,y-.07,y+.07,.12,.24,RED); F.bb(L,s-w/2-.28,s+w/2+.28,y-h/2-.26,y-h/2,0,.42,WHITE); [-1,1].forEach(o=>F.bb(L,s+o*(w/2+.1)-.13,s+o*(w/2+.1)+.13,y-h/2,y+h/2,0,.3,WHITE));
    if(hood){ F.bb(L,s-w/2-.35,s+w/2+.35,y+h/2,y+h/2+.32,0,.36,WHITE); F.bb(L,s-w/2-.45,s+w/2+.45,y+h/2+.32,y+h/2+.46,0,.55,WHITE); [-1,1].forEach(o=>F.bb(L,s+o*(w/2+.28)-.08,s+o*(w/2+.28)+.08,y+h/2-.3,y+h/2,.25,.48,WHITE)); } else F.bb(L,s-w/2-.22,s+w/2+.22,y+h/2,y+h/2+.24,0,.32,WHITE);
    mesh(L); };
  // a ring of boards or shingles round a cylinder, with optional window openings (angle ranges)
  const ring=(cx,cz,r,y0,y1,{h=.42,n=TN*2,cols=WALL,open=[],d=.12,lap=.05,mt=m.any}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows,seg=2*Math.PI/n,w=2*r*Math.tan(seg/2);
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+.5)*seg,c=y0+j*rh; if(open.some(([a,b,u,v])=>t>a&&t<b&&c+rh>u&&c<v)) continue; const q=shade(pick(cols),.18); L.push([at(GEO(w+.02,rh-.04,d),cx+Math.cos(t)*(r+d/2),c+rh/2,cz+Math.sin(t)*(r+d/2),0,-t+Math.PI/2,0),q]); if(lap) L.push([at(GEO(w+.02,.1,d+lap),cx+Math.cos(t)*(r+(d+lap)/2),c+.05,cz+Math.sin(t)*(r+(d+lap)/2),0,-t+Math.PI/2,0),q.map(x=>x*.9)]); }
    mesh(L,mt); };
  return {bk,course,tiles,cap,gwall,sash,ring};
};

// ---------- pieces shared by the finished house and the stages ----------
const clap={len:4.4,h:.4,lap:.07,d1:.1,gap:.03};
const turretRoof=(T,{cols=SLATE}={})=>{ const [cx,cz]=TC, r=TRAD+.55, ap=[cx,TE+TRR,cz]; for(let i=0;i<TN;i++){ const a=i/TN*2*Math.PI,b=(i+1)/TN*2*Math.PI; T.tiles([cx+Math.cos(b)*r,TE-.25,cz+Math.sin(b)*r],[cx+Math.cos(a)*r,TE-.25,cz+Math.sin(a)*r],ap,ap,{tw:.55,th:.5,cols}); } };
const mainRoof=(T,{front=1,back=1,cols=SLATE}={})=>{ const o=.65,k=AR/((AZ1-AZ0)/2),y0=E-o*k; if(front) T.tiles([AX0-.7,y0,AZ1+o],[AX1+.7,y0,AZ1+o],[AX1+.7,E+AR,0],[AX0-.7,E+AR,0],{cols}); if(back) T.tiles([AX1+.7,y0,AZ0-o],[AX0-.7,y0,AZ0-o],[AX0-.7,E+AR,0],[AX1+.7,E+AR,0],{cols}); if(front&&back) T.cap([AX0-.7,E+AR+.14,0],[AX1+.7,E+AR+.14,0]); };
const wingRoof=(T,{cols=SLATE}={})=>{ const o=.6,hw=(BX1-BX0)/2,k=BR/hw,y0=E-o*k,z0=1.2; T.tiles([BX1+o,y0,BZ1+.65],[BX1+o,y0,z0],[BC,E+BR,z0],[BC,E+BR,BZ1+.65],{cols}); T.tiles([BX0-o,y0,z0],[BX0-o,y0,BZ1+.65],[BC,E+BR,BZ1+.65],[BC,E+BR,z0],{cols}); T.cap([BC,E+BR+.14,z0],[BC,E+BR+.14,BZ1+.65]); };
// gingerbread on a gable: white bargeboards with drops, a king post and collar at the apex
const barge=(H,L,pts,ax)=>{ const {bg}=H; const [a,apex,b]=pts; [[a,apex],[apex,b]].forEach(([p,q])=>{ L.push([bg(p,q,.2,.2,4),WHITE]); const n=7; for(let i=1;i<n;i++){ const t=i/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,z=p[2]+(q[2]-p[2])*t; L.push([bg([x,y,z],[x,y-.55,z],.08,.04,5),WHITE]); } }); const c=apex, ky=c[1]-2.2; L.push([bg([c[0],c[1]-.2,c[2]],[c[0],ky,c[2]],.1,.1,4),WHITE]); const s=ax==='x'?[0,0,1.6]:[1.6,0,0]; L.push([bg([c[0]-s[0],ky+.35,c[2]-s[2]],[c[0]+s[0],ky+.35,c[2]+s[2]],.09,.09,4),WHITE]); [-1,1].forEach(d=>L.push([bg([c[0]+d*s[0]*.9,ky+.35,c[2]+d*s[2]*.9],[c[0],ky+1.5,c[2]],.07,.07,4),WHITE])); L.push([bg([c[0],c[1],c[2]],[c[0],c[1]+1.1,c[2]],.07,.03,6),[60,56,52]]); };

registerBuilding({ id:'home-victorian', name:'Victorian House', role:'Queen Anne home with a corner turret and wraparound porch · 2 × 2 tiles', dist:54, ty:7.6, seed:92,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,bush,glaze,R}=H, T=tools(H), {bk,course,tiles,cap,gwall,sash,ring}=T;
  const FX=face('x',AX1), BKX=bk(face('x',AX0)), BKZ=bk(face('z',AZ0)), FZa=face('z',AZ1), BFX=face('x',BX1), BFZ=face('z',BZ1), L=[], Q=[];
  const [tx,tz]=TC;
  // ---------- main block: plinth, clapboard, fish-scale front gable ----------
  block(AX0,AX1,AZ0,AZ1,0,E,m.slab); gwall(AX0,AX1,AZ0,AZ1,E,AR,'x',m.slab); block(BX0,BX1,AZ1,BZ1,0,E,m.slab); gwall(BX0,BX1,1,BZ1,E,BR,'z',m.slab);
  const door=[1.2,2.9,PL,PL+3.4];
  course(FX,AZ0+1.2,AZ1,PL,E,{...clap,holes:[door,[-1.6,-.2,Y1-1.6,Y1+1.6],[-1.6,-.2,Y2-1.6,Y2+1.6],[1.4,2.8,Y2-1.6,Y2+1.6]]}); course(FX,AZ0+1.2,AZ1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18});
  course(FX,AZ0+.3,AZ1-.3,E,E+3.1,{len:.45,h:.36,cols:WALL,d1:.12,gap:.04,holes:[[-1.1,1.1,E+.4,E+2.6]],top:z=>E+AR*(1-Math.abs(z)/AZ1)-.12}); course(FX,AZ0+.6,AZ1-.6,E+3.1,E+AR,{len:.42,h:.34,cols:SCALE,d1:.14,gap:.04,top:z=>E+AR*(1-Math.abs(z)/AZ1)-.12,holes:[[-.7,.7,E+3.4,E+4.8]]});
  FX.bb(L,-2.45,2.45,E+3.0,E+3.2,0,.36,WHITE); FX.bb(L,AZ0+1.2,AZ1-.5,E-.25,E+.15,0,.5,WHITE);
  sash(FX,-.9,Y1); sash(FX,-.9,Y2); sash(FX,2.1,Y2); glaze(FX,-1.0,1.0,E+.5,E+2.5,2,1,{warm:.2,fr:0}); FX.bb(L,-1.25,1.25,E+.25,E+.5,0,.4,WHITE); FX.bb(L,-1.2,1.2,E+2.5,E+2.75,0,.36,WHITE); glaze(FX,-.6,.6,E+3.45,E+4.75,1,1,{warm:.3,fr:0}); FX.bb(L,-.75,.75,E+4.75,E+4.95,0,.3,WHITE);
  // front door: double leaf, transom, brass
  FX.bb(L,1.0,3.1,PL,PL+3.55,0,.2,WHITE); FX.bb(L,1.3,2.8,PL+.05,PL+2.85,.1,.24,DOORC); [1.65,2.45].forEach(s=>{ FX.bb(L,s-.28,s+.28,PL+1.7,PL+2.6,.24,.3,[150,196,200]); FX.bb(L,s-.28,s+.28,PL+.3,PL+1.4,.24,.3,shade(DOORC,.1)); }); glaze(FX,1.3,2.8,PL+2.95,PL+3.4,3,1,{warm:.6,fr:0});
  course(BKX,AZ0,AZ1,0,E,{...clap}); course(BKX,AZ0+.6,AZ1-.6,E,E+AR,{len:.42,h:.34,cols:SCALE,d1:.14,top:z=>E+AR*(1-Math.abs(z)/AZ1)-.12}); course(BKZ,AX0,AX1,0,E,{...clap,holes:[[1.2,4.5,0,E]]}); course(FZa,AX0,BX0,0,E,{...clap}); course(FZa,BX1,AX1,PL,E,{...clap,holes:[[3.3,4.5,Y2-1.6,Y2+1.6]]}); course(FZa,BX1,AX1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18});
  sash(FZa,3.9,Y2); [-3.5,0].forEach(z=>{ sash(BKX,z,Y1,{hood:0}); sash(BKX,z,Y2,{hood:0}); }); [-2.6,.4].forEach(x=>{ sash(BKZ,x,Y1,{hood:0}); sash(BKZ,x,Y2,{hood:0}); });
  // ---------- cross wing on +Z: canted bay window, its own gable ----------
  { const c=BC,hw=(BX1-BX0)/2; course(BFZ,BX0,BX1,PL,E,{...clap,holes:[[c-2.0,c+2.0,0,PL+3.9]]}); course(BFZ,BX0,BX1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); course(BFZ,BX0+.5,BX1-.5,E,E+BR,{len:.42,h:.34,cols:SCALE,d1:.14,gap:.04,top:x=>E+BR*(1-Math.abs(x-c)/hw)-.12,holes:[[c-.6,c+.6,E+.9,E+2.4]]}); BFZ.bb(L,BX0-.2,BX1+.2,E-.25,E+.15,0,.5,WHITE);
    sash(BFZ,c,Y2,{w:1.4}); glaze(BFZ,c-.5,c+.5,E+.95,E+2.35,1,1,{warm:.2,fr:0}); BFZ.bb(L,c-.7,c+.7,E+2.35,E+2.55,0,.3,WHITE);
    // canted bay: three faces on a stone base, its own little slate roof
    const by0=PL, by1=PL+3.6, d=1.4, w0=1.9, w1=1.15, pts=[[c-w0,BZ1],[c-w1,BZ1+d],[c+w1,BZ1+d],[c+w0,BZ1]];
    { const sh=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))),g=new THREE.ExtrudeGeometry(sh,{depth:by1+.3,bevelEnabled:false}); g.rotateX(-PI/2); add(g,m.slab); } for(let i=0;i<3;i++){ const [a,b]=[pts[i],pts[i+1]],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,ln=Math.hypot(b[0]-a[0],b[1]-a[1]),an=Math.atan2(b[1]-a[1],b[0]-a[0]); const nx=Math.sin(an),nz=-Math.cos(an),G=[],P=[];
      G.push([at(GEO(ln-.15,1.0,.14),mx+nx*.07,PL+.5,mz+nz*.07,0,-an,0),shade(WALL[0],.1)],[at(GEO(ln-.1,.26,.3),mx+nx*.12,PL+1.0,mz+nz*.12,0,-an,0),WHITE],[at(GEO(ln-.1,.5,.2),mx+nx*.1,by1+.05,mz+nz*.1,0,-an,0),WHITE],[at(GEO(ln-.1,PL,.2),mx+nx*.1,PL/2,mz+nz*.1,0,-an,0),shade(STONE[0],.1)]);
      P.push([at(GEO(ln-.5,by1-PL-1.4,.08),mx+nx*.06,(PL+1.2+by1-.2)/2,mz+nz*.06,0,-an,0),shade(pick([[72,120,132],[92,142,150],[196,160,92]]),.3)]); mesh(G); mesh(P,m.pane); }
    const ry=by1+.3; tiles([c-w0-.3,ry,BZ1+.2],[c-w1-.2,ry,BZ1+d+.35],[c-w1+.3,ry+1.0,BZ1+.15],[c-w0+.2,ry+1.0,BZ1+.05],{tw:.5,th:.4}); tiles([c-w1-.2,ry,BZ1+d+.35],[c+w1+.2,ry,BZ1+d+.35],[c+w1-.3,ry+1.0,BZ1+.15],[c-w1+.3,ry+1.0,BZ1+.15],{tw:.5,th:.4}); tiles([c+w1+.2,ry,BZ1+d+.35],[c+w0+.3,ry,BZ1+.2],[c+w0-.2,ry+1.0,BZ1+.05],[c+w1-.3,ry+1.0,BZ1+.15],{tw:.5,th:.4});
    course(BFX,AZ1,BZ1,PL,E,{...clap,holes:[[6.6,7.9,Y1-1.6,Y1+1.6],[6.6,7.9,Y2-1.6,Y2+1.6]]}); course(BFX,AZ1,BZ1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); sash(BFX,7.25,Y1); sash(BFX,7.25,Y2); course(bk(face('x',BX0)),AZ1,BZ1,0,E,{...clap});
    barge(H,L,[[BX1+.62,E-.55,BZ1+.72],[c,E+BR+.12,BZ1+.72],[BX0-.62,E-.55,BZ1+.72]],'z'); }
  barge(H,L,[[AX1+.78,E-.55,AZ1+.68],[AX1+.78,E+AR+.12,0],[AX1+.78,E-.55,AZ0-.68]],'x');
  // ---------- roofs, iron cresting and chimney ----------
  mainRoof(T); wingRoof(T);
  { const C=[],IR=[46,44,42],crest=(a,b)=>{ const n=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.42); C.push([bg([a[0],a[1]+.75,a[2]],[b[0],b[1]+.75,b[2]],.04,.04,4),IR]); for(let i=0;i<=n;i++){ const x=a[0]+(b[0]-a[0])*i/n,z=a[2]+(b[2]-a[2])*i/n; C.push([bg([x,a[1],z],[x,a[1]+(i%2?.95:.7),z],.035,.02,4),IR]); } }; crest([AX0-.5,E+AR+.3,0],[AX1+.2,E+AR+.3,0]); crest([BC,E+BR+.3,1.6],[BC,E+BR+.3,BZ1+.4]); mesh(C); }
  { const x=CHX,z=CHZ,w=.75,d=.6; bx(x-w,x+w,E,CHT,z-d,z+d,m.slab); [face('x',x+w),face('z',z+d),bk(face('x',x-w)),bk(face('z',z-d))].forEach((F,i)=>{ const ax=F.ax,s0=ax==='x'?z-d:x-w,s1=ax==='x'?z+d:x+w; course(F,s0,s1,E+2,CHT-1.2,{len:.6,h:.34,cols:BRICK,d0:0,d1:.06,gap:.04}); course(F,s0-.2,s1+.2,CHT-1.2,CHT,{len:.6,h:.3,cols:BRICK,d0:0,d1:.24,gap:.04}); });
    bb(L,x-w-.3,x+w+.3,CHT,CHT+.2,z-d-.3,z+d+.3,STONE[0]); [-.35,.35].forEach(o=>L.push([at(cy(.2,.24,.8,8),x+o,CHT+.6,z),[166,94,70]])); }
  // ---------- turret: round tower of clapboard, a ring of tall windows, fish-scale frieze, team band, cone ----------
  { block(tx-1.6,tx,tz-1.6,tz+1.6,0,TE,m.slab); add(cy(TRAD,TRAD,TE,TN*2),m.slab,tx,TE/2,tz); const win=[0,1,2,3,4,5].map(i=>{ const a=-PI*.62+i*PI*.38; return a; });
    const open=[]; win.forEach(a=>{ open.push([a-.17,a+.17,Y2-1.5,Y2+1.5]); if(Math.cos(a)>.2||Math.sin(a)>.2) open.push([a-.17,a+.17,Y1-1.5,Y1+1.5]); });
    const norm=t=>(t+2*PI)%(2*PI), op=open.map(([a,b,u,v])=>[norm(a),norm(a)+(b-a),u,v]); ring(tx,tz,TRAD,PL,E,{open:op}); ring(tx,tz,TRAD,0,PL,{cols:STONE,h:.5,lap:0,d:.18}); ring(tx,tz,TRAD,E,TE-.8,{cols:SCALE,h:.34,n:TN*3,lap:0,d:.14,open:win.map(a=>[norm(a)-.12,norm(a)+.12,E+.6,E+2.2])});
    const G=[],P=[]; op.forEach(([a,b,u,v])=>{ const t=(a+b)/2,cx=tx+Math.cos(t)*(TRAD+.05),cz=tz+Math.sin(t)*(TRAD+.05),r=-t+PI/2; P.push([at(GEO(.78,v-u-.3,.08),cx,(u+v)/2,cz,0,r,0),shade(pick(R()<.2?[[196,160,92]]:[[72,120,132],[92,142,150],[54,96,110]]),.3)]); G.push([at(GEO(.16,v-u,.26),tx+Math.cos(a)*(TRAD+.1),(u+v)/2,tz+Math.sin(a)*(TRAD+.1),0,-a+PI/2,0),WHITE],[at(GEO(.16,v-u,.26),tx+Math.cos(b)*(TRAD+.1),(u+v)/2,tz+Math.sin(b)*(TRAD+.1),0,-b+PI/2,0),WHITE],[at(GEO(1.05,.22,.42),tx+Math.cos(t)*(TRAD+.15),u-.05,tz+Math.sin(t)*(TRAD+.15),0,r,0),WHITE],[at(GEO(1.05,.3,.34),tx+Math.cos(t)*(TRAD+.12),v+.1,tz+Math.sin(t)*(TRAD+.12),0,r,0),WHITE],[at(GEO(.78,.08,.18),cx,(u+v)/2,cz,0,r,0),RED]); });
    win.forEach(a=>{ const t=norm(a),cx=tx+Math.cos(t)*(TRAD+.05),cz=tz+Math.sin(t)*(TRAD+.05); P.push([at(GEO(.55,1.4,.08),cx,E+1.4,cz,0,-t+PI/2,0),shade([92,142,150],.3)]); });
    mesh(G); mesh(P,m.pane);
    [E-.2,TE-.75].forEach((y,i)=>{ add(cy(TRAD+.3,TRAD+.3,.36,TN*2),m.white,tx,y,tz); }); const B=[]; for(let i=0;i<TN*2;i++){ const t=(i+.5)/(TN*2)*2*PI; B.push([at(GEO(2*TRAD*Math.tan(PI/(TN*2))-.12,.26,.1),tx+Math.cos(t)*(TRAD+.32),TE-.42,tz+Math.sin(t)*(TRAD+.32),0,-t+PI/2,0),[255,255,255]]); } mesh(B,m.team);
    add(cy(TRAD+.55,TRAD+.4,.3,TN),m.white,tx,TE-.2,tz); for(let i=0;i<TN;i++){ const t=(i+.5)/TN*2*PI; L.push([at(GEO(.16,.5,.3),tx+Math.cos(t)*(TRAD+.32),TE-.6,tz+Math.sin(t)*(TRAD+.32),0,-t+PI/2,0),WHITE]); }
    turretRoof(T); L.push([bg([tx,TE+TRR-.3,tz],[tx,TE+TRR+1.9,tz],.12,.04,8),[64,60,56]],[at(new THREE.SphereGeometry(.22,8,6),tx,TE+TRR+.6,tz),[196,164,80]]); }
  // ---------- wraparound porch: deck, turned posts, spindle frieze, rail, shallow hip roof with the team fascia ----------
  { const Z0=PZ0, Z1=BZ1+.3, X0=BX1, PY=PL;
    bx(AX1,PX1,0,PY,Z0,AZ1,m.slab); bx(X0,PX1,0,PY,AZ1,Z1,m.slab); course(face('x',PX1),Z0,Z1,0,PY,{len:.5,h:.5,cols:[[236,232,222],[226,222,212]],d1:.08,gap:.12,holes:[[1.0,3.2,0,PY]]}); course(face('z',Z1),X0,PX1,0,PY,{len:.5,h:.5,cols:[[236,232,222],[226,222,212]],d1:.08,gap:.12}); course(bk(face('z',Z0)),AX1,PX1,0,PY,{len:.5,h:.5,cols:[[236,232,222],[226,222,212]],d1:.08,gap:.12});
    for(let x=AX1;x<PX1;x+=.32) bb(L,x+.02,x+.3,PY,PY+.06,Z0+.05,AZ1,shade([150,146,140],.2)); for(let z=AZ1;z<Z1;z+=.32) bb(L,X0+.05,PX1-.05,PY,PY+.06,z+.02,z+.3,shade([150,146,140],.2));
    H.stairs(face('x',PX1),1.0,3.2,0,3,PY/3,.45,[200,196,188]);
    const posts=[[PX1-.35,Z0+.35],[PX1-.35,1.0],[PX1-.35,3.2],[PX1-.35,5.6],[PX1-.35,Z1-.35],[X0+.35,Z1-.35],[(X0+PX1)/2,Z1-.35]], G=[];
    posts.forEach(([x,z])=>{ G.push([at(GEO(.42,.9,.42),x,PY+.45,z),WHITE],[at(cy(.13,.2,PE-PY-1.6,8),x,PY+1.5+(PE-PY-1.6)/2-.4,z),WHITE],[at(new THREE.SphereGeometry(.2,8,6),x,PY+1.2,z),WHITE],[at(GEO(.38,.5,.38),x,PE-.45,z),WHITE]); [[.55,0],[-.55,0],[0,.55],[0,-.55]].forEach(([a,b])=>G.push([bg([x,PE-.8,z],[x+a,PE-.2,z+b],.05,.05,4),WHITE])); });
    // rails with spindles between posts, left open at the steps
    const rail=(a,b)=>{ G.push([bg([a[0],PY+.95,a[1]],[b[0],PY+.95,b[1]],.07,.07,4),WHITE],[bg([a[0],PY+.15,a[1]],[b[0],PY+.15,b[1]],.06,.06,4),WHITE]); const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.24); for(let i=1;i<n;i++){ const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n; G.push([bg([x,PY+.15,z],[x,PY+.95,z],.035,.035,4),WHITE]); } };
    rail(posts[0],posts[1]); rail(posts[2],posts[3]); rail(posts[3],posts[4]); rail(posts[4],posts[6]); rail(posts[6],posts[5]);
    // spindle frieze under the beam
    const fr=(a,b)=>{ G.push([bg([a[0],PE-.15,a[1]],[b[0],PE-.15,b[1]],.12,.12,4),WHITE],[bg([a[0],PE-.75,a[1]],[b[0],PE-.75,b[1]],.05,.05,4),WHITE]); const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.2); for(let i=1;i<n;i++){ const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n; G.push([bg([x,PE-.75,z],[x,PE-.15,z],.03,.03,4),WHITE]); } };
    fr(posts[0],posts[4]); fr(posts[4],posts[5]); mesh(G);
    // hip roof: front run along x=PX1 and side run along z=Z1, meeting at the corner
    const rf=PE+.1, rr=1.35, o=.45, xa=PX1+o, za=Z1+o; tiles([xa,rf,Z0-o],[xa,rf,za],[AX1+.15,rf+rr,za-(PX1-AX1)],[AX1+.15,rf+rr,Z0+.6],{tw:.6,th:.5}); tiles([xa,rf,za],[X0-.1,rf,za],[X0-.1,rf+rr,Z1-(PX1-AX1)+.3],[AX1+.15,rf+rr,za-(PX1-AX1)],{tw:.6,th:.5}); tiles([xa,rf,Z0-o],[AX1+.15,rf+rr,Z0+.6],[AX1+.15,rf+rr,Z0+.6],[AX1,rf,Z0-o],{tw:.6,th:.5,back:0});
    cap([xa,rf+.16,za],[AX1+.15,rf+rr+.16,za-(PX1-AX1)],SLATE[1],.15);
    bb(L,PX1-.1,xa+.1,PE-.3,PE+.18,Z0-o,za+.05,WHITE); bb(L,X0-.1,xa+.1,PE-.3,PE+.18,za-.4,za+.1,WHITE); const B=[]; for(let z=Z0-o;z<za-.2;z+=.9) bb(B,xa+.08,xa+.18,PE-.22,PE+.08,z+.06,Math.min(za,z+.9)-.06,[255,255,255]); for(let x=X0;x<xa-.2;x+=.9) bb(B,x+.06,Math.min(xa,x+.9)-.06,PE-.22,PE+.08,za+.08,za+.18,[255,255,255]); mesh(B,m.team);
    bb(Q,AX1+.4,AX1+.75,PE-.8,PE-.4,2.0,2.3,LT); bb(L,AX1+.35,AX1+.8,PE-.4,PE-.3,1.95,2.35,[44,42,40]); }
  // kitchen lean-to behind: low clapboard box with a shed roof
  { const F=bk(face('x',KX0)); block(KX0,AX0,KZ0,KZ1,0,KE,m.slab); course(F,KZ0,KZ1,0,KE,{...clap,holes:[[-1.2,.6,PL,PL+2.8]]}); course(face('z',KZ1),KX0,AX0,0,KE+.4,{...clap,top:x=>KE+(KH-KE)*(x-KX0)/(AX0-KX0)}); course(bk(face('z',KZ0)),KX0,AX0,0,KE+.4,{...clap,top:x=>KE+(KH-KE)*(x-KX0)/(AX0-KX0)}); sash(F,-.3,3.3,{w:1.6,h:1.9,hood:0});
    tiles([KX0-.5,KE-.2,KZ0-.4],[KX0-.5,KE-.2,KZ1+.4],[AX0,KH,KZ1+.4],[AX0,KH,KZ0-.4]); }
  // gutters, downpipes, finials, lamps
  [[AX0-.7,AZ1+.7,AX1-.1,AZ1+.7],[AX0-.7,AZ0-.7,AX1-1.5,AZ0-.7]].forEach(([a,z,b])=>L.push([bg([a,E-.55,z],[b,E-.55,z],.16,.16,8),WHITE])); [[AX0-.6,AZ1+.65],[AX0-.6,AZ0-.65]].forEach(([x,z])=>L.push([bg([x,E-.6,z],[x,.1,z],.09,.09,6),WHITE]));
  { const G=[]; for(let z=AZ1+.6;z<BZ1-.2;z+=.6) H.bush(G,BX0-.3,0,z+.3,.4,.8,.2,2); [[2.1,BZ1+1.8],[-5.0,BZ1+.9]].forEach(([x,z])=>H.bush(G,x,0,z,.8,1.4,.6,10)); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: stone foundation, sill and joists, the turret's round footing, lumber and shingle bundles on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,add,cy,at,GEO}=H, T=tools(H), L=[], W=()=>shade(pick(WOOD),.2), [tx,tz]=TC;
  block(AX0,AX1,AZ0,AZ1,0,PL,m.slab); block(BX0,BX1,AZ1,BZ1,0,PL,m.slab); add(cy(TRAD,TRAD,PL,TN*2),m.slab,tx,PL/2,tz); block(KX0,AX0,KZ0,KZ1,0,.6,m.slab);
  T.course(face('x',AX1),AZ0+1.2,AZ1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); T.course(face('z',BZ1),BX0,BX1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); T.course(face('x',BX1),AZ1,BZ1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); T.ring(tx,tz,TRAD,0,PL,{cols:STONE,h:.5,lap:0,d:.18});
  for(let x=AX0+.3;x<AX1;x+=.75) bb(L,x-.08,x+.08,PL,PL+.3,AZ0+.2,AZ1-.2,W()); for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,AX0+.3+i*2.5,AX0+2.7+i*2.5,PL+.3,PL+.4,AZ0+.3+j*1.25,AZ0+1.5+j*1.25,shade([206,176,120],.2));
  for(let z=AZ0+.3;z<AZ1;z+=.6) bb(L,AX1-.35,AX1-.15,PL+.3,PL+1.9,z-.07,z+.07,W()); bb(L,AX1-.4,AX1-.1,PL+1.9,PL+2.05,AZ0+.2,AZ1-.2,W());
  for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,-2+i*.3,-1.76+i*.3,PL+.4+k*.25,PL+.63+k*.25,1.2,4.6,W());
  [[7.6,7.2],[7.6,8.6]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,0,.16,z-.6,z+.6,WOOD[1]); for(let k=0;k<4;k++) bb(L,x-.75,x+.75,.16+k*.2,.34+k*.2,z-.55,z+.55,shade(pick(SLATE),.2)); });
  mesh(L); siteboard(PX1-.2,2.4,0);
},
// 2: balloon frame of studs, floors and rafters, the turret a ring of studs, scaffold on the front
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg,add,cy}=H, T=tools(H), L=[], W=()=>shade(pick(WOOD),.22), [tx,tz]=TC;
  block(AX0,AX1,AZ0,AZ1,0,PL,m.slab); block(BX0,BX1,AZ1,BZ1,0,PL,m.slab); add(cy(TRAD,TRAD,PL,TN*2),m.slab,tx,PL/2,tz); block(KX0,AX0,KZ0,KZ1,0,.6,m.slab); bx(AX1,PX1,0,PL,PZ0,AZ1,m.slab);
  T.course(face('x',AX1),AZ0+1.2,AZ1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); T.course(face('z',BZ1),BX0,BX1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18});
  const wall=(ax,p,s0,s1,y0,y1)=>{ for(let s=s0;s<=s1+.01;s+=.8) ax==='x'?bb(L,p-.1,p+.1,y0,y1,s-.07,s+.07,W()):bb(L,s-.07,s+.07,y0,y1,p-.1,p+.1,W()); [y1-.15,(y0+y1)/2].forEach(y=>ax==='x'?bb(L,p-.12,p+.12,y,y+.15,s0,s1,W()):bb(L,s0,s1,y,y+.15,p-.12,p+.12,W())); };
  wall('x',AX1-.2,AZ0+.2,AZ1-.2,PL,E); wall('x',AX0+.2,AZ0+.2,AZ1-.2,PL,E); wall('z',AZ0+.2,AX0+.2,AX1-.2,PL,E); wall('z',BZ1-.2,BX0+.2,BX1-.2,PL,E); wall('x',BX1-.2,AZ1,BZ1-.2,PL,E); wall('x',BX0+.2,AZ1,BZ1-.2,PL,E);
  bb(L,AX0+.1,AX1-.1,5.3,5.5,AZ0+.1,AZ1-.1,shade([206,176,120],.15)); bb(L,BX0+.1,BX1-.1,5.3,5.5,AZ1,BZ1-.1,shade([206,176,120],.15));
  for(let x=AX0-.4;x<=AX1+.5;x+=1.0) [-1,1].forEach(s=>L.push([bg([x,E-.2,s*(AZ1+.3)],[x,E+AR,0],.09,.09,4),W()])); L.push([bg([AX0-.4,E+AR,0],[AX1+.5,E+AR,0],.12,.12,4),W()]);
  for(let z=1.6;z<=BZ1+.3;z+=1.0) [BX0,BX1].forEach(x=>L.push([bg([x,E-.2,z],[BC,E+BR,z],.08,.08,4),W()]));
  for(let i=0;i<TN;i++){ const t=i/TN*2*Math.PI; bb(L,tx+Math.cos(t)*TRAD-.08,tx+Math.cos(t)*TRAD+.08,PL,TE,tz+Math.sin(t)*TRAD-.08,tz+Math.sin(t)*TRAD+.08,W()); } [5.3,TE-.2].forEach(y=>{ const R=[]; for(let i=0;i<TN;i++){ const a=i/TN*2*Math.PI,b=(i+1)/TN*2*Math.PI; R.push([bg([tx+Math.cos(a)*TRAD,y,tz+Math.sin(a)*TRAD],[tx+Math.cos(b)*TRAD,y,tz+Math.sin(b)*TRAD],.08,.08,4),W()]); } mesh(R); });
  // chimney climbing in brick
  { const x=CHX,z=CHZ; bx(x-.75,x+.75,0,E+2,z-.6,z+.6,m.slab); T.course(face('x',x+.75),z-.6,z+.6,0,E+2,{len:.6,h:.34,cols:BRICK,d0:0,d1:.06}); T.course(face('z',z+.6),x-.75,x+.75,0,E+2,{len:.6,h:.34,cols:BRICK,d0:0,d1:.06}); }
  mesh(L); scaffold(face('x',AX1+.1),AZ0+1.6,AZ1,E-1.2,.4); siteboard(PX1-.4,8.2,0);
},
// 3: clapboard on, slate on the main roof; turret still bare studs and the porch only a deck with posts
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg,add,cy,at,GEO,glaze}=H, T=tools(H), {bk,course,tiles,gwall,sash}=T, L=[], W=()=>shade(pick(WOOD),.22), [tx,tz]=TC, FX=face('x',AX1);
  block(AX0,AX1,AZ0,AZ1,0,E,m.slab); gwall(AX0,AX1,AZ0,AZ1,E,AR,'x',m.slab); block(BX0,BX1,AZ1,BZ1,0,E,m.slab); gwall(BX0,BX1,1,BZ1,E,BR,'z',m.slab); block(KX0,AX0,KZ0,KZ1,0,KE,m.slab);
  course(FX,AZ0+1.2,AZ1,PL,E,{...clap,holes:[[1.2,2.9,PL,PL+3.4],[-1.6,-.2,Y1-1.6,Y1+1.6],[-1.6,-.2,Y2-1.6,Y2+1.6],[1.4,2.8,Y2-1.6,Y2+1.6]]}); course(FX,AZ0+1.2,AZ1,0,PL,{len:1.6,h:.5,cols:STONE,d1:.18}); FX.bx(-1.5,-.3,Y1-1.45,Y1+1.45,0,.06,m.black); FX.bx(-1.5,-.3,Y2-1.45,Y2+1.45,0,.06,m.black); FX.bx(1.5,2.7,Y2-1.45,Y2+1.45,0,.06,m.black); FX.bx(1.3,2.8,PL,PL+3.3,0,.06,m.black);
  // front gable still in sheathing boards
  course(FX,AZ0+.6,AZ1-.6,E,E+AR,{len:2.4,h:1.2,cols:[[206,180,130],[194,166,116]],d1:.08,top:z=>E+AR*(1-Math.abs(z)/AZ1)-.12});
  course(face('z',BZ1),BX0,BX1,0,E,{...clap}); course(face('x',BX1),AZ1,BZ1,0,E,{...clap,holes:[[6.6,7.9,Y1-1.6,Y1+1.6]]}); sash(face('x',BX1),7.25,Y1); course(face('z',BZ1),BX0+.5,BX1-.5,E,E+BR,{len:2.4,h:1.2,cols:[[206,180,130],[194,166,116]],d1:.08,top:x=>E+BR*(1-Math.abs(x-BC)/3.5)-.12}); course(face('z',AZ1),BX1,AX1,0,E,{...clap});
  mainRoof(T); { const o=.6,hw=(BX1-BX0)/2,k=BR/hw,y0=E-o*k; tiles([BX1+o,y0,BZ1+.65],[BX1+o,y0,1.2],[BC,E+BR,1.2],[BC,E+BR,BZ1+.65],{cols:[[206,180,130],[194,166,116]],tw:2.4,th:1.2,lift:.1}); tiles([BX0-o,y0,1.2],[BX0-o,y0,BZ1+.65],[BC,E+BR,BZ1+.65],[BC,E+BR,1.2]); }
  { const x=CHX,z=CHZ; bx(x-.75,x+.75,E,CHT,z-.6,z+.6,m.slab); course(face('x',x+.75),z-.6,z+.6,E,CHT,{len:.6,h:.34,cols:BRICK,d0:0,d1:.06}); course(face('z',z+.6),x-.75,x+.75,E,CHT,{len:.6,h:.34,cols:BRICK,d0:0,d1:.06}); }
  // turret: stud ring and plates, sheathing on the lower half
  add(cy(TRAD-.1,TRAD-.1,PL,TN*2),m.slab,tx,PL/2,tz); T.ring(tx,tz,TRAD,0,PL,{cols:STONE,h:.5,lap:0,d:.18}); T.ring(tx,tz,TRAD,PL,5.4,{cols:[[206,180,130],[194,166,116]],h:1.1,lap:0,d:.08});
  for(let i=0;i<TN;i++){ const t=i/TN*2*Math.PI; bb(L,tx+Math.cos(t)*TRAD-.08,tx+Math.cos(t)*TRAD+.08,5.4,TE,tz+Math.sin(t)*TRAD-.08,tz+Math.sin(t)*TRAD+.08,W()); } { const R=[]; for(let i=0;i<TN;i++){ const a=i/TN*2*Math.PI,b=(i+1)/TN*2*Math.PI; R.push([bg([tx+Math.cos(a)*TRAD,TE-.2,tz+Math.sin(a)*TRAD],[tx+Math.cos(b)*TRAD,TE-.2,tz+Math.sin(b)*TRAD],.08,.08,4),W()]); } mesh(R); }
  // porch: deck and posts, no roof
  bx(AX1,PX1,0,PL,PZ0,AZ1,m.slab); bx(BX1,PX1,0,PL,AZ1,BZ1+.3,m.slab); [[PX1-.35,PZ0+.35],[PX1-.35,3.2],[PX1-.35,BZ1-.05],[BX1+.35,BZ1-.05]].forEach(([x,z])=>bb(L,x-.18,x+.18,PL,PE,z-.18,z+.18,shade(WOOD[0],.1)));
  mesh(L); scaffold(face('z',BZ1+.1),BX0,BX1,E-1,.4); siteboard(PX1-.2,6.6,PL);
},
// 1: burnt out: roof gone, clapboard charred and ragged, turret a scorched broken shell, porch collapsed
destroyed1(H){
  const {m,bb,bx,mesh,face,broken,rubble,scorch,bg,cy,at,add,GEO,BURNT,block}=H, T=tools(H), L=[], [tx,tz]=TC, SOOT=[[96,84,64],[74,66,54],[118,102,76],[58,52,46],[140,122,88],[84,72,58]];
  scorch(AX0,PX1,AZ0-1.2,BZ1);
  block(AX0,AX1,AZ0,AZ1,0,PL,m.dark); block(BX0,BX1,AZ1,BZ1,0,PL,m.dark);
  broken(face('x',AX1+.12),AZ0+1.2,AZ1,s=>s<0?8.4+s*.3:5.2+Math.sin(s*2)*1.4,{cols:SOOT,w:.8}); broken(face('x',AX0+.4),AZ0,AZ1,s=>10.6-Math.abs(s)*.5,{cols:SOOT,w:.8}); broken(face('z',AZ0+.4),AX0,AX1,s=>7.4+Math.cos(s)*1.5,{cols:SOOT,w:.8});
  broken(face('z',BZ1+.12),BX0,BX1,s=>6.8-Math.abs(s-BC)*.6,{cols:SOOT,w:.8}); broken(face('x',BX1+.12),AZ1,BZ1,s=>4.6,{cols:SOOT,w:.8});
  // turret: lower ring of charred boards with a jagged top, a few blackened studs
  add(cy(TRAD-.1,TRAD-.1,PL,TN*2),m.dark,tx,PL/2,tz); { const S=[]; for(let i=0;i<TN*2;i++){ const t=(i+.5)/(TN*2)*2*Math.PI,h=PL+3.2+6.4*(.5+.5*Math.cos(t+.6))+Math.abs(Math.sin(i*2.3))*.9; for(let y=PL;y<h;y+=1.2) S.push([at(GEO(2*TRAD*Math.tan(Math.PI/(TN*2))-.06,Math.min(1.16,h-y),.16),tx+Math.cos(t)*TRAD,y+Math.min(1.16,h-y)/2,tz+Math.sin(t)*TRAD,0,-t+Math.PI/2,0),H.shade(H.pick(SOOT),.3)]); } mesh(S); }
  [[.4,10.2],[1.9,7.4],[3.6,11.6]].forEach(([t,h])=>L.push([bg([tx+Math.cos(t)*TRAD,PL,tz+Math.sin(t)*TRAD],[tx+Math.cos(t)*TRAD*.8,h,tz+Math.sin(t)*TRAD*.8],.1,.1,4),[40,34,30]]));
  // the turret cone, fallen and broken, lying across the porch side
  { const c=new H.THREE.ConeGeometry(2.2,5.2,TN,1,true); const g=add(c,m.dark,tx+2.6,1.4,tz+2.2); g.rotation.set(.3,0,1.35); }
  // chimney stands; porch posts leaning; charred rafters
  { const x=CHX,z=CHZ; bx(x-.75,x+.75,0,CHT-1.4,z-.6,z+.6,m.slab); T.course(face('x',x+.75),z-.6,z+.6,PL,CHT-1.4,{len:.6,h:.34,cols:[[120,62,48],[96,54,44],[64,48,42]],d0:0,d1:.06}); T.course(face('z',z+.6),x-.75,x+.75,PL,CHT-1.4,{len:.6,h:.34,cols:[[120,62,48],[96,54,44],[64,48,42]],d0:0,d1:.06}); }
  bx(AX1,PX1,0,PL,PZ0,AZ1,m.dark); [[PX1-.35,PZ0+.35,.2],[PX1-.35,3.2,-.35],[PX1-.35,BZ1-.05,.1]].forEach(([x,z,a])=>L.push([bg([x,PL,z],[x+Math.sin(a)*3.4,PL+3.2,z+a*1.2],.14,.14,6),[210,204,192]]));
  [[-3,1],[0,-1],[3,1]].forEach(([x,s])=>L.push([bg([x,E-1.5,AZ0+.6],[x+s*.6,PL+1.4,1.6],.13,.13,4),[40,34,30]]));
  { const B=[]; for(let z=PZ0;z<1;z+=.9) bb(B,PX1+.1,PX1+.2,PE-.6,PE-.36,z+.06,z+.84,[255,255,255]); mesh(B,m.team); L.push([bg([PX1+.1,PE-.5,PZ0],[PX1+.12,1.4,2.6],.1,.1,4),[214,208,198]]); }
  mesh(L); rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,3.4,170,{ember:.08}); rubble(BX0+.3,BX1-.3,AZ1,BZ1-.3,2.4,70,{ember:.06});
},
// 2: low heap of charred boards and slate, the chimney stump and the fallen turret cone remain
destroyed2(H){
  const {m,bb,bx,mesh,face,broken,rubble,scorch,bg,add,block}=H, T=tools(H), L=[], [tx,tz]=TC, SOOT=[[70,64,56],[56,50,46],[96,88,72],[44,40,38]], HEAP={cols:[...SOOT,[92,80,88],[104,90,96],[200,186,140],[214,208,198]]};
  scorch(AX0,PX1,AZ0-1.2,BZ1); block(AX0,AX1,AZ0,AZ1,0,.6,m.dark); block(BX0,BX1,AZ1,BZ1,0,.6,m.dark);
  broken(face('x',AX0+.4),AZ0,AZ1,s=>1.8+Math.sin(s)*.6,{cols:SOOT}); broken(face('z',AZ0+.4),AX0,AX1,s=>1.4,{cols:SOOT});
  { const x=CHX,z=CHZ; bx(x-.75,x+.75,0,3.4,z-.6,z+.6,m.slab); T.course(face('x',x+.75),z-.6,z+.6,0,3.4,{len:.6,h:.34,cols:[[120,62,48],[96,54,44],[64,48,42]],d0:0,d1:.06,top:s=>3.4-(s-z+.6)*1.1}); T.course(face('z',z+.6),x-.75,x+.75,0,3.4,{len:.6,h:.34,cols:[[120,62,48],[96,54,44],[64,48,42]],d0:0,d1:.06}); }
  { const c=new H.THREE.ConeGeometry(1.8,4.4,TN,1,true); const g=add(c,m.dark,tx+.6,1.3,tz+.4); g.rotation.set(.2,0,1.5); }
  rubble(AX0+.2,AX1+1.5,AZ0-.3,AZ1-.2,2.6,300,HEAP); rubble(BX0,BX1+1.4,AZ1,BZ1,1.6,100,HEAP);
}});
}
