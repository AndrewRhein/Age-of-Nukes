// French advanced shipyard (fr-shipyard), 5 × 5 tiles: the same plan as `shipyard`. Kept: the huge building hall with its open end, the
// submarine on the inclined slipway, the hammerhead crane over the slip, the outfitting block along the front, hull rings on cradles.
// French: a river shipyard of riveted iron. The hall is zinc sheet between grey-green lattice columns, with a great iron-and-glass gable, a glazed
// zinc roof and CHANTIER NAVAL standing along the eave, CALE 1 over the door; the drawing offices are northern brick with cream bands and a slate-capped
// stair tower; the crane is a tall yellow lattice titan on a stone foot; the boat is all black with a tall narrow sail and X rudders.
{
// ---------- shared by every state (metres) ----------
const HX0=-23, HX1=3.6, HZ0=-15, HZ1=4.6, PL=3.0, HE=25.5;     // building hall: plan, plinth height, eaves
const MZ0=-8.2, MZ1=-1.8, MH=2.8;                              // roof lantern along the ridge line
const DZ0=-10.4, DZ1=.4, DH=19.4, IX=-8;                     // hall door (z span, height) and depth of the lit bay inside
const AX0=-23, AX1=1.8, AZ0=4.6, AZ1=12.6, AE=12.4;           // outfitting block along the front
const SX1=23, SZ0=-14.4, SZ1=4.4, SY1=.5;                     // slipway: end, sides, height at the sea end
const SUBZ=-5.0, SR=3.4;                                      // submarine: centre line, hull radius
const SLOPE=(PL-SY1)/(SX1-HX1), ANG=Math.atan(SLOPE);         // slipway fall
const PIV=[HX1+4.6,PL+1.5+SR-4.6*SLOPE,SUBZ];                 // submarine axis origin, a little out of the door
const CRX=19.2, CRZ=-18.6, CRH=36, JZ0=-23.4, JZ1=2.4;        // hammerhead crane: tower, jib height and jib ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TILE=[[46,49,53],[52,55,59],[41,44,48],[57,60,64],[49,52,56]], HALL=[[176,184,186],[166,175,178],[185,192,193],[158,167,171],[180,187,189]], SHED=[[118,130,138],[108,120,128],[128,140,147],[100,112,121]], IRON=[[88,112,103],[79,101,94],[97,121,112]], STEELB=[[88,112,103],[80,103,95],[96,120,111]], PRIM=[[168,86,54],[156,78,50],[178,94,60]], CYEL=[[226,168,40],[214,158,36],[235,178,50]], CWHT=[[226,226,218],[216,217,210],[233,232,225]], BRK={len:1.25,h:.52,bands:[2.9,6.0,9.1,12.1]};
let FACE;                                                     // the wall plane maker, set by fr(H)
const fr=H=>{ FACE=H.face; return H.frKit||(H.frKit=FR(H)); };
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
const flipF=F=>({ax:F.ax,p:F.p,sg:-1,bar:(L,a,b,w,d,q)=>FACE(F.ax,F.p-d).bar(L,a,b,w,d,q),bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// ---------- the submarine: hull of revolution in anechoic tiles, tall narrow sail, X-rudders and pump-jet ----------
// local frame: x along the axis (bow +), y up, z across; the group sits on the slipway, tilted with it
const SB=[-24,-13,8.6,13.2];                                // stern tip, end of the parallel body, start of the bow, bow tip
const rad=x=>x<SB[1]?SR*(.3+.7*Math.pow(Math.max(0,(x-SB[0])/(SB[1]-SB[0])),.75)):x<SB[2]?SR:SR*Math.sqrt(Math.max(0,1-Math.pow((x-SB[2])/(SB[3]-SB[2]),2)));
function submarine(H,{x0=SB[0],x1=SB[3],sail=1,tiles=()=>1,cols=TILE,core=1,rings=0,burnt=0,group}={}){ const {THREE,add,m,merge,shade,pick,bg}=H, g=group, L=[], C=[], n=26, cp=typeof cols==='function'?(a=>cols(a,0)):(()=>pick(cols));
  const st=[]; for(let x=x0;x<x1-.01;){ const d=x>SB[2]?.8:1.45; st.push([x,Math.min(x1,x+d)]); x+=d; }
  const P=(x,a,r)=>[x,(r??rad(x))*Math.cos(a),(r??rad(x))*Math.sin(a)];
  st.forEach(([a,b],i)=>{ for(let k=0;k<n;k++){ const t0=(k+(i%2)*.5)/n*2*Math.PI,t1=t0+2*Math.PI/n,rb=Math.max(.05,rad(b)); if(core) quad(C,P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1),[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)]);
    if(tiles(a,b,(t0+t1)/2)) plate4(THREE,L,[P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1)],[x1>SB[2]&&a>SB[2]?.6:0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.045,shade(typeof cols==='function'?cols(a,t0):pick(cols),.12),.05); } });
  if(x0>SB[0]+.1){ for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n; tri(C,[x0,0,0],P(x0,t0),P(x0,t1),[-1,0,0]); } }
  if(core) add(geo(THREE,C),burnt?m.rub:m.black,0,0,0,g);
  // rings: weld seams between hull sections, in primer, while the boat is still being joined
  if(rings) rings.forEach(x=>{ const G=new THREE.CylinderGeometry(rad(x)+.1,rad(x)+.1,.35,26,1,true); G.rotateZ(Math.PI/2); G.translate(x,0,0); L.push([G,PRIM[0]]); });
  if(sail){ // tall narrow sail, rounded nose, no planes: they sit on the bow
    const s0=2.6,s1=7.0,y0=SR-.3,y1=SR+4.5,w=.85,S=[]; S.push([new THREE.BoxGeometry(s1-s0,y1-y0,2*w).translate((s0+s1)/2,(y0+y1)/2,0),[30,32,34]]); { const c=new THREE.CylinderGeometry(w,w,y1-y0,12,1,false,0,Math.PI); c.translate(s1,(y0+y1)/2,0); S.push([c,[34,36,39]]); }
    for(let x=s0;x<s1-.05;x+=1.25) for(let y=y0+.3;y<y1-.05;y+=1.1) [-1,1].forEach(s=>plate4(THREE,L,[[x,y,s*w],[Math.min(s1,x+1.25),y,s*w],[Math.min(s1,x+1.25),Math.min(y1,y+1.1),s*w],[x,Math.min(y1,y+1.1),s*w]],[0,0,s],.06,shade(cp(x),.12)));
    S.push([new THREE.BoxGeometry(s1-s0+.7,.2,2*w+.15).translate((s0+s1)/2+.3,y1+.1,0),[44,46,48]]); { const G=new THREE.BoxGeometry(1.5,3.4,.5); G.rotateZ(.5); G.translate(s0-.2,y0+1.3,0); S.push([G,[36,38,41]]); }
    if(burnt===0){ [-1,1].forEach(s=>S.push([new THREE.BoxGeometry(1.5,.22,2.6).translate(SB[2]+.9,1.5,s*(SR-.1)),[38,40,43]])); for(let i=0;i<4;i++) S.push([new THREE.BoxGeometry(.4,.05,1.9).translate(-11+i*4,SR+.05,0),[86,88,90]]); }
    [[3.6,2.6,.15],[4.4,3.2,.13],[5.2,1.6,.12],[6.0,2.2,.17]].forEach(([x,h,r])=>S.push([bg([x,y1,0],[x,y1+h,0],r,r*.8,6),[66,70,73]])); if(burnt===0) S.push([new THREE.BoxGeometry(.7,.45,.45).translate(4.4,y1+3.2,0),[90,94,96]]);
    add(merge(S),m.any,0,0,0,g); }
  if(x0<SB[0]+.1){ const R=[]; // X rudders, pump-jet shroud and its cone
    [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(a=>{ const G=new THREE.BoxGeometry(3.4,3.2,.3); G.translate(0,1.6+rad(SB[0]+3)*.6,0); G.rotateX(a); G.translate(SB[0]+3.4,0,0); R.push([G,[32,34,36]]); });
    const sh=new THREE.CylinderGeometry(2.0,2.3,2.6,20,1,true); sh.rotateZ(Math.PI/2); sh.translate(SB[0]+.6,0,0); R.push([sh,[40,42,44]]); add(merge(R),Object.assign(m.any.clone(),{side:THREE.DoubleSide}),0,0,0,g); }
  if(L.length) add(merge(L),m.any,0,0,0,g); }
const subGroup=(H)=>{ const g=H.group(PIV[0],PIV[1],PIV[2]); g.rotation.z=-ANG; return g; };
// world height of the hull bottom at x, and of the slipway top at x
const subBottom=x=>{ const lx=(x-PIV[0])/Math.cos(ANG); return PIV[1]-(x-PIV[0])*SLOPE-rad(lx)/Math.cos(ANG); };
const slipY=x=>x<=HX1?PL:PL-(x-HX1)*SLOPE;

// ---------- slipway: sloped concrete ramp, ground ways, cradles ----------
function slipway(H,{ways=1,cradles=1,steps=1,burnt=0}={}){ const {THREE,m,extrude,root,mesh,bb,shade,pick,CONC,BURNT,bg,c8,YEL,face,skin}=H, L=[], cols=burnt?BURNT:CONC;
  extrude([[HX1-.2,0],[SX1,0],[SX1,SY1],[HX1-.2,PL]],SZ1-SZ0,m.slab,(SZ0+SZ1)/2,root,0);
  // top: sloped concrete bays
  const n=Math.round((SX1-HX1)/2.4),k=Math.round((SZ1-SZ0)/2.3); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n,z0=SZ0+j*(SZ1-SZ0)/k,z1=z0+(SZ1-SZ0)/k; plate4(THREE,L,[[x0,slipY(x0),z0],[x1,slipY(x1),z0],[x1,slipY(x1),z1],[x0,slipY(x0),z1]],[0,1,0],.08,shade(pick(cols),.14),.02); }
  // sides: concrete panels following the slope
  [SZ1,SZ0].forEach((z,e)=>{ for(let i=0;i<n;i++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n; for(let y=0;y<slipY(x0)-.1;y+=1.5){ const ya=Math.min(slipY(x0),y+1.5),yb=Math.min(slipY(x1),y+1.5); if(yb<=y+.05) continue; plate4(THREE,L,[[x0,y,z],[x1,y,z],[x1,yb,z],[x0,ya,z]],[0,0,e?-1:1],.08,shade(pick(cols),.14),.03); } } });
  // sea end: stepped quay edge
  if(steps) for(let i=0;i<3;i++) bb(L,SX1-.2-i*.6,SX1+.2-i*.6,0,SY1*.35*(i+1)+.02,SZ0,SZ1,shade(pick(cols),.1));
  mesh(L);
  if(ways){ const W=[]; [SUBZ-2.6,SUBZ+2.6].forEach(z=>{ W.push([bg([HX1-.2,PL+.2,z],[SX1-.6,SY1+.2,z],.4,.4,4),[80,86,90]],[bg([HX1-.2,PL+.45,z],[SX1-.6,SY1+.45,z],.14,.14,4),[150,154,154]]); }); mesh(W); }
  if(cradles){ const Cr=[]; for(let x=HX1+1.8;x<SX1-1;x+=3.2){ const b=subBottom(x),y=slipY(x); if(b<y+.3) continue; [SUBZ-2.6,SUBZ+2.6].forEach(z=>bb(Cr,x-.45,x+.45,y+.2,b+.5,z-.5,z+.5,YEL)); bb(Cr,x-.5,x+.5,b-.2,b+.4,SUBZ-3.2,SUBZ+3.2,[222,160,38]); bb(Cr,x-.55,x+.55,b+.3,b+.55,SUBZ-1.6,SUBZ+1.6,[150,112,68]); } mesh(Cr); }
  // edge rails along both sides of the slip
  if(!burnt){ const R=[]; [SZ0+.2,SZ1-.2].forEach(z=>{ [.6,1.12].forEach(h=>R.push([bg([HX1+.3,PL+h,z],[SX1-.3,SY1+h,z],.055,.055,4),YEL])); for(let x=HX1+.3;x<=SX1-.2;x+=2.2) R.push([bg([x,slipY(x),z],[x,slipY(x)+1.12,z],.055,.055,4),YEL]); }); mesh(R); } }

// ---------- the building hall: zinc sheet between iron lattice columns, glazed strips, iron-and-glass gable, zinc roof with a glazed crown ----------
const RISE=5.4, MZC=(HZ0+HZ1)/2, HRF=C=>({x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:RISE,over:.45,kind:'gable',ax:'x',mat:'zinc',cols:SHED,tw:1.3,th:3.4,s:.9,band:1}), slope=z=>HE+RISE*(1-Math.abs(z-MZC)/((HZ1-HZ0)/2+.45));
const STRIP=[-19.6,-12.9,-6.2,.2].map(s=>[s-1.95,s+1.95,AE+1.7,HE-2.2]), COLS=[HX0+.55,-16.25,-9.55,-3,HX1-.55], SIDE=[[HZ0+.9,DZ0-2,PL+6.4,HE-2.4],[DZ1+1.9,HZ1-.8,PL+6.4,HE-2.4]];   // glazed strips, iron columns
// two rows of panes let into both slopes under the ridge, x0..x1
function crown(H,x0,x1){ const {at,GEO,mesh,shade,pick,PI,m}=H,L=[],G=[],a=Math.atan2(RISE,(HZ1-HZ0)/2+.45),n=Math.round((x1-x0)/2.1),w=(x1-x0)/n; for(let i=0;i<n;i++) [-1,1].forEach(e=>{ const x=x0+(i+.5)*w,z=MZC+e*3.1,y=slope(z)+.12; L.push([at(GEO(w-.06,.34,4.3),x,y,z,e*a,0,0),[204,208,200]]); [-1.4,0,1.4].forEach(o=>[-.25,.25].forEach(u=>G.push([at(GEO(w*.44,.12,1.2),x+u*w*.94,y+.18-e*o*Math.sin(a),z+o*Math.cos(a),e*a,0,0),shade(pick([[70,108,112],[86,126,128],[58,94,100],[98,136,138]]),.3)]))); }); mesh(L); mesh(G,m.pane); }
// iron and glass gable end over the wall top
function fan(H,C,{glass=1,q=IRON}={}){ const {face,mesh,shade,pick,glaze,extrude,m,root}=H,F=face('x',HX1),L=[]; if(glass){ const g=extrude([[HZ0+.1,HE-.1],[HZ1-.1,HE-.1],[MZC,HE+RISE-.35]],.3,m.black,0,root,0); g.rotation.y=-Math.PI/2; g.position.x=HX1-.2; const n=16,a=HZ0+.5,w=(HZ1-HZ0-1)/n; for(let i=0;i<n;i++){ const t=Math.min(slope(a+i*w),slope(a+(i+1)*w))-.5; if(t-HE>.5) glaze(F,a+i*w+.05,a+(i+1)*w-.05,HE+.1,t,1,Math.max(1,Math.round((t-HE)/1.15)),{warm:.12,fr:0}); } }
  C.truss(C.off(F,.12),HZ0+.1,HZ1-.1,HE+.1,RISE-.35,{d:.34,n:8,q:q[2]}); const R=1.5,cy=HE+2.0; for(let k=0;k<16;k++){ const u=k/8*Math.PI,v=(k+1.04)/8*Math.PI; F.bar(L,[MZC+Math.cos(u)*R,cy+Math.sin(u)*R],[MZC+Math.cos(v)*R,cy+Math.sin(v)*R],.24,.6,shade(q[2],.06)); } mesh(L); }
function hall(H,{part=1,roofDone=1,doorWall=1,lantern=1}={}){ const C=fr(H),{m,block,face,skin,glaze,trim,mesh,bb,shade,pick,hazard,CONC}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, FX=face('x',HX1), FZ=face('z',HZ1), W=C.WHITE, DK=[52,60,66], LT=[255,226,160], sh={tw:1.3,cols:HALL}, st=(F,a,b,h=[])=>C.wall(F,a,b,.05,PL,'refend',{h:.74,len:2.2,holes:h});
  block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); st(FX,HZ0+.1,HZ1-.1,[[DZ0,DZ1,0,PL+.1]]); st(FZ,HX0+.1,HX1-.1); st(flipF(face('x',HX0)),HZ0+.1,HZ1-.1); st(flipF(face('z',HZ0)),HX0+.1,HX1-.1);
  // solid hall behind the lit bay, walls around the bay
  block(HX0+.1,IX,HZ0+.1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,HZ0+.1,DZ0,PL,HE,m.clad); block(IX,HX1,DZ1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,DZ0,DZ1,DH+1.4,HE,m.clad);
  block(IX,HX1,DZ0,DZ1,PL,PL+.12,m.inC); block(IX,IX+.3,DZ0,DZ1,PL,DH+1.4,m.inC); [DZ0+.4,DZ1-.4].forEach(z=>block(IX,HX1-.4,z-.3,z+.3,DH-1.2,DH-.6,m.inS));
  { const Q=[]; for(let x=IX+2;x<HX1-1;x+=3.2) [SUBZ-4.4,SUBZ+4.4].forEach(z=>bb(Q,x-.6,x+.6,DH+.95,DH+1.42,z-.3,z+.3,LT)); mesh(Q,m.lamp); }
  const top=HE-.1, frm=(F,l)=>{ const L=[]; l.forEach(([a,b,c,d])=>{ F.bb(L,a-.3,a,c-.3,d+.3,0,.42,IRON[2]); F.bb(L,b,b+.3,c-.3,d+.3,0,.42,IRON[2]); F.bb(L,a-.3,b+.3,d,d+.3,0,.46,IRON[2]); F.bb(L,a-.45,b+.45,c-.4,c,0,.6,IRON[2]); [.33,.67].forEach(t=>F.bb(L,a,b,c+(d-c)*t-.12,c+(d-c)*t+.12,.1,.4,IRON[2])); }); mesh(L); }, lat=(F,l,y0,y1)=>l.forEach(s=>C.treillis(F,s-.55,s+.55,y0,y1,{step:1.1,w:.16,d:.42,q:IRON[0]}));
  skin(FZ,HX0+.1,HX1-.1,PL,top,{...sh,holes:STRIP}); STRIP.forEach(([a,b,c,d])=>glaze(FZ,a,b,c,d,3,7,{warm:.12})); frm(FZ,STRIP);
  skin(flipF(face('x',HX0)),HZ0+.1,HZ1-.1,PL,top,sh); skin(flipF(face('z',HZ0)),HX0+.1,HX1-.1,PL,top,sh);
  if(doorWall){ skin(FX,HZ0+.1,HZ1-.1,PL,top,{...sh,holes:[[DZ0-1.2,DZ1+1.2,0,DH+2.2],...SIDE]}); SIDE.forEach(([a,b,c,d])=>glaze(FX,a,b,c,d,2,8,{warm:.12})); frm(FX,SIDE);
    const D=[]; FX.bb(D,DZ0-1.2,DZ1+1.2,DH,DH+2.2,0,1.2,IRON[1]); for(let i=0;i<4;i++) for(let k=0;k<6;k++){ const w=(DZ1-DZ0+2)/6; FX.bb(D,DZ0-1+k*w+.03,DZ0-1+(k+1)*w-.03,DH+.15+i*.5,DH+.6+i*.5,1.2,1.4,shade(pick(STEELB),.12)); } mesh(D);
    hazard(FX,DZ0-1.2,DZ0-.2,PL,DH,-.1,1.0,1); hazard(FX,DZ1+.2,DZ1+1.2,PL,DH,-.1,1.0,1); hazard(FX,DZ0-1.2,DZ1+1.2,DH-.5,DH,-.1,.95,0);
    C.hsign(FX,(DZ0+DZ1)/2,DH+3.35,'CALE 1',{size:1.2,pad:.6}); }
  lat(FX,[HZ0+.55,DZ0-1.75,DZ1+1.75,HZ1-.55],PL,HE-.4); lat(FZ,COLS,AE+.6,HE-.4); lat(flipF(face('z',HZ0)),COLS,PL+10.4,HE-.4); lat(flipF(face('x',HX0)),[HZ0+.55,-8.5,-2,HZ1-.55],PL,HE-.4);
  if(!roofDone){ trim(FZ,HX0,HX1,HE-1.0,.6); trim(FX,HZ0,HZ1,HE-1.0,.6); }
  if(roofDone){ C.seamroof(HRF(C)); crown(H,HX0+1.6,HX1-1.6); fan(H,C); C.wall(flipF(face('x',HX0)),HZ0+.1,HZ1-.1,HE,HE+RISE,HALL,{tw:1.3,th:1.7,top:z=>slope(z)-.3}); H.extrude([[HZ0+.2,HE-.1],[HZ1-.2,HE-.1],[MZC,HE+RISE-.4]],.4,m.black,0,H.root,0); { const g=H.root.children[H.root.children.length-1]; g.rotation.y=-Math.PI/2; g.position.x=HX0+.25; }
    // the yard's name in dark green letters standing along the eave
    C.roofsign(FZ,(HX0+HX1)/2,HE+.35,'CHANTIER NAVAL',{size:2.0,back:.6,foot:.5,q:[26,66,52]}); }
  const L=[]; [HZ0+.6,HZ1-.6].forEach(z=>H.pipe(L,[[HX1+.45,HE-.2,z],[HX1+.45,PL+.2,z]],.15,W));
  // stair up the plinth to a staff door on the sunny end
  { const s0=HZ0+1.4; for(let i=0;i<6;i++) FX.bb(L,s0+i*.45,s0+(i+1)*.45,0,PL*(i+1)/6,0,1.6,shade(C.LIME[1],.1)); FX.bb(L,s0+2.7,s0+5,PL-.1,PL,0,1.6,C.LIME[1]); FX.bb(L,s0+3,s0+4.6,PL,PL+2.8,0,.2,W); FX.bb(L,s0+3.2,s0+4.4,PL+.05,PL+2.6,.1,.3,[56,92,70]); FX.bb(L,s0+2.8,s0+4.8,PL+3.0,PL+3.2,0,1.4,DK); }
  mesh(L); }
// ---------- drawing offices and stores along the front: northern brick, cream bands, arched steel windows, slate-capped stair tower ----------
const PE1=(AX1-AX0)/6, GATE=[AX0+4*PE1,AX0+5*PE1], WW=[1.85,1.85];     // bay width; the workshop gate takes bay 4; window size
const winZ=(n0,n1,rows)=>[...Array(rows)].flatMap((_,j)=>[...Array(n1-n0)].map((_,i)=>[i+n0,j])).filter(([i,j])=>!(j<2&&i===4)&&!(j===0&&i===5)).map(([i,j])=>[AX0+(i+.5)*PE1,j*AE/4+1.62]);
function annexWalls(H,C,{x0=AX0,x1=AX1,rows=4,glass=1}={}){ const FZ=H.face('z',AZ1),FX=H.face('x',AX1),h=AE/4*rows,P=winZ(Math.round((x0-AX0)/PE1),Math.round((x1-AX0)/PE1),rows),PX=C.grid([AZ0+2,AZ0+6],[...Array(rows)].map((_,j)=>j*AE/4+1.62)),k0=x1>GATE[0]+1;
  C.wall(FZ,x0,x1,.02,h,'nbrick',{...BRK,holes:[...C.holes(P,...WW),...(k0?[[GATE[0]+.15,GATE[1]-.15,0,5.4],[-.6,1.1,0,2.8]]:[])]}); C.fenetres(FZ,P,...WW,{style:'seg',k:.6,warm:.18}); if(x1>=AX1){ C.wall(FX,AZ0,AZ1,.02,h,'nbrick',{...BRK,holes:C.holes(PX,...WW)}); C.fenetres(FX,PX,...WW,{style:'seg',k:.6,warm:.18}); C.quoins(AX1,AZ1,.1,h-.4,1,1,{h:.8,l:1.05}); } C.quoins(AX0,AZ1,.1,h-.4,-1,1,{h:.8,l:1.05}); }
function annex(H,{done=1}={}){ const C=fr(H),{m,block,face,trim,mesh,bb,unit,flat,shutter,hazard}=H, FZ=face('z',AZ1), FX=face('x',AX1), W=C.WHITE, DK=[52,60,66], LT=[255,226,160];
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); annexWalls(H,C); C.wall(flipF(face('x',AX0)),AZ0,AZ1,.02,AE,'nbrick',BRK);
  shutter(FZ,GATE[0]+.65,GATE[1]-.65,.1,4.7,STEELB[0]); hazard(FZ,GATE[0]+.15,GATE[0]+.65,0,4.8,0,.55,1); hazard(FZ,GATE[1]-.65,GATE[1]-.15,0,4.8,0,.55,1); FZ.bx(GATE[0]-.05,GATE[1]+.05,4.8,5.3,0,.85,m.steel);
  const y=flat(AX0,AX1,AZ0,AZ1,AE,{p:.8}); trim(FZ,AX0,AX1+.35,AE+.4,.5); trim(FX,AZ0-.35,AZ1+.35,AE+.4,.5);
  const L=[],Q=[]; [AX0+PE1*1,AX0+PE1*3].forEach(s=>{ FZ.bb(L,s-.4,s+.4,3.2,3.5,0,.9,DK); FZ.bb(Q,s-.32,s+.32,3.1,3.2,.12,.84,LT); }); FZ.bb(L,-.6,1.1,.1,2.8,0,.34,W); FZ.bb(L,-.4,.9,.15,2.6,.2,.42,[56,92,70]); FZ.bb(L,-1.0,1.5,2.95,3.15,0,1.4,DK); C.downpipe(FZ,[AX0+PE1*2,GATE[0]-.05],.1,AE-.1,{d:.3});
  mesh(L); mesh(Q,m.sign); if(done){ unit(AX0+4,y,AZ0+3.6,3.0,1.4,3.6,2); unit(-7.4,y,AZ0+3.6,2.4,1.2,2.6,1); C.cheminee(-13.4,AZ1-1.6,AE,AE+3.2,{w:2.2,d:.85,cols:C.NBRICK}); }
  // stair tower at the corner under a steep slate cap
  const sx0=AX1-4.2,sx1=AX1,sz0=AZ1-4.0,sz1=AZ1,SH=AE+3.4; block(sx0+.05,sx1-.05,sz0+.05,sz1-.05,AE,SH,m.slab); [[face('z',sz1),sx0,sx1],[face('x',sx1),sz0,sz1]].forEach(([F,a,b])=>{ const P=[[(a+b)/2,AE+2.0]]; C.wall(F,a+.05,b-.05,AE+.8,SH,'nbrick',{...BRK,bands:[],holes:C.holes(P,1.7,1.7)}); C.fenetres(F,P,1.7,1.7,{style:'seg',warm:.25}); }); C.seamroof({x0:sx0,x1:sx1,z0:sz0,z1:sz1,y:SH,h:3.4,over:.35,kind:'hip',mat:'slate',fine:.7,s:.6,band:0,epi:.8}); }
// ---------- a tapered box member clad in small panels ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(typeof cols==='function'?cols(k,n):cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- hammerhead crane: riveted yellow lattice tower on a stone foot, slewing deck, deep truss jib with a king post and stays ----------
const TW2=y=>2.75-.75*(y-1.4)/(CRH-1.4);                      // half width of the tower at height y
// the lattice tower from the stone foot up to y1; q = colours
function titan(H,L,y1,{q=CYEL,foot=CWHT}={}){ const {shade,pick,bb}=H,C=fr(H),n=Math.max(1,Math.round((y1-1.4)/4.6)),e=(y1-1.4)/n,K=[[1,1],[1,-1],[-1,-1],[-1,1]],P=(k,y)=>{ const [i,j]=K[k%4],w=TW2(y); return [CRX+i*w,y,CRZ+j*w]; },c=()=>shade(pick(q),.08),mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  for(let j=0;j<3;j++) for(let i=0;i<5;i++) for(let k=0;k<5;k++) if(i%4===0||k%4===0||j===2) bb(L,CRX-3.8+i*1.52+.03,CRX-3.8+(i+1)*1.52-.03,j*.47,(j+1)*.47-.02,CRZ-3.8+k*1.52+.03,CRZ-3.8+(k+1)*1.52-.03,shade(pick(foot),.12)); bb(L,CRX-3.6,CRX+3.6,0,1.3,CRZ-3.6,CRZ+3.6,[60,58,54]);
  for(let k=0;k<4;k++){ bb(L,P(k,1.4)[0]-.55,P(k,1.4)[0]+.55,1.35,1.95,P(k,1.4)[2]-.55,P(k,1.4)[2]+.55,shade(q[1],.05)); for(let j=0;j<n;j++){ const a=1.4+j*e,b=a+e; C.beam(L,P(k,a),P(k,b),.62,.62,c()); C.beam(L,P(k,a),P(k+1,b),.2,.26,c()); C.beam(L,P(k+1,a),P(k,b),.2,.26,c()); C.beam(L,P(k,b),P(k+1,b),.3,.36,c()); [P(k,b),mid(P(k,a),P(k+1,b))].forEach((g,i)=>L.push([H.at(H.GEO(i?.7:.95,.8,i?.7:.95),...g),shade(q[2],.05)])); } } }
function crane(H,{tower=1,jib=1,hook=1}={}){ const {mesh,bb,bg,shade,pick,add,m,THREE,face,trim,YEL,c8}=H, L=[], top=1.4+(CRH-1.4)*tower;
  titan(H,L,tower>=1?CRH-4:top); if(tower>=1) tube(H,L,[CRX,CRH-4,CRZ],[CRX,CRH,CRZ],[2.1,2.1],[2.0,2.0],'y',CYEL,{seg:1.35,col:1.35});
  // caged ladder and rest platforms on the sunny face
  { const x=CRX+2.45,z0=CRZ-.6,z1=CRZ+.6; for(let y=2;y<top-1;y+=.6) L.push([new THREE.BoxGeometry(.12,.08,1.2).translate(x+.5,y,CRZ),[60,64,66]]); [z0,z1].forEach(z=>L.push([bg([x+.5,1.4,z],[x+.25,top,z],.05,.05,4),[60,64,66]])); for(let y=7;y<top-2;y+=7) bb(L,x-.5,x+1.4,y,y+.15,z0-1.4,z1+1.4,[120,126,128]); }
  if(tower>=1){ const y=CRH; bb(L,CRX-2.4,CRX+2.4,y,y+.5,CRZ-2.4,CRZ+2.4,[96,104,108]); c8(L,CRX,y+.5,CRZ,2.4,.6,[60,64,66],20); bb(L,CRX-2.8,CRX+2.8,y+1.1,y+1.6,CRZ-3.2,CRZ+3.2,[110,116,120]);
    bb(L,CRX+1.8,CRX+3.7,y-2.3,y+.1,CRZ+1.0,CRZ+2.8,[214,220,222]); bb(L,CRX+3.7,CRX+3.82,y-1.9,y-.5,CRZ+1.2,CRZ+2.6,[84,128,140]); bb(L,CRX+2.0,CRX+3.7,y-1.9,y-.5,CRZ+2.8,CRZ+2.92,[84,128,140]); }
  mesh(L); if(tower>=1) trim(face('x',CRX+2.05),CRZ-2.05,CRZ+2.05,CRH-3.2,.12);
  if(jib&&tower>=1){ const J=[],T=[],y0=CRH+1.6,y1=CRH+6.2,hw=1.8,Y=CYEL, n0=H.root.children.length;
    [[-hw,y0],[hw,y0],[-hw,y1],[hw,y1]].forEach(([dx,y])=>{ const n=9; for(let i=0;i<n;i++) J.push([bg([CRX+dx,y,JZ0+(JZ1-JZ0)*i/n],[CRX+dx,y,JZ0+(JZ1-JZ0)*(i+1)/n],.26,.26,4),shade(i===n-1||i===n-3?CWHT[0]:Y[0],.06)]); });
    for(let z=JZ0,k=0;z<JZ1-.1;z+=2.3,k++){ const z2=Math.min(JZ1,z+2.3); [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,k%2?y0:y1,z],[CRX+dx,k%2?y1:y0,z2],.13,.13,4),shade(Y[1],.06)],[bg([CRX+dx,y0,z],[CRX+dx,y1,z],.13,.13,4),shade(Y[1],.06)])); J.push([bg([CRX-hw,y1,z],[CRX+hw,y1,z2],.1,.1,4),Y[2]],[bg([CRX-hw,y0,z],[CRX+hw,y0,z],.1,.1,4),Y[2]],[bg([CRX-hw,y1,z],[CRX+hw,y1,z],.1,.1,4),Y[2]]); }
    [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,y0,JZ1],[CRX+dx,y1,JZ1],.13,.13,4),Y[1]]));
    // king post over the tower and stays to both ends
    const kp=[CRX,y1+7.5,CRZ]; [[-hw,-1.4],[hw,-1.4],[-hw,1.4],[hw,1.4]].forEach(([dx,dz])=>J.push([bg([CRX+dx*.8,y1,CRZ+dz],kp,.2,.16,4),Y[0]])); [JZ0+.4,JZ1-.2,(CRZ+JZ1)/2].forEach(z=>[-.5,.5].forEach(o=>J.push([bg([CRX+o,kp[1]-.2,kp[2]],[CRX+o*3,y1+.1,z],.07,.07,4),[60,60,60]]))); add(new THREE.SphereGeometry(.34,8,6),m.lamp,kp[0],kp[1]+.3,kp[2]);
    // walkway, machinery house and counterweight at the back end
    bb(J,CRX-hw-.2,CRX+hw+.2,y1+.26,y1+.38,JZ0+4.6,JZ1,[150,154,154]); [-hw,hw].forEach(dx=>[.6,1.1].forEach(h=>J.push([bg([CRX+dx,y1+.38+h,JZ0+4.6],[CRX+dx,y1+.38+h,JZ1],.05,.05,4),YEL])));
    bb(J,CRX-2.5,CRX+2.5,y0-.6,y1+2.6,JZ0,JZ0+4.6,CWHT[0]); for(let i=0;i<6;i++) bb(J,CRX+2.5,CRX+2.62,y0+.2,y1+2.0,JZ0+.4+i*.7,JZ0+.8+i*.7,[150,156,158]); bb(J,CRX-2.7,CRX+2.7,y1+2.6,y1+2.9,JZ0-.2,JZ0+4.8,[96,104,108]); bb(J,CRX-2.3,CRX+2.3,y0-4.2,y0-.6,JZ0+.2,JZ0+2.8,[112,114,114]);
    // trolley over the boat, hook and spreader beam
    const tz=SUBZ-.2; bb(T,CRX-2.1,CRX+2.1,y0-1.3,y0,tz-1.5,tz+1.5,[62,66,68]); if(hook){ [-.45,.45].forEach(o=>T.push([bg([CRX+o,y0-1.3,tz],[CRX+o,21.2,tz],.06,.06,4),[34,34,34]])); bb(T,CRX-.7,CRX+.7,20.2,21.2,tz-.5,tz+.5,YEL); bb(T,CRX-3.6,CRX+3.6,19.4,19.8,tz-.3,tz+.3,YEL); [-3.2,3.2].forEach(o=>T.push([bg([CRX+o,19.8,tz],[CRX,20.2,tz],.05,.05,4),[34,34,34]])); }
    mesh(J); { const g=H.group(0,0,0); g.name='trolley'; add(H.merge(T),m.any,0,0,0,g); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,CRX,y1+.6,JZ1);
    trim(face('x',CRX+hw+.27),JZ0+4.8,JZ1-.4,(y0+y1)/2,.1);
    // everything above the slewing ring goes into one group turning about the tower axis, so the anim can slew the jib
    const G=H.group(CRX,0,CRZ); G.name='jib'; H.root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=CRX; o.position.z-=CRZ; G.add(o); }); } }

// ---------- pipe and module shop leaning on the back of the hall ----------
function backShop(H,{done=1}={}){ const {m,block,face,skin,CONC,glaze,trim,mesh,bb,unit,flat,shutter,hazard}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, X0=-23,X1=1,Z0=-23,Z1=HZ0,E=13.2, FX=face('x',X1);
  block(X0,X1,Z0,Z1,0,E,m.clad); skin(FX,Z0+.1,Z1-.1,2.2,E-.1,{cols:HALL,holes:[[Z0+1.4,Z0+6.2,0,6.6]]}); fr(H).wall(FX,Z0+.1,Z1-.1,.05,2.15,'refend',{h:.7,len:2.2,holes:[[Z0+1.4,Z0+6.2,0,6.6]]}); shutter(FX,Z0+1.8,Z0+5.8,.1,6.2,STEELB[0]); hazard(FX,Z0+1.2,Z0+1.8,0,6.3,0,.55,1); hazard(FX,Z0+5.8,Z0+6.4,0,6.3,0,.55,1);
  skin(flipF(face('z',Z0)),X0+.1,X1-.1,.05,E-.1,{cols:HALL,holes:[[X0+1,X1-1,8.6,10.8]]}); glaze(flipF(face('z',Z0)),X0+1,X1-1,8.7,10.7,18,2,{warm:.2}); skin(flipF(face('x',X0)),Z0+.1,Z1-.1,.05,E-.1,{cols:HALL});
  const y=flat(X0,X1,Z0,Z1,E,{p:.8}); trim(FX,Z0-.35,Z1,E+.4,.5); if(done){ unit(X0+6,y,Z0+4,3,1.4,3.6,2); unit(X0+16,y,Z0+4,3,1.4,3.6,2); } }

// hull rings waiting in the yard: cut sections of pressure hull on cradles
function hullRing(H,x,z,len,{q=PRIM,r=SR}={}){ const {THREE,mesh,bb,shade,pick,add,m}=H, L=[], n=22; for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n,P=(xx,t)=>[xx,r+.9+r*Math.cos(t),z+r*Math.sin(t)]; for(let s=0;s<len-.05;s+=1.4){ const a=x+s,b=Math.min(x+len,a+1.4); plate4(THREE,L,[P(a,t0),P(b,t0),P(b,t1),P(a,t1)],[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.07,shade(pick(q),.12),.05); } }
  const c=new THREE.CylinderGeometry(r,r,len,n,1,true); c.rotateZ(Math.PI/2); c.translate(x+len/2,r+.9,z); add(c,Object.assign(m.dark.clone(),{side:THREE.DoubleSide}));
  const f=[]; for(let k=0;k<n;k++){ const t=k/n*2*Math.PI; f.push([new THREE.BoxGeometry(.3,.5,1.0).rotateX(t).translate(x+.15,r+.9+(r-.25)*Math.cos(t),z+(r-.25)*Math.sin(t)),[120,124,126]]); } mesh(f);
  [x+.6,x+len-.6].forEach(cx=>{ bb(L,cx-.5,cx+.5,0,1.6,z-r*.8,z+r*.8,[222,160,38]); }); mesh(L); }

registerBuilding({ id:'fr-shipyard', name:'French Advanced Shipyard', role:'Builds submarines and capital ships · 5 × 5 tiles', dist:128, ty:17, seed:47,
// in the game the hammerhead crane works over the slip: its trolley runs out along the jib toward the tip carrying the
// hook and spreader and back over the boat, while the whole jib slews a few degrees and back.
anim:{ frames:16, fps:5, run(root,t){ const a=2*Math.PI*t; root.getObjectByName('trolley').position.z+=5.6*(1-Math.cos(a))/2; root.getObjectByName('jib').rotation.y=.1*Math.sin(a); } },

build(H){
  const {m,mesh,bb,shade,pick,drum,tufts,BLU,RED,face}=H;
  hall(H); annex(H); backShop(H); slipway(H);
  const g=subGroup(H); submarine(H,{group:g});
  crane(H);
  // inside the bay: a work platform tower each side of the boat
  { const L=[],G=[176,182,186]; [SUBZ-5.6,SUBZ+5.6].forEach(z=>{ for(let x=IX+1.2;x<HX1-1.5;x+=3){ [z-.6,z+.6].forEach(zz=>bb(L,x-.07,x+.07,PL,PL+12,zz-.07,zz+.07,G)); } for(let y=PL+2.4;y<PL+12;y+=2.4) bb(L,IX+1,HX1-1.4,y-.12,y,z-.7,z+.7,shade([196,150,92],.2)); }); mesh(L); }
  // yard: two hull rings for the next boat, gas bottles, drums
  hullRing(H,6.4,9.2,4.0,{q:PRIM,r:3.4}); hullRing(H,11.2,9.2,3.4,{q:TILE,r:3.4});
  H.cont(19.4,0,11.0,[70,96,84],0); H.cont(19.4,2.75,11.1,[176,66,40],0);
  { const P=[]; drum(P,21.6,8.4,BLU); drum(P,22.2,9.6,RED); drum(P,20.8,9.8,BLU); for(let i=0;i<6;i++) H.c8(P,8.4+i*.5,0,-19.8,.22,1.6,i%2?[60,110,72]:[200,200,196]); mesh(P); }
  tufts([[-22.8,12.4],[22.6,6.4],[22.8,-21],[5.4,13.2]]);
},

// 1: plinth and slipway poured, crane foundation and first tower section, hull rings delivered
build1(H){
  const {m,block,mesh,bb,shade,pick,siteboard,steelframe,lattice,PRIMER,YEL,face,skin,CONC}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); fr(H).wall(face('z',HZ1),HX0+.1,HX1-.1,.05,PL,'refend',{h:.74,len:2.2}); fr(H).wall(face('x',HX1),HZ0+.1,HZ1-.1,.05,PL,'refend',{h:.74,len:2.2});
  steelframe(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,HE,{nx:5,nz:4,floors:3,upto:.06,brace:0}); { const L=[]; for(let x=HX0+1;x<HX1-1;x+=6.4) for(let z=HZ0+1;z<HZ1-1;z+=6.6) bb(L,x-.06,x+.06,PL,PL+1.4,z-.06,z+.06,[132,80,56]); mesh(L); }
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:5,nz:2,floors:2,upto:.3});
  slipway(H,{ways:0,cradles:0});
  { const L=[]; titan(H,L,6); for(let i=0;i<6;i++) bb(L,14,21,.1+(i>>1)*.4,.42+(i>>1)*.4,8.6+(i%2)*.8,9.2+(i%2)*.8,shade(PRIMER[0],.3)); mesh(L); }
  hullRing(H,13.2,13.6,4.4,{q:PRIM});
  siteboard(22.4,8.6,0);
},

// 2: the hall's portal frames stand full height with the plinth panels on, the annex framed, the crane tower up, the first boat rings inside
build2(H){
  const {m,block,face,skin,CONC,mesh,bb,shade,pick,siteboard,steelframe,scaffold}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); fr(H).wall(face('z',HZ1),HX0+.1,HX1-.1,.05,PL,'refend',{h:.74,len:2.2}); fr(H).wall(face('x',HX1),HZ0+.1,HZ1-.1,.05,PL,'refend',{h:.74,len:2.2});
  { const L=[],X=[HX0+.4,-16.6,-10.2,-3.8,2.6,HX1-.4],c=()=>shade(pick(H.PRIMER),.2); X.forEach(x=>{ [HZ0+.4,MZ0,MZ1,HZ1-.4].forEach(z=>bb(L,x-.3,x+.3,PL,HE,z-.3,z+.3,c())); bb(L,x-.25,x+.25,HE-1.2,HE,HZ0+.4,HZ1-.4,c()); }); [HZ0+.4,HZ1-.4].forEach(z=>{ [PL+8,PL+16,HE-.6].forEach(y=>bb(L,HX0+.4,HX1-.4,y-.3,y,z-.2,z+.2,c())); }); [PL+8,PL+16].forEach(y=>bb(L,HX1-.6,HX1-.2,y-.3,y,HZ0,HZ1,c()));
    for(let i=0;i<X.length-1;i++){ L.push([H.bg([X[i],PL+.3,HZ1-.4],[X[i+1],HE-1.2,HZ1-.4],.12,.12,4),c()]); } mesh(L); }
  scaffold(face('z',HZ1),HX0+.4,-6,10); block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:5,nz:2,floors:2}); { const C=fr(H); block(AX0+.1,AX0+PE1*3-.1,AZ1-.5,AZ1-.02,.4,AE/2-.05,m.black); annexWalls(H,C,{x1:AX0+PE1*3,rows:2}); C.roofframe({...HRF(C),wood:0,step:3.2}); fan(H,C,{glass:0,q:H.PRIMER}); }
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-14,PL+1.5+SR,SUBZ); submarine(H,{group:g,x0:-6,x1:6,sail:0,rings:[-3,0,3],cols:PRIM}); { const L=[]; [-17,-14.2,-11.4].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-2.8,SUBZ+2.8,[222,160,38])); mesh(L); }
  crane(H,{jib:0});
  siteboard(22.4,8.6,0);
},

// 3: hall clad except the door end, roof half on; annex closed; crane complete; the boat joined but sail and tiles unfinished, still inside
build3(H){
  const {m,block,face,skin,CONC,glaze,mesh,bb,shade,pick,siteboard,steelframe,scaffold,posts,trim,flat,unit}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  hall(H,{roofDone:0,doorWall:0,lantern:0});
  // door end still open framing; half the roof on
  { const L=[],c=()=>shade(pick(H.PRIMER),.2); [HZ0+.4,DZ0-1.4,DZ1+1.4,HZ1-.4].forEach(z=>bb(L,HX1-.5,HX1+.1,PL,HE,z-.3,z+.3,c())); [PL+8,PL+16,DH+1].forEach(y=>bb(L,HX1-.5,HX1+.1,y-.3,y,HZ0,HZ1,c())); for(let x=-5.6;x<HX1;x+=3.2) bb(L,x-.2,x+.2,HE-.6,HE,HZ0,HZ1,c()); mesh(L); }
  { const C=fr(H); C.seamroof({...HRF(C),x1:-7}); crown(H,HX0+1.6,-8.4); C.roofframe({...HRF(C),x0:-6.4,wood:0,step:2.6}); fan(H,C,{glass:0,q:H.PRIMER}); }
  scaffold(face('x',HX1),DZ1+1.6,HZ1-.4,HE-2); annex(H,{done:0}); scaffold(face('z',AZ1),-6,AX1,AE-1);
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-12,PL+1.5+SR,SUBZ); submarine(H,{group:g,x0:-10,x1:SB[3],sail:0,tiles:(a)=>a<4,rings:[-1,4]}); { const L=[]; [-16,-12.4,-8.8].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-2.8,SUBZ+2.8,[222,160,38])); mesh(L); }
  crane(H,{hook:0});
  siteboard(22.4,8.6,0);
},

// 1: just hit: the hall roof gone and walls torn, the boat burnt with its sail standing, the crane jib down across the slip
destroyed1(H){
  const BLUEBURN=[[122,126,126],[100,104,104],[74,74,74],[54,52,50],[64,60,56],[144,148,148]], C=fr(H), {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,lattice}=H;
  scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab);
  steelframe(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,HE,{nx:5,nz:4,floors:3,upto:.62,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(face('z',HZ1),HX0,HX1,s=>HE*.6-Math.abs(s+8)*.5,{w:1.3,cols:BLUEBURN}); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?PL+(s>DZ1-3?6:0):HE*.7-Math.abs(s-HZ0)*.3,{w:1.3,cols:BLUEBURN}); broken(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>HE*.75,{w:1.3,cols:BLUEBURN}); broken(flipF(face('z',HZ0+.6)),HX0,HX1,s=>HE*.8-Math.max(0,s)*.4,{w:1.3,cols:BLUEBURN});
  C.brokenroof({...HRF(C),x1:-7,y:HE*.6,h:4.6,keep:.45,drop:4,wood:0}); C.sheetfall(-6,HX1-1,HZ0+2,HZ1-1,16,SHED,4); C.roofsign(face('z',HZ1),-9,HE*.52,'NTIER',{size:1.9,back:-.1,foot:.3,q:[58,92,78]});
  rubble(HX0+1,HX1-1,HZ0+1,HZ1-1,4.4,220,{ember:.1});
  block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); C.brokenwall(face('z',AZ1),AX0,AX1,s=>AE*.78-Math.abs(s+13)*.36,{kind:'nbrick',bands:BRK.bands,holes:[[GATE[0],GATE[1],0,5.4],...C.holes(winZ(0,4,2),...WW)]}); { const g=H.GLASS; H.GLASS=[[20,22,24],[30,32,34]]; C.fenetres(face('z',AZ1),winZ(0,4,2),...WW,{style:'seg',k:.6,warm:0}); H.GLASS=g; } C.brokenroof({x0:AX1-4.2,x1:AX1,z0:AZ1-4,z1:AZ1,y:5.4,h:3,over:.3,kind:'hip',mat:'slate',fine:.7,s:.6,band:0,keep:.5,drop:3}); C.tilefall(AX1-7,AX1-.4,AZ0+.5,AZ1-.4,40,'slate',2.4); C.brokenwall(face('x',AX1),AZ0,AZ1,s=>5+Math.sin(s)*.8,{kind:'nbrick'}); broken(flipF(face('z',AZ0+.4)),AX0,AX1,s=>AE*.7); trim(face('z',AZ1),AX0+.3,-15,AE*.45,.3); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.4,90,{ember:.1});
  slipway(H,{burnt:1});
  const g=subGroup(H); submarine(H,{group:g,x0:-8,cols:(a,t0)=>a>-2&&a<4?pick(BURNT):pick(TILE),burnt:1,tiles:(a,b,t)=>!(a>-3&&a<5&&Math.cos(t)>.2)});
  // the crane: tower stands, the jib broke off and lies across the slip
  { const L=[]; titan(H,L,CRH*.72,{q:[[150,116,52],[128,98,46],[104,82,44]],foot:[[128,124,114],[112,108,100]]}); { const w=TW2(CRH*.72),y=CRH*.72; [[1,1,3.4],[1,-1,1.6],[-1,1,2.2],[-1,-1,4]].forEach(([i,j,h])=>L.push([bg([CRX+i*w,y-.4,CRZ+j*w],[CRX+i*w*.7,y+h,CRZ+j*w*.8],.3,.24,4),[112,88,46]])); }
    const A=[CRX-1,CRH*.72,CRZ+1],B=[SX1-2.4,1.2,SZ1+1.4]; [[-1.4,0],[1.4,0],[-1.4,3],[1.4,3]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy*.8,A[2]],[B[0]+dx,B[1]+dy,B[2]],.22,.22,4),[158,120,50]])); for(let i=0;i<10;i++){ const t0=i/10,t1=(i+1)/10,p=t=>A.map((v,k)=>v+(B[k]-v)*t); const a=p(t0),b=p(t1); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-1.4,b[1]+3,b[2]],.12,.12,4),[136,104,46]],[bg([a[0]+1.4,a[1],a[2]],[b[0]+1.4,b[1]+3,b[2]],.12,.12,4),[136,104,46]]); }
    mesh(L); }
},

// 2: low heap: hall plinth with burnt stumps, the boat's broken bow on the slip, the crane jib lying across it
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,at,GEO,R,J}=H;
  scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); block(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,PL,PL+.12,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>PL+1.8+Math.sin(s*.7)*.8,{w:1.3,cols:[[122,126,126],[100,104,104],[74,74,74],[54,52,50],[64,60,56]]}); broken(face('x',HX1),HZ0,HZ1,s=>PL+1.4+Math.sin(s)*.5,{w:1.3,cols:[[122,126,126],[100,104,104],[74,74,74],[54,52,50],[64,60,56]]}); broken(flipF(face('z',HZ0+.6)),HX0,HX1,s=>PL+2.6,{w:1.3,cols:[[122,126,126],[100,104,104],[74,74,74],[54,52,50],[64,60,56]]}); broken(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>PL+2.2,{w:1.3,cols:[[122,126,126],[100,104,104],[74,74,74],[54,52,50],[64,60,56]]});
  // heap on the hall floor: burnt sheets, bent beams, a few embers
  { const L=[],Q=[]; for(let i=0;i<320;i++){ const u=R(),v=R(),x=HX0+1+(HX1-HX0-2)*u,z=HZ0+1+(HZ1-HZ0-2)*v,f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),y=PL+.1+2.6*f*(.3+R()*.7),k=R(); L.push([at(k<.7?GEO(.8+R()*1.6,.18+R()*.3,.6+R()*1.2):GEO(2+R()*2.6,.22,.22),x,y,z,J(.8),R()*3,J(.8)),k<.7?shade(pick(BURNT),.35):shade([112,70,50],.4)]); if(R()<.05) Q.push([at(GEO(.4,.12,.3),x,y+.3,z),[255,122,32]]); } mesh(L); mesh(Q,m.sign); }
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.0,120); { const C=fr(H); C.sheetfall(HX0+2,HX1-2,HZ0+2,HZ1-2,30,SHED,PL+2.4); C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.6+Math.sin(s*1.3)*.6,{kind:'nbrick'}); } slipway(H,{burnt:1,cradles:0,ways:1});
  const g=H.group(PIV[0]-3,PL+2.4,SUBZ); g.rotation.z=-ANG; g.scale.set(1,.55,1); submarine(H,{group:g,x0:2,x1:SB[3],sail:0,cols:BURNT,burnt:1,tiles:(a,b,t)=>Math.cos(t)<.6});
  { const L=[]; const A=[CRX-7,1.4,CRZ+4],B=[CRX-1,1.4,SZ1+.6]; [[-1.4,0],[1.4,0],[-1.4,2.4],[1.4,2.4]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy,A[2]],[B[0]+dx,B[1]+dy*.6,B[2]],.22,.22,4),[136,104,46]])); for(let i=0;i<9;i++){ const t=i/9,p=A.map((v,k)=>v+(B[k]-v)*t); L.push([bg([p[0]-1.4,p[1],p[2]],[p[0]+1.4,p[1]+2.2,p[2]+2.4],.12,.12,4),[124,94,42]]); } titan(H,L,5.2,{q:[[128,98,46],[104,82,44],[116,90,44]],foot:[[118,114,106],[102,98,92]]}); mesh(L); }
}});
}
