// Israeli repair depot (il-repair), 4 × 4 tiles: the same plan as `repair`. Kept: the tall open-sided service hall under external lattice girders,
// the yellow overhead crane lifting the turret off a tank raised on a scissor lift, the workshop block behind with its shutter and spanner sign, the
// engine test cell with its tall silencer stack.
// Israeli: a field workshop in sand steel and concrete. White cast columns, sand-coloured girders over a pale roof with a field of black solar
// panels, the board סדנה (workshop) on the sunny edge, a sand block with louvres and a row of water heaters, a pale stack with an ochre ring, a camouflage
// net over the parts yard, T-walls, a Merkava-like tank in sand grey.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11;      // service hall (CZ0..CM) and open crane bay (CM..CZ1)
const COLZ=[-13,-7,-1], RUNZ=[5,11], RY=10.4;                  // column lines of hall and crane bay, crane runway height
const LX=4.2, LZ=5, LY=2.4;                                    // scissor lift: centre and deck height
const BX=LX+.6, HY=7.9;                                        // crane bridge line (x) and the turret's height on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=10.5;                // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.6, SKZ=7.4, SKH=24;   // engine test cell and its silencer stack
const RF=13.4, TG=RF+2.8;                                      // hall roof hung under lattice girders (top chord TG)
const DK=[52,60,66], LT=[255,226,160], Yq=[222,160,38], OCH=[204,158,92], TAN=[[214,190,144],[202,178,132],[224,202,158]], OD=[150,142,112];
const shop={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1}, cell={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,r:{np:1.8}}, LV=[-11.6,-6.9,7.0,9.5], SD=[-11,-4.4,0,6];
const ROOF={ shop:{kind:'flat',...shop,y:OE,over:.35,p:.8,bh:.34,ax:'z'}, cell:{kind:'flat',...cell,y:TE,over:.25,p:.55,bh:.28,ax:'z'}, hall:{kind:'flat',x0:CX0-.2,x1:CX1+.2,z0:CZ0-.2,z1:CM+.2,y:RF,over:.5,p:.55,bh:.36,ax:'z',t:1.9} };

const kit=H=>{
  const C=IL(H), {flip}=C, {m,bb,bg,bx,at,cy,GEO,mesh,shade,pick,face,block,hazard,shutter,YEL,R}=H, FX=face('x',OX1), FZ=face('z',OZ1);
  const floor=(cols=[[182,174,156],[172,164,146],[190,182,164]])=>{ const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade(pick(cols),.12)); mesh(L); };
  // cast white columns: tall ones carry the girders, short ones the crane runway. hf(i,j) = height reached
  const columns=(L,hf=()=>99,cols=C.BETON)=>[CX0+.4,CX1-.4].forEach((x,i)=>COLZ.concat(RUNZ).forEach((z,j)=>{ const t=Math.min(hf(i,j),z>CM?RY+1.2:TG+.25),s=i?-1:1; for(let y=0;y<t-.1;y+=2.05) bb(L,x-.36,x+.36,y+.015,Math.min(t,y+2.05)-.015,z-.36,z+.36,shade(pick(cols),.09)); bb(L,x-.6,x+.6,0,.45,z-.6,z+.6,shade(C.BETON[3],.1)); if(t>RY) bb(L,Math.min(x,x+s*1.3),Math.max(x,x+s*1.3),RY-1.3,RY-.42,z-.3,z+.3,shade(cols[0],.08)); }));
  const runway=(L,q=TAN)=>[CX0+1.3,CX1-1.3].forEach(x=>{ for(let z=CZ0-.3;z<CZ1+.2;z+=2.46) bb(L,x-.35,x+.35,RY-.4,RY+.5,z+.01,Math.min(CZ1+.3,z+2.46)-.01,shade(pick(q),.1)); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.3,CZ1+.3,[60,64,66]); });
  // external lattice girders over the hall, zs = which lines
  const girders=(zs=COLZ,q=TAN)=>{ const G=[]; zs.forEach(z=>{ const xa=CX0+.4,xb=CX1-.4,n=9,d=(xb-xa)/n; G.push([bg([xa,RF+.7,z],[xb,RF+.7,z],.2,.2,4),q[0]],[bg([xa,TG,z],[xb,TG,z],.25,.25,4),q[2]]); for(let i=0;i<=n;i++){ const x=xa+i*d; G.push([bg([x,RF+.7,z],[x,TG,z],.12,.12,4),q[1]]); if(i<n) G.push([bg(i%2?[x,TG,z]:[x,RF+.7,z],i%2?[x+d,RF+.7,z]:[x+d,TG,z],.1,.1,4),q[1]]); } }); if(zs.length===3) for(let x=CX0+2.4;x<CX1-1;x+=4.2) G.push([bg([x,TG,COLZ[0]],[x,TG,COLZ[2]],.09,.09,4),q[1]]); mesh(G); };
  // black solar panels on racks tilted to the sun
  const field=(x0,x1,z0,z1,y,{keep=1,burnt=0,n}={})=>{ const G=[],L=[],k=Math.max(1,Math.round((z1-z0)/1.2)),e=(x1-x0)/(n=n||Math.round((x1-x0)/2.3)),f=(z1-z0)/k,a=-.44; for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(R()>keep) continue; const x=x0+(i+.5)*e,z=z0+(j+.5)*f,put=(g,dy,q,M)=>{ g.translate(0,dy,0); g.rotateZ(a); g.translate(x,y+.62,z); M.push([g,q]); }; put(GEO(1.8,.1,f-.08),0,shade(C.ALU,.08),L); [-1,1].forEach(s=>[-1,1].forEach(t=>{ const g=GEO(.79,.06,(f-.08)/2-.11); g.translate(s*.42,0,t*(f-.08)/4); put(g,.07,shade(burnt?[36,34,32]:C.SOLAR,.3),G); })); } for(let i=0;i<n;i++){ const x=x0+(i+.5)*e; bb(L,x+.5,x+.6,y,y+.42,z0,z1,[150,156,158]); bb(L,x-.68,x-.58,y,y+.9,z0,z1,[196,196,188]); } mesh(L); if(G.length) mesh(G); };
  // block: concrete below, sand render above, louvres, window ribbon to the sun. glass 0 = openings only, front 0 = sunlit wall left out
  const shopwall=(glass=1,front=1)=>{ const win=[-3.6,OZ1-.8,7.2,9.3],dr=[-1.8,1.6,0,3.1],w2=[TX1+.5,OX1-.5,7.0,9.4],hx=[SD,LV,win,dr]; block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); if(front){ if(glass){ C.louvres(FX,...LV,{post:1.6}); H.glaze(FX,...win,5,2,{warm:.25,fr:0}); C.doors(FX,-.1,1.7,2.8); } else [LV,win,dr].forEach(q=>FX.bx(...q,0,.05,m.black)); C.wall(FX,OZ0,OZ1,.02,3.4,'conc',{holes:hx,len:1.9,h:1.1}); C.wall(FX,OZ0,OZ1,3.4,OE-.2,'sand',{holes:hx,len:1.5}); C.brow(FX,-2.2,2,3.2,{d:1.3}); C.brow(FX,win[0]-.2,win[1]+.2,win[3]+.05,{d:.8}); }
    if(glass) C.louvres(FZ,...w2,{post:1.3}); else FZ.bx(...w2,0,.05,m.black); C.wall(FZ,TX1,OX1,.02,3.4,'conc',{len:1.6}); C.wall(FZ,OX0,OX1,3.4,OE-.2,'sand',{holes:[w2],len:1.5}); C.wall(flip(face('x',OX0)),OZ0,OZ1,.02,OE-.2,'sand',{k:1.1}); C.wall(flip(face('z',OZ0)),OX0,OX1,.02,OE-.2,'sand',{k:1.1}); };
  const shopdoor=(shut=1)=>{ if(shut) shutter(FX,-10.8,-4.6,.1,5.8,[190,136,76]); else FX.bx(-10.8,-4.6,.05,5.8,0,.06,m.black); hazard(FX,-11.4,-10.8,0,5.9,0,.55,1); hazard(FX,-4.6,-4,0,5.9,0,.55,1); C.brow(FX,-11.6,-3.8,5.85,{d:.95,h:.4}); };
  // engine test cell: concrete with a round corner, louvres, shutter
  const CD=[TZ0+1.1,TZ1-1.1,0,4.9],CLV=[TX0+2.2,TX1-.7,2.0,5.0],cellwall=(glass=1)=>{ const X=face('x',TX1),Z=face('z',TZ1); C.box(cell,.02,TE-.2,'conc',{core:m.slab,hZ:0,len:1.6,h:1.1,hx:[CD],hz:[CLV]}); if(glass){ C.louvres(Z,...CLV,{post:2}); shutter(X,CD[0]+.5,CD[1]-.5,.1,4.7,[152,172,182]); } else { Z.bx(...CLV,0,.05,m.black); X.bx(CD[0]+.5,CD[1]-.5,.05,4.7,0,.06,m.black); } hazard(X,CD[0],CD[0]+.5,0,4.8,0,.5,1); hazard(X,CD[1]-.5,CD[1],0,4.8,0,.5,1); };
  // silencer drum and stack of pale rings. h = height reached
  const stackup=(h=SKH,{done=1,cols=C.WHITEB,y0=TE+.14}={})=>{ H.silo(SKX,SKZ,1.5,3.2,{y0,dome:0,rows:2,n:14,q:done===2?[128,122,108]:TAN[0]}); const L=[],y1=y0+3.2,n=Math.max(1,Math.round((h-y1)/1.4)),e=(h-y1)/n; for(let j=0;j<n;j++) L.push([at(cy(.86,.86,e-.07,14),SKX,y1+(j+.5)*e,SKZ),shade(done===1&&h-(y1+(j+.5)*e)>5.4&&h-(y1+(j+.5)*e)<8.2?OCH:pick(cols),.1)]); mesh(L); H.add(cy(.76,.76,h-y1-.15,12),m.black,SKX,(h+y1)/2,SKZ); if(done===1){ H.add(cy(1.0,1.0,.4,14),m.dark,SKX,h,SKZ); H.add(cy(.93,.93,1.3,14),m.team,SKX,h-2.2,SKZ); } };
  // scissor lift with a yellow linkage
  const lift=()=>{ const L=[]; bb(L,LX-5.2,LX+5.2,.22,.6,LZ-2.6,LZ+2.6,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); }); L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]); bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[78,84,88]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>H.c8(L,x,LY,z,.08,1.1,YEL))); mesh(L); };
  // fallen girder of the crane bridge in plates, stiffeners between them
  const bridge=(L,A,B,w,q,n=8)=>{ const p=t=>A.map((v,j)=>v+(B[j]-v)*t); for(let i=0;i<n;i++){ C.beam(L,p((i+.02)/n),p((i+.97)/n),w,w*1.35,shade(q,.2)); C.beam(L,p((i+.94)/n),p((i+1)/n),w*1.14,w*1.5,shade(q.map(a=>a*.72),.1)); } };
  const slabs=(mt=m.slab)=>{ block(OX0,OX1,OZ0,OZ1,0,.5,mt); C.solid(cell,0,.5,mt); };
  const inn=(o,g=.3)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  return {C,flip,FX,FZ,floor,columns,runway,girders,field,shopwall,shopdoor,cellwall,stackup,lift,bridge,slabs,inn};
};

registerBuilding({ id:'il-repair', name:'Israeli Repair Depot', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const K=kit(H), {C,FX}=K, {THREE,add,group,m,cy,at,bg,bb,shade,pick,face,trim,unit,mesh,GEO,pipe,YEL,RED,c8,drum,cont,wheel,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.9,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.84,LT); };

  // ---------- floor with painted bay lines ----------
  { K.floor(); const P=[]; [[LX-6,LX+6,LZ-3.6,LZ-3.45],[LX-6,LX+6,LZ+3.45,LZ+3.6],[LX+5.85,LX+6,LZ-3.6,LZ+3.6]].forEach(([a,b,c,d])=>bb(P,a,b,.22,.25,c,d,YEL)); for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL); for(let i=0;i<8;i++) bb(P,CX0+1+i*2.1,CX0+2.7+i*2.1,.22,.25,LZ+5.6,LZ+5.9,[60,58,54]); mesh(P); }

  // ---------- service hall: cast columns, crane runway, pale roof with solar field and rooflights under sand girders, name board ----------
  { const S=[]; K.columns(S); K.runway(S); [CX0+1.3,CX1-1.3].forEach(x=>bb(S,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40])); mesh(S); K.girders(); const y=C.seamroof(ROOF.hall).top; K.field(CX0+1.2,CX1-.6,-12.1,-7.9,y); const G=[],U=[]; for(let x=CX0+.8;x<CX1-1;x+=1.25){ bb(U,x,x+1.2,y,y+.4,-5.2,-2.8,shade(C.WHITEB[1],.06)); [-1,1].forEach(s=>G.push([at(GEO(1.1,.1,1.15),x+.6,y+.68,-4+s*.55,s*.48,0,0),shade(pick([[86,120,132],[104,138,148],[72,104,118]]),.3)])); } mesh(U); mesh(G,m.pane);
    const F=face('x',CX1+.72); C.hsign(F,-7,RF+.55,'סדנה',{size:1.75,pad:.7}); [-9.6,-7,-4.4].forEach(z=>L.push([bg([CX1-.3,TG,z],[CX1+.75,RF+1.6,z],.08,.08,4),TAN[1]])); C.downpipe(face('x',CX1-.02),[COLZ[0]+.75],.3,RF-.8); }

  // ---------- lift with the tank on it, turret off; a truck in for service ----------
  K.lift(); C.tank(LX,LZ,0,{y:LY,turret:0}); H.truck(4.4,-7.2,0,OD,'tarp');

  // ---------- overhead crane: yellow box bridge on end trucks, trolley, the turret on the hook ----------
  { const B=[],x0=CX0+1.3,x1=CX1-1.3; [x0,x1].forEach(x=>{ bb(B,x-.6,x+.6,RY+.7,RY+1.6,LZ-2.2,LZ+2.2,Yq); [-1.6,1.6].forEach(o=>B.push([at(cy(.36,.36,.4,10),x,RY+.75,LZ+o,0,0,PI/2),[40,40,40]])); }); [[-1.4,-.4],[.4,1.4]].forEach(([a,b])=>{ for(let i=0;i<8;i++) bb(B,x0+i*(x1-x0)/8+.01,x0+(i+1)*(x1-x0)/8-.01,RY+1.0,RY+2.4,LZ+a,LZ+b,shade(Yq,.08)); }); for(let i=0;i<10;i++){ const x=x0+.8+i*1.6; bb(B,x-.06,x+.06,RY+1.1,RY+2.3,LZ+1.38,LZ+1.48,shade(Yq,.15)); } [x0+.2,x1-.2].forEach(x=>bb(B,x-.3,x+.3,RY+2.4,RY+2.6,LZ-1.5,LZ+1.5,[200,146,36])); [x0+.7,x1-.7].forEach(x=>{ for(let i=0;i<5;i++) bb(B,x-.62,x+.62,RY+.75+i*.18,RY+.84+i*.18,LZ+2.2,LZ+2.26,i%2?[26,24,20]:YEL); }); mesh(B);
    // trolley and hoist: their own group with the pendant, lamp and the turret on the hook, so it can run along the bridge
    const T=[],tg=group(0,0,0); tg.name='trolley'; bb(T,BX-1.3,BX+1.3,RY+2.4,RY+3.4,LZ-1.6,LZ+1.6,[60,64,66]); T.push([at(cy(.55,.55,2.4,12),BX,RY+3.0,LZ,PI/2),[90,96,100]]); bb(T,BX-1.4,BX+1.4,RY+3.4,RY+3.55,LZ-1.7,LZ+1.7,C.STEELB[1]); [-.3,.3].forEach(o=>T.push([bg([BX+o,RY+1.0,LZ],[BX+o,HY+2.6,LZ],.05,.05,4),[40,40,40]])); bb(T,BX-.5,BX+.5,HY+1.8,HY+2.6,LZ-.35,LZ+.35,YEL); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>T.push([bg([BX,HY+1.8,LZ],[BX+a*1.1,HY+.9,LZ+b*1.0],.04,.04,4),[40,40,40]]));
    T.push([bg([BX+1.2,RY+2.4,LZ+1.2],[BX+1.2,4.4,LZ+1.2],.03,.03,4),[30,30,30]]); bb(T,BX+1.0,BX+1.4,3.6,4.4,LZ+1.0,LZ+1.4,YEL); tg.add(mesh(T)); add(new THREE.SphereGeometry(.25,8,6),m.lamp,BX,RY+3.8,LZ,tg); trim(face('z',LZ+1.4),x0+.4,x1-.4,RY+1.7,.12); const t=C.turret(); t.scale.setScalar(1.12); t.position.set(BX+.4,HY,LZ); t.rotation.y=.3; tg.add(t); }

  // ---------- workshop block: water heaters in front, plant behind, spanner board ----------
  { K.shopwall(); K.shopdoor(); const y=C.seamroof(ROOF.shop).top; C.solar(-8.0,-1.2,y,{n:3,k:1.25}); C.solar(-12.2,-.2,y,{n:2,k:1.25}); C.coolers(-12.6,-5.6,y,{n:3,k:1.25}); unit(-11.8,y,-10,3,1.3,3.4,2); C.aerials(-14,1.6,y,{n:2,h:3.4,ax:'x'}); [-8.2,-1.8].forEach(s=>lampAt(FX,s,6.5)); const G=[]; FX.bx(-6.6,-3.9,7.3,9.2,.05,.3,m.black); FX.bb(G,-6.0,-4.5,8.1,8.42,.32,.46,[236,232,218]); [[-6.4,-5.9],[-4.6,-4.1]].forEach(([a,b])=>FX.bb(G,a,b,7.75,8.77,.32,.46,[236,232,218])); FX.bb(G,-6.25,-6.05,8.0,8.55,.46,.5,[20,18,16]); mesh(G,m.sign); }

  // ---------- engine test cell and stack ----------
  { K.cellwall(); const y=C.seamroof(ROOF.cell).top; K.stackup(); bb(L,SKX-.3,SKX+.3,y,SKH-4,SKZ+1.0,SKZ+1.3,TAN[1]); [10,15,19].forEach(h=>bb(L,SKX-.25,SKX+.25,h,h+.3,SKZ+.6,SKZ+1.1,TAN[1])); pipe(L,[[TX1-1.2,y+.2,TZ0+1.6],[TX1-1.2,y+1.2,TZ0+1.6],[SKX+1.4,y+1.2,SKZ-.6]],.36,C.STEELB[0]); C.solar(TX1-1.5,TZ1-2.2,y,{n:1,k:1.15}); C.twall(TX0+.4,11.0,TX1,11.0,{h:2.0}); }

  // ---------- parts racking along the back of the hall, containers, parts yard under a net ----------
  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,C.STEELB[3]))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[214,130,50]))); [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([170,142,98],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([OD,[196,176,136],[150,150,146]]),.2)); }); }
    for(let k=0;k<4;k++) bb(P,CX1+.9,CX1+3.0,.0+k*.28,.24+k*.28,CZ0+1,CZ0+3.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); wheel(P,CX1+1.7,CZ0+5.4,3); [[CX1+1.4,LZ-3.2,[196,176,136]],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,[196,176,136]]].forEach(q=>drum(P,...q)); bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,[196,172,126],1); cont(-3.7,.22,-6.6,[120,146,160],1); C.net(CX1+.5,CX1+3.7,CZ0+.4,-4.6,3.2,{h:.7,step:4,skirt:.7,t:.55}); }
  mesh(L); mesh(Q,m.sign); tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+1.2],[CX1+2.8,CZ1+.2]]);
},

// 1: floor slab, first metres of the cast columns with starter bars, block walls starting, bars and girder parts on site
build1(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,mesh,bb,bg,shade,pick}=H, L=[]; K.floor(C.DECK); K.slabs(); K.columns(L,(i,j)=>j<3?(j<2?2.6:1.4):.5); [CX0+.4,CX1-.4].forEach(x=>COLZ.forEach((z,j)=>[-.2,.2].forEach(o=>bb(L,x+o-.04,x+o+.04,(j<2?2.6:1.4)-.05,(j<2?3.5:2.3),z-.04,z+.04,C.REBAR)))); block(OX1-.6,OX1-.02,OZ0,OZ1,.4,1.7,m.slab); C.wall(K.FX,OZ0,OZ1,.02,1.8,'conc',{len:1.9,h:.9}); C.box(cell,.5,1.5,'conc',{core:m.slab,hZ:0,len:1.6,h:.9}); C.cframe(K.inn(shop),[5],{y0:.5,upto:.42,slabs:0,props:0});
  for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,LX-4,LX+3,.5+k*.18,.61+k*.18,LZ-1+i*.24,LZ-.9+i*.24,shade(C.REBAR,.3)); [LX-2.6,LX+1.6].forEach(x=>bb(L,x-.15,x+.15,.22,.5,LZ-1.2,LZ+.8,[150,116,74])); [0,1].forEach(k=>{ const z=8.2+k*1.1; [[.35],[1.5]].forEach(([y])=>L.push([bg([0,y,z],[8,y,z],.13,.13,4),TAN[k]])); for(let i=0;i<7;i++) L.push([bg([i*8/7,i%2?.35:1.5,z],[(i+1)*8/7,i%2?1.5:.35,z],.08,.08,4),TAN[1]]); }); mesh(L); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 2: columns up, runways in, two of three girders set; concrete frame of the block with its slab in boards, cell walls half up
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,face,mesh,block}=H, L=[]; K.floor(C.DECK); K.slabs(); K.columns(L); K.runway(L); mesh(L); K.girders(); C.roofframe({...ROOF.hall,part:0,prop:.3,p:0});
  C.cframe(K.inn(shop),[5.2],{y0:.5,nx:2,nz:4}); C.cframe(K.inn(shop),[OE-.4],{y0:5.2,nx:2,nz:4,slabs:0,props:0}); C.roofframe({...ROOF.shop,part:.35}); block(OX1-.6,OX1-.02,OZ0,-11,.4,3.3,m.slab); block(OX1-.6,OX1-.02,-4.4,OZ1,.4,3.3,m.slab); C.wall(K.FX,OZ0,OZ1,.02,3.4,'conc',{holes:[SD,[-1.8,1.6,0,3.1]],len:1.9,h:1.1}); C.box(cell,.5,3.6,'conc',{core:m.slab,hZ:0,len:1.6,h:1,hx:[[TZ0+1.1,TZ1-1.1,0,6]]}); scaffold(face('z',OZ1),TX1+.2,OX1,OE-1); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 3: hall half roofed, runway in but no crane; block faced with dark openings and roofed, cell done, stack half up
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,face,mesh,bb,shade}=H, L=[]; K.floor(); K.columns(L); K.runway(L); for(let i=0;i<4;i++) bb(L,LX-5.2,LX+5.2,.22+i*.3,.48+i*.3,LZ-2.6,LZ+2.6,shade([78,84,88],.2)); mesh(L); K.girders(); C.roofframe({...ROOF.hall,part:.55,prop:.3}); K.shopwall(0); K.shopdoor(0); C.seamroof(ROOF.shop); K.cellwall(0); C.seamroof({...ROOF.cell,band:0}); K.stackup(14,{done:0}); scaffold(face('z',OZ1),TX1+.2,OX1,OE-1,.5); siteboard(CX1+1.6,CZ1-2.4,0);
},

// hit: roof torn away, one girder hanging, the crane bridge down across the lift, tank burnt, block ragged, stack snapped
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,rubble,scorch,trim,mesh,bb,bg,at,GEO,shade,pick,R,J}=H, L=[], BW=C.soot(C.WHITEB), BS=C.soot(C.SAND), BB=C.soot(C.BETON), BT=TAN.map(q=>q.map(a=>a*.56)), HP={cols:[...BB,...BS]};
  scorch(OX0,CX1+2,CZ0,CZ1); K.floor([[92,88,80],[78,74,68],[108,102,92]]); K.columns(L,(i,j)=>[[14,15.4,9,10,11.4],[7,11,12.8,4.4,9.4]][i][j],BW); [[0,2,9],[0,3,10],[1,0,7],[1,3,4.4],[1,4,9.4]].forEach(([i,j,h])=>{ const x=i?CX1-.4:CX0+.4,z=COLZ.concat(RUNZ)[j]; [-.22,0,.22].forEach(o=>L.push([bg([x+o,h-.1,z],[x+o+J(.8),h+.9,z+J(.8)],.04,.04,4),C.REBAR])); });
  bb(L,CX0+.95,CX0+1.65,RY-.4,RY+.5,CZ0-.3,CZ1+.3,BT[1]); [[LZ-1,.7],[LZ+.6,.6]].forEach(([z,r],k)=>K.bridge(L,[CX0+1.3,RY+1,z],[CX1-.6,1.4,z+1.6],r*1.5,k?[142,106,40]:[166,124,42]));
  // one roof girder still hung off its back column, the other end on the floor; a second fallen flat; roof slabs and burnt panels
  [[[CX0+.4,13,COLZ[0]],[CX1-1.2,.5,COLZ[0]+1.6]],[[CX0+1.2,.4,COLZ[1]+.6],[CX1-.8,.5,COLZ[1]-.8]]].forEach(([A,B],k)=>{ const n=8,up=k?[0,.2,2.6]:[0,2.4,0],P=i=>A.map((v,j)=>v+(B[j]-v)*i/n),U=p=>p.map((v,j)=>v+up[j]); for(let i=0;i<=n;i++){ L.push([bg(P(i),U(P(i)),.1,.1,4),BT[1]]); if(i<n) L.push([bg(i%2?U(P(i)):P(i),i%2?P(i+1):U(P(i+1)),.09,.09,4),BT[2]]); } L.push([bg(A,B,.2,.2,4),BT[0]],[bg(U(A),U(B),.22,.22,4),BT[0]]); });
  for(let i=0;i<14;i++) L.push([at(GEO(2.2,.3,1.9),CX0+1.6+R()*15,.6+R()*1.5,CZ0+1.4+R()*9.6,J(.7),R()*3,J(.7)),shade(pick(C.soot(C.DECK)),.24)]); for(let i=0;i<7;i++) L.push([at(GEO(1.8,.12,1.1),CX0+3+R()*13,1.4+R()*1.6,CZ0+2+R()*8,J(1),R()*3,J(1)),i%3?[34,34,36]:[120,122,118]]);
  bb(L,LX-5.2,LX+5.2,.1,.6,LZ-2.6,LZ+2.6,[50,52,54]); bb(L,LX-5.4,LX+3,.6,1.2,LZ-2.8,LZ+2.8,[60,58,56]); mesh(L); { const t=C.tank(LX,LZ,.1,{y:.9,turret:0,hull:m.dark,dark:m.rub,team:0}); t.rotation.z=.08; const u=C.turret(m.dark,m.rub,m.rub,0); u.position.set(LX+3.2,.4,LZ+3.4); u.rotation.set(.3,-.6,.1); }
  // block: sand walls torn over a concrete foot, burnt louvres
  { const h=s=>s>-11&&s<-4.4?(s<-7.6?8.8:7.4):8.6-Math.abs(s+1)*.3; C.brokenwall(K.FX,OZ0,OZ1,h,{kind:'sand',t:.6,holes:[SD,LV,[-1.8,1.6,0,3.1]]}); C.brokenwall(K.FZ,OX0,OX1,s=>9.2-Math.abs(s+10)*.3,{kind:'sand',t:.6,holes:[[TX1+.5,OX1-.5,6.6,9.4]]}); C.brokenwall(face('x',OX0+.6),OZ0,OZ1,s=>9.6,{kind:'sand',t:.6}); C.brokenwall(face('z',OZ0+.6),OX0,OX1,s=>9.2,{kind:'sand',t:.6}); C.cframe({x0:OX0+.8,x1:OX1-.8,z0:OZ0+.8,z1:OZ1-.8},[5,8.2],{y0:.2,nx:2,nz:4,slabs:0,props:0}); C.brokenroof({...ROOF.shop,y:OE-2,keep:.44,drop:7}); trim(K.FZ,OX0+.3,OX0+3,8.0,.3); C.solar(-8.4,-1,OE-1.8,{n:2,k:1.2,burnt:1}); }
  // cell and stack: round corner stands, stack snapped and lying over the block
  C.box({...cell,x1:TX1,z1:TZ1},.02,5,'conc',{core:0,hZ:0,hX:0,cols:BB,len:1.4,h:.9,rough:.2,hx:[[TZ0+1.1,TZ1-1.1,0,4.8]],top:s=>4.7-1.3*Math.abs(Math.sin(s*1.7))}); C.solid(cell,.1,2.6,m.rub,-.5); K.stackup(12.6,{done:2,cols:BW,y0:.3}); { const M=[],A=[SKX+.4,9.4,SKZ-2],B=[SKX+2.2,8.2,SKZ-13]; for(let i=0;i<8;i++){ const p=t=>A.map((v,j)=>v+(B[j]-v)*t); M.push([bg(p(i/8),p((i+.95)/8),.86,.86,14),shade(i===4||i===5?[130,104,66]:pick(BW),.16)]); } mesh(M); } C.twall(TX0+.4,11.0,TX1,11.0,{h:2,burnt:1}); C.net(CX1+.5,CX1+2,CZ0+1.6,-5.4,2.2,{h:.5,part:'broken'});
  rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,3,110,{ember:.1,...HP}); rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,1.6,120,{ember:.08,...HP}); rubble(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,3,50,HP);
},

// low heap; a bent yellow crane girder over the burnt tank, two stumps of white columns and the round cell corner are what is left
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh,bg,bb,shade,pick}=H, L=[], BW=C.soot(C.WHITEB), BS=C.soot(C.SAND), BB=C.soot(C.BETON), HG={cols:[...BB,...BS,[212,198,166],[218,214,202]]};
  scorch(OX0,CX1+2,CZ0,CZ1); K.floor([[92,88,80],[78,74,68],[108,102,92]]); rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.6,150,HG); rubble(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,1.8,60,HG); rubble(CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,1.4,150,HG); C.brokenwall(face('x',OX0+.6),OZ0,OZ1,s=>2.4,{kind:'sand',t:.6}); C.brokenwall(face('z',OZ0+.6),OX0,OX1,s=>2.2,{kind:'sand',t:.6}); C.brokenwall(K.FX,OZ0,OZ1,s=>s>-11&&s<-4.4?.4:1.7,{kind:'sand',t:.6}); C.box(cell,.02,2.4,'conc',{core:0,hZ:0,hX:0,cols:BB,len:1.4,h:.8,top:s=>2.3-1.5*Math.abs(Math.sin(s*1.7))});
  K.columns(L,(i,j)=>[[1.8,3.4,.6,2.2,.6],[.6,4,2.6,.6,1.6]][i][j],BW); { const t=C.tank(LX,LZ,.2,{y:.25,turret:0,hull:m.dark,dark:m.rub}); t.rotation.z=.04; } K.bridge(L,[CX0+1,.7,LZ-3],[CX1-1,2.9,LZ+1.4],.9,[150,112,42]); K.bridge(L,[CX1-1,2.9,LZ+1.4],[CX1+.4,.6,LZ+2.6],.85,[132,100,40],2); { const n=7,A=[CX0+2,.5,-9.4],B=[CX1-1,.7,-5],P=(i,k)=>A.map((v,j)=>v+(B[j]-v)*i/n+(j===2?k*2:0)),q=TAN.map(c=>c.map(a=>a*.6)); [0,1].forEach(k=>L.push([bg(P(0,k),P(n,k),.18,.18,4),q[k]])); for(let i=0;i<n;i++) L.push([bg(P(i,i%2),P(i+1,(i+1)%2),.1,.1,4),q[1]]); } mesh(L);
}});
}
