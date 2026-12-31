// German machine gun bunker (de-bunker), 2 × 2 tiles: the same plan as `bunker`. Kept: low casemate with chamfered cheeks and leaning walls, long machine gun slit to
// the sun, grassed earth mound at the back and low wings, door on the shaded side at the end of a short trench, periscope, vents, aerial.
// German: faced in pale sandstone blocks with red sandstone round the slits, a skirt of green glazed tiles round a flat paved roof, a small round castle turret with
// a tiled cone at the back corner, a little half-timbered porch gable over the door.
{
// ---------- every number (metres): the same as `bunker` ----------
const CB=[[6.6,-2.9],[6.6,2.9],[4.0,5.2],[-3.6,5.2],[-3.6,-5.2],[4.0,-5.2]];   // casemate foot (plan x,z); edges 0 front, 1 front +Z cheek, 2 +Z side, 3 back, 4 -Z side, 5 front -Z cheek
const CH=3.6, BAT=.85, CAPH=.95;                                               // wall height, batter (inset at the top), roof cap height
const SL=[1.65,2.3], SLU=[.12,.88];                                           // embrasure: height band and span along the front face
const MB=[[-8.4,-8.3],[-1.5,-8.3],[-1.5,8.3],[-8.4,8.3]], MT=[[-5.4,-4.4],[-2.7,-4.4],[-2.7,4.4],[-5.4,4.4]], MH=5.0;   // earth mound behind
const DX=[-.6,1.4], DZ=[4.35,5.7], DH=3.3, SILL=.9;                           // door portal on the +Z side, raised sill
const TR=[-1.25,1.95], TZ1=8.2;                                                // trench between retaining walls (x), out to z
const WING=[[1.95,4.9],[5.0,8.0],1.35];                                         // low earth wing beyond the trench: x, z, height

const RT0=5.0, SK=1.35, OV=.55;                                                // skirt: top, run, overhang
const TWX=-1.9, TWZ=3.0, TWR=1.3, TWH=6.0;                                      // round turret: middle, radius, eave
const GREEN=[[70,116,74],[60,102,66],[82,128,84],[74,110,62],[54,94,64]];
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
const front=x=>6.6-BAT*(x/CH);   // front face x at height y
// height of the earth mound's surface at (x,z): the layer it lies on, back through the slope profile
const moundY=(x,z)=>{ const f=Math.max(0,Math.min(1,(x+8.4)/3.0,(8.3-Math.abs(z))/3.9,(-1.5-x)/1.2)), P=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++) if(f<=P[k+1][1]) return MH*(P[k][0]+(P[k+1][0]-P[k][0])*(f-P[k][1])/(P[k+1][1]-P[k][1])); return MH; };


registerBuilding({ id:'de-bunker', name:'German Machine Gun Bunker', role:'Suppresses infantry, holds four soldiers · 2 × 2 tiles', dist:44, ty:2.6, seed:521,
build(H){
  const C=DE(H), {flip}=C, S=C.SAND, Q=C.QUADER, {THREE,m,add,mesh,bx,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,frustum,sandbags,hazard}=H, L=[], N=[], Bk=[], GRASS=m.W(0xffffff,{t:'grass',occ:.3,amb:.5,gain:1.02});
  // ---------- earth mound and wings with turf ----------
  { const lay=f=>MB.map((p,i)=>[p[0]+(MT[i][0]-p[0])*f,p[1]+(MT[i][1]-p[1])*f]), prof=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++) frustum(lay(prof[k][1]),lay(prof[k+1][1]),prof[k][0]*MH,prof[k+1][0]*MH,GRASS);
    const [[a,b],[c,d],h]=WING; frustum([[a,c],[b,c],[b,d],[a,d]],[[a,c-.3],[b-1.4,c-.3],[b-1.4,c+.9],[a,c+.9]],0,h,GRASS); frustum([[-1.5,-8.0],[4.9,-8.0],[4.9,-5.0],[-1.5,-5.0]],[[-1.5,-5.9],[3.5,-5.9],[3.5,-4.7],[-1.5,-4.7]],0,h,GRASS);
    const T=[],G=[]; for(let k=0;k<46;k++){ const x=-8+R()*6.2,z=-7.8+R()*15.6; T.push([x,z,.7,moundY(x,z)*.94]); } [[2.4,-7.0],[3.6,-6.4],[3.2,6.6],[4.2,7.2],[1.0,-7.4]].forEach(([x,z])=>T.push([x,z,.6,.2])); T.forEach(([x,z,k,y])=>{ for(let j=0;j<7;j++){ const b=R()*6.28; G.push([bg([x+Math.cos(b)*.2,y-.05,z+Math.sin(b)*.2],[x+Math.cos(b)*(.35+R()*.35)*k,y+(.35+R()*.5)*k,z+Math.sin(b)*(.35+R()*.35)*k],.11,.02,4),shade([64,112,36],.6)]); } }); mesh(G,m.leaf); }
  // ---------- casemate: leaning walls of sandstone blocks, corner stones in red ----------
  { frustum(CB,CT,0,CH,m.black); const vb=SL[0]/CH, vt=SL[1]/CH; for(let i=0;i<6;i++){ const o=outN(i),W=wallC(i),len=Math.hypot(W[1][0]-W[0][0],W[1][2]-W[0][2]),nu=Math.max(2,Math.round(len/1.05)), wide=i===0?SLU:[.28,.72];
      if(i===0||i===1||i===5){ grid(H,L,sub(W,0,1,0,vb),nu,3,o,Q,{off:.14,sh:.26}); [[0,wide[0]],[wide[1],1]].forEach(([a,b])=>grid(H,L,sub(W,a,b,vb,vt),1,1,o,Q,{off:.14,stag:0})); grid(H,L,sub(W,0,1,vt,1),nu,2,o,Q,{off:.14,sh:.26});
        pan(H,Bk,sub(W,wide[0],wide[1],vb,vt),o,.03,[12,12,14],0); [[vb-.09,vb],[vt,vt+.1]].forEach(([a,b])=>pan(H,L,sub(W,wide[0]-.05,wide[1]+.05,a,b),o,.34,shade(S[1],.08),0)); [[wide[0]-.05,wide[0]],[wide[1],wide[1]+.05]].forEach(([a,b])=>pan(H,L,sub(W,a,b,vb,vt),o,.3,shade(S[2],.08),0)); }
      else grid(H,L,W,nu,6,o,Q,{off:.14,sh:.26,skip:i===2?(u,v)=>{ const x=W[0][0]+(W[1][0]-W[0][0])*u; return x>DX[0]-.3&&x<DX[1]+.3&&v*CH<DH-.4; }:null});
      for(let k=0;k<6;k++){ const a=wallC(i,k*CH/6+.02,(k+1)*CH/6-.02); L.push([bg(a[0],a[3],.17+(k%2)*.05,.17+(k%2)*.05,4),shade(S[k%2?2:0],.1)]); } } }
  // ---------- skirt of green tiles, team band on its eave, paved roof ----------
  { const E=offsetPoly(CT,OV), T=offsetPoly(CT,OV-SK-.4), y0=CH-.05, B=[]; frustum(offsetPoly(CT,OV-.1),T,y0,RT0-.08,m.black); for(let i=0;i<6;i++){ const j=(i+1)%6,o=outN(i),W=[[E[i][0],y0,E[i][1]],[E[j][0],y0,E[j][1]],[T[j][0],RT0,T[j][1]],[T[i][0],RT0,T[i][1]]],len=Math.hypot(E[j][0]-E[i][0],E[j][1]-E[i][1]); grid(H,L,W,Math.max(2,Math.round(len/.68)),6,[o[0],1.1,o[2]],GREEN,{off:.13,sh:.3,k:.015}); L.push([bg(W[0],W[3],.14,.12,6),shade(GREEN[4],.1)],[bg(W[3],W[2],.13,.13,6),shade(S[2],.1)]);
      const n=Math.max(1,Math.round(len)),t=Math.atan2(-(W[1][2]-W[0][2]),W[1][0]-W[0][0]); for(let k=0;k<n;k++){ const f=(k+.5)/n,p=[0,1,2].map(e=>W[0][e]+(W[1][e]-W[0][e])*f); B.push(at(GEO(len/n-.1,.24,.12),p[0]+o[0]*.05,y0-.08,p[2]+o[2]*.05,0,t,0)); } L.push([at(GEO(len,.3,.1),(W[0][0]+W[1][0])/2-o[0]*.03,y0-.08,(W[0][2]+W[1][2])/2-o[2]*.03,0,t,0),[22,22,24]]); }
    add(H.merge(B),m.team); const F=T.map(p=>p); frustum(F,F,RT0-.1,RT0,m.slab); const inside=(px,pz)=>F.every((a,i)=>{ const b=F[(i+1)%6],c=(b[0]-a[0])*(pz-a[1])-(b[1]-a[1])*(px-a[0]),d=(b[0]-a[0])*(0-a[1])-(b[1]-a[1])*(1-a[0]); return c*d>0; }); for(let x=-3.4;x<5;x+=1.05) for(let z=-4.2;z<4;z+=1.05) if([[x,z],[x+1,z],[x,z+1],[x+1,z+1]].every(p=>inside(...p))) bb(L,x+.02,x+1.0,RT0-.02,RT0+.08,z+.02,z+1.0,shade(pick(Q),.2)); }
  // ---------- machine gun in the long slit under a stone hood ----------
  { const y=(SL[0]+SL[1])/2, xs=front(y), z0=-2.9+5.8*SLU[0], z1=-2.9+5.8*SLU[1]; for(let k=0;k<=5;k++) L.push([at(GEO(.14,SL[1]-SL[0],.1),xs+.16,y,z0+(z1-z0)*k/5),[58,62,64]]); for(let k=0;k<5;k++) L.push([at(GEO(.75,.24,(z1-z0+.6)/5-.04),xs+.22,SL[1]+.3,z0-.3+(z1-z0+.6)*(k+.5)/5,0,0,.12),shade(S[k%3],.1)]);
    L.push([at(cy(.11,.11,1.3,10),xs+.35,y+.02,0,0,0,-PI/2),[52,56,50]],[at(cy(.07,.07,1.3,8),xs+1.55,y+.02,0,0,0,-PI/2),[34,36,34]],[at(cy(.11,.11,.24,8),xs+2.2,y+.02,0,0,0,-PI/2),[24,26,24]]); }
  // ---------- round turret with a tiled cone ----------
  { const B=[]; C.rundturm(TWX,TWZ,TWR,CH-.4,TWH,{cols:Q,h:.5,len:.8,slits:[[.3,5.2,.4,.9],[1.1,5.2,.4,.9],[1.9,5.2,.4,.9]]}); C.ringbox(B,TWX,TWZ,TWH-.05,TWR-.03,{h:.24,d:.24,n:14,q:S[2]}); mesh(B); C.kegel(TWX,TWZ,TWH+.12,TWR+.42,2.5,{mat:'biber',n:14,fine:.62,ball:0,band:0}); }
  // ---------- door with steps, timbered porch gable, trench walls ----------
  { const Z=face('z',DZ[1]), c=(DX[0]+DX[1])/2, w=1.25; bx(DX[0]-.2,DX[1]+.2,0,DH,DZ[0],DZ[1]-.02,m.slab); C.wall(Z,DX[0]-.25,DX[1]+.25,0,DH,'quader',{k:.6,holes:[[c-.72,c+.72,SILL,SILL+2.2]]}); [face('x',DX[1]+.25),flip(face('x',DX[0]-.25))].forEach(F=>C.wall(F,DZ[0],DZ[1],0,DH,'quader',{k:.6})); C.doors(Z,c,1.3,2.05,{y0:SILL,n:1,q:C.TANNE,fr:S[1],glassy:0}); hazard(Z,c-1.05,c-.85,SILL,SILL+2.1,0,.24,1); hazard(Z,c+.85,c+1.05,SILL,SILL+2.1,0,.24,1);
    C.seamroof({kind:'gable',mat:'biber',x0:c-w,x1:c+w,z0:DZ[0]-1.6,z1:DZ[1],y:DH,h:1.35,over:.25,overl:.2,ax:'z',fine:.6,s:.5,ends:[1],gable:'fachwerk',gstep:.7,gst:9,band:0});
    for(let k=0;k<3;k++) bb(L,DX[0]+.1,DX[1]-.1,0,SILL-k*.3,DZ[1]+k*.32,DZ[1]+(k+1)*.32,shade(Q[3],.12)); for(let k=0;k<7;k++) bb(L,TR[0]+.3,TR[1]-.3,0,.12,DZ[1]+1.05+k*.36,DZ[1]+1.36+k*.36,shade(pick(C.LAERCHE),.2));
    [[TR[0],3.2,.6],[TR[1],1.6,.5]].forEach(([x,h0,h1])=>{ for(let z=DZ[1]+.02,q=0;z<TZ1-.1;z+=.62,q++){ const h=h0+(h1-h0)*(z-DZ[1])/(TZ1-DZ[1]), n=Math.max(1,Math.round(h/.45)); for(let j=0;j<n;j++) bb(L,x-.2,x+.2,j*h/n+.02,(j+1)*h/n-.02,z+.02,z+.6,shade(pick(Q),.24)); bb(L,x-.27,x+.27,h,h+.12,z+.01,z+.61,shade(S[1],.12)); } }); }
  // ---------- roof kit ----------
  { const y=RT0+.05; L.push([at(cy(.16,.18,1.1,10),3.3,y+.55,-1.6),[70,76,62]],[at(GEO(.42,.36,.3),3.38,y+1.2,-1.6),[60,66,54]]); N.push([at(GEO(.04,.16,.24),3.6,y+1.22,-1.6),[60,110,126]]); [[2.4,1.7],[3.2,1.0]].forEach(([x,z])=>L.push([at(cy(.17,.17,.8,10),x,y+.4,z),C.KUPFER],[at(cy(.2,.4,.26,12),x,y+.9,z),C.KUPFER])); bb(L,1.0,2.1,y,y+.3,-2.8,-1.7,[92,98,100]); bb(L,.95,2.15,y+.3,y+.38,-2.85,-1.65,C.STAHL); L.push([bg([.6,y,-.6],[.6,y+2.9,-.6],.035,.02,4),[60,60,60]]); sandbags(4.0,-.2,1.9,2,PI/2,y); sandbags(3.4,5.75,2.6,2,0,WING[2]-.15); }
  { const c=(DX[0]+DX[1])/2; bb(L,c-.25,c+.25,DH-.02,DH+.12,DZ[1],DZ[1]+.55,C.STAHL); bb(N,c-.2,c+.2,DH-.1,DH-.02,DZ[1]+.1,DZ[1]+.5,[255,226,160]); [[1.25,7.3,0],[1.25,7.8,0],[1.25,7.55,.42]].forEach(([x,z,y])=>{ bb(L,x-.3,x+.3,y,y+.4,z-.22,z+.22,shade([88,100,64],.12)); bb(L,x-.31,x+.31,y+.15,y+.24,z-.23,z+.23,C.GELB); }); }
  mesh(L); mesh(Bk,m.black); mesh(N,m.sign);
} });
}
