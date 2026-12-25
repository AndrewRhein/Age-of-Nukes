// Neve Tzedek house (il-home-victorian), 2 × 2 tiles: the Israeli counterpart of the Victorian House on the same plan.
// Kept: a front gable to the sun, a cross wing on +Z with a bay window, the tall corner turret with its own roof on the sunny corner, the
// verandah that wraps the front corner, the chimney, the low kitchen behind.
// Israeli: plaster painted a muted rose with white mouldings, tall round-headed windows with sage shutters, a strip of glazed tiles under the
// eaves, low roofs of deep red Marseille tiles, a wrought-iron balcony all along the verandah on slim iron columns, solar water heaters.
{
// ---------- shared by every state (metres) ----------
const AX0=-6, AX1=6, AZ0=-5, AZ1=5, PL=1.0, E=10.3, AR=4.0, OV=.75;    // main block, plinth, eaves, roof rise (ridge along x), overhang
const BX0=-5.2, BX1=1.8, BZ1=9.4, BR=2.9, BC=-1.7;                   // cross wing on +Z
const TC=[5.6,-4.9], TR=2.45, TE=15.2, TH=4.0, TN=8;                  // turret: centre, half width, wall top, roof height, sides
const PX1=8.5, PZ0=-2.4, PZ1=9.7, PY=5.15, PO=[[8.25,-2.15],[8.25,.55],[8.25,3.6],[8.25,6.6],[8.25,9.45],[5.2,9.45],[2.25,9.45]];   // verandah: edges, balcony floor, columns
const KX0=-9.2, KZ0=-3.6, KZ1=3.2, KE=4.6, KH=6.4;                    // kitchen lean-to
const CHX=-3.2, CHZ=-2.4, CHT=16.6;                                  // chimney
const F2=5.75, S1=1.75, S2=6.35, AW=1.1, AH=2.65, Y1=3.05, Y2=7.6, WW=1.05, WH=2.0;   // floors, sills and size of the arched windows, centres of the plain ones
const ROSE=[[236,178,160],[228,168,151],[242,188,170],[220,158,142]], RT=[[192,78,50],[178,68,44],[206,92,60],[164,60,40],[200,86,56]], WH1=[246,242,232], SAGE=[122,148,126], IRON=[42,58,52], GLZ=[[60,132,126],[226,186,96],[236,228,206]], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const FA=[[-.75,S1],[-.75,S2],[3.75,S2]], BD=[1.5,PY+.15], DR=1.95, WXA=[[7.2,S1],[7.2,S2]], WZA=[[-3.45,S2],[.05,S2]], ZA=[[3.9,S2]], BAY=[BC-1.7,BC+1.7,1.3,4.15];
const roofs=C=>{ const S={mat:'tile',cols:RT,cap:RT[2],gable:'render',gcols:ROSE,trim:WH1}; return { main:{...S,x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:E,h:AR,over:OV,kind:'gable',ax:'x',s:.8},
  wing:{...S,x0:BX0,x1:BX1,z0:2.2,z1:BZ1,y:E,h:BR,over:OV,kind:'gable',ax:'z',s:.8}, tent:{mat:'tile',cols:RT,cap:RT[2],trim:WH1,fine:.66,kind:'tent',x:TC[0],z:TC[1],r:TR+.3,y:TE,h:TH,n:TN,turn:0,s:.7,finial:0,band:1},
  kit:{...S,kind:'lean',A:[KX0-.4,KE,KZ0-.35],B:[KX0-.4,KE,KZ1+.35],C:[AX0,KH,KZ1+.35],D:[AX0,KH,KZ0-.35],band:0,s:.6}, bay:{...S,fine:.6,x0:BAY[0],x1:BAY[1],z0:BZ1-1,z1:BZ1+BAY[2],y:BAY[3],h:.9,over:.22,kind:'hip',ax:'x',s:.45,band:0} }; };
const ktop=x=>KE+(x-KX0+.4)*(KH-KE)/(AX0-KX0+.4)-.1;

const tools=(H,C)=>{ const {THREE,at,shade,pick,mesh,GEO,face,cy,add,m,bg,bb,block,R,PI}=H,{flip}=C, GB=C.BLOCK.map(q=>C.K(q,1.5));
  const F={x:face('x',AX1),z:face('z',AZ1),wz:face('z',BZ1),wx:face('x',BX1),b:flip(face('x',AX0)),n:flip(face('z',AZ0)),wb:flip(face('x',BX0)),k:flip(face('x',KX0)),k1:face('z',KZ1),k0:flip(face('z',KZ0)),bz:face('z',BZ1+BAY[2])};
  const bk=C.grid([-3.4,.4],[Y2]), bn=C.grid([-3.6,.2],[Y1,Y2]);
  // walls: face, ends, holes, arched windows, plain windows
  const W=[[F.x,AZ0+1.2,AZ1,[...C.archholes([...FA,BD],AW,AH),...C.archholes([[DR,PL]],1.6,3.1)],FA,[]],[F.z,BX1,AX1,C.archholes(ZA,AW,AH),ZA,[]],[F.wz,BX0,BX1,[...C.archholes(WZA,AW,AH),[BAY[0]+.1,BAY[1]-.1,PL,BAY[3]]],WZA,[]],[F.wx,AZ1,BZ1,C.archholes(WXA,AW,AH),WXA,[]],[F.b,AZ0,AZ1,[...C.holes(bk,WW,WH),[KZ0,KZ1,PL,KH-.2]],[],bk],[F.n,AX0,AX1-2,C.holes(bn,WW,WH),[],bn],[F.wb,AZ1,BZ1,C.holes([[7.2,Y1],[7.2,Y2]],WW,WH),[],[[7.2,Y1],[7.2,Y2]]]];
  const paint=(i,o={},y1=E+.1)=>{ const [f,a,b,h]=W[i]; C.wall(f,a,b,PL,y1,ROSE,{len:1.3,h:.95,v:.09,holes:h,...o}); };
  const grey=(i,h,{mt=m.black,y0=PL,...o}={})=>{ const [f,a,b,hs]=W[i]; f.bx(a+.05,b-.05,y0-.1,h-.04,-.34,-.01,mt); C.wall(f,a,b,y0,h,GB,{len:.85,h:.42,d1:.05,gap:.05,holes:hs,...o}); };
  const arches=(f,P,o={})=>C.archwins(f,P,AW,AH,{cols:ROSE,ring:[WH1,[236,230,216]],rw:.24,rd:.3,q:C.WHT,nx:2,ny:2,warm:.2,...o});
  const ang=i=>(i+.5)*2*PI/TN, side=2*TR*Math.tan(PI/TN), RO=TR/Math.cos(PI/TN);
  const onT=(i,y,P,mt)=>{ const M=new THREE.Matrix4().makeRotationY(PI/2-ang(i)).setPosition(TC[0]+Math.cos(ang(i))*TR,y,TC[1]+Math.sin(ang(i))*TR); mesh(P.map(([g,q])=>{ g=g.index?g.toNonIndexed():g; g.applyMatrix4(M); return [g,q]; }),mt); };
  const ring=(y0,y1,{h=.9,cols=ROSE,d=.13,top,v=.1}={})=>{ const n=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/n; for(let i=0;i<TN;i++){ const P=[]; for(let j=0;j<n;j++){ if(top&&y0+j*e>top(i)) break; [-1,1].forEach(k=>P.push([at(GEO(side/2+.02,e-.025,d),k*side/4,(j+.5)*e,d/2),shade(pick(cols),v)])); } if(P.length) onT(i,y0,P); } };
  const hoop=(y,h,d,q)=>{ for(let i=0;i<TN;i++) onT(i,y,[[at(GEO(side+d*.85,h,d),0,h/2,d/2),shade(q,.05)]]); };
  const posts=(y0,y1,q=WH1)=>{ const L=[]; for(let i=0;i<TN;i++){ const a=i*2*PI/TN; for(let y=y0;y<y1-.1;y+=1.6) L.push([at(GEO(.3,Math.min(1.6,y1-y)-.02,.34),TC[0]+Math.cos(a)*(RO+.04),y+Math.min(1.6,y1-y)/2,TC[1]+Math.sin(a)*(RO+.04),0,-a,0),shade(q,.06)]); } mesh(L); };
  // window on a side of the turret: arched head made of steps, white frame, sage shutters
  const tw=(i,y,h=2.1,{w=.86,glass=1,shut=1,q=WH1}={})=>{ const P=[],G=[]; P.push([at(GEO(w,h,.1),0,h/2,.12),[8,8,8]]); if(glass) for(const a of [-1,1]) for(const b of [0,1,2]) G.push([at(GEO(w/2-.07,h/3-.07,.06),a*w/4,h*(b+.5)/3,.19),shade(pick(R()<.15?H.WARM:H.GLASS),.4)]); [-1,1].forEach(o=>P.push([at(GEO(.14,h,.3),o*(w/2+.07),h/2,.15),shade(q,.05)])); P.push([at(GEO(w+.5,.17,.42),0,-.08,.21),shade(q,.05)]); for(let k=0;k<5;k++){ const a=PI*(k+.5)/5; P.push([at(GEO(.36,.22,.32),Math.cos(a)*(w/2+.08),h+Math.sin(a)*.3,.16,0,0,a+PI/2),shade(q,.05)]); } P.push([at(GEO(w-.1,.26,.2),0,h+.12,.1),shade(q,.05)]); if(shut&&side>1.9) [-1,1].forEach(o=>P.push([at(GEO(.34,h,.12),o*(w/2+.33),h/2,.2),shade(SAGE,.12)])); onT(i,y,P); if(G.length) onT(i,y,G,m.pane); };
  const core=(y1,mt=m.black)=>add(cy(RO-.03,RO-.03,y1,TN).applyMatrix4(new THREE.Matrix4().makeRotationY(PI/2)),mt,TC[0],y1/2,TC[1]);
  const foot=(burnt=0)=>{ const o={cols:burnt?C.soot(C.JER):C.JERP,k:.55,h:PL/2,rough:.05}; W.forEach(([f,a,b],i)=>C.wall(f,a,b,0,PL,'base',{...o,holes:i===4?[[KZ0,KZ1,0,PL]]:[]})); ring(0,PL,{h:.5,cols:o.cols,d:.24}); [[F.k,KZ0,KZ1],[F.k1,KX0,AX0],[F.k0,KX0,AX0],[F.bz,BAY[0],BAY[1]],[face('x',BAY[1]),BZ1,BZ1+BAY[2]],[flip(face('x',BAY[0])),BZ1,BZ1+BAY[2]]].forEach(([f,a,b])=>C.wall(f,a,b,0,PL,'base',o)); };
  const floor=mt=>{ block(AX0+.1,AX1-.1,AZ0+.1,AZ1-.1,0,PL-.08,mt); block(BX0+.1,BX1-.1,AZ1-.1,BZ1-.1,0,PL-.08,mt); block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,PL-.08,mt); block(BAY[0]+.1,BAY[1]-.1,BZ1-.1,BZ1+BAY[2]-.1,0,PL-.08,mt); core(PL-.05,mt); };
  // verandah floor: stone edge, patterned cement tiles, three steps to the street
  const deck=(burnt=0)=>{ const L=[],o={cols:burnt?C.soot(C.JER):C.JERP,k:.55,h:(PL-.14)/2,rough:.05},mt=burnt?m.dark:m.slab; block(AX1,PX1-.03,PZ0,AZ1,0,PL-.14,mt); block(BX1,PX1-.03,AZ1,PZ1-.03,0,PL-.14,mt); C.wall(face('x',PX1-.05),PZ0,PZ1,0,PL-.14,'base',o); C.wall(face('z',PZ1-.05),BX1,PX1,0,PL-.14,'base',o); C.wall(flip(face('z',PZ0+.05)),AX1,PX1,0,PL-.14,'base',o); const cs=burnt?C.soot(C.JERP):[[232,222,200],[196,120,98],[222,210,186],[186,110,90]]; let n=0; for(let z=PZ0-.04;z<PZ1-.1;z+=.76){ let k=n++; for(let x=z<AZ1-.3?AX1:BX1;x<PX1-.05;x+=.76){ bb(L,x+.01,Math.min(PX1+.12,x+.76)-.01,PL-.14,PL,z+.01,Math.min(PZ1+.1,z+.76)-.01,shade(cs[(k+Math.round(x/.76))%2+(R()<.5?2:0)],.08)); } } mesh(L); H.stairs(face('x',PX1+.05),DR-1.2,DR+1.2,0,3,(PL-.02)/3,.36,(burnt?C.soot(C.JERP):C.JERP)[0]); };
  // slim iron columns with brackets, balcony slab, iron rail
  const cols=(list=PO,q=IRON,y1=PY-.2)=>{ const L=[]; list.forEach(([x,z])=>{ L.push([at(cy(.085,.1,y1-PL,9),x,(y1+PL)/2,z),shade(q,.08)],[at(cy(.17,.19,.45,9),x,PL+.2,z),shade(q,.08)],[at(cy(.2,.1,.2,9),x,y1-.55,z),shade(q,.08)]); const ex=x>8,ez=z>9; [[0,1,ex],[0,-1,ex],[1,0,ez],[-1,0,ez]].forEach(([i,j,on])=>{ const X=x+i*.75,Z=z+j*.75; if(!on||X>PX1||Z>PZ1||Z<PZ0||X<BX1) return; for(let k=0;k<3;k++){ const p=t=>[x+i*.75*(1-Math.cos(t)),y1-.72+Math.sin(t)*.7,z+j*.75*(1-Math.cos(t))]; L.push([bg(p(k*PI/6),p((k+1)*PI/6),.05,.05,4),shade(q,.08)]); } }); }); mesh(L); };
  const slab=(pal=C.WHITEB)=>{ const L=[],q=()=>shade(pick(pal),.06),z1=PZ1+.1,x1=PX1+.1; for(let z=PZ0-.05;z<AZ1-.2;z+=1.24) for(let i=0;i<2;i++) bb(L,AX1+i*1.31,AX1+i*1.31+1.29,PY-.2,PY,z+.01,z+1.23,q()); for(let x=BX1;x<x1-.3;x+=1.35) for(let i=0;i<4;i++) bb(L,x+.01,Math.min(x1,x+1.34),PY-.2,PY,AZ1+(z1-AZ1)*i/4+.01,AZ1+(z1-AZ1)*(i+1)/4-.01,q()); for(let k=0;k<8;k++) bb(L,x1-.04,x1+.1,PY-.32,PY+.04,PZ0-.1+k*(z1-PZ0+.1)/8+.01,PZ0-.1+(k+1)*(z1-PZ0+.1)/8-.01,q()); for(let k=0;k<4;k++) bb(L,BX1+k*(x1-BX1)/4+.01,BX1+(k+1)*(x1-BX1)/4-.01,PY-.32,PY+.04,z1-.04,z1+.1,q()); mesh(L); };
  const rail=(a=[PZ0,PZ1],b=[BX1,PX1],q=IRON)=>{ if(a) C.ironrail(face('x',PX1),a[0],a[1],PY+.02,{h:1.0,step:.27,q}); if(b) C.ironrail(face('z',PZ1),b[0],b[1],PY+.02,{h:1.0,step:.27,q}); };
  const chim=(y0,y1,o={})=>C.chimney(CHX,CHZ,y0,y1,{w:1.3,d:1.0,cols:C.WHITEB,...o});
  // white mouldings: corner pilasters, floor band, cornice with a strip of glazed tiles
  const mould=(q=WH1,o={})=>{ [[F.x,AZ0+2.2,AZ1,1],[F.z,BX1,AX1,0],[F.wz,BX0,BX1,1],[F.wx,AZ1,BZ1,1],[F.b,AZ0,AZ1,0],[F.n,AX0,AX1-2.4,0],[F.wb,AZ1,BZ1,0]].forEach(([f,a,b,see])=>{ C.stringcourse(f,a,b,F2-.05,{h:.3,d:.28,q}); C.stringcourse(f,a,b,PL+.06,{h:.2,d:.26,q}); C.stringcourse(f,a,b,E-.95,{h:.14,d:.24,q}); C.stringcourse(f,a,b,E-.12,{h:.34,d:.42,q}); const L=[]; if(see||f===F.z) for(let s=a+.05;s<b-.25;s+=.3) f.bb(L,s+.02,s+.28,E-.84,E-.33,.05,.2,shade(GLZ[Math.round(s/.3)%2===0?0:Math.round(s/.3)%4===1?1:2],.12)); if(L.length) mesh(L); }); if(o.pil!==0){ C.pilasters(F.x,[AZ1-.4],PL+.15,E-1.0,{w:.7,d:.3,q}); C.pilasters(F.wz,[BX0+.4,BX1-.4],PL+.15,E-1.0,{w:.7,d:.3,q}); C.pilasters(F.wx,[BZ1-.4],PL+.15,E-1.0,{w:.7,d:.3,q}); } };
  return {F,W,GB,bk,bn,paint,grey,arches,ring,hoop,posts,tw,core,foot,floor,deck,cols,slab,rail,chim,mould,side,RO,ang}; };

registerBuilding({ id:'il-home-victorian', name:'Neve Tzedek House', role:'Rose plaster house with white mouldings, an iron balcony, a corner turret and red tiles · 2 × 2 tiles', dist:54, ty:7.6, seed:92,

build(H){
  const {m,face,block,bb,mesh,shade,pick,at,cy,THREE}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], Q=[], LT=[255,222,150], sh=(P)=>P.map(([s,y])=>[s,y+(AH-.55)/2]);
  T.floor(m.slab); T.foot(); block(AX0+.1,AX1-.03,AZ0+.1,AZ1-.03,0,E+.1,m.black); block(BX0+.1,BX1-.03,2,BZ1-.03,0,E+.1,m.black); block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,KE,m.black);
  // ---------- rose plaster, round-headed windows with sage shutters, white mouldings ----------
  T.W.forEach((w,i)=>{ T.paint(i); if(w[4].length){ T.arches(w[0],w[4]); C.shutters(w[0],sh(w[4]),AW,AH-.55,SAGE,{t:.28}); } if(w[5].length) C.windows(w[0],w[5],WW,WH,{style:'stone',k:.7,q:WH1,shut:SAGE,nx:2,ny:2}); }); T.mould();
  C.archwins(F.x,[[DR,PL]],1.6,3.1,{cols:ROSE,ring:[WH1],rw:.3,rd:.34,nx:3,ny:1,warm:.5,sill:0}); F.x.bx(DR-.78,DR+.78,PL,PL+2.25,.06,.13,m.black); for(let k=0;k<4;k++) F.x.bb(L,DR-.77+k*.385+.01,DR-.77+(k+1)*.385-.01,PL+.02,PL+2.22,.12,.22,shade([92,60,44],.12)); F.x.bb(L,DR-.8,DR+.8,PL+2.22,PL+2.34,.1,.26,WH1); T.arches(F.x,[BD],{warm:.5,ny:3,sill:0});
  // ---------- low red roofs with round gable windows, chimney, water heaters ----------
  C.seamroof(RF.main); C.seamroof(RF.wing); C.portholes(F.x,[[0,E+1.5]],1.25,{q:WH1,warm:.6}); C.portholes(F.wz,[[BC,E+1.15]],1.0,{q:WH1}); T.chim(E+1,CHT); { const sl=AR/(AZ1+OV),z=2.7; C.solar(3.95,z,E+(AZ1+OV-z-.95)*sl+.2,{n:2,ax:'x',k:1.05,step:1.95}); }
  // ---------- turret: eight sides, three floors of windows, low tiled roof ----------
  T.core(TE); T.ring(PL,TE); T.posts(PL,TE-.4); [[F2-.2,.3,.26],[E-.3,.36,.32],[TE-.42,.42,.42],[PL,.2,.24]].forEach(([y,h,d])=>T.hoop(y,h,d,WH1)); [7,0,6,1].forEach(i=>{ T.tw(i,1.9); T.tw(i,6.45); T.tw(i,11.3,2.2); }); [5,4,2].forEach(i=>{ T.tw(i,11.3,2.2); if(i===5) T.tw(i,6.45); }); C.seamroof(RF.tent); mesh([[at(cy(.16,.34,.5,8),TC[0],TE+TH+.1,TC[1]),WH1],[at(new THREE.SphereGeometry(.3,10,8),TC[0],TE+TH+.55,TC[1]),WH1],[at(new THREE.ConeGeometry(.09,1.2,6),TC[0],TE+TH+1.35,TC[1]),IRON]]);
  // ---------- bay window under its own small roof ----------
  { const f=F.bz,[a,b,d,h]=BAY,s1=face('x',b),s0=C.flip(face('x',a)); block(a+.03,b-.03,BZ1-.1,BZ1+d-.03,0,h,m.black); [[f,a,b,[[BC-.78,1.75],[BC+.78,1.75]]],[s1,BZ1,BZ1+d,[]],[s0,BZ1,BZ1+d,[]]].forEach(([g,p,q,P])=>{ C.wall(g,p,q,PL,h,ROSE,{len:.9,h:.8,v:.09,holes:C.archholes(P,1.0,2.0)}); if(P.length) C.archwins(g,P,1.0,2.0,{cols:ROSE,ring:[WH1],rw:.22,rd:.26,q:C.WHT,nx:2,ny:2,warm:.4,key:0}); C.stringcourse(g,p-.05,q+.05,h-.12,{h:.26,d:.26,q:WH1}); }); C.seamroof(RF.bay); }
  // ---------- verandah with the iron balcony over it ----------
  T.deck(); T.cols(); T.slab(); T.rail(); [-1.1,1.1].forEach(e=>F.x.bb(Q,DR+e-.12,DR+e+.12,PL+2.0,PL+2.4,.2,.42,LT)); { const G=[]; [[7.75,-1.6],[7.7,8.9],[2.6,8.95]].forEach(([x,z],i)=>{ bb(L,x-.32,x+.32,PY,PY+.45,z-.32,z+.32,shade([204,116,80],.08)); H.bush(G,x,PY+.4,z,.6,.7,.6,6); }); mesh(G,m.leaf); }
  // ---------- kitchen ----------
  { const w=[[-1.8,2.6],[1.4,2.6]]; C.wall(F.k,KZ0,KZ1,PL,KE,ROSE,{len:1.3,h:.95,v:.09,holes:C.holes(w,.95,1.5)}); C.windows(F.k,w,.95,1.5,{style:'stone',k:.6,q:WH1,shut:SAGE}); [F.k1,F.k0].forEach(f=>C.wall(f,KX0,AX0,PL,KH,ROSE,{len:.8,h:.95,v:.09,top:ktop})); C.seamroof(RF.kit); }
  C.downpipe(F.wx,[AZ1+.35],PY+.2,E-.5,{r:.07,d:.3,q:WH1}); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot of house, turret and verandah, cast floor, first blocks, blocks and tiles on site
build1(H){
  const {m,bb,shade,pick,mesh,siteboard,at,cy}=H, C=IL(H), T=tools(H,C), L=[], o={mt:m.slab};
  T.floor(m.slab); T.foot(); C.paving(L,{x0:AX0+.1,x1:AX1-.1,z0:AZ0+.1,z1:AZ1-.1},PL-.1,PL+.04,{t:1.7,cols:C.BETON}); C.paving(L,{x0:BX0+.1,x1:BX1-.1,z0:AZ1-.1,z1:BZ1-.1},PL-.1,PL+.04,{t:1.7,cols:C.BETON}); T.grey(4,PL+1.7,o); T.grey(5,PL+1.7,o); T.grey(6,PL+1.7,o); T.grey(2,PL+.85,o); T.grey(0,PL+.45,o); T.grey(3,PL+.45,o); T.ring(PL,PL+1.7,{h:.42,cols:T.GB,d:.05}); T.core(PL+1.6,m.slab); T.deck(); PO.forEach(([x,z])=>bb(L,x-.18,x+.18,PL-.05,PL+.25,z-.18,z+.18,shade(C.BETON[1],.1)));
  for(let k=0;k<4;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,3.2+i*.95,4.1+i*.95,PL+k*.42,PL+.38+k*.42,6.2+j*.95,7.1+j*.95,shade(pick(T.GB),.1)); for(let k=0;k<4;k++) for(let i=0;i<9;i++) bb(L,6.6+(k%2)*.1,7.4+(k%2)*.1,PL+k*.4,PL+.36+k*.4,4.0+i*.16,4.12+i*.16,shade(pick(RT),.2)); for(let k=0;k<2;k++) for(let i=0;i<8;i++) bb(L,-3+i*.2,-2.92+i*.2,PL+.04+k*.14,PL+.14+k*.14,-3.4,3.4,shade(C.REBAR,.3)); mesh(L); siteboard(7.6,-1.2,PL-.02);
},

// 2: block walls to the first floor with their arches, concrete posts above, bare rafters over both gables, turret shaft climbing in its scaffold, iron columns up
build2(H){
  const {m,bb,shade,pick,mesh,face,siteboard,scaffold}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F}=T, L=[], c=()=>shade(pick(C.BETON),.1), w=()=>shade(pick(C.WOOD),.2);
  T.floor(m.slab); T.foot(); [0,1,2,3,4,5,6].forEach(i=>T.grey(i,F2-.35)); C.archwins(F.x,[[DR,PL]],1.6,3.1,{cols:T.GB,ring:[WH1],rw:.3,rd:.3,glass:0,sill:0}); T.arches(F.x,[FA[0]],{glass:0,cols:T.GB}); T.arches(F.wx,[WXA[0]],{glass:0,cols:T.GB}); C.paving(L,{x0:AX0,x1:AX1,z0:AZ0,z1:AZ1},F2-.35,F2,{g:.08,t:2,cols:C.BETON}); C.paving(L,{x0:BX0,x1:BX1,z0:AZ1,z1:BZ1},F2-.35,F2,{g:.08,t:2,cols:C.BETON}); [4,5].forEach(i=>T.grey(i,F2+2.4,{y0:F2}));
  for(const [x,z] of [[AX0+.2,AZ0+.2],[-2,AZ0+.2],[2,AZ0+.2],[AX0+.2,0],[AX0+.2,AZ1-.2],[AX1-.2,0],[AX1-.2,AZ1-.2],[BX1-.2,AZ1-.2],[BX0+.2,BZ1-.2],[BX1-.2,BZ1-.2],[BC,BZ1-.2]]) bb(L,x-.18,x+.18,F2,E-.3,z-.18,z+.18,c()); [[AX0,AX1,AZ0,AZ0+.36],[AX0,AX1,AZ1-.36,AZ1],[AX0,AX0+.36,AZ0,AZ1],[AX1-.36,AX1,AZ0,AZ1],[BX0,BX1,BZ1-.36,BZ1],[BX0,BX0+.36,AZ1,BZ1],[BX1-.36,BX1,AZ1,BZ1]].forEach(([a,b,p,q])=>bb(L,a,b,E-.36,E,p,q,c())); C.roofframe({...RF.main,step:1.25}); C.roofframe({...RF.wing,step:1.2});
  T.core(9.0); T.ring(PL,9.0,{h:.42,cols:T.GB,d:.06}); for(let i=0;i<TN;i++){ const a=i*2*Math.PI/TN; bb(L,TC[0]+Math.cos(a)*(TR-.1)-.14,TC[0]+Math.cos(a)*(TR-.1)+.14,8.9,TE-3,TC[1]+Math.sin(a)*(TR-.1)-.14,TC[1]+Math.sin(a)*(TR-.1)+.14,c()); } T.hoop(TE-3.4,.4,.05,C.BETON[0]); T.chim(PL,13.4,{burnt:2,cols:C.BLOCK});
  T.deck(); T.cols(PO,IRON); for(const z of [PZ0+.2,2.2,5.2,PZ1-.2]) bb(L,z<AZ1?AX1:BX1,PX1,PY-.2,PY-.02,z-.12,z+.12,w()); bb(L,PX1-.35,PX1-.1,PY-.2,PY-.02,PZ0,PZ1,w()); for(let z=PZ0+.4;z<2.5;z+=.6) bb(L,AX1,PX1,PY-.02,PY+.06,z-.27,z+.27,w()); C.roofframe({...RF.kit,step:1.1}); [KZ0+.15,KZ1-.15].forEach(z=>bb(L,KX0+.05,KX0+.4,PL-.1,KE,z-.17,z+.17,c())); mesh(L); scaffold(F.wz,BX0+.2,BX1-.2,E-1,-.9+.1); siteboard(7.6,7.4,PL-.02);
},

// 3: rose plaster on the wing and the lower front, blocks bare above, tiles half laid, turret walled but unroofed, balcony slab without its rail
build3(H){
  const {m,bb,block,shade,pick,mesh,face,siteboard,scaffold}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[];
  T.floor(m.slab); T.foot(); block(AX0+.1,AX1-.03,AZ0+.1,AZ1-.03,0,E,m.black); block(BX0+.1,BX1-.03,2,BZ1-.03,0,E,m.black); block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,KE,m.black); [1,2,3,5,6].forEach(i=>T.paint(i)); T.grey(4,E); T.paint(0,{},F2); T.grey(0,E,{y0:F2}); W.forEach(w=>{ if(w[4].length) T.arches(w[0],w[4],{glass:0}); }); C.archwins(F.x,[[DR,PL]],1.6,3.1,{cols:ROSE,ring:[WH1],rw:.3,rd:.34,glass:0,sill:0}); [F.x,F.wx,F.wz].forEach((f,i)=>C.stringcourse(f,[AZ0+2.2,AZ1,BX0][i],[AZ1,BZ1,BX1][i],F2-.05,{h:.3,d:.28,q:WH1}));
  { const g=s=>E+AR*(1-Math.abs(s)/(AZ1+OV))-.35,h=s=>E+BR*(1-Math.abs(s-BC)/(3.5+OV))-.35; [F.x,F.b].forEach(f=>C.wall(f,AZ0,AZ1,E,E+AR,T.GB,{len:.8,h:.42,d1:.05,top:g,holes:[[-.7,.7,E+.8,E+2.2]]})); C.wall(F.wz,BX0,BX1,E,E+BR,ROSE,{len:.7,h:.5,top:h}); } C.roofframe({...RF.main,step:1.25,part:.5}); C.roofframe({...RF.wing,step:1.2,part:.45}); T.chim(E-.4,CHT-1);
  T.core(TE-.3); T.ring(PL,E,{}); T.ring(E,TE-.3,{h:.42,cols:T.GB,d:.06}); T.hoop(E-.3,.36,.32,WH1); [7,0,6,1].forEach(i=>{ [1.9,6.45].forEach(y=>T.tw(i,y,2.1,{glass:0,shut:0})); T.tw(i,11.3,2.2,{glass:0,shut:0,q:C.BETON[0]}); }); C.roofframe({...RF.tent,step:.9}); block(BAY[0]+.03,BAY[1]-.03,BZ1-.1,BZ1+BAY[2]-.03,0,BAY[3],m.black); [[F.bz,BAY[0],BAY[1]],[face('x',BAY[1]),BZ1,BZ1+BAY[2]]].forEach(([f,a,b],i)=>C.wall(f,a,b,PL,BAY[3],T.GB,{len:.8,h:.42,d1:.05,holes:i?[]:C.archholes([[BC-.78,1.75],[BC+.78,1.75]],1.0,2.0)})); C.roofframe({...RF.bay,step:.8});
  T.deck(); T.cols(); T.slab(C.BETON); C.wall(F.k,KZ0,KZ1,PL,KE,T.GB,{len:.85,h:.42,d1:.05}); [F.k1,F.k0].forEach(f=>C.wall(f,KX0,AX0,PL,KH,T.GB,{len:.85,h:.42,d1:.05,top:ktop})); C.roofframe({...RF.kit,step:1.1,part:.5}); for(let k=0;k<4;k++) bb(L,3.0,4.4,PY+k*.12,PY+.1+k*.12,6.2,8.4,shade(IRON,.15)); mesh(L); scaffold(F.wz,BX0+.2,BX1-.2,E-1,-.8); siteboard(7.6,7.4,PL-.02);
},

// burnt out: sooty rose plaster with white mouldings, roofs down to charred rafters, turret open and split, half the iron balcony hanging
destroyed1(H){
  const {m,bb,bg,block,mesh,shade,pick,rubble,scorch,at,GEO,J}=H, C=IL(H), RF=roofs(C), T=tools(H,C), {F,W}=T, L=[], WS=[172,164,150], RS=C.soot(ROSE), o={kind:ROSE,rough:.8,keep:.8,y0:PL}, HEAP={cols:[...RS,...C.soot(RT),...C.soot(C.BETON),[60,48,40]]};
  scorch(KX0,PX1+.9,AZ0-2,BZ1+.9); T.foot(1); T.floor(m.dark); const tp=[s=>9.8-Math.abs(s-.5)*.35,s=>7.4,s=>9.4-Math.abs(s-BC)*.35,s=>s<7?8.8:7.4,s=>8.6+Math.sin(s)*.6,s=>9.4,s=>8]; W.forEach(([f,a,b,h],i)=>C.brokenwall(f,a,b,tp[i],{...o,holes:h}));
  W.forEach(([f,,,,P],i)=>{ if(P.length&&i!==1) C.archwins(f,i===0?P.slice(0,2):P,AW,AH,{cols:RS,ring:[WS,[150,142,128]],rw:.24,rd:.3,glass:0}); }); C.archwins(F.x,[[DR,PL]],1.6,3.1,{cols:RS,ring:[WS],rw:.3,rd:.34,glass:0,sill:0}); C.shutters(F.x,[[-.75,S1+1.05]],AW,AH-.55,[84,102,88],{t:.28}); [[F.x,AZ0+2.2,AZ1],[F.wz,BX0,BX1],[F.wx,AZ1,BZ1]].forEach(([f,a,b])=>C.stringcourse(f,a,b,F2-.05,{h:.3,d:.28,q:WS}));
  C.brokenroof({...RF.main,y:E-1.1,keep:.46,drop:7}); C.brokenroof({...RF.wing,y:E-1.2,keep:.5,drop:6}); C.solar(3.6,3.4,E-.5,{n:1,ax:'x',k:1.05,burnt:1}); T.chim(PL-.1,CHT-.6,{burnt:1});
  // turret: burnt out, highest at the back, posts and hoops still holding
  { const top=i=>[9.2,10.4,12.0,13.6,14.2,13.4,11.6,9.8][i]; T.ring(PL,TE,{cols:RS,top,v:.2}); T.core(8.6,m.dark); T.hoop(F2-.2,.3,.26,WS); [7,0,6,1].forEach(i=>{ T.tw(i,1.9,2.1,{glass:0,shut:0,q:WS}); T.tw(i,6.45,2.1,{glass:0,shut:i===0?1:0,q:WS}); }); for(let i=2;i<7;i++){ const a=i*2*Math.PI/TN; L.push([bg([TC[0]+Math.cos(a)*(TR-.2),7,TC[1]+Math.sin(a)*(TR-.2)],[TC[0]+Math.cos(a)*(TR-.6),TE-.4-(i%3),TC[1]+Math.sin(a)*(TR-.6)],.11,.1,4),shade(pick(CHAR),.2)]); } T.hoop(12.1,.01,.01,WS); }
  C.brokenwall(F.bz,BAY[0],BAY[1],s=>3.6,{...o,holes:C.archholes([[BC-.78,1.75],[BC+.78,1.75]],1.0,2.0)}); C.brokenwall(H.face('x',BAY[1]),BZ1,BZ1+BAY[2],s=>3.2,o); C.brokenroof({...RF.bay,y:BAY[3]-.3,keep:.6,drop:1});
  // balcony: standing at the far end, broken off and leaning at the corner
  T.deck(1); T.cols(PO.slice(0,3),[58,60,56]); T.cols([PO[5]],[58,60,56],3.6); const SW=C.soot(C.WHITEB); for(let z=PZ0-.05;z<3.4;z+=1.24) for(let i=0;i<2;i++) bb(L,AX1+i*1.31,AX1+i*1.31+1.29,PY-.2,PY,z+.01,z+1.23,shade(pick(SW),.14)); T.rail([PZ0,2.6],null,[56,58,54]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) if(i+j<6) L.push([at(GEO(1.3,.2,1.2),4.2+i*1.15,3.6-i*.62-j*.15,5.6+j*1.24,.1,J(.1),-.5),shade(pick(SW),.14)]); for(let k=0;k<9;k++) L.push([bg([7.6,1.4,4.2+k*.32],[8.3+J(.2),1.1+J(.2),4.2+k*.34],.035,.035,4),[52,52,48]]); L.push([bg([8.3,1.1,4.2],[8.3,1.15,7.0],.05,.05,4),[52,52,48]]);
  C.brokenwall(F.k,KZ0,KZ1,s=>3.6,o); C.brokenwall(F.k1,KX0,AX0,s=>4,o); { const B=[]; for(let s=BX0+.5;s<BC;s+=.95) F.wz.bb(B,s,s+.88,F2+.18,F2+.42,.2,.32,[1,1,1]); mesh(B.map(e=>e[0]),m.team); F.wz.bb(L,BX0+.4,BC+.3,F2+.12,F2+.48,-.1,.22,[60,54,48]); }
  mesh(L); C.tilefall(AX1+.2,PX1+.3,PZ0,3,24,'tile',.9); rubble(AX0+.5,AX1-.6,AZ0+.5,AZ1-.5,3.4,150,{ember:.09,...HEAP}); rubble(BX0+.5,BX1-.5,AZ1,BZ1-.5,2.8,80,{ember:.07,...HEAP});
},

// low heap of rose plaster, blocks and red tiles, the stub of the turret, the verandah steps, bent iron
destroyed2(H){
  const {m,bg,mesh,shade,pick,rubble,scorch,R,J}=H, C=IL(H), T=tools(H,C), {F,W}=T, L=[], RS=C.soot(ROSE), HEAP={cols:[...RS,...ROSE.map(q=>C.K(q,.85)),...RT.map(q=>C.K(q,.8)),[196,190,178],[60,48,40]]}, o={kind:ROSE,rough:.6,keep:.8,y0:PL};
  scorch(KX0,PX1+.9,AZ0-2,BZ1+.9); T.foot(1); T.floor(m.dark); [s=>1.9,s=>1.6,s=>2.2-Math.abs(s-BC)*.1,s=>1.8,s=>2.6,s=>2.8+Math.sin(s)*.3,s=>2.2].forEach((f,i)=>C.brokenwall(W[i][0],W[i][1],W[i][2],f,o)); T.ring(PL,4.6,{cols:RS,h:.6,top:i=>[2.0,2.4,3.2,4.0,4.2,3.6,2.6,2.0][i],v:.2}); T.deck(1); T.chim(0,3.8,{burnt:2}); C.paving(L,{x0:AX0+.3,x1:AX1-.3,z0:AZ0+.3,z1:AZ1-.1},PL-.1,PL+.04,{t:1.3,cols:C.soot(C.BETON),v:.3}); C.paving(L,{x0:BX0+.3,x1:BX1-.3,z0:AZ1-.1,z1:BZ1-.3},PL-.1,PL+.04,{t:1.3,cols:C.soot(C.BETON),v:.3});
  for(let i=0;i<14;i++){ const x=-4.6+R()*9,z=-3.6+R()*(x<1?11:7),a=R()*3.14,l=1+R()*1.1,y=1.3+R(); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1),z+Math.sin(a)*l],.12,.12,4),shade(pick(CHAR),.25)]); } for(let k=0;k<12;k++) L.push([bg([6.4+R()*1.6,PL+.05,-1.6+k*.85],[6.4+R()*1.8,PL+.3+R()*.5,-1.2+k*.85],.04,.04,4),[52,54,50]]);
  mesh(L); rubble(AX0+.2,AX1-.3,AZ0+.2,AZ1-.2,3.4,280,HEAP); rubble(BX0+.2,BX1-.2,AZ1-.6,BZ1-.2,2.8,150,HEAP); rubble(BX1,PX1-.4,AZ1,PZ1-.4,1.7,60,HEAP); C.tilefall(AX0+.6,PX1,AZ0+.5,BZ1-.5,130,'tile',2.2);
}});
}
