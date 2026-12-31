// British coastal battery (gb-coastal), 3 × 3 tiles, finished building only: the same plan as `coastal`. Kept: casemate under grass banks, the naval gun in its armoured
// house (group `gun` traverses), magazine entrance with trolley and davit, the fire-control tower with the turning `rangefinder`.
// British: a Victorian sea fort. A bowed front of pale granite blocks with a row of iron-shielded arches, battlements all round, a round granite tower.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const CX0=-14.2, CX1=8.6, CZ0=-9.6, CZ1=9.6, CH=6.4;            // casemate box and roof height
const BW=5.8, GX=1.9, GH=CH-1.9;                                  // berm width; front glacis run and height
const SL=[[-7.2,-1.2],[1.2,7.2]], SY=[GH+.6,GH+1.35];              // observation slits in the strip above the glacis                                                     // earth berm width on the flanks and back
const EX0=-4.6, EX1=2.4;                                          // magazine entrance cut in the +Z berm
const TX=-4.6, TZ=0, TR=5.3;                                      // gun house centre and turret ring radius
const GY0=CH+.9, GY1=GY0+3.9;                                     // gun house: underside, roof
const TRN=[TX+5.3,GY0+1.6,TZ];                                   // trunnion / mantlet point
const BL=15.4, BEL=.07;                                           // barrel length and elevation
const FX0=-13.4, FX1=-8.6, FZ0=-9.0, FZ1=-4.2, FH=CH+11.4;        // fire-control tower on the back corner
const BOT=[[4.9,-2.3],[4.9,2.3],[1.8,3.9],[-5.6,3.9],[-6.4,3.0],[-6.4,-3.0],[-5.6,-3.9],[1.8,-3.9]].map(([x,z])=>[x*1.18,z*1.12]);
const TOP=[[3.4,-1.6],[3.4,1.6],[1.2,3.0],[-4.8,3.0],[-5.6,2.3],[-5.6,-2.3],[-4.8,-3.0],[1.2,-3.0]].map(([x,z])=>[x*1.18,z*1.12]);
const ARM=[[88,108,100],[80,99,92],[96,117,109],[84,104,96],[92,112,104]];     // naval grey armour plates
const PREC=[[200,196,184],[188,184,172],[210,206,195],[176,172,161]];
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
const SC=[[132,128,120],[116,112,106],[146,140,132],[104,100,96]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const GRAN={kind:PREC,len:1.35,h:.66}, SP=5.1;                      // granite blocks, spring line of the casemate arches
const bow=z=>CX1+GX*Math.sqrt(Math.max(0,1-(z/(CZ1+.9))**2)*1.0);   // the bowed front

registerBuilding({ id:'gb-coastal', name:'British Coastal Battery', role:'Bombards naval targets · 3 × 3 tiles', dist:88, ty:9, seed:242,
// watching the sea: the gun house traverses slowly a few degrees either side of +X while the rangefinder on the
// fire-control tower sweeps a wider arc a quarter cycle ahead of it, as if the director leads and the gun follows
anim:{ frames:16, fps:6, run(root,t){ const a=2*Math.PI*t, g=root.getObjectByName('gun'), r=root.getObjectByName('rangefinder'); if(g) g.rotation.y+=.22*Math.sin(a); if(r) r.rotation.y+=.5*Math.sin(a+Math.PI/2)-.5; } },

build(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,trim,pipe,rounds,drum,YEL,RED,GRN,tufts}=H;
  const C=GB(H);
  casemate(H,C); berms(H); entrance(H); roofkit(H);
  ring(H);
  // the gun house and barrel go on one group pivoting on the turret ring, so the standing battery can traverse
  { const n0=H.root.children.length; gunhouse(H); barrel(H); const kids=H.root.children.slice(n0), g=H.group(TX,0,TZ); g.name='gun'; kids.forEach(k=>{ g.add(k); k.position.x-=TX; k.position.z-=TZ; }); }
  tower(H,C); davit(H);
  { const P=[]; rounds(P,EX0+1.4,CZ1+3.6); rounds(P,EX0+3.6,CZ1+3.8); drum(P,EX1+.9,CZ1+4.2,GRN); drum(P,EX1+.9,CZ1+3.0,RED); mesh(P); }
  tufts([[CX1+1.2,-10.6],[CX1+1.6,7.4],[-15.6,12.8],[12.6,11.4],[-6,14.6],[4,-13.6]]);
} });

// ---------- parts ----------
// triangles and lapped plates on arbitrary quads (the faceted gun house)
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const lerp=(A,B,t)=>A.map((v,i)=>v+(B[i]-v)*t);
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// cover the quad A-B-C-D (A,B along the bottom) with nu × nv plates, staggered every other row
function plates(H,L,A,B,C,D,r,nu,nv,cols,{off=.1,keep=()=>1}={}){ for(let j=0;j<nv;j++){ const s=j%2?.5:0; for(let i=-1;i<nu;i++){ const u0=Math.max(0,(i+s)/nu),u1=Math.min(1,(i+1+s)/nu); if(u1-u0<.2/nu||!keep(u0,j/nv)) continue; const v0=j/nv,v1=(j+1)/nv,P=(u,v)=>lerp(lerp(A,B,u),lerp(D,C,u),v);
  plate4(H.THREE,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,H.shade(H.pick(cols),.12)); } } }

// the casemate walls: precast panels over a solid core; shell leaves the core out (build stage)
// casemate: bowed granite front, five arches with iron shields and gun slots, battlements
function casemate(H,C){ const {m,bx,bb,mesh,shade,pick,face,root,extrude,R}=H,{flip}=C,T=CH+.4,L=[],K=[],Z=face('z',CZ1),AR=[-7.4,-3.7,0,3.7,7.4],hw=1.15; bx(CX0,CX1,0,CH,CZ0,CZ1,m.slab);
  { const n=16; for(let i=0;i<n;i++){ const a=CZ0+(CZ1-CZ0)*i/n,b=CZ0+(CZ1-CZ0)*(i+1)/n; bx(CX1-.2,Math.min(bow(a),bow(b))-.12,0,CH,a,b,m.slab); } }
  const arch=o=>1.3+2.1+1.15*Math.sqrt(Math.max(0,1-(o/hw)**2)),inA=(z,y)=>AR.some(c=>Math.abs(z-c)<hw+.05&&y>1.25&&y<arch(z-c)); // front blocks, course by course, cut round the arches
  const rows=Math.round(T/.66); for(let j=0;j<rows;j++){ const y0=T*j/rows,y1=T*(j+1)/rows,n=14; for(let i=-1;i<n;i++){ const a=Math.max(CZ0,CZ0+(CZ1-CZ0)*(i+(j%2)/2)/n),b=Math.min(CZ1,CZ0+(CZ1-CZ0)*(i+1+(j%2)/2)/n); if(b-a<.1) continue; const k=3; for(let q=0;q<k;q++){ const c=a+(b-a)*q/k,d=a+(b-a)*(q+1)/k,z=(c+d)/2; if(inA(z,(y0+y1)/2)) continue; const e=bow(z); bb(L,e-.4,e+.06+(j<2?.3-j*.12:0),y0+.035,y1-.035,c+(q?0:.04),d-(q===k-1?.04:0),K.q=q?K.q:shade(pick(PREC),.2)); } } }
  AR.forEach(c=>{ const e=bow(c); bb(K,e-1,e-.35,1.2,4.7,c-hw,c+hw,[16,18,20]); const I=C.DGREEN.map(v=>v*1.25+12); for(let i=0;i<4;i++) for(const [a,b] of [[1.3,2.3],[2.95,3.9]]) bb(K,e-.45,e-.1,a,Math.min(b,arch(-hw+(i+.5)*hw/2)),c-hw+i*hw/2+.03,c-hw+(i+1)*hw/2-.03,shade(I,.15)); bb(K,e-.4,e+.02,2.3,2.42,c-hw,c+hw,[60,66,62]); bb(K,e-.4,e+.02,2.83,2.95,c-hw,c+hw,[60,66,62]); K.push([H.bg([e-.6,2.62,c],[e+.75,2.68,c],.17,.13,10),[40,44,44]]); bb(K,e-.5,e+.28,1.0,1.3,c-hw-.35,c+hw+.35,shade(C.PORT[2],.06));
    for(let i=0;i<9;i++){ const p=t=>{ const o=-hw-.12+(2*hw+.24)*t; return [bow(c+o)+.02,1.3+2.1+(1.32)*Math.sin(Math.PI*t)**.62,c+o]; },a=p(i/9),b=p((i+1)/9); K.push([H.bg(a,b,.27,.27,4),shade(i%2?C.PORT[1]:C.PORT[2],.06)]); } });
  // string course, team line and battlements along the bow
  { const n=18,TT=[]; for(let i=0;i<n;i++){ const a=CZ0+(CZ1-CZ0)*i/n,b=CZ0+(CZ1-CZ0)*(i+1)/n,e=bow((a+b)/2); bb(K,e-.5,e+.3,T-.05,T+.22,a,b,shade(C.PORT[2],.06)); bb(K,e-.5,e+.12,T+.22,T+.62,a+.02,b-.02,shade(pick(PREC),.14)); bb(TT,e,e+.17,T-.62,T-.28,a+.05,b-.05,[1,1,1]); if(i%2===0&&Math.abs((a+b)/2)>1.7||i===0||i===n-1){ bb(K,e-.5,e+.12,T+.64,T+1.35,a-.08,b+.08,shade(pick(PREC),.14)); bb(K,e-.6,e+.22,T+1.35,T+1.52,a-.14,b+.14,shade(C.PORT[2],.06)); } } mesh(TT.map(q=>q[0]),m.team); }
  mesh(L); mesh(K);
  C.wall(Z,CX0,CX1+.1,0,T,PREC,{tw:1.35,th:.66,holes:[[EX0+.6,EX1-.6,0,4.4]]}); C.wall(flip(face('z',CZ0)),CX0,CX1+.1,0,T,PREC,{tw:1.35,th:.66}); C.wall(flip(face('x',CX0)),CZ0,CZ1,0,T,PREC,{tw:1.35,th:.66});
  const bt={kind:PREC,cap:C.PORT[2],w:1.15,g:.8,h:.72,b:.4}; C.battlement(Z,CX0,EX0-.2,T,{...bt,band:1}); C.battlement(Z,EX1+.2,CX1+.4,T,{...bt,band:1}); C.battlement(flip(face('z',CZ0)),CX0,CX1+.4,T,bt); C.battlement(flip(face('x',CX0)),CZ0,CZ1,T,bt);
  { const L=[],n=Math.round((CX1-CX0)/2.3),k=Math.round((CZ1-CZ0)/2.3),w=(CX1-CX0)/n,d=(CZ1-CZ0)/k; bx(CX0+.1,CX1-.1,CH-.05,CH+.05,CZ0+.1,CZ1-.1,m.black); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=CX0+i*w,z0=CZ0+j*d; if(Math.hypot(x0+w/2-TX,z0+d/2-TZ)<TR-.6) continue; bb(L,x0+.06,x0+w-.06,CH,CH+.18+H.R()*.03,z0+.06,z0+d-.06,shade(pick(PREC),.12)); } mesh(L); }
  { const S=[]; for(let i=0;i<8;i++){ const a=CZ0+.1+i*2.38,b=a+2.3; bb(S,CX1-.15,Math.min(bow(a),bow(b))-.45,CH,CH+.18,a,b,shade(pick(PREC),.12)); } mesh(S); } }

// earth: grass slopes against the back and both flanks, cut away at the magazine entrance; near scales the +Z bank for build3
function berms(H,{near=1,burnt=0,low=0}={}){ const {m}=H, top=low?1.7:CH-1.4, W=low?BW*.8:BW;
  // along X against the flank walls: hipped toward the sunny front, square where it meets the back bank
  bank(H,CX0-.4,CX1-1.0,CZ0,-1,W,top,0,1);
  if(near>0){ const t=top*near,w=W*Math.max(.5,near); bank(H,EX1+.3,CX1-1.0,CZ1,1,w,t,0,1); bank(H,CX0-.4,EX0-.3,CZ1,1,w,t,0,0); }
  // the back bank, along Z against the back wall
  bank(H,CZ0-W*.5,CZ1+W*.5,CX0,-1,W*.62,top,0,0,'z');
  // turf: tussocks and low shrubs over every slope so no bank reads as one smooth sheet; scorched brown after a hit
  const T=[]; turf(H,T,CX0-.4,CX1-1.0,CZ0,-1,W,top,'x',burnt,60); if(near>0){ turf(H,T,EX1+.3,CX1-1.0,CZ1,1,W*Math.max(.5,near),top*near,'x',burnt,Math.round(26*near)); turf(H,T,CX0-.4,EX0-.3,CZ1,1,W*Math.max(.5,near),top*near,'x',burnt,Math.round(22*near)); }
  turf(H,T,CZ0-W*.5,CZ1+W*.5,CX0,-1,W*.62,top,'z',burnt,40); if(T.length) H.mesh(T,m.leaf); }
function turf(H,T,a0,a1,zw,s,W,top,ax,burnt,n){ const {R,J,bg,shade,pick}=H, d1=.9+(W-.9)*.45, Y=d=>d<.9?top:d<d1?top-(top*.4)*(d-.9)/(d1-.9):top*.6*(W-d)/(W-d1);
  const G=burnt?[[70,58,44],[58,50,40],[84,70,52]]:[[78,118,40],[92,130,46],[68,104,36],[104,136,52]];
  for(let i=0;i<n;i++){ const a=a0+.6+R()*(a1-a0-1.2), d=.5+R()*(W-.9), y=Y(d)-.08, x=ax==='x'?a:zw+s*d, z=ax==='x'?zw+s*d:a, big=R()<.25, k=big?9:6, sc=big?1.1:.7;
    for(let j=0;j<k;j++){ const b=R()*6.28, r=(.25+R()*.4)*sc; T.push([bg([x+Math.cos(b)*.15,y,z+Math.sin(b)*.15],[x+Math.cos(b)*r,y+(.3+R()*.45)*sc*(burnt?.6:1),z+Math.sin(b)*r],.12,.02,4),shade(pick(G),.25)]); } } }
// one earth bank: profile rows (distance from the wall, height), hipped ends where asked; ax 'x' runs along X with the wall at z=zw
function bank(H,a0,a1,zw,s,W,top,hipA,hipB,ax='x'){ const {THREE,add,m}=H, R=[[0,top],[.9,top],[.9+(W-.9)*.45,top*.6],[W,0]], p=[], P=(a,d,y)=>ax==='x'?[a,y,zw+s*d]:[zw+s*d,y,a], out=(v)=>ax==='x'?[0,0,s]:[s,0,0];
  const ea=k=>hipA&&k>0?a0-(R[k][0]-.9):a0, eb=k=>hipB&&k>0?a1+(R[k][0]-.9):a1;
  for(let k=0;k<R.length-1;k++){ const [d0,y0]=R[k],[d1,y1]=R[k+1]; quad(p,P(ea(k),d0,y0),P(eb(k),d0,y0),P(eb(k+1),d1,y1),P(ea(k+1),d1,y1),k?ax==='x'?[0,1,s]:[s,1,0]:[0,1,0]); }
  [[0,hipA,-1],[1,hipB,1]].forEach(([e,hip,dir])=>{ const E=e?eb:ea, ref=ax==='x'?[dir,.3,0]:[0,.3,dir];
    if(hip){ for(let k=0;k<R.length-1;k++){ const [d0,y0]=R[k],[d1,y1]=R[k+1]; quad(p,P(E(k),0,y0),P(E(k),d0,y0),P(E(k+1),d1,y1),P(E(k+1),0,y1),ref); } }
    else { const Q=[P(E(0),0,0),P(E(0),W,0),P(E(0),R[2][0],R[2][1]),P(E(0),.9,top),P(E(0),0,top)]; for(let i=1;i<Q.length-1;i++) tri(p,Q[0],Q[i],Q[i+1],ref); } });
  add(geo(THREE,p),m.grass); }

// magazine entrance: cut through the near berm, retaining wing walls, heavy sliding blast doors, rails, hazard edges
function entrance(H,{doors=1,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,hazard,THREE,at,GEO}=H, Z=face('z',CZ1), cols=burnt?SC:PREC;
  // wing walls stepping down with the bank
  [EX0-.3,EX1+.3].forEach((x,k)=>{ const L=[]; for(let s=0;s<4;s++){ const z0=CZ1+s*1.1,h=CH+.4-s*1.55; for(let y=0;y<h;y+=1.5) bb(L,x-.3,x+.3,y+.03,Math.min(h,y+1.5),z0+.03,z0+1.07,shade(pick(cols),.16)); bb(L,x-.36,x+.36,h,h+.22,z0,z0+1.1,burnt?[100,96,92]:[196,194,188]); } mesh(L); });
  // portal frame round the door
  { const L=[]; Z.bb(L,EX0-.2,EX1+.2,4.6,5.6,0,.8,shade(pick(cols),.1)); Z.bb(L,EX0-.2,EX0+.4,0,4.6,0,.8,shade(pick(cols),.1)); Z.bb(L,EX1-.4,EX1+.2,0,4.6,0,.8,shade(pick(cols),.1)); mesh(L); }
  Z.bx(EX0+.4,EX1-.4,0,4.6,-.5,.02,m.black);
  if(doors&&!burnt){ const L=[],OD=[[118,126,124],[110,118,116],[126,132,130]],s0=EX0+.4,s1=(EX0+EX1)/2+.6; Z.bb(L,s0,s1,.05,4.5,.1,.4,OD[0]); for(let i=0;i<8;i++) Z.bb(L,s0+.1,s1-.1,.2+i*.54,.2+i*.54+.36,.4,.56,shade(pick(OD),.15)); Z.bb(L,s1-.2,s1-.05,.05,4.5,.4,.6,[60,64,66]); Z.bb(L,EX0+.4,EX1-.4,4.5,4.75,.1,.9,[70,78,84]); mesh(L); hazard(Z,EX0-.2,EX0+.2,0,4.5,.8,1.0,1); hazard(Z,EX1-.2,EX1+.2,0,4.5,.8,1.0,1); }
  if(burnt){ const L=[]; Z.bb(L,EX0+.2,EX0+3.6,0,.5,1.2,4.4,[70,74,72]); mesh(L); }
  // apron slab and trolley rails out of the door
  { const L=[]; bb(L,EX0,EX1,0,.14,CZ1,CZ1+BW+.6,[150,148,142]); [-.7,.7].forEach(o=>bb(L,(EX0+EX1)/2+o-.07,(EX0+EX1)/2+o+.07,.14,.24,CZ1-.2,CZ1+BW+.4,[90,94,96])); if(!burnt){ bb(L,(EX0+EX1)/2-.8,(EX0+EX1)/2+.8,.24,.9,CZ1+1.6,CZ1+3.0,[96,104,84]); [[-.6,1.8],[.6,1.8],[-.6,2.8],[.6,2.8]].forEach(([a,b])=>L.push([at(new THREE.CylinderGeometry(.16,.16,.1,8),(EX0+EX1)/2+a,.3,CZ1+b,Math.PI/2,0,0),[30,30,30]])); for(let i=0;i<3;i++) L.push([at(new THREE.CylinderGeometry(.24,.26,1.2,9),(EX0+EX1)/2-.5+i*.5,1.5,CZ1+2.3),[214,160,52]],[at(new THREE.ConeGeometry(.22,.7,9),(EX0+EX1)/2-.5+i*.5,2.45,CZ1+2.3),[60,66,70]]); } mesh(L); } }

// roof: ventilator mushrooms, hatch over the hoist, guard rail along the front, cable tray to the tower
function roofkit(H){ const {m,bb,mesh,bg,cy,at,THREE,YEL,shade}=H, L=[], y=CH+.18;
  [[-10.6,4.8],[-10.6,7.4],[4.4,-7.4],[-6.4,-7.6]].forEach(([x,z])=>{ L.push([at(new THREE.CylinderGeometry(.35,.35,1.0,10),x,y+.5,z),[170,176,178]],[at(new THREE.CylinderGeometry(.8,.6,.4,12),x,y+1.2,z),[150,156,158]]); });
  bb(L,EX0+.6,EX1-.6,y,y+.5,CZ1-3.6,CZ1-1.0,[110,118,116]); bb(L,EX0+.8,EX1-.8,y+.5,y+.62,CZ1-3.4,CZ1-1.2,[96,104,100]);
  const rail=(a,b)=>{ const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.6,1.15].forEach(h=>L.push([bg([a[0],CH+1.0+h,a[1]],[b[0],CH+1.0+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,CH+1.0,z],[x,CH+2.15,z],.06,.06,4),YEL]); } };
  bb(L,FX1,TX-TR+.2,y,y+.16,-4.6,-4.2,[40,44,46]); mesh(L); }
// turret ring: armoured skirt plates on a raised collar
function ring(H,{burnt=0}={}){ const {m,add,bb,mesh,shade,pick,THREE,at}=H, L=[], n=24, y0=CH+.1;
  add(new THREE.CylinderGeometry(TR-.2,TR-.2,GY0-y0,24),m.dark,TX,(y0+GY0)/2,TZ);
  for(let k=0;k<n;k++){ const t=(k+.5)/n*Math.PI*2; L.push([at(new THREE.BoxGeometry(.3,GY0-y0-.1,2*TR*Math.tan(Math.PI/n)-.08),TX+Math.cos(t)*TR,(y0+GY0)/2,TZ-Math.sin(t)*TR,0,t,0),shade(pick(burnt?SC:PREC),.14)]); }
  mesh(L); }

// gun house: faceted armour, every facet in lapped plates; plated(i,u,v) leaves plates off for the stages
function gunhouse(H,{plated=()=>1,burnt=0}={}){ const {m,frustum,mesh,bb,shade,pick,THREE,trim,add}=H, P=a=>a.map(([x,z])=>[x+TX,z+TZ]), B=P(BOT), T=P(TOP), cols=burnt?[[74,74,72],[62,62,60],[88,86,82]]:ARM;
  frustum(B,T,GY0,GY1-.05,burnt?m.rub:m.dark);
  const L=[],c=[TX,0,TZ]; for(let i=0;i<B.length;i++){ const j=(i+1)%B.length,A=[B[i][0],GY0,B[i][1]],Bq=[B[j][0],GY0,B[j][1]],C=[T[j][0],GY1,T[j][1]],D=[T[i][0],GY1,T[i][1]],len=Math.hypot(Bq[0]-A[0],Bq[2]-A[2]),r=[(A[0]+Bq[0])/2-TX,0,(A[2]+Bq[2])/2-TZ];
    plates(H,L,A,Bq,C,D,r,Math.max(1,Math.round(len/1.6)),3,cols,{keep:(u,v)=>plated(i,u,v)}); }
  // roof plates
  { const xs=[-5.3,-3.6,-1.9,-.2,1.5],zs=[-2.6,-1.3,0,1.3]; xs.forEach((x,i)=>zs.forEach((z,j)=>{ if(!plated(9,i/xs.length,j/zs.length)) return; if(burnt&&(i+j)%3===0) return; bb(L,TX+x+.05,TX+x+1.65,GY1-.05,GY1+.12,TZ+z+.05,TZ+z+1.25,shade(pick(cols),.12)); })); }
  mesh(L); if(burnt) return;
  // hatches, periscopes, sight hoods, lifting eyes, and the gunlayer's sight box on the near side
  { const L=[],y=GY1+.12; bb(L,TX-4.2,TX-2.8,y,y+.35,TZ+.6,TZ+2.0,[96,104,104]); bb(L,TX-4.2,TX-2.8,y,y+.35,TZ-2.0,TZ-.6,[96,104,104]); [[-3.5,1.3],[-3.5,-1.3]].forEach(([x,z])=>bb(L,TX+x-.25,TX+x+.25,y+.35,y+.75,TZ+z-.25,TZ+z+.25,[60,66,70])); bb(L,TX+.2,TX+1.4,y,y+.7,TZ-2.6,TZ-1.8,[96,104,104]); bb(L,TX+1.4,TX+1.5,y+.25,y+.55,TZ-2.5,TZ-1.9,[40,60,70]);
    [[-1,1.9],[-1,-1.9],[-5,1.9],[-5,-1.9]].forEach(([x,z])=>bb(L,TX+x-.12,TX+x+.12,y,y+.3,TZ+z-.04,TZ+z+.04,[60,66,70]));
    // radome of the fire-control sensor on the gun house roof
    L.push([H.at(new THREE.CylinderGeometry(.7,.8,.6,12),TX-1.0,y+.3,TZ),[170,176,178]]); L.push([H.at(new THREE.SphereGeometry(.75,12,8,0,Math.PI*2,0,Math.PI/2),TX-1.0,y+.6,TZ),[226,228,226]]); mesh(L); }
  // thin team band round the gun house and the mantlet shroud
  { const L=[]; for(let i=0;i<B.length;i++){ const j=(i+1)%B.length,t=.82,A=lerp([B[i][0],GY0,B[i][1]],[T[i][0],GY1,T[i][1]],t),Bq=lerp([B[j][0],GY0,B[j][1]],[T[j][0],GY1,T[j][1]],t),len=Math.hypot(Bq[0]-A[0],Bq[2]-A[2]),n=Math.max(1,Math.round(len/1.0)); for(let k=0;k<n;k++){ const p=lerp(A,Bq,(k+.5)/n),g=new THREE.BoxGeometry(len/n-.12,.4,.12),ang=Math.atan2(-(Bq[2]-A[2]),Bq[0]-A[0]),out=[p[0]-TX,0,p[2]-TZ],ol=Math.hypot(out[0],out[2]); g.rotateY(ang); g.translate(p[0]+out[0]/ol*.2,p[1],p[2]+out[2]/ol*.2); L.push(g); } } add(H.merge(L),m.team); }
  // mantlet: armoured box with a sloped shroud the barrel passes through
  { const L=[],[x,y,z]=TRN; bb(L,x-.6,x+.6,y-1.0,y+1.0,z-1.3,z+1.3,[104,112,110]); bb(L,x+.6,x+1.4,y-.7,y+.7,z-.9,z+.9,[112,120,118]); for(let i=0;i<3;i++) bb(L,x+.62,x+1.42,y-.7+i*.48,y-.7+i*.48+.4,z+.9,z+.98,[80,86,86]); mesh(L); } }

function barrel(H){ barrelGeo(H,[TRN[0]+1.4,TRN[1],TRN[2]],BEL,0); }
// barrel built in sections along local +X: sleeve, bore evacuator, thinner chase, muzzle brake
function barrelGeo(H,p,el,yaw,{burnt=0,len=BL}={}){ const {group,add,merge,shade,pick,THREE,m,at}=H, g=group(...p); g.rotation.set(0,yaw,el); const L=[],cols=burnt?[[70,70,68],[60,60,58],[80,78,74]]:[[110,118,116],[104,112,110],[118,126,124]];
  const sec=[[0,2.8,.8,.78],[2.8,5.4,.68,.64],[5.4,6.4,.86,.86],[6.4,len-1.6,.58,.5]]; sec.forEach(([a,b,r0,r1],k)=>{ const n=Math.max(1,Math.round((b-a)/1.5)); for(let i=0;i<n;i++){ const s0=a+(b-a)*i/n,s1=a+(b-a)*(i+1)/n,ra=r0+(r1-r0)*i/n,rb=r0+(r1-r0)*(i+1)/n; L.push([at(new THREE.CylinderGeometry(rb,ra,s1-s0-.06,16),(s0+s1)/2,0,0,0,0,-Math.PI/2),shade(pick(cols),.1)]); L.push([at(new THREE.CylinderGeometry(ra+.05,ra+.05,.1,16),s0+.04,0,0,0,0,-Math.PI/2),burnt?[50,50,48]:[80,86,86]]); } });
  const mb=len-1.6; L.push([at(new THREE.BoxGeometry(1.6,1.1,1.5),mb+.8,0,0),burnt?[56,56,54]:[92,98,98]]); [0,1,2].forEach(k=>L.push([at(new THREE.BoxGeometry(.18,1.22,1.62),mb+.3+k*.5,0,0),burnt?[40,40,38]:[60,66,66]])); L.push([at(new THREE.CylinderGeometry(.36,.36,.1,12),len+.02,0,0,0,0,-Math.PI/2),[16,16,16]]);
  if(!burnt) [-1,1].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.22,.22,2.8,10),1.4,.92,o*.5,0,0,-Math.PI/2),[150,156,156]]); L.push([at(new THREE.BoxGeometry(.4,.5,.4),.2,.75,o*.5),[96,104,104]]); });
  add(merge(L),m.any,0,0,0,g); return g; }
// round granite tower with battlements, glass lookout, the turning rangefinder
function tower(H,C){ const {m,bb,mesh,shade,pick,bg,add,THREE,group,merge,at}=H,cx=(FX0+FX1)/2,cz=(FZ0+FZ1)/2,r=2.75,h=FH-4,L=[],G=[]; const y=C.drum(cx,cz,r,h,{y0:CH-.2,kind:PREC,slits:2,band:1,w:1.0,batter:.93});
  mesh([[at(H.cy(r+.12,r-.1,.6,24),cx,h-.45,cz),shade(C.PORT[2],.05)],[at(H.cy(r+.12,r+.2,.7,24),cx,CH+.4,cz),shade(C.PORT[2],.05)]]);
  const R0=1.85,n=12; add(H.cy(R0-.06,R0-.06,FH-y,n),m.black,cx,(y+FH)/2,cz); for(let i=0;i<n;i++){ const a=(i+.5)/n*2*Math.PI,b=i/n*2*Math.PI; L.push([at(new THREE.BoxGeometry(.95,1.7,.14),cx+Math.sin(a)*R0,y+.85,cz+Math.cos(a)*R0,0,a,0),shade(pick(PREC),.12)]); G.push([at(new THREE.BoxGeometry(.8,FH-y-2,.1),cx+Math.sin(a)*R0,(y+1.8+FH-.2)/2,cz+Math.cos(a)*R0,0,a,0),shade(pick(H.R()<.25?H.WARM:H.GLASS),.25)]); L.push([bg([cx+Math.sin(b)*(R0+.06),y,cz+Math.cos(b)*(R0+.06)],[cx+Math.sin(b)*(R0+.06),FH,cz+Math.cos(b)*(R0+.06)],.08,.08,4),C.IRONW]); } mesh(G,m.pane); L.push([at(H.cy(R0+.45,R0+.55,.4,20),cx,FH+.15,cz),C.PORT[2]],[at(H.cy(R0+.2,R0+.4,.2,20),cx,FH+.42,cz),C.LEAD[1]]); mesh(L);
  {
  add(new THREE.CylinderGeometry(1.2,1.3,.6,16),m.dark,(FX0+FX1)/2,FH+.8,(FZ0+FZ1)/2);
  const g=group((FX0+FX1)/2,FH+1.1,(FZ0+FZ1)/2); g.name='rangefinder'; g.rotation.y=-.85; const L=[]; L.push([H.at(new THREE.BoxGeometry(1.8,1.1,1.6),0,.55,0),[110,118,116]]); for(let i=0;i<6;i++) L.push([H.at(new THREE.CylinderGeometry(.42,.42,1.25,14),0,.9,-3.6+i*1.3+.65,Math.PI/2,0,0),shade(pick([[214,218,212],[204,208,202],[222,224,218]]),.08)]);
  [-1,1].forEach(o=>{ L.push([H.at(new THREE.BoxGeometry(.9,1.0,.7),0,.9,o*4.0),[110,118,116]]); L.push([H.at(new THREE.BoxGeometry(.2,.5,.5),.55,.95,o*4.0),[30,40,48]]); }); bb(L,-.9,.9,1.1,1.8,-.6,.6,[96,104,104]);
  add(merge(L),m.any,0,0,0,g);
  }
  { const x=cx-1.5,z=cz-1.5,M=[]; M.push([bg([x,y,z],[x,FH+6.2,z],.12,.08,6),[196,202,206]]); mesh(M); add(new THREE.CylinderGeometry(.22,.22,1.0,8),m.team,x,FH+3.2,z); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,FH+6.3,z); } }
// shell davit over the roof hatch: yellow post and jib, hoist block, chain
function davit(H){ const {bb,bg,mesh,YEL}=H, L=[], x=(EX0+EX1)/2, z=CZ1-1.0, y=CH+.18; bb(L,x-.3,x+.3,y,y+.4,z-.3,z+.3,[150,148,142]); L.push([bg([x,y,z],[x,y+4.2,z],.16,.14,8),YEL],[bg([x,y+4.1,z],[x,y+4.1,z+3.5],.12,.12,6),YEL],[bg([x,y+2.6,z],[x,y+4.0,z+1.8],.07,.07,4),YEL]); bb(L,x-.2,x+.2,y+3.4,y+3.9,z+3.05,z+3.55,[60,66,70]); L.push([bg([x,y+3.4,z+3.3],[x,3.3,z+3.3],.03,.03,4),[40,40,40]]); bb(L,x-.25,x+.25,2.8,3.3,z+3.05,z+3.55,[60,66,70]); mesh(L); }
}
