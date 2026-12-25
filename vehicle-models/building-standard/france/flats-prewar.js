// French pre-war apartments (fr-flats-prewar), 4 × 4 tiles: the same plan as `flats-prewar`. Kept: the U of two street wings and a taller back range
// round a planted entrance court open to the sunlit street, the lobby pavilion, the railing with its stone piers and iron gate, iron balconies on the
// long walls, and a skyline feature where the American house has its water tank.
// French: a Haussmann block of about 1880. Cream limestone with a channelled ground storey, tall casements with iron guards, stone balconies with iron rails
// running the whole length of the second and the fifth floor, zinc mansards with stone dormers, broad chimneys with rows of clay pots, a round corner with
// a slate dome, and an artist's studio under a square slate dome on the back range.
{
// ---------- shared by every state (metres) ----------
const X0=-20, X1=20, Z0=-20, Z1=20;
const SX1=-7;                         // back range: x X0..SX1, full depth
const WZN=-7.5, WZS=7.5;              // wings: north z Z0..WZN, south z WZS..Z1, x SX1..X1
const GB=4.6, FH=3.9, NW=5, NB=7;     // stone ground storey, upper storey height, upper storeys of wings and back range
const EW=GB+NW*FH, ES=GB+NB*FH;       // eaves of the wings and of the back range
const LOB=[-7,-1.6,-4.2,4.2], LH=5.4; // lobby pavilion in the court
const TX=-13.4, TZ=-12.6, TW=3.1, TY=ES+5.6;          // studio on the back range: centre, half width, eave
const BX=17.8, BZ=17.8, BA=3.0, BE=15.72, BT=EW+3.7;  // corner bay: centre, half width, where the walls stop, its eave
const DOWN=Math.PI/2;
const ANG=[-45,0,45,90,135].map(a=>a*Math.PI/180);    // visible sides of the bay, from +Z toward +X
const FLOORS=n=>Array.from({length:n},(_,i)=>GB+i*FH);
const ROSE=[[222,210,182],[214,201,172],[230,219,194],[206,194,166],[225,213,188]], STONE=[[214,202,174],[204,192,163],[222,211,186],[196,184,156]];
const ASH={cols:ROSE,len:1.7,h:.74,gap:.045,v:.14};   // limestone courses
const IRON=[40,42,44], DK=[52,60,66], LT=[255,226,160];
const roofs=C=>{ const g={mat:'zinc',over:.5,kind:'mansard',top:'zinc'}; return {
  back:{x0:X0,x1:SX1,z0:Z0,z1:Z1,y:ES,h:6.0,h1:4.7,run:1.5,...g},
  s:{x0:SX1-6,x1:X1,z0:WZS,z1:Z1,y:EW,h:5.0,h1:3.9,run:1.3,ax:'x',...g}, n:{x0:SX1-6,x1:X1,z0:Z0,z1:WZN,y:EW,h:5.0,h1:3.9,run:1.3,ax:'x',...g},
  lob:{x0:LOB[0],x1:LOB[1],z0:LOB[2],z1:LOB[3],y:LH,h:1.5,run:.8,over:.35,kind:'skirt',fine:.8,s:.7,mat:'zinc'} }; };

function kit(H){
  const C=FR(H), {THREE,m,PI,at,bg,cy,bb,shade,pick,face,mesh,merge,add,GEO,block,root}=H, flip=C.flip, WQ=C.WHITE;
  // catch everything fn draws and hand its triangles over in one mesh per material, moved by M and cut at a plane a*x+b*z<=d
  const redraw=(runs,cut)=>{ const B=new Map(); runs.forEach(([fn,M])=>{ const n=root.children.length; fn(); const kids=root.children.slice(n); kids.forEach(o=>{ o.updateMatrixWorld(true); o.traverse(q=>{ if(!q.geometry) return; const g=q.geometry.index?q.geometry.toNonIndexed():q.geometry.clone(); g.applyMatrix4(q.matrixWorld); if(M) g.applyMatrix4(M); if(!B.has(q.material)) B.set(q.material,[]); B.get(q.material).push(g); }); root.remove(o); }); });
    B.forEach((G,mt)=>{ const p=[],nn=[],c=[],col=G.every(g=>g.attributes.color); G.forEach(g=>{ const P=g.attributes.position.array,N=g.attributes.normal.array,K=col?g.attributes.color.array:null; for(let i=0;i<P.length;i+=9){ let T=[0,3,6].map(o=>[...P.slice(i+o,i+o+3),...N.slice(i+o,i+o+3),...(K?K.slice(i+o,i+o+3):[])]); if(cut){ const f=v=>cut[2]-cut[0]*v[0]-cut[1]*v[2],Q=[]; T.forEach((a,k)=>{ const b=T[(k+1)%3],u=f(a),w=f(b); if(u>=0) Q.push(a); if(u*w<0) Q.push(a.map((v,j)=>v+(b[j]-v)*u/(u-w))); }); T=Q; } for(let k=1;k<T.length-1;k++) [T[0],T[k],T[k+1]].forEach(v=>{ p.push(v[0],v[1],v[2]); nn.push(v[3],v[4],v[5]); if(K) c.push(v[6],v[7],v[8]); }); } });
      if(!p.length) return; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3)); if(col) g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); add(g,mt); }); };
  // draw fn(k) on the face x = distance from the middle, once for every side of the bay
  const around=(A,fn,cx=BX,cz=BZ)=>redraw(A.map((a,k)=>[()=>fn(k,a),new THREE.Matrix4().makeRotationY(a-DOWN).setPosition(cx,0,cz)]));
  // a roof whose street corner is cut away for the corner bay
  const eastof=fn=>redraw([[fn,null]],[-1,0,-SX1]), cornered=fn=>redraw([[()=>eastof(fn),null]],[1,1,BX+BZ+BA*1.414-.1]);
  const bays=(s0,s1)=>C.spread(s0+.35,s1-.35,Math.max(1,Math.round((s1-s0-.7)/3.95)));
  const ww=1.5, wh=2.35, wy=y=>y+1.95;
  // a street wall: granite foot, pale rusticated ground storey with round windows, rose storeys with white frames. finish 'brick' = bare brick and black holes
  const facade=(F,s0,s1,y1,{from=0,skip=[],finish='rose',warm=.13,ground=1,trims=1}={})=>{ const S=bays(s0,s1),ok=(s,y)=>!skip.some(([a,b,c,d])=>s>a-.6&&s<b+.6&&y>c&&y<d),raw=finish==='brick',dark=(P,w,h)=>{ const k=[]; P.forEach(([s,y])=>F.bb(k,s-w/2,s+w/2,y-h/2,y+h/2,0,.05,[18,18,18])); if(k.length) mesh(k); };
    const ys=FLOORS(9).filter(y=>y>from-.1&&y+3.3<y1), P=y=>S.map(s=>[s,wy(y)]).filter(([s,yy])=>ok(s,yy)), all=ys.flatMap(P);
    if(raw) dark(all,ww,wh); else { const g=[[],[],[]]; ys.forEach(y=>g[Math.abs(y-GB-FH)<.1?1:Math.abs(y+FH-y1)<.1?2:0].push(...P(y))); ['stone','corniche','plain'].forEach((style,i)=>{ if(g[i].length) C.fenetres(F,g[i],ww,wh,{style,k:.8,warm,rail:i<1}); }); }
    const hs=[...C.holes(all,ww,wh),...skip], y0=Math.max(from,from<GB?GB:0); if(y1>y0+.4) raw?C.brick(F,s0+.02,s1-.02,y0,y1-.05,{holes:hs}):C.wall(F,s0+.02,s1-.02,y0,y1-(trims?.95:.05),'ashlar',{...ASH,holes:hs});
    if(from<GB){ const G=ground?S.filter(s=>ok(s,2.4)).map(s=>[s,1.35]):[], h=[...C.archholes(G,1.6,2.6),...skip]; if(raw) dark(G.map(([s,y])=>[s,y+1.3]),1.6,2.6); else if(G.length) C.archwins(F,G,1.6,2.6,{cols:STONE,ring:[C.ST],q:WQ,nx:2,ny:2,warm:.35,rw:.26,rd:.44}); C.wall(F,s0+.02,s1-.02,.02,.7,'granite',{h:.34,holes:skip}); raw?C.brick(F,s0+.02,s1-.02,.7,GB,{holes:h}):C.wall(F,s0+.02,s1-.02,.7,GB-.1,'refend',{cols:STONE,h:.65,len:2,d1:.26,holes:h}); }
    if(!raw&&trims){ if(from<GB) C.stringcourse(F,s0-.05,s1+.05,GB,{h:.5,d:.5}); [GB+FH,y1-FH].forEach(y=>{ if(y<from||y>y1-3) return; C.stringcourse(F,s0,s1,y-.16,{h:.3,d:.3}); C.balcon(F,s0+.05,s1-.05,y+.32,{d:.8,h:.95,step:2.0}); }); C.cornice(F,s0,s1,y1-.02,{h:.95,d:.45,bs:1.25}); } };
  // the eight-sided corner bay up to height y1
  const core=(y0,y1,mt=m.slab)=>{ const g=cy(BA/Math.cos(PI/8)-.02,BA/Math.cos(PI/8)-.02,y1-y0,8); g.rotateY(PI/8); add(g,mt,BX,(y0+y1)/2,BZ); };
  const corner=(y1,{finish='rose',door=1}={})=>{ const hw=BA*Math.tan(PI/8),raw=finish==='brick',F=face('x',BA); core(0,y1); around(ANG,k=>{ const open=k>0&&k<4,ys=FLOORS(NW+1).filter(y=>y+3<y1),P=open?ys.map(y=>[0,wy(y)]):[]; if(raw){ const D=[]; P.forEach(([s,y])=>F.bb(D,-.75,.75,y-wh/2,y+wh/2,0,.05,[18,18,18])); if(D.length) mesh(D); C.brick(F,-hw,hw,.7,y1,{holes:C.holes(P,ww,wh)}); C.wall(F,-hw,hw,.02,.7,'granite',{h:.34}); return; }
      if(open) C.fenetres(F,P,ww,wh,{style:'plain',k:.72,warm:.25}); C.wall(F,-hw,hw,GB,y1-.85,'ashlar',{...ASH,len:1.3,holes:C.holes(P,ww,wh)}); const dr=open&&k===2?[[-1.05,1.05,0,3.7]]:[]; C.wall(F,-hw,hw,.02,.7,'granite',{h:.34,holes:dr}); C.wall(F,-hw,hw,.7,GB-.1,'refend',{cols:STONE,h:.65,len:1.5,d1:.26,holes:dr}); if(dr.length){ C.archwins(F,[[0,.1]],2.0,3.6,{cols:STONE,ring:[WQ],q:WQ,sill:0,warm:.5}); C.doors(F,0,1.7,2.4,{y0:.1}); }
      [GB+FH,GB+4*FH].forEach(y=>{ const G=face('x',BA+.72),h=(BA+.72)*Math.tan(PI/8),B=[]; F.bb(B,-h,h,y+.04,y+.32,-.4,.8,shade(C.ST,.06)); F.bb(B,-.2,.2,y-.5,y+.04,0,.5,shade(C.ST,.06)); mesh(B); C.ironrail(G,-h,h,y+.32,{h:.95}); }); C.stringcourse(F,-hw-.1,hw+.1,GB,{h:.5,d:.42}); C.stringcourse(F,-hw-.08,hw+.08,EW+.42,{h:.5,d:.4}); C.cornice(F,-hw-.16,hw+.16,y1,{h:.9,d:.42,bs:.9}); H.trim(F,-hw-.1,hw+.1,EW-.12,.36); }); };
  // small ribbed dome with a lantern and a gilded ball; returns pieces around (0,0,0). part 'frame' = bare ribs, 'burnt' = torn
  const dome=(part='done')=>{ const L=[],n=16,R=3.45,pr=[[1,0],[.985,.18],[.93,.4],[.83,.6],[.68,.78],[.48,.92],[.26,1.0]].map(([a,b])=>[a*R,b*3.9]),q0=part==='burnt'?C.burn(C.SLATE).concat(C.SLATE,C.SLATE):C.SLATE; for(let j=0;j<6;j++) for(let k=0;k<n;k++){ if(part==='frame'||part==='burnt'&&(k*5+j*3)%7<2) continue; const [r0,y0]=pr[j],[r1,y1]=pr[j+1]; L.push([at(new THREE.CylinderGeometry(r1,r0,y1-y0,1,1,true,k/n*2*PI,2*PI/n),0,(y0+y1)/2,0),shade(pick(q0),.16)]); }
    for(let k=0;k<n;k+=part==='done'?1:2) for(let j=0;j<6;j++){ const t=k/n*2*PI,[r0,y0]=pr[j],[r1,y1]=pr[j+1]; L.push([bg([Math.sin(t)*r0,y0,Math.cos(t)*r0],[Math.sin(t)*r1,y1,Math.cos(t)*r1],part==='done'?.07:.13,part==='done'?.07:.13,4),part==='done'?C.ZQ:part==='frame'?shade(pick(C.WOOD),.2):[46,40,36]]); }
    if(part==='frame') for(let k=0;k<n;k++){ const t=(k+.5)/n*2*PI; [0,2].forEach(j=>L.push([at(GEO(pr[j][0]*.4,.24,.24),Math.sin(t)*pr[j][0],pr[j][1]+.02,Math.cos(t)*pr[j][0],0,t,0),shade(pick(C.WOOD),.15)])); } else L.push([at(cy(R+.12,R+.12,.22,16),0,0,0),part==='burnt'?[96,92,86]:WQ]); if(part==='frame'){ L.push([at(cy(.95,.95,.25,12),0,3.9,0),C.WOOD[0]]); return L; }
    L.push([at(cy(.95,1.05,.3,8),0,4.02,0),part==='burnt'?[120,116,106]:WQ],[at(cy(.62,.62,1.5,8),0,4.8,0),[34,44,50]]); for(let k=0;k<8;k++){ const t=(k+.5)/8*2*PI; L.push([at(GEO(.2,1.5,.2),Math.sin(t)*.72,4.8,Math.cos(t)*.72,0,t,0),part==='burnt'?[140,134,122]:shade(WQ,.05)]); } L.push([at(cy(.98,.9,.2,8),0,5.6,0),part==='burnt'?[120,116,106]:WQ],[at(cy(.1,.95,1.2,8),0,6.3,0),shade(q0[0],.1)]); return L; };
  // studio on the back range
  const studio=(y1,raw=0)=>{ const a=TX-TW,b=TX+TW,c=TZ-TW,d=TZ+TW; block(a,b,c,d,ES,y1,m.slab); [[face('x',b),c,d],[face('z',d),a,b],[flip(face('x',a)),c,d],[flip(face('z',c)),a,b]].forEach(([F,p,q])=>{ const s=(p+q)/2,P=[[s-1.35,ES+2.2],[s+1.35,ES+2.2]]; if(raw){ C.brick(F,p,q,ES,y1,{}); return; } C.archwins(F,P,1.7,3.1,{cols:ROSE,ring:[C.ST],q:WQ,nx:2,ny:2,warm:.55,rw:.24,rd:.28}); C.wall(F,p+.02,q-.02,ES,y1-.75,'ashlar',{...ASH,len:1.3,holes:C.archholes(P,1.7,3.1)}); H.trim(F,p,q,y1-1.0,.34); C.cornice(F,p,q,y1,{h:.8,d:.42,bs:.9,e0:1,e1:1}); }); };
  return {C,flip,facade,corner,core,dome,studio,around,eastof,cornered,bays,RF:roofs(C),
    piers:(L,q=1)=>[-6.9,-1.6,1.6,6.9].forEach(z=>{ const c=v=>C.K(v,q); for(let k=0;k<4;k++) bb(L,X1-.5,X1+.5,k*.78,k*.78+.74,z-.5,z+.5,shade(c(STONE[k]),.08)); bb(L,X1-.65,X1+.65,3.1,3.4,z-.65,z+.65,shade(c(WQ),.06)); }) };
}
const MID=[(Z0+WZN)/2,(WZS+BE)/2];   // middles of the two street ends

registerBuilding({ id:'fr-flats-prewar', name:'French Pre-war Apartments', role:'Haussmann block round an entrance court · 4 × 4 tiles', dist:120, ty:18, seed:199,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,face,mesh,GEO,block,glaze,bush,tufts,stairs,merge}=H, K=kit(H), {C,flip,facade,RF}=K, WQ=C.WHITE, L=[],Q=[],I=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.28,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  // ---------- back range: seven storeys over the ground floor, mansard with dormers ----------
  { block(X0,SX1,Z0,Z1,0,ES,m.slab); const FX=face('x',SX1),FZ=face('z',Z1),RX=flip(face('x',X0)),RZ=flip(face('z',Z0));
    facade(FX,WZN,WZS,ES,{skip:[[LOB[2]-.2,LOB[3]+.2,0,LH+.2]]}); facade(FX,Z0,WZN,ES,{from:EW+1}); facade(FX,WZS,Z1,ES,{from:EW+1}); facade(FZ,X0,SX1,ES); facade(RX,Z0,Z1,ES); facade(RZ,X0,SX1,ES);
    C.quoins(SX1,Z1,EW+1,ES-1,1,1); C.quoins(X0,Z1,GB+.4,ES-1,-1,1); C.quoins(SX1,Z0,EW+1,ES-1,1,-1); C.quoins(X0,Z0,GB+.4,ES-1,-1,-1);
    C.seamroof(RF.back); const D1={t:.07,w:1.5,h:2.5}; C.spread(-6.5,19.4,7).forEach(z=>C.lucarne(RF.back,'x+',z,D1)); C.spread(X0+.6,SX1-.6,4).forEach(x=>C.lucarne(RF.back,'z+',x,D1)); C.spread(Z0+1,Z1-1,8).forEach(z=>C.lucarne(RF.back,'x-',z,D1));
    [[-13.6,-5.2],[-13.6,4.2],[-13.6,18.9],[-13.6,-18.9]].forEach(([x,z])=>C.cheminee(x,z,ES+3,ES+8.0,{w:4.2,d:1.0})); C.downpipe(FZ,[SX1-.5],.2,ES-1.2,{d:.4});
    K.studio(TY); C.cloche(TX,TZ,TY,TW+.35,3.9,{mat:'slate',prof:'dome',epi:1}); }

  // ---------- street wings: five storeys over the ground floor, hipped roofs, bay windows ----------
  { const FX=face('x',X1),N=face('z',WZN),S=face('z',Z1),SB=flip(face('z',WZS)),NB=flip(face('z',Z0));
    block(SX1,X1,Z0,WZN,0,EW,m.slab); block(SX1,BE,WZS,Z1,0,EW,m.slab); block(BE,X1,WZS,BE,0,EW,m.slab);
    const d=MID.map(z=>[z-1.3,z+1.3,0,4.3]); facade(FX,Z0,WZN,EW,{skip:[d[0]]}); facade(FX,WZS,BE,EW,{skip:[d[1]]}); facade(N,SX1,X1,EW); facade(S,SX1,BE,EW); facade(SB,SX1,X1,EW); facade(NB,SX1,X1,EW);
    [[X1,WZN,1,1],[X1,Z0,1,-1],[X1,WZS,1,-1]].forEach(([x,z,a,b])=>C.quoins(x,z,GB+.4,EW-1,a,b));
    K.cornered(()=>C.seamroof(RF.s)); K.eastof(()=>C.seamroof(RF.n));
    // street doors with a pediment
    MID.forEach(z=>{ C.archwins(FX,[[z,.3]],2.0,3.6,{cols:STONE,ring:[WQ],q:WQ,sill:0,warm:.5,nx:4}); C.doors(FX,z,1.8,2.5,{y0:.3}); C.wall(FX,z-1.3,z+1.3,3.9,GB-.1,'refend',{cols:STONE,h:.6}); C.stringcourse(FX,z-1.7,z+1.7,4.25,{h:.35,d:.8}); [z-1.9,z+1.9].forEach(s=>lampAt(FX,s,3.0)); stairs(FX,z-1.5,z+1.5,.3,2,.15,.4,C.STONE); });
    { const D2={t:.08,w:1.5,h:2.3},a=C.spread(SX1+.3,X1-.3,7),b=C.spread(SX1+.3,BE-1.2,5); a.forEach(x=>{ C.lucarne(RF.n,'z+',x,D2); C.lucarne(RF.s,'z-',x,D2); C.lucarne(RF.n,'z-',x,D2); }); b.forEach(x=>C.lucarne(RF.s,'z+',x,D2)); [-17.4,-13.75,-10.1].forEach(z=>C.lucarne(RF.n,'x+',z,D2)); [9.6,13.0].forEach(z=>C.lucarne(RF.s,'x+',z,D2)); }
    [[.4,13.7],[10.4,13.7],[.4,-13.7],[11.6,-13.7]].forEach(([x,z])=>C.cheminee(x,z,EW+2.6,EW+7.2,{w:1.0,d:4.0})); C.downpipe(N,[X1-.6],.2,EW-1.2,{d:.4}); C.downpipe(S,[SX1+.6],.2,EW-1.2,{d:.4}); }

  // ---------- corner bay with its dome ----------
  K.corner(BT); { const g=H.group(BX,BT+.15,BZ); add(merge(K.dome()),m.any,0,0,0,g); C.epi(BX,BT+6.7,BZ,1); }

  // ---------- lobby pavilion in the court ----------
  { const [x0,x1,z0,z1]=LOB,FX=face('x',x1),FZ=face('z',z1),P=[[-2.8,1.1],[2.8,1.1]],D=[[0,.2]]; block(x0,x1,z0,z1,0,LH,m.slab); C.archwins(FX,P,1.7,3.1,{cols:STONE,ring:[WQ],q:WQ,nx:2,ny:2,warm:.5,rw:.26}); C.archwins(FX,D,2.3,4.0,{cols:STONE,ring:[WQ],q:WQ,sill:0,warm:.7,nx:4}); C.doors(FX,0,2.0,2.6,{y0:.2}); C.wall(FX,z0+.02,z1-.02,.02,LH-.4,'refend',{cols:STONE,h:.7,len:1.6,d1:.26,holes:[...C.archholes(P,1.7,3.1),...C.archholes(D,2.3,4.0),[-1.15,1.15,0,.3]]}); [FZ,flip(face('z',z0))].forEach(F=>C.wall(F,x0,x1-.02,.02,LH-.4,'refend',{cols:STONE,h:.7,len:1.6,d1:.26})); C.cornice(FX,z0,z1,LH,{h:.6,d:.35,brackets:0}); C.cornice(FZ,x0,x1,LH,{h:.6,d:.35,brackets:0}); const y=C.seamroof(RF.lob).top; const G=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(G,x0+1+i*.95,x0+1.88+i*.95,y,y+.35,-1.9+j*.95,-1.02+j*.95,shade([96,142,150],.3)); mesh(G,m.pane);
    C.marquise(FX,-2.0,2.0,4.75,{d:2.4}); stairs(FX,-1.7,1.7,0,2,.12,.5,C.STONE); }

  // ---------- court: path, planted beds, street railing with stone piers and an iron gate ----------
  { const P=[],G=[]; for(let x=LOB[1]+3.4;x<X1-.2;x+=1.2) for(let k=-1;k<1;k++) bb(P,x,x+1.14,0,.08,k*1.2+.03,k*1.2+1.17,shade([190,180,164],.2)); mesh(P); [-1,1].forEach(s=>{ const z0=s>0?2.6:-6.0,z1=s>0?6.0:-2.6; bb(G,LOB[1]+.8,X1-1.4,0,.42,z0,z1,shade(STONE[1],.1)); bb(G,LOB[1]+1.1,X1-1.7,.3,.5,z0+.3,z1-.3,[86,72,56]); const B=[]; for(let x=LOB[1]+1.8;x<X1-2;x+=2.4) bush(B,x,.6,(z0+z1)/2,1.6,.5,2.2,7); mesh(B,m.leaf); }); mesh(G);
    K.piers(L); [-6.9,-1.6,1.6,6.9].forEach(z=>add(new THREE.SphereGeometry(.32,10,8),m.lamp,X1,3.75,z)); [[-6.4,-2.1],[2.1,6.4]].forEach(([a,b])=>{ bb(I,X1-.25,X1+.25,0,.6,a,b,shade(STONE[1],.1)); for(let z=a+.15;z<b;z+=.3) bb(I,X1-.04,X1+.04,.6,2.5,z,z+.07,IRON); [1.1,2.4].forEach(y=>bb(I,X1-.06,X1+.06,y,y+.08,a,b,IRON)); });
    for(let z=-1.0;z<1.1;z+=.26) bb(I,X1-.04,X1+.04,.1,3.1-Math.abs(z)*.6,z,z+.07,IRON); [.4,1.6,2.5].forEach(y=>bb(I,X1-.06,X1+.06,y,y+.08,-1.1,1.1,IRON)); tufts([[X1+.6,-8.6],[X1+.6,8.6],[-6.6,20.6],[19,-20.4]]); }
  mesh(L); mesh(Q,m.sign); mesh(I);
},

// 1: slabs, granite footings all round, first brick walls, bricks and roof timber on site
build1(H){
  const {m,block,face,steelframe,siteboard,mesh,bb,shade,pick,YEL}=H, K=kit(H), {C}=K, P=[];
  block(X0,SX1,Z0,Z1,0,.5,m.slab); block(SX1,X1,Z0,WZN,0,.5,m.slab); block(SX1,BE,WZS,Z1,0,.5,m.slab); block(BE,X1,WZS,BE,0,.5,m.slab); K.core(0,1.05);
  const low=(F,a,b,h)=>{ F.bx(a,b,.1,h-.05,-.6,0,m.slab); C.wall(F,a,b,.02,1.1,'granite',{h:.5}); if(h>1.2) C.brick(F,a,b,1.1,h,{}); };
  [[face('x',X1),Z0,WZN,1.1],[face('x',X1),WZS,BE,1.1],[face('z',Z1),SX1,BE,1.1],[face('z',Z1),X0,SX1,3.2],[face('x',SX1),WZN,WZS,2.6],[face('z',WZN),SX1,X1,1.1]].forEach(a=>low(...a)); K.around([0,Math.PI/4,DOWN],()=>C.wall(face('x',BA),-1.24,1.24,.02,1.1,'granite',{h:.5}));
  steelframe(X0+.6,SX1-.8,Z0+.4,Z1-.8,ES,{nx:3,nz:8,floors:8,upto:.14});
  [[4,-3],[4,-.6],[6.6,-3],[12,3.6]].forEach(([x,z])=>{ bb(P,x-1,x+1,0,.18,z-1,z+1,[170,130,82]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(P,x-.95+i*.48,x-.5+i*.48,.18,1.25,z-.95+j*.48,z-.5+j*.48,shade(pick(C.BRICK),.2)); });
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(P,14+i*1.3,15.2+i*1.3,0,.8,-4.6+j*1.1,-3.6+j*1.1,shade(STONE[i%4],.1)); for(let k=0;k<6;k++) bb(P,-1,9,(k>>1)*.42,.4+(k>>1)*.42,4.8+(k%2)*.7,5.35+(k%2)*.7,shade(pick(C.WOOD),.2));
  bb(P,8.2,11.8,0,.7,-1.8,1.8,[150,148,142]); bb(P,9.2,10.8,.7,3.6,-.8,.8,YEL); [[X1-.4,Z0+.4],[X0+.4,Z1-.4],[X1-.4,WZN-.4]].forEach(([x,z])=>bb(P,x-.12,x+.12,.4,1.9,z-.12,z+.12,YEL)); mesh(P); siteboard(17.4,0,0);
},

// 2: brick walls at different heights, the north wing already under bare rafters, back range framed, crane in the court
build2(H){
  const {m,block,face,steelframe,siteboard,scaffold,mesh,bb,shade,pick,lattice,add,cy,bg}=H, K=kit(H), {C,flip,facade,RF}=K, raw={finish:'brick'};
  block(X0,SX1,Z0,Z1,0,.5,m.slab); steelframe(X0+.6,SX1-.6,Z0+.6,Z1-.6,ES,{nx:3,nz:8,floors:8}); FLOORS(NB).concat(ES).forEach(y=>H.bx(X0+.6,SX1-.6,y-.42,y-.12,Z0+.6,Z1-.6,m.deck)); C.roofframe({...RF.back,step:1.8});
  const y2=GB+3*FH; block(X0,SX1,Z1-.6,Z1,.1,y2,m.slab); facade(face('z',Z1),X0,SX1,y2,raw); block(SX1-.6,SX1,WZN,WZS,.1,GB+4*FH,m.slab); facade(face('x',SX1),WZN,WZS,GB+4*FH,raw);
  block(SX1,X1,Z0,WZN,0,EW-.05,m.slab); [[face('x',X1),Z0,WZN],[face('z',WZN),SX1,X1],[flip(face('z',Z0)),SX1,X1]].forEach(([F,a,b])=>facade(F,a,b,EW,raw)); K.eastof(()=>C.roofframe({...RF.n,deck:0}));
  const y3=GB+3*FH; block(SX1,BE,WZS,Z1,0,y3-.05,m.slab); block(BE,X1,WZS,BE,0,y3-.05,m.slab); [[face('x',X1),WZS,BE],[face('z',Z1),SX1,BE],[flip(face('z',WZS)),SX1,X1]].forEach(([F,a,b])=>facade(F,a,b,y3,raw)); K.corner(y3+1.6,raw);
  scaffold(face('x',X1),Z0+.2,WZN-.2,EW*.75,.4); scaffold(face('z',Z1),SX1+.3,BE-.3,y3+.8,.4);
  { const L=[],X=6,Z=0,top=ES+9,Yq=[222,160,38]; lattice(L,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); lattice(L,[X-5.6,top+1,Z],[X+14,top+1,Z],[0,1,0],[0,0,1],.62,Yq,.11); bb(L,X-1.6,X+1.6,0,.6,Z-1.6,Z+1.6,[150,148,142]); bb(L,X-5.8,X-3.4,top-.6,top+1.4,Z-1,Z+1,[176,174,168]); bb(L,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); [[X+13,top+1.6],[X-5,top+1.6]].forEach(q=>L.push([bg([X,top+5.2,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); L.push([bg([X,top+1.6,Z],[X,top+5.4,Z],.2,.2,4),Yq]);
    const hx=X+11.2,hy=y3+8; L.push([bg([hx,top+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); for(let i=0;i<4;i++) bb(L,hx-2,hx+2,hy+(i>>1)*.4,hy+.36+(i>>1)*.4,Z-.6+(i%2)*.6,Z-.1+(i%2)*.6,shade(pick(C.WOOD),.2)); [-1.6,1.6].forEach(o=>L.push([bg([hx+o,hy+.7,Z],[hx,hy+1.5,Z],.05,.05,4),[40,40,40]])); mesh(L); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
  siteboard(17.4,0,0);
},

// 3: rendered but for the top storeys in bare brick, roofs half sheeted, ribs of the dome up, no studio roof yet
build3(H){
  const {m,block,face,siteboard,scaffold,merge,add}=H, K=kit(H), {C,flip,facade,RF}=K, up=(F,a,b,y0,y1,o={})=>{ facade(F,a,b,y0,{trims:0,warm:0,...o}); facade(F,a,b,y1,{from:y0,finish:'brick'}); if(!o.from) C.stringcourse(F,a,b,GB,{h:.5,d:.5}); };
  block(X0,SX1,Z0,Z1,0,ES,m.slab); const yb=GB+5*FH, yw=GB+4*FH; up(face('x',SX1),WZN,WZS,yb,ES,{skip:[[LOB[2]-.2,LOB[3]+.2,0,LH+.2]]}); [[Z0,WZN],[WZS,Z1]].forEach(([a,b])=>facade(face('x',SX1),a,b,ES,{from:EW+1,finish:'brick'})); up(face('z',Z1),X0,SX1,yb,ES); up(flip(face('x',X0)),Z0,Z1,yb,ES); up(flip(face('z',Z0)),X0,SX1,yb,ES);
  C.roofframe({...RF.back,part:.45}); K.studio(TY,1); C.cloche(TX,TZ,TY,TW+.35,3.9,{mat:'slate',part:'frame'});
  block(SX1,X1,Z0,WZN,0,EW,m.slab); block(SX1,BE,WZS,Z1,0,EW,m.slab); block(BE,X1,WZS,BE,0,EW,m.slab);
  facade(face('x',X1),Z0,WZN,EW,{warm:0}); facade(face('z',WZN),SX1,X1,EW,{warm:0}); facade(flip(face('z',Z0)),SX1,X1,EW,{warm:0}); K.eastof(()=>C.seamroof(RF.n)); [-17.4,-13.75,-10.1].forEach(z=>C.lucarne(RF.n,'x+',z,{t:.08,w:1.5,h:2.3,warm:0}));
  up(face('x',X1),WZS,BE,yw,EW); up(face('z',Z1),SX1,BE,yw,EW); up(flip(face('z',WZS)),SX1,X1,yw,EW); K.cornered(()=>C.roofframe({...RF.s,part:.5,deck:0})); K.corner(BT,{finish:'brick'}); { const g=H.group(BX,BT+.15,BZ); add(merge(K.dome('frame')),m.any,0,0,0,g); }
  { const [x0,x1,z0,z1]=LOB; block(x0,x1,z0,z1,0,LH,m.slab); const h=[[-1.15,1.15,0,3.6],[-3.6,-2,1.1,3.8],[2,3.6,1.1,3.8]]; h.forEach(a=>face('x',x1).bx(...a,0,.05,m.black)); C.brick(face('x',x1),z0,z1,.05,LH,{holes:h}); C.brick(face('z',z1),x0,x1,.05,LH,{}); C.roofframe({...RF.lob,deck:0}); }
  scaffold(face('z',Z1),X0+.3,SX1-.3,ES-1.4,.4); siteboard(17.4,0,0);
},

// 1: burnt out: ragged rose walls with white window frames round black holes, charred rafters, the dome down in the court
destroyed1(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,at,GEO,trim,add,merge,J}=H, K=kit(H), {C,flip,RF}=K, L=[];
  scorch(X0,X1,Z0,Z1); block(X0+.7,SX1-.7,Z0+.7,Z1-.7,0,2,m.dark); block(SX1,X1-.7,Z0+.7,WZN-.7,0,1.4,m.dark); block(SX1,BE-.7,WZS+.7,Z1-.7,0,1.4,m.dark);
  const wall=(F,a,b,hf,fr=1)=>{ const S=K.bays(a,b),P=[]; FLOORS(8).forEach(y=>S.forEach(s=>{ if(Math.min(hf(s-1),hf(s+1))>y+4) P.push([s,y+1.95]); })); const D=[],W=[],q=()=>shade([198,192,178],.16); P.forEach(([s,y])=>{ F.bb(D,s-.85,s+.85,y-1.25,y+1.25,-.62,-.5,[14,13,12]); if(!fr) return; [-1,1].forEach(e=>F.bb(W,s+e*.92-.13,s+e*.92+.13,y-1.3,y+1.3,.02,.32,q())); F.bb(W,s-1.15,s+1.15,y+1.2,y+1.45,.02,.4,q()); F.bb(W,s-1.15,s+1.15,y-1.45,y-1.2,.02,.42,q()); }); if(D.length) mesh(D); if(W.length) mesh(W);
    const G=S.filter(s=>hf(s)>5.5).map(s=>[s-.8,s+.8,1.35,3.9]); G.forEach(g=>F.bx(...g,-.6,-.5,m.black)); C.brokenwall(F,a,b,hf,{kind:'ashlar',t:.6,holes:[...C.holes(P,1.5,2.35),...G]}); if(fr) C.wall(F,a+.05,b-.05,.02,Math.min(3.9,hf(a)-1,hf(b)-1),'refend',{cols:C.burn(C.LIME),h:.65,len:2,d1:.2,holes:G}); };
  wall(face('x',SX1),WZN,WZS,s=>21-Math.abs(s-3)*.7); wall(face('z',Z1),X0,SX1,s=>27-(s+20)*.55); wall(face('x',X0+.6),Z0,Z1,s=>30-Math.abs(s+6)*.35,0); wall(face('z',Z0+.6),X0,SX1,s=>30-(s+20)*.2,0);
  wall(face('x',X1),Z0,WZN,s=>24-(s+20)*.75); wall(face('z',WZN),SX1,X1,s=>s<2?20-(s+7)*.5:11+Math.abs(s-9)*.55); wall(face('z',Z0+.6),SX1,X1,s=>23-Math.abs(s-12)*.2,0); wall(face('x',X1),WZS,BE,s=>9+(s-7.5)*.5); wall(face('z',Z1),SX1,BE,s=>s<3?17-(s+7)*.6:10+(s-3)*.25); C.brokenwall(face('z',WZS+.6),SX1,X1,s=>9,{kind:'ashlar'});
  K.around(ANG.slice(1,4),k=>{ const F=face('x',BA),h=[17.5,15.5,12][k],P=[[0,GB+1.95],[0,GB+FH+1.95]]; P.forEach(([s,y])=>{ F.bx(-.75,.75,y-1.2,y+1.2,-.6,-.5,m.black); const W=[]; [-1,1].forEach(e=>F.bb(W,e*.9-.12,e*.9+.12,y-1.25,y+1.25,.02,.3,[196,190,176])); F.bb(W,-1.05,1.05,y+1.2,y+1.42,.02,.36,[196,190,176]); mesh(W); }); C.brokenwall(F,-1.24,1.24,s=>h,{kind:'ashlar',holes:C.holes(P,1.5,2.35)}); C.wall(F,-1.24,1.24,.02,3.9,'refend',{cols:C.burn(C.LIME),h:.65,len:1.4,d1:.2}); });
  C.brokenroof({...RF.back,y:ES-5,keep:.34,drop:9}); C.brokenroof({...RF.n,y:EW-2.6,keep:.42,drop:8});
  [GB+FH,GB+3*FH].forEach((y,k)=>{ for(let x=X0+.7;x<SX1-2-k*3;x+=2.3) for(let z=Z0+.7;z<Z1-5-k*9;z+=2.3) if((x*3+z*7+k)%5>1.2) bb(L,x,x+2.2,y-.3+J(.2),y,z,z+2.2,shade(pick([[86,82,78],[70,66,62],[100,94,88]]),.2)); });
  { const g=H.group(12.6,2.3,.3); g.rotation.set(.35,.3,-1.0); add(merge(K.dome('burnt')),m.any,0,0,0,g); }
  K.piers(L,.8); [[-6.4,-2.1],[2.1,6.4]].forEach(([a,b])=>{ bb(L,X1-.25,X1+.25,0,.6,a,b,[140,136,126]); for(let z=a+.15;z<b;z+=.45) bb(L,X1-.04,X1+.04,.6,2.5-(Math.abs(z)%1)*.6,z,z+.07,[34,32,30]); }); L.push([bg([X1-.2,.2,-1.1],[X1-2.2,.3,-.2],.05,.05,4),[34,32,30]]);
  trim(face('x',X1),Z0+.6,Z0+4.6,20.2,.3); mesh(L);
  const pile=[...C.burn(ROSE),...C.burn(C.LIME),[176,170,156],[120,116,108]]; rubble(X0+.7,SX1-.7,Z0+.7,Z1-.7,6.5,250,{ember:.1,cols:pile}); rubble(SX1,X1-.7,Z0+.7,WZN-.7,5,160,{ember:.1,cols:pile}); rubble(SX1,X1-.9,WZS+.7,Z1-.9,5,170,{ember:.1,cols:pile}); rubble(SX1+1,X1-1,WZN+1,WZS-1,1.6,60,{cols:pile}); C.tilefall(0,18,-6,6,20,'zinc'); C.tilefall(0,18,9,17,20,'zinc',4); [[-13.6,-5.2,1],[-13.6,18.4,1],[-13.6,-18.4,2]].forEach(([x,z,b])=>C.cheminee(x,z,20,ES+(b>1?-2:2.5),{w:4.2,d:1.0,burnt:b})); C.cheminee(11.6,-13.7,12,EW+3,{w:1.0,d:4.0,burnt:1});
},

// 2: a low heap of rose render and brick; the ribbed dome and the gate piers are left to see
destroyed2(H){
  const {m,face,rubble,scorch,mesh,bb,shade,add,merge}=H, K=kit(H), {C}=K, o={kind:'ashlar'}, w=(F,a,b,h)=>C.brokenwall(F,a,b,h,{...o,rough:.9});
  scorch(X0,X1,Z0,Z1); w(face('x',SX1),WZN,WZS,s=>3.4+Math.sin(s)*.8); w(face('x',X1),Z0,WZN,s=>2.4); w(face('z',Z1),X0,BE,s=>s<-7?4.6:1.8+Math.sin(s*.8)*.6); w(face('x',X0+.6),Z0,Z1,s=>4.2); w(face('z',Z0+.6),X0,X1,s=>3.8); w(face('z',WZN),SX1,X1,s=>2.6); w(face('x',X1),WZS,BE,s=>1.8); K.around(ANG.slice(1,4),k=>C.brokenwall(face('x',BA),-1.24,1.24,s=>[3.6,2.4,3][k],o));
  const pile=[...C.burn(ROSE),...C.burn(C.LIME),[190,184,170],[206,152,132],[120,116,108]]; rubble(X0+.4,SX1,Z0+.4,Z1-.4,6.4,260,{cols:pile}); rubble(SX1-1,X1-.4,Z0+.4,WZN+.6,4.4,170,{cols:pile}); rubble(SX1-1,X1-.6,WZS-.6,Z1-.6,4.4,170,{cols:pile}); C.tilefall(X0+2,SX1-1,Z0+3,Z1-3,34,'zinc',5); C.tilefall(-4,18,-18,-9,24,'zinc',3.4);
  { const g=H.group(12.4,2.2,.4); g.rotation.set(.45,.6,-.85); add(merge(K.dome('burnt')),m.any,0,0,0,g); }
  const L=[]; [-6.9,-1.6,1.6,6.9].forEach((z,k)=>{ const h=k===1?1.4:3.1; bb(L,X1-.5,X1+.5,0,h,z-.5,z+.5,shade([158,150,136],.1)); if(h>3) bb(L,X1-.65,X1+.65,h,h+.3,z-.65,z+.65,shade([186,180,168],.1)); }); for(let z=-6.25;z<-2.1;z+=.45) bb(L,X1-.04,X1+.04,.02,1.9,z,z+.07,[34,32,30]); bb(L,X1-.06,X1+.06,1.8,1.88,-6.4,-2.1,[34,32,30]); mesh(L);
}
}); }
