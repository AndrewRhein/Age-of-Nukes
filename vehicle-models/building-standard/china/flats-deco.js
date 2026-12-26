// Bund Deco Apartments (cn-flats-deco), 4 × 4 tiles: the Chinese counterpart of the Deco Apartments on the same plan.
// Kept: the round nine-storey prow under wrapping windows and pale eyebrow slabs, stepping back in two rings, the stepped pylon with its
// mast, the two round-ended wings, the glass-block and porthole stairs. Chinese: Shanghai deco of the 1930s, scratched ochre tile with cream
// bands, red window bars, jade tiled eaves round every roof line, a round tiled cap on the crown, a curved cap on the pylon with a tall
// vertical name board, a tiled porch with red doors and lanterns.
{
// fallen roof tiles lying on a rubble heap: height follows the dome of the heap
const tileheap=(H,C,x0,x1,z0,z1,n,cols,h)=>{ const {R,J,PI,at,GEO,THREE,shade,pick,mesh}=H,L=[],q=C.BURNTILE(cols).concat(cols,cols); for(let i=0;i<n;i++){ const u=R(),v=R(),g=R()<.5?new THREE.CylinderGeometry(.3,.32,1,5,1,false,-PI/2,PI):GEO(.9,1,.09); L.push([at(g,x0+.6+(x1-x0-1.2)*u,.16+h*.8*Math.sin(PI*u)*Math.sin(PI*v),z0+.6+(z1-z0-1.2)*v,PI/2+J(.7),J(1),R()*6),shade(pick(q),.3)]); } mesh(L); };
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.3, P0=.6, fy=f=>P0+f*FL;                                    // storey height, ground floor level, floor f level
const DX=8, DZ=8, DR=8.5, DN=9, DE=fy(DN), R2=6.6, R3=4.6, C2=DE+FL, C3=C2+FL, CAPH=4.0;   // drum: centre, radius, floors, eave; crown rings
const EX0=2, EX1=16, EZ0=-18, EZ1=6, EN=7, EE=fy(EN), ER=5;              // east wing (sunlit +X face), rounded corner at (EX1,EZ0)
const WX0=-18, WX1=6, WZ0=2, WZ1=16, WN=6, WE=fy(WN), WR=5;              // west wing (shaded +Z face), rounded corner at (WX0,WZ1)
const BX0=-18, BX1=2, BZ0=-18, BZ1=2, BN=4, BE=fy(BN);                   // back block with roof garden
const PY0=7.4, PY1=10.6, PW=2.6, PH=DE+FL*2+6, PM=PH+9;                   // pylon on the drum's diagonal (local x out, z across)
const SE=[-4.2,-1.4], SW=[-4.6,-1.8];                                    // glass-block stair on the east wing, porthole stair on the west wing
const CREAM=[[186,142,102],[176,132,94],[194,151,111],[168,125,89],[182,138,98]], MINT=[84,126,104], CORAL=[142,48,36], MU=[108,46,36], W=[246,244,238], DK=[40,46,50], LT=[255,226,160];
const GRAN=[[56,70,70],[46,58,60],[64,80,78],[50,62,64]];
const inE=(x,z,o=0)=>x>EX0-o&&x<EX1+o&&z>EZ0-o&&z<EZ1+o, inW=(x,z,o=0)=>x>WX0-o&&x<WX1+o&&z>WZ0-o&&z<WZ1+o, inD=(x,z,o=0)=>Math.hypot(x-DX,z-DZ)<DR+o;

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
// ragged round wall: arc segments of uneven width, graded from grimed stucco to soot like rwall. t from +Z toward +X
const rring=(H,cx,cz,r,t0,t1,hf,{lo,hi,y0=0,th=.82,t=.45,holes=null,skip=null,ragged=1.3}={})=>{ const {R,J,at,GEO,mesh,shade,m}=H, L=[]; let a=t0;
  while(a<t1-.01){ const da=Math.min(t1-a,(.5+R()*1.1)/r), c=a+da/2, x=cx+Math.sin(c)*(r-t/2), z=cz+Math.cos(c)*(r-t/2); a+=da; if(skip&&skip(x,z)) continue; const top=Math.max(y0+.3,hf(c)+J(ragged)), st=J(.35), w=2*r*Math.sin(da/2)-.06;
    for(let y=y0;y<top-.05;y+=th){ const y1=Math.min(top,y+th), ym=(y+y1)/2; if(holes&&holes(c,ym)) continue; const q=(ym-y0)/Math.max(4,top-y0)+st+(y1>top-1.4?.3:0); L.push([at(GEO(w,y1-y-.05,t),x,ym,z,0,c,0),shade(mixc(lo,hi,q),.04)]); } }
  if(L.length) mesh(L,m.any); };
// broken round floors: sectors of uneven size, gone or torn and sagging where keep() says
const rfloors=(H,cx,cz,r,ys,keep,cols,skip=null)=>{ const {R,J,at,GEO,mesh,shade,pick,PI}=H, L=[];
  ys.forEach(y=>{ for(let rr=.3;rr<r-.3;){ const r2=Math.min(r,rr+1.6+R()*1.6); for(let a=0;a<2*PI-.01;){ const da=Math.min(2*PI-a,(1.4+R()*2.2)/((rr+r2)/2)), c=a+da/2, rm=(rr+r2)/2, x=cx+Math.sin(c)*rm, z=cz+Math.cos(c)*rm; a+=da; if(skip&&skip(x,z)) continue; const k=keep(x,z,y,c); if(k<=0) continue; const sg=k<1?1-k:0;
      L.push([lift(at(GEO(2*rm*Math.sin(da/2)-.08,.3,r2-rr-.08),x,y-.15-sg*1.8,z,J(.06)+sg*J(1.0),c,J(.06)+sg*J(1.0))),shade(pick(cols),.05)]); } rr=r2; } }); mesh(L); };

const kit=H=>{ const C=CN(H), JT=C.JADE_TILE;
  const {m,R,bb,shade,pick,mesh,face,at,GEO,THREE,add,PI,GLASS,WARM,bg,cy}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const paint=m.W(0xffffff,{vc:1,amt:.16,gain:1.28}), stuc=m.W(0xffffff,{vc:1,t:'stucco',amt:.22,gain:1.3});
  // stucco panels: small lapped pieces in rows, each its own shade of cream
  const courses=(F,s0,s1,y0,y1,{th=.82,lmin=1.1,lmax=1.6,cols=CREAM,holes=[],d0=.05,d1=.14,mt=stuc,gap=.06,v=.1}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ let x=a-R()*lmin; while(x<b){ const l=lmin+R()*(lmax-lmin),p=Math.max(a,x),q=Math.min(b,x+l); x+=l; if(q-p<.12) continue; F.bb(L,p+gap/2,q-gap/2,c+gap/2,d-gap/2,d0,d1+(R()-.5)*.03,shade(pick(cols),v)); } } }
    mesh(L,mt); };
  // ---- round work: t is the angle from +Z toward +X, so a point is (cx+sin t*r, cz+cos t*r) ----
  const P=(cx,cz,r,t)=>[cx+Math.sin(t)*r,cz+Math.cos(t)*r];
  // stucco pieces round an arc
  const ring=(cx,cz,r,t0,t1,y0,y1,{th=.82,tw=1.25,cols=CREAM,d=.16,mt=stuc,v=.1,skip=null,gap=.06,fl=0}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/rows,n=Math.max(1,Math.round(Math.abs(t1-t0)*r/tw)),dt=(t1-t0)/n;
    for(let j=0;j<rows;j++) for(let i=-1;i<n;i++){ const a=Math.max(Math.min(t0,t1),Math.min(t0+i*dt,t0+(i+1)*dt)+(j%2)*Math.abs(dt)/2),b=Math.min(Math.max(t0,t1),Math.max(t0+i*dt,t0+(i+1)*dt)+(j%2)*Math.abs(dt)/2); if(b-a<.02) continue; const t=(a+b)/2,[x,z]=P(cx,cz,r+d/2,t); if(skip&&skip(x,z)) continue; const w=2*r*Math.sin((b-a)/2)-gap,dd=d+(fl&&(i%2)?.18:0)+(R()-.5)*.03;
      L.push([at(GEO(w,h-gap,dd),...[x,y0+(j+.5)*h,z].map((v,k)=>k===1?v:v),0,t,0),shade(pick(cols),v)]); L[L.length-1][0].translate(0,0,0); }
    // the boxes were made at the arc point; GEO is centred, so nudge nothing more
    mesh(L,mt); };
  // ribbon glass round an arc: black backing, panes, slim white mullions
  const ringGlass=(cx,cz,r,t0,t1,y0,y1,{pw=1.3,warm=.12,skip=null,rows=1}={})=>{ const B=[],Q=[],M=[],n=Math.max(1,Math.round(Math.abs(t1-t0)*r/pw)),dt=(t1-t0)/n,h=(y1-y0)/rows;
    for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt,[x,z]=P(cx,cz,r,t); if(skip&&skip(x,z)) continue; const w=2*r*Math.sin(Math.abs(dt)/2); B.push([at(GEO(w+.02,y1-y0,.12),x,(y0+y1)/2,z,0,t,0),[14,16,18]]);
      for(let j=0;j<rows;j++){ const [px,pz]=P(cx,cz,r+.06,t); Q.push([at(GEO(w-.14,h-.14,.06),px,y0+(j+.5)*h,pz,0,t,0),shade(pick(R()<warm?WARM:GLASS),.4)]); }
      const [mx,mz]=P(cx,cz,r+.1,t0+i*dt); M.push([at(GEO(.1,y1-y0,.12),mx,(y0+y1)/2,mz,0,t0+i*dt,0),MU]); }
    mesh(B); mesh(Q,m.pane); mesh(M,paint); };
  // flat ring sector (eyebrow, balcony, parapet cap) made of short wedges
  const ringSlab=(cx,cz,r0,r1,t0,t1,y,h,q=W,{skip=null,mt=paint,v=.06}={})=>{ const L=[],n=Math.max(2,Math.round(Math.abs(t1-t0)*r1/1.0)),dt=(t1-t0)/n; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt,[x,z]=P(cx,cz,(r0+r1)/2,t); if(skip&&skip(x,z)) continue; L.push([at(GEO(2*r1*Math.sin(Math.abs(dt)/2)+.04,h,r1-r0),x,y+h/2,z,0,t,0),shade(q,v)]); } if(L.length) mesh(L,mt); };
  // tubular rail along an arc: posts and three pipes
  const ringRail=(cx,cz,r,t0,t1,y,{skip=null,h=1.05,q=W}={})=>{ const L=[],n=Math.max(2,Math.round(Math.abs(t1-t0)*r/1.4)),dt=(t1-t0)/n; for(let i=0;i<=n;i++){ const [x,z]=P(cx,cz,r,t0+i*dt); if(skip&&skip(x,z)) continue; L.push([bg([x,y,z],[x,y+h,z],.04,.04,4),q]); if(i<n){ const [x2,z2]=P(cx,cz,r,t0+(i+1)*dt); if(skip&&skip(x2,z2)) continue; [.35,.7,h].forEach(k=>L.push([bg([x,y+k,z],[x2,y+k,z2],.045,.045,5),q])); } } mesh(L,paint); };
  const ringTrim=(cx,cz,r,t0,t1,y,{skip=null}={})=>{ const L=[],D=[],n=Math.max(2,Math.round(Math.abs(t1-t0)*r/1.0)),dt=(t1-t0)/n; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt,[x,z]=P(cx,cz,r+.25,t),[x2,z2]=P(cx,cz,r+.12,t); if(skip&&skip(x,z)) continue; const w=2*r*Math.sin(Math.abs(dt)/2); L.push(at(GEO(w-.2,.48,.16),x,y,z,0,t,0)); D.push([at(GEO(w+.05,.6,.3),x2,y,z2,0,t,0),[12,10,8]]); } mesh(D,m.black); add(H.merge(L),m.team); };
  // ---- curved tile roof round an arc, eave radius r0 at y, up to r1 at y+h; cover(t,q) 0..1 leaves gaps, band 1 = team strip ----
  const prof1=(r0,r1,y,h)=>q=>[r0+(r1-r0)*q,y+h*(.5*q+.5*q*q)];
  const ringTile=(cx,cz,r0,r1,t0,t1,y,h,{cols=JT,skip=null,cover=null,band=0,tw=.8,cap=1,back=1}={})=>{ const L=[],K=[],B=[],f=prof1(r0,r1,y,h),n=Math.max(3,Math.round(Math.abs(t1-t0)*r0/tw)),dt=(t1-t0)/n,nr=Math.max(1,Math.round(Math.hypot(r0-r1,h)/.9));
    const pt=(t,r,yy)=>[cx+Math.sin(t)*r,yy,cz+Math.cos(t)*r];
    for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt,[ex,,ez]=pt(t,r0,0); if(skip&&skip(ex,ez)) continue; const w0=2*Math.sin(Math.abs(dt)/2);
      for(let j=0;j<nr;j++){ if(cover&&!cover(t,(j+.5)/nr)) continue; const [ra,ya]=f(j/nr),[rb,yb]=f((j+1)/nr),l=Math.hypot(ra-rb,yb-ya),a=Math.atan2(yb-ya,ra-rb),s=Math.sin(a),c=Math.cos(a),st=Math.sin(t),ct=Math.cos(t),w=w0*(ra+rb)/2; if(w<.12&&i%2) continue; const wd=w<.12?w*2:w;
        const M=new THREE.Matrix4().makeBasis(new THREE.Vector3(ct,0,-st),new THREE.Vector3(-st*c,s,-ct*c),new THREE.Vector3(st*s,c,ct*s)).setPosition(...pt(t,(ra+rb)/2,(ya+yb)/2)), q=shade(pick(cols),.3), put=(g,k)=>{ g.applyMatrix4(new THREE.Matrix4().makeRotationX(.05)); g.translate(0,0,k); return g.applyMatrix4(M); };
        L.push([put(GEO(wd*.98,l+.05,.08),.06),q.map(v=>v*.62)],[put(new THREE.CylinderGeometry(wd*.26,wd*.3,l+.03,5,1,true,-PI/2,PI),.09),q]); if(j===0) L.push([put(GEO(wd*.56,.16,wd*.5),.12).translate(0,-.02,0),q.map(v=>Math.min(255,v*1.25+8))]); }
      if(!cover||cover(t,.1)){ K.push([at(GEO(w0*r0+.03,.3,.18),...pt(t,r0-.05,y-.14),0,t,0),shade([70,34,27],.2)]); if(band) B.push(at(GEO(w0*r0-.1,.3,.12),...pt(t,r0+.08,y-.13),0,t,0)); }
      if(cap&&(!cover||cover(t,.95))) K.push([at(GEO(w0*r1+.06,.34,.4),...pt(t,r1+.05,y+h+.12),0,t,0),shade(cols[2%cols.length].map(v=>v*.92),.15)]); }
    if(L.length) mesh(L); if(K.length) mesh(K); if(B.length) add(H.merge(B),m.team); if(back){ const S=[]; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt,[ex,,ez]=pt(t,r0,0); if(skip&&skip(ex,ez)) continue; const k=4,w=Math.abs(dt)/2+.004; for(let j=0;j<k;j++){ const [ra,ya]=f(j/k),[rb,yb]=f((j+1)/k),A=pt(t-w,ra,ya-.03),B2=pt(t+w,ra,ya-.03),D=pt(t-w,rb,yb-.03),E=pt(t+w,rb,yb-.03); S.push(...A,...B2,...E,...A,...E,...D,...A,...E,...B2,...A,...D,...E); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(S,3)); g.computeVertexNormals(); add(g,m.black); } };
  // bare rafters and rings of the same roof
  const ringFrame=(cx,cz,r0,r1,t0,t1,y,h,{skip=null,q=[196,150,92]}={})=>{ const L=[],f=prof1(r0,r1,y,h),n=Math.max(4,Math.round(Math.abs(t1-t0)*r0/1.5)),dt=(t1-t0)/n,pt=(t,[r,yy])=>[cx+Math.sin(t)*r,yy,cz+Math.cos(t)*r]; for(let i=0;i<=n;i++){ const t=t0+i*dt; if(skip&&skip(pt(t,f(0))[0],pt(t,f(0))[2])) continue; for(let j=0;j<3;j++) L.push([bg(pt(t,f(j/3)),pt(t,f((j+1)/3)),.1,.1,4),shade(q,.2)]); if(i<n) [0,.5,1].forEach(u=>{ if(f(u)[0]>.6) L.push([bg(pt(t,f(u)),pt(t+dt,f(u)),.1,.1,4),shade(q,.2)]); }); } mesh(L); };
  // run a kit part that draws at the root, then move what it drew into group g
  const into=(g,fn)=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>g.add(o)); };
  const eave=(F,s0,s1,y,o={})=>C.pent(F,s0,s1,y-.5,1.0,{h:.65,cols:JT,tw:.75,th:.6,lift:.05,...o});
  // straight ribbon window: black backing, panes, mullions, white sill
  const ribbon=(F,s0,s1,y0,y1,{pw=1.3,warm=.12,rows=1}={})=>{ const n=Math.max(1,Math.round((s1-s0)/pw)),w=(s1-s0)/n,h=(y1-y0)/rows,B=[],Q=[],M=[]; F.bb(B,s0,s1,y0,y1,-.05,.04,[14,16,18]); for(let i=0;i<n;i++) for(let j=0;j<rows;j++) F.bb(Q,s0+i*w+.07,s0+(i+1)*w-.07,y0+j*h+.07,y0+(j+1)*h-.07,.02,.08,shade(pick(R()<warm?WARM:GLASS),.4));
    for(let i=0;i<=n;i++) F.bb(M,s0+i*w-.05,s0+i*w+.05,y0,y1,0,.12,MU); F.bb(M,s0-.1,s1+.1,y0-.14,y0,0,.3,W); mesh(B); mesh(Q,m.pane); mesh(M,paint); return [s0-.1,s1+.1,y0-.14,y1]; };
  // horizontal speed lines: three thin raised ribs
  const speed=(F,s0,s1,y)=>{ const L=[]; for(let k=0;k<3;k++) F.bb(L,s0,s1,y+k*.24,y+k*.24+.1,0,.26,W); mesh(L,paint); };
  const ringSpeed=(cx,cz,r,t0,t1,y,o={})=>{ for(let k=0;k<3;k++) ringSlab(cx,cz,r,r+.26,t0,t1,y+k*.24,.1,W,o); };
  // glass block: small pale squares on a dark grid
  const glassBlock=(F,s0,s1,y0,y1)=>{ const L=[],n=Math.round((s1-s0)/.42),k=Math.round((y1-y0)/.42),w=(s1-s0)/n,h=(y1-y0)/k; F.bb(L,s0,s1,y0,y1,-.04,.04,[60,70,74]); for(let i=0;i<n;i++) for(let j=0;j<k;j++) F.bb(L,s0+i*w+.04,s0+(i+1)*w-.04,y0+j*h+.04,y0+(j+1)*h-.04,.02,.1,shade(R()<.15?[232,218,170]:[196,222,220],.14)); mesh(L,m.pane); };
  // porthole: round frame, glass, set into the wall
  const porthole=(F,s,y,r=.62)=>{ const tor=new THREE.TorusGeometry(r,.11,6,14), gl=new THREE.CircleGeometry(r-.05,14); if(F.ax==='x'){ tor.rotateY(PI/2); gl.rotateY(PI/2); } const d=F.p+(F.ax==='x'?.14:.14); F.ax==='x'?(tor.translate(d,y,s),gl.translate(d-.06,y,s)):(tor.translate(s,y,d),gl.translate(s,y,d-.06)); add(H.merge([[tor,[96,108,114]]]),paint); add(H.merge([[gl,shade(pick(GLASS),.3)]]),m.pane); };
  // plan prism (x,z outline) from y0 to y1
  const prism=(pts,y0,y1,mt=m.black)=>{ const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))),g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(0,y0,0); return add(g,mt); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.18,s+.18,y-.35,y+.35,0,.28,DK); F.bb(Q,s-.13,s+.13,y-.3,y+.25,.08,.32,LT); mesh(L); mesh(Q,m.sign); };
  // roof pavers: small square slabs in shades of warm grey
  const PAV=[[176,172,164],[166,162,154],[184,180,172],[160,156,150]];
  const pave=(x0,x1,z0,z1,y,skip=null)=>{ const L=[],nx=Math.round((x1-x0)/1.5),nz=Math.round((z1-z0)/1.5); bb(L,x0,x1,y-.12,y,z0,z1,[30,30,30]); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=x0+i*(x1-x0)/nx,b=x0+(i+1)*(x1-x0)/nx,c=z0+j*(z1-z0)/nz,d=z0+(j+1)*(z1-z0)/nz; if(skip&&skip((a+b)/2,(c+d)/2)) continue; bb(L,a+.05,b-.05,y,y+.1,c+.05,d-.05,shade(pick(PAV),.1)); } mesh(L,paint); };
  const ringPave=(cx,cz,r0,r1,y)=>{ const L=[]; for(let r=r0;r<r1-.2;r+=1.4){ const r2=Math.min(r1,r+1.4),n=Math.max(4,Math.round(2*PI*r2/1.4)); for(let i=0;i<n;i++){ const t=(i+.5+(Math.round(r/1.4)%2)*.5)/n*2*PI,[x,z]=P(cx,cz,(r+r2)/2,t); L.push([at(GEO(2*PI*((r+r2)/2)/n-.1,.1,r2-r-.1),x,y+.05,z,0,t,0),shade(pick(PAV),.1)]); } } mesh(L,paint); add(cy(r1,r1,.12,40),m.black,cx,y-.06,cz); };
  const base=(F,s0,s1,holes=[])=>courses(F,s0,s1,.05,P0+.9,{th:.48,lmin:.9,lmax:1.4,cols:GRAN,d1:.2,v:.14,mt:paint,holes});
  // a storey band on a straight face: spandrel stucco under a ribbon window, eyebrow above it. f0..n floors
  const storeys=(F,s0,s1,n,{wins=[[s0+.8,s1-.8]],gaps=[],brow=1,f0=0}={})=>{ for(let f=f0;f<n;f++){ const y=fy(f),holes=[]; wins.forEach(([a,b])=>holes.push(ribbon(F,a,b,y+.95,y+2.65))); courses(F,s0,s1,f?y:P0+.9,y+FL,{holes:[...holes,...gaps.map(([a,b])=>[a,b,0,99])]});
      if(brow&&f>0){ const L=[]; wins.forEach(([a,b])=>{ F.bb(L,a-.3,b+.3,y+2.75,y+2.9,0,.75,W); F.bb(L,a-.3,b+.3,y+2.72,y+2.78,.6,.8,MINT); }); mesh(L,paint); } } };
  // ---- construction and ruin ----
  const CON=[[176,174,168],[166,164,158],[186,184,178],[158,156,150]], BURNT=H.BURNT, SOOT=[[70,68,64],[58,56,54],[84,80,76],[50,48,46]];
  // concrete floor plates in small pours, edge columns
  const plates=(x0,x1,z0,z1,ys,{cols=CON,skip=null,colsp=4}={})=>{ const L=[],nx=Math.round((x1-x0)/2.4),nz=Math.round((z1-z0)/2.4); ys.forEach(y=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=x0+i*(x1-x0)/nx,b=x0+(i+1)*(x1-x0)/nx,c=z0+j*(z1-z0)/nz,d=z0+(j+1)*(z1-z0)/nz; if(skip&&skip((a+b)/2,(c+d)/2,y)) continue; bb(L,a+.03,b-.03,y-.32,y,c+.03,d-.03,shade(pick(cols),.12)); } }); mesh(L,paint); };
  const posts=(x0,x1,z0,z1,y0,y1,{sp=4,cols=CON,skip=null}={})=>{ const L=[],nx=Math.max(1,Math.round((x1-x0)/sp)),nz=Math.max(1,Math.round((z1-z0)/sp)); for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz; if(skip&&skip(x,z)) continue; const top=typeof y1==='function'?y1(x,z):y1; if(top<=y0+.3) continue; bb(L,x-.3,x+.3,y0,top,z-.3,z+.3,shade(pick(cols),.1)); } mesh(L,paint); };
  const ringPlates=(cx,cz,r,ys,{cols=CON,skip=null}={})=>{ const L=[]; ys.forEach(y=>{ for(let rr=0;rr<r;rr+=2.2){ const r2=Math.min(r,rr+2.2),n=Math.max(3,Math.round(2*PI*r2/2.2)); for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI,[x,z]=P(cx,cz,(rr+r2)/2,t); if(skip&&skip(x,z,y,t)) continue; L.push([at(GEO(2*PI*((rr+r2)/2)/n+.05,.32,r2-rr-.06),x,y-.16,z,0,t,0),shade(pick(cols),.12)]); } } }); mesh(L,paint); };
  const ringPosts=(cx,cz,r,n,y0,y1,{cols=CON,skip=null}={})=>{ const L=[]; for(let i=0;i<n;i++){ const t=i/n*2*PI,[x,z]=P(cx,cz,r,t); if(skip&&skip(x,z)) continue; const top=typeof y1==='function'?y1(t):y1; if(top<=y0+.3) continue; L.push([at(GEO(.6,top-y0,.6),x,(y0+top)/2,z,0,t,0),shade(pick(cols),.1)]); } mesh(L,paint); };
  // ragged burnt wall round an arc: strips cut to hf(t)
  const ringBroken=(cx,cz,r,t0,t1,hf,{cols=BURNT,skip=null,y0=0}={})=>{ const L=[],n=Math.max(2,Math.round(Math.abs(t1-t0)*r/1.15)),dt=(t1-t0)/n; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt,[x,z]=P(cx,cz,r,t); if(skip&&skip(x,z)) continue; const h=Math.max(0,hf(t)+(R()-.5)*1.2); for(let y=y0;y<y0+h;y+=1.7) L.push([at(GEO(2*r*Math.sin(Math.abs(dt)/2)-.06,Math.min(1.7,y0+h-y)-.04,.4),x,y+Math.min(1.7,y0+h-y)/2,z,0,t,0),shade(pick(cols),.3)]); } mesh(L); };
  return {C,JT,ringTile,ringFrame,into,eave,base,storeys,CON,SOOT,plates,posts,ringPlates,ringPosts,ringBroken,pave,ringPave,flip,paint,stuc,courses,P,ring,ringGlass,ringSlab,ringRail,ringTrim,ribbon,speed,ringSpeed,glassBlock,porthole,prism,lamp};
};

registerBuilding({ id:'cn-flats-deco', name:'Bund Deco Apartments', role:'Shanghai apartment block with a round prow tower · 4 × 4 tiles', dist:112, ty:14, seed:1103,

build(H){
  const {m,face,block,bb,shade,pick,mesh,trim,add,cy,at,GEO,PI,THREE,bg,unit,group}=H, K=kit(H), {pave,ringPave,flip,paint,courses,P,ring,ringGlass,ringSlab,ringRail,ringTrim,ribbon,speed,ringSpeed,glassBlock,porthole,prism,lamp}=K;
  const {base,storeys,C,JT,ringTile,into,eave}=K, RED=[126,42,32];

  // ---------- back block: four storeys, roof garden ----------
  block(BX0,BX1,BZ0,BZ1,0,BE,m.black);
  { const B=flip(face('x',BX0)), N=flip(face('z',BZ0)); storeys(B,BZ0+.05,BZ1-.05,BN,{wins:[[-16.6,-9.6],[-7.6,.6]],brow:0}); storeys(N,BX0+.05,BX1-.05,BN,{wins:[[-16.6,-9.6],[-7.6,.6]],brow:0}); base(B,BZ0,BZ1); base(N,BX0,BX1);
    const L=[]; [[BX0,BX1,BZ0,BZ0+.4],[BX0,BX0+.4,BZ0,BZ1]].forEach(([a,b,c,d])=>bb(L,a,b,BE,BE+1.0,c,d,W)); mesh(L,paint); pave(BX0+.4,BX1,BZ0+.4,BZ1,BE);
    // roof garden: planters and a pergola
    const G=[],Pp=[]; for(let i=0;i<4;i++){ const x=-15+i*4.2; bb(Pp,x-1.5,x+1.5,BE,BE+.6,-15.5,-14.2,[214,210,198]); for(let k=0;k<10;k++){ const s=.3+H.R()*.3; G.push([at(GEO(s,s,s),x-1.2+H.R()*2.4,BE+.8+H.R()*.4,-14.85+H.J(.8),H.R()*3,H.R()*3,0),shade([70,124,50],.5)]); } }
    [-16,-11,-6].forEach(x=>[-11,-5].forEach(z=>bb(Pp,x-.12,x+.12,BE,BE+2.8,z-.12,z+.12,RED))); for(let i=0;i<9;i++) bb(Pp,-16.3,-5.7,BE+2.8,BE+3.0,-11.2+i*.78,-11+i*.78,RED); [-11,-5].forEach(z=>bb(Pp,-16.4,-5.6,BE+2.6,BE+2.8,z-.12,z+.12,RED)); mesh(Pp,paint); mesh(G,m.leaf); unit(-3,BE,-14,2.4,1.2,2.4,1); }

  // ---------- east wing: seven storeys, rounded sunlit end with wraparound pipe-rail balconies ----------
  { const cx=EX1-ER, cz=EZ0+ER; block(EX0,cx,EZ0,EZ1,0,EE,m.black); block(cx,EX1,cz,EZ1,0,EE,m.black); add(cy(ER,ER,EE,24),m.black,cx,EE/2,cz);
    const F=face('x',EX1), S=flip(face('z',EZ0)), B=flip(face('x',EX0));
    storeys(F,cz,5.4,EN,{wins:[[cz+.4,SE[0]-.6],[SE[1]+.6,5.0]],gaps:[[SE[0]-.4,SE[1]+.4]]}); base(F,cz,5.4,[[SE[0]-.4,SE[1]+.4,0,9]]);
    // glass-block stair strip between pilasters, rising above the parapet in three steps
    glassBlock(F,SE[0]+.2,SE[1]-.2,P0+1,EE-1.4); { const L=[]; [SE[0]-.4,SE[1]-.2].forEach(s=>F.bb(L,s,s+.6,0,EE+2.2,0,.55,W)); F.bb(L,SE[0]-.4,SE[1]+.4,EE+2.2,EE+2.6,0,.6,W); F.bb(L,SE[0]-.4,SE[1]+.4,0,P0+.9,0,.62,GRAN[0]); mesh(L,paint); }
    { const L=[]; bb(L,EX1-2.2,EX1+.05,EE,EE+2.6,SE[0]-.4,SE[1]+.4,[238,234,224]); mesh(L,paint); C.tileroof({x0:EX1-2.3,x1:EX1+.4,z0:SE[0]-.4,z1:SE[1]+.4,y:EE+2.6,h:1.7,over:.55,lift:.45,kind:'hip',cols:JT,tw:.6,th:.6,band:0}); eave(F,cz,SE[0]-.4,EE); eave(F,SE[1]+.4,5.4,EE); }
    // rounded corner: ribbon glass wrapping, balconies with three pipe rails on every upper floor
    const t0=PI/2,t1=PI; for(let f=0;f<EN;f++){ const y=fy(f); ringGlass(cx,cz,ER,t0,t1,y+.95,y+2.65,{pw:1.25}); ring(cx,cz,ER,t0,t1,f?y:P0+.9,y+.95); ring(cx,cz,ER,t0,t1,y+2.65,y+FL);
      if(f>0){ ringSlab(cx,cz,ER,ER+1.6,t0-.02,t1+.02,y-.05,.25,W); ringSlab(cx,cz,ER+1.5,ER+1.65,t0,t1,y-.1,.32,MINT); ringRail(cx,cz,ER+1.5,t0+.04,t1-.04,y+.2); } }
    ring(cx,cz,ER,t0,t1,.05,P0+.9,{cols:GRAN,th:.48,mt:paint,v:.14});
    // the straight back end and the shared wall above the back block
    storeys(S,EX0,cx,EN,{wins:[[EX0+.6,cx-.4]],brow:0}); base(S,EX0,cx); for(let f=BN;f<EN;f++){ const y=fy(f); courses(B,EZ0,EZ1,y,y+FL,{holes:[ribbon(B,-16.5,-2,y+.95,y+2.65)]}); }
    // parapet: white coping, team band on the sunlit face and round the end, roof units and rails
    const L=[]; bb(L,EX0,cx,EE,EE+1,EZ0,EZ0+.35,W); bb(L,EX1-.35,EX1,EE,EE+1,cz,EZ1,W); bb(L,EX0,EX0+.35,EE,EE+1,EZ0,EZ1,W); mesh(L,paint); pave(EX0+.35,EX1-.35,EZ0+.35,EZ1,EE,(x,z)=>Math.hypot(x-cx,z-cz)>ER-.4&&x>cx&&z<cz); ringSlab(cx,cz,ER-.35,ER,t0,t1,EE,1,W);
    trim(F,cz,SE[0]-.4,EE+.5,.45); trim(F,SE[1]+.4,5.4,EE+.5,.45); ringTrim(cx,cz,ER,t0,t1,EE+.5); ringTile(cx,cz,ER+1.0,ER,t0,t1,EE-.5,.65);
    unit(6,EE,-4,2.2,1.1,2.2,1); [-14,-11.2,-8.4].forEach(z=>C.solarheater(8,EE,z,{w:2.4})); ringRail(cx,cz,ER-.6,t0+.05,t1-.05,EE+1); }

  // ---------- west wing: six storeys, rounded shaded end, porthole stair ----------
  { const cx=WX0+WR, cz=WZ1-WR; block(cx,WX1,WZ0,WZ1,0,WE,m.black); block(WX0,cx,WZ0,cz,0,WE,m.black); add(cy(WR,WR,WE,24),m.black,cx,WE/2,cz);
    const F=face('z',WZ1), B=flip(face('x',WX0)); storeys(F,cx,5.2,WN,{wins:[[cx+.4,SW[0]-.6],[SW[1]+.6,4.9]],gaps:[[SW[0]-.4,SW[1]+.4]]}); base(F,cx,5.2,[[SW[0]-.4,SW[1]+.4,0,9]]);
    // porthole column between white pilasters
    { const L=[]; [SW[0]-.4,SW[1]-.2].forEach(s=>F.bb(L,s,s+.6,0,WE+1.6,0,.5,W)); F.bb(L,SW[0]-.4,SW[1]+.4,WE+1.6,WE+2.0,0,.55,W); mesh(L,paint); courses(F,SW[0]+.2,SW[1]-.2,P0,WE,{th:.66,lmin:.6,lmax:1.0,cols:[[204,226,216],[196,220,210],[212,232,222]]}); for(let f=0;f<WN;f++) porthole(F,(SW[0]+SW[1])/2,fy(f)+1.8);
      const D=[],c=(SW[0]+SW[1])/2; F.bb(D,c-.9,c+.9,0,2.6,-.02,.1,[14,16,18]); F.bb(D,c-.8,c+.8,.05,2.5,.05,.15,[96,140,150]); F.bb(D,c-1.6,c+1.6,2.8,3.0,0,1.4,W); F.bb(D,c-1.6,c+1.6,2.75,2.85,1.3,1.45,CORAL); mesh(D,paint); lamp(F,c-1.3,2.2); }
    const t0=-PI/2,t1=0; for(let f=0;f<WN;f++){ const y=fy(f); ringGlass(cx,cz,WR,t0,t1,y+.95,y+2.65,{pw:1.25}); ring(cx,cz,WR,t0,t1,f?y:P0+.9,y+.95); ring(cx,cz,WR,t0,t1,y+2.65,y+FL); if(f>0){ ringSlab(cx,cz,WR,WR+.75,t0-.03,t1+.03,y+2.75,.15,W); ringSlab(cx,cz,WR+.6,WR+.8,t0,t1,y+2.72,.06,MINT); } if(f%2===0&&f>0) ringSpeed(cx,cz,WR,t0,t1,y+.2); }
    ring(cx,cz,WR,t0,t1,.05,P0+.9,{cols:GRAN,th:.48,mt:paint,v:.14});
    storeys(B,WZ0,cz,WN,{wins:[[WZ0+.6,cz-.5]],brow:0}); base(B,WZ0,cz); { const N=flip(face('z',WZ0)); for(let f=BN;f<WN;f++){ const y=fy(f); courses(N,WX0,EX0,y,y+FL,{holes:[ribbon(N,-16.5,-1,y+.95,y+2.65)]}); } }
    const L=[]; bb(L,cx,WX1,WE,WE+1,WZ1-.35,WZ1,W); bb(L,WX0,WX0+.35,WE,WE+1,WZ0,cz,W); bb(L,WX0,WX1,WE,WE+1,WZ0,WZ0+.35,W); mesh(L,paint); pave(WX0+.35,WX1,WZ0+.35,WZ1-.35,WE,(x,z)=>(Math.hypot(x-cx,z-cz)>WR-.4&&x<cx&&z>cz)||inD(x,z)); ringSlab(cx,cz,WR-.35,WR,t0,t1,WE,1,W);
    trim(F,cx,SW[0]-.4,WE+.5,.45); trim(F,SW[1]+.4,5.2,WE+.5,.45); ringTrim(cx,cz,WR,t0,t1,WE+.5); ringTile(cx,cz,WR+1.0,WR,t0,t1,WE-.5,.65); eave(F,cx,SW[0]-.4,WE); eave(F,SW[1]+.4,5.2,WE); [-7.8,-5].forEach(x=>C.solarheater(x,WE,8.6,{w:2.4,turn:-PI/2})); unit(-12,WE,6,2.2,1.1,2.2,1); }

  // ---------- drum: nine storeys of wrapping ribbon windows under eyebrows, two crown rings ----------
  { const outY=(x,z,y)=>(y<EE&&inE(x,z,-.05))||(y<WE&&inW(x,z,-.05))||(y<BE&&x<BX1+.05&&z<BZ1+.05), out=(x,z)=>inE(x,z,-.05)||inW(x,z,-.05), T0=0, T1=2*PI, front=PI/4, door=.36, nearF=(x,z)=>Math.abs(Math.atan2(x-DX,z-DZ)-front)<.2;
    add(cy(DR,DR,DE,40),m.black,DX,DE/2,DZ);
    for(let f=0;f<DN;f++){ const y=fy(f), sk=(x,z)=>outY(x,z,y+.2)||nearF(x,z), sk2=(x,z)=>outY(x,z,y+2.8)||nearF(x,z); ringGlass(DX,DZ,DR,T0,T1,y+.95,y+2.65,{skip:sk}); ring(DX,DZ,DR,T0,T1,f?y:P0+.9,y+.95,{skip:sk}); ring(DX,DZ,DR,T0,T1,y+2.65,y+FL,{skip:sk2});
      if(f>0) ringSlab(DX,DZ,DR,DR+.9,T0,T1,y+2.75,.16,W,{skip:sk2}); if(f>0) ringSlab(DX,DZ,DR+.75,DR+.95,T0,T1,y+2.71,.06,MINT,{skip:sk2}); }
    const skipF=(x,z)=>outY(x,z,DE-1)||nearF(x,z);
    ring(DX,DZ,DR,T0,T1,.05,P0+.9,{cols:GRAN,th:.48,mt:paint,v:.14,skip:(x,z)=>outY(x,z,.5)||Math.abs(Math.atan2(x-DX,z-DZ)-front)<door});
    ringTile(DX,DZ,DR+1.05,R2+.05,T0,T1,DE,1.15,{band:1,skip:nearF});
    // crown ring 2: one more storey of glass, flat deck with rails
    add(cy(R2,R2,FL,32),m.black,DX,DE+FL/2,DZ); ringGlass(DX,DZ,R2,0,2*PI,DE+1.1,DE+2.6,{pw:1.2,warm:.2}); ring(DX,DZ,R2,0,2*PI,DE,DE+1.1); ring(DX,DZ,R2,0,2*PI,DE+2.6,C2); ringTile(DX,DZ,R2+.85,R3+.05,0,2*PI,C2,1.05);
    // crown ring 3: fluted drum with speed lines and a stepped cap
    add(cy(R3,R3,FL,28),m.black,DX,C2+FL/2,DZ); ring(DX,DZ,R3,0,2*PI,C2,C3,{tw:.7,th:1.65,fl:1}); ringSpeed(DX,DZ,R3,0,2*PI,C3-1.5); ringTile(DX,DZ,R3+1.15,.35,0,2*PI,C3,CAPH,{band:1,tw:.72}); { const L=[],y=C3+CAPH; L.push([at(cy(.35,.7,.6,10),DX,y+.2,DZ),[60,92,78]],[at(new THREE.SphereGeometry(.55,10,8),DX,y+.95,DZ),[190,150,70]],[at(new THREE.ConeGeometry(.24,1.2,8),DX,y+1.9,DZ),[190,150,70]]); mesh(L); } }

  // ---------- pylon: stepped tower on the drum's diagonal, glass-block strip, entrance canopy, mast ----------
  { const g=group(DX,0,DZ); g.rotation.y=-PI/4; const L=[],G=[],Q=[],T=[],F=face('x',PY1),FL2=face('x',PY1-.5), Sd=[face('z',PW),flip(face('z',-PW))];
    const put=(A,mt)=>{ const q=add(H.merge(A),mt,0,0,0,g); return q; };
    bb(L,PY0,PY1,0,PH,-PW,PW,[20,20,20]);
    // white stucco skin on the three outer faces in lapped rows
    const rows=(Fc,s0,s1,y0,y1,holes=[])=>{ const n=Math.round((y1-y0)/.82),h=(y1-y0)/n; for(let j=0;j<n;j++){ const c=y0+j*h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=c+h-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); } for(const [a,b] of iv){ let x=a-H.R()*1.1; while(x<b){ const l=1.1+H.R()*.5,p=Math.max(a,x),q=Math.min(b,x+l); x+=l; if(q-p<.12) continue; Fc.bb(Q,p+.03,q-.03,c+.03,c+h-.03,.04,.14,shade(pick(CREAM),.1)); } } } };
    rows(F,-PW,PW,0,PH,[[-.9,.9,4.6,PH-4.2],[-1.5,1.5,0,3.6]]); Sd.forEach(S=>rows(S,PY0,PY1,DE-2,PH)); Sd.forEach(S=>rows(S,PY0+.9,PY1,0,DE-2)); rows(flip(face('x',PY0)),-PW,PW,DE-1,PH);
    // glass-block strip and the chevron relief at its head
    { const n=Math.round((PH-4.2-4.6)/.42); for(let i=0;i<4;i++) for(let j=0;j<n;j++){ const s=-.9+i*.45,y=4.6+j*.42; F.bb(G,s+.04,s+.41,y+.04,y+.38,.02,.1,shade(H.R()<.15?[232,218,170]:[196,222,220],.14)); } F.bb(T,-.95,.95,4.55,PH-4.15,-.04,.04,[60,70,74]);
      for(let k=0;k<4;k++){ const y=PH-3.9+k*.8; F.bar(T,[-1.6+k*.2,y],[0,y+.6],.22,.4,k%2?CORAL:MINT); F.bar(T,[0,y+.6],[1.6-k*.2,y],.22,.4,k%2?CORAL:MINT); } }
    // fins on the front corners, stepped top in three setbacks
    [-PW,PW].forEach(z=>{ bb(T,PY1-.2,PY1+.45,0,PH+.6,z-.22,z+.22,W); }); bb(T,PY0+.2,PY1+.1,PH,PH+.9,-PW+.4,PW-.4,[240,236,226]); into(g,()=>C.tileroof({x0:PY0+.2,x1:PY1+.1,z0:-PW+.4,z1:PW-.4,y:PH+.9,h:2.6,over:.95,lift:.7,kind:'hip',cols:JT,tw:.65,th:.7,band:0}));
    // entrance: doors, fluted surround, round-ended canopy with downlights
    F.bb(T,-1.5,1.5,0,3.6,-.05,.05,[14,16,18]); [-.75,.75].forEach(s=>F.bb(T,s-.68,s+.68,.05,3.0,.02,.12,RED)); for(let i=0;i<6;i++){ const s=-1.95+i*.08; F.bb(T,s,s+.06,0,3.8,0,.3+(i%2)*.1,W); F.bb(T,-s-.06,-s,0,3.8,0,.3+(i%2)*.1,W); } F.bb(T,-1.6,1.6,3.6,3.85,0,.35,W);
    bb(T,PY1,PY1+2.3,4.0,4.35,-3.1,3.1,W); bb(T,PY1+2.0,PY1+2.6,3.95,4.4,-2.6,2.6,W); bb(T,PY1,PY1+2.45,3.9,4.0,-3.15,3.15,MINT); for(let i=0;i<4;i++) bb(Q,PY1+.4+i*.5,PY1+.6+i*.5,3.86,3.92,-.3,.3,LT); for(let i=0;i<3;i++) bb(T,PY1,PY1+2.6-i*.4,0,.14+i*.14,-2.2,2.2,shade([196,192,182],.06));
    into(g,()=>{ C.tileroof({x0:PY1-.7,x1:PY1+2.1,z0:-2.6,z1:2.6,y:4.4,h:1.4,over:.6,lift:.45,kind:'hipgable',ax:'z',cols:JT,tw:.6,th:.6,band:0}); C.pillars([[PY1+2.0,-2.3],[PY1+2.0,2.3]],0,4.0,.2); C.lanterns(face('x',PY1+1.6),[-1.6,1.6],3.0,{r:.36,d:.2}); C.vsign(face('x',PY1+.1),0,PH-4.6,'海天公寓',{size:2.3,d:.4}); });
    put(L,m.black); put(Q,paint); put(G,m.pane); put(T,paint);
    const Lt=[]; for(let i=0;i<4;i++) bb(Lt,PY1+.45+i*.5,PY1+.55+i*.5,3.86,3.9,-.25,.25,LT); put(Lt,m.sign);
    // mast with team band and a warning light
    const Mt=[]; Mt.push([bg([PY0+1.75,PH+2,0],[PY0+1.75,PM,0],.18,.08,8),[226,228,228]]); [PH+6.6,PH+7.6].forEach(y=>Mt.push([bg([PY0+1.05,y,0],[PY0+2.45,y,0],.04,.04,4),[200,204,206]])); put(Mt,paint); add(cy(.26,.26,1.0,10),m.team,PY0+1.75,PH+5.6,0,g); add(new THREE.SphereGeometry(.2,8,6),m.lamp,PY0+1.75,PM+.1,0,g);
    // team band across the pylon under the steps
    const Tb=[]; F.bb(Tb,-PW,PW,PH-.35,PH+.15,.1,.5,[255,255,255]); add(H.merge(Tb.map(e=>e[0])),m.team,0,0,0,g); }

  // ---------- planting strip along the base, small and tidy ----------
  { const G=[]; [[EX1+.3,EX1+1.1,-12,SE[0]-.6],[EX1+.3,EX1+1.1,SE[1]+.6,4.5],[-12.5,SW[0]-.6,WZ1+.3,WZ1+1.1],[SW[1]+.6,4,WZ1+.3,WZ1+1.1]].forEach(([a,b,c,d])=>{ bb(G,a-.1,b+.1,0,.4,c,d,[214,210,198]); const n=Math.round((b-a)*(d-c)*2); for(let i=0;i<n;i++){ const s=.3+H.R()*.25; G.push([at(GEO(s,s,s),a+H.R()*(b-a),.55+H.R()*.25,c+H.R()*(d-c),H.R()*3,H.R()*3,0),shade([64,116,46],.5)]); } }); mesh(G.filter(e=>e[1][0]>200),paint); mesh(G.filter(e=>e[1][0]<=200),m.leaf); }
},

// 1: foundations, the drum's ground-floor columns and lift core, rebar and formwork stacked
build1(H){
  const {m,block,face,skin,CONC,siteboard,bb,mesh,shade,pick,add,cy,PI,YEL,at,GEO}=H, K=kit(H), {flip,CON,ringPosts,posts,ringPlates}=K, conc={tw:2.3,th:.6,cols:CONC,mt:m.any};
  block(EX0,EX1,EZ0,EZ1,0,P0,m.slab); block(WX0,WX1,WZ0,WZ1,0,P0,m.slab); block(BX0,BX1,BZ0,BZ1,0,P0,m.slab); add(cy(DR+.3,DR+.3,P0,40),m.slab,DX,P0/2,DZ);
  [[face('x',EX1),EZ0,EZ1],[face('z',WZ1),WX0,WX1],[flip(face('x',BX0)),BZ0,BZ1],[flip(face('z',BZ0)),BX0,EX1]].forEach(([F,a,b])=>skin(F,a+.05,b-.05,.02,P0,conc));
  ringPosts(DX,DZ,DR-.5,16,P0,fy(1)); ringPlates(DX,DZ,DR-.2,[fy(1)],{skip:(x,z,y,t)=>Math.sin(t*1.0+.6)<-.1}); posts(EX0+.5,EX1-.5,EZ0+.5,EZ1-.5,P0,fy(1)*.9,{sp:4.6,skip:(x,z)=>z>-6});
  // lift core of the pylon poured to the first floor
  { const g=H.group(DX,0,DZ); g.rotation.y=-PI/4; const L=[]; bb(L,PY0,PY1,P0,fy(1)+1.2,-PW+.3,PW-.3,shade(CON[0],.06)); for(let i=0;i<5;i++) bb(L,PY0+.3+i*.6,PY0+.4+i*.6,fy(1)+1.2,fy(1)+2.2,-PW+.4,-PW+.5,[120,80,60]); add(H.merge(L),K.paint,0,0,0,g); }
  { const L=[]; for(let k=0;k<5;k++) bb(L,-12,-4,P0+k*.18,P0+k*.18+.14,-14+k*.05,-12+k*.05,[120,78,58]); for(let k=0;k<4;k++) bb(L,-12,-7,P0+k*.12,P0+k*.12+.1,-8,-5.6,shade([206,176,124],.1)); [[EX1-.4,EZ0+.4],[WX0+.4,WZ1-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,P0,P0+1.6,z-.12,z+.12,YEL)); mesh(L,K.paint); }
  siteboard(14.5,-6,P0);
},

// 2: concrete frame of every mass, floor by floor; the drum's slabs stacked to the crown, pylon core above it, scaffold on the east wing
build2(H){
  const {m,block,face,skin,CONC,siteboard,scaffold,bb,mesh,shade,pick,add,cy,PI,at,GEO}=H, K=kit(H), {flip,CON,ringPosts,posts,ringPlates,plates,courses,ribbon,storeys,base}=K, conc={tw:2.3,th:.6,cols:CONC,mt:m.any};
  block(EX0,EX1,EZ0,EZ1,0,P0,m.slab); block(WX0,WX1,WZ0,WZ1,0,P0,m.slab); block(BX0,BX1,BZ0,BZ1,0,P0,m.slab); add(cy(DR+.3,DR+.3,P0,40),m.slab,DX,P0/2,DZ);
  const ys=n=>Array.from({length:n},(_,i)=>fy(i+1));
  ringPosts(DX,DZ,DR-.5,18,P0,DE); ringPosts(DX,DZ,3,6,P0,DE); ringPlates(DX,DZ,DR+.3,ys(DN)); ringPosts(DX,DZ,R2-.4,12,DE,C2); ringPlates(DX,DZ,R2,[C2]); ringPosts(DX,DZ,R3-.4,8,C2,C3); K.ringFrame(DX,DZ,R3+1.15,.35,0,2*PI,C3,CAPH); K.ringFrame(DX,DZ,DR+1.05,R2+.05,0,2*PI,DE,1.15);
  const inEc=(x,z)=>Math.hypot(x-(EX1-ER),z-(EZ0+ER))>ER&&x>EX1-ER&&z<EZ0+ER, inWc=(x,z)=>Math.hypot(x-(WX0+WR),z-(WZ1-WR))>WR&&x<WX0+WR&&z>WZ1-WR;
  posts(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,P0,EE,{sp:4.6,skip:inEc}); plates(EX0,EX1,EZ0,EZ1,ys(EN),{skip:(x,z)=>inEc(x,z)||inD(x,z)});
  posts(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,P0,WE,{sp:4.6,skip:inWc}); plates(WX0,WX1,WZ0,WZ1,ys(WN),{skip:(x,z)=>inWc(x,z)||inD(x,z)});
  posts(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,P0,BE,{sp:5}); plates(BX0,BX1,BZ0,BZ1,ys(BN));
  // pylon core rising past the crown in fresh concrete, rebar sticking out of its top
  { const g=H.group(DX,0,DZ); g.rotation.y=-PI/4; const L=[]; bb(L,PY0,PY1,P0,PH-4,-PW+.3,PW-.3,shade(CON[0],.06)); for(let i=0;i<6;i++) bb(L,PY0+.3+i*.55,PY0+.38+i*.55,PH-4,PH-3,-PW+.4,-PW+.48,[120,80,60]); add(H.merge(L),K.paint,0,0,0,g); }
  // first stucco and glass on the west wing's ground floors, scaffold up the sunlit face of the east wing
  const F=face('z',WZ1); storeys(F,WX0+WR,5.2,2,{wins:[[WX0+WR+.4,SW[0]-.6],[SW[1]+.6,4.9]],brow:0}); base(F,WX0+WR,5.2);
  scaffold(face('x',EX1),EZ0+ER,5,EE-1.5,.4);
  { const L=[]; for(let k=0;k<5;k++) bb(L,-12,-4,BE+k*.18,BE+k*.18+.14,-14+k*.05,-12+k*.05,[120,78,58]); mesh(L,K.paint); }
  siteboard(14.5,-6,P0);
},

// 3: wings closed and glazed, drum clad to the seventh floor with scaffold round the rest, crown rings still bare frame, pylon without its steps or mast
build3(H){
  const {m,face,block,bb,mesh,shade,pick,add,cy,PI,at,GEO,trim,scaffold,siteboard,group}=H, K=kit(H), {flip,paint,courses,ring,ringGlass,ringSlab,ringRail,ringTrim,ribbon,glassBlock,storeys,base,ringPosts,ringPlates,pave,CON}=K;
  // east wing
  { const cx=EX1-ER, cz=EZ0+ER; block(EX0,cx,EZ0,EZ1,0,EE,m.black); block(cx,EX1,cz,EZ1,0,EE,m.black); add(cy(ER,ER,EE,24),m.black,cx,EE/2,cz); const F=face('x',EX1);
    storeys(F,cz,5.4,EN,{wins:[[cz+.4,SE[0]-.6],[SE[1]+.6,5.0]],gaps:[[SE[0]-.4,SE[1]+.4]]}); base(F,cz,5.4,[[SE[0]-.4,SE[1]+.4,0,9]]); glassBlock(F,SE[0]+.2,SE[1]-.2,P0+1,EE-1.4); { const L=[]; [SE[0]-.4,SE[1]-.2].forEach(s=>F.bb(L,s,s+.6,0,EE,0,.55,W)); mesh(L,paint); }
    for(let f=0;f<EN;f++){ const y=fy(f); ringGlass(cx,cz,ER,PI/2,PI,y+.95,y+2.65,{pw:1.25}); ring(cx,cz,ER,PI/2,PI,f?y:P0+.9,y+.95); ring(cx,cz,ER,PI/2,PI,y+2.65,y+FL); if(f>0) ringSlab(cx,cz,ER,ER+1.6,PI/2-.02,PI+.02,y-.05,.25,CON[0]); }
    storeys(flip(face('z',EZ0)),EX0,cx,EN,{wins:[[EX0+.6,cx-.4]],brow:0}); K.eave(F,cz,SE[0]-.4,EE); K.ringTile(cx,cz,ER+1.0,ER,PI/2,PI,EE-.5,.65); pave(EX0,EX1-.35,EZ0+.35,EZ1,EE,(x,z)=>Math.hypot(x-cx,z-cz)>ER-.4&&x>cx&&z<cz); trim(F,cz,SE[0]-.4,EE+.2,.45); }
  // west wing, back block
  { const cx=WX0+WR, cz=WZ1-WR; block(cx,WX1,WZ0,WZ1,0,WE,m.black); block(WX0,cx,WZ0,cz,0,WE,m.black); add(cy(WR,WR,WE,24),m.black,cx,WE/2,cz); const F=face('z',WZ1);
    storeys(F,cx,5.2,WN,{wins:[[cx+.4,SW[0]-.6],[SW[1]+.6,4.9]],gaps:[[SW[0]-.4,SW[1]+.4]]}); base(F,cx,5.2); courses(F,SW[0]-.4,SW[1]+.4,P0,WE,{th:.66,lmin:.6,lmax:1.0});
    for(let f=0;f<WN;f++){ const y=fy(f); ringGlass(cx,cz,WR,-PI/2,0,y+.95,y+2.65,{pw:1.25}); ring(cx,cz,WR,-PI/2,0,f?y:P0+.9,y+.95); ring(cx,cz,WR,-PI/2,0,y+2.65,y+FL); }
    storeys(flip(face('x',WX0)),WZ0,cz,WN,{wins:[[WZ0+.6,cz-.5]],brow:0}); pave(WX0+.35,WX1,WZ0+.35,WZ1-.35,WE,(x,z)=>(Math.hypot(x-cx,z-cz)>WR-.4&&x<cx&&z>cz)||inD(x,z)); trim(F,cx,SW[0]-.4,WE+.2,.45); }
  block(BX0,BX1,BZ0,BZ1,0,BE,m.black); storeys(flip(face('x',BX0)),BZ0+.05,BZ1-.05,BN,{wins:[[-16.6,-9.6],[-7.6,.6]],brow:0}); storeys(flip(face('z',BZ0)),BX0+.05,BX1-.05,BN,{wins:[[-16.6,-9.6],[-7.6,.6]],brow:0}); pave(BX0+.4,BX1,BZ0+.4,BZ1,BE);
  // drum: clad and glazed to the seventh floor, bare slabs and columns above, scaffold round the sunlit side
  { const out=(x,z)=>inE(x,z,-.05)||inW(x,z,-.05), T0=-PI*.45, T1=PI*1.2, front=PI/4, skipF=(x,z)=>out(x,z)||Math.abs(Math.atan2(x-DX,z-DZ)-front)<.2, CL=7;
    add(cy(DR,DR,fy(CL),40),m.black,DX,fy(CL)/2,DZ); for(let f=0;f<CL;f++){ const y=fy(f); ringGlass(DX,DZ,DR,T0,T1,y+.95,y+2.65,{skip:skipF}); ring(DX,DZ,DR,T0,T1,f?y:P0+.9,y+.95,{skip:skipF}); ring(DX,DZ,DR,T0,T1,y+2.65,y+FL,{skip:skipF}); if(f>0) ringSlab(DX,DZ,DR,DR+.9,T0,T1,y+2.75,.16,W,{skip:skipF}); }
    ringPlates(DX,DZ,DR+.3,[fy(8),fy(9)]); ringPosts(DX,DZ,DR-.5,18,fy(CL),DE); ringPosts(DX,DZ,R2-.4,12,DE,C2); ringPlates(DX,DZ,R2,[C2]); ringPosts(DX,DZ,R3-.4,8,C2,C3); K.ringFrame(DX,DZ,DR+1.05,R2+.05,0,2*PI,DE,1.15); K.ringFrame(DX,DZ,R3+1.15,.35,0,2*PI,C3,CAPH); K.ringTile(DX,DZ,R3+1.15,.35,PI*.75,PI*1.9,C3+.12,CAPH,{cap:0,back:0});
    // ring scaffold on the front quarter: standards, ledgers and plank decks
    { const L=[],r0=DR+1.2,r1=DR+2.1; for(let i=0;i<=8;i++){ const t=-.1+i*.22; [r0,r1].forEach(r=>{ const [x,z]=K.P(DX,DZ,r,t); bb(L,x-.07,x+.07,0,DE+1,z-.07,z+.07,[176,182,186]); }); if(i<8) for(let y=fy(2);y<=DE;y+=FL){ const tm=t+.11,[x,z]=K.P(DX,DZ,(r0+r1)/2,tm); L.push([at(GEO(2*((r0+r1)/2)*Math.sin(.11)+.04,.1,r1-r0+.1),x,y,z,0,tm,0),shade([196,150,92],.2)]); } } mesh(L,paint); } }
  // pylon clad to the top of the drum, core above it, no steps or mast yet
  { const g=group(DX,0,DZ); g.rotation.y=-PI/4; const L=[],F=face('x',PY1); bb(L,PY0,PY1,0,DE,-PW,PW,[20,20,20]); bb(L,PY0+.3,PY1-.3,DE,PH-4,-PW+.3,PW-.3,shade(CON[0],.06)); for(let j=0;j<Math.round(DE/.82);j++) for(let k=0;k<4;k++){ const y=j*.82; if(y>4.4&&k>0&&k<3) continue; F.bb(L,-PW+k*1.3+.03,-PW+(k+1)*1.3-.03,y+.03,y+.79,.04,.14,shade(pick(CREAM),.1)); } add(H.merge(L),paint,0,0,0,g); }
  siteboard(14.5,-6,0);
},

// destroyed 1: burnt-out concrete skeleton, slabs and eyebrows still stacked round the drum, upper floors fallen on the far side, pylon snapped
destroyed1(H){
  const {m,face,bb,mesh,shade,pick,add,cy,PI,at,GEO,scorch,group,BURNT,trim,R,J,bg}=H, K=kit(H), {flip,paint,ringPosts,SOOT}=K;
  scorch(EX0,EX1,EZ0,EZ1); scorch(WX0,WX1,WZ0,WZ1); scorch(BX0,BX1,BZ0,BZ1); scorch(DX-DR,DX+DR,DZ-DR,DZ+DR);
  const LO=[152,122,94], HI=[46,40,36], o={lo:LO,hi:HI}, CONB=[[118,112,104],[100,96,90],[132,126,116],[88,84,80]];
  const rib=(s0,s1,n)=>{ const o=[]; for(let f=0;f<n;f++) for(let a=s0+.8;a<s1-1.2;a+=4.1) o.push([a,Math.min(s1-.8,a+3.4),fy(f)+.95,fy(f)+2.65]); return o; };
  const inEc=(x,z)=>Math.hypot(x-(EX1-ER),z-(EZ0+ER))>ER&&x>EX1-ER&&z<EZ0+ER, inWc=(x,z)=>Math.hypot(x-(WX0+WR),z-(WZ1-WR))>WR&&x<WX0+WR&&z>WZ1-WR;
  // drum: the sunlit prow still stands six and seven floors high, torn down in steps to two floors at the back
  const dh=t=>{ const a=((t-PI/4)%(2*PI)+3*PI)%(2*PI)-PI; return Math.max(fy(2),fy(7.4)-Math.abs(a)*fy(2.6)+Math.sin(t*2.7+1)*2.4); };
  const dhole=(t,y,r=DR)=>{ const f=Math.floor((y-P0)/FL), yy=y-fy(f), u=(((t*r)/4.1)%1+1)%1; return f>=0&&yy>.95&&yy<2.65&&u>.18; };
  rring(H,DX,DZ,DR,-PI*.45,PI*1.2,dh,{...o,holes:dhole,skip:(x,z)=>inE(x,z,-.05)||inW(x,z,-.05)});
  // eyebrow slabs only where the wall behind still reaches, many snapped off
  for(let f=1;f<8;f++){ const y=fy(f); K.ringSlab(DX,DZ,DR+.2,DR+.9,-PI*.45,PI*1.2,y+2.75,.16,[112,108,100],{skip:(x,z)=>inE(x,z,-.05)||inW(x,z,-.05)||y+3.2>dh(Math.atan2(x-DX,z-DZ))||R()<.35,mt:m.any,v:.12}); }
  // floors of the drum: whole under the standing prow, torn and hanging toward the fallen back
  rfloors(H,DX,DZ,DR-.3,Array.from({length:7},(_,i)=>fy(i+1)),(x,z,y,t)=>{ const v=(dh(t)-y)/4+.25*Math.sin(x*.5+z*.3); return v>1?1:v>.35?(v-.35)/.65:0; },CONB);
  ringPosts(DX,DZ,DR-.9,14,P0,t=>R()<.35?P0:dh(t)-1-R()*3,{cols:CONB});
  // wings: outer walls ragged, the east wing's rounded corner left standing nearly to its top floor, its run behind fallen
  const eh=prof([[-13,fy(5.6)],[-9,fy(3.2)],[-5,fy(1.6)],[-1,fy(2.8)],[5,fy(4.2)]]);
  rwall(H,face('x',EX1),EZ0+ER,5,eh,{...o,holes:rib(EZ0+ER,5,EN)});
  rring(H,EX1-ER,EZ0+ER,ER,PI/2,PI,t=>fy(6.2)-(t-PI/2)*fy(1.4),{...o,holes:(t,y)=>dhole(t,y,ER)});
  rwall(H,flip(face('z',BZ0)),BX0,EX1-ER,prof([[-18,fy(2.4)],[-12,fy(1.2)],[-6,fy(3.0)],[0,fy(1.6)],[5,fy(3.8)],[11,fy(5.2)]]),{...o,holes:rib(BX0,EX1-ER,6)});
  rwall(H,flip(face('x',BX0)),BZ0,WZ1-WR,prof([[-18,fy(2.8)],[-10,fy(1.4)],[-3,fy(3.2)],[4,fy(2.0)],[11,fy(3.4)]]),{...o,holes:rib(BZ0,WZ1-WR,5)});
  rring(H,WX0+WR,WZ1-WR,WR,-PI/2,0,t=>fy(3.4)-(t+PI/2)*fy(.8),{...o,holes:(t,y)=>dhole(t,y,WR)});
  rwall(H,face('z',WZ1),WX0+WR,5,prof([[-13,fy(2.6)],[-8,fy(1.2)],[-3,fy(2.4)],[1,fy(1.4)],[5,fy(3.2)]]),{...o,holes:rib(WX0+WR,5,WN)});
  // wing floors: broken plates at uneven heights, more of them left near the standing walls
  { const nz=(x,z)=>.5+.28*Math.sin(x*.41+.6)+.22*Math.sin(z*.33+x*.17)+.15*Math.sin(z*.7-1);
    floors(H,EX0+.4,EX1-.4,EZ0+.4,DZ-DR+1,Array.from({length:4},(_,i)=>fy(i+1)),(x,z,y)=>{ if(inEc(x,z)||y>eh(z)-1.2) return 0; const v=nz(x,z)-.15+(eh(z)-y)/5; return v>.95?1:v>.55?(v-.55)/.4:0; },CONB);
    floors(H,WX0+.4,DX-DR+1,WZ0+.4,WZ1-.4,Array.from({length:5},(_,i)=>fy(i+1)),(x,z,y)=>{ if(inWc(x,z)) return 0; const v=nz(x,z)-(y-fy(1))/8; return v>.75?1:v>.45?(v-.45)/.3:0; },CONB);
    floors(H,BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,[fy(1),fy(2),fy(3)],(x,z,y)=>{ const v=nz(x,z)-(y-fy(1))/7; return v>.7?1:v>.42?(v-.42)/.28:0; },CONB); }
  K.posts(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,P0,(x,z)=>R()<.3?P0:Math.min(eh(z),fy(4))-R()*4,{sp:4.6,skip:inEc,cols:CONB}); K.posts(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,P0,(x,z)=>R()<.35?P0:fy(2.4)-R()*4,{sp:4.6,skip:inWc,cols:CONB});
  // pylon snapped at two thirds, soot rising up its broken shaft; a scrap of team band left on it
  { const g=group(DX,0,DZ); g.rotation.y=-PI/4; const L=[],F=face('x',PY1); for(let k=0;k<4;k++){ const top=fy(7)+[2.5,-.8,1.4,-2.2][k]; for(let y=0;y<top;y+=.82) bb(L,PY1-.5,PY1,y,Math.min(top,y+.82)-.04,-PW+k*1.3+.03,-PW+(k+1)*1.3-.03,shade(mixc(LO,HI,y/top*.9+J(.2)+(y>top-1.5?.3:0)),.04)); } [-PW,PW].forEach((z,i)=>{ const top=fy(6)-[0,3.4][i]; for(let y=0;y<top;y+=.82) bb(L,PY0+.6,PY1,y,Math.min(top,y+.82)-.04,z-.25,z+.25,shade(mixc(LO,HI,y/top*.9+J(.2)),.04)); }); add(H.merge(L),m.any,0,0,0,g); const T=[]; F.bb(T,-PW,-PW+1.2,fy(5)-.3,fy(5)+.2,.1,.5,[255,255,255]); add(H.merge(T.map(e=>e[0])),m.team,0,0,0,g); }
  // the crown's tiled cap, burnt and holed, dropped askew onto the drum; torn eaves on the standing corner
  { const g=group(0,0,0); K.into(g,()=>{ const BT=K.C.BURNTILE(K.JT),cov=(t,q)=>Math.sin(t*3+q*4)+Math.cos(t*5-q*3)>-.35; K.ringTile(0,0,R3+1.15,.5,0,2*PI,0,3.2,{cols:BT,cover:cov,back:0,cap:0}); K.ringFrame(0,0,R3+1.1,.4,0,2*PI,-.1,3.2,{q:[52,44,38]}); }); g.position.set(DX-1.2,fy(5.2),DZ-1.4); g.rotation.set(-.3,.4,.22); }
  tileheap(H,K.C,EX0,EX1-.5,EZ0+3,EZ1,90,K.JT,4); tileheap(H,K.C,WX0+1,WX1,WZ0,WZ1-.5,80,K.JT,3.4);
  // heaps inside and slumped against every wall foot
  heap(H,EX0+.5,EX1-.5,EZ0+.5,EZ1-.5,3.4,130,{ember:.08}); heap(H,WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.2,130,{ember:.08}); heap(H,BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.4,110); heap(H,DX-DR+1,DX+DR-1,DZ-DR+1,DZ+DR-1,5,130,{ember:.1});
  { const C=[[168,130,98],[136,110,88],[96,90,82],[62,60,56],[186,178,162]]; spill(H,'x',EX1,EZ0+ER,4,1,1.8,90,C,1.0); spill(H,'z',BZ0,BX0,EX1-ER,-1,1.6,110,C,1.0); spill(H,'x',BX0,BZ0,WZ1-WR,-1,1.6,100,C,1.0); spill(H,'z',WZ1,WX0+WR,4,1,1.6,70,C,1.0);
    const D=[]; for(let i=0;i<70;i++){ const t=PI*(-.1+R()*.75), d=Math.pow(R(),1.4)*1.1, x=DX+Math.sin(t)*(DR+d), z=DZ+Math.cos(t)*(DR+d); D.push([lift(at(GEO(.5+R()*1.1,.18+R()*.3,.4+R()*.9),x,Math.max(.12,2.2*(1-d/1.1)*(.3+R()*.7)),z,J(.8),R()*3,J(.8))),shade(pick(C),.2)]); } mesh(D); }
},

// destroyed 2: a low ring of drum wall in the heap, the pylon's stump, slabs pancaked over the wings
destroyed2(H){
  const {m,face,bb,mesh,shade,pick,add,PI,scorch,rubble,broken,group,BURNT}=H, K=kit(H), {flip,ringBroken,plates,SOOT}=K;
  scorch(EX0,EX1,EZ0,EZ1); scorch(WX0,WX1,WZ0,WZ1); scorch(BX0,BX1,BZ0,BZ1); scorch(DX-DR,DX+DR,DZ-DR,DZ+DR);
  ringBroken(DX,DZ,DR,-PI*.45,PI*1.2,t=>1.6+Math.max(0,Math.sin(t*2.1))*3,{skip:(x,z)=>inE(x,z,-.05)||inW(x,z,-.05)});
  { const L=[]; for(let i=0;i<14;i++){ const x=EX0+1+H.R()*(EX1-EX0-2),z=EZ0+1+H.R()*(EZ1-EZ0-2); bb(L,x-1.6,x+1.6,.4+H.R()*2.2,.75+H.R()*2.2,z-1.4,z+1.4,shade(pick(SOOT),.2)); } for(let i=0;i<10;i++){ const x=WX0+1+H.R()*(WX1-WX0-2),z=WZ0+1+H.R()*(WZ1-WZ0-2); bb(L,x-1.6,x+1.6,.4+H.R()*2,.75+H.R()*2,z-1.4,z+1.4,shade(pick(SOOT),.2)); } mesh(L); }
  { const g=group(DX,0,DZ); g.rotation.y=-PI/4; const L=[]; for(let k=0;k<4;k++){ const top=[7.5,5.2,8.4,4.6][k]; for(let y=0;y<top;y+=1.7) bb(L,PY0+.4,PY1,y,Math.min(top,y+1.7)-.04,-PW+k*1.3+.03,-PW+(k+1)*1.3-.03,shade(pick(BURNT),.3)); } add(H.merge(L),m.any,0,0,0,g); }
  { const A=[...BURNT,[160,122,90],[140,106,80],[186,178,162],[132,120,106]]; rubble(EX0,EX1,EZ0,EZ1,3.7,60,{cols:A}); rubble(WX0,WX1,WZ0,WZ1,3.5,60,{cols:A}); rubble(DX-DR,DX+DR,DZ-DR,DZ+DR,5.6,60,{cols:A}); [[EX0,EX1,EZ0,EZ1],[WX0,WX1,WZ0,WZ1],[DX-DR+1,DX+DR-1,DZ-DR+1,DZ+DR-1]].forEach(q=>K.C.tilefall(...q,70,K.JT,2.4)); }
  rubble(EX0,EX1,EZ0,EZ1,3.6,180); rubble(WX0,WX1,WZ0,WZ1,3.4,170); rubble(BX0,BX1,BZ0,BZ1,2.8,130); rubble(DX-DR,DX+DR,DZ-DR,DZ+DR,5.5,170);
},
}); }
