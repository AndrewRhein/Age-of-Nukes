// Russian Mission Court Apartments (`ru-flats-mission`), 4 × 4 tiles. Counterpart of buildings/flats-mission.js.
// Same U of three- and two-storey wings round a fountain court, one-storey front arcade with a tall gateway, and a square
// tower at the back of the sunlit side. Russian version: a southern Soviet residence of the 1950s, as on the coast at Sochi.
// White walls, two tiers of arched loggias with rose back walls and white balustrades, clay tile hip roofs over white
// cornices, a columned portico with a star in the pediment, and an open belvedere with a slim gilded spire.
{
// Shared by every state, as in the US file. Units are metres.
const FL=3.4, P0=.4, fy=f=>P0+f*FL;                                     // storey, ground floor level, floor f level
const BX0=-19, BX1=19, BZ0=-19, BZ1=-8, BE=fy(3), BR=2.8;              // back wing: 3 storeys, ridge along x
const WX0=-19, WX1=-8, WZ0=-8, WZ1=19, WE=fy(3), WR=2.8, LD=2.6;        // west wing: 3 storeys, ridge along z, loggia LD deep on the court face
const EX0=10, EX1=19, EZ0=-8, EZ1=19, EE=fy(2)+.8, ER=2.4;               // east wing: 2 storeys, ridge along z, sunlit +X face
const AX0=-8, AX1=10, AZ0=15, AZ1=19, AE=4.6, AR=1.4;                 // front arcade: one storey, open both sides
const TX0=13, TX1=19.4, TZ0=-15, TZ1=-9, TS=17.2, TB=21.8, TR=4.6;       // bell tower: shaft top, belfry top, roof rise
const PV=[1.2,7.8], PVD=1.4, PVH=EE+4.3;                              // entrance pavilion on the east wing: z span, depth out, parapet peak
const FX=1, FZ=3.5;                                                    // fountain
const STUC=[[244,241,232],[236,233,223],[248,246,238],[230,227,216],[240,237,228]], SAND=[[232,214,186],[222,204,176],[238,222,196],[216,198,170]];
const TERRA=[[180,92,58],[166,84,52],[190,104,66],[172,96,62],[158,82,52]], WOOD=[[96,64,42],[86,56,36],[106,72,48]], IRON=[34,32,30], W=[246,242,232], DK=[40,36,32], LT=[255,226,160];
const TILE=[[44,96,150],[226,170,40],[236,232,220],[44,96,150]];
const ROSE=[[214,140,108],[206,131,99],[222,150,118],[198,123,93]], PL=[[150,146,140],[140,136,130],[160,156,149]], DOORB=[[62,112,122],[54,100,112],[72,122,132]], WH=[246,244,236];
const LU=1.7;                                                      // east loggia depth on the upper floor
const EA=[-6.4,-3.4,-.4], EB=[9.2,12,14.8,17.6], RU2=.95;         // arch centres in the east wing, either side of the portico
const PTOP=EE+1.0, SPT=30.2, CT=PTOP-1.75;                                      // portico entablature top, spire tip
const RFS=()=>({ B:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:BE-.4,h:BR+.4,ax:'x',over:.8}, W:{x0:WX0,x1:WX1,z0:BZ0,z1:WZ1,y:WE-.4,h:WR+.4,ax:'z',over:.8}, E:{x0:EX0,x1:EX1,z0:EZ0+.8,z1:EZ1,y:EE-.2,h:ER+.2,ax:'z',over:.4}, T:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TB+.3,h:2.3,over:.6} });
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
  const {m,R,bb,shade,pick,mesh,face,at,GEO,THREE,add,PI,GLASS,WARM,bg,cy}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>{ F.bar(L,a,b,w,d,q); const g=L[L.length-1][0]; F.ax==='x'?g.translate(-d,0,0):g.translate(0,0,-d); }});
  const paint=m.W(0xffffff,{vc:1,amt:.16,gain:1.28}), stuc=m.W(0xffffff,{vc:1,t:'stucco',amt:.25,gain:1.3}), clay=m.W(0xffffff,{vc:1,amt:.12,gain:1.3});
  // stucco: rows of small lapped pieces; holes are [s0,s1,y0,y1]; cut(s,y) can drop a piece (arches)
  const courses=(F,s0,s1,y0,y1,{th=.8,lmin=1.0,lmax=1.5,cols=STUC,holes=[],top=null,d0=.05,d1=.15,mt=stuc,gap=.06,v=.1}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ let x=a-R()*lmin; while(x<b){ let l=lmin+R()*(lmax-lmin); if(top&&top(x+l/2)<d+.3) l=Math.min(l,.5); const p=Math.max(a,x),q=Math.min(b,x+l); x+=l; if(q-p<.12) continue; const up=top?Math.min(d,top((p+q)/2)):d; if(up-c<.1) continue; F.bb(L,p+gap/2,q-gap/2,c+gap/2,up-gap/2,d0,d1+(R()-.5)*.03,shade(pick(cols),v)); } } }
    mesh(L,mt); };
  // arched openings: holes in the stucco follow the arch, a ring of voussoirs frames each one
  const archHoles=(S,yS,r,n=10)=>{ const H2=[]; S.forEach(c=>{ H2.push([c-r,c+r,0,yS]); for(let k=0;k<n;k++){ const y0=yS+k*r/n,y1=yS+(k+1)*r/n,a=Math.sqrt(Math.max(0,r*r-(y0-yS)*(y0-yS))); H2.push([c-a,c+a,y0,y1]); } }); return H2; };
  const archRing=(F,S,yS,r,{d=.3,q=[226,216,196],w=.34}={})=>{ const L=[]; S.forEach(c=>{ const n=11; for(let k=0;k<n;k++){ const a=PI-k/n*PI,b=PI-(k+1)/n*PI; F.bar(L,[c+Math.cos(a)*(r+w/2),yS+Math.sin(a)*(r+w/2)],[c+Math.cos(b)*(r+w/2),yS+Math.sin(b)*(r+w/2)],w,d,shade(q,.12)); } [-1,1].forEach(o=>F.bb(L,c+o*(r+w/2)-w/2,c+o*(r+w/2)+w/2,yS-.25,yS,0,d+.05,shade(q,.1))); }); mesh(L,paint); };
  // casement window: dark wood frame, small panes, tiled sill; arch=1 gives a round head
  const cwin=(F,S,Ys,w=1.2,h=1.9,{warm=.14,arch=0,grille=0,shut=0}={})=>{ const B=[],Q=[],Fr=[],G=[],holes=[]; S.forEach(s=>Ys.forEach(y=>{ const y0=y-h/2,y1=y+h/2,hr=arch?w/2:0; F.bb(B,s-w/2,s+w/2,y0,y1-hr,-.12,.02,[14,16,18]);
      for(let i=0;i<2;i++) for(let j=0;j<3;j++) F.bb(Q,s-w/2+i*w/2+.06,s-w/2+(i+1)*w/2-.06,y0+j*(h-hr)/3+.06,y0+(j+1)*(h-hr)/3-.06,-.06,0,shade(pick(R()<warm?WARM:GLASS),.4));
      if(arch){ for(let k=0;k<4;k++){ const yy=y1-hr+k*hr/4,a=Math.sqrt(Math.max(0,hr*hr-(k*hr/4+hr/8)**2)); F.bb(B,s-a,s+a,yy,yy+hr/4,-.12,.02,[14,16,18]); F.bb(Q,s-a+.06,s+a-.06,yy+.04,yy+hr/4-.04,-.06,0,shade(pick(GLASS),.4)); } }
      F.bb(Fr,s-w/2-.1,s-w/2+.02,y0,y1-hr,-.08,.06,pick(WOOD)); F.bb(Fr,s+w/2-.02,s+w/2+.1,y0,y1-hr,-.08,.06,pick(WOOD)); F.bb(Fr,s-.04,s+.04,y0,y1-hr,-.06,.04,pick(WOOD)); F.bb(Fr,s-w/2-.2,s+w/2+.2,y0-.18,y0,0,.3,[176,92,58]);
      if(grille){ for(let i=1;i<5;i++) F.bb(G,s-w/2+i*w/5-.03,s-w/2+i*w/5+.03,y0,y1-hr,.08,.14,IRON); [y0+.5,y1-hr-.3].forEach(yy=>F.bb(G,s-w/2,s+w/2,yy-.03,yy+.03,.08,.14,IRON)); }
      if(shut) [-1,1].forEach(k=>{ for(let i=0;i<5;i++) F.bb(Fr,s+k*(w/2+.12),s+k*(w/2+.12+w/2),y0+i*(h-hr)/5+.03,y0+(i+1)*(h-hr)/5-.03,.02,.1+(i%2)*.03,shade([70,102,92],.12)); });
      holes.push([s-w/2-.05,s+w/2+.05,y0-.05,y1+.02]); }));
    mesh(B); mesh(Q,m.pane); mesh(Fr,paint); if(G.length) mesh(G,paint); return holes; };
  // wrought-iron balcony on two curled brackets
  const ibal=(F,s,y,w=2.2,d=.9)=>{ const L=[]; F.bb(L,s-w/2,s+w/2,y-.18,y,0,d,[176,92,58]); F.bb(L,s-w/2,s+w/2,y+.95,y+1.02,d-.06,d,IRON); F.bb(L,s-w/2,s+w/2,y+.12,y+.18,d-.06,d,IRON); [-1,1].forEach(k=>F.bb(L,s+k*w/2-.04,s+k*w/2+.04,y,y+1.02,0,d,IRON)); const n=Math.round(w/.16); for(let i=1;i<n;i++) F.bb(L,s-w/2+i*w/n-.02,s-w/2+i*w/n+.02,y,y+.95,d-.05,d-.01,IRON);
    [-1,1].forEach(k=>F.bar(L,[s+k*(w/2-.25),y-.15],[s+k*(w/2-.25)+.001,y-.75],.1,d*.7,IRON)); mesh(L,paint); };
  // barrel tiles: courses of tapered half-round tiles over a dark underlay. O high edge, U along the ridge, D down the slope
  const tiles=(O,U,D,{pitch=.46,course=.62,v=.14,clipT=null,under=1}={})=>{ const o=H.V(...O),u=H.V(...U),d=H.V(...D),lu=u.length(),lv=d.length(),e=u.clone().normalize(),dd=d.clone().normalize(); let n=new THREE.Vector3().crossVectors(dd,e); if(n.y<0) n.negate();
    const X=new THREE.Vector3().crossVectors(dd,n),B=new THREE.Matrix4().makeBasis(X,dd,n),L=[],nc=Math.max(1,Math.round(lu/pitch)),p=lu/nc,rows=Math.max(1,Math.round(lv/course)),c=lv/rows;
    for(let i=0;i<nc;i++){ const q=shade(pick(TERRA),v); for(let j=0;j<rows;j++){ if(clipT&&!clipT((i+.5)*p,(j+.5)*c)) continue; const g=new THREE.CylinderGeometry(.21,.18,c+.1,5,1,false,-PI/2,PI); g.applyMatrix4(B); const P=o.clone().addScaledVector(e,(i+.5)*p).addScaledVector(dd,(j+.5)*c).addScaledVector(n,.04); g.translate(P.x,P.y,P.z); L.push([g,shade(q,.08)]); } }
    mesh(L,clay); if(!under) return; const C=[o,o.clone().add(u),o.clone().add(u).add(d),o.clone().add(d)],Pp=[],Q=(A,B2,C2,D2)=>Pp.push(...A.toArray(),...B2.toArray(),...C2.toArray(),...A.toArray(),...C2.toArray(),...D2.toArray()); Q(...C); Q(C[3],C[2],C[1],C[0]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3)); g.computeVertexNormals(); const s=add(g,m.black); s.position.addScaledVector(n,-.02); };
  // gable roof: dark core prism, barrel tiles, ridge caps, rafter tails under both eaves
  const groof=(x0,x1,z0,z1,y,rise,ax,{ov=.5,eo=.8,tails=[1,1],ends=[1,1]}={})=>{ const L=[],RT=[],w0=(ax==='z'?x1-x0:z1-z0)/2,w=w0+eo,k=rise/w0;
    if(ax==='z'){ const c=(x0+x1)/2; H.extrude([[x0,y],[x1,y],[c,y+rise-.05]],z1-z0,m.black,(z0+z1)/2,H.root,0); [1,-1].forEach(s=>tiles([c,y+rise+.05,z0-ov],[0,0,z1-z0+2*ov],[s*w,-w*k,0])); for(let z=z0-ov+.2;z<z1+ov;z+=.62) L.push([at(new THREE.CylinderGeometry(.27,.27,.66,6,1,false,-PI/2,PI),c,y+rise+.12,z,PI/2,0,0),shade(pick(TERRA),.1)]);
      [x0,x1].forEach((x,i)=>{ if(!tails[i]) return; const s=i?1:-1; for(let z=z0+.3;z<z1;z+=.9) RT.push([at(GEO(eo+.1,.2,.16),x+s*(eo/2),y-.18-.1,z),pick(WOOD)]); }); }
    else { const c=(z0+z1)/2,g=H.extrude([[z0,y],[z1,y],[c,y+rise-.05]],x1-x0,m.black,0,H.root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2; [1,-1].forEach(s=>tiles([x1+ov,y+rise+.05,c],[-(x1-x0+2*ov),0,0],[0,-w*k,s*w])); for(let x=x0-ov+.2;x<x1+ov;x+=.62) L.push([at(new THREE.CylinderGeometry(.27,.27,.66,6,1,false,-PI/2,PI),x,y+rise+.12,c,0,0,-PI/2),shade(pick(TERRA),.1)]);
      [z0,z1].forEach((z,i)=>{ if(!tails[i]) return; const s=i?1:-1; for(let x=x0+.3;x<x1;x+=.9) RT.push([at(GEO(.16,.2,eo+.1),x,y-.28,z+s*(eo/2)),pick(WOOD)]); }); }
    mesh(L,clay); if(RT.length) mesh(RT,paint); };
  // tiled pyramid (tower)
  const tpyr=(cx,cz,r,y,h)=>{ for(let k=0;k<4;k++){ const a=k*PI/2,n=[Math.sin(a),Math.cos(a)],e=[Math.cos(a),-Math.sin(a)]; tiles([cx-e[0]*r,y+h,cz-e[1]*r],[2*r*e[0],0,2*r*e[1]],[n[0]*r,-h,n[1]*r],{clipT:(s,t)=>{ const sl=Math.hypot(h,r); return Math.abs(s-r)<r*(t/sl)+.1; },under:0}); } const c=new THREE.ConeGeometry(r*Math.SQRT2*.98,h,4); c.rotateY(PI/4); add(c,m.black,cx,y+h/2,cz); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.04,s+.04,y+.2,y+.6,0,.3,IRON); F.bb(L,s-.2,s+.2,y-.3,y+.25,.25,.65,IRON); F.bb(Q,s-.15,s+.15,y-.25,y+.18,.3,.6,LT); mesh(L,paint); mesh(Q,m.sign); };
  const pot=(L,G,x,z,s=1)=>{ L.push([at(cy(.45*s,.32*s,.8*s,10),x,.4*s,z),shade([184,96,60],.12)],[at(cy(.5*s,.5*s,.12*s,10),x,.8*s,z),shade([196,108,70],.1)]); for(let i=0;i<9;i++){ const a=i/9*2*PI; G.push([H.bg([x,.8*s,z],[x+Math.cos(a)*.6*s,(1.3+R()*.5)*s,z+Math.sin(a)*.6*s],.09*s,.02,4),shade([92,132,84],.3)]); } };
  // ---- construction and ruin ----
  const CMU=[[170,168,162],[158,156,152],[180,178,172],[150,148,144]], TIM=[[214,184,138],[200,170,124],[222,194,150]], SOOT=[[96,90,84],[78,74,70],[110,104,98],[66,62,58]];
  const blocks=(F,s0,s1,y0,y1,o={})=>courses(F,s0,s1,y0,y1,{th:.4,lmin:.8,lmax:.8,cols:CMU,d0:-.1,d1:.08,gap:.05,v:.1,mt:paint,...o});
  const trusses=(x0,x1,z0,z1,y,rise,ax,{from=0,to=1,sp=1.2}={})=>{ const L=[],len=ax==='z'?z1-z0:x1-x0,n=Math.round(len/sp); for(let i=Math.round(n*from);i<=Math.round(n*to);i++){ const t=(ax==='z'?z0:x0)+len*i/n,P=(u,yy)=>ax==='z'?[u,yy,t]:[t,yy,u],a=ax==='z'?x0:z0,b=ax==='z'?x1:z1,c=(a+b)/2;
      L.push([bg(P(a-.6,y-.25),P(c,y+rise),.11,.11,4),shade(pick(TIM),.1)],[bg(P(b+.6,y-.25),P(c,y+rise),.11,.11,4),shade(pick(TIM),.1)],[bg(P(a,y+.05),P(b,y+.05),.09,.09,4),shade(pick(TIM),.1)],[bg(P(c,y),P(c,y+rise),.07,.07,4),shade(pick(TIM),.1)]); } mesh(L,paint); };
  // timber centering under an arch, the form the voussoirs are laid on
  const centering=(F,S,yS,r)=>{ const L=[]; S.forEach(c=>{ for(let k=0;k<8;k++){ const a=PI-k/8*PI,b=PI-(k+1)/8*PI; F.bar(L,[c+Math.cos(a)*r*.98,yS+Math.sin(a)*r*.98],[c+Math.cos(b)*r*.98,yS+Math.sin(b)*r*.98],.18,.5,pick(TIM)); } [-1,1].forEach(o=>F.bb(L,c+o*(r-.25)-.08,c+o*(r-.25)+.08,0,yS,.1,.4,pick(TIM))); F.bb(L,c-r+.1,c+r-.1,yS-.1,yS+.05,.1,.4,pick(TIM)); }); mesh(L,paint); };
  const tileStack=(x,z,n=4)=>{ const L=[]; for(let i=0;i<n;i++){ const X=x+(i%2)*1.4,Z=z+(i>>1)*1.3; L.push([at(GEO(1.2,.15,1.1),X,.08,Z),[176,140,96]]); for(let k=0;k<4;k++) L.push([at(new THREE.CylinderGeometry(.21,.18,1.0,5,1,false,-PI/2,PI),X-.42+k*.28,.4,Z,PI/2,0,0),shade(pick(TERRA),.1)]); for(let k=0;k<4;k++) L.push([at(GEO(.25,.5,1.0),X-.42+k*.28,.4,Z),shade(pick(TERRA),.1)]); } mesh(L,clay); };
  const cmuPallets=(x,z,n=3)=>{ const L=[]; for(let i=0;i<n;i++){ const X=x+i*1.4; L.push([at(GEO(1.2,.15,1.1),X,.08,z),[176,140,96]]); for(let k=0;k<3;k++) for(let q=0;q<2;q++) L.push([at(GEO(.56,.36,1.0),X-.29+q*.58,.35+k*.38,z),shade(pick(CMU),.1)]); } mesh(L,paint); };
  // ---- Russian parts on top of the US stucco, arch and barrel-tile kit ----
  const C=RU(H), fl=C.flip;
  const aH=(S,y0,yS,r)=>archHoles(S,yS,r).map(([a,b,u,v])=>[a,b,u===0?y0:u,v]);
  // tile hip roof. ax ridge direction, lo..hi walls along it, c centre line, w half width of the walls. plus/minus = how each
  // long side ends at [lo,hi]: 'h' hip, 'v' valley against another wing, 'g' straight. tri = short hip side at [lo,hi]
  const hipt=({ax,lo,hi,c,w,y,h,eo=.8,plus=['h','h'],minus=['h','h'],tri=[1,1]})=>{ const k=h/w,W=w+eo,P=(a,b,yy)=>ax==='z'?[b,yy,a]:[a,yy,b],r0=tri[0]||plus[0]!=='g'?lo+w:lo,r1=tri[1]||plus[1]!=='g'?hi-w:hi,Y=y+h+.05,sl=Math.hypot(W,W*k),V=[],q3=(A,B,D)=>V.push(...A,...B,...D,...A,...D,...B);
    [[1,plus],[-1,minus]].forEach(([s,e])=>{ const a0=e[0]==='h'?r0-W:e[0]==='v'?r0:lo, a1=e[1]==='h'?r1+W:e[1]==='v'?r1:hi; tiles(P(a0,c,Y),ax==='z'?[0,0,a1-a0]:[a1-a0,0,0],P(0,s*W,-W*k),{under:0,clipT:(u,t)=>{ const f=t/sl*W,a=a0+u,lo2=e[0]==='h'?r0-f:e[0]==='v'?r0+f:a0-1,hi2=e[1]==='h'?r1+f:e[1]==='v'?r1-f:a1+1; return a>lo2-(e[0]==='v'?.45:.12)&&a<hi2+(e[1]==='v'?.45:.12); }});
      const A=P(r0,c,Y-.12),B=P(r1,c,Y-.12),D=P(e[1]==='h'?r1+W:e[1]==='v'?r1-W:r1,c+s*W,Y-.12-W*k),E=P(e[0]==='h'?r0-W:e[0]==='v'?r0+W:r0,c+s*W,Y-.12-W*k); q3(A,B,D); q3(A,D,E); });
    [[r0,-1],[r1,1]].forEach(([r,s],i)=>{ if(!tri[i]) return; tiles(P(r,c-W,Y),ax==='z'?[2*W,0,0]:[0,0,2*W],P(s*W,0,-W*k),{under:0,clipT:(u,t)=>Math.abs(u-W)<t/sl*W+.12}); q3(P(r,c,Y-.12),P(r+s*W,c-W,Y-.12-W*k),P(r+s*W,c+W,Y-.12-W*k)); });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(V,3)); g.computeVertexNormals(); add(g,m.black);
    const L=[],cap=(A,B)=>{ const n=Math.max(1,Math.round(Math.hypot(...A.map((v,i)=>v-B[i]))/.7)); for(let i=0;i<n;i++) L.push([bg(A.map((v,j)=>v+(B[j]-v)*i/n),A.map((v,j)=>v+(B[j]-v)*(i+.96)/n),.25,.21,6),shade(pick(TERRA),.12)]); }; cap(P(r0,c,Y+.06),P(r1,c,Y+.06)); [[r0,-1,0],[r1,1,1]].forEach(([r,s,i])=>[[1,plus],[-1,minus]].forEach(([d,e])=>{ if(e[i]==='h') cap(P(r,c,Y+.06),P(r+s*W,c+d*W,Y+.06-W*k)); })); mesh(L,clay); };
  const cor=(F,s0,s1,y,o={})=>C.cornice(F,s0,s1,y,{h:.62,d:.6,bs:.95,q:WH,...o});
  // white arcade tier: arches from floor y0 springing at yS, slim pilasters on the piers, a balustrade in every arch
  const tier=(F,s0,s1,y0,y1,S,yS,r,{bal=1,back=.45}={})=>{ courses(F,s0+.03,s1-.03,y0,y1,{holes:aH(S,y0,yS,r),th:.62,cols:STUC}); archRing(F,S,yS,r,{q:WH,w:.22,d:.24}); const L=[],E=[s0,...S.flatMap(c=>[c-r,c+r]),s1]; for(let i=0;i<E.length;i+=2){ F.bb(L,E[i]+.02,E[i+1]-.02,y0,y1,-back,-.02,shade(STUC[1],.05)); const c=(E[i]+E[i+1])/2; if(E[i+1]-E[i]>.5) { for(let k=0;k<3;k++) F.bb(L,c-.2,c+.2,y0+.05+(yS-y0)*k/3,y0+(yS-y0)*(k+1)/3-.02,.1,.26,shade(WH,.06)); F.bb(L,c-.3,c+.3,yS-.12,yS+.08,.1,.34,WH); } } F.bb(L,s0,s1,yS+r+.02,y1,-back,-.02,shade(STUC[1],.05)); mesh(L,paint); if(bal) S.forEach(c=>C.balustrade(F,c-r-.12,c+r+.12,y0+.02,{h:.92,step:9,d:.1,q:WH})); };
  // rose back wall of a loggia with glazed doors in blue-green frames
  const rosewall=(F,s0,s1,y0,y1,S,h=2.35)=>{ const D=[],G=[]; S.forEach(z=>{ F.bb(D,z-.72,z+.72,y0,y0+h,0,.1,pick(DOORB)); F.bb(D,z-.6,z+.6,y0+.12,y0+h-.12,.08,.13,[16,20,22]); for(let i=0;i<2;i++) for(let j=0;j<3;j++) F.bb(G,z-.56+i*.58,z-.02+i*.58,y0+.16+j*(h-.3)/3,y0+.1+(j+1)*(h-.3)/3,.13,.17,shade(pick(R()<.16?WARM:GLASS),.35)); }); mesh(D,paint); mesh(G,m.pane); courses(F,s0,s1,y0,y1,{cols:ROSE,th:.8,holes:S.map(z=>[z-.74,z+.74,y0,y0+h+.02])}); };
  const plinth=(F,s0,s1,holes=[])=>courses(F,s0,s1,.04,P0+.7,{th:.36,lmin:.8,lmax:1.3,cols:PL,d1:.22,mt:paint,holes,v:.12});
  const wins=(F,S,Ys,w=1.25,h=1.8,o={})=>{ const P=C.grid(S,Ys); C.windows(F,P,w,h,{style:'class',k:.62,q:WH,nx:2,...o}); return C.holes(P,w,h); };
  const vases=(P,k=1)=>{ const L=[],G=[]; P.forEach(([x,z,y=0])=>{ L.push([at(GEO(.8*k,.5*k,.8*k),x,y+.25*k,z),shade(PL[0],.08)],[at(cy(.16*k,.26*k,.4*k,8),x,y+.68*k,z),WH],[at(cy(.56*k,.2*k,.6*k,10),x,y+1.1*k,z),shade(WH,.05)],[at(cy(.62*k,.62*k,.1*k,10),x,y+1.42*k,z),WH]); for(let i=0;i<8;i++){ const a=i/8*2*PI; G.push([bg([x,y+1.4*k,z],[x+Math.cos(a)*.55*k,y+(1.9+R()*.4)*k,z+Math.sin(a)*.55*k],.1*k,.02,4),shade(R()<.4?[206,84,84]:[88,138,78],.25)]); } }); mesh(L,paint); mesh(G,m.leaf); };
  const cypress=(x,z,h=5.4)=>{ const G=[]; G.push([at(cy(.12,.14,.9,6),x,.6,z),[92,70,50]]); for(let i=0;i<58;i++){ const t=i/58,r=.62*Math.sin(PI*Math.min(1,t*.86+.16))*(1-t*.35),a=i*2.4,s=.5-.18*t; G.push([at(GEO(s,s*1.5,s),x+Math.cos(a)*r*.7,.9+t*h*.92,z+Math.sin(a)*r*.7,R()*.4,R()*3,R()*.4),shade([44,86,50],.45)]); } mesh(G,m.leaf); };
  return {C,fl,aH,hipt,cor,tier,rosewall,plinth,wins,vases,cypress,CMU,TIM,SOOT,blocks,trusses,centering,tileStack,cmuPallets,flip,paint,stuc,clay,courses,archHoles,archRing,cwin,ibal,tiles,groof,tpyr,lamp,pot};
};
// window columns
const BKZ=[-16,-12.4,-8.8,-5.2,-1.6,2,5.6,9.2,12.8,16.4], WBK=[-5.5,-2,1.5,5,8.5,12,15.5], EXW=[-6,-3,10.5,13.5,16.5], WGZ=[-16.5,-10.5];
const LA=[-6.2,-3.1,0,3.1,6.2,9.3,12.4,15.5];                              // west loggia arch centres (z)
const FA=[-6.2,-3.1,4.4,7.5], GATE=1.0;                                    // front arcade arches (x) and the gateway centre

// the finished building; o.s3 draws construction stage 3 (west roof bare rafters, spire a frame, court unfinished)
function drawAll(H,o){
  const {m,face,block,bb,shade,pick,mesh,trim,add,cy,at,GEO,PI,THREE,bg}=H, K=kit(H), {C,fl,aH,hipt,cor,tier,rosewall,plinth,wins,vases,cypress,paint,clay,courses,archHoles,archRing,groof,lamp}=K, RF=RFS(), s3=o.s3;
  const Y3=[0,1,2].map(f=>fy(f)+1.75);

  // ---------- back wing: three storeys, tall windows to the court and the back ----------
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab);
  { const F=face('z',BZ1), B=fl(face('z',BZ0)), X=fl(face('x',BX0)), E2=face('x',BX1);
    const hc=wins(F,[-5.4,-2.2,1,4.2,7.4],Y3,1.35,1.9,{shut:[74,124,132]}); courses(F,WX1,EX0,P0+.7,BE-.5,{holes:hc}); plinth(F,WX1,EX0); [1,2].forEach(f=>{ const L=[]; F.bb(L,-.6,2.6,fy(f)-.05,fy(f)+.15,0,1.1,WH); [-.3,2.3].forEach(s=>F.bb(L,s-.12,s+.12,fy(f)-.5,fy(f)-.05,0,.8,WH)); mesh(L,paint); C.balustrade(F,-.55,2.55,fy(f)+.15,{h:.9,step:9,d:1.05,q:WH}); });
    const hb=wins(B,C.spread(BX0,BX1,9),Y3,1.35,1.9); courses(B,BX0+.05,BX1-.05,P0+.7,BE-.5,{holes:hb}); plinth(B,BX0,BX1); const hx=wins(X,[-16,-11],Y3); courses(X,BZ0+.05,BZ1,P0+.7,BE-.5,{holes:hx}); plinth(X,BZ0,BZ1);
    courses(F,EX0,BX1-.05,EE-.3,BE-.5,{}); const he=wins(E2,[-17],Y3,1.2,1.9); courses(E2,BZ0+.05,BZ1-.05,P0+.7,BE-.5,{holes:[...he,[TZ0,TZ1,0,99]]}); plinth(E2,BZ0,TZ0); plinth(E2,TZ1,BZ1);
    cor(F,WX1,TX0-.1,BE-.1); cor(B,BX0,BX1,BE-.1,{e0:1,e1:1}); cor(E2,BZ0,TZ0,BE-.1); cor(E2,TZ1,BZ1,BE-.1); C.quoins(BX1,BZ0,P0+.7,BE-.8,1,-1,{q:WH,h:.8,l:.9}); C.quoins(BX0,BZ0,P0+.7,BE-.8,-1,-1,{q:WH,h:.8,l:.9});
    hipt({ax:'x',lo:BX0,hi:BX1,c:(BZ0+BZ1)/2,w:5.5,y:BE,h:BR,plus:['v','h'],minus:['h','h'],tri:[0,1]}); }

  // ---------- west wing: two tiers of arched loggias to the court, hipped end to the front ----------
  { const cx=(WX0+WX1)/2; block(WX0,WX1-LD,WZ0,WZ1,0,WE,m.slab); block(WX1-LD,WX1,WZ0,WZ1,fy(2)-.3,WE,m.slab); H.bx(WX1-LD,WX1-.05,fy(1)-.14,fy(1)+.02,WZ0,WZ1,m.slab);
    const F=face('x',WX1), G=face('x',WX1-LD), yS=2.55, r=1.12; tier(F,WZ0,WZ1,0,fy(1)-.12,LA,yS,r,{bal:0}); tier(F,WZ0,WZ1,fy(1)+.1,fy(2)-.2,LA,fy(1)+1.85,RU2);
    rosewall(G,WZ0+.05,WZ1-.05,.12,fy(1)-.15,LA); rosewall(G,WZ0+.05,WZ1-.05,fy(1)+.03,fy(2)-.3,LA);
    { const L=[]; for(let i=0;i<9;i++) for(const y of [fy(1)-.18]) { const a=WZ0+(WZ1-WZ0)*i/9,b=WZ0+(WZ1-WZ0)*(i+1)/9; F.bb(L,a+.02,b-.02,y,y+.26,-.1,.36,shade(WH,.05)); F.bb(L,a+.02,b-.02,fy(2)-.24,fy(2)-.02,-.1,.34,shade(WH,.05)); } for(let i=0;i<27;i++) bb(L,WX1-LD+.05,WX1-.05,0,.12,WZ0+i+.04,WZ0+i+.96,shade(i%2?[206,196,178]:[190,150,124],.1)); mesh(L,paint); }
    const hu=wins(F,LA,[fy(2)+1.65],1.15,1.75,{shut:[74,124,132]}); courses(F,WZ0+.05,WZ1-.05,fy(2)-.02,WE-.5,{holes:hu}); cor(F,WZ0,WZ1,WE-.1,{e1:1});
    // front end: windows either side of two white balconies, the loggias open through an arch
    const Z=face('z',WZ1), hz=wins(Z,[-16.9,-13.9],Y3,1.25,1.85), lc=WX1-LD/2; courses(Z,WX0+.05,WX1-LD,P0+.7,WE-.5,{holes:hz}); plinth(Z,WX0,WX1-LD); courses(Z,WX1-LD,WX1-.03,0,WE-.5,{th:.62,holes:[...aH([lc],0,2.45,.85),...aH([lc],fy(1)+.1,fy(1)+1.85,.8)]}); archRing(Z,[lc],2.45,.85,{q:WH,w:.22,d:.24}); archRing(Z,[lc],fy(1)+1.85,.8,{q:WH,w:.22,d:.24}); C.balustrade(Z,lc-.9,lc+.9,fy(1)+.1,{h:.92,step:9,d:.1,q:WH});
    [1,2].forEach(f=>{ const L=[]; Z.bb(L,-15.7,-12.1,fy(f)-.05,fy(f)+.15,0,1.1,WH); [-15.4,-12.4].forEach(s=>Z.bb(L,s-.12,s+.12,fy(f)-.5,fy(f)-.05,0,.8,WH)); mesh(L,paint); C.balustrade(Z,-15.6,-12.2,fy(f)+.15,{h:.9,step:9,d:1.05,q:WH}); }); cor(Z,WX0,WX1,WE-.1,{e0:1});
    C.quoins(WX0,WZ1,P0+.7,WE-.8,-1,1,{q:WH,h:.8,l:.9});
    const B=fl(face('x',WX0)), hb=wins(B,WBK,Y3,1.3,1.85); courses(B,WZ0,WZ1-.05,P0+.7,WE-.5,{holes:hb}); plinth(B,WZ0,WZ1); cor(B,BZ0,WZ1,WE-.1);
    if(!s3) hipt({ax:'z',lo:BZ0,hi:WZ1,c:cx,w:5.5,y:WE,h:WR,plus:['v','h'],minus:['h','h'],tri:[0,1]}); else C.roofframe({...RF.W,part:0});
    trim(Z,WX0+.1,WX1-.1,WE-.98,.24); trim(F,WZ0,WZ1-.1,WE-.98,.24); }

  // ---------- east wing: arched windows below, open arched loggia above, to the sun ----------
  { block(EX0,EX1,EZ0,EZ1,0,fy(1),m.slab); block(EX0,EX1-LU,EZ0,EZ1,fy(1),EE,m.slab); block(EX1-LU,EX1,EZ0,EZ1,EE-.35,EE,m.slab); const F=face('x',EX1), G=face('x',EX1-LU), AW=[...EA,...EB];
    const P=AW.map(z=>[z,P0+.75]); C.archwins(F,P,1.5,2.3,{cols:STUC,ring:[WH,STUC[1]],rw:.26,q:WH,nx:2}); courses(F,EZ0+.03,EZ1-.03,P0+.7,fy(1)-.1,{th:.6,holes:[...C.archholes(P,1.5,2.3),[PV[0],PV[1],0,99]]}); plinth(F,EZ0,PV[0]); plinth(F,PV[1],EZ1);
    [[EZ0,PV[0],EA],[PV[1],EZ1,EB]].forEach(([a,b,S])=>{ tier(F,a,b,fy(1)+.12,EE-.35,S,fy(1)+2.35,RU2); rosewall(G,a+.02,b-.02,fy(1)+.02,EE-.35,S,2.3); const L=[],n=Math.round((b-a)/3); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,fy(1)-.12,fy(1)+.14,-.1,.38,shade(WH,.05)); mesh(L,paint); cor(F,a,b,EE+.02,{d:.42,h:.5,...(b===EZ1?{e1:1}:{})}); trim(F,a+.1,b-.1,EE-.72,.24); });
    // ---- portico: steps, four columns, entablature, pediment with a star, tile roof behind ----
    { const c=(PV[0]+PV[1])/2, X=EX1+PVD, L=[]; const dh=[c-1.1,c+1.1,0,2.95]; C.windows(F,[[c,fy(1)+1.75]],1.9,2.3,{style:'plain',nx:3,k:.7,q:WH}); courses(F,PV[0],PV[1],0,EE+.3,{cols:ROSE,holes:[dh,...C.holes([[c,fy(1)+1.75]],1.9,2.3)]}); C.doors(F,c,1.9,2.6,{y0:.34,q:DOORB[1]});
      for(let i=0;i<3;i++) for(let k=0;k<4;k++) bb(L,EX1-.1,X+.75-i*.35,.0+i*.12,.115+i*.12,PV[0]+(PV[1]-PV[0])*k/4+.02,PV[0]+(PV[1]-PV[0])*(k+1)/4-.02,shade([186,182,172],.08));
      const cs=[PV[0]+.45,c-1.45,c+1.45,PV[1]-.45]; cs.forEach(z=>{ const x=X-.42; bb(L,x-.42,x+.42,.34,.75,z-.42,z+.42,WH); const sh=(CT-1.2)/5; for(let k=0;k<5;k++) L.push([at(cy(.3-.012*k,.312-.012*k,sh-.01,12),x,.75+(k+.5)*sh,z),shade(WH,.05)]); bb(L,x-.44,x+.44,CT-.25,CT,z-.44,z+.44,WH); L.push([at(cy(.42,.3,.25,12),x,CT-.36,z),WH]); }); bb(L,EX1,X-.1,fy(1)-.12,fy(1)+.08,PV[0]+.1,PV[1]-.1,WH); mesh(L,paint);
      const Q=face('x',X); block(EX1-.4,X-.05,PV[0],PV[1],CT,PTOP,m.slab); courses(Q,PV[0],PV[1],CT,PTOP-.5,{th:.5}); [PV[0],PV[1]].forEach(z=>{ const S0=face('z',z),S=z<c?fl(S0):S0; courses(S,EX1-.4,X,CT,PTOP-.45,{th:.5}); }); C.balustrade(face('x',X-.1),cs[0]+.3,cs[1]-.3,fy(1)+.08,{h:.9,step:9,q:WH}); C.balustrade(face('x',X-.1),cs[1]+.3,cs[2]-.3,fy(1)+.08,{h:.9,step:9,q:WH}); C.balustrade(face('x',X-.1),cs[2]+.3,cs[3]-.3,fy(1)+.08,{h:.9,step:9,q:WH});
      cor(Q,PV[0],PV[1],PTOP,{h:.5,d:.42,e0:1,e1:1}); trim(Q,PV[0]+.1,PV[1]-.1,PTOP-.82,.2); C.pediment(Q,PV[0]-.2,PV[1]+.2,PTOP,2.35,{d:.5,q:WH,cols:ROSE,star:.72}); groof(EX1-4.6,X-.45,PV[0]+.1,PV[1]-.1,PTOP,2.3,'x',{ov:.1,eo:.45,tails:[0,0]}); lamp(F,c-1.75,2.5); lamp(F,c+1.75,2.5); }
    const Z=face('z',EZ1), hz=wins(Z,[12.1,15.3],[fy(0)+1.75,fy(1)+1.7],1.25,1.8); courses(Z,EX0+.05,EX1-LU,P0+.7,EE-.5,{holes:hz}); plinth(Z,EX0,EX1); const ec=EX1-LU/2; courses(Z,EX1-LU,EX1-.03,P0+.7,EE-.5,{th:.62,holes:aH([ec],fy(1)+.12,fy(1)+2.4,.55)}); C.balustrade(Z,ec-.6,ec+.6,fy(1)+.12,{h:.92,step:9,d:.1,q:WH}); cor(Z,EX0,EX1,EE+.02,{d:.42,h:.5}); trim(Z,EX0+.1,EX1-.1,EE-.72,.24); C.quoins(EX1,EZ1,P0+.7,fy(1)-.2,1,1,{q:WH,h:.8,l:.8});
    const I=fl(face('x',EX0)), hi=wins(I,[-5,-1.6,1.8,5.2,8.6,12],[fy(0)+1.75,fy(1)+1.7],1.25,1.8); courses(I,EZ0,AZ0,P0+.7,EE-.5,{holes:hi}); plinth(I,EZ0,AZ0); cor(I,EZ0,EZ1,EE+.02,{d:.42,h:.5});
    hipt({ax:'z',lo:EZ0,hi:EZ1,c:(EX0+EX1)/2,w:4.5,y:EE,h:ER,eo:.4,plus:['g','h'],minus:['g','h'],tri:[0,1]}); }

  // ---------- front arcade: one storey open both ways, flat terrace with balustrade, raised gateway with the name ----------
  { const F=face('z',AZ1), B=fl(face('z',AZ0)), yS=2.3,r=1.1, gY=2.7,gR=1.45, L=[]; block(AX0,AX1,AZ0+.4,AZ1-.4,3.75,AE,m.slab);
    [F,B].forEach(S=>{ courses(S,AX0+.03,AX1-.03,0,AE-.45,{holes:[...archHoles(FA,yS,r),...archHoles([GATE],gY,gR)],th:.6}); archRing(S,FA,yS,r,{q:WH,w:.22,d:.24}); archRing(S,[GATE],gY,gR,{q:WH,w:.34}); cor(S,AX0,AX1,AE+.05,{h:.5,d:.5}); [-1,1].forEach(k=>{ const a=k<0?AX0+.1:GATE+2.3,b=k<0?GATE-2.3:AX1-.1; C.balustrade(S,a,b,AE+.1,{h:.95,step:3.2,d:-.05,q:WH}); }); });
    [AX0+.5,...FA.map(x=>x-r-.4),...FA.map(x=>x+r+.4),GATE-gR-.45,GATE+gR+.45,AX1-.5].forEach(x=>bb(L,x-.3,x+.3,0,3.8,AZ0+.1,AZ1-.1,shade(STUC[0],.06))); for(let i=0;i<Math.round(AX1-AX0);i++) for(let j=0;j<3;j++){ bb(L,AX0+i+.04,AX0+i+.96,0,.1,AZ0+.1+j*1.27,AZ0+1.34+j*1.27,shade((i+j)%2?[206,196,178]:[190,150,124],.1)); bb(L,AX0+i+.03,AX0+i+.97,AE,AE+.1,AZ0+.1+j*1.27,AZ0+1.34+j*1.27,shade([186,160,140],.14)); } mesh(L,paint);
    // attic over the gate
    { const a=GATE-2.5,b=GATE+2.5,y1=AE+2.0; block(a,b,AZ0+.2,AZ1-.2,AE,y1,m.slab); [F,B].forEach((S,i)=>{ courses(S,a,b,AE+.05,y1-.3,{th:.55}); cor(S,a,b,y1+.05,{h:.42,d:.4,e0:1,e1:1,brackets:0}); if(i===0){ const T=[]; C.letters(T,S,GATE,AE+.9,'ЧАЙКА',.86,[150,46,38]); mesh(T,m.sign); } }); [[a,-1],[b,1]].forEach(([x,s])=>courses(s<0?fl(face('x',x)):face('x',x),AZ0+.05,AZ1-.05,AE+.05,y1-.3,{th:.55})); H.bx(a-.2,b+.2,y1,y1+.12,AZ0,AZ1,m.deck); if(!s3) vases([[a+.7,AZ1-.7,y1+.1],[b-.7,AZ1-.7,y1+.1]],.8); }
    trim(F,AX0+.1,GATE-gR-.7,AE-.72,.2); trim(F,GATE+gR+.7,AX1-.1,AE-.72,.2); if(!s3){ lamp(F,GATE-2.1,3.0); lamp(F,GATE+2.1,3.0); }
    { const G=[]; [-1,1].forEach(k=>{ const x0=GATE+k*gR,x1=GATE+k*(gR-1.25); bb(G,Math.min(x0,x1),Math.max(x0,x1),2.3,2.42,AZ0+.6,AZ0+.68,IRON); for(let i=0;i<6;i++){ const x=x0+(x1-x0)*i/5; bb(G,x-.03,x+.03,.05,2.6,AZ0+.58,AZ0+.68,IRON); } }); mesh(G,paint); } }

  // ---------- tower: white shaft with corner pilasters and arched windows, open belvedere, low tile roof, gilded spire ----------
  { const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2, hx=(TX1-TX0)/2, hz=(TZ1-TZ0)/2; block(TX0,TX1,TZ0,TZ1,0,TS,m.slab);
    [[face('x',TX1),cz,hz,0],[face('z',TZ1),cx,hx,1],[fl(face('x',TX0)),cz,hz,2],[fl(face('z',TZ0)),cx,hx,3]].forEach(([F,c,h,i])=>{ const lo=i===0?P0+.7:BE+.2, P=i===0?[[c,1.6],[c,5.4],[c,9.2],[c,13]]:[[c,13]]; C.archwins(F,P,1.5,2.7,{cols:STUC,ring:[WH,STUC[1]],rw:.28,q:WH,nx:2}); courses(F,c-h+.03,c+h-.03,lo,TS-.6,{holes:C.archholes(P,1.5,2.7),th:.85}); if(i===0) plinth(F,c-h,c+h);
      const L=[]; [-1,1].forEach(s=>{ const p=c+s*(h-.45),n=Math.round((TS-1-lo)/1.6); for(let k=0;k<n;k++) F.bb(L,p-.42,p+.42,lo+(TS-.8-lo)*k/n+.02,lo+(TS-.8-lo)*(k+1)/n-.02,.08,.3,shade(WH,.06)); }); if(i===0) [4.75,8.55,12.35].forEach(y=>F.bb(L,c-h,c+h,y,y+.26,0,.34,WH)); mesh(L,paint); cor(F,c-h,c+h,TS+.1,{h:.8,d:.62,e0:1,e1:1}); trim(F,c-h+.05,c+h-.05,TS-1.0,.32);
      // belvedere: three slim arches a side on white columns, balustrade between them
      const y0=TS+.15,w=(h-.55)*2/3,S=[-1,0,1].map(k=>c+k*w),r=w/2-.2,yS=TB-.55-r; const F2=(F.sg||1)<0?fl(face(F.ax,F.p+.5)):face(F.ax,F.p-.5); tier(F2,c-h+.5,c+h-.5,y0,TB,S,yS,r,{back:.4}); });
    { const L=[]; bb(L,TX0,TX1,TS+.05,TS+.16,TZ0,TZ1,[190,166,146]); bb(L,TX0+.5,TX1-.5,TB-.25,TB,TZ0+.5,TZ1-.5,[206,190,166]); mesh(L,paint); [[face('x',TX1-.5),TZ0+.5,TZ1-.5],[face('z',TZ1-.5),TX0+.5,TX1-.5],[fl(face('x',TX0+.5)),TZ0+.5,TZ1-.5],[fl(face('z',TZ0+.5)),TX0+.5,TX1-.5]].forEach(([F,a,b])=>cor(F,a,b,TB+.35,{h:.5,d:.7,e0:1,e1:1})); }
    if(s3){ C.roofframe({...RF.T}); C.spire(cx,cz,TB+2.2,SPT-1.4,{r:.5,part:'frame'}); H.scaffold(face('x',TX1),TZ0-.2,TZ1+.2,TS-1,.5); }
    else { K.tpyr(cx,cz,hx+.55,TB+.4,2.3); const L=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b])=>{ for(let i=0;i<6;i++){ const t=i/6,u=(i+.96)/6,q=hx+.55,P=t=>[cx+a*q*t,TB+.5+2.3*(1-t),cz+b*q*t]; L.push([bg(P(t),P(u),.22,.2,6),shade(pick(TERRA),.12)]); } }); mesh(L,clay); block(cx-.85,cx+.85,cz-.85,cz+.85,TB+1.6,TB+2.7,m.white); C.spire(cx,cz,TB+2.6,SPT,{r:.5,rs:.95}); } }

  // ---------- white chimneys with hoods ----------
  if(!s3) [[-10,-15.6,BE+1.9],[6,-15.4,BE+1.9],[-16,9,WE+1.6]].forEach(([x,z,y])=>{ const L=[]; for(let k=0;k<3;k++) L.push([at(GEO(1.1,.74,.9),x,y-.5+k*.76,z),shade(STUC[k%2],.05)]); L.push([at(GEO(1.35,.18,1.15),x,y+1.5,z),WH],[at(GEO(.85,.35,.65),x,y+1.75,z),[34,32,30]],[at(GEO(1.3,.12,1.1),x,y+1.98,z),[128,70,50]]); mesh(L,paint); });

  // ---------- court: fountain with a white vase, paths, beds, cypresses ----------
  { const L=[],G=[],Wt=[]; // fountain: octagonal basin with blue and yellow tile band, two tiers
    L.push([at(cy(2.6,2.7,.75,8),FX,.38,FZ,0,PI/8,0),shade(STUC[0],.05)]); for(let k=0;k<24;k++){ const a=(k+.5)/24*2*PI; L.push([at(GEO(.66,.14,.5),FX+Math.sin(a)*2.5,.82,FZ+Math.cos(a)*2.5,0,a,0),shade([196,108,70],.14)]); } for(let k=0;k<16;k++){ const a=k/16*2*PI; L.push([at(GEO(.9,.28,.06),FX+Math.cos(a)*2.66,.45,FZ+Math.sin(a)*2.66,0,-a+PI/2,0),TILE[k%3]]); }
    if(o.s3){ L.push([at(cy(.32,.32,.9,8),FX,.45,FZ),[160,158,152]],[at(GEO(1.4,.15,1.4),-4.5,.08,6),[176,140,96]]); mesh(L,paint); return; }
    Wt.push([at(cy(2.3,2.3,.1,16),FX,.72,FZ),[70,150,170]]); L.push([at(cy(.28,.36,1.7,10),FX,1.3,FZ),shade(STUC[0],.05)],[at(cy(1.2,.5,.4,12),FX,2.2,FZ),[226,218,200]],[at(cy(.16,.2,.8,8),FX,2.75,FZ),[226,218,200]],[at(cy(.55,.25,.24,10),FX,3.2,FZ),[226,218,200]]); Wt.push([at(cy(1.05,1.05,.06,12),FX,2.38,FZ),[90,170,186]]);
    // paths in a cross, beds in the quarters
    for(let x=AX0+.5;x<AX1-.3;x+=1.0) if(Math.abs(x-FX)>2.9) bb(L,x,x+.92,0,.07,FZ-.8,FZ+.8,shade([206,178,150],.14)); for(let z=BZ1+.3;z<AZ0-.2;z+=1.0) if(Math.abs(z-FZ)>2.9) bb(L,FX-.8,FX+.8,0,.07,z,z+.92,shade([206,178,150],.14));
    [[-5.5,-3,-5,1.5],[4,7.5,-5,1.5],[-5.5,-3,6,12.5],[4,7.5,6,12.5]].forEach(([a,b,c,d])=>{ bb(L,a-.15,b+.15,0,.35,c-.15,d+.15,[206,196,176]); bb(L,a,b,.3,.38,c,d,[96,72,50]); for(let i=0;i<9;i++){ const x=a+.4+H.R()*(b-a-.8),z=c+.4+H.R()*(d-c-.8); for(let k=0;k<7;k++){ const t=k/7*2*PI; G.push([bg([x,.38,z],[x+Math.cos(t)*.5,.9+H.R()*.4,z+Math.sin(t)*.5],.09,.02,4),shade(H.R()<.5?[96,138,96]:[70,120,60],.35)]); } } });
    
    mesh(L,paint); mesh(G,m.leaf); mesh(Wt,m.pane); }
  if(s3) return;
  [[-4.2,-3.4],[5.8,-3.4],[-4.2,10.9],[5.8,10.9]].forEach(([x,z],i)=>cypress(x,z,i<2?6.2:5.4));
  vases([[EX1+1.75,PV[0]-.75],[EX1+1.75,PV[1]+.75],[WX1+.8,-6.9],[EX0-.9,13.4]],1);
}

registerBuilding({ id:'ru-flats-mission', name:'Russian Mission Court Apartments', role:'Courtyard flats round a fountain, with a belvedere tower · 4 × 4 tiles', dist:102, ty:9, seed:104,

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
// 2: block walls to the eaves with openings, hip rafters on the back wing and half the east wing, arches on their centering, tower shaft at belvedere height
build2(H){
  const {m,block,face,skin,CONC,siteboard,scaffold,bb,mesh,shade,pick,PI}=H, K=kit(H), {flip,blocks,trusses,centering,archRing,archHoles,tileStack,cmuPallets,TIM}=K, conc={tw:2.3,th:.4,cols:CONC,mt:m.any};
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,P0,m.slab));
  const deck=(x0,x1,z0,z1,y)=>{ const L=[],nx=Math.round((x1-x0)/2.4),nz=Math.round((z1-z0)/1.2); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,y,y+.12,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([200,172,122],.14)); mesh(L,K.paint); };
  const WIN=(S,ys,w=1.2,h=1.9)=>S.flatMap(s=>ys.map(y=>[s-w/2,s+w/2,y-h/2,y+h/2]));
  // back wing to the eaves, trusses on it
  block(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,P0,BE-.6,m.black); deck(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BE-.6); blocks(face('z',BZ1),BX0,BX1,P0,BE,{holes:WIN([-4.6,-1.4,1.8,5.0,8.2],[0,1,2].map(f=>fy(f)+1.7))}); blocks(flip(face('z',BZ0)),BX0,BX1,P0,BE,{holes:WIN(BKZ,[0,1,2].map(f=>fy(f)+1.7))}); blocks(face('x',BX1),BZ0,BZ1,P0,BE); blocks(flip(face('x',BX0)),BZ0,BZ1,P0,BE);
  const {C}=K; C.roofframe({...RFS().B,part:0});
  blocks(face('x',WX1-LD),WZ0,WZ1,fy(1),fy(2)-.3,{holes:LA.map(z=>[z-.72,z+.72,fy(1),fy(1)+2.4])});
  // west wing: walls to the second floor, joists over the loggia, arcade arches on centering
  block(WX0+.3,WX1-LD,WZ0,WZ1-.3,P0,fy(2)-.3,m.black); deck(WX0+.3,WX1-LD,WZ0,WZ1-.3,fy(2)-.3); blocks(flip(face('x',WX0)),WZ0,WZ1,P0,fy(2),{holes:WIN(WBK,[0,1].map(f=>fy(f)+1.7))}); blocks(face('z',WZ1),WX0,WX1-LD,P0,fy(2),{holes:WIN(WGZ,[0,1].map(f=>fy(f)+1.7))});
  { const F=face('x',WX1); blocks(F,WZ0,WZ1,P0,fy(1),{holes:archHoles(LA,2.6,1.15)}); centering(F,LA,2.6,1.15); const L=[]; for(let z=WZ0+.3;z<WZ1;z+=.6) bb(L,WX0+.3,WX1,fy(1)-.3,fy(1),z-.08,z+.08,shade(pick(TIM),.1)); for(let z=WZ0+.3;z<WZ1;z+=.6) bb(L,WX0+.3,WX1-LD,fy(2)-.3,fy(2),z-.08,z+.08,shade(pick(TIM),.1)); mesh(L,K.paint); }
  // east wing walls, scaffold up the sunlit face; front arcade arches on centering
  block(EX0+.3,EX1-.3,EZ0,EZ1-.3,P0,EE-.5,m.black); deck(EX0+.3,EX1-.3,EZ0,EZ1-.3,EE-.5); { const F=face('x',EX1); blocks(F,EZ0,EZ1,P0,EE,{holes:[...WIN(EXW,[fy(0)+1.6],1.3,2.3),...WIN(EXW,[fy(1)+1.7],1.1,2.3),[PV[0]+1.8,PV[1]-1.8,P0,2.6]]}); scaffold(F,EZ0+.4,EZ1-.4,EE-1,.4); }
  blocks(face('z',EZ1),EX0,EX1,P0,EE,{holes:WIN([12.2,16.8],[fy(0)+1.6,fy(1)+1.7])}); C.roofframe({...RFS().E,part:0});
  { const F=face('z',AZ1); blocks(F,AX0,AX1,P0,AE,{holes:[...archHoles(FA,2.3,1.1),...archHoles([GATE],2.7,1.7)]}); centering(F,FA,2.3,1.1); centering(F,[GATE],2.7,1.7); }
  // tower shaft at belfry height in block, scaffold round it
  block(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,P0,TS-.5,m.black); deck(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,TS-.5); [[face('x',TX1-.2),TZ0+.2,TZ1-.2],[face('z',TZ1-.2),TX0+.2,TX1-.2],[flip(face('x',TX0+.2)),TZ0+.2,TZ1-.2],[flip(face('z',TZ0+.2)),TX0+.2,TX1-.2]].forEach(([F,a,b])=>blocks(F,a,b,P0,TS)); scaffold(face('x',TX1-.2),TZ0,TZ1,TS-1,.4);
  tileStack(-4,-3,4); tileStack(3,6,4); cmuPallets(-3,8,3); siteboard(15.5,16.5,P0);
},
// 3: white walls finished, back and east roofs tiled, west roof bare rafters, spire and tower roof still frames, fountain dry
build3(H){ drawAll(H,{s3:1}); },

// destroyed 1: roofs burnt away, ragged smoke-black walls, arches still standing, belvedere broken open, spire fallen into the court
destroyed1(H){
  const {m,face,bb,mesh,shade,pick,broken,rubble,scorch,trim,at,GEO,add,THREE,BURNT,cy,PI,bg}=H, K=kit(H), {flip,paint,courses,archHoles,archRing,SOOT,TIM}=K, sw=(s,a=.7)=>Math.sin(s*a)*1.4+Math.sin(s*.23+1)*1.8;
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>scorch(a,b,c,d));
  // walls torn to uneven heights: the north-west corner still stands almost to the eaves, the back wall sags to a storey in
  // the middle, the east wing is down to its ground floor but for the pavilion's parapet. Burnt-out windows on every floor
  const LO=[176,166,150], HI=[46,42,38], o={lo:LO,hi:HI}, Y3=[fy(0)+.9,fy(1)+.9,fy(2)+.9], Y2=[fy(0)+.9,fy(1)+.9];
  rwall(H,flip(face('z',BZ0)),BX0,BX1,prof([[-19,12.4],[-15.8,11.6],[-14.2,10.6],[-11,9.4],[-7.5,10],[-3,9.6],[-.5,8],[3.5,3.0],[8,4.4],[12,8.2],[15,6.4],[19,8.8]]),{...o,holes:winHoles(BX0,BX1,3.6,Y3)});
  rwall(H,flip(face('x',BX0)),BZ0,BZ1,prof([[-19,12.4],[-16.5,11.8],[-13.5,7.4],[-10,4.6],[-8,5.4]]),{...o,holes:winHoles(BZ0,BZ1,3.6,Y3)});
  rwall(H,face('z',BZ1),WX1,EX0,prof([[-8,9.4],[-5,8.2],[-1,8.6],[3,2.4],[6.5,6.2],[10,7.0]]),{...o,holes:winHoles(WX1,EX0,3.6,Y3)});
  rwall(H,face('x',BX1),BZ0,TZ0,prof([[-19,8.8],[-15,6.6]]),{...o,holes:winHoles(BZ0,TZ0,3.6,Y3)});
  rwall(H,flip(face('x',WX0)),WZ0,WZ1,prof([[-8,5.4],[-4,3.2],[1,7.0],[5,4.0],[9.5,2.4],[14,5.2],[19,7.4]]),{...o,holes:winHoles(WZ0,WZ1,3.5,Y3)});
  rwall(H,face('z',WZ1),WX0,WX1-LD,prof([[-19,7.6],[-15,10.8],[-12.5,8.0],[-10.6,4.6]]),{...o,holes:winHoles(WX0,WX1-LD,4.2,Y3)});
  rwall(H,face('x',WX1-LD),WZ0,WZ1,prof([[-8,6.8],[-3,3.6],[3,7.4],[9,2.8],[14,4.6],[19,3.2]]),{...o,holes:winHoles(WZ0,WZ1,3.1,Y3)});
  rwall(H,face('x',EX1),EZ0,EZ1,prof([[-8,5.0],[-4.5,2.6],[-.5,4.4],[1.2,6.8],[4.5,7.6],[7.8,5.0],[10.5,2.2],[15,3.8],[19,2.6]]),{...o,holes:winHoles(EZ0,EZ1,3.0,Y2)});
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
  const {C}=K; C.brokenroof({...RFS().B,x1:1,y:BE-1.9,keep:.5,drop:4,cols:TERRA,tw:.7,th:.9,seam:0});
  // tower: shaft stands, belfry broken open, a corner pier and the bell beam left, bell in the court
  { const cx=(TX0+TX1)/2,cz=(TZ0+TZ1)/2; [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]].forEach(([F,a,b],i)=>rwall(H,F,a,b,prof([[a,TS+[2.2,-1.6,3.0,.6][i]],[(a+b)/2+[.8,-1,0,1][i],TS+[-.8,.6,1.4,-1.2][i]],[b,TS+[.2,2.4,-.6,2.0][i]]]),{lo:[150,140,126],hi:[48,44,40],t:.6,th:.9,ragged:1.6,holes:[[a+1.8,b-1.8,fy(1)+.9,fy(1)+2.8],[a+1.8,b-1.8,fy(3)+.9,fy(3)+2.8]]}));
    const L=[]; bb(L,TX1-1.2,TX1-.1,TS,TB-.4,TZ1-1.2,TZ1-.1,[124,116,108]); L.push([bg([TX0+.6,TS+3.2,cz],[TX1-1.0,TS+2.6,cz-.8],.15,.15,4),[44,40,36]]); mesh(L); trim(face('x',TX1),TZ0+.4,TZ0+3,TS-.05,.5);
    // the spire, bent, lying across the court with its star; two belvedere columns still up
    const G=[]; [[[6.4,.7,-5.2],[3.3,.45,-3.5],.6,.34],[[2.2,.4,-3.6],[-.6,.35,-1.2],.32,.1]].forEach(([a,b,r0,r1])=>{ for(let i=0;i<4;i++){ const P=t=>a.map((v,k)=>v+(b[k]-v)*t),q=t=>r0+(r1-r0)*t; G.push([bg(P(i/4),P((i+.94)/4),q(i/4),q((i+1)/4),8),shade(C.K(C.GILT[i%4],i%2?.5:.36),.2)]); } }); G.push([at(GEO(1.7,.8,1.7),7,.5,-5.6,.2,.5,.15),[112,104,94]],[at(cy(.8,.8,.24,8),6.3,.72,-5.15,0,0,1.0),C.K(C.GILT[0],.45)]); mesh(G); C.star3(-1.3,.72,-.7,.8,{turn:.6,q:C.K(C.GOLD,.7)}); const V=[]; [[TX1-.8,TZ0+.8],[TX0+.8,TZ1-.8]].forEach(([x,z])=>{ for(let k=0;k<3;k++) V.push([at(cy(.3,.32,1.05,10),x,TS+.55+k*1.07,z),shade([146,138,126],.1)]); }); mesh(V); }
  // the portico: columns still standing, two snapped, a corner of the entablature on them
  { const L=[],c=(PV[0]+PV[1])/2,x=EX1+PVD-.42; [[PV[0]+.45,6.2],[c-1.45,6.2],[c+1.45,3.1],[PV[1]-.45,1.9]].forEach(([z,h])=>{ bb(L,x-.42,x+.42,0,.7,z-.42,z+.42,[132,126,116]); const n=Math.round(h/1.1); for(let k=0;k<n;k++) L.push([at(cy(.3,.31,h/n-.03,10),x,.7+(k+.5)*(h-.5)/n,z),shade(k>3?[96,90,82]:[158,150,138],.1)]); }); bb(L,EX1-.2,EX1+PVD,6.15,7.1,PV[0],c-.9,[122,114,104]); bb(L,EX1-.2,EX1+PVD+.2,7.1,7.35,PV[0]-.2,c-1.2,[104,98,90]); mesh(L); }
  heap(H,BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.4,220,{ember:.08}); heap(H,WX0+.5,WX1-LD,WZ0+.5,WZ1-.5,3.0,170,{ember:.08}); heap(H,EX0+.5,EX1-.5,EZ0+.5,EZ1-.5,2.8,170,{ember:.08}); heap(H,-3,5,0,7,.8,25);
  { const C=[[150,142,128],[120,112,102],[86,80,74],[60,56,52],[166,96,66],[142,84,58]]; spill(H,'z',BZ0,BX0,BX1,-1,1.6,110,C,.6); spill(H,'x',BX0,BZ0,WZ1,-1,1.5,120,C,.6); spill(H,'x',EX1,EZ0,EZ1,1,1.4,80,C,.6); spill(H,'z',EZ1,EX0,EX1,1,1.2,30,C,.8); spill(H,'z',WZ1,WX0,WX1,1,1.3,30,C,.8); }
  { const L=[]; for(let k=0;k<30;k++){ const x=-17+H.R()*36,z=-18+H.R()*10; L.push([at(new THREE.CylinderGeometry(.21,.18,.6,5,1,false,-PI/2,PI),x,.3+H.R()*2,z,H.R()*3,H.R()*3,H.R()*3),[120,64,44]]); } mesh(L,K.clay); }
},
// destroyed 2: low heaps of broken white wall and roof tile on the U of the wings, the tower stump, one arch, the spire
destroyed2(H){
  const {m,face,bb,mesh,shade,pick,broken,rubble,scorch,at,GEO,add,THREE,cy,PI}=H, K=kit(H), {flip,courses,archHoles,archRing,SOOT}=K;
  [[BX0,BX1,BZ0,BZ1],[WX0,WX1,WZ0,WZ1],[EX0,EX1,EZ0,EZ1],[AX0,AX1,AZ0,AZ1]].forEach(([a,b,c,d])=>scorch(a,b,c,d));
  rubble(BX0,BX1,BZ0,BZ1,2.4,260,{cols:[...SOOT,[150,90,64],[128,74,52],[176,168,152]]}); rubble(WX0,WX1,WZ0,WZ1,2.2,200,{cols:[...SOOT,[150,90,64],[176,168,152]]}); rubble(EX0,EX1,EZ0,EZ1,1.8,170,{cols:[...SOOT,[150,90,64],[176,168,152]]}); rubble(AX0,AX1,AZ0,AZ1,1.2,60);
  [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1]].forEach(([F,a,b],i)=>broken(F,a,b,s=>3.2+Math.sin(s*1.9+i)*1.4,{cols:SOOT,t:.6})); broken(flip(face('x',TX0)),TZ0,TZ1,s=>4.2,{cols:SOOT,t:.6}); broken(flip(face('z',TZ0)),TX0,TX1,s=>3.8,{cols:SOOT,t:.6});
  // one arch of the gateway still standing
  { const F=face('z',AZ1),c=GATE,r=1.7; courses(F,c-r-1.1,c+r+1.1,0,r+3.2,{holes:archHoles([c],2.7,r),th:.6,cols:SOOT.map(q=>q.map(v=>v*1.4)),mt:m.any}); archRing(F,[c],2.7,r,{q:[120,112,104],w:.42}); }
  const B=[],C2=K.C; for(let i=0;i<4;i++) B.push([H.bg([5.4-i*.9,.45-i*.05,-4.6+i*.62],[4.58-i*.9,.41-i*.05,-4.04+i*.62],.42-i*.09,.35-i*.09,8),shade(C2.K(C2.GILT[i%4],i%2?.46:.32),.2)]); B.push([at(GEO(1.5,.7,1.5),6.4,.4,-5.2,.2,.5,.15),[104,96,88]]); [[20,1.7],[20,4]].forEach(([x,z],i)=>{ for(let k=0;k<2-i;k++) B.push([at(cy(.3,.31,1,10),x,.55+k,z),shade([128,120,110],.1)]); }); mesh(B); K.C.star3(1.7,.62,-2.05,.7,{turn:.6,q:K.C.K(K.C.GOLD,.55)});
},

}); }
