// Falafel Stand (il-shop-burger), 4 × 4 tiles: the Israeli counterpart of the Drive-In Burger Restaurant on the same plan.
// Kept: the kitchen pavilion at the back with its order windows under a striped roof that sweeps up to the sun, two long striped canopies reaching
// forward on both sides, and between them a two-legged pylon that lifts the dish itself as a giant figure over its name board.
// Israeli: the figure is a pita full of falafel balls, salad and tahini, the board says פלאפל; warm yellow render over white tiles, orange and white
// stripes, round-backed canopies on white hoops over counters with bowls of salad, a flat pale roof with solar water heaters behind.
{
// ---------- shared by every state (metres) ----------
const X0=-15, X1=-2.5, Z0=-8, Z1=8, EW=6.4;                           // kitchen pavilion
const RB=[-7.6,6.95], RF=[1.6,9.7], RZ=9.5;                            // striped front roof: back edge (x,y), front edge (x,y), half width
const roofY=x=>RB[1]+(x-RB[0])/(RF[0]-RB[0])*(RF[1]-RB[1]);
const CA=-12.6, CB=12.6, CW=3.2, CX0=-2.0, CX1=16.2, CE=4.9, CH=1.75;  // canopies: middle z, half width, x span, eave height, rise of the round back
const SP=[-1.4,4.3,9.9,15.6], CT=[[-.2,4.0],[5.2,9.4],[10.6,14.8]];     // hoops, counters
const PX=11.2, PZ=0, LH=13.0, BY=13.2, PR=2.95, MO=.34;                        // pylon: position, leg height, foot of the pita, its radius, height of the cut mouth (share of the radius)
const OW=[[-6.6,-3.2],[-1.6,1.6],[3.2,6.6]];                           // order windows on +X
const SUN=[[238,188,96],[230,178,86],[244,200,112],[222,170,82]], ORA=[[226,110,40],[214,98,32],[236,124,52]], CREAM=[[248,243,230],[240,235,221],[252,248,238]], TILW=[[238,238,232],[228,230,226],[246,246,240]];
const PITA=[[232,190,124],[222,178,110],[240,202,140],[214,168,102]], TOAST=[[176,116,60],[190,130,70]], FAL=[[156,94,38],[136,78,30],[174,110,48],[122,68,28]], SAL=[[104,172,56],[84,150,46],[128,194,72]], TOM=[[214,54,38],[198,44,32]], CON=[[196,190,176],[186,180,166],[205,199,186]], LT=[255,226,160], W=[246,244,238];
const pav={x0:X0,x1:X1,z0:Z0,z1:Z1}, flatb={x0:X0,x1:RB[0]+.3,z0:Z0,z1:Z1}, RFP={kind:'flat',...flatb,y:EW,over:.35,p:.75,t:1.8,bh:.36}, COOL={x0:-14.5,x1:-10,z0:-11.2,z1:Z0};

const bits=(H,C)=>{ const {THREE,m,shade,pick,mesh,at,GEO,cy,face,bb,bg,root,group,PI,R,glaze,trim}=H;
  // a slab between four top corners, pushed out by o (a number = that much down)
  const hex=(L,T,o,q)=>{ if(typeof o==='number') o=[0,-o,0]; const B=T.map(p=>p.map((v,i)=>v+o[i])),c=[0,1,2].map(i=>(T.concat(B)).reduce((a,p)=>a+p[i],0)/8),pos=[],tri=(a,b,d)=>{ const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>d[i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],k=n[0]*(a[0]-c[0])+n[1]*(a[1]-c[1])+n[2]*(a[2]-c[2]); pos.push(...a,...(k>0?[...b,...d]:[...d,...b])); },quad=(a,b,d,e)=>{ tri(a,b,d); tri(a,d,e); }; quad(...T); quad(...B); for(let i=0;i<4;i++) quad(T[i],T[(i+1)%4],B[(i+1)%4],B[i]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); L.push([g,q]); };
  const stand=(fn,x,y,z,ry=0,rx=0,rz=0)=>{ const n=root.children.length; fn(); const K=root.children.slice(n),g=group(x,y,z); K.forEach(k=>g.add(k)); g.rotation.order='YXZ'; g.rotation.set(rx,ry,rz); return g; };
  const F={x:face('x',X1),z:face('z',Z1),b:C.flip(face('x',X0)),n:C.flip(face('z',Z0))}, wz=[[-13,3.4],[-10.4,3.4]], WZ=[-8.4,-3.4,1.3,4.7], HX=OW.map(([a,b])=>[a,b,1.15,4.1]), HZ=[...C.holes(wz,1.5,1.9),WZ], HB=[[-3.6,-2.2,0,2.8],...C.holes([[1.5,3.6],[5,3.6]],1.4,1.7)], HN=C.holes([[-12.6,3.6],[-8.6,3.6],[-5,3.6]],1.4,1.7);
  // walls: white tiles to the counter, warm yellow render above. h = how high
  const walls=(h=EW,{render=1}={})=>{ C.solid(pav,0,h,m.black,-.05); [[F.x,Z0,Z1,HX],[F.z,X0,X1,HZ],[F.b,Z0,Z1,HB],[F.n,X0,X1,HN]].forEach(([f,a,b,q])=>{ C.wall(f,a,b,.02,1.15,TILW,{len:.55,h:.38,gap:.05,holes:q}); if(h>1.3) C.wall(f,a,b,1.15,h,render?SUN:C.BLOCK.map(c=>C.K(c,1.5)),render?{len:1.5,h:1.05,v:.09,holes:q}:{len:.85,h:.42,gap:.05,d1:.06,holes:q}); }); };
  // the two wedge walls between the wall top and the sloping roof
  const wedge=(cols=SUN)=>{ [F.z,F.n].forEach(f=>C.wall(f,RB[0]+.3,X1,EW,roofY(X1),cols,{len:1.2,h:.9,v:.09,top:x=>roofY(x)-.25})); H.extrude([[RB[0]+.4,EW-.1],[X1-.05,EW-.1],[X1-.05,roofY(X1)-.3],[RB[0]+.4,roofY(RB[0]+.4)-.3]],Z1-Z0-.1,m.black,0,root,0); glaze(F.x,Z0+.4,Z1-.4,EW+.35,roofY(X1)-.45,11,1,{warm:.35,fr:0}); C.wall(F.x,Z0,Z1,EW-.05,EW+.35,CREAM,{len:1.4,h:.4}); };
  const stripes=({part=1,cols=[ORA,CREAM],v=.1}={})=>{ const L=[],n=16,k=5,w=2*RZ/n,p=(z,t,u=0)=>{ const x=RB[0]+(RF[0]-RB[0])*t; return [x,roofY(x)+.22*Math.sin(t*PI)+u,z]; }; for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(part<1&&(i+.5)/n>part&&j>1) continue; const a=-RZ+i*w+.02,b=a+w-.04; hex(L,[p(a,j/k),p(b,j/k),p(b,(j+1)/k-.006),p(a,(j+1)/k-.006)],.16,shade(pick(cols[i%2]),v)); }
    for(let i=0;i<n;i++){ if(part<1&&(i+.5)/n>part) continue; const a=-RZ+i*w+.02,q=pick(cols[i%2]); bb(L,RF[0]-.04,RF[0]+.12,RF[1]-.62,RF[1]+.06,a,a+w-.04,shade(q,.06)); } [-RZ-.1,RZ+.1].forEach(z=>L.push([bg([RB[0],RB[1]-.06,z],[RF[0],RF[1]-.06,z],.2,.2,6),W])); mesh(L); };
  const rafters=()=>{ const L=[]; for(let i=0;i<=6;i++){ const z=-RZ+.2+(2*RZ-.4)*i/6; L.push([bg([RB[0],RB[1]-.14,z],[RF[0],RF[1]-.14,z],.16,.16,5),shade(C.STEELB[0],.1)]); } for(let j=0;j<=4;j++){ const x=RB[0]+(RF[0]-RB[0])*j/4; L.push([bg([x,roofY(x)-.14,-RZ],[x,roofY(x)-.14,RZ],.09,.09,5),shade(C.STEELB[1],.1)]); } mesh(L); };
  // round-backed canopy: white posts and hoops, striped cloth, counters with bowls of salad
  const cp=(c,t,u=0)=>[CE+Math.sin(PI*t)*(CH+u),c-Math.cos(PI*t)*(CW+u)];
  const canopy=(c,{cloth=1,counters=1,hoops=1,cols=[ORA,CREAM],v=.1}={})=>{ const L=[],Q=[]; { const D=[]; C.paving(D,{x0:CX0,x1:CX1,z0:c-CW-.2,z1:c+CW+.2},0,.12,{t:1.65,cols:CON}); mesh(D); }
    if(hoops) SP.forEach(x=>{ [-1,1].forEach(s=>{ L.push([at(cy(.13,.15,CE-.1,8),x,.1+(CE-.1)/2,c+s*(CW-.15)),shade(W,.04)]); bb(L,x-.28,x+.28,.12,.4,c+s*(CW-.15)-.28,c+s*(CW-.15)+.28,shade(TILW[1],.06)); }); for(let k=0;k<9;k++){ const [y0,z0]=cp(c,k/9,-.14),[y1,z1]=cp(c,(k+1)/9,-.14); L.push([bg([x,y0,z0],[x,y1,z1],.1,.1,6),shade(W,.04)]); } }); if(hoops) [-1,1].forEach(s=>L.push([bg([CX0,CE,c+s*(CW-.1)],[CX1,CE,c+s*(CW-.1)],.11,.11,6),W]));
    if(cloth){ const n=14,k=9,w=(CX1-CX0)/n,G=[]; for(let i=0;i<n;i++){ const a=CX0+i*w+.015,b=a+w-.03; for(let j=0;j<k;j++){ const [y0,z0]=cp(c,j/k),[y1,z1]=cp(c,(j+1)/k),q=pick(cols[i%2]); hex(L,[[a,y0,z0],[b,y0,z0],[b,y1,z1],[a,y1,z1]],.12,shade(q,v)); } [-1,1].forEach(s=>bb(L,a,b,CE-.5,CE+.04,c+s*CW-.06,c+s*CW+.06,shade(pick(cols[i%2]),.06))); }
      [CX0+.02,CX1-.02].forEach(x=>{ for(let j=0;j<k;j++){ const [y0,z0]=cp(c,j/k,.03),[y1,z1]=cp(c,(j+1)/k,.03); L.push([bg([x,y0,z0],[x,y1,z1],.13,.13,6),W]); } }); if(v<.2) trim(face('z',c+CW+.06),CX0+.3,CX1-.3,CE-.24,.26); }
    if(counters) CT.forEach(([a,b],i)=>{ const n=4,w=(b-a)/n; for(let k=0;k<n;k++){ bb(L,a+k*w+.01,a+(k+1)*w-.01,.12,1.55,c-.6,c+.6,shade(pick(k%2?ORA:TILW),.06)); const X=a+(k+.5)*w; [-.32,.32].forEach((o,j)=>{ L.push([at(cy(.3,.22,.22,9),X,1.8,c+o),shade(W,.05)],[at(cy(.26,.26,.12,9),X,1.92,c+o),shade([SAL[0],TOM[0],[232,218,176],[150,60,120],FAL[0],[238,190,60]][(k+j*2+i)%6],.1)]); }); } bb(L,a-.12,b+.12,1.55,1.69,c-.75,c+.75,shade(C.BETON[2],.05)); bb(Q,a+.5,b-.5,CE+.55,CE+.64,c-.12,c+.12,LT); bb(L,a+.4,b-.4,CE+.64,CE+1.5,c-.05,c+.05,C.STEELB[0]); });
    if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); };
  // the giant pita: a round flat bread with its top cut off, standing on its edge. x across, z toward the street, foot at y 0. upto 1 pita, 2 salad, 3 falafel. burnt
  const figure=({upto=3,burnt=0}={})=>{ const L=[],q=(c,v=.12)=>shade(burnt?c.map(a=>a*.42+6):c,burnt?.3:v),pt=(v,u,s)=>{ const y=-1+v*(1+MO),w=Math.sqrt(1-y*y),r2=y*y+u*u*w*w; return [u*w*PR*1.04,PR+y*PR,s*(.2+.62*Math.sqrt(Math.max(0,1-r2*.98))+v*v*.25)]; },nr=8,nt=10,SPOT=[[.5,.0],[.62,.5],[.45,-.55],[.25,.3],[.8,-.3],[.3,-.2]];
    [-1,1].forEach(s=>{ for(let i=0;i<nr;i++) for(let j=0;j<nt;j++){ if(burnt&&R()<.1) continue; const v0=i/nr+.012,v1=(i+1)/nr-.004,u0=-1+2*j/nt+.008,u1=-1+2*(j+1)/nt-.008,d=Math.min(...SPOT.map(([v,u])=>Math.hypot((v-(v0+v1)/2)*1.4,(u-(u0+u1)/2)*.9))); hex(L,[pt(v0,u0,s),pt(v0,u1,s),pt(v1,u1,s),pt(v1,u0,s)],[0,0,-s*.16],q(d<.1?TOAST[0]:d<.17?TOAST[1]:pick(PITA),.07)); } });
    { const n=22,a0=PI-Math.asin(MO),a1=2*PI+Math.asin(MO); for(let j=0;j<n;j++){ const e=k=>{ const t=a0+(a1-a0)*k/n; return [Math.cos(t)*PR*1.04,PR+Math.sin(t)*PR,0]; }; L.push([bg(e(j),e(j+1),.34,.34,8),q(pick([PITA[2],[246,214,156]]),.06)]); } [-1,1].forEach(s=>{ for(let j=0;j<8;j++) L.push([bg(pt(1,-1+2*j/8,s),pt(1,-1+2*(j+1)/8,s),.16,.16,6),q([248,220,166],.06)]); }); L.push([at(GEO(PR*1.6,.4,1.0),0,PR*(1+MO)-.45,0),[70,48,28]]); }
    const T=PR*(1+MO),PW=PR*Math.sqrt(1-MO*MO)*1.04;
    if(upto>1){ for(let i=0;i<30;i++){ const u=-1+2*(i+.5)/30,s=i%2?1:-1,z=s*(.35+.6*Math.sqrt(1-u*u)); L.push([at(GEO(.6,.8,.16),u*PW*.97,T+.18+(i%3)*.15,z,-s*(.35+(i%4)*.12),0,(i%2?.3:-.25)),q(pick(SAL),.2)]); } [[-1.9,.55,.7],[.75,.55,.95],[2.05,.6,.6],[-1.0,.5,-.85],[1.2,.6,-.75]].forEach(([x,y,z],i)=>{ const a=PI/2-.35*Math.sign(z); L.push([at(cy(.66,.66,.2,14),x,T+y,z,a),q(TOM[i%2])],[at(cy(.46,.46,.24,12),x,T+y,z,a),q([238,104,74])]); }); [[-.75,.5,.98]].forEach(([x,y,z])=>L.push([at(cy(.5,.5,.18,12),x,T+y,z,PI/2-.4),q([196,222,140])],[at(cy(.57,.57,.12,12),x,T+y,z,PI/2-.4),q([70,128,48])])); }
    if(upto>2){ [[-1.75,1.05,-.1,.95],[-.05,1.4,.05,1.1],[1.7,1.1,-.1,.97],[-.9,1.95,-.6,.85],[.9,2.0,-.6,.87]].forEach(([x,y,z,r])=>{ const n=10,k=7; for(let j=0;j<k;j++) for(let i=0;i<n;i++) L.push([at(new THREE.SphereGeometry(r*(.96+R()*.09),2,2,(i+(j%2)*.5)/n*2*PI,2*PI/n*.98,PI*j/k+.01,PI/k*.98),x,T+y,z),q(pick(FAL),.2)]); L.push([new THREE.SphereGeometry(r*.93,12,8).translate(x,T+y,z),[60,34,16]]); for(let i=0;i<20;i++){ const a=R()*2*PI,b=Math.acos(2*R()-1); L.push([at(GEO(.2,.16,.2),x+Math.sin(b)*Math.cos(a)*r,T+y+Math.cos(b)*r,z+Math.sin(b)*Math.sin(a)*r,a,b,a),q(pick([[196,132,62],[112,62,26],[120,140,60]]),.2)]); } });
      // tahini running from the middle ball over the lip and down the face
      if(!burnt){ const C1=[250,244,224],w=[[-.05,2.35,.55],[-.2,2.0,.95],[-.1,1.4,1.2],[-.15,.7,1.18],[-.1,.1,1.12],[-.05,-.6,1.0],[-.1,-1.25,1.05]]; for(let k=0;k<w.length-1;k++) L.push([bg([w[k][0],T+w[k][1],w[k][2]],[w[k+1][0],T+w[k+1][1],w[k+1][2]],.3,.28,8),q(C1,.03)]); L.push([bg([-.15,T+.1,1.12],[-.8,T-.9,1.0],.2,.17,7),q(C1,.03)],[bg([-.15,T+.3,1.15],[.55,T-.55,1.05],.2,.17,7),q(C1,.03)],[bg([.0,T+2.2,.6],[.6,T+1.35,1.05],.2,.16,7),q(C1,.03)]); } }
    mesh(L); };
  const pylon=({legs=1,board=1,fig=3}={})=>{ stand(()=>{ const f=face('z',0),L=[],G=[]; for(let i=0;i<8;i++) for(let j=0;j<3;j++) [-1.2,1.1].forEach(z=>bb(L,-3+i*.75+.03,-3+(i+1)*.75-.03,j*.4,j*.4+.37,z,z+.1,shade(pick((i+j)%2?ORA:TILW),.08))); bb(L,-3,3,0,1.2,-1.1,1.1,[60,56,50]); bb(L,-3.1,3.1,1.2,1.35,-1.25,1.25,W); if(board) for(let i=0;i<40;i++) G.push([at(GEO(.4,.45,.4),-2.7+R()*5.4,1.5+R()*.3,-.8+R()*1.6,R(),R(),R()),shade(pick(R()<.3?[[238,190,60]]:C.LEAFG),.4)]);
      const h=LH*legs; [-1.75,1.75].forEach(x=>{ const n=Math.round((h-1.35)/.85); for(let k=0;k<n;k++){ const y=1.35+k*(h-1.35)/n; L.push([at(cy(.42,.42,(h-1.35)/n-.02,12),x,y+(h-1.35)/n/2,0),shade(pick(legs<1?C.BETON:Math.floor(k/2)%2?ORA:CREAM),.06)]); } }); if(legs===1){ for(let y=3.4;y<8;y+=2.2) bb(L,-1.75,1.75,y,y+.2,-.12,.12,W); bb(L,-2.6,2.6,LH-.1,LH+.26,-.75,.75,shade(ORA[0],.05)); [-1.5,1.5].forEach(x=>L.push([bg([x,LH+.2,0],[x*1.3,BY+1.3,0],.16,.16,6),C.STEELB[0]])); }
      if(board){ for(let i=0;i<6;i++) for(let j=0;j<2;j++) bb(L,-3.4+i*1.133+.01,-3.4+(i+1)*1.133-.01,8.45+j*1.3+.01,9.75+j*1.3-.01,-.32,.1,shade(C.SIGNTEAL,.12)); C.hsign(f,0,9.75,'פלאפל',{size:1.16,pad:.62}); const Q=[]; for(let i=0;i<14;i++) bb(Q,-3.3+i*.5,-3.12+i*.5,11.2,11.38,.1,.3,LT); mesh(Q,m.sign); const T=[]; bb(T,-3.5,3.5,8.02,8.24,-.1,.42,[1,1,1]); mesh(T,m.team); } mesh(L); if(G.length) mesh(G,m.leaf); },PX,0,PZ,PI/4); if(fig) stand(()=>figure({upto:fig}),PX+.35,BY,PZ+.35,PI/4,-.24); };
  const apron=(cols=CON)=>{ const D=[]; C.paving(D,{x0:X0-1,x1:RF[0],z0:Z0-1.2,z1:Z1+1.2},0,.12,{t:1.55,cols}); mesh(D); };
  return {hex,stand,F,wz,WZ,HX,HZ,HB,HN,walls,wedge,stripes,rafters,canopy,cp,figure,pylon,apron}; };

registerBuilding({ id:'il-shop-burger', name:'Falafel Stand', role:'Street kitchen under a giant falafel in pita · 4 × 4 tiles', dist:82, ty:6.5, seed:1181,

build(H){
  const {m,bb,mesh,shade,pick,face,unit,stack,pdoor,glaze}=H, C=IL(H), B=bits(H,C), F=B.F, L=[], Q=[];
  B.apron(); B.walls(); B.wedge(); B.stripes();
  // ---------- order windows: lit counters, shelves, menu boards; tall glass and board on the shaded side ----------
  OW.forEach(([a,b],i)=>{ glaze(F.x,a+.05,b-.05,1.2,4.05,3,2,{warm:.6,fr:0}); F.x.bb(L,a-.25,b+.25,1.0,1.18,0,1.0,shade(C.BETON[2],.05)); F.x.bb(L,a-.1,b+.1,4.25,5.75,.1,.3,[44,66,62]); F.x.bb(Q,a+.05,b-.05,4.38,5.62,.28,.34,[250,240,214]); for(let r=0;r<3;r++) for(let c=0;c<4;c++){ const s=a+.25+c*(b-a-.5)/4; F.x.bb(L,s,s+.42,4.52+r*.36,4.76+r*.36,.34,.38,[FAL[0],TOM[0],SAL[0],[232,170,60]][(r+c+i)%4]); } for(let k=0;k<3;k++) F.x.bb(L,a+.6+k*1.0,a+1.1+k*1.0,1.18,1.55,.35,.8,shade([FAL[2],SAL[1],TOM[1]][(k+i)%3],.1)); });
  glaze(F.z,WZ0()[0]+.05,WZ0()[1]-.05,1.35,4.65,5,2,{warm:.35,fr:0}); function WZ0(){ return B.WZ; } C.brow(F.z,-8.7,-3.1,4.7,{d:1.0}); const wo={style:'plain',k:.7,nx:2,ny:2,shut:C.GREENDK,warm:.2}; C.windows(F.z,B.wz,1.5,1.9,{...wo,shut:null}); C.windows(F.b,[[1.5,3.6],[5,3.6]],1.4,1.7,{...wo,shut:null}); C.windows(F.n,[[-12.6,3.6],[-8.6,3.6],[-5,3.6]],1.4,1.7,{...wo,shut:null}); pdoor(F.b,-2.9,C.SIGNTEAL,{w:1.3,h:2.7}); C.hsign(F.z,-11.6,5.35,'חומוס',{size:.86,pad:.55});
  [-7.4,7.4].forEach(z=>{ bb(L,X1+.05,X1+.25,3.2,4.6,z-.12,z+.12,[60,70,72]); bb(Q,X1+.25,X1+.45,4.0,4.5,z-.12,z+.12,LT); });
  // ---------- flat roof: heaters, flue of the fryers, cooling units ----------
  { const y=C.seamroof(RFP).top; C.solar(-9.4,-4.6,y,{n:3,k:1.3}); C.solar(-9.4,4.6,y,{n:3,k:1.3}); C.solar(-12.6,5.4,y,{n:2,k:1.3}); unit(-12.4,y,-1.2,2.2,1.1,2.6,2); C.coolers(-13.2,-5.6,y,{n:2,k:1.15}); stack(-9.4,0,EW+4.2,.5,{y0:y,band:0,q:[214,216,212]}); }
  // ---------- cold store at the back corner ----------
  { const W0=C.box(COOL,0,3.6,'white',{k:.8,hZ:[]}); C.flatroof({...COOL,z1:Z0-.3,y:3.6,p:.25,over:.12,band:0,t:1.6}); unit(-12.2,3.75,-9.6,1.6,.8,1.8,1); }
  B.canopy(CA); B.canopy(CB); B.pylon(); mesh(L); mesh(Q,m.sign);
},

// 1: slabs, white tile foot of the pavilion, starters for the hoops, base of the pylon, boards and blocks
build1(H){
  const {m,bb,mesh,shade,pick,siteboard}=H, C=IL(H), B=bits(H,C), F=B.F, L=[];
  C.solid(pav,0,.35,m.slab,.3); C.paving(L,pav,.3,.42,{t:1.9,cols:C.BETON,g:.3}); [[F.x,Z0,Z1],[F.z,X0,X1],[F.b,Z0,Z1],[F.n,X0,X1]].forEach(([f,a,b],i)=>{ f.bx(a+.05,b-.05,.3,1.1,-.4,-.02,m.slab); C.wall(f,a,b,.3,1.15,TILW,{len:.55,h:.38,holes:i===2?[[-3.6,-2.2,0,3]]:[]}); }); [[X0+.4,Z0+.4],[X1-.4,Z0+.4],[X0+.4,Z1-.4],[X1-.4,Z1-.4],[-8,Z0+.4],[-8,Z1-.4],[X1-.4,0],[X0+.4,0]].forEach(([x,z])=>{ bb(L,x-.25,x+.25,.4,1.7,z-.25,z+.25,shade(pick(C.BETON),.1)); [-1,1].forEach(e=>bb(L,x+e*.14-.035,x+e*.14+.035,1.6,2.6,z-.035,z+.035,C.REBAR)); });
  [CA,CB].forEach(c=>{ B.canopy(c,{cloth:0,counters:0,hoops:0}); SP.forEach(x=>[-1,1].forEach(s=>{ bb(L,x-.28,x+.28,.12,.4,c+s*(CW-.15)-.28,c+s*(CW-.15)+.28,shade(TILW[1],.06)); bb(L,x-.1,x+.1,.4,1.5,c+s*(CW-.15)-.1,c+s*(CW-.15)+.1,shade(W,.05)); })); });
  for(let k=0;k<5;k++) bb(L,4.0,8.4,k*.15,k*.15+.13,-3.4,-1.6,shade(pick(k%2?ORA:CREAM),.08)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,4.2+i*1.0,5.1+i*1.0,k*.42,k*.42+.4,1.4,2.6,shade(pick(SUN),.1)); B.stand(()=>{ const M=[]; bb(M,-3,3,0,1.2,-1.2,1.2,C.BETON[1]); [-1.75,1.75].forEach(x=>bb(M,x-.3,x+.3,1.2,2.2,-.3,.3,C.BETON[2])); mesh(M); },PX,0,PZ,Math.PI/4); mesh(L); siteboard(2.6,-5.6,0);
},

// 2: concrete frame with grey block climbing it, steel rafters of the swept roof, white hoops of the canopies, half the pylon
build2(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold}=H, C=IL(H), B=bits(H,C), F=B.F, L=[];
  C.solid(pav,0,.35,m.slab,.3); C.cframe(pav,[EW],{y0:.35,nx:3,nz:4,slabs:0,props:0,w:.45}); C.solid({x0:X0+.5,x1:X1-.5,z0:Z0+.5,z1:Z1-.5},.35,2.6,m.black); [[F.x,Z0,Z1,B.HX],[F.z,X0,X1,B.HZ],[F.b,Z0,Z1,B.HB],[F.n,X0,X1,B.HN]].forEach(([f,a,b,q],i)=>{ f.bx(a+.05,b-.05,.3,1.1,-.4,-.02,m.slab); C.wall(f,a,b,.3,1.15,TILW,{len:.55,h:.38,holes:i===2?[[-3.6,-2.2,0,3]]:[]}); C.wall(f,a+.4,b-.4,1.15,i>1?4.2:2.8,C.BLOCK.map(c=>C.K(c,1.5)),{len:.85,h:.42,gap:.05,d1:.06,holes:q}); }); C.roofframe({...RFP,ax:'z',part:.5,prop:2.6}); B.rafters(); [[X1-.25,Z0+.25],[X1-.25,Z1-.25],[X1-.25,0]].forEach(([x,z])=>bb(L,x-.16,x+.16,EW-.1,roofY(X1)-.3,z-.16,z+.16,shade(C.STEELB[2],.1)));
  B.canopy(CA,{cloth:0,counters:0}); B.canopy(CB,{cloth:0,counters:0}); B.pylon({legs:.6,board:0,fig:0}); mesh(L); scaffold(F.z,X0+.2,RB[0],EW-.4,.4); siteboard(2.6,-5.6,0);
},

// 3: yellow render on, half the stripes laid, one canopy covered, board up, the pita still empty in its scaffold
build3(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=IL(H), B=bits(H,C), F=B.F, L=[];
  B.apron(); B.walls(); B.wedge(C.BLOCK.map(c=>C.K(c,1.5))); B.rafters(); B.stripes({part:.5}); C.windows(F.z,B.wz,1.5,1.9,{style:'plain',k:.7,nx:2,ny:2}); C.roofframe({...RFP,ax:'z',part:.8,prop:.3}); C.box(COOL,0,3.6,'white',{k:.8}); C.roofframe({...COOL,kind:'flat',z1:Z0-.3,y:3.6,p:.25,over:.12,part:.6,prop:.3});
  B.canopy(CA); B.canopy(CB,{cloth:0,counters:0}); B.pylon({fig:1}); scaffold(face('z',PZ+3.4),PX-3,PX+3,BY-.4,.2); siteboard(2.6,-5.6,0);
},

// burnt out: roof in, yellow walls ragged and sooty, one canopy hanging in rags, the other crushed, the pita fallen off its pylon and its balls rolled out
destroyed1(H){
  const {m,bb,bg,mesh,shade,pick,face,rubble,scorch,at,cy,GEO,THREE,PI,R,J}=H, C=IL(H), B=bits(H,C), F=B.F, L=[], SS=C.soot(SUN), HEAP={cols:[...SS,...C.soot(C.BETON),[60,54,50]]}, bc=[ORA.map(q=>q.map(a=>a*.5+8)),C.soot(CREAM)];
  scorch(X0-1,CX1,-16,16); B.apron([[126,120,108],[112,106,96]]); C.solid(pav,0,.4,m.rub); [[F.x,Z0,Z1,s=>s<0?5.4-Math.abs(s+4)*.2:3.2,B.HX],[F.z,X0,X1,s=>s<-8?6:3.8+Math.sin(s)*.5,B.HZ],[F.b,Z0,Z1,s=>6+Math.sin(s)*.5,B.HB],[F.n,X0,X1,s=>5.8-Math.max(0,s+9)*.2,B.HN]].forEach(([f,a,b,h,q])=>C.brokenwall(f,a,b,h,{kind:SUN,cols:C.BLOCK.map(c=>C.K(c,1.25)).concat(SS),keep:.72,holes:q}));
  C.brokenroof({...RFP,y:EW-1.2,keep:.5,drop:4}); C.solar(-12.2,-4.8,EW-1,{n:2,k:1.3,burnt:1}); for(let i=0;i<=5;i++){ const z=-RZ+.6+(2*RZ-1.2)*i/5; if(i%2) L.push([bg([RB[0],RB[1]-.9,z],[RF[0]-(i*1.7%3),3.2+(i%3),z+J(1)],.14,.14,5),[70,72,72]]); } { const M=[]; for(let i=0;i<5;i++) for(let j=0;j<4;j++) if((i*3+j)%5) M.push([at(GEO(1.14,.16,1.6),-2.8+i*1.2,0,-2.4+j*1.62),shade(pick(bc[i%2]),.25)]); B.stand(()=>mesh(M),-3.4,3.6,-3.4,PI/2,-.1,.42); }
  // canopies: A keeps its hoops with rags of cloth, B lies flattened
  B.canopy(CA,{cloth:0,counters:0}); { const M=[],n=14,k=9,w=(CX1-CX0)/n; for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(Math.sin(i*2.1+j*1.7)+Math.sin(i*.9-j)<.1) continue; const a=CX0+i*w+.015,[y0,z0]=B.cp(CA,j/k),[y1,z1]=B.cp(CA,(j+1)/k); B.hex(M,[[a,y0,z0],[a+w-.03,y0,z0],[a+w-.03,y1,z1],[a,y1,z1]],.12,shade(pick(bc[i%2]),.25)); } mesh(M); }
  { const D=[]; C.paving(D,{x0:CX0,x1:CX1,z0:CB-CW-.2,z1:CB+CW+.2},0,.12,{t:1.65,cols:[[122,116,106],[106,100,92]]}); mesh(D); SP.forEach((x,i)=>[-1,1].forEach(s=>L.push([bg([x,.1,CB+s*(CW-.15)],[x+J(.8),i%2?1.8:2.8,CB+s*(CW-.6)],.14,.13,7),[120,114,106]]))); const M=[]; for(let i=0;i<14;i++) for(let j=0;j<5;j++){ if((i*5+j*3)%7===0) continue; const t=(j-2)/2.4; M.push([at(GEO(1.25,.12,1.3),CX0+.8+i*1.27,1.9-Math.abs(t)*1.3+Math.sin(i*.8)*.35,CB+t*CW*1.02,t*.75,0,Math.cos(i*.8)*.2),shade(pick(bc[i%2]),.25)]); } mesh(M); CT.forEach(([a,b])=>bb(L,a,b,.1,1.0,CB-.6,CB+.6,shade(C.BLOCK[2],.2))); }
  // pylon: one leg up with a corner of the board, the pita on the grass in front
  B.stand(()=>{ const M=[],T=[]; for(let i=0;i<8;i++) for(let j=0;j<3;j++) bb(M,-3+i*.75+.03,-3+(i+1)*.75-.03,j*.4,j*.4+.37,1.1,1.2,shade(pick(C.soot((i+j)%2?ORA:TILW)),.1)); bb(M,-3,3,0,1.2,-1.1,1.1,[66,60,54]); for(let k=0;k<11;k++) M.push([at(cy(.42,.42,.83,12),-1.75,1.75+k*.85,0),shade(pick(C.soot(k%4<2?CREAM:ORA)),.15)]); M.push([bg([1.75,1.2,0],[1.75,4.4,0],.42,.42,12),[112,84,64]],[bg([1.75,4.4,0],[4.2,1.0,-2.0],.4,.4,12),[104,76,58]]); bb(T,-2.2,-1.3,8.0,8.25,-.46,.46,[1,1,1]); mesh(M); mesh(T,m.team); },PX,0,PZ,PI/4); B.stand(()=>{ C.hsign(face('z',0),0,0,'פלאפל',{size:1.1,bg:[24,48,52],q:[136,128,112],frame:[84,78,70],pad:.6}); const M=[]; bb(M,-3.2,3.2,-1.2,1.2,-.25,.05,[44,40,36]); mesh(M); },PX-4.2,1.2,PZ-3.6,.95,-.95,.08);
  B.stand(()=>B.figure({upto:2,burnt:.5}),PX-3.2,1.0,PZ+4.6,.75,-.9,-.35); [[PX+1.4,PZ+3.8,1.0],[PX+2.9,PZ+5.4,.92],[PX-.4,PZ+7.0,1.0]].forEach(([x,z,r])=>{ for(let j=0;j<6;j++) for(let i=0;i<10;i++) L.push([at(new THREE.SphereGeometry(r*(.96+R()*.08),2,2,(i+(j%2)*.5)/10*2*PI,2*PI/10*.98,PI*j/6+.01,PI/6*.98),x,r,z),shade(pick(FAL).map(a=>a*.72),.25)]); L.push([new THREE.SphereGeometry(r*.93,10,8).translate(x,r,z),[40,26,16]]); });
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,2.6,150,{ember:.08,...HEAP});
},

// low heap of yellow render and grey block, white tile foot, hoop stubs, the pita flat on the rubble
destroyed2(H){
  const {m,bb,mesh,shade,pick,rubble,scorch,at,cy,GEO,THREE,PI,R}=H, C=IL(H), B=bits(H,C), F=B.F, L=[], SS=C.soot(SUN), HEAP={cols:[...SS,...SUN.map(q=>C.K(q,.85)),...C.soot(C.BETON),[60,54,50]]};
  scorch(X0-1,CX1,-16,16); C.solid(pav,0,.35,m.rub); [[F.x,Z0,Z1,s=>1.0],[F.z,X0,X1,s=>1.3+Math.sin(s)*.3],[F.b,Z0,Z1,s=>2.2-Math.abs(s)*.1],[F.n,X0,X1,s=>2]].forEach(([f,a,b,h])=>C.brokenwall(f,a,b,h,{kind:SUN,cols:C.BLOCK.map(c=>C.K(c,1.25)).concat(SS),keep:.6})); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.0,240,HEAP);
  [CA,CB].forEach((c,k)=>{ rubble(CX0,CX1,c-CW,c+CW,.9,80,{cols:[...ORA.map(q=>q.map(a=>a*.5+8)),...C.soot(CREAM),...C.soot(C.BETON)]}); SP.forEach((x,i)=>[-1,1].forEach(s=>L.push([at(cy(.13,.15,.8+(i+k)%3*.4,8),x,.4+(i+k)%3*.2,c+s*(CW-.15)),[122,116,108]]))); });
  B.stand(()=>{ const M=[]; bb(M,-3,3,0,1.1,-1.2,1.2,[84,76,68]); [[-1.75,2.4],[1.75,1.4]].forEach(([x,h])=>M.push([at(cy(.42,.42,h,12),x,1.1+h/2,0),[112,84,64]])); mesh(M); },PX,0,PZ,PI/4); B.stand(()=>B.figure({upto:1,burnt:1}),PX-4.2,.95,PZ+3.2,.75,-1.5,0); [[PX+1.2,PZ+3.6,.9]].forEach(([x,z,r])=>{ for(let j=0;j<6;j++) for(let i=0;i<10;i++) L.push([at(new THREE.SphereGeometry(r*(.96+R()*.08),2,2,(i+(j%2)*.5)/10*2*PI,2*PI/10*.98,PI*j/6+.01,PI/6*.98),x,r,z),shade(pick(FAL).map(a=>a*.55),.25)]); L.push([new THREE.SphereGeometry(r*.93,10,8).translate(x,r,z),[40,26,16]]); });
  mesh(L);
}});
}
