// French Bastide Apartments (`fr-flats-mission`), 4 × 4 tiles. Counterpart of buildings/flats-mission.js, built from it.
// Same U of three- and two-storey wings round a fountain court, one-storey front arcade with a tall gateway, entrance pavilion on the sunlit wing, and a
// square bell tower at the back of the sunlit side.
// French version: a big Provençal bastide. Ochre render over a stone foot, pale round tiles on low roofs with two rows of tiles tucked under the eave (the
// génoise), louvred shutters in grey-green at every window, a second tier of stone arches in place of the timber gallery, a stone gable with an oval
// window over the door, and a stone tower whose bell hangs in a wrought-iron cage. Cypresses and lavender in the court.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.4, P0=.4, fy=f=>P0+f*FL;                                     // storey, ground floor level, floor f level
const BX0=-19, BX1=19, BZ0=-19, BZ1=-8, BE=fy(3), BR=2.8;              // back wing: 3 storeys, ridge along x
const WX0=-19, WX1=-8, WZ0=-8, WZ1=19, WE=fy(3), WR=2.8, LD=2.6;        // west wing: 3 storeys, ridge along z, loggia LD deep on the court face
const EX0=10, EX1=19, EZ0=-8, EZ1=19, EE=fy(2), ER=2.4;               // east wing: 2 storeys, ridge along z, sunlit +X face
const AX0=-8, AX1=10, AZ0=15, AZ1=19, AE=4.6, AR=1.4;                 // front arcade: one storey, open both sides
const TX0=13, TX1=19.4, TZ0=-15, TZ1=-9, TS=17.2, TB=21.8, TR=2.4;       // bell tower: shaft top, belfry top, roof rise
const PV=[1.2,7.8], PVD=1.4, PVH=EE+4.3;                              // entrance pavilion on the east wing: z span, depth out, parapet peak
const FX=1, FZ=3.5;                                                    // fountain
const STUC=[[232,188,122],[224,178,112],[238,197,134],[217,169,103],[229,184,118]], SAND=[[226,212,180],[216,202,170],[233,220,191],[208,193,160]];
const TERRA=[[204,122,86],[196,114,80],[212,134,98],[190,108,76],[207,128,92]], WOOD=[[120,138,116],[110,128,107],[130,148,126]], IRON=[34,32,30], W=[246,242,232], DK=[40,36,32], LT=[255,226,160];
const TILE=[[226,212,180],[216,202,170],[233,220,191],[208,193,160]], SHUT=[118,140,112];

// rubble heap like the kit's, but every chunk is lifted so nothing sinks below the grass (keeps the ruin on the ground)
const heap=(H,x0,x1,z0,z1,h,n,{cols=null,ember=.04}={})=>{ const {R,J,PI,at,GEO,shade,pick,mesh,m,BURNT}=H, C=cols||[...BURNT,[150,146,138],[132,120,106]], L=[],Q=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<.02) g.translate(0,.02-g.boundingBox.min.y,0); return g; };
  for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+1+(x1-x0-2)*u,z=z0+1+(z1-z0-2)*v,f=Math.sin(PI*u)*Math.sin(PI*v),y=h*f*(.25+R()*.6),k=R(); const g=k<.5?GEO(.6+R()*1.5,.18+R()*.25,.5+R()*1.1):k<.8?GEO(.35+R()*.8,.3+R()*.6,.35+R()*.8):GEO(1.4+R()*2,.2,.2); L.push([up(at(g,x,Math.max(.15,y),z,J(.9),R()*3,J(.9))),k>=.8?shade([112,70,50],.4):shade(pick(C),.35)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,Math.max(.15,y)+.3,z,0,R()*3,0),[255,122,32]]); }
  for(let i=0;i<14;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4,hh=h*.5*Math.sin(PI*u)*Math.sin(PI*v)+.2; L.push([at(GEO((x1-x0)/4,hh,(z1-z0)/4),x0+(x1-x0)*u,hh/2,z0+(z1-z0)*v,0,J(.5),0),shade([70,66,62],.3)]); }
  mesh(L); if(Q.length) mesh(Q,m.sign); };
// ---- ruin kit (destroyed states): ragged burnt walls, broken floors, spill heaps. Irregular on purpose ----
const mixc=(a,b,q)=>a.map((v,i)=>Math.round(v+(b[i]-v)*Math.max(0,Math.min(1,q))));
const lift=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<.02) g.translate(0,.02-g.boundingBox.min.y,0); return g; };
// height profile through hand-set points [[s,h],...], with a little noise between them
const prof=(P)=>s=>{ if(s<=P[0][0]) return P[0][1]; for(let i=0;i<P.length-1;i++) if(s<=P[i+1][0]){ const f=(s-P[i][0])/(P[i+1][0]-P[i][0]); return P[i][1]+(P[i+1][1]-P[i][1])*f; } return P[P.length-1][1]; };
// ragged wall: strips of uneven width, each a stack of small courses. Colour runs from grimed base to soot toward the torn
// top, each strip its own smoke streak, so no two neighbours alternate. holes [s0,s1,y0,y1] are burnt-out windows
const rwall=(H,F,s0,s1,hf,{lo,hi,y0=0,th=.8,t=.45,wmin=.45,wmax=1.6,holes=[],mt=null,ragged=1.3}={})=>{ const {R,J,mesh,shade,m}=H, L=[]; let s=s0;
  while(s<s1-.05){ const w=Math.min(s1-s,wmin+R()*(wmax-wmin)), c=s+w/2, top=Math.max(y0+.3,hf(c)+J(ragged)), st=J(.35);
    for(let y=y0;y<top-.05;y+=th){ const y1=Math.min(top,y+th), ym=(y+y1)/2; if(holes.some(([a,b,u,v])=>c>a&&c<b&&ym>u&&ym<v)) continue; const q=(ym-y0)/Math.max(4,top-y0)+st+(y1>top-1.4?.3:0);
      F.bb(L,s+.03+J(.05),s+w-.03+J(.05),y+.03,y1-.02,-t,.03+R()*.05,shade(mixc(lo,hi,q),.04)); }
    s+=w; }
  if(L.length) mesh(L,mt||m.any); };
// burnt-out window openings along a face: [s0,s1,y0,y1] per window per floor
const winHoles=(s0,s1,sp,ys,w=1.2,h=1.9)=>{ const o=[]; for(let s=s0+sp/2;s<s1-w/2;s+=sp) ys.forEach(y=>o.push([s-w/2,s+w/2,y,y+h])); return o; };
// broken floor plates: irregular slabs, gone where keep()<=0, the torn edge (0<keep<1) dropped and tilted
const floors=(H,x0,x1,z0,z1,ys,keep,cols)=>{ const {R,J,at,GEO,mesh,shade,pick}=H, L=[];
  ys.forEach(y=>{ for(let x=x0+.2;x<x1-.3;){ const xa=x, xb=Math.min(x1-.2,x+1.4+R()*2.4); x=xb; for(let z=z0+.2;z<z1-.3;){ const za=z, zb=Math.min(z1-.2,z+1.3+R()*2.4); z=zb; const cx=(xa+xb)/2, cz=(za+zb)/2, k=keep(cx,cz,y); if(k<=0) continue;
      const sg=k<1?1-k:0; L.push([lift(at(GEO(xb-xa-.1,.3,zb-za-.1),cx,y-.15-sg*1.8,cz,J(.08)+sg*J(1.1),J(.25),J(.08)+sg*J(1.1))),shade(pick(cols),.05)]); } } }); if(L.length) mesh(L); };
// rubble heaped against a wall foot, reaching out up to `out` metres; ax 'x' = wall at x=p, s along z (and the reverse)
const spill=(H,ax,p,s0,s1,dir,h,n,cols,out=1.3)=>{ const {R,J,at,GEO,mesh,shade,pick}=H, L=[];
  for(let i=0;i<n;i++){ const d=Math.pow(R(),1.4)*out, s=s0+.4+R()*(s1-s0-.8), y=Math.max(.12,h*(1-d/out)*(.3+R()*.7)), g=R()<.7?GEO(.5+R()*1.1,.18+R()*.3,.4+R()*.9):GEO(.3+R()*.5,.3+R()*.4,.3+R()*.5);
    const x=ax==='x'?p+dir*d:s, z=ax==='x'?s:p+dir*d; L.push([lift(at(g,x,y,z,J(.8),R()*3,J(.8))),shade(pick(cols),.2)]); } if(L.length) mesh(L); };

const kit=H=>{
  const {m,R,bb,shade,pick,mesh,face,at,GEO,THREE,add,PI,GLASS,WARM,bg,cy}=H, C=FR(H);
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>{ F.bar(L,a,b,w,d,q); const g=L[L.length-1][0]; F.ax==='x'?g.translate(-d,0,0):g.translate(0,0,-d); }});
  const paint=m.W(0xffffff,{vc:1,amt:.16,gain:1.28}), stuc=m.W(0xffffff,{vc:1,t:'stucco',amt:.25,gain:1.3}), clay=m.W(0xffffff,{vc:1,amt:.12,gain:1.3});
  // stucco: rows of small lapped pieces; holes are [s0,s1,y0,y1]; cut(s,y) can drop a piece (arches)
  const courses=(F,s0,s1,y0,y1,{th=.8,lmin=1.0,lmax=1.5,cols=STUC,holes=[],top=null,d0=.05,d1=.15,mt=stuc,gap=.05,v=.07}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ let x=a-R()*lmin; while(x<b){ let l=lmin+R()*(lmax-lmin); if(top&&top(x+l/2)<d+.3) l=Math.min(l,.5); const p=Math.max(a,x),q=Math.min(b,x+l); x+=l; if(q-p<.12) continue; const up=top?Math.min(d,top((p+q)/2)):d; if(up-c<.1) continue; F.bb(L,p+gap/2,q-gap/2,c+gap/2,up-gap/2,d0,d1+(R()-.5)*.03,shade(pick(cols),v)); } } }
    mesh(L,mt); };
  // arched openings: holes in the stucco follow the arch, a ring of voussoirs frames each one
  const archHoles=(S,yS,r,n=10)=>{ const H2=[]; S.forEach(c=>{ H2.push([c-r,c+r,0,yS]); for(let k=0;k<n;k++){ const y0=yS+k*r/n,y1=yS+(k+1)*r/n,a=Math.sqrt(Math.max(0,r*r-(y0-yS)*(y0-yS))); H2.push([c-a,c+a,y0,y1]); } }); return H2; };
  const archRing=(F,S,yS,r,{d=.3,q=[226,216,196],w=.34}={})=>{ const L=[]; S.forEach(c=>{ const n=11; for(let k=0;k<n;k++){ const a=PI-k/n*PI,b=PI-(k+1)/n*PI; F.bar(L,[c+Math.cos(a)*(r+w/2),yS+Math.sin(a)*(r+w/2)],[c+Math.cos(b)*(r+w/2),yS+Math.sin(b)*(r+w/2)],w,d,shade(q,.12)); } [-1,1].forEach(o=>F.bb(L,c+o*(r+w/2)-w/2,c+o*(r+w/2)+w/2,yS-.25,yS,0,d+.05,shade(q,.1))); }); mesh(L,paint); };
  // casement window: dark wood frame, small panes, tiled sill; arch=1 gives a round head
  const cwin=(F,S,Ys,w=1.2,h=1.9,{warm=.14,arch=0,grille=0,shut=1}={})=>{ const B=[],Q=[],Fr=[],G=[],holes=[]; S.forEach(s=>Ys.forEach(y=>{ const y0=y-h/2,y1=y+h/2,hr=arch?w/2:0; F.bb(B,s-w/2,s+w/2,y0,y1-hr,-.12,.02,[14,16,18]);
      for(let i=0;i<2;i++) for(let j=0;j<3;j++) F.bb(Q,s-w/2+i*w/2+.06,s-w/2+(i+1)*w/2-.06,y0+j*(h-hr)/3+.06,y0+(j+1)*(h-hr)/3-.06,.03,.08,shade(pick(R()<warm?WARM:GLASS),.4));
      if(arch){ for(let k=0;k<4;k++){ const yy=y1-hr+k*hr/4,a=Math.sqrt(Math.max(0,hr*hr-(k*hr/4+hr/8)**2)); F.bb(B,s-a,s+a,yy,yy+hr/4,-.12,.02,[14,16,18]); F.bb(Q,s-a+.06,s+a-.06,yy+.04,yy+hr/4-.04,.03,.08,shade(pick(GLASS),.4)); } }
      F.bb(Fr,s-w/2-.1,s-w/2+.02,y0,y1-hr,-.08,.2,C.WHITE); F.bb(Fr,s+w/2-.02,s+w/2+.1,y0,y1-hr,-.08,.2,C.WHITE); F.bb(Fr,s-.05,s+.05,y0,y1-hr,-.06,.14,C.WHITE); F.bb(Fr,s-w/2,s+w/2,y0+(h-hr)*.66,y0+(h-hr)*.66+.08,-.06,.13,C.WHITE); F.bb(Fr,s-w/2-.2,s+w/2+.2,y0-.18,y0,0,.3,SAND[0]); F.bb(Fr,s-w/2-.1,s+w/2+.1,y1-.02,y1+.16,0,.12,SAND[2]);
      if(grille){ for(let i=1;i<5;i++) F.bb(G,s-w/2+i*w/5-.03,s-w/2+i*w/5+.03,y0,y1-hr,.08,.14,IRON); [y0+.5,y1-hr-.3].forEach(yy=>F.bb(G,s-w/2,s+w/2,yy-.03,yy+.03,.08,.14,IRON)); }
      if(shut) [-1,1].forEach(k=>{ for(let i=0;i<5;i++) F.bb(Fr,s+k*(w/2+.12)-(k<0?w/2:0),s+k*(w/2+.12)+(k<0?0:w/2),y0+i*(h-hr)/5+.03,y0+(i+1)*(h-hr)/5-.03,.1,.25+(i%2)*.04,shade(SHUT,.1)); });
      holes.push([s-w/2-.05,s+w/2+.05,y0-.05,y1+.02]); }));
    mesh(B); mesh(Q,m.pane); mesh(Fr,paint); if(G.length) mesh(G,paint); return holes; };
  // wrought-iron balcony on two curled brackets
  const ibal=(F,s,y,w=2.2,d=.9)=>{ const L=[]; F.bb(L,s-w/2,s+w/2,y-.18,y,0,d,SAND[0]); F.bb(L,s-w/2,s+w/2,y+.95,y+1.02,d-.06,d,IRON); F.bb(L,s-w/2,s+w/2,y+.12,y+.18,d-.06,d,IRON); [-1,1].forEach(k=>F.bb(L,s+k*w/2-.04,s+k*w/2+.04,y,y+1.02,0,d,IRON)); const n=Math.round(w/.16); for(let i=1;i<n;i++) F.bb(L,s-w/2+i*w/n-.02,s-w/2+i*w/n+.02,y,y+.95,d-.05,d-.01,IRON);
    [-1,1].forEach(k=>F.bar(L,[s+k*(w/2-.25),y-.15],[s+k*(w/2-.25)+.001,y-.75],.1,d*.7,IRON)); mesh(L,paint); };
  // barrel tiles: courses of tapered half-round tiles over a dark underlay. O high edge, U along the ridge, D down the slope
  const tiles=(O,U,D,{pitch=.46,course=.62,v=.14,clipT=null,under=1}={})=>{ const o=H.V(...O),u=H.V(...U),d=H.V(...D),lu=u.length(),lv=d.length(),e=u.clone().normalize(),dd=d.clone().normalize(); let n=new THREE.Vector3().crossVectors(dd,e); if(n.y<0) n.negate();
    const X=new THREE.Vector3().crossVectors(dd,n),B=new THREE.Matrix4().makeBasis(X,dd,n),L=[],nc=Math.max(1,Math.round(lu/pitch)),p=lu/nc,rows=Math.max(1,Math.round(lv/course)),c=lv/rows;
    for(let i=0;i<nc;i++){ const q=shade(pick(TERRA),v); for(let j=0;j<rows;j++){ if(clipT&&!clipT((i+.5)*p,(j+.5)*c)) continue; const g=new THREE.CylinderGeometry(.21,.18,c+.1,5,1,false,-PI/2,PI); g.applyMatrix4(B); const P=o.clone().addScaledVector(e,(i+.5)*p).addScaledVector(dd,(j+.5)*c).addScaledVector(n,.04); g.translate(P.x,P.y,P.z); L.push([g,shade(q,.08)]); } }
    mesh(L,clay); if(!under) return; const C=[o,o.clone().add(u),o.clone().add(u).add(d),o.clone().add(d)],Pp=[],Q=(A,B2,C2,D2)=>Pp.push(...A.toArray(),...B2.toArray(),...C2.toArray(),...A.toArray(),...C2.toArray(),...D2.toArray()); Q(...C); Q(C[3],C[2],C[1],C[0]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3)); g.computeVertexNormals(); const s=add(g,m.black); s.position.addScaledVector(n,-.02); };
  // gable roof: dark core prism, barrel tiles, ridge caps, rafter tails under both eaves
  const groof=(x0,x1,z0,z1,y,rise,ax,{ov=.4,eo=.65,tails=[1,1],ends=[1,1]}={})=>{ const L=[],RT=[],w0=(ax==='z'?x1-x0:z1-z0)/2,w=w0+eo,k=rise/w0;
    if(ax==='z'){ const c=(x0+x1)/2; H.extrude([[x0,y],[x1,y],[c,y+rise-.05]],z1-z0,m.black,(z0+z1)/2,H.root,0); [1,-1].forEach(s=>tiles([c,y+rise+.05,z0-ov],[0,0,z1-z0+2*ov],[s*w,-w*k,0])); for(let z=z0-ov+.2;z<z1+ov;z+=.62) L.push([at(new THREE.CylinderGeometry(.27,.27,.66,6,1,false,-PI/2,PI),c,y+rise+.12,z,PI/2,0,0),shade(pick(TERRA),.1)]);
      [x0,x1].forEach((x,i)=>{ if(!tails[i]) return; const s=i?1:-1; for(let r=0;r<2;r++){ for(let z=z0+.2+r*.2;z<z1;z+=.42) RT.push([at(new THREE.CylinderGeometry(.17,.17,.3,5),x+s*(.16+r*.2),y-.46+r*.2,z,0,0,PI/2),shade(pick(TERRA),.1)]); for(let z=z0;z<z1-.1;z+=2) RT.push([at(GEO(.3+r*.2,.05,Math.min(2,z1-z)-.02),x+s*(.12+r*.1),y-.37+r*.2,z+Math.min(2,z1-z)/2),shade(SAND[2],.05)]); } }); }
    else { const c=(z0+z1)/2,g=H.extrude([[z0,y],[z1,y],[c,y+rise-.05]],x1-x0,m.black,0,H.root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2; [1,-1].forEach(s=>tiles([x1+ov,y+rise+.05,c],[-(x1-x0+2*ov),0,0],[0,-w*k,s*w])); for(let x=x0-ov+.2;x<x1+ov;x+=.62) L.push([at(new THREE.CylinderGeometry(.27,.27,.66,6,1,false,-PI/2,PI),x,y+rise+.12,c,0,0,-PI/2),shade(pick(TERRA),.1)]);
      [z0,z1].forEach((z,i)=>{ if(!tails[i]) return; const s=i?1:-1; for(let r=0;r<2;r++){ for(let x=x0+.2+r*.2;x<x1;x+=.42) RT.push([at(new THREE.CylinderGeometry(.17,.17,.3,5),x,y-.46+r*.2,z+s*(.16+r*.2),PI/2,0,0),shade(pick(TERRA),.1)]); for(let x=x0;x<x1-.1;x+=2) RT.push([at(GEO(Math.min(2,x1-x)-.02,.05,.3+r*.2),x+Math.min(2,x1-x)/2,y-.37+r*.2,z+s*(.12+r*.1)),shade(SAND[2],.05)]); } }); }
    mesh(L,clay); if(RT.length) mesh(RT,paint); };
  // tiled pyramid (tower)
  const tpyr=(cx,cz,r,y,h)=>{ for(let k=0;k<4;k++){ const a=k*PI/2,n=[Math.sin(a),Math.cos(a)],e=[Math.cos(a),-Math.sin(a)]; tiles([cx-e[0]*r,y+h,cz-e[1]*r],[2*r*e[0],0,2*r*e[1]],[n[0]*r,-h,n[1]*r],{clipT:(s,t)=>{ const sl=Math.hypot(h,r); return Math.abs(s-r)<r*(t/sl)+.1; },under:0}); } const c=new THREE.ConeGeometry(r*Math.SQRT2*.98,h,4); c.rotateY(PI/4); add(c,m.black,cx,y+h/2,cz); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.04,s+.04,y+.2,y+.6,0,.3,IRON); F.bb(L,s-.2,s+.2,y-.3,y+.25,.25,.65,IRON); F.bb(Q,s-.15,s+.15,y-.25,y+.18,.3,.6,LT); mesh(L,paint); mesh(Q,m.sign); };
  const pot=(L,G,x,z,s=1)=>{ L.push([at(cy(.45*s,.32*s,.8*s,10),x,.4*s,z),shade([184,96,60],.12)],[at(cy(.5*s,.5*s,.12*s,10),x,.8*s,z),shade([196,108,70],.1)]); for(let i=0;i<9;i++){ const a=i/9*2*PI; G.push([H.bg([x,.8*s,z],[x+Math.cos(a)*.6*s,(1.3+R()*.5)*s,z+Math.sin(a)*.6*s],.09*s,.02,4),shade([92,132,84],.3)]); } };
  // ---- construction and ruin ----
  const CMU=[[206,132,96],[194,118,82],[216,146,110],[184,106,74]], TIM=[[214,184,138],[200,170,124],[222,194,150]], SOOT=[[96,90,84],[78,74,70],[110,104,98],[66,62,58]];
  const blocks=(F,s0,s1,y0,y1,o={})=>courses(F,s0,s1,y0,y1,{th:.4,lmin:.8,lmax:.8,cols:CMU,d0:-.1,d1:.08,gap:.05,v:.1,mt:paint,...o});
  const trusses=(x0,x1,z0,z1,y,rise,ax,{from=0,to=1,sp=1.2}={})=>{ const L=[],len=ax==='z'?z1-z0:x1-x0,n=Math.round(len/sp); for(let i=Math.round(n*from);i<=Math.round(n*to);i++){ const t=(ax==='z'?z0:x0)+len*i/n,P=(u,yy)=>ax==='z'?[u,yy,t]:[t,yy,u],a=ax==='z'?x0:z0,b=ax==='z'?x1:z1,c=(a+b)/2;
      L.push([bg(P(a-.6,y-.25),P(c,y+rise),.11,.11,4),shade(pick(TIM),.1)],[bg(P(b+.6,y-.25),P(c,y+rise),.11,.11,4),shade(pick(TIM),.1)],[bg(P(a,y+.05),P(b,y+.05),.09,.09,4),shade(pick(TIM),.1)],[bg(P(c,y),P(c,y+rise),.07,.07,4),shade(pick(TIM),.1)]); } mesh(L,paint); };
  // timber centering under an arch, the form the voussoirs are laid on
  const centering=(F,S,yS,r)=>{ const L=[]; S.forEach(c=>{ for(let k=0;k<8;k++){ const a=PI-k/8*PI,b=PI-(k+1)/8*PI; F.bar(L,[c+Math.cos(a)*r*.98,yS+Math.sin(a)*r*.98],[c+Math.cos(b)*r*.98,yS+Math.sin(b)*r*.98],.18,.5,pick(TIM)); } [-1,1].forEach(o=>F.bb(L,c+o*(r-.25)-.08,c+o*(r-.25)+.08,0,yS,.1,.4,pick(TIM))); F.bb(L,c-r+.1,c+r-.1,yS-.1,yS+.05,.1,.4,pick(TIM)); }); mesh(L,paint); };
  const tileStack=(x,z,n=4)=>{ const L=[]; for(let i=0;i<n;i++){ const X=x+(i%2)*1.4,Z=z+(i>>1)*1.3; L.push([at(GEO(1.2,.15,1.1),X,.08,Z),[176,140,96]]); for(let k=0;k<4;k++) L.push([at(new THREE.CylinderGeometry(.21,.18,1.0,5,1,false,-PI/2,PI),X-.42+k*.28,.4,Z,PI/2,0,0),shade(pick(TERRA),.1)]); for(let k=0;k<4;k++) L.push([at(GEO(.25,.5,1.0),X-.42+k*.28,.4,Z),shade(pick(TERRA),.1)]); } mesh(L,clay); };
  const cmuPallets=(x,z,n=3)=>{ const L=[]; for(let i=0;i<n;i++){ const X=x+i*1.4; L.push([at(GEO(1.2,.15,1.1),X,.08,z),[176,140,96]]); for(let k=0;k<3;k++) for(let q=0;q<2;q++) L.push([at(GEO(.56,.36,1.0),X-.29+q*.58,.35+k*.38,z),shade(pick(CMU),.1)]); } mesh(L,paint); };
  return {C,CMU,TIM,SOOT,blocks,trusses,centering,tileStack,cmuPallets,flip,paint,stuc,clay,courses,archHoles,archRing,cwin,ibal,tiles,groof,tpyr,lamp,pot};
};

// window columns
const BKZ=[-16,-12.4,-8.8,-5.2,-1.6,2,5.6,9.2,12.8,16.4], WBK=[-5.5,-2,1.5,5,8.5,12,15.5], EXW=[-6,-3,10.5,13.5,16.5], WGZ=[-16.5,-10.5];
const LA=[-6.2,-3.1,0,3.1,6.2,9.3,12.4,15.5];                              // west loggia arch centres (z)
const FA=[-6.2,-3.1,4.4,7.5], GATE=1.0;                                    // front arcade arches (x) and the gateway centre


// wrought-iron cage with the bell, as on the clock towers of Provence; q dims it for the wreck
function cage(H,x,y,z,g,k=1){ const {bg,at,cy,merge,add,m,PI,GEO,THREE}=H,L=[],q=IRON.map(v=>v+8),n=8,pr=[[1.35,0],[1.35,1.9],[1.22,2.5],[.9,3.1],[.42,3.7],[.12,4.3]]; for(let i=0;i<n;i++){ const a=(i+.5)/n*2*PI,b=(i+1.5)/n*2*PI,P=(t,[r,h])=>[x+Math.sin(t)*r,y+h,z+Math.cos(t)*r]; for(let j=0;j<pr.length-1;j++) L.push([bg(P(a,pr[j]),P(a,pr[j+1]),.075,.075,4),q]); [[1.35,.12],[1.35,1.9],[.9,3.1]].forEach(p=>L.push([bg(P(a,p),P(b,p),.07,.07,4),q])); L.push([bg(P(a,[1.35,1.1]),P(b,[1.35,1.9]),.045,.045,4),q],[bg(P(b,[1.35,1.1]),P(a,[1.35,1.9]),.045,.045,4),q]); }
  const B=k<1?[118,94,50]:[190,150,72]; L.push([at(cy(1.5,1.6,.3,8),x,y+.0,z),SAND[1].map(v=>v*k)],[at(cy(.42,.78,1.1,14),x,y+1.5,z),B],[at(cy(.82,.82,.12,14),x,y+.98,z),B],[bg([x,y+2.0,z],[x,y+4.3,z],.05,.05,5),q],[bg([x,y+4.2,z],[x,y+5.8,z],.06,.04,5),q],[at(GEO(1.1,.06,.06),x,y+5.0,z),q],[at(GEO(.06,.5,.7),x,y+5.5,z+.3),q]); add(merge(L),m.any,0,0,0,g||H.root); }

// the finished building; o.s3 draws construction stage 3 (west roof in felt, tower roof a timber frame, court unfinished)
function drawAll(H,o){
  const {m,face,block,bb,shade,pick,mesh,trim,add,cy,at,GEO,PI,THREE,bg,unit}=H, K=kit(H), {C,flip,paint,clay,courses,archHoles,archRing,cwin,ibal,groof,tpyr,lamp,pot}=K;
  const base=(F,s0,s1,holes=[])=>courses(F,s0,s1,.05,P0+.6,{th:.3,lmin:.6,lmax:1.0,cols:SAND.map(q=>q.map(v=>v*.9)),d1:.22,mt:paint,holes,v:.12});

  // ---------- back wing: three storeys, windows to the court and the back ----------
  block(BX0,BX1,BZ0,BZ1,0,BE,m.black);
  { const F=face('z',BZ1), B=flip(face('z',BZ0)), Ys=[0,1,2].map(f=>fy(f)+1.7);
    const hc=cwin(F,[-4.6,-1.4,1.8,5.0,8.2],Ys,1.2,1.9,{shut:1}); courses(F,WX1,EX0,P0+.6,BE,{holes:hc}); base(F,WX1,EX0);
    const hb=cwin(B,BKZ,Ys,1.2,1.9); courses(B,BX0+.05,BX1-.05,P0+.6,BE,{holes:hb}); base(B,BX0,BX1); const X=flip(face('x',BX0)), hx=cwin(X,[-16,-11],Ys); courses(X,BZ0+.05,BZ1-.05,P0+.6,BE,{holes:hx}); base(X,BZ0,BZ1);
    [1,2].forEach(f=>ibal(F,0.2,fy(f),2.0)); groof(BX0,BX1,BZ0,BZ1,BE,BR,'x',{ov:.6}); courses(F,EX0,BX1-.05,EE-.3,BE,{});
    const E2=face('x',BX1), he=cwin(E2,[-17.2],Ys,1.1,1.9,{shut:1}); courses(E2,BZ0+.05,BZ1-.05,P0+.6,BE,{holes:[...he,[TZ0,TZ1,0,99]]}); base(E2,BZ0,TZ0); base(E2,TZ1,BZ1); courses(E2,BZ0+.2,BZ1-.2,BE,BE+BR-.15,{top:z=>BE+BR-.15-Math.abs(z+13.5)/5.5*BR});
    courses(X,BZ0+.2,BZ1-.2,BE,BE+BR-.15,{top:z=>BE+BR-.15-Math.abs(z+13.5)/5.5*BR}); }

  // ---------- west wing: arcaded loggia with a timber gallery above, gable end to the front ----------
  { const cx=(WX0+WX1)/2; block(WX0,WX1-LD,WZ0,WZ1,0,WE,m.black); block(WX1-LD,WX1,WZ0,WZ1,2*FL+P0-.3,WE,m.black);
    // loggia: arcade on the ground floor, posts and balustrade on the first floor, dark wood ceiling beams
    const F=face('x',WX1), yS=2.6, r=1.15, hA=archHoles(LA,yS,r); courses(F,WZ0+.05,WZ1-.05,0,fy(1),{holes:hA,th:.6}); archRing(F,LA,yS,r); const L=[],Bm=[];
    { const Pi=[]; const ed=[WZ0,...LA.map(z=>z-r),WZ1], st=[...LA.map(z=>z+r)]; [[WZ0,LA[0]-r],...LA.slice(0,-1).map((z,i)=>[z+r,LA[i+1]-r]),[LA[LA.length-1]+r,WZ1]].forEach(([a,b])=>bb(Pi,WX1-.5,WX1-.02,0,fy(1),a+.02,b-.02,shade(STUC[0],.05))); bb(Pi,WX1-.5,WX1-.02,yS+r,fy(1),WZ0,WZ1,shade(STUC[0],.05)); mesh(Pi,paint); }
    for(let z=WZ0+.4;z<WZ1;z+=1.0) bb(Bm,WX1-LD,WX1-.1,fy(1)-.3,fy(1)-.1,z-.09,z+.09,pick(WOOD)); bb(L,WX1-LD,WX1,fy(1)-.1,fy(1)+.08,WZ0,WZ1,SAND[1]); for(let i=0;i<Math.round((WZ1-WZ0)/1.0);i++) bb(L,WX1-LD+.05,WX1-.05,.0,.12,WZ0+i+.04,WZ0+i+.96,shade([184,98,62],.12));
    { const y0=fy(1)+.08,yT=fy(2)-.05,y2=fy(1)+1.75,r2=1.05; courses(F,WZ0+.05,WZ1-.05,y0,yT,{holes:archHoles(LA,y2,r2).map(([a,b,u,v])=>[a,b,u===0?y0:u,v]),th:.6}); archRing(F,LA,y2,r2,{q:SAND[0]}); const Pj=[]; [[WZ0,LA[0]-r2],...LA.slice(0,-1).map((z,i)=>[z+r2,LA[i+1]-r2]),[LA[LA.length-1]+r2,WZ1]].forEach(([a,b])=>bb(Pj,WX1-.45,WX1-.02,y0,yT,a+.02,b-.02,shade(STUC[1],.05))); bb(Pj,WX1-.45,WX1-.02,y2+r2,yT,WZ0,WZ1,shade(STUC[1],.05)); for(let i=0;i<9;i++) F.bb(Pj,WZ0+i*3+.01,WZ0+i*3+2.99,fy(1)-.16,fy(1)+.12,0,.3,shade(SAND[2],.05)); mesh(Pj,paint); LA.forEach(z=>C.ironrail(face('x',WX1-.2),z-r2,z+r2,y0,{h:.95})); }
    mesh(Bm,paint); mesh(L,paint);
    // back wall of the loggia: doors on the ground floor, French doors on the gallery
    const G=face('x',WX1-LD); { const D=[]; LA.forEach(z=>{ G.bb(D,z-.6,z+.6,.12,2.5,0,.08,pick(WOOD)); G.bb(D,z-.42,z+.42,1.6,2.3,.04,.1,[96,140,150]); }); [...LA].forEach(z=>{ const y=fy(1); G.bb(D,z-.7,z+.7,y,y+2.4,0,.06,[14,16,18]); G.bb(D,z-.6,z+.6,y+.1,y+2.3,.03,.1,[96,140,150]); }); mesh(D,paint); }
    courses(G,WZ0+.05,WZ1-.05,.12,fy(2)-.3,{holes:[...LA.map(z=>[z-.62,z+.62,0,2.52]),...LA.map(z=>[z-.72,z+.72,fy(1),fy(1)+2.42])],th:.85});
    const hu=cwin(F,LA,[fy(2)+1.7],1.1,1.8,{shut:1}); courses(F,WZ0+.05,WZ1-.05,fy(2)-.3,WE,{holes:hu}); [WZ0,WZ1].forEach(z=>{ const S=z>0?face('z',z):flip(face('z',z)); courses(S,WX1-LD,WX1,0,WE,{holes:[[WX1-LD+.3,WX1,.12,fy(2)-.3]]}); });
    // gable end to the front: windows, a wooden balcony, a round tile vent in the gable
    const Z=face('z',WZ1), Ys=[0,1,2].map(f=>fy(f)+1.7), hz=cwin(Z,WGZ,Ys,1.2,1.9,{shut:1}), hd=cwin(Z,[cx-.8],[fy(1)+1.3,fy(2)+1.3],1.3,2.5,{shut:0});
    courses(Z,WX0+.05,WX1-LD,P0+.6,WE,{holes:[...hz,...hd]}); base(Z,WX0,WX1-LD); courses(Z,WX0+.2,WX1-.2,WE,WE+WR-.15,{top:x=>WE+WR-.15-Math.abs(x-cx)/(5.5)*WR});
    { [fy(1),fy(2)].forEach(y=>C.balcon(Z,cx-2.3,cx+.7,y,{d:1.0,h:.95,step:1.4}));
      const T=[]; for(let k=0;k<8;k++){ const a=k/8*2*PI; T.push([at(new THREE.CylinderGeometry(.1,.1,.4,6),cx+Math.cos(a)*.4,WE+1.0+Math.sin(a)*.4,WZ1+.15,PI/2,0,0),shade([180,92,58],.1)]); } mesh(T,clay); }
    const B=flip(face('x',WX0)), hb=cwin(B,WBK,[0,1,2].map(f=>fy(f)+1.7)); courses(B,WZ0+.05,WZ1-.05,P0+.6,WE,{holes:hb}); base(B,WZ0,WZ1);
    if(!o.s3) groof(WX0,WX1,-13.5,WZ1,WE,WR,'z',{ov:.6,tails:[1,1]}); else feltRoof(); trim(Z,WX0-.2,WX1+.2,WE-.6,.3); trim(F,WZ0,WZ1+.2,WE-.6,.3); }

  // ---------- east wing: two storeys to the sun, arched ground-floor windows with grilles, iron balconies ----------
  { block(EX0,EX1,EZ0,EZ1,0,EE,m.black); const F=face('x',EX1), Ys=[fy(0)+1.6,fy(1)+1.7];
    const h0=cwin(F,EXW,[Ys[0]],1.3,2.3,{arch:1,shut:0}), h1=cwin(F,EXW,[Ys[1]],1.1,2.3,{}); courses(F,EZ0+.05,EZ1-.05,P0+.6,EE,{holes:[...h0,...h1,[PV[0],PV[1],0,99]]}); base(F,EZ0,EZ1,[[PV[0],PV[1],0,9]]);
    { const B=flip(face('x',EX0)),hb=cwin(B,[-5.4,-1.8,1.8,5.4,9,12.6],Ys,1.2,1.9); courses(B,EZ0+.05,AZ0-.05,P0+.6,EE,{holes:hb}); base(B,EZ0,AZ0); }   // court face
    if(!o.s3) EXW.forEach(z=>ibal(F,z,fy(1),2.0,.7));
    // entrance pavilion with the curved Mission parapet
    { const P=face('x',EX1+PVD), c=(PV[0]+PV[1])/2, hw=(PV[1]-PV[0])/2; block(EX1,EX1+PVD,PV[0],PV[1],0,EE+.6,m.black);
      const prof=z=>{ const u=Math.abs(z-c)/hw; return u>.84?EE+1.0:EE+1.3+(1-u/.84)*2.5; };
      const prof2=z=>prof(z)-.05; { const pts=[]; for(let i=0;i<=40;i++){ const z=PV[0]+i/40*(PV[1]-PV[0]); pts.push([z,prof(z)-.3]); } pts.push([PV[1],0],[PV[0],0]); const g=H.extrude(pts.map(([z,y])=>[z,y]),PVD,m.black,0,H.root,0); g.rotation.y=-PI/2; g.position.x=EX1+PVD/2; }
      const hd=archHoles([c],2.6,1.2), hw2=cwin(P,[c],[fy(1)+1.6],1.2,2.4,{arch:1,shut:0}); courses(P,PV[0]+.05,PV[1]-.05,0,EE+3.8,{cols:SAND,lmin:1.1,lmax:1.7,th:.62,holes:[...hd,...hw2,[c-.5,c+.5,EE+1.2,EE+2.6]],top:prof2}); C.ovale(P,[[c,EE+1.9]],1.0,1.4,{warm:.6}); C.stringcourse(P,PV[0],PV[1],EE+.72,{h:.3,d:.36}); archRing(P,[c],2.6,1.2,{q:SAND[0]});
      { const D=[]; P.bb(D,c-1.15,c+1.15,0,2.6,-.1,.02,[14,16,18]); [-1,1].forEach(k=>P.bb(D,c+k*.55-.5,c+k*.55+.5,.05,2.5,-.06,.04,C.WINE)); for(let k=0;k<4;k++) P.bb(D,c-1.15,c+1.15,2.6+k*.3,2.9+k*.3,-.1,0,[14,16,18]);
        // tile surround and steps
        for(let k=0;k<10;k++){ const y=.3+k*.36; [-1,1].forEach(o=>P.bb(D,c+o*1.75-.17,c+o*1.75+.17,y,y+.32,.05,.2,TILE[k%4])); } for(let i=0;i<3;i++) P.bb(D,c-1.9,c+1.9,0,.16+i*.14,0,1.4-i*.4,shade(SAND[1],.08)); mesh(D,paint); }
      ibal(P,c,fy(1)+.3,2.0,.8); { const L=[]; for(let i=0;i<=40;i++){ const z=PV[0]+i/40*(PV[1]-PV[0]),z2=PV[0]+(i+1)/40*(PV[1]-PV[0]); if(i<40){ P.bar(L,[z,prof(z)+.06],[z2,prof(z2)+.06],.26,PVD+.45,shade(SAND[0],.06)); L[L.length-1][0].translate(-PVD-.05,0,0); } } mesh(L,paint); }
      [PV[0],PV[1]].forEach(z=>{ const S=z>c?face('z',z):flip(face('z',z)); courses(S,EX1,EX1+PVD,0,EE+.9,{}); }); courses(flip(face('x',EX1)),PV[0]+.05,PV[1]-.05,EE+.6,PVH,{top:prof2,d0:.02,d1:.12}); lamp(P,c-1.5,2.4); lamp(P,c+1.5,2.4); }
    const Z=face('z',EZ1), hz=cwin(Z,[12.2,16.8],[fy(0)+1.6,fy(1)+1.7],1.2,1.9,{shut:1}); courses(Z,EX0+.05,EX1-.05,P0+.6,EE,{holes:hz}); base(Z,EX0,EX1); courses(Z,EX0+.2,EX1-.2,EE,EE+ER-.15,{top:x=>EE+ER-.15-Math.abs(x-14.5)/4.5*ER});
    groof(EX0,EX1,EZ0,EZ1,EE,ER,'z',{ov:.6}); trim(F,EZ0,PV[0],EE-.6,.3); trim(F,PV[1],EZ1+.2,EE-.6,.3); trim(Z,EX0-.2,EX1+.2,EE-.6,.3); }

  // ---------- front arcade: one storey open both ways, tall gateway in the middle ----------
  { block(AX0,AX1,AZ0,AZ0+.5,fy(1)-.2,AE,m.black); block(AX0,AX1,AZ1-.5,AZ1,fy(1)-.2,AE,m.black);
    const F=face('z',AZ1), B=flip(face('z',AZ0)), yS=2.3,r=1.1, gY=2.55, gR=1.5;
    [F,B].forEach(S=>{ const ho=[...archHoles(FA,yS,r),...archHoles([GATE],gY,gR)]; courses(S,AX0+.05,AX1-.05,0,AE,{holes:ho,th:.6}); archRing(S,FA,yS,r); archRing(S,[GATE],gY,gR,{q:SAND[0],w:.42}); });
    // piers through the thickness, tiled floor, beam ceiling
    { const L=[]; [AX0+.5,...FA.map(x=>x-r-.4),...FA.map(x=>x+r+.4),GATE-gR-.45,GATE+gR+.45,AX1-.5].forEach(x=>bb(L,x-.3,x+.3,0,AE,AZ0+.3,AZ1-.3,shade(STUC[0],.06))); for(let x=AX0+.4;x<AX1;x+=.9) bb(L,x-.08,x+.08,AE-.45,AE-.25,AZ0,AZ1,pick(WOOD)); bb(L,AX0,AX1,AE-.25,AE,AZ0,AZ1,[30,28,26]); for(let i=0;i<Math.round(AX1-AX0);i++) bb(L,AX0+i+.04,AX0+i+.96,0,.1,AZ0+.1,AZ1-.1,shade([184,98,62],.12)); mesh(L,paint); }
    groof(AX0,AX1,AZ0,AZ1,AE,AR,'x',{ov:0,eo:.6,tails:[1,1]}); trim(F,AX0,AX1,AE-.5,.3); lamp(F,GATE-2.2,3.2); lamp(F,GATE+2.2,3.2);
    // iron gate leaves standing open inside the gateway
    { const L=[]; [-1,1].forEach(k=>{ const x0=GATE+k*gR, x1=GATE+k*(gR-1.3); bb(L,Math.min(x0,x1),Math.max(x0,x1),.05,2.4,AZ0+.6,AZ0+.66,IRON); for(let i=0;i<6;i++){ const x=x0+(x1-x0)*i/5; bb(L,x-.03,x+.03,.05,2.5,AZ0+.58,AZ0+.68,IRON); } }); mesh(L,paint); } }

  // ---------- bell tower: stucco shaft, open belfry with a bell, tiled pyramid, finial ----------
  { const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2, h=(TX1-TX0)/2; block(TX0,TX1,TZ0,TZ1,0,TS,m.black);
    const faces=[[face('x',TX1),cz],[face('z',TZ1),cx],[flip(face('x',TX0)),cz],[flip(face('z',TZ0)),cx]];
    faces.forEach(([F,c],i)=>{ const hs=cwin(F,[c],[BE+2.4,BE+4.6],.7,1.4,{shut:0}); courses(F,c-h+.05,c+h-.05,i===0?P0+.6:BE+.3,TS,{holes:hs,cols:SAND,th:.9}); if(i===0) base(F,c-h,c+h);
      const L=[]; F.bb(L,c-h-.25,c+h+.25,TS-.3,TS+.25,0,.5,SAND[0]); F.bb(L,c-h-.35,c+h+.35,TB-.1,TB+.3,0,.6,SAND[0]); [-1,1].forEach(o=>F.bb(L,c+o*(h-.55)-.55,c+o*(h-.55)+.55,TS,TB,0,.35,SAND[1])); mesh(L,paint);
      // belfry: one tall arch per side
      const yS=TS+2.2,r=1.5; courses(F,c-h+1.1,c+h-1.1,TS+.25,TB-.1,{holes:archHoles([c],yS,r),cols:SAND,th:.6}); archRing(F,[c],yS,r,{q:SAND[0]}); F.bb(L,c-1.6,c+1.6,TS+.25,TS+1.25,.0,.25,IRON); });
    { const L=[]; bb(L,TX0+.6,TX1-.6,TS+.1,TS+.3,TZ0+.6,TZ1-.6,[30,28,26]); bb(L,TX0+.6,TX1-.6,TB-.3,TB-.1,TZ0+.6,TZ1-.6,[30,28,26]); [[TX0+.6,TZ0+.6],[TX1-.6,TZ0+.6],[TX0+.6,TZ1-.6],[TX1-.6,TZ1-.6]].forEach(([x,z])=>bb(L,x-.5,x+.5,TS,TB,z-.5,z+.5,SAND[1])); mesh(L,paint); }
    // beam across the belfry
    { const B=[]; B.push([at(GEO(.3,.3,TX1-TX0-1.2),cx,TS+3.25,cz),pick(WOOD)]); mesh(B,paint); }
    trim(faces[0][0],TZ0-.35,TZ1+.35,TS-.05,.5); trim(faces[1][0],TX0-.35,TX1+.35,TS-.05,.55);
    if(o.s3){ const L=[],r=h+.5; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b])=>L.push([bg([cx+a*r,TB+.3,cz+b*r],[cx,TB+.3+TR,cz],.14,.14,4),pick(WOOD)])); for(let k=-2;k<=2;k++) [[1,0],[0,1],[-1,0],[0,-1]].forEach(([a,b])=>{ const t=1-Math.abs(k*1.2)/r; if(t<.25) return; L.push([bg([cx+a*r+b*k*1.2,TB+.3,cz+b*r+a*k*1.2],[cx+a*r*(1-t)+b*k*1.2,TB+.3+TR*t,cz+b*r*(1-t)+a*k*1.2],.09,.09,4),pick(WOOD)]); }); mesh(L,paint); H.scaffold(faces[0][0],TZ0-.2,TZ1+.2,TB-1,.4); }
    else { tpyr(cx,cz,h+.5,TB+.3,TR); } if(!o.s3) cage(H,cx,TB+TR-.55,cz); }

  // ---------- stucco chimneys with little tiled caps ----------
  if(!o.s3) [[-14,-15.5,BE+BR-.4],[4,-11,BE+BR*.6],[-16.5,9,WE+BR*.55]].forEach(([x,z,y])=>{ const L=[]; L.push([at(GEO(1.1,2.6,.9),x,y+.9,z),shade(STUC[0],.05)],[at(GEO(1.3,.2,1.1),x,y+2.25,z),SAND[0]]); for(let k=0;k<2;k++) L.push([at(new THREE.CylinderGeometry(.2,.2,1.3,5,1,false,-PI/2,PI),x-.25+k*.5,y+2.65,z,PI/2,0,0),shade(pick(TERRA),.1)]); L.push([at(GEO(.9,.4,.7),x,y+2.45,z),[30,28,26]]); mesh(L,paint); });

  // ---------- court: tiled fountain, terracotta paths, planted beds, pots ----------
  { const L=[],G=[],Wt=[]; // fountain: octagonal basin with stone basin, two tiers
    L.push([at(cy(2.6,2.7,.75,8),FX,.38,FZ,0,PI/8,0),shade(STUC[0],.05)]); for(let k=0;k<24;k++){ const a=(k+.5)/24*2*PI; L.push([at(GEO(.66,.14,.5),FX+Math.sin(a)*2.5,.82,FZ+Math.cos(a)*2.5,0,a,0),shade(SAND[2],.08)]); } for(let k=0;k<16;k++){ const a=k/16*2*PI; L.push([at(GEO(.9,.28,.06),FX+Math.cos(a)*2.66,.45,FZ+Math.sin(a)*2.66,0,-a+PI/2,0),TILE[k%3]]); }
    if(o.s3){ L.push([at(cy(.32,.32,.9,8),FX,.45,FZ),[160,158,152]],[at(GEO(1.4,.15,1.4),-4.5,.08,6),[176,140,96]],[at(cy(.75,1.1,1.5,14),-4.5,.9,6),[178,138,62]]); mesh(L,paint); return; }
    Wt.push([at(cy(2.3,2.3,.1,16),FX,.72,FZ),[70,150,170]]); L.push([at(cy(.28,.36,1.7,10),FX,1.3,FZ),shade(STUC[0],.05)],[at(cy(1.2,.5,.4,12),FX,2.2,FZ),[226,218,200]],[at(cy(.16,.2,.8,8),FX,2.75,FZ),[226,218,200]],[at(cy(.55,.25,.24,10),FX,3.2,FZ),[226,218,200]]); Wt.push([at(cy(1.05,1.05,.06,12),FX,2.38,FZ),[90,170,186]]);
    // paths in a cross, beds in the quarters
    for(let x=AX0+.5;x<AX1-.3;x+=1.0) if(Math.abs(x-FX)>2.9) bb(L,x,x+.92,0,.07,FZ-.8,FZ+.8,shade(SAND[1],.12)); for(let z=BZ1+.3;z<AZ0-.2;z+=1.0) if(Math.abs(z-FZ)>2.9) bb(L,FX-.8,FX+.8,0,.07,z,z+.92,shade(SAND[1],.12));
    [[-5.5,-3,-5,1.5],[4,7.5,-5,1.5],[-5.5,-3,6,12.5],[4,7.5,6,12.5]].forEach(([a,b,c,d])=>{ bb(L,a-.15,b+.15,0,.35,c-.15,d+.15,[206,196,176]); bb(L,a,b,.3,.38,c,d,[96,72,50]); for(let i=0;i<9;i++){ const x=a+.4+H.R()*(b-a-.8),z=c+.4+H.R()*(d-c-.8); for(let k=0;k<7;k++){ const t=k/7*2*PI; G.push([bg([x,.38,z],[x+Math.cos(t)*.5,.9+H.R()*.4,z+Math.sin(t)*.5],.09,.02,4),shade(H.R()<.5?[142,114,178]:[92,122,84],.3)]); } } });
    { const T=[]; [[-6.6,-6.4],[8.4,-6.4],[8.4,13.6]].forEach(([x,z],n)=>{ T.push([at(cy(.13,.15,.9,6),x,.5,z),[92,70,50]]); for(let i=0;i<64;i++){ const t=i/64,r=.72*Math.sin(PI*Math.min(1,t*.86+.16))*(1-t*.35),a=i*2.4,s=.56-.2*t; T.push([at(GEO(s,s*1.5,s),x+Math.cos(a)*r*.7,.9+t*(7.6-n*.6),z+Math.sin(a)*r*.7,H.R()*.4,H.R()*3,H.R()*.4),shade([46,84,50],.4)]); } }); [[EX1+.7,-7.4,.6],[EX1+.7,8.6,18.4]].forEach(([x,a,b])=>{ for(let z=a;z<b;z+=.36) T.push([at(GEO(.42,.42,.42),x+(H.R()-.5)*.3,.24+H.R()*.2,z,H.R()*3,H.R()*3,0),shade([98,118,92],.3)],[at(GEO(.26,.3,.26),x+(H.R()-.5)*.4,.62+H.R()*.14,z,H.R()*3,H.R()*3,0),shade([140,112,176],.25)]); }); mesh(T,m.leaf); }
    pot(L,G,WX1+.6,-5.5); pot(L,G,WX1+.6,13.8); pot(L,G,EX0-.6,-5.5); pot(L,G,EX0-.6,13.2); pot(L,G,EX1+2.0,PV[0]-.5,1.2); pot(L,G,EX1+2.0,PV[1]+.5,1.2);
    mesh(L,paint); mesh(G,m.leaf); mesh(Wt,m.pane); }
  if(o.s3) H.siteboard(20.8,-3,0);
  // west roof under felt and battens, stacks of tiles waiting on it
  function feltRoof(){ const k=WR/5.5,L=[],T=[]; const g=H.extrude([[WX0,WE],[WX1,WE],[(WX0+WX1)/2,WE+WR-.05]],WZ1+13.5,m.black,(WZ1-13.5)/2,H.root,0);
    [1,-1].forEach(s=>{ const w=6.3; L.push([at(GEO(w*1.0,.08,WZ1+13.5+1.2),(WX0+WX1)/2+s*w/2,WE+WR/2-.35*k+.1,(WZ1-13.5)/2,0,0,-s*Math.atan(k)),[34,34,36]]); for(let i=0;i<8;i++){ const t=(i+.5)/8; L.push([at(GEO(.08,.06,WZ1+13.5+1.2),(WX0+WX1)/2+s*t*w,WE+WR-t*w*k+.16,(WZ1-13.5)/2),[176,150,110]]); } });
    [[-15.5,4],[-15.5,12],[-11.5,-2],[-11.5,8]].forEach(([x,z])=>{ for(let k2=0;k2<5;k2++) T.push([at(GEO(1.0,.24,.5),x,WE+WR-Math.abs(x-(WX0+WX1)/2)*k+.35+k2*.24,z),shade(pick(TERRA),.1)]); }); mesh(L,paint); mesh(T,clay); }
}

registerBuilding({ id:'fr-flats-mission', name:'French Bastide Apartments', role:'Provençal courtyard flats round a fountain, with a bell tower · 4 × 4 tiles', dist:102, ty:9, seed:104,

build(H){ drawAll(H,{}); },

// 1: footings and slabs poured, the first courses of block on the wings, tower base going up, tiles and block on pallets
build1(H){
  const {m,block,face,skin,CONC,siteboard,bb,mesh,shade,pick,YEL}=H, K=kit(H), {flip,blocks,tileStack,cmuPallets}=K, conc={tw:2.3,th:.4,cols:CONC,mt:m.any};
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>{ block(a,b,c,d,0,P0,m.slab); skin(face('x',b),c+.05,d-.05,.02,P0,conc); skin(face('z',d),a+.05,b-.05,.02,P0,conc); });
  blocks(face('z',BZ1),WX1,EX0,P0,2.4,{holes:[[-5.2,-4,1.2,9],[-2,-.8,1.2,9],[1.2,2.4,1.2,9],[4.4,5.6,1.2,9],[7.6,8.8,1.2,9]]}); blocks(flip(face('z',BZ0)),BX0,BX1,P0,1.6); blocks(face('x',WX1-LD),WZ0,WZ1,P0,2.0,{holes:[[-6.8,-5.6,P0,9],[-.6,.6,P0,9],[5.6,6.8,P0,9],[11.8,13,P0,9]]}); blocks(flip(face('x',WX0)),WZ0,WZ1,P0,1.2);
  // tower base to three metres
  block(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,P0,3.6,m.black); [[face('x',TX1-.2),TZ0+.2,TZ1-.2],[face('z',TZ1-.2),TX0+.2,TX1-.2]].forEach(([F,a,b])=>blocks(F,a,b,P0,3.6));
  { const L=[]; for(let x=EX0+.5;x<EX1;x+=1.6) [EZ0+.2,EZ1-.2].forEach(z=>bb(L,x-.04,x+.04,P0,P0+.9,z-.04,z+.04,[96,80,70])); [[AX0+.4,AZ1-.4],[AX1-.4,AZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,P0,P0+1.6,z-.12,z+.12,YEL)); mesh(L); }
  tileStack(-4,-3,4); tileStack(3,6,4); cmuPallets(-3,8,3); siteboard(15.5,16.5,P0);
},

// 2: block walls to the eaves with openings, floor joists open to the sky on the west wing, trusses on the back wing, arches on their centering, tower shaft at belfry height
build2(H){
  const {m,block,face,skin,CONC,siteboard,scaffold,bb,mesh,shade,pick,PI}=H, K=kit(H), {flip,blocks,trusses,centering,archRing,archHoles,tileStack,cmuPallets,TIM}=K, conc={tw:2.3,th:.4,cols:CONC,mt:m.any};
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,P0,m.slab));
  const deck=(x0,x1,z0,z1,y)=>{ const L=[],nx=Math.round((x1-x0)/2.4),nz=Math.round((z1-z0)/1.2); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,y,y+.12,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([200,172,122],.14)); mesh(L,K.paint); };
  const WIN=(S,ys,w=1.2,h=1.9)=>S.flatMap(s=>ys.map(y=>[s-w/2,s+w/2,y-h/2,y+h/2]));
  // back wing to the eaves, trusses on it
  block(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,P0,BE-.6,m.black); deck(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BE-.6); blocks(face('z',BZ1),BX0,BX1,P0,BE,{holes:WIN([-4.6,-1.4,1.8,5.0,8.2],[0,1,2].map(f=>fy(f)+1.7))}); blocks(flip(face('z',BZ0)),BX0,BX1,P0,BE,{holes:WIN(BKZ,[0,1,2].map(f=>fy(f)+1.7))}); blocks(face('x',BX1),BZ0,BZ1,P0,BE); blocks(flip(face('x',BX0)),BZ0,BZ1,P0,BE);
  trusses(BX0,BX1,BZ0,BZ1,BE,BR,'x',{from:.1,to:.9,sp:1.4});
  // west wing: walls to the second floor, joists over the loggia, arcade arches on centering
  block(WX0+.3,WX1-LD,WZ0,WZ1-.3,P0,fy(2)-.3,m.black); deck(WX0+.3,WX1-LD,WZ0,WZ1-.3,fy(2)-.3); blocks(flip(face('x',WX0)),WZ0,WZ1,P0,fy(2),{holes:WIN(WBK,[0,1].map(f=>fy(f)+1.7))}); blocks(face('z',WZ1),WX0,WX1-LD,P0,fy(2),{holes:WIN(WGZ,[0,1].map(f=>fy(f)+1.7))});
  { const F=face('x',WX1); blocks(F,WZ0,WZ1,P0,fy(1),{holes:archHoles(LA,2.6,1.15)}); centering(F,LA,2.6,1.15); const L=[]; for(let z=WZ0+.3;z<WZ1;z+=.6) bb(L,WX0+.3,WX1,fy(1)-.3,fy(1),z-.08,z+.08,shade(pick(TIM),.1)); for(let z=WZ0+.3;z<WZ1;z+=.6) bb(L,WX0+.3,WX1-LD,fy(2)-.3,fy(2),z-.08,z+.08,shade(pick(TIM),.1)); mesh(L,K.paint); }
  // east wing walls, scaffold up the sunlit face; front arcade arches on centering
  block(EX0+.3,EX1-.3,EZ0,EZ1-.3,P0,EE-.5,m.black); deck(EX0+.3,EX1-.3,EZ0,EZ1-.3,EE-.5); { const F=face('x',EX1); blocks(F,EZ0,EZ1,P0,EE,{holes:[...WIN(EXW,[fy(0)+1.6],1.3,2.3),...WIN(EXW,[fy(1)+1.7],1.1,2.3),[PV[0]+1.8,PV[1]-1.8,P0,2.6]]}); scaffold(F,EZ0+.4,EZ1-.4,EE-1,.4); }
  blocks(face('z',EZ1),EX0,EX1,P0,EE,{holes:WIN([12.2,16.8],[fy(0)+1.6,fy(1)+1.7])}); trusses(EX0,EX1,EZ0,EZ1,EE,ER,'z',{from:.5,to:1,sp:1.4});
  { const F=face('z',AZ1); blocks(F,AX0,AX1,P0,AE,{holes:[...archHoles(FA,2.3,1.1),...archHoles([GATE],2.7,1.7)]}); centering(F,FA,2.3,1.1); centering(F,[GATE],2.7,1.7); }
  // tower shaft at belfry height in block, scaffold round it
  block(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,P0,TS-.5,m.black); deck(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,TS-.5); [[face('x',TX1-.2),TZ0+.2,TZ1-.2],[face('z',TZ1-.2),TX0+.2,TX1-.2],[flip(face('x',TX0+.2)),TZ0+.2,TZ1-.2],[flip(face('z',TZ0+.2)),TX0+.2,TX1-.2]].forEach(([F,a,b])=>blocks(F,a,b,P0,TS)); scaffold(face('x',TX1-.2),TZ0,TZ1,TS-1,.4);
  tileStack(-4,-3,4); tileStack(3,6,4); cmuPallets(-3,8,3); siteboard(15.5,16.5,P0);
},

// 3: stucco on, most roofs tiled, west roof still in felt, tower roof a timber frame, fountain basin dry
build3(H){ drawAll(H,{s3:1}); },

// destroyed 1: roofs burnt away, ragged smoke-black walls, arches still standing, tower broken at the belfry, bell fallen into the court
destroyed1(H){
  const {m,face,bb,mesh,shade,pick,broken,rubble,scorch,trim,at,GEO,add,THREE,BURNT,cy,PI,bg}=H, K=kit(H), {flip,paint,courses,archHoles,archRing,SOOT,TIM}=K, sw=(s,a=.7)=>Math.sin(s*a)*1.4+Math.sin(s*.23+1)*1.8;
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>scorch(a,b,c,d));
  // walls torn to uneven heights: the north-west corner still stands almost to the eaves, the back wall sags to a storey in
  // the middle, the east wing is down to its ground floor but for the pavilion's parapet. Burnt-out windows on every floor
  const LO=[178,146,100], HI=[46,42,38], o={lo:LO,hi:HI}, Y3=[fy(0)+.9,fy(1)+.9,fy(2)+.9], Y2=[fy(0)+.9,fy(1)+.9];
  rwall(H,flip(face('z',BZ0)),BX0,BX1,prof([[-19,12.4],[-15.8,11.6],[-14.2,8.2],[-11,4.4],[-7.5,5.2],[-3,9.0],[-.5,7.2],[3.5,3.0],[8,4.4],[12,8.2],[15,6.4],[19,8.8]]),{...o,holes:winHoles(BX0,BX1,3.6,Y3)});
  rwall(H,flip(face('x',BX0)),BZ0,BZ1,prof([[-19,12.4],[-16.5,11.8],[-13.5,7.4],[-10,4.6],[-8,5.4]]),{...o,holes:winHoles(BZ0,BZ1,3.6,Y3)});
  rwall(H,face('z',BZ1),WX1,EX0,prof([[-8,7.6],[-5,3.2],[-1,5.6],[3,2.4],[6.5,6.2],[10,7.0]]),{...o,holes:winHoles(WX1,EX0,3.6,Y3)});
  rwall(H,face('x',BX1),BZ0,TZ0,prof([[-19,8.8],[-15,6.6]]),{...o,holes:winHoles(BZ0,TZ0,3.6,Y3)});
  rwall(H,flip(face('x',WX0)),WZ0,WZ1,prof([[-8,5.4],[-4,3.2],[1,7.0],[5,4.0],[9.5,2.4],[14,5.2],[19,7.4]]),{...o,holes:winHoles(WZ0,WZ1,3.5,Y3)});
  rwall(H,face('z',WZ1),WX0,WX1-LD,prof([[-19,7.6],[-15,10.8],[-12.5,8.0],[-10.6,4.6]]),{...o,holes:winHoles(WX0,WX1-LD,4.2,Y3)});
  rwall(H,face('x',WX1-LD),WZ0,WZ1,prof([[-8,6.8],[-3,3.6],[3,7.4],[9,2.8],[14,4.6],[19,3.2]]),{...o,holes:winHoles(WZ0,WZ1,3.1,Y3)});
  rwall(H,face('x',EX1),EZ0,EZ1,prof([[-8,5.0],[-4.5,2.6],[-.5,4.4],[1.2,7.0],[4.5,PVH-1.2],[7.8,5.6],[10.5,2.2],[15,3.8],[19,2.6]]),{...o,holes:winHoles(EZ0,EZ1,3.0,Y2)});
  rwall(H,face('z',EZ1),EX0,EX1,prof([[10,3.0],[13.5,5.4],[16,4.2],[19,2.6]]),{...o,holes:winHoles(EX0,EX1,3.0,Y2)});
  rwall(H,flip(face('x',EX0)),EZ0,AZ0,prof([[-8,6.4],[-3,2.6],[3,4.8],[9,2.0],[15,3.4]]),{...o,holes:winHoles(EZ0,AZ0,3.0,Y2)});
  // the north-west corner keeps a scrap of eave and two charred rafters leaning off it
  { const L=[]; bb(L,BX0-.1,BX0+3.4,11.4,11.75,BZ0-.25,BZ0+.5,[60,56,52]); bb(L,BX0-.25,BX0+.5,11.4,11.75,BZ0-.1,BZ0+3.0,[60,56,52]); L.push([bg([BX0+.6,11.6,BZ0+.6],[BX0+4.5,9.2,BZ0+3.8],.12,.12,4),[40,36,32]],[bg([BX0+1.6,11.6,BZ0+.4],[BX0+5.8,10.0,BZ0+2.0],.12,.12,4),[40,36,32]]); mesh(L); }
  // broken floors: whole where the walls still hold, sagging and torn toward the collapse
  { const nz=(x,z)=>.55+.3*Math.sin(x*.37+1)+.22*Math.sin(z*.29+x*.11)+.18*Math.sin(z*.6-2), cols=[[112,104,96],[96,90,84],[124,116,106],[84,78,72]];
    const keep=(x,z,y)=>{ const v=nz(x,z)-(y-3)/9+(x<-14&&z<-12?.6:0); return v>.7?1:v>.48?(v-.48)/.22:0; };
    floors(H,BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,[fy(1),fy(2)],keep,cols); floors(H,WX0+.5,WX1-LD-.4,WZ0+.4,WZ1-.5,[fy(1),fy(2)],keep,cols); floors(H,EX0+.5,EX1-.5,EZ0+.4,EZ1-.5,[fy(1)],(x,z,y)=>keep(x,z,y)-.25,cols); }
  // the loggia and front arcades keep most of their arches: stucco smoke-stained, timber gallery gone
  { const F=face('x',WX1); courses(F,WZ0+.05,WZ1-.05,0,fy(1)-.4,{holes:[...archHoles(LA,2.6,1.15),[8,WZ1,2.2,9]],th:.6,cols:SOOT.map(q=>q.map(v=>v*1.35)),mt:m.any}); archRing(F,LA.slice(0,6),2.6,1.15,{q:[120,112,104]}); }
  { const F=face('z',AZ1); courses(F,AX0+.05,AX1-.05,0,AE-.8,{holes:[...archHoles(FA,2.3,1.1),...archHoles([GATE],2.7,1.7),[5.6,AX1,2.0,9]],th:.6,cols:SOOT.map(q=>q.map(v=>v*1.35)),mt:m.any}); archRing(F,[...FA.slice(0,2),GATE],2.3,1.1,{q:[120,112,104]}); }
  // charred roof timbers still spanning the back wing
  { const L=[]; for(let i=0;i<8;i++){ const x=-14+i*3.6+H.J(1),c=(BZ0+BZ1)/2; L.push([bg([x,BE-1.2,BZ0+.4],[x+H.J(.6),BE+BR*.7,c],.13,.13,4),[40,36,32]],[bg([x,BE-1.6,BZ1-.4],[x+H.J(.6),BE+BR*.7,c],.13,.13,4),[40,36,32]]); } mesh(L); }
  // tower: shaft stands, belfry broken open, a corner pier and the bell beam left, bell in the court
  { const cx=(TX0+TX1)/2,cz=(TZ0+TZ1)/2; [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]].forEach(([F,a,b],i)=>rwall(H,F,a,b,prof([[a,TS+[2.2,-1.6,3.0,.6][i]],[(a+b)/2+[.8,-1,0,1][i],TS+[-.8,.6,1.4,-1.2][i]],[b,TS+[.2,2.4,-.6,2.0][i]]]),{lo:[150,140,126],hi:[48,44,40],t:.6,th:.9,ragged:1.6,holes:[[a+1.8,b-1.8,fy(1)+.9,fy(1)+2.8],[a+1.8,b-1.8,fy(3)+.9,fy(3)+2.8]]}));
    const L=[]; bb(L,TX1-1.2,TX1-.1,TS,TB-.4,TZ1-1.2,TZ1-.1,[124,116,108]); L.push([bg([TX0+.6,TS+3.2,cz],[TX1-1.0,TS+2.6,cz-.8],.15,.15,4),[44,40,36]]); mesh(L); trim(face('x',TX1),TZ0+.4,TZ0+3,TS-.05,.5);
    const B=[]; const g=H.group(5.4,1.5,-4.6); g.rotation.set(1.25,0,.55); cage(H,0,-2.2,0,g,.6); }
  heap(H,BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.4,220,{ember:.08}); heap(H,WX0+.5,WX1-LD,WZ0+.5,WZ1-.5,3.0,170,{ember:.08}); heap(H,EX0+.5,EX1-.5,EZ0+.5,EZ1-.5,2.8,170,{ember:.08}); heap(H,-3,5,0,7,.8,25);
  { const C=[[150,142,128],[120,112,102],[86,80,74],[60,56,52],[166,96,66],[142,84,58]]; spill(H,'z',BZ0,BX0,BX1,-1,1.6,110,C,.8); spill(H,'x',BX0,BZ0,WZ1,-1,1.5,120,C,.8); spill(H,'x',EX1,EZ0,EZ1,1,1.4,80,C,1.1); spill(H,'z',EZ1,EX0,EX1,1,1.2,30,C,.8); spill(H,'z',WZ1,WX0,WX1,1,1.3,30,C,.8); }
  { const L=[]; for(let k=0;k<30;k++){ const x=-17+H.R()*36,z=-18+H.R()*10; L.push([at(new THREE.CylinderGeometry(.21,.18,.6,5,1,false,-PI/2,PI),x,.3+H.R()*2,z,H.R()*3,H.R()*3,H.R()*3),[120,64,44]]); } mesh(L,K.clay); }
},

// destroyed 2: low heaps of broken stucco and roof tile on the U of the wings, the tower stump, one arch, the bell
destroyed2(H){
  const {m,face,bb,mesh,shade,pick,broken,rubble,scorch,at,GEO,add,THREE,cy,PI}=H, K=kit(H), {flip,courses,archHoles,archRing,SOOT}=K;
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>scorch(a,b,c,d));
  rubble(BX0,BX1,BZ0,BZ1,2.4,260,{cols:[...SOOT,[150,90,64],[128,74,52],[176,168,152]]}); rubble(WX0,WX1,WZ0,WZ1,2.2,200,{cols:[...SOOT,[150,90,64],[176,168,152]]}); rubble(EX0,EX1,EZ0,EZ1,1.8,170,{cols:[...SOOT,[150,90,64],[176,168,152]]}); rubble(AX0,AX1,AZ0,AZ1,1.2,60);
  [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1]].forEach(([F,a,b],i)=>broken(F,a,b,s=>3.2+Math.sin(s*1.9+i)*1.4,{cols:SOOT,t:.6})); broken(flip(face('x',TX0)),TZ0,TZ1,s=>4.2,{cols:SOOT,t:.6}); broken(flip(face('z',TZ0)),TX0,TX1,s=>3.8,{cols:SOOT,t:.6});
  // one arch of the gateway still standing
  { const F=face('z',AZ1),c=GATE,r=1.7; courses(F,c-r-1.1,c+r+1.1,0,r+3.2,{holes:archHoles([c],2.7,r),th:.6,cols:SOOT.map(q=>q.map(v=>v*1.4)),mt:m.any}); archRing(F,[c],2.7,r,{q:[120,112,104],w:.42}); }
  const g=H.group(5.4,1.5,-4.6); g.rotation.set(1.25,0,.55); cage(H,0,-2.2,0,g,.55);
},

}); }
