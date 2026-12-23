// Colonial House (city style `home-colonial`), 2 × 2 tiles. Replaces B-091.
// A Georgian brick house: a symmetrical two-storey block with a side-gabled slate roof, a tall chimney on each
// gable end, three pedimented dormers, a two-storey white portico with four columns on the sunlit +X front,
// black-green shutters and a lower one-storey kitchen wing on the +Z side. Freshly repointed and painted.
{
// ---------- shared by every state (metres) ----------
const X0=-5.6, X1=5.6, Z0=-8.2, Z1=8.2;          // main block
const PL=1.1, F2=5.9, E=10.7, RS=5.4, OV=.75;    // plinth top, second floor, eaves, roof rise, eave overhang
const PX=9.0, PZ=3.3, PE=9.6;                    // portico: front line, half width, entablature bottom
const CR=[8.35,.46], COLZ=[-2.75,-.92,.92,2.75]; // column line and radius, column positions
const WX0=-4.6, WX1=2.4, WZ1=12.6, WE=6.2, WR=3.1;   // kitchen wing on +Z: box, eaves, roof rise (ridge along z)
const CH=[[0,-7.45],[0,7.45]], CHW=[1.25,.62], CHT=E+RS+3.2;   // chimneys: centres, half sizes, top
const BAYS=[-6.15,-3.1,0,3.1,6.15], Y1=3.6, Y2=8.3, WW=1.35, WH=2.7;   // window bays and centres, window size
const DORM=[-4.4,0,4.4];
const BRICK=[[156,72,52],[144,64,48],[166,82,60],[134,60,46],[150,76,56],[160,70,50]];
const SLATE=[[78,84,92],[88,94,100],[70,76,84],[96,100,106],[82,88,96]];
const STONE=[[196,190,178],[184,178,166],[206,200,188],[176,170,160]];
const WHITE=[238,234,224], SHUT=[38,62,52], DOORC=[34,58,48], WOOD=[[196,150,92],[180,134,80],[208,164,106]];
const roofY=x=>E+RS*(1-Math.abs(x)/X1);

// ---------- shared tools ----------
const tools=H=>{ const {THREE,add,m,V,at,shade,pick,mesh,GEO,R,face,bx,bb}=H;
  const bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  // running-bond courses: brick, stone or boards, each piece its own shade, trimmed round holes and under a gable line
  const course=(F,s0,s1,y0,y1,{len=1.05,h=.48,cols=BRICK,holes=[],top=null,mt=m.any,d0=.03,d1=.15,gap=.06,v=.22}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh,d=c+rh; let a=s0-(j%2)*len*.5;
      while(a<s1-.02){ let b=a+len*(.85+R()*.3); if(s1-b<len*.35) b=s1; const A=Math.max(s0,a),B=Math.min(s1,b); a=b; const up=top?Math.min(d,top((A+B)/2)):d; if(up-c<.08||B-A<.08) continue;
        let P=[[A,B,c,up]]; for(const [p,q,u,w] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||w<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,w),D]]).filter(([A,B,C,D])=>B-A>.06&&D-C>.06);
        const t=shade(pick(cols),v); P.forEach(([p,q,u,w])=>F.bb(L,p+gap/2,q-gap/2,u+gap/2,w-gap/2,d0,d1+R()*.03,t)); } }
    mesh(L,mt); };
  // lapped tiles over a four-sided patch: A,B along the eave, D above A, C above B (C=D gives a triangle)
  const tiles=(A,B,C,D,{tw=.82,th=.56,cols=SLATE,mt=m.any,lift=.2,back=1}={})=>{ [A,B,C,D]=[A,B,C,D].map(p=>V(...p)); const L=[],sl=(A.distanceTo(D)+B.distanceTo(C))/2,rows=Math.max(1,Math.round(sl/th));
    for(let j=0;j<rows;j++){ const t=(j+.5)/rows,l=A.clone().lerp(D,t),r=B.clone().lerp(C,t),len=l.distanceTo(r); if(len<.15) continue; const e=r.clone().sub(l).normalize(),up=D.clone().lerp(C,.5).sub(A.clone().lerp(B,.5)).normalize(),n=new THREE.Vector3().crossVectors(up,e); if(n.y<0) n.negate(); const z=new THREE.Vector3().crossVectors(e,n),sg=z.dot(up)>0?-1:1,h=sl/rows,cnt=Math.max(1,Math.round(len/tw)),w=len/cnt,off=(j%2)*w/2;
      for(let i=-(j%2);i<cnt;i++){ const a=Math.max(0,i*w+off),b=Math.min(len,(i+1)*w+off); if(b-a<.15) continue; const g=GEO(b-a-.07,.13,h+.1); g.applyMatrix4(new THREE.Matrix4().makeRotationX(sg*.09+(R()-.5)*.03)); g.applyMatrix4(new THREE.Matrix4().makeBasis(e,n,z)); const P=l.clone().addScaledVector(e,(a+b)/2).addScaledVector(n,lift); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(cols),.3)]); } }
    mesh(L,mt); if(back){ const p=[],n=new THREE.Vector3().crossVectors(B.clone().sub(A),D.clone().sub(A)).normalize(); if(n.y<0) n.negate(); const o=[A,B,C,D].map(q=>q.clone().addScaledVector(n,.02)); p.push(...o[0].toArray(),...o[1].toArray(),...o[2].toArray(),...o[0].toArray(),...o[2].toArray(),...o[3].toArray(),...o[0].toArray(),...o[2].toArray(),...o[1].toArray(),...o[0].toArray(),...o[3].toArray(),...o[2].toArray()); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); add(g,m.black); } };
  // ridge or hip cap: short overlapping rolls
  const cap=(a,b,q=SLATE[1],r=.24)=>{ const A=V(...a),B=V(...b),n=Math.max(1,Math.round(A.distanceTo(B)/.9)),L=[]; for(let i=0;i<n;i++){ const p=A.clone().lerp(B,i/n),s=A.clone().lerp(B,(i+1.05)/n); L.push([H.bg(p.toArray(),s.toArray(),r,r,6),shade(q,.25)]); } mesh(L); };
  // a gable wall triangle (solid) under a ridge along z or x
  const gwall=(x0,x1,z0,z1,y,rise,ax,mt)=>{ if(ax==='z'){ const c=(x0+x1)/2; H.extrude([[x0,y],[x1,y],[c,y+rise]],z1-z0,mt,(z0+z1)/2,H.root,0); } else { const c=(z0+z1)/2,g=H.extrude([[z0,y],[z1,y],[c,y+rise]],x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; } };
  // a double-hung window: white frame, sill, flat arch with keystone, louvred shutters
  const sash=(F,s,y,{w=WW,h=WH,sh=1,arch=1}={})=>{ H.glaze(F,s-w/2,s+w/2,y-h/2,y+h/2,2,3,{warm:.12,fr:0}); const L=[],S=[]; F.bb(L,s-w/2-.2,s+w/2+.2,y+h/2,y+h/2+.2,0,.3,WHITE); F.bb(L,s-w/2-.3,s+w/2+.3,y-h/2-.24,y-h/2,0,.48,WHITE); [-1,1].forEach(o=>F.bb(L,s+o*(w/2+.08)-.1,s+o*(w/2+.08)+.1,y-h/2,y+h/2,0,.28,WHITE)); F.bb(L,s-w/2,s+w/2,y-.06,y+.06,.1,.3,WHITE);
    if(arch){ F.bb(L,s-w/2-.45,s+w/2+.45,y+h/2+.2,y+h/2+.62,0,.22,shade(STONE[0],.1)); F.bb(L,s-.22,s+.22,y+h/2+.15,y+h/2+.72,0,.3,WHITE); }
    if(sh) [-1,1].forEach(o=>{ const a=s+o*(w/2+.28),b=a+o*.68,A=Math.min(a,b),B=Math.max(a,b); F.bb(S,A,B,y-h/2-.05,y+h/2+.05,.02,.16,SHUT); for(let k=0;k<9;k++){ const yy=y-h/2+.15+k*(h-.2)/9; F.bb(S,A+.06,B-.06,yy,yy+.13,.16,.22,shade(SHUT,.15)); } });
    mesh(L); if(S.length) mesh(S); };
  return {bk,course,tiles,cap,gwall,sash};
};

// ---------- the finished house, reused by the stages where a part is done ----------
const roofMain=(H,T,{front=1,backS=1}={})=>{ const {tiles,cap}=T, k=RS/X1, y0=E-OV*k;
  if(front) tiles([X1+OV,y0,Z1+.5],[X1+OV,y0,Z0-.5],[0,E+RS,Z0-.5],[0,E+RS,Z1+.5]);
  if(backS) tiles([X0-OV,y0,Z0-.5],[X0-OV,y0,Z1+.5],[0,E+RS,Z1+.5],[0,E+RS,Z0-.5]);
  if(front&&backS) cap([0,E+RS+.18,Z0-.5],[0,E+RS+.18,Z1+.5]); };

registerBuilding({ id:'home-colonial', name:'Colonial House', role:'Brick Georgian home with a columned portico · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,win,bush,glaze,R}=H, T=tools(H), {bk,course,tiles,cap,gwall,sash}=T;
  const FX=face('x',X1), FZ=face('z',Z1), BX=bk(face('x',X0)), BZ=bk(face('z',Z0)), WF=face('x',WX1), WZf=face('z',WZ1), L=[], Q=[], LT=[255,222,150];
  // ---------- main block: solid core, stone plinth, brick walls with windows ----------
  block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,E,m.slab); gwall(X0+.1,X1-.1,Z0+.1,Z1-.1,E,RS,'z',m.slab);
  const door=[-1.05,1.05,PL,PL+3.6], holesF=[...BAYS.filter(z=>z).map(z=>[z-WW/2-.1,z+WW/2+.1,Y1-WH/2-.1,Y1+WH/2+.1]),door,...BAYS.map(z=>[z-WW/2-.1,z+WW/2+.1,Y2-WH/2-.1,Y2+WH/2+.1])];
  const side=[-4.4,-1.4,1.4,4.4].filter(Boolean), holesS=[...[-2.8,2.8].map(x=>[x-WW/2-.1,x+WW/2+.1,Y1-WH/2-.1,Y1+WH/2+.1]),...[-2.8,2.8].map(x=>[x-WW/2-.1,x+WW/2+.1,Y2-WH/2-.1,Y2+WH/2+.1])];
  [FX,BX].forEach(F=>{ course(F,Z0,Z1,PL,E,{holes:F===FX?holesF:BAYS.map(z=>[z-WW/2-.1,z+WW/2+.1,Y2-WH/2-.1,Y2+WH/2+.1]).concat([-3.1,3.1].map(z=>[z-WW/2-.1,z+WW/2+.1,Y1-WH/2-.1,Y1+WH/2+.1]),[[-1,1,PL,PL+3.2]])}); course(F,Z0,Z1,0,PL,{len:1.6,h:.55,cols:STONE,d1:.2}); });
  [FZ,BZ].forEach(F=>{ course(F,X0,X1,PL,E,{holes:F===FZ?[[WX0-.1,WX1+.1,0,WE+.3],...holesS.filter(h=>h[2]>6)]:holesS}); course(F,X0,X1,0,PL,{len:1.6,h:.55,cols:STONE,d1:.2,holes:F===FZ?[[WX0,WX1,0,2]]:[]}); course(F,X0+.6,X1-.6,E,E+RS,{len:.7,top:x=>E+RS*(1-(Math.abs(x)+.35)/X1)-.15}); });
  BAYS.forEach(z=>{ if(z) sash(FX,z,Y1); sash(FX,z,Y2); sash(BX,z,Y2,{sh:0}); }); [-3.1,3.1].forEach(z=>sash(BX,z,Y1,{sh:0}));
  [-2.8,2.8].forEach(x=>{ sash(FZ,x,Y2); sash(BZ,x,Y1); sash(BZ,x,Y2); });
  // stone water table, white quoins on every corner
  [FX,BX].forEach(F=>F.bb(L,Z0-.1,Z1+.1,PL-.05,PL+.25,0,.34,STONE[0])); [FZ,BZ].forEach(F=>F.bb(L,X0-.1,X1+.1,PL-.05,PL+.25,0,.34,STONE[0]));
  [[X1,Z1],[X1,Z0],[X0,Z1],[X0,Z0]].forEach(([x,z])=>{ for(let k=0;k<9;k++){ const y=PL+.3+k*1.03,l=k%2?.62:1.0,sx=Math.sign(x),sz=Math.sign(z); bb(L,x-sx*(k%2?l:.62)-.0,x+sx*.24,y,y+.9,z-sz*(k%2?.62:l),z+sz*.24,shade(STONE[2],.08)); } });
  // ---------- cornice with dentils and a thin team band in the frieze ----------
  { const C=[]; [FX,BX].forEach(F=>{ F.bb(C,Z0-.4,Z1+.4,E-.15,E+.3,0,.75,WHITE); F.bb(C,Z0-.3,Z1+.3,E-.55,E-.15,0,.42,WHITE); for(let z=Z0+.1;z<Z1;z+=.42) F.bb(C,z,z+.2,E-.42,E-.2,.42,.58,WHITE); }); mesh(C);
    const B=[]; [FX,BX].forEach(F=>{ for(let z=Z0-.4;z<Z1+.3;z+=1.0) F.bb(B,z+.06,Math.min(Z1+.4,z+1.0)-.06,E-.12,E+.1,.74,.84,[255,255,255]); }); mesh(B,m.team);
    // raking cornice up the gables
    [Z1,Z0].forEach(z=>{ const s=Math.sign(z); [[-1],[1]].forEach(([d])=>L.push([bg([d*(X1+OV),E-.05,z+s*.42],[0,E+RS+.12,z+s*.42],.2,.2,4),WHITE])); }); }
  // ---------- slate roof, chimneys, dormers ----------
  roofMain(H,T);
  CH.forEach(([x,z])=>{ course(face('x',x+CHW[0]),z-CHW[1],z+CHW[1],E+RS*.3,CHT,{len:.62,h:.36,d0:0,d1:.06,gap:.05}); course(face('z',z+CHW[1]),x-CHW[0],x+CHW[0],E+RS*.3,CHT,{len:.62,h:.36,d0:0,d1:.06,gap:.05}); course(bk(face('x',x-CHW[0])),z-CHW[1],z+CHW[1],E+RS*.3,CHT,{len:.62,h:.36,d0:0,d1:.06}); course(bk(face('z',z-CHW[1])),x-CHW[0],x+CHW[0],E+RS*.3,CHT,{len:.62,h:.36,d0:0,d1:.06});
    bx(x-CHW[0],x+CHW[0],E+RS*.3,CHT,z-CHW[1],z+CHW[1],m.slab); bb(L,x-CHW[0]-.18,x+CHW[0]+.18,CHT,CHT+.32,z-CHW[1]-.18,z+CHW[1]+.18,STONE[1]); [-.62,.62].forEach(o=>{ L.push([at(cy(.24,.28,.9,8),x+o,CHT+.75,z),[170,96,70]]); bb(L,x+o-.1,x+o+.1,CHT+1.2,CHT+1.28,z-.1,z+.1,[60,60,60]); }); });
  DORM.forEach(z=>{ const xf=3.35,xb=1.0,y0=roofY(xf)-.4,ye=y0+2.6,rr=1.1,w=1.05,Fd=face('x',xf); bx(xb,xf,y0,ye,z-w,z+w,m.slab); gwall(xb,xf,z-w,z+w,ye,rr,'x',m.slab);
    [[z+w],[z-w]].forEach(([zz])=>{ const S=zz>z?face('z',zz):bk(face('z',zz)); course(S,xb+.2,xf,y0,ye,{len:.7,h:.32,cols:[WHITE,[230,226,216]],d1:.08,gap:.04}); }); course(Fd,z-w,z+w,ye,ye+rr,{len:.7,h:.32,cols:[WHITE,[230,226,216]],d1:.08,top:s=>ye+rr*(1-Math.abs(s-z)/w)-.05});
    H.glaze(Fd,z-.55,z+.55,y0+.55,ye-.3,2,2,{warm:.15,fr:0}); Fd.bb(L,z-.75,z+.75,y0+.3,y0+.55,0,.4,WHITE); [-1,1].forEach(o=>Fd.bb(L,z+o*.66-.11,z+o*.66+.11,y0+.55,ye-.2,0,.3,WHITE)); Fd.bb(L,z-.8,z+.8,ye-.3,ye,0,.36,WHITE);
    const k=rr/w; tiles([xf+.35,ye-.35*k,z+w+.35],[xb,ye-.35*k,z+w+.35],[xb,ye+rr,z],[xf+.35,ye+rr,z],{tw:.6,th:.5}); tiles([xb,ye-.35*k,z-w-.35],[xf+.35,ye-.35*k,z-w-.35],[xf+.35,ye+rr,z],[xb,ye+rr,z],{tw:.6,th:.5}); cap([xb,ye+rr+.12,z],[xf+.35,ye+rr+.12,z],SLATE[1],.16);
    [-1,1].forEach(o=>L.push([bg([xf+.42,ye-.2,z+o*(w+.4)],[xf+.42,ye+rr+.05,z],.12,.12,4),WHITE])); });
  // gutters and downpipes in white
  [X1+OV-.1,X0-OV+.1].forEach(x=>{ L.push([bg([x,E-.55,Z0-.55],[x,E-.55,Z1+.55],.2,.2,8),WHITE]); [Z0+.3,Z1-.3].forEach(z=>{ L.push([bg([x,E-.6,z],[x-Math.sign(x)*(OV-.25),E-1.4,z],.11,.11,6),WHITE],[bg([x-Math.sign(x)*(OV-.25),E-1.4,z],[x-Math.sign(x)*(OV-.25),.1,z],.11,.11,6),WHITE]); }); });
  // ---------- portico: four white columns, entablature, pediment, team band, steps ----------
  { bx(X1,PX+.4,0,PL,-PZ-.3,PZ+.3,m.slab); course(face('x',PX+.4),-PZ-.3,PZ+.3,0,PL,{len:1.4,h:.55,cols:STONE,d1:.2,holes:[[-1.9,1.9,0,PL]]}); course(face('z',PZ+.3),X1,PX+.4,0,PL,{len:1.4,h:.55,cols:STONE,d1:.2}); course(bk(face('z',-PZ-.3)),X1,PX+.4,0,PL,{len:1.4,h:.55,cols:STONE,d1:.2});
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(L,X1+.1+i*.85,X1+.9+i*.85,PL,PL+.08,-PZ-.2+j*1.7,-PZ-.2+(j+1)*1.7-.06,shade(STONE[1],.12));
    H.stairs(face('x',PX+.4),-1.9,1.9,0,3,PL/3,.5,STONE[0]);
    const C=[]; COLZ.forEach(z=>H.column(C,CR[0],z,PL,PE,CR[1],WHITE)); [-PZ+.3,PZ-.3].forEach(z=>H.column(C,X1+.5,z,PL,PE,.3,WHITE)); mesh(C);
    bb(L,X1,PX+.1,PE,PE+.5,-PZ-.1,PZ+.1,WHITE); bb(L,X1,PX+.3,PE+.95,PE+1.3,-PZ-.3,PZ+.3,WHITE); const B=[]; for(let z=-PZ;z<PZ-.1;z+=.95) bb(B,PX+.02,PX+.16,PE+.55,PE+.88,z+.06,Math.min(PZ,z+.95)-.06,[255,255,255]); mesh(B,m.team); bx(X1,PX,PE+.5,PE+.95,-PZ,PZ,m.slab);
    for(let z=-PZ;z<PZ;z+=.4) bb(L,PX+.12,PX+.3,PE+.98,PE+1.18,z,z+.2,WHITE);
    const y=PE+1.3,rr=2.1; gwall(X1,PX+.25,-PZ-.25,PZ+.25,y,rr,'x',m.slab); course(face('x',PX+.25),-PZ,PZ,y,y+rr,{len:.9,h:.4,cols:[WHITE,[232,228,218]],d1:.1,top:s=>y+rr*(1-Math.abs(s)/PZ)-.12}); add(at(new THREE.CircleGeometry(.62,20),PX+.42,y+.85,0,0,PI/2),m.pane);
    const k=rr/PZ; tiles([PX+.55,y-.3*k,PZ+.3],[X1-.1,y-.3*k,PZ+.3],[X1-.1,y+rr,0],[PX+.55,y+rr,0],{tw:.8,th:.6}); tiles([X1-.1,y-.3*k,-PZ-.3],[PX+.55,y-.3*k,-PZ-.3],[PX+.55,y+rr,0],[X1-.1,y+rr,0],{tw:.8,th:.6}); cap([X1,y+rr+.14,0],[PX+.55,y+rr+.14,0],SLATE[1],.18);
    [-1,1].forEach(o=>L.push([bg([PX+.48,y-.1,o*(PZ+.3)],[PX+.48,y+rr+.05,0],.17,.17,4),WHITE]));
    // front door: panelled, fanlight, sidelights, lanterns
    FX.bb(L,-1.25,1.25,PL,PL+3.3,0,.22,WHITE); FX.bb(L,-.65,.65,PL+.05,PL+2.85,.12,.3,DOORC); for(let i=0;i<3;i++) [-1,1].forEach(o=>FX.bb(L,o*.32-.22,o*.32+.22,PL+.35+i*.85,PL+1.0+i*.85,.3,.36,shade(DOORC,.1))); FX.bb(L,-.08,.08,PL+1.3,PL+1.5,.3,.42,[196,164,80]);
    glaze(FX,-1.1,-.72,PL+.3,PL+2.8,1,4,{warm:.4,fr:0}); glaze(FX,.72,1.1,PL+.3,PL+2.8,1,4,{warm:.4,fr:0}); { const g=new THREE.CircleGeometry(1.05,20,0,PI); add(at(g,X1+.24,PL+2.95,0,0,PI/2),m.pane); const f=new THREE.RingGeometry(1.05,1.3,20,1,0,PI); add(at(f,X1+.26,PL+2.95,0,0,PI/2),m.white); }
    [-1.75,1.75].forEach(z=>{ bb(L,X1+.2,X1+.5,PL+2.4,PL+2.6,z-.1,z+.1,[40,40,40]); bb(Q,X1+.32,X1+.68,PL+1.85,PL+2.4,z-.18,z+.18,LT); bb(L,X1+.28,X1+.72,PL+2.4,PL+2.52,z-.24,z+.24,[40,40,40]); });
    bb(L,X1+.2,X1+.32,PL+3.55,PL+3.85,-.35,.35,[196,164,80]); }
  // ---------- kitchen wing on +Z: brick, French doors to the garden, gable to the side ----------
  { const c=(WX0+WX1)/2; block(WX0,WX1,Z1,WZ1,0,WE,m.slab); gwall(WX0,WX1,Z1,WZ1,WE,WR,'z',m.slab);
    course(WF,Z1,WZ1,PL,WE,{holes:[[9.3,11.5,PL,PL+3.1],[11.55,12.45,2.2,4.8]]}); course(WF,Z1,WZ1,0,PL,{len:1.6,h:.55,cols:STONE,d1:.2,holes:[[9.3,11.5,.5,PL]]}); course(WZf,WX0,WX1,0,PL,{len:1.6,h:.55,cols:STONE,d1:.2}); course(WZf,WX0,WX1,PL,WE+WR,{holes:[[c-.8,c+.8,2.2,4.8],[c-.5,c+.5,WE+.6,WE+1.9]],top:x=>WE+WR*(1-Math.abs(x-c)/((WX1-WX0)/2))-.1}); course(bk(face('x',WX0)),Z1,WZ1,0,WE,{});
    H.glaze(WF,9.4,11.4,PL+.05,PL+3.0,3,4,{warm:.2,fr:0}); WF.bb(L,9.2,11.6,PL+3.0,PL+3.25,0,.32,WHITE); [9.2,11.4].forEach(s=>WF.bb(L,s,s+.2,PL,PL+3.0,0,.3,WHITE)); H.stairs(WF,9.3,11.5,0,2,PL/2,.45,STONE[0]); sash(WF,12.0,3.5,{w:.7,h:2.4,sh:0}); sash(WZf,c,3.5,{w:1.1,h:2.4}); H.glaze(WZf,c-.45,c+.45,WE+.65,WE+1.85,1,2,{warm:.2,fr:0});
    const k=WR/((WX1-WX0)/2),o=.55; tiles([WX1+o,WE-o*k,WZ1+.45],[WX1+o,WE-o*k,Z1],[c,WE+WR,Z1],[c,WE+WR,WZ1+.45]); tiles([WX0-o,WE-o*k,Z1],[WX0-o,WE-o*k,WZ1+.45],[c,WE+WR,WZ1+.45],[c,WE+WR,Z1]); cap([c,WE+WR+.15,Z1],[c,WE+WR+.15,WZ1+.45]);
    [WX1,WX0].forEach(x=>{ const s=Math.sign(x-c); bb(L,x-.1*s,x+(o-.05)*s,WE-.45,WE-.15,Z1,WZ1+.4,WHITE); }); [-1,1].forEach(d=>L.push([bg([c+d*((WX1-WX0)/2+o),WE-.35,WZ1+.5],[c,WE+WR+.05,WZ1+.5],.16,.16,4),WHITE]));
    const B=[]; for(let z=Z1+.1;z<WZ1+.3;z+=1.0) bb(B,WX1+.5,WX1+.6,WE-.42,WE-.2,z+.06,Math.min(WZ1+.4,z+1.0)-.06,[255,255,255]); mesh(B,m.team);
    L.push([bg([WX1+o-.05,WE-.5,Z1+.2],[WX1+o-.05,WE-.5,WZ1+.4],.17,.17,8),WHITE],[bg([WX1+o-.1,WE-.5,WZ1+.3],[WX1+o-.1,.1,WZ1+.3],.1,.1,6),WHITE]);
    bb(Q,WX1+.15,WX1+.5,PL+3.4,PL+3.8,8.75,9.05,LT); bb(L,WX1+.12,WX1+.55,PL+3.8,PL+3.9,8.7,9.1,[40,40,40]); }
  // ---------- garden: clipped box hedges along the front, a brick walk, two shaped shrubs ----------
  { const G=[]; [[-7.8,-3.9],[3.9,7.8]].forEach(([a,b])=>{ for(let z=a;z<b;z+=.55) bush(G,X1+.9,0,z,.5,1.05,.3,3); }); for(let z=Z1+.5;z<WZ1-.4;z+=.6) bush(G,WX1+1.4,0,z,.5,.9,.3,2); mesh(G,m.leaf);
    const G2=[]; [[PX+.9,-3.3],[PX+.9,3.3]].forEach(([x,z])=>{ L.push([at(cy(.55,.45,.7,10),x,.35,z),shade(STONE[0],.1)]); bush(G2,x,.7,z,.7,1.3,.7,12); }); mesh(G2,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: basement walls cast, first-floor joists and subfloor going down, brick pallets and lumber on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,R}=H, T=tools(H), L=[];
  block(X0,X1,Z0,Z1,0,PL,m.slab); block(WX0,WX1,Z1,WZ1,0,PL,m.slab); block(X1,PX+.4,-PZ-.3,PZ+.3,0,.5,m.slab);
  T.course(face('x',X1),Z0,Z1,0,PL,{len:2.3,h:.55,cols:H.CONC,d1:.12}); T.course(face('z',WZ1),WX0,WX1,0,PL,{len:2.3,h:.55,cols:H.CONC,d1:.12}); T.course(face('x',WX1),Z1,WZ1,0,PL,{len:2.3,h:.55,cols:H.CONC,d1:.12});
  // joists over half the floor, plywood on part of them
  for(let z=Z0+.4;z<Z1;z+=.8) bb(L,X0+.2,X1-.2,PL,PL+.32,z-.09,z+.09,shade(pick(WOOD),.2)); for(let i=0;i<5;i++) for(let j=0;j<3;j++) if(i+j<5) bb(L,X0+.3+j*2.4,X0+2.65+j*2.4,PL+.32,PL+.42,Z0+.3+i*1.25,Z0+1.5+i*1.25,shade([206,176,120],.2));
  // first sill plates and studs on the front corner, brick pallets, lumber stack
  for(let z=Z0+.3;z<-2;z+=.7) bb(L,X1-.4,X1-.2,PL+.3,PL+1.8,z-.07,z+.07,shade(pick(WOOD),.2)); bb(L,X1-.45,X1-.15,PL+1.8,PL+1.95,Z0+.2,-2.2,WOOD[0]);
  [[PX+1.5,6],[PX+1.5,8.6]].forEach(([x,z])=>{ bb(L,x-1.0,x+1.0,0,.18,z-1,z+1,WOOD[1]); for(let k=0;k<5;k++) for(let i=0;i<4;i++) bb(L,x-.95+i*.48,x-.52+i*.48,.18+k*.24,.4+k*.24,z-.95,z+.95,shade(pick(BRICK),.2)); });
  for(let k=0;k<5;k++) for(let i=0;i<5;i++) bb(L,-3+i*.32,-2.75+i*.32,PL+.42+k*.26,PL+.66+k*.26,-6.5,-1.5,shade(pick(WOOD),.25));
  mesh(L); siteboard(PX+1.6,-5.6,0);
},
// 2: timber frame of both floors and the roof, chimneys rising in brick, scaffold on the front, portico footings
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg}=H, T=tools(H), L=[];
  block(X0,X1,Z0,Z1,0,PL,m.slab); block(WX0,WX1,Z1,WZ1,0,PL,m.slab); block(X1,PX+.4,-PZ-.3,PZ+.3,0,PL,m.slab); T.course(face('x',PX+.4),-PZ-.3,PZ+.3,0,PL,{len:1.4,h:.55,cols:STONE,d1:.2});
  const W=()=>shade(pick(WOOD),.22);
  // stud walls, floors and top plates
  const wall=(ax,p,s0,s1,y0,y1)=>{ for(let s=s0;s<=s1+.01;s+=.85) ax==='x'?bb(L,p-.1,p+.1,y0,y1,s-.07,s+.07,W()):bb(L,s-.07,s+.07,y0,y1,p-.1,p+.1,W()); ax==='x'?bb(L,p-.12,p+.12,y1-.15,y1,s0,s1,W()):bb(L,s0,s1,y1-.15,y1,p-.12,p+.12,W()); };
  [[PL,F2],[F2,E]].forEach(([a,b])=>{ wall('x',X1-.2,Z0+.2,Z1-.2,a,b); wall('x',X0+.2,Z0+.2,Z1-.2,a,b); wall('z',Z1-.2,X0+.2,X1-.2,a,b); wall('z',Z0+.2,X0+.2,X1-.2,a,b); bb(L,X0+.1,X1-.1,b-.1,b+.12,Z0+.1,Z1-.1,shade([206,176,120],.15)); });
  wall('x',WX1-.2,Z1,WZ1-.2,PL,WE); wall('z',WZ1-.2,WX0+.2,WX1-.2,PL,WE); wall('x',WX0+.2,Z1,WZ1-.2,PL,WE);
  // roof rafters over the main block and the wing
  for(let z=Z0;z<=Z1+.01;z+=1.1) [-1,1].forEach(s=>L.push([bg([s*(X1+.4),E-.2,z],[0,E+RS,z],.1,.1,4),W()])); L.push([bg([0,E+RS,Z0],[0,E+RS,Z1],.14,.14,4),W()]);
  for(let z=Z1+.4;z<=WZ1;z+=1.1) [WX0,WX1].forEach(x=>L.push([bg([x,WE,z],[(WX0+WX1)/2,WE+WR,z],.09,.09,4),W()]));
  // chimneys in brick, climbing through the frame; portico column stubs
  CH.forEach(([x,z])=>{ bx(x-CHW[0],x+CHW[0],PL,E+RS+1.2,z-CHW[1],z+CHW[1],m.slab); T.course(face('x',x+CHW[0]),z-CHW[1],z+CHW[1],PL,E+RS+1.2,{len:.62,h:.36,d0:0,d1:.06}); T.course(face('z',z+CHW[1]),x-CHW[0],x+CHW[0],PL,E+RS+1.2,{len:.62,h:.36,d0:0,d1:.06}); });
  COLZ.forEach(z=>{ const C=[]; H.column(C,CR[0],z,PL,PL+1.4,CR[1],WHITE); mesh(C); });
  // first courses of brick on the plinth
  T.course(face('x',X1),Z0,Z1,0,PL,{len:1.6,h:.55,cols:STONE,d1:.2}); T.course(face('x',X1),Z0,-1.3,PL,PL+1.5,{});
  mesh(L); H.scaffold(face('x',X1+.1),Z0-.2,-1.6,E-1,.4); siteboard(PX+1.4,6.2,0);
},
// 3: brick closed in, slate on the back slope only, front slope boarded with felt, portico and wing roof unfinished
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg,glaze}=H, T=tools(H), {bk,course,tiles,gwall,sash}=T, FX=face('x',X1), FZ=face('z',Z1), L=[];
  block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,E,m.slab); gwall(X0+.1,X1-.1,Z0+.1,Z1-.1,E,RS,'z',m.slab);
  const holes=[...BAYS.map(z=>[z-WW/2-.1,z+WW/2+.1,Y2-WH/2-.1,Y2+WH/2+.1]),...BAYS.filter(z=>z).map(z=>[z-WW/2-.1,z+WW/2+.1,Y1-WH/2-.1,Y1+WH/2+.1]),[-1.05,1.05,PL,PL+3.6]];
  course(FX,Z0,Z1,PL,E,{holes}); course(FX,Z0,Z1,0,PL,{len:1.6,h:.55,cols:STONE,d1:.2}); course(FZ,X0,X1,PL,E,{holes:[[WX0-.1,WX1+.1,0,WE+.3]]}); course(FZ,X0+.6,X1-.6,E,E+RS-1.5,{top:x=>E+RS*(1-Math.abs(x)/X1)-.1}); course(bk(face('x',X0)),Z0,Z1,0,E,{}); course(bk(face('z',Z0)),X0,X1,0,E,{});
  BAYS.forEach(z=>{ if(z<3) sash(FX,z,Y2,{sh:0}); if(z&&z<0) sash(FX,z,Y1,{sh:0}); }); [3.1,6.15].forEach(z=>{ FX.bx(z-WW/2,z+WW/2,Y1-WH/2,Y1+WH/2,0,.08,m.black); FX.bx(z-WW/2,z+WW/2,Y2-WH/2,Y2+WH/2,0,.08,m.black); }); FX.bx(-1,1,PL,PL+3.4,0,.08,m.black);
  // back slope slated, front slope sheathing boards with felt strips
  const k=RS/X1,y0=E-OV*k; tiles([X0-OV,y0,Z0-.5],[X0-OV,y0,Z1+.5],[0,E+RS,Z1+.5],[0,E+RS,Z0-.5]);
  tiles([X1+OV,y0,Z1+.5],[X1+OV,y0,Z0-.5],[0,E+RS,Z0-.5],[0,E+RS,Z1+.5],{tw:2.4,th:1.2,cols:[[196,170,120],[184,156,108],[206,180,130]],lift:.12});
  for(let i=0;i<3;i++){ const t=.15+i*.3; L.push([bg([(X1+OV)*(1-t),y0+(E+RS-y0)*t+.3,Z0-.4],[(X1+OV)*(1-t),y0+(E+RS-y0)*t+.3,Z1+.4],.12,.12,4),[44,44,46]]); }
  CH.forEach(([x,z])=>{ bx(x-CHW[0],x+CHW[0],E,CHT,z-CHW[1],z+CHW[1],m.slab); course(face('x',x+CHW[0]),z-CHW[1],z+CHW[1],E,CHT,{len:.62,h:.36,d0:0,d1:.06}); course(face('z',z+CHW[1]),x-CHW[0],x+CHW[0],E,CHT,{len:.62,h:.36,d0:0,d1:.06}); });
  // portico: columns up, beam on, no pediment yet
  block(X1,PX+.4,-PZ-.3,PZ+.3,0,PL,m.slab); course(face('x',PX+.4),-PZ-.3,PZ+.3,0,PL,{len:1.4,h:.55,cols:STONE,d1:.2}); { const C=[]; COLZ.forEach(z=>H.column(C,CR[0],z,PL,PE,CR[1],WHITE)); mesh(C); } bb(L,X1,PX+.1,PE,PE+.5,-PZ-.1,PZ+.1,shade(WOOD[0],.1));
  // wing: walls up, rafters only
  block(WX0,WX1,Z1,WZ1,0,WE,m.slab); course(face('x',WX1),Z1,WZ1,0,WE,{holes:[[9.4,11.6,PL,PL+3.1]]}); course(face('z',WZ1),WX0,WX1,0,WE,{}); for(let z=Z1+.4;z<=WZ1;z+=1.1) [WX0,WX1].forEach(x=>L.push([bg([x,WE,z],[(WX0+WX1)/2,WE+WR,z],.09,.09,4),shade(WOOD[1],.2)]));
  mesh(L); scaffold(face('x',X1+.1),1.4,Z1+.2,E-.6,.4); siteboard(PX+1.4,-6.2,0);
},
// 1: burnt out: roof gone, brick walls ragged and blackened, chimneys still standing, portico columns down
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,broken,rubble,scorch,bg,cy,at,BURNT,block}=H, T=tools(H), L=[];
  scorch(X0,PX,Z0,WZ1-.5); const SOOT=[[124,62,48],[100,54,44],[72,50,44],[52,44,40],[136,72,56],[60,52,48]];
  bx(X0,X1,0,PL,Z0,Z1,m.slab); T.course(face('x',X1),Z0,Z1,0,PL,{len:1.6,h:.55,cols:BURNT,d1:.2});
  broken(face('x',X1+.15),Z0,Z1,s=>Math.abs(s)<1.3?PL+3.6:s<0?9.2-Math.abs(s+4)*.5:6.4+(s-5)*.4,{cols:SOOT,w:.9}); broken(face('z',Z1+.15),X0,X1,s=>s<0?8.6:5.6,{cols:SOOT,w:.9}); broken(face('x',X0+.45),Z0,Z1,s=>7.4+Math.sin(s)*1.4,{cols:SOOT,w:.9}); broken(face('z',Z0+.45),X0,X1,s=>9.6-Math.abs(s)*.4,{cols:SOOT,w:.9});
  // black window holes through the standing walls
  BAYS.forEach(z=>{ if(z<4.5) bb(L,X1,X1+.3,Y1-WH/2,Y1+WH/2,z-WW/2,z+WW/2,[20,18,16]); if(z<-1) bb(L,X1,X1+.3,Y2-WH/2,Y2+WH/2,z-WW/2,z+WW/2,[20,18,16]); });
  CH.forEach(([x,z],i)=>{ const top=i?E+2.5:CHT; bx(x-CHW[0],x+CHW[0],0,top,z-CHW[1],z+CHW[1],m.slab); T.course(face('x',x+CHW[0]),z-CHW[1],z+CHW[1],PL,top,{len:.62,h:.36,d0:0,d1:.06,cols:SOOT}); T.course(face('z',z+CHW[1]),x-CHW[0],x+CHW[0],PL,top,{len:.62,h:.36,d0:0,d1:.06,cols:SOOT}); });
  // charred rafters leaning in, fallen joists
  [[-4,1],[1.5,-1],[5,1]].forEach(([z,s])=>L.push([bg([X0+.6,7.2,z],[2.6,2.0,z+s*1.4],.14,.14,4),[40,34,30]])); for(let i=0;i<4;i++) L.push([bg([X0+1,PL+.5+i*.4,-6+i*3],[X1-1,PL+1.6,-5+i*3.2],.16,.16,4),[46,38,32]]);
  // portico: two columns standing, two broken on the ground, beam down
  block(X1,PX+.4,-PZ-.3,PZ+.3,0,PL,m.slab); { const C=[]; H.column(C,CR[0],COLZ[0],PL,PE,CR[1],[200,196,188]); H.column(C,CR[0],COLZ[3],PL,PL+5.6,CR[1],[184,180,172]); mesh(C); }
  L.push([at(cy(CR[1]*.86,CR[1],5.2,12),PX+1.4,.5,-.6,0,.3,Math.PI/2),[196,192,184]],[at(cy(CR[1]*.86,CR[1],3.4,12),PX+.9,PL+.45,1.6,.4,0,Math.PI/2-.1),[180,176,168]],[bg([X1+.5,PL+.3,-PZ],[PX,PE-.5,-PZ+.2],.3,.3,4),[176,172,164]]);
  // wing: low burnt walls
  broken(face('x',WX1+.15),Z1,WZ1,s=>3.6+Math.sin(s*2)*1.0,{cols:SOOT,w:.9}); broken(face('z',WZ1+.15),WX0,WX1,s=>4.2-Math.abs(s)*.3,{cols:SOOT,w:.9}); broken(face('x',WX0+.45),Z1,WZ1,s=>3.4,{cols:SOOT,w:.9});
  // a scrap of the team frieze still on the front wall
  { const B=[]; for(let z=-7.8;z<-4;z+=1) bb(B,X1+.17,X1+.32,8.6,8.9,z+.06,z+.94,[255,255,255]); mesh(B,m.team); }
  mesh(L); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3.6,180,{ember:.08}); rubble(WX0+.4,WX1-.4,Z1+.3,WZ1-.4,2,60,{ember:.06});
},
// 2: a low heap of brick and slate, one chimney stump and a fallen white column
destroyed2(H){
  const {m,bb,bx,mesh,face,broken,rubble,scorch,cy,at,BURNT,block}=H, T=tools(H), L=[], SOOT=[[124,62,48],[100,54,44],[72,50,44],[52,44,40],[136,72,56]], HEAP={cols:[...SOOT,[150,146,138],[80,86,94],[70,76,84],[214,208,198]]};
  scorch(X0,PX,Z0,WZ1-.5); bx(X0,X1,0,.6,Z0,Z1,m.dark);
  broken(face('x',X0+.45),Z0,Z1,s=>1.6+Math.sin(s)*.6,{cols:SOOT}); broken(face('z',Z0+.45),X0,X1,s=>2.2-Math.abs(s)*.15,{cols:SOOT}); broken(face('x',X1+.15),Z0,Z1,s=>.9+Math.cos(s*1.3)*.5,{cols:SOOT});
  { const [x,z]=CH[0]; bx(x-CHW[0],x+CHW[0],0,3.4,z-CHW[1],z+CHW[1],m.slab); T.course(face('x',x+CHW[0]),z-CHW[1],z+CHW[1],0,3.4,{len:.62,h:.36,d0:0,d1:.06,cols:SOOT,top:s=>3.4-(s-z+.6)*.9}); T.course(face('z',z+CHW[1]),x-CHW[0],x+CHW[0],0,3.4,{len:.62,h:.36,d0:0,d1:.06,cols:SOOT}); }
  block(X1,PX+.4,-PZ-.3,PZ+.3,0,.5,m.slab); L.push([at(cy(CR[1]*.86,CR[1],6.2,12),PX+.6,.95,.2,0,.15,Math.PI/2),[190,186,178]],[at(cy(CR[1]*.9,CR[1],1.2,12),CR[0],.5+.6,COLZ[0]),[178,174,166]]);
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.6,420,HEAP); rubble(WX0+.2,WX1-.2,Z1,WZ1-.2,1.8,130,HEAP);
}});
}
