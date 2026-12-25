// Israeli machine gun bunker (il-bunker), 2 × 2 tiles: the same plan as `bunker`. Kept: the low battered casemate with chamfered cheeks, the earth mound
// behind it, the long embrasure with its machine gun under a concrete visor on the sunny side, the side door in its trench, vents, net, the same lot.
// Israeli: a desert strongpoint. Warm cast concrete under a sand berm with dry scrub, tall T-walls lining the entrance trench, earth baskets beside the
// embrasure and over the wing, a round concrete observation pillbox on the lid, a desert camouflage net, a solar water heater, the board עמדה 4 (position 4).
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const CB=[[6.6,-2.9],[6.6,2.9],[4.0,5.2],[-3.6,5.2],[-3.6,-5.2],[4.0,-5.2]];   // casemate foot (plan x,z); edges 0 front, 1 front +Z cheek, 2 +Z side, 3 back, 4 -Z side, 5 front -Z cheek
const CH=3.6, BAT=.85, CAPH=.95;                                               // wall height, batter (inset at the top), roof cap height
const SL=[1.65,2.3], SLU=[.12,.88];                                           // embrasure: height band and span along the front face
const MH=5.0;                                                                  // height of the sand berm behind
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
const POD=[2.35,-1.55,1.35];                      // observation pillbox on the lid: x, z, radius
const kit=H=>H.ilKit||(H.ilKit=IL(H));
const front=x=>6.6-BAT*(x/CH);   // front face x at height y
// round concrete observation pillbox: thick wall, viewing slit between piers, overhanging flat lid with a team strip
function pod(H,x,y,z,r,{burnt=0,par=null}={}){ const {at,GEO,cy,shade,pick,PI,m,add,group,merge}=H, C=kit(H), g=par||group(x,y,z), L=[],B=[], K=burnt?C.soot(C.BETON):C.BETON, rng=(R0,y0,y1,d,q,n=14)=>{ for(let k=0;k<n;k++){ const t=(k+.5)/n*2*PI; if(burnt&&y0>1.1&&(k*5)%n<4) continue; L.push([at(GEO(d,y1-y0-.02,2*R0*Math.tan(PI/n)-.03),Math.cos(t)*(R0-d/2),(y0+y1)/2,Math.sin(t)*(R0-d/2),0,-t,0),shade(pick(q),.09)]); } };
  add(cy(r-.12,r-.12,1.6,20),burnt?m.rub:m.black,0,.75,0,g); rng(r+.22,0,.22,.4,K); rng(r,.2,.72,.2,K); rng(r+.05,1.22,1.5,.25,K); for(let k=0;k<7;k++){ const t=(k+.5)/7*2*PI; L.push([at(GEO(.22,.52,.2),Math.cos(t)*(r-.08),.97,Math.sin(t)*(r-.08),0,-t,0),shade(K[2],.06)]); }
  rng(r+.3,1.48,1.72,.5,burnt?C.soot(C.WHITEB):C.WHITEB); for(let k=0;k<8;k++){ const t=(k+.5)/8*2*PI; L.push([at(GEO(r-.1,.1,2*(r/2)*Math.tan(PI/8)+.1),Math.cos(t)*(r*.5),1.68,Math.sin(t)*(r*.5),0,-t,0),shade(pick(burnt?C.soot(C.DECK):C.DECK),.1)]); }
  if(!burnt){ L.push([at(cy(.13,.15,.8,8),-.3,2.05,0),[104,98,78]],[at(GEO(.38,.3,.3),-.24,2.5,0),[116,108,84]]); const T=[]; for(let k=0;k<14;k++){ const t=(k+.5)/14*2*PI; T.push(at(GEO(.06,.14,2*(r+.33)*Math.tan(PI/14)-.08),Math.cos(t)*(r+.33),1.6,Math.sin(t)*(r+.33),0,-t,0)); } add(merge(T),m.team,0,0,0,g); }
  g.add(H.mesh(L)); }

registerBuilding({ id:'il-bunker', name:'Israeli machine gun bunker', role:'Suppresses infantry, holds four soldiers · 2 × 2 tiles', dist:44, ty:2.6, seed:521,
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const mesh=(L,mt)=>L.length?H.mesh(L,mt):null; let duneY=()=>0;
  const {THREE,m,add,bx,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,CONC,YEL,frustum,tufts,sandbags,siteboard,scaffold,broken,rubble,scorch,BURNT,PRIMER,group,hazard,pipe}=H;
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2;
  const IK=kit(H), BC=[[216,203,174],[206,193,163],[226,214,186],[197,184,154],[211,197,166]], CC=ruin?[...BC.map(q=>q.map(v=>v*.72)),...IK.soot(BC)]:BC, SANDC=[[206,180,132],[198,171,122],[214,189,143],[190,163,116]], EARTH=m._dune||(m._dune=m.W(0xffffff,{vc:1,t:'stucco',occ:.3,amb:.6,gain:1.05,amt:.6})), BSLAB=m._bslab||(m._bslab=m.W(0xb0a48a,{t:'slabM',gain:1.0}));
  if(ruin) scorch(-5,6.8,-6.5,6.5);

  // ---------- earth mound behind and the low wings at the sides ----------
  { const mh=b1||b2?0:b3?2.6:d2?1.1:MH, sc=ruin?IK.soot(SANDC).concat(SANDC.map(q=>q.map(v=>v*.86)),SANDC.map(q=>q.map(v=>v*.86))):SANDC, wh=d2?.7:WING[2];
    // wind-blown sand: a field of small tilted facets over a rounded height profile
    const dune=(x0,x1,z0,z1,hf,step=.62)=>{ const L=[],nx=Math.round((x1-x0)/step),nz=Math.round((z1-z0)/step),P=(i,k)=>{ const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*k/nz; return [x,Math.max(0,hf(x,z)),z]; }; for(let i=0;i<nx;i++) for(let k=0;k<nz;k++){ const A=P(i,k),B=P(i+1,k),D=P(i+1,k+1),E=P(i,k+1); if(A[1]+B[1]+D[1]+E[1]<.02) continue; const p=[]; (i+k)%2?quad(p,A,B,D,E,[0,1,0]):quad(p,B,D,E,A,[0,1,0]); L.push([geo(THREE,p),shade(pick(sc),ruin?.16:.045)]); } mesh(L,EARTH); };
    const ss=t=>{ t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }, rip=(x,z)=>.14*Math.sin(x*1.9+z*.7)+.11*Math.sin(z*1.7-x*.8+1), D=(x,z)=>{ const f=ss((x+8.4)/3.6)*ss((8.3-Math.abs(z))/4.3); return f<.004?0:mh*f+rip(x,z)*Math.min(1,f*4)*(mh>1.5?1:.6); };
    duneY=D; if(mh) dune(-8.4,-1.5,-8.3,8.3,D);
    if(mh&&!b3){ dune(WING[0][0],WING[0][1],WING[1][0],WING[1][1],(x,z)=>wh*ss((WING[0][1]-x)/1.6)*ss((8-z)/1.6+.15)+rip(x,z)*.4); dune(-1.5,4.9,-8,-5,(x,z)=>wh*ss((4.9-x)/1.6)*ss((z+8)/1.8)*1.05); }
    if(done||d1){ // turf: tufts scattered over the mound and wings, following its surface
      const T=[]; for(let k=0;k<17;k++){ const u=R(),v=R(); const x=-8.0+u*6.2, z=-7.8+v*15.6, yy=duneY(x,z); T.push([x,z,.7,yy]); }
      [[2.4,-7.0],[3.6,-6.4],[3.2,6.6],[4.2,7.2],[1.0,-7.4]].forEach(([x,z])=>T.push([x,z,.6,.2])); T.forEach(([x,z,sc,y])=>{ const L=[]; for(let j=0;j<7;j++){ const b=R()*6.28; L.push([bg([x+Math.cos(b)*.2,y-.05,z+Math.sin(b)*.2],[x+Math.cos(b)*(.35+R()*.35)*sc,y+(.35+R()*.5)*sc,z+Math.sin(b)*(.35+R()*.35)*sc],.11,.02,4),shade([122,126,62],.5)]); } add(H.merge(L),m.leaf); });
      const Cl=[]; for(let k=0;k<46;k++){ const x=-8.0+R()*6.2,z=-7.8+R()*15.6,e=.12+R()*.2; Cl.push([at(new THREE.SphereGeometry(e,6,4).scale(1.2,.7,1),x,Math.max(e*.7,duneY(x,z)+.03),z,0,R()*3,0),shade(pick(sc),.16)]); } mesh(Cl); }
    // earth is only backfilled once the casemate is cast: a spoil heap of clods waits behind the slab, then the mound rises in loose soil
    const SOILC=[[204,176,128],[190,162,114],[216,190,142],[178,150,104]];
    if(b1||b2){ const C=[]; for(let k=0;k<150;k++){ const u=R(),v=R(),x=-8.2+u*4.2,z=-6.4+v*12.8,f=Math.sin(PI*u)*Math.sin(PI*v); C.push([at(GEO(.4+R()*.5,.25+R()*.25,.4+R()*.5),x,.12+f*(b2?1.9:1.3)*(.55+R()*.45),z,J(.6),R()*3,J(.6)),shade(pick(SOILC),.2)]); } mesh(C); }
    if(b3){ const C=[]; for(let k=0;k<90;k++){ const x=-8.3+R()*6.6, z=-8.1+R()*16.2, y=duneY(x,z); C.push([at(GEO(.45+R()*.5,.22+R()*.2,.45+R()*.5),x,Math.max(.1,y-.05),z,J(.5),R()*3,J(.5)),shade(pick(SOILC),.2)]); }
      for(let k=0;k<50;k++){ const w=k%2, x=w?WING[0][0]+R()*(WING[0][1]-WING[0][0]-1):-1.3+R()*6, z=w?WING[1][0]+R()*(WING[1][1]-WING[1][0]):-7.8+R()*2.8; C.push([at(GEO(.4+R()*.4,.22+R()*.2,.4+R()*.4),x,.12+R()*.45,z,J(.5),R()*3,J(.5)),shade(pick(SOILC),.2)]); } mesh(C); }
    if(d2){ // the blast threw the mound's crest over the wreck: torn turf and scorched clods over the slumped earth
      const C=[]; for(let k=0;k<170;k++){ const x=-8.2+R()*6.8, z=-8+R()*16, y=duneY(x,z); C.push([at(GEO(.4+R()*.6,.18+R()*.18,.4+R()*.6),x,Math.max(.24,y-.12),z,J(.4),R()*3,J(.4)),shade(pick(R()<.5?SANDC.map(q=>q.map(v=>v*.8)):IK.soot(SANDC)),.2)]); } mesh(C); } }

  // ---------- casemate: battered concrete walls, panelled ----------
  const wallH=b1?.55:d2?1.5:CH;
  if(b1){ frustum(offsetPoly(CB,.4),offsetPoly(CB,.4),0,.45,m.slab); }
  else {
    const top=d2?.5:CH, f=top/CH, mid=CB.map((p,i)=>[p[0]+(CT[i][0]-p[0])*f,p[1]+(CT[i][1]-p[1])*f]); frustum(CB,mid,0,top,b2?m.slab:ruin?m.rub:m.black);
    const L=[], Fm=[];
    for(let i=0;i<6;i++){ const out=outN(i); if(b2){ if(i===3) continue; // timber formwork boards still on, braced with raking props
        const C=wallC(i); grid(H,Fm,C,Math.max(1,Math.round(Math.hypot(C[1][0]-C[0][0],C[1][2]-C[0][2])/1.2)),3,out,[[196,150,92],[180,134,80],[208,164,106]],{off:.12,stag:0,skip:i===2?(u,v)=>v<.45&&u>.55&&u<.85:null}); continue; }
      const hh=d1?[2.6,3.4,CH,CH,CH,2.2][i]:d2?[.8,1.0,1.1,1.15,1.05,.7][i]:CH, C=wallC(i,0,hh), len=Math.hypot(C[1][0]-C[0][0],C[1][2]-C[0][2]), nv=Math.max(1,Math.round(hh/1.5));
      if(i===0&&!d2){ // front: panels around the embrasure band, rows below, beside and above it
        const vb=SL[0]/hh, vt=SL[1]/hh; grid(H,L,sub(C,0,1,0,vb),4,1,out,CC,{stag:0}); [[0,SLU[0]],[SLU[1],1]].forEach(([a,b])=>grid(H,L,sub(C,a,b,vb,Math.min(1,vt)),1,1,out,CC,{stag:0})); if(vt<1) grid(H,L,sub(C,0,1,vt,1),4,1,out,CC,{stag:0});
        continue; }
      if((i===1||i===5)&&!d2){ const vb=(SL[0]+.05)/hh, vt=(SL[1]-.05)/hh; grid(H,L,sub(C,0,1,0,vb),1,1,out,CC); [[0,.28],[.72,1]].forEach(([a,b])=>grid(H,L,sub(C,a,b,vb,Math.min(1,vt)),1,1,out,CC,{stag:0})); if(vt<1) grid(H,L,sub(C,0,1,vt,1),2,1,out,CC); continue; }
      grid(H,L,C,Math.max(1,Math.round(len/1.6)),nv,out,CC,{skip:i===2?(u,v)=>{ const x=C[0][0]+(C[1][0]-C[0][0])*u; return x>DX[0]-.3&&x<DX[1]+.3&&v*hh<DH-.4; }:null}); }
    if(d2){ const In=[],hh=[.8,1.0,1.1,1.15,1.05,.7]; for(let i=0;i<6;i++){ const C=wallC(i,0,hh[i]),o=outN(i),a=C[0],b=C[1],t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[2]-a[2]); In.push([at(GEO(len,hh[i]-.15,.5),(a[0]+b[0])/2-o[0]*.35,(hh[i]-.15)/2,(a[2]+b[2])/2-o[2]*.35,0,t,0),shade(pick(BURNT),.2)]); } mesh(In); }
    mesh(L); if(Fm.length){ mesh(Fm); const P=[]; [0,1,2,5].forEach(i=>{ const C=wallC(i),o=outN(i); for(let k=1;k<4;k++){ const a=sub(C,(k-.5)/3.5,(k-.5)/3.5,0,0)[0], b=sub(C,(k-.5)/3.5,(k-.5)/3.5,.85,.85)[0]; P.push([bg([a[0]+o[0]*1.3,0,a[2]+o[2]*1.3],[b[0]+o[0]*.2,b[1],b[2]+o[2]*.2],.09,.09,4),[176,182,186]]); } }); mesh(P); }
  }
  // ---------- roof cap: chamfered concrete lid, panelled edge band ----------
  if(done||b3||d1){ const L=[]; if(d1){ // back half of the lid still on, front half fallen in
      const back=CR0.map(p=>[Math.min(p[0],.6),p[1]]), backT=CR1.map(p=>[Math.min(p[0],.2),p[1]]); frustum([back[2],back[3],back[4],back[5]].map((p,k)=>k===0||k===3?[.6,p[1]]:p),[backT[2],backT[3],backT[4],backT[5]].map((p,k)=>k===0||k===3?[.2,p[1]]:p),CH,CH+CAPH,BSLAB);
      const g=group(3.0,CH-.6,0); g.rotation.z=-.42; g.rotation.x=.08; frustum([[-2.4,-3.6],[2.4,-2.6],[2.4,2.6],[-2.4,3.6]],[[-2.2,-3.3],[2.0,-2.4],[2.0,2.4],[-2.2,3.3]],0,CAPH*.8,BSLAB,g); const Ch=[]; for(let i=0;i<70;i++){ const x=-2.6+R()*7.6,z=-3.8+R()*7.6; Ch.push([at(GEO(.4+R()*1.1,.2+R()*.35,.4+R()*.9),x,CH+.1+R()*.5,z,J(.8),R()*3,J(.8)),shade(pick([...BURNT,[186,172,142],[150,138,112]]),.3)]); if(R()<.25) Ch.push([bg([x,CH+.2,z],[x+J(2.2),CH+.4+R()*1.2,z+J(2.2)],.05,.05,4),[112,70,50]]); } mesh(Ch); }
    else { frustum(CR0,CR1,CH,CH+CAPH,BSLAB); for(let i=0;i<6;i++){ const j=(i+1)%6, C=[[CR0[i][0],CH,CR0[i][1]],[CR0[j][0],CH,CR0[j][1]],[CR1[j][0],CH+CAPH,CR1[j][1]],[CR1[i][0],CH+CAPH,CR1[i][1]]], len=Math.hypot(CR0[j][0]-CR0[i][0],CR0[j][1]-CR0[i][1]); grid(H,L,C,Math.max(1,Math.round(len/2.3)),1,[outN(i)[0],1,outN(i)[2]],CC,{off:.1,stag:0}); }
      const D=[]; for(let x=-3.05;x<5.3;x+=1.04) for(let z=-4.42;z<4.4;z+=1.04){ const pts=[[x+.12,z+.12],[x+.92,z+.12],[x+.92,z+.92],[x+.12,z+.92]]; const inside=pts.every(([px,pz])=>{ for(let i=0;i<6;i++){ const j=(i+1)%6, a=CR1[i],b=CR1[j],c=(b[0]-a[0])*(pz-a[1])-(b[1]-a[1])*(px-a[0]); const cc=(b[0]-a[0])*(0-a[1])-(b[1]-a[1])*(1-a[0]); if(c*cc<0) return false; } return true; }); if(inside) bb(D,x+.02,x+1.02,CH+CAPH-.02,CH+CAPH+.05+R()*.03,z+.02,z+1.02,shade(pick([...IK.DECK,...IK.BETON]),.08)); } mesh(D); }
    mesh(L);
    // thin team band round the lid edge over the sunny faces
    if(done){ const T=[],Bk=[]; [5,0,1,2].forEach(i=>{ const j=(i+1)%6, a=[CR0[i][0],CH+.22,CR0[i][1]], b=[CR0[j][0],CH+.22,CR0[j][1]], o=outN(i), len=Math.hypot(b[0]-a[0],b[2]-a[2]), n=Math.max(1,Math.round(len/1.0)), t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); for(let k=0;k<n;k++){ const f=(k+.5)/n; T.push(at(GEO(len/n-.1,.3,.12),a[0]+(b[0]-a[0])*f+o[0]*.1,CH+.2,a[2]+(b[2]-a[2])*f+o[2]*.1,0,t,0)); } Bk.push([bg([a[0]+o[0]*.02,CH+.2,a[2]+o[2]*.02],[b[0]+o[0]*.02,CH+.2,b[2]+o[2]*.02],.2,.2,4),[20,22,24]]); }); mesh(Bk); add(H.merge(T),m.team); } }
  if(b2){ // rebar mat and edge forms where the lid will be cast, props under it
    const L=[]; for(let x=-3;x<=5.6;x+=.6) L.push([bg([x,CH+.1,-4.2],[x,CH+.1,4.2],.03,.03,4),[150,84,52]]); for(let z=-4.2;z<=4.2;z+=.6) L.push([bg([-3.0,CH+.15,z],[5.4,CH+.15,z],.03,.03,4),[150,84,52]]); mesh(L); bx(-3.0,5.4,CH-.1,CH,-4.2,4.2,m.deck); }
  // ---------- the embrasure: dark slot, splayed cheeks, concrete visor, machine gun ----------
  if(!b1&&!b2&&!d2){ const L=[],Bk=[],y=(SL[0]+SL[1])/2, xs=front(y), z0=-2.9+5.8*SLU[0]+.05, z1=-2.9+5.8*SLU[1]-.05, hood=done||b3;
    Bk.push([at(GEO(.3,SL[1]-SL[0],z1-z0),xs-.05,y,(z0+z1)/2),[12,12,14]]); [z0,z1].forEach((z,k)=>L.push([at(GEO(.7,SL[1]-SL[0]+.1,.18),xs+.12,y,z+(k?-.25:.25),0,k?-.6:.6,0),shade(IK.BETON[2],.08)]));
    L.push([at(GEO(.75,.22,z1-z0+.3),xs+.2,SL[0]-.11,(z0+z1)/2,0,0,-.35),shade(IK.BETON[2],.06)]);
    { const F=[]; F.push([at(GEO(.16,.14,z1-z0+.3),xs+.18,SL[1]+.06,(z0+z1)/2),[70,76,80]],[at(GEO(.16,.14,z1-z0+.3),xs+.24,SL[0]-.06,(z0+z1)/2),[70,76,80]]); for(let k=0;k<=6;k++) F.push([at(GEO(.12,SL[1]-SL[0],.08),xs+.2,(SL[0]+SL[1])/2,z0+(z1-z0)*k/6),[64,70,74]]); mesh(F); }
    if(hood&&!d1){ L.push([at(GEO(.95,.38,z1-z0+1.2),xs+.3,SL[1]+.4,(z0+z1)/2,0,0,.12),shade(IK.BETON[1],.06)]); for(let k=0;k<5;k++){ const z=z0-.5+(z1-z0+1)*(k+.5)/5; L.push([at(GEO(.9,.06,(z1-z0+1)/5-.08),xs+.31,SL[1]+.62,z,0,0,.12),shade(pick(BC),.12)]); } }
    // vertical embrasures in the cheeks
    [1,5].forEach(i=>{ const C=wallC(i), c=sub(C,.28,.72,(SL[0]+.05)/CH,(SL[1]-.05)/CH), o=outN(i); pan(H,Bk,c,o,.03,[12,12,14],.0); const top=sub(C,.2,.8,SL[1]/CH,(SL[1]+.4)/CH); if(hood&&!d1) pan(H,L,top,o,.5,IK.WHITEB[1],.0); });
    mesh(L); mesh(Bk,m.black);
    // the gun: barrel through the slot, cooling jacket, muzzle; a steel mantlet behind it
    if(done){ const G=[]; G.push([at(GEO(.12,.7,1.2),xs-.2,y,0),[60,64,58]],[at(cy(.11,.11,1.3,10),xs+.35,y+.02,0,0,0,-PI/2),[52,56,50]],[at(cy(.07,.07,1.3,8),xs+1.55,y+.02,0,0,0,-PI/2),[34,36,34]],[at(cy(.11,.11,.24,8),xs+2.2,y+.02,0,0,0,-PI/2),[24,26,24]]); [-.07,.07].forEach(o=>G.push([at(GEO(.4,.04,.04),xs+.3,y+.12,o),[40,42,40]])); mesh(G); }
    if(d1){ const G=[]; G.push([bg([xs-.2,y,0],[xs+1.1,y-.6,.3],.07,.06,8),[40,42,40]]); mesh(G); } }
  // ---------- door portal with steps, retaining walls of the trench ----------
  if(!b1){ const ph=d2?1.0:d1?2.6:DH; bx(DX[0],DX[1],0,ph,DZ[0],DZ[1],b2?m.slab:ruin?m.rub:m.slab); const L=[], Z=face('z',DZ[1]);
    if(!b2) grid(H,L,[[DX[0],0,DZ[1]],[DX[1],0,DZ[1]],[DX[1],ph,DZ[1]],[DX[0],ph,DZ[1]]],1,Math.round(ph/1.5),[0,0,1],CC,{off:.1,skip:(u,v)=>!d2&&u>.15&&u<.85&&v*ph>SILL-.1&&v*ph<SILL+2.2});
    if(!b2&&!ruin){ bx(DX[0]-.15,DX[1]+.15,ph,ph+.25,DZ[0],DZ[1]+.2,m.slab); if(done){ bx(-.95,1.75,ph+.2,ph+1.15,DZ[1]-.5,DZ[1]-.04,m.slab); IK.hsign(Z,.4,ph+.7,'עמדה 4',{size:.52,pad:.35}); } Z.bx(DX[0]+.3,DX[1]-.3,SILL,SILL+2.15,0,.04,m.black); if(done){ const Dd=[]; Z.bb(Dd,DX[0]+.33,DX[1]-.33,SILL+.03,SILL+2.1,.04,.2,IK.GREENDK); [SILL+.5,SILL+1.2,SILL+1.85].forEach(y=>Z.bb(Dd,DX[0]+.4,DX[1]-.4,y,y+.1,.2,.26,[70,80,86])); Z.bb(Dd,DX[1]-.6,DX[1]-.48,SILL+.9,SILL+1.25,.2,.3,DK); mesh(Dd); hazard(Z,DX[0]+.05,DX[0]+.3,SILL,SILL+2.15,0,.3,1); hazard(Z,DX[1]-.3,DX[1]-.05,SILL,SILL+2.15,0,.3,1); const Q=[],Lp=[]; Z.bb(Lp,(DX[0]+DX[1])/2-.3,(DX[0]+DX[1])/2+.3,SILL+2.45,SILL+2.65,0,.6,DK); Z.bb(Q,(DX[0]+DX[1])/2-.24,(DX[0]+DX[1])/2+.24,SILL+2.37,SILL+2.45,.1,.55,LT); mesh(Lp); mesh(Q,m.sign); } }
    mesh(L);
    // steps up to the raised sill, gravel floor down the trench
    if(done||b3||d1){ const S=[]; for(let k=0;k<3;k++) bb(S,DX[0]+.1,DX[1]-.1,0,SILL-k*.3,DZ[1]+k*.32,DZ[1]+(k+1)*.32,shade(IK.BETON[1],.08)); bb(S,TR[0]+.2,TR[1]-.2,0,.06,DZ[1]+.96,TZ1,IK.DECK[0]); if(done) for(let k=0;k<6;k++) bb(S,TR[0]+.35,TR[1]-.35,.06,.12,DZ[1]+1.1+k*.36,DZ[1]+1.36+k*.36,[150,120,80]); mesh(S);
      if(done){ const Rl=[]; [DX[0]+.12,DX[1]-.12].forEach(x=>{ Rl.push([bg([x,SILL+1.0,DZ[1]+.05],[x,1.0,DZ[1]+1.0],.04,.04,4),YEL],[bg([x,1.0,DZ[1]+1.0],[x,0,DZ[1]+1.0],.04,.04,4),YEL],[bg([x,SILL,DZ[1]+.05],[x,SILL+1.0,DZ[1]+.05],.04,.04,4),YEL]); }); mesh(Rl); } }
    // trench lined with T-walls on the far side and earth baskets on the near one, more baskets beside the embrasure
    if(!b2){ const o={h:.78,w:.86,burnt:ruin}, n=d2?1:2; IK.twall(TR[0],DZ[1]-.05,TR[0],TZ1,{h:d2?2.4:3.4,w:1.28,...(ruin?{burnt:1,gone:d2?.8:.45}:{})}); IK.hesco(TR[1]+.35,DZ[1]+.05,TR[1]+.35,TZ1,{rows:n,...o}); IK.hesco(TR[1]+.8,TZ1-.43,5.4,TZ1-.43,{rows:n,...o});
      if(!b3) [[3.7,7.2],[-7.2,-3.7]].forEach(([z0,z1])=>IK.hesco(6.85,z0,6.85,z1,{rows:n,...o})); } }
  // ---------- roof kit: periscope, vents, hatch, aerial; camouflage net over the shaded half ----------
  if(done){ const L=[],Q=[], ry=CH+CAPH; pod(H,POD[0],ry,POD[1],POD[2]);
    [[1.0,2.9],[4.7,.75]].forEach(([x,z])=>{ L.push([at(cy(.18,.18,.9,10),x,ry+.45,z),IK.ALU],[at(cy(.42,.42,.12,12),x,ry+.98,z),IK.WHITEB[1]],[at(cy(.2,.32,.18,12),x,ry+.86,z),IK.WHITEB[3]]); });
    L.push([bg([1.0,ry,-3.4],[1.0,ry+3.0,-3.4],.035,.02,4),[60,60,60]]); IK.solar(2.9,1.85,ry+.05,{n:2,k:.72}); mesh(L);
    // net: small garnish scraps over a sagging mesh, on four poles
    const N=[],P=[], x0=-4.4,x1=.9,z0=-3.6,z1=2.4, yA=MH+.15, yB=ry+1.05; [[x1,z0],[x1,z1]].forEach(([x,z])=>P.push([bg([x,ry,z],[x,yB+.05,z],.05,.05,4),[96,84,60]])); P.push([bg([x1,yB,z0],[x1,yB,z1],.03,.03,4),[70,64,50]]);
    const hy=(u,v)=>yA+(yB-yA)*u-.3*Math.sin(PI*u)*Math.sin(PI*v);
    for(let i=0;i<12;i++) for(let j=0;j<12;j++){ if(R()<.06) continue; const u=(i+.5)/12,v=(j+.5)/12, x=x0+(x1-x0)*u+J(.15), z=z0+(z1-z0)*v+J(.15); N.push([at(GEO(.52+R()*.25,.07,.52+R()*.25),x,hy(u,v),z,J(.3),R()*3,J(.3)),shade([[186,162,112],[116,108,68],[150,132,88],[92,90,56],[124,116,74]][(Math.floor(i/2.4)*3+Math.floor(j/2.2)*2)%5],.22)]); }
    mesh(N); mesh(P);
    // ammunition boxes stacked in the trench mouth
    const A=[]; [[1.25,7.3,0],[1.25,7.8,0],[1.25,7.55,.42],[.6,7.75,0]].forEach(([x,z,y])=>{ bb(A,x-.3,x+.3,y,y+.4,z-.22,z+.22,shade([150,138,100],.12)); bb(A,x-.31,x+.31,y+.15,y+.24,z-.23,z+.23,[214,170,46]); }); mesh(A);
  }
  if(ruin){ const g=group(d1?3.6:3.9,d1?CH+.35:.45,d1?-1.2:-.6); g.rotation.set(d1?.3:.2,.3,d1?-.45:-.3); pod(H,0,0,0,POD[2],{burnt:1,par:g}); }
  // ---------- construction extras ----------
  if(b1){ const L=[]; // rebar cage rising out of the base slab, form panels and props stacked, soil heap behind
    for(let i=0;i<6;i++){ const j=(i+1)%6, len=Math.hypot(CB[j][0]-CB[i][0],CB[j][1]-CB[i][1]), n=Math.round(len/.5); for(let k=0;k<n;k++){ const f=(k+.5)/n, x=CB[i][0]+(CB[j][0]-CB[i][0])*f, z=CB[i][1]+(CB[j][1]-CB[i][1])*f; L.push([bg([x*.97,.45,z*.97],[x*.97,1.25,z*.97],.03,.03,4),[150,84,52]]); } }
    [.75,1.15].forEach(y=>{ for(let i=0;i<6;i++){ const j=(i+1)%6; L.push([bg([CB[i][0]*.97,y,CB[i][1]*.97],[CB[j][0]*.97,y,CB[j][1]*.97],.03,.03,4),[150,84,52]]); } });
    for(let k=0;k<6;k++) bb(L,5.4,7.6,k*.14,k*.14+.12,5.0,6.4,shade([196,150,92],.2)); for(let k=0;k<5;k++) L.push([bg([5.2,.1+k*.06,-6.4+k*.2],[7.4,.1+k*.06,-6.0+k*.2],.06,.06,4),[176,182,186]]); mesh(L); siteboard(6.2,-3.8,0); }
  if(b2){ siteboard(6.4,-4.2,0); const Z=face('z',5.25); scaffold(Z,-3.4,-.4,2.6,.25); }
  if(b3){ siteboard(6.4,-4.2,0); const L=[]; for(let k=0;k<4;k++) bb(L,5.6,7.6,k*.14,k*.14+.12,4.6,6.2,shade([196,150,92],.2)); bb(L,4.6,5.4,0,.9,-6.2,-5.4,[196,150,92]); bb(L,4.65,5.35,.9,1.1,-6.15,-5.45,[196,150,92]); mesh(L); }
  // ---------- ruins ----------
  if(d1){ rubble(-1.0,6.6,-4.4,4.4,1.6,130,{ember:.1,cols:CC}); const N=[]; for(let i=0;i<14;i++) N.push([at(GEO(.5,.05,.5),-1+R()*5,CH+CAPH+.05,-4+R()*2.4,J(.5),R()*3,J(.5)),shade([46,44,36],.2)]); mesh(N);
    // scrap of team band left on the +Z edge
    const i=2,j=3, a=[CR0[i][0],CH+.2,CR0[i][1]], b=[CR0[j][0],CH+.2,CR0[j][1]]; add(at(GEO(1.6,.3,.12),a[0]+(b[0]-a[0])*.6,CH+.2,a[2]+(b[2]-a[2])*.6+.12),m.team); }
  if(d2){ // settled heap: every chunk lifted so nothing sinks below the grass, nothing higher than about 1.2 m
    const Hp=[],Em=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<0) g.translate(0,-g.boundingBox.min.y,0); return g; };
    for(let i=0;i<240;i++){ const u=R(),v=R(),x=-2.6+u*8.6,z=-4.2+v*8.6,f=Math.sin(PI*u)*Math.sin(PI*v),y=.7*f*(.3+R()*.7),k=R();
      const g=k<.55?GEO(.6+R()*1.3,.16+R()*.2,.5+R()*1.0):k<.85?GEO(.35+R()*.6,.25+R()*.35,.35+R()*.6):GEO(1.2+R()*1.6,.16,.16);
      Hp.push([up(at(g,x,Math.max(.1,y),z,J(.5),R()*3,J(.5))),k>=.85?shade([112,70,50],.4):shade(pick([...BURNT,...BC.map(q=>q.map(v=>v*.78)),[150,134,104]]),.35)]); if(R()<.03) Em.push([at(GEO(.4,.1,.3),x,Math.max(.1,y)+.25,z,0,R()*3,0),[255,122,32]]); }
    for(let i=0;i<12;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4, hh=.55*Math.sin(PI*u)*Math.sin(PI*v)+.15; Hp.push([at(GEO(2.4,hh,2.3),-2.6+8.6*u,hh/2,-4.2+8.6*v,0,J(.4),0),shade([70,66,62],.3)]); }
    // ragged wall tops: broken lumps of uneven height along each stump, gaps where pieces fell out
    const hw=[.8,1.0,1.1,1.15,1.05,.7]; for(let i=0;i<6;i++){ const C=wallC(i,0,hw[i]), a=C[3], b=C[2], o=outN(i), len=Math.hypot(b[0]-a[0],b[2]-a[2]), t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); for(let q=.3;q<len-.3;q+=.55+R()*.5){ if(R()<.3) continue; const f=q/len, x=a[0]+(b[0]-a[0])*f-o[0]*.3, z=a[2]+(b[2]-a[2])*f-o[2]*.3, h=.08+R()*.2; Hp.push([at(GEO(.4+R()*.5,h,.45),x,hw[i]+h/2-.05,z,J(.3),t+J(.4),J(.3)),shade(pick(R()<.5?BURNT:BC),.25)]); } }
    // spill of broken panels against the front and the sunny cheeks
    for(let i=0;i<46;i++){ const z=-4.6+R()*9.2, x=6.3+R()*.9-Math.max(0,Math.abs(z)-2.6)*.9; Hp.push([up(at(GEO(.5+R()*.9,.14+R()*.16,.4+R()*.8),x,.12+R()*.35*(1-(x-6.4)/1.6),z,J(.6),R()*3,J(.6))),shade(pick([...BC,...BURNT]),.3)]); }
    mesh(Hp); mesh(Em,m.sign); const G=[]; G.push([bg([4.2,.5,-.8],[6.4,.35,.4],.07,.06,8),[40,42,40]],[at(GEO(.9,.4,3.8),5.2,.62,1.6,.1,.5,.18),[168,154,124]]); mesh(G); }
}
}
