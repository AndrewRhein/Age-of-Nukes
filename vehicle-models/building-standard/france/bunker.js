// French machine gun bunker (fr-bunker), 2 × 2 tiles: the same plan as `bunker`. Kept: the low battered casemate with chamfered cheeks, the grassed
// mound behind it, the long embrasure with its machine gun looking out over the sunny side, the side door behind the entrance trench, vents, net, lot.
// French: a block of the Maginot Line. Smooth pale concrete cast in tall lifts with well rounded corners and a domed carapace, a wide steel gun
// turret under a low mushroom cap, a tall cast-steel observation cloche beside it, a stone-lined trench with iron rails, the sign BLOC 4.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const CB=[[6.6,-2.9],[6.6,2.9],[4.0,5.2],[-3.6,5.2],[-3.6,-5.2],[4.0,-5.2]];   // casemate foot (plan x,z); edges 0 front, 1 front +Z cheek, 2 +Z side, 3 back, 4 -Z side, 5 front -Z cheek
const CH=3.6, BAT=.85, CAPH=.95;                                               // wall height, batter (inset at the top), roof cap height
const SL=[1.65,2.3], SLU=[.12,.88];                                           // embrasure: height band and span along the front face
const MB=[[-8.4,-8.3],[-1.5,-8.3],[-1.5,8.3],[-8.4,8.3]], MT=[[-5.4,-4.4],[-2.7,-4.4],[-2.7,4.4],[-5.4,4.4]], MH=5.0;   // earth mound behind
const DX=[-.6,1.4], DZ=[4.35,5.7], DH=3.3, SILL=.9;                           // door portal on the +Z side, raised sill
const TR=[-1.25,1.95], TZ1=8.2;                                                // trench between retaining walls (x), out to z
const WING=[[1.95,4.9],[5.0,8.0],1.35];                                         // low earth wing beyond the trench: x, z, height

// ---------- geometry helpers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function pan(H,L,C,r,off,q,k=.04){ const {THREE}=H; const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),Fr=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.02)),p=[];
  quad(p,Fr[0],Fr[1],Fr[2],Fr[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],Fr[j],Fr[i],[0,1,2].map(e=>(Fr[i][e]+Fr[j][e])/2-c[e])); } L.push([geo(THREE,p),q]); }
function grid(H,L,C,nu,nv,r,cols,{off=.12,stag=1,skip=null,k=.035,sh=.2}={}){ const P=(u,v)=>[0,1,2].map(i=>(C[0][i]*(1-u)+C[1][i]*u)*(1-v)+(C[3][i]*(1-u)+C[2][i]*u)*v);
  for(let j=0;j<nv;j++){ const s=stag&&j%2?.5:0,v0=j/nv,v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const u0=Math.max(0,(i+s)/nu),u1=Math.min(1,(i+1+s)/nu); if(u1-u0<.2/nu) continue; if(skip&&skip((u0+u1)/2,(v0+v1)/2)) continue; pan(H,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,H.shade(H.pick(cols),sh),k); } } }
// bilinear sub-quad of a face
const sub=(C,u0,u1,v0,v1)=>{ const P=(u,v)=>[0,1,2].map(i=>(C[0][i]*(1-u)+C[1][i]*u)*(1-v)+(C[3][i]*(1-u)+C[2][i]*u)*v); return [P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)]; };
// move every vertex of a convex polygon outward by d
function offsetPoly(P,d){ const n=P.length, cx=P.reduce((a,p)=>a+p[0],0)/n, cz=P.reduce((a,p)=>a+p[1],0)/n; return P.map((p,i)=>{ const a=P[(i+n-1)%n],b=P[(i+1)%n], e1=[p[0]-a[0],p[1]-a[1]],e2=[b[0]-p[0],b[1]-p[1]], N=e=>{ const l=Math.hypot(...e); let q=[e[1]/l,-e[0]/l]; const m=[(p[0]-cx),(p[1]-cz)]; if(q[0]*m[0]+q[1]*m[1]<0) q=[-q[0],-q[1]]; return q; }, n1=N(e1),n2=N(e2), s=[n1[0]+n2[0],n1[1]+n2[1]], k=d/(1+n1[0]*n2[0]+n1[1]*n2[1]); return [p[0]+s[0]*k,p[1]+s[1]*k]; }); }
const CT=offsetPoly(CB,-BAT), CR0=offsetPoly(CT,.3), CR1=offsetPoly(CT,-.75);
// a face of the casemate as four corners (foot to head)
const wallC=(i,y0=0,y1=CH)=>{ const j=(i+1)%6, f0=y0/CH, f1=y1/CH, L=(A,B,f)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]; const a0=L(CB[i],CT[i],f0),b0=L(CB[j],CT[j],f0),a1=L(CB[i],CT[i],f1),b1=L(CB[j],CT[j],f1); return [[a0[0],y0,a0[1]],[b0[0],y0,b0[1]],[b1[0],y1,b1[1]],[a1[0],y1,a1[1]]]; };
const outN=i=>{ const j=(i+1)%6, e=[CB[j][0]-CB[i][0],CB[j][1]-CB[i][1]], l=Math.hypot(...e); let n=[e[1]/l,-e[0]/l]; const mx=(CB[i][0]+CB[j][0])/2-1.0, mz=(CB[i][1]+CB[j][1])/2; if(n[0]*mx+n[1]*mz<0) n=[-n[0],-n[1]]; return [n[0],.24,n[1]]; };
const RND=1.05;                                   // how far the rounded corners reach along each face
// plan with rounded corners: every sharp corner becomes a short curve of four points. K = corners left sharp
function roundPoly(P,r=RND){ const out=[]; P.forEach((p,i)=>{ const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],q=(t)=>{ const l=Math.hypot(t[0]-p[0],t[1]-p[1]); return [p[0]+(t[0]-p[0])*r/l,p[1]+(t[1]-p[1])*r/l]; },A=q(a),B=q(b); for(let k=0;k<4;k++){ const t=k/3,u=1-t; out.push([A[0]*u*u+2*p[0]*u*t+B[0]*t*t,A[1]*u*u+2*p[1]*u*t+B[1]*t*t]); } }); return out; }
const CUP=[2.55,1.35,1.5];                       // steel gun turret: x, z, radius of its cap
const GFM=[2.5,-2.05,.92];                       // observation cloche: x, z, radius
const kit=H=>H.frKit||(H.frKit=FR(H));
// cast lid: rings from the eave up over a rounded shoulder: [offset from the wall head, height above it]
const LID=[[.3,0],[.36,.3],[.24,.6],[-.12,.82],[-.7,.95],[-1.5,.98]];
const front=x=>6.6-BAT*(x/CH);   // front face x at height y
// height of the earth mound's surface at (x,z): the layer it lies on, back through the slope profile
const moundY=(x,z)=>{ const f=Math.max(0,Math.min(1,(x+8.4)/3.0,(8.3-Math.abs(z))/3.9,(-1.5-x)/1.2)), P=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++) if(f<=P[k+1][1]) return MH*(P[k][0]+(P[k+1][0]-P[k][0])*(f-P[k][1])/(P[k+1][1]-P[k][1])); return MH; };

registerBuilding({ id:'fr-bunker', name:'French machine gun bunker', role:'Suppresses infantry, holds four soldiers · 2 × 2 tiles', dist:44, ty:2.6, seed:521,
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

// cast steel cap in lapped segments: a flattened half ball of radius r, flat = height share, foot at y
function domeCap(H,g,y,r,flat,burnt=0){ const {THREE,at,shade,pick,PI,m,add}=H, L=[], q=burnt?[[62,64,60],[52,53,49],[72,72,66]]:STEELQ; for(let k=0;k<12;k++) for(let j=0;j<3;j++) L.push([at(new THREE.SphereGeometry(r,2,2,k/12*2*PI,2*PI/12*.975,.06+j*.51,.49).scale(1,flat,1),0,y,0),shade(pick(q),.12)]); L.push([at(H.cy(r*.98,r*.96,.14,24),0,y-.05,0),shade(q[1],.05)]); g.add(H.mesh(L)); add(new THREE.SphereGeometry(r-.04,18,8,0,2*PI,0,PI/2).scale(1,flat,1),m.black,0,y,0,g); }
const STEELQ=[[108,116,112],[99,107,103],[118,126,121]];
// the retractable gun turret, raised: steel collar plates in the concrete, a drum with twin guns, a wide mushroom cap
function gunturret(H,x,y,z,r){ const {at,GEO,cy,shade,pick,PI,m,add,group}=H, g=group(x,y,z), L=[], B=[]; add(cy(r+.75,r+.9,.16,24),m.slab,0,.05,0,g); for(let k=0;k<12;k++){ const t=(k+.5)/12*2*PI; L.push([at(GEO(.52,.16,2*(r+.6)*Math.tan(PI/12)-.05),Math.cos(t)*(r+.36),.17,Math.sin(t)*(r+.36),0,-t,-.12),shade(pick(STEELQ),.1)]); }
  add(cy(r-.12,r-.12,.8,20),m.black,0,.45,0,g); for(let k=0;k<16;k++){ const t=k/16*2*PI; if(k===0||k===1||k===15) continue; L.push([at(GEO(.1,.42,2*(r-.02)*Math.tan(PI/16)-.03),Math.cos(t)*(r-.06),.52,Math.sin(t)*(r-.06),0,-t,0),shade(pick(STEELQ),.1)]); }
  [-1,1].forEach(s=>{ L.push([at(cy(.13,.13,.7,10),r+.1,.55,s*.32,0,0,PI/2),[70,76,72]],[at(cy(.075,.075,1.1,8),r+.75,.55,s*.32,0,0,PI/2),[40,42,41]],[at(cy(.11,.11,.2,8),r+1.25,.55,s*.32,0,0,PI/2),[32,34,33]]); L.push([at(GEO(.12,.42,.2),r-.08,.52,s*.68),STEELQ[0]]); }); L.push([at(GEO(.12,.12,1.5),r-.06,.76,0),STEELQ[1]],[at(GEO(.12,.1,1.5),r-.06,.33,0),STEELQ[1]]); g.add(H.mesh(L)); domeCap(H,g,.78,r+.12,.42);
  const P=[]; for(let k=0;k<6;k++){ const t=k/6*2*PI+.3; P.push([at(cy(.09,.09,.1,7),Math.cos(t)*r*.72,.78+(r+.12)*.42*.74,Math.sin(t)*r*.72),[84,92,88]]); } P.push([at(cy(.22,.26,.12,10),0,.8+(r+.12)*.42,0),STEELQ[1]]); g.add(H.mesh(P)); }
// tall observation cloche: thick cast cylinder with three deep slots, domed head, periscope
function cloche(H,x,y,z,r){ const {at,GEO,cy,shade,pick,PI,m,add,group}=H, g=group(x,y,z), L=[], B=[]; add(cy(r+.4,r+.6,.2,20),m.slab,0,.06,0,g); add(cy(r-.06,r-.06,1.0,16),m.black,0,.55,0,g); const n=12; for(let k=0;k<n;k++){ const t=k/n*2*PI, w=2*r*Math.tan(PI/n)-.02, slot=[0,3,10].includes(k), pl=(h0,h1,d,ww)=>L.push([at(GEO(d,h1-h0,ww),Math.cos(t)*(r-.02),(h0+h1)/2,Math.sin(t)*(r-.02),0,-t,0),shade(pick(STEELQ),.1)]);
    if(slot){ pl(.12,.42,.2,w); pl(.86,1.08,.2,w); [-1,1].forEach(o=>L.push([at(GEO(.3,.46,.13),Math.cos(t)*(r+.02)-Math.sin(t)*o*w*.42,.64,Math.sin(t)*(r+.02)+Math.cos(t)*o*w*.42,0,-t,0),shade(STEELQ[2],.08)])); B.push([at(GEO(.06,.42,w*.7),Math.cos(t)*(r-.06),.64,Math.sin(t)*(r-.06),0,-t,0),[12,13,14]]); } else pl(.12,1.08,.16,w); }
  L.push([at(cy(.09,.09,.6,8),-.2,1.05+r*.8+.2,0),[74,82,78]],[at(GEO(.26,.22,.2),-.16,1.05+r*.8+.5,0),[66,74,70]]); g.add(H.mesh(L)); g.add(H.mesh(B,m.black)); domeCap(H,g,1.08,r+.05,.8); }

function draw(H,st){
  const mesh=(L,mt)=>L.length?H.mesh(L,mt):null;
  const {THREE,m,add,bx,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,CONC,YEL,frustum,tufts,sandbags,siteboard,scaffold,broken,rubble,scorch,BURNT,PRIMER,group,hazard,pipe}=H;
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2;
  const C=kit(H), BC=[[196,189,170],[187,180,161],[205,198,180],[179,172,154],[192,184,164]], STL=[[96,104,100],[88,96,93],[104,112,108]], LGS=ruin?C.burn(C.LIME):C.LIME, CC=ruin?[...BC,...BC,...BURNT]:BC, GRASS=m._berm||(m._berm=m.W(0xffffff,{t:'grass',occ:.3,amb:.5,gain:1.02})), SOIL=m._soil||(m._soil=m.W(0x8c7458,{t:'stucco',occ:.3,amb:.6,gain:1.1,amt:.7})), EARTH=(done||d1||d2)?GRASS:SOIL, BSLAB=m._bslab||(m._bslab=m.W(0x8e8a84,{t:'slabM',gain:1.0}));
  if(ruin) scorch(-5,6.8,-6.5,6.5);

  // ---------- earth mound behind and the low wings at the sides ----------
  { const mh=b1||b2?0:b3?2.4:d2?.9:MH, lay=(f)=>MB.map((p,i)=>[p[0]+(MT[i][0]-p[0])*f,p[1]+(MT[i][1]-p[1])*f]); const prof=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++){ const ya=prof[k][0]*MH, yb=Math.min(mh,prof[k+1][0]*MH); if(yb<=ya) break; const fa=prof[k][1], fb=prof[k][1]+(prof[k+1][1]-prof[k][1])*(yb-ya)/(prof[k+1][0]*MH-ya); frustum(lay(fa),lay(fb),ya,yb,EARTH); }
    if(!b1&&!b2&&!b3){ const wh=d2?.7:WING[2]; frustum([[WING[0][0],WING[1][0]],[WING[0][1],WING[1][0]],[WING[0][1],WING[1][1]],[WING[0][0],WING[1][1]]],[[WING[0][0],WING[1][0]-.3],[WING[0][1]-1.4,WING[1][0]-.3],[WING[0][1]-1.4,WING[1][0]+.9],[WING[0][0],WING[1][0]+.9]],0,wh,EARTH);
      frustum([[-1.5,-8.0],[4.9,-8.0],[4.9,-5.0],[-1.5,-5.0]],[[-1.5,-5.9],[3.5,-5.9],[3.5,-4.7],[-1.5,-4.7]],0,wh,EARTH); }
    if(done||d1){ // turf: tufts scattered over the mound and wings, following its surface
      const T=[]; for(let k=0;k<46;k++){ const u=R(),v=R(); const x=-8.0+u*6.2, z=-7.8+v*15.6, edge=Math.min((x+8.4)/3.0,(8.3-Math.abs(z))/3.9,1); const yy=Math.max(0,Math.min(1,edge))*MH*.92; T.push([x,z,.7,yy]); }
      [[2.4,-7.0],[3.6,-6.4],[3.2,6.6],[4.2,7.2],[1.0,-7.4]].forEach(([x,z])=>T.push([x,z,.6,.2])); T.forEach(([x,z,sc,y])=>{ const L=[]; for(let j=0;j<7;j++){ const b=R()*6.28; L.push([bg([x+Math.cos(b)*.2,y-.05,z+Math.sin(b)*.2],[x+Math.cos(b)*(.35+R()*.35)*sc,y+(.35+R()*.5)*sc,z+Math.sin(b)*(.35+R()*.35)*sc],.11,.02,4),shade([64,112,36],.6)]); } add(H.merge(L),m.leaf); }); }
    // earth is only backfilled once the casemate is cast: a spoil heap of clods waits behind the slab, then the mound rises in loose soil
    const SOILC=[[122,98,72],[110,88,64],[132,108,80],[100,80,60]];
    if(b1||b2){ const C=[]; for(let k=0;k<150;k++){ const u=R(),v=R(),x=-8.2+u*4.2,z=-6.4+v*12.8,f=Math.sin(PI*u)*Math.sin(PI*v); C.push([at(GEO(.4+R()*.5,.25+R()*.25,.4+R()*.5),x,.12+f*(b2?1.9:1.3)*(.55+R()*.45),z,J(.6),R()*3,J(.6)),shade(pick(SOILC),.2)]); } mesh(C); }
    if(b3){ const C=[]; for(let k=0;k<230;k++){ const x=-8.3+R()*6.6, z=-8.1+R()*16.2, y=Math.min(mh,moundY(x,z)); C.push([at(GEO(.45+R()*.5,.22+R()*.2,.45+R()*.5),x,Math.max(.1,y-.05),z,J(.5),R()*3,J(.5)),shade(pick(SOILC),.2)]); }
      for(let k=0;k<50;k++){ const w=k%2, x=w?WING[0][0]+R()*(WING[0][1]-WING[0][0]-1):-1.3+R()*6, z=w?WING[1][0]+R()*(WING[1][1]-WING[1][0]):-7.8+R()*2.8; C.push([at(GEO(.4+R()*.4,.22+R()*.2,.4+R()*.4),x,.12+R()*.45,z,J(.5),R()*3,J(.5)),shade(pick(SOILC),.2)]); } mesh(C); }
    if(d2){ // the blast threw the mound's crest over the wreck: torn turf and scorched clods over the slumped earth
      const C=[]; for(let k=0;k<170;k++){ const x=-8.2+R()*6.8, z=-8+R()*16, y=Math.min(mh,moundY(x,z)); C.push([at(GEO(.4+R()*.6,.18+R()*.18,.4+R()*.6),x,Math.max(.24,y-.12),z,J(.4),R()*3,J(.4)),shade(pick(R()<.45?[[86,104,52],[96,116,58],[74,92,46]]:[[98,80,60],[84,68,52],[70,60,50]]),.2)]); } mesh(C); } }

  // ---------- casemate: battered concrete walls, panelled ----------
  // concrete lifts on one face, joints staggered, edges on the embrasure heights. u range trimmed for the round corners
  const boardsOn=(L,C0,out,hh,cols,{holes=null,u0=0,u1=1,len=2.3}={})=>{ const YE=[0,.82,SL[0],SL[1],2.95].filter(y=>y<hh-.2).concat(hh), n=YE.length-1, P=(u,v)=>sub(C0,u,u,v,v)[0], W0=Math.hypot(C0[1][0]-C0[0][0],C0[1][2]-C0[0][2]), k=Math.max(1,Math.round(W0*(u1-u0)/len)); for(let j=0;j<n;j++){ const s=(j*.37)%1; const cq=pick(cols), lift=.1+R()*.03; for(let i=-1;i<k;i++){ let a=Math.max(u0,u0+(u1-u0)*(i+s)/k),b=Math.min(u1,u0+(u1-u0)*(i+1+s)/k); if(b-a<.02) continue; let seg=[[a,b]]; if(holes) holes.forEach(([p,q,y0,y1])=>{ const c=YE[j],d=YE[j+1]; if(d<=y0+.02||c>=y1-.02) return; seg=seg.flatMap(([A,B])=>p>=B||q<=A?[[A,B]]:[[A,Math.max(A,p)],[Math.min(B,q),B]]).filter(([A,B])=>B-A>.02); }); const t=shade(R()<.55?cq:pick(cols),.13); seg.forEach(([A,B])=>pan(H,L,[P(A,YE[j]/hh),P(B,YE[j]/hh),P(B,YE[j+1]/hh),P(A,YE[j+1]/hh)],out,lift,t,.018)); } } };
  // the rounded corner between face i-1 and i as three narrow facets
  const cornerOn=(L,i,hh,cols)=>{ const pB=roundPoly(CB),pT=roundPoly(CT),f=hh/CH; for(let k=0;k<3;k++){ const a=pB[i*4+k],b=pB[i*4+k+1],c=pT[i*4+k],d=pT[i*4+k+1],m1=(p,q)=>[p[0]+(q[0]-p[0])*f,hh,p[1]+(q[1]-p[1])*f], n=[b[1]-a[1],-(b[0]-a[0])], mid=[(a[0]+b[0])/2-1,(a[1]+b[1])/2], s=n[0]*mid[0]+n[1]*mid[1]>0?1:-1, l=Math.hypot(...n)||1; boardsOn(L,[[a[0],0,a[1]],[b[0],0,b[1]],m1(b,d),m1(a,c)],[n[0]/l*s,.24,n[1]/l*s],hh,cols,{len:9}); } };
  const trim=i=>{ const j=(i+1)%6,l=Math.hypot(CB[j][0]-CB[i][0],CB[j][1]-CB[i][1]); return RND/l; };
  const wallH=b1?.55:d2?1.5:CH;
  if(b1){ frustum(roundPoly(offsetPoly(CB,.4),1.1),roundPoly(offsetPoly(CB,.4),1.1),0,.45,m.slab); }
  else {
    const top=d2?.5:CH, f=top/CH, mid=CB.map((p,i)=>[p[0]+(CT[i][0]-p[0])*f,p[1]+(CT[i][1]-p[1])*f]); frustum(roundPoly(CB),roundPoly(mid),0,top,b2?m.slab:ruin?m.rub:m.black);
    const L=[], Fm=[];
    for(let i=0;i<6;i++){ const out=outN(i); if(b2){ if(i===3) continue; // timber formwork boards still on, braced with raking props
        const C=wallC(i); grid(H,Fm,C,Math.max(1,Math.round(Math.hypot(C[1][0]-C[0][0],C[1][2]-C[0][2])/1.2)),3,out,[[196,150,92],[180,134,80],[208,164,106]],{off:.12,stag:0,skip:i===2?(u,v)=>v<.45&&u>.55&&u<.85:null}); continue; }
      const hh=d1?[2.6,3.4,CH,CH,CH,2.2][i]:d2?[.8,1.0,1.1,1.15,1.05,.7][i]:CH, C=wallC(i,0,hh), len=Math.hypot(C[1][0]-C[0][0],C[1][2]-C[0][2]), nv=Math.max(1,Math.round(hh/1.5));
      const t0=trim(i), bev=[1,2,5,0].includes(i), H0=i===0&&!d2?[[(.5-2.2/5.8),(.5+2.2/5.8),SL[0],SL[1]]]:(i===1||i===5)&&!d2?[[.31,.69,SL[0]+.05,SL[1]-.05]]:i===2&&!d2?[[(C[0][0]-DX[1]-.05)/(C[0][0]-C[1][0]),(C[0][0]-DX[0]+.05)/(C[0][0]-C[1][0]),0,2.95]]:null;
      boardsOn(L,C,out,hh,CC,{u0:t0,u1:1-t0,holes:H0}); if(i!==4&&i!==3) cornerOn(L,i,Math.min(hh,d1||d2?[2.4,2.6,3.4,0,0,2.2][i]*(d2?.33:1):CH),CC); if(i===4) cornerOn(L,4,hh,CC); }
    if(d2){ const In=[],hh=[.8,1.0,1.1,1.15,1.05,.7]; for(let i=0;i<6;i++){ const C=wallC(i,0,hh[i]),o=outN(i),a=C[0],b=C[1],t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[2]-a[2]); In.push([at(GEO(len,hh[i]-.15,.5),(a[0]+b[0])/2-o[0]*.35,(hh[i]-.15)/2,(a[2]+b[2])/2-o[2]*.35,0,t,0),shade(pick(BURNT),.2)]); } mesh(In); }
    mesh(L); if(Fm.length){ mesh(Fm); const P=[]; [0,1,2,5].forEach(i=>{ const C=wallC(i),o=outN(i); for(let k=1;k<4;k++){ const a=sub(C,(k-.5)/3.5,(k-.5)/3.5,0,0)[0], b=sub(C,(k-.5)/3.5,(k-.5)/3.5,.85,.85)[0]; P.push([bg([a[0]+o[0]*1.3,0,a[2]+o[2]*1.3],[b[0]+o[0]*.2,b[1],b[2]+o[2]*.2],.09,.09,4),[176,182,186]]); } }); mesh(P); }
  }
  // ---------- roof cap: chamfered concrete lid, panelled edge band ----------
  if(done||b3||d1){ const L=[]; if(d1){ // back half of the lid still on, front half fallen in
      const back=CR0.map(p=>[Math.min(p[0],.6),p[1]]), backT=CR1.map(p=>[Math.min(p[0],.2),p[1]]); frustum([back[2],back[3],back[4],back[5]].map((p,k)=>k===0||k===3?[.6,p[1]]:p),[backT[2],backT[3],backT[4],backT[5]].map((p,k)=>k===0||k===3?[.2,p[1]]:p),CH,CH+CAPH,BSLAB);
      const g=group(3.0,CH-.6,0); g.rotation.z=-.42; g.rotation.x=.08; frustum([[-2.4,-3.6],[2.4,-2.6],[2.4,2.6],[-2.4,3.6]],[[-2.2,-3.3],[2.0,-2.4],[2.0,2.4],[-2.2,3.3]],0,CAPH*.8,BSLAB,g); const Ch=[]; for(let i=0;i<70;i++){ const x=-2.6+R()*7.6,z=-3.8+R()*7.6; Ch.push([at(GEO(.4+R()*1.1,.2+R()*.35,.4+R()*.9),x,CH+.1+R()*.5,z,J(.8),R()*3,J(.8)),shade(pick([...BURNT,[140,138,132],[120,118,112]]),.3)]); if(R()<.25) Ch.push([bg([x,CH+.2,z],[x+J(2.2),CH+.4+R()*1.2,z+J(2.2)],.05,.05,4),[112,70,50]]); } mesh(Ch); }
    else { const RG=LID.map(([o,y])=>roundPoly(offsetPoly(CT,o),1.0).map(p=>[p[0],CH+y,p[1]])); for(let k=0;k<LID.length-1;k++){ frustum(RG[k].map(p=>[p[0]*.99,p[2]*.99]),RG[k+1].map(p=>[p[0]*.99,p[2]*.99]),RG[k][0][1],RG[k+1][0][1],m.black); const n=RG[k].length; for(let i=0;i<n;i++){ const j=(i+1)%n,A=RG[k][i],B=RG[k][j],D=RG[k+1][i],E=RG[k+1][j],len=Math.hypot(B[0]-A[0],B[2]-A[2]); const nx=(A[0]+B[0])/2-1,nz=(A[2]+B[2])/2,l=Math.hypot(nx,nz); grid(H,L,[A,B,E,D],Math.max(1,Math.round(len/1.5)),k>3?2:1,[nx/l,[0,.6,1,2,9][k],nz/l],CC,{off:.07,stag:0,k:.015,sh:.14}); } }
      const CR1=offsetPoly(CT,-.75);
      const D=[]; for(let x=-3.1;x<5.4;x+=.9) for(let z=-4.3;z<4.3;z+=.86){ const pts=[[x+.02,z+.02],[x+.88,z+.02],[x+.88,z+.84],[x+.02,z+.84]]; const inside=pts.every(([px,pz])=>{ for(let i=0;i<6;i++){ const j=(i+1)%6, a=CR1[i],b=CR1[j],c=(b[0]-a[0])*(pz-a[1])-(b[1]-a[1])*(px-a[0]); const cc=(b[0]-a[0])*(0-a[1])-(b[1]-a[1])*(1-a[0]); if(c*cc<0) return false; } return true; }); if(inside) bb(D,x+.02,x+.87,CH+CAPH-.02,CH+CAPH+.05+R()*.03,z+.02,z+.84,shade(pick(CC),.12)); } bx(-3.3,5.0,CH+CAPH-.3,CH+CAPH-.03,-2.4,2.4,m.black); mesh(D); }
    mesh(L);
    // thin team band round the lid edge over the sunny faces
    if(done){ const T=[], P=roundPoly(offsetPoly(CT,.34),1.0), n=P.length; for(let i=0;i<n;i++){ const a=P[i],b=P[(i+1)%n],len=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2; if(mx<-2.6) continue; let o=[(b[1]-a[1])/len,-(b[0]-a[0])/len]; if(o[0]*(mx-1)+o[1]*mz<0) o=o.map(v=>-v); const k=Math.max(1,Math.round(len/1.05)),t=Math.atan2(-(b[1]-a[1]),b[0]-a[0]); for(let q=0;q<k;q++){ const f=(q+.5)/k; T.push(at(GEO(len/k-.08,.26,.12),a[0]+(b[0]-a[0])*f+o[0]*.1,CH+.15,a[1]+(b[1]-a[1])*f+o[1]*.1,0,t,0)); } } add(H.merge(T),m.team); } }
  if(b2){ // rebar mat and edge forms where the lid will be cast, props under it
    const L=[]; for(let x=-3;x<=5.6;x+=.6) L.push([bg([x,CH+.1,-4.2],[x,CH+.1,4.2],.03,.03,4),[150,84,52]]); for(let z=-4.2;z<=4.2;z+=.6) L.push([bg([-3.0,CH+.15,z],[5.4,CH+.15,z],.03,.03,4),[150,84,52]]); mesh(L); bx(-3.0,5.4,CH-.1,CH,-4.2,4.2,m.deck); }
  // ---------- the embrasure: dark slot, splayed cheeks, concrete visor, machine gun ----------
  if(!b1&&!b2&&!d2){ const L=[],Bk=[],y=(SL[0]+SL[1])/2, xs=front(y), z0=-2.9+5.8*SLU[0]+.05, z1=-2.9+5.8*SLU[1]-.05, hood=done||b3;
    Bk.push([at(GEO(.3,SL[1]-SL[0],z1-z0),xs-.05,y,(z0+z1)/2),[12,12,14]]); [z0,z1].forEach((z,k)=>L.push([at(GEO(.7,SL[1]-SL[0]+.1,.18),xs+.12,y,z+(k?-.25:.25),0,k?-.6:.6,0),shade([186,184,178],.08)]));
    L.push([at(GEO(.75,.22,z1-z0+.3),xs+.2,SL[0]-.11,(z0+z1)/2,0,0,-.35),shade([188,186,180],.06)]);
    { const F=[]; F.push([at(GEO(.16,.14,z1-z0+.3),xs+.18,SL[1]+.06,(z0+z1)/2),[70,76,80]],[at(GEO(.16,.14,z1-z0+.3),xs+.24,SL[0]-.06,(z0+z1)/2),[70,76,80]]); for(let k=0;k<=6;k++) F.push([at(GEO(.12,SL[1]-SL[0],.08),xs+.2,(SL[0]+SL[1])/2,z0+(z1-z0)*k/6),[64,70,74]]); mesh(F); }
    if(hood&&!d1){ L.push([at(GEO(.95,.38,z1-z0+1.2),xs+.3,SL[1]+.4,(z0+z1)/2,0,0,.12),shade([170,168,162],.06)]); for(let k=0;k<5;k++){ const z=z0-.5+(z1-z0+1)*(k+.5)/5; L.push([at(GEO(.9,.06,(z1-z0+1)/5-.08),xs+.31,SL[1]+.62,z,0,0,.12),shade(pick(BC),.12)]); } }
    // vertical embrasures in the cheeks
    [1,5].forEach(i=>{ const C=wallC(i), c=sub(C,.31,.69,(SL[0]+.05)/CH,(SL[1]-.05)/CH), o=outN(i); pan(H,Bk,c,o,.03,[12,12,14],.0); const top=sub(C,.2,.8,SL[1]/CH,(SL[1]+.4)/CH); if(hood&&!d1) pan(H,L,top,o,.5,[194,192,186],.0); });
    mesh(L); mesh(Bk,m.black);
    // the gun: barrel through the slot, cooling jacket, muzzle; a steel mantlet behind it
    if(done){ const G=[]; G.push([at(GEO(.12,.7,1.2),xs-.2,y,0),[60,64,58]],[at(cy(.11,.11,1.3,10),xs+.35,y+.02,0,0,0,-PI/2),[52,56,50]],[at(cy(.07,.07,1.3,8),xs+1.55,y+.02,0,0,0,-PI/2),[34,36,34]],[at(cy(.11,.11,.24,8),xs+2.2,y+.02,0,0,0,-PI/2),[24,26,24]]); [-.07,.07].forEach(o=>G.push([at(GEO(.4,.04,.04),xs+.3,y+.12,o),[40,42,40]])); mesh(G); }
    if(d1){ const G=[]; G.push([bg([xs-.2,y,0],[xs+1.1,y-.6,.3],.07,.06,8),[40,42,40]]); mesh(G); } }
  // ---------- door portal with steps, retaining walls of the trench ----------
  if(!b1){ const ph=d2?1.0:d1?2.6:DH; bx(DX[0],DX[1],0,ph,DZ[0],DZ[1],b2?m.slab:ruin?m.rub:m.slab); const L=[], Z=face('z',DZ[1]);
    if(!b2) grid(H,L,[[DX[0],0,DZ[1]],[DX[1],0,DZ[1]],[DX[1],ph,DZ[1]],[DX[0],ph,DZ[1]]],5,Math.max(1,Math.round(ph/.7)),[0,0,1],CC,{off:.1,skip:(u,v)=>!d2&&u>.15&&u<.85&&v*ph>SILL-.1&&v*ph<SILL+2.2});
    if(!b2&&!ruin){ bx(DX[0]-.15,DX[1]+.15,ph,ph+.18,DZ[0],DZ[1]+.2,m.slab); C.hsign(Z,.4,ph+.5,'BLOC 4',{size:.42,pad:.35}); bb(L,-.5,1.3,ph+.18,ph+.84,DZ[1]-.35,DZ[1]-.02,shade(BC[1],.06)); Z.bx(DX[0]+.3,DX[1]-.3,SILL,SILL+2.15,0,.04,m.black); if(done){ const Dd=[]; Z.bb(Dd,DX[0]+.33,DX[1]-.33,SILL+.03,SILL+2.1,.04,.2,[88,104,98]); [SILL+.5,SILL+1.2,SILL+1.85].forEach(y=>Z.bb(Dd,DX[0]+.4,DX[1]-.4,y,y+.1,.2,.26,[66,80,76])); Z.bb(Dd,DX[1]-.6,DX[1]-.48,SILL+.9,SILL+1.25,.2,.3,DK); mesh(Dd); const Q=[],Lp=[]; Z.bb(Lp,(DX[0]+DX[1])/2-.3,(DX[0]+DX[1])/2+.3,SILL+2.45,SILL+2.65,0,.6,DK); Z.bb(Q,(DX[0]+DX[1])/2-.24,(DX[0]+DX[1])/2+.24,SILL+2.37,SILL+2.45,.1,.55,LT); mesh(Lp); mesh(Q,m.sign); } }
    mesh(L);
    // steps up to the raised sill, gravel floor down the trench
    if(done||b3||d1){ const S=[]; for(let k=0;k<3;k++) bb(S,DX[0]+.1,DX[1]-.1,0,SILL-k*.3,DZ[1]+k*.32,DZ[1]+(k+1)*.32,shade([176,172,164],.08)); bb(S,TR[0]+.2,TR[1]-.2,0,.06,DZ[1]+.96,TZ1,[132,128,118]); if(done) for(let k=0;k<6;k++) bb(S,TR[0]+.35,TR[1]-.35,.06,.12,DZ[1]+1.1+k*.36,DZ[1]+1.36+k*.36,[150,120,80]); mesh(S);
      if(done){ const Rl=[]; [DX[0]+.12,DX[1]-.12].forEach(x=>{ Rl.push([bg([x,SILL+1.0,DZ[1]+.05],[x,1.0,DZ[1]+1.0],.045,.045,5),[92,100,96]],[bg([x,1.0,DZ[1]+1.0],[x,0,DZ[1]+1.0],.045,.045,5),[92,100,96]],[bg([x,SILL,DZ[1]+.05],[x,SILL+1.0,DZ[1]+.05],.045,.045,5),[92,100,96]]); }); mesh(Rl); } }
    // retaining walls: concrete panels stepping down with the earth
    if(!b2){ const L2=[]; [[TR[0],3.4,.5],[TR[1],1.6,.45]].forEach(([x,h0,h1],k)=>{ const hs=d2?Math.min(h0,.9):d1&&k===1?h0*.6:h0; for(let z=DZ[1]-.1,q=0;z<TZ1-.1;z+=1.25,q++){ const hz=hs+(h1-hs)*Math.min(1,(z-DZ[1])/(TZ1-DZ[1]))+(d1?J(.6):0); if(hz<.2) continue; for(let y=0;y<hz-.1;y+=.55) bb(L2,x-.2,x+.2,y+.02,Math.min(hz,y+.55)-.02,z+.02,z+1.22,shade(pick(LGS),.16)); if(!ruin) bb(L2,x-.28,x+.28,hz-.02,hz+.14,z+.01,z+1.24,shade(C.CREAM[2],.06));  } }); mesh(L2); } }
  // ---------- roof kit: periscope, vents, hatch, aerial; camouflage net over the shaded half ----------
  if(done){ const L=[],Q=[], ry=CH+CAPH; gunturret(H,CUP[0],ry,CUP[1],CUP[2]); cloche(H,GFM[0],ry,GFM[1],GFM[2]);
    [[-.1,2.75],[-.9,1.75]].forEach(([x,z])=>{ L.push([at(cy(.18,.18,.9,10),x,ry+.45,z),[176,182,186]],[at(cy(.42,.42,.12,12),x,ry+.98,z),[150,156,160]],[at(cy(.2,.32,.18,12),x,ry+.86,z),[150,156,160]]); });
    L.push([bg([.5,ry,-.1],[.5,ry+3.2,-.1],.04,.02,4),[60,60,60]]); bb(L,.35,.65,ry,ry+.25,-.25,.05,DK);
     mesh(L); mesh(Q,m.sign);
    // net: small garnish scraps over a sagging mesh, on four poles
    const N=[],P=[], x0=-4.4,x1=.3,z0=-3.9,z1=.6, yA=MH+.15, yB=ry+1.05; [[x1,z0],[x1,z1]].forEach(([x,z])=>P.push([bg([x,ry,z],[x,yB+.05,z],.05,.05,4),[96,84,60]])); P.push([bg([x1,yB,z0],[x1,yB,z1],.03,.03,4),[70,64,50]]);
    const hy=(u,v)=>yA+(yB-yA)*u-.3*Math.sin(PI*u)*Math.sin(PI*v);
    for(let i=0;i<12;i++) for(let j=0;j<12;j++){ if(R()<.06) continue; const u=(i+.5)/12,v=(j+.5)/12, x=x0+(x1-x0)*u+J(.15), z=z0+(z1-z0)*v+J(.15); N.push([at(GEO(.52+R()*.25,.07,.52+R()*.25),x,hy(u,v),z,J(.3),R()*3,J(.3)),shade(pick([[88,96,58],[94,100,62],[82,90,54],[100,100,66]]),.12)]); }
    mesh(N); mesh(P);
    // ammunition boxes stacked in the trench mouth
    const A=[]; [[1.25,7.3,0],[1.25,7.8,0],[1.25,7.55,.42],[.6,7.75,0]].forEach(([x,z,y])=>{ bb(A,x-.3,x+.3,y,y+.4,z-.22,z+.22,shade([88,100,64],.12)); bb(A,x-.31,x+.31,y+.15,y+.24,z-.23,z+.23,[214,170,46]); }); mesh(A);
    sandbags(3.4,5.75,2.6,2,0,WING[2]-.15); }
  // the gun turret's steel cap blown off its collar, the cloche knocked over
  if(ruin){ const g=group(d1?3.4:3.4,d1?CH+.75:.25,d1?.9:.7); g.rotation.set(d1?.35:-.12,.4,d1?-.6:-.16); domeCap(H,g,0,CUP[2]+.12,.42,1); H.add(cy(CUP[2]-.05,CUP[2]-.05,.4,18),m.rub,0,-.18,0,g); const h=group(d1?1.6:2.2,d1?CH+.5:.5,d1?-2.4:-2.6); h.rotation.set(d1?-.5:-1.0,.3,d1?.3:.5); H.add(cy(GFM[2],GFM[2],.9,14),m.rub,0,.2,0,h); domeCap(H,h,.65,GFM[2]+.03,.8,1); }
  // ---------- construction extras ----------
  if(b1){ const L=[]; // rebar cage rising out of the base slab, form panels and props stacked, soil heap behind
    for(let i=0;i<6;i++){ const j=(i+1)%6, len=Math.hypot(CB[j][0]-CB[i][0],CB[j][1]-CB[i][1]), n=Math.round(len/.5); for(let k=0;k<n;k++){ const f=(k+.5)/n, x=CB[i][0]+(CB[j][0]-CB[i][0])*f, z=CB[i][1]+(CB[j][1]-CB[i][1])*f; L.push([bg([x*.97,.45,z*.97],[x*.97,1.25,z*.97],.03,.03,4),[150,84,52]]); } }
    [.75,1.15].forEach(y=>{ for(let i=0;i<6;i++){ const j=(i+1)%6; L.push([bg([CB[i][0]*.97,y,CB[i][1]*.97],[CB[j][0]*.97,y,CB[j][1]*.97],.03,.03,4),[150,84,52]]); } });
    for(let k=0;k<6;k++) bb(L,5.4,7.6,k*.14,k*.14+.12,5.0,6.4,shade([196,150,92],.2)); for(let k=0;k<5;k++) L.push([bg([5.2,.1+k*.06,-6.4+k*.2],[7.4,.1+k*.06,-6.0+k*.2],.06,.06,4),[176,182,186]]); mesh(L); siteboard(6.2,-3.8,0); }
  if(b2){ siteboard(6.4,-4.2,0); const Z=face('z',5.25); scaffold(Z,-3.4,-.4,2.6,.25); }
  if(b3){ siteboard(6.4,-4.2,0); const L=[]; for(let k=0;k<4;k++) bb(L,5.6,7.6,k*.14,k*.14+.12,4.6,6.2,shade([196,150,92],.2)); bb(L,4.6,5.4,0,.9,-6.2,-5.4,[196,150,92]); bb(L,4.65,5.35,.9,1.1,-6.15,-5.45,[196,150,92]); mesh(L); }
  // ---------- ruins ----------
  if(d1){ rubble(-1.0,6.6,-4.4,4.4,1.6,130,{ember:.1}); const N=[]; for(let i=0;i<14;i++) N.push([at(GEO(.5,.05,.5),-1+R()*5,CH+CAPH+.05,-4+R()*2.4,J(.5),R()*3,J(.5)),shade([46,44,36],.2)]); mesh(N);
    // scrap of team band left on the +Z edge
    const i=2,j=3, a=[CR0[i][0],CH+.2,CR0[i][1]], b=[CR0[j][0],CH+.2,CR0[j][1]]; add(at(GEO(1.6,.3,.12),a[0]+(b[0]-a[0])*.6,CH+.2,a[2]+(b[2]-a[2])*.6+.12),m.team); }
  if(d2){ // settled heap: every chunk lifted so nothing sinks below the grass, nothing higher than about 1.2 m
    const Hp=[],Em=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<0) g.translate(0,-g.boundingBox.min.y,0); return g; };
    for(let i=0;i<240;i++){ const u=R(),v=R(),x=-2.6+u*8.6,z=-4.2+v*8.6,f=Math.sin(PI*u)*Math.sin(PI*v),y=.7*f*(.3+R()*.7),k=R();
      const g=k<.55?GEO(.6+R()*1.3,.16+R()*.2,.5+R()*1.0):k<.85?GEO(.35+R()*.6,.25+R()*.35,.35+R()*.6):GEO(1.2+R()*1.6,.16,.16);
      Hp.push([up(at(g,x,Math.max(.1,y),z,J(.5),R()*3,J(.5))),k>=.85?shade([112,70,50],.4):shade(pick([...BURNT,[150,146,138],[132,120,106],[120,118,112]]),.35)]); if(R()<.03) Em.push([at(GEO(.4,.1,.3),x,Math.max(.1,y)+.25,z,0,R()*3,0),[255,122,32]]); }
    for(let i=0;i<12;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4, hh=.55*Math.sin(PI*u)*Math.sin(PI*v)+.15; Hp.push([at(GEO(2.4,hh,2.3),-2.6+8.6*u,hh/2,-4.2+8.6*v,0,J(.4),0),shade([70,66,62],.3)]); }
    // ragged wall tops: broken lumps of uneven height along each stump, gaps where pieces fell out
    const hw=[.8,1.0,1.1,1.15,1.05,.7]; for(let i=0;i<6;i++){ const C=wallC(i,0,hw[i]), a=C[3], b=C[2], o=outN(i), len=Math.hypot(b[0]-a[0],b[2]-a[2]), t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); for(let q=.3;q<len-.3;q+=.55+R()*.5){ if(R()<.3) continue; const f=q/len, x=a[0]+(b[0]-a[0])*f-o[0]*.3, z=a[2]+(b[2]-a[2])*f-o[2]*.3, h=.08+R()*.2; Hp.push([at(GEO(.4+R()*.5,h,.45),x,hw[i]+h/2-.05,z,J(.3),t+J(.4),J(.3)),shade(pick(R()<.5?BURNT:BC),.25)]); } }
    // spill of broken panels against the front and the sunny cheeks
    for(let i=0;i<46;i++){ const z=-4.6+R()*9.2, x=6.3+R()*.9-Math.max(0,Math.abs(z)-2.6)*.9; Hp.push([up(at(GEO(.5+R()*.9,.14+R()*.16,.4+R()*.8),x,.12+R()*.35*(1-(x-6.4)/1.6),z,J(.6),R()*3,J(.6))),shade(pick([...BC,...BURNT]),.3)]); }
    mesh(Hp); mesh(Em,m.sign); const G=[]; G.push([bg([4.2,.5,-.8],[6.4,.35,.4],.07,.06,8),[40,42,40]],[at(GEO(.9,.4,3.8),5.2,.62,1.6,.1,.5,.18),[132,130,124]]); mesh(G); }
}
}
