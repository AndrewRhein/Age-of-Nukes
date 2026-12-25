// Iranian tech offices (ir-office-tech), 3 × 3 tiles: the same plan as `office-tech`. Kept: a stack of long bars, each turned across the one below; the
// white one reaches far out over the sunny side on raking struts, with a pavilion under it; the glass bar on top with its solar canopy; the lift core
// above everything; the auditorium in front whose roof is a flight of steps.
// Iranian: the white bar is wrapped in a deep white star lattice with turquoise stars at its joints, podium and top bar are rows of pointed bays, the lift
// core is a wind tower, the steps are those of a Persepolis terrace with stepped merlons down their flanks and a porch of double-bull columns on top.
{
// ---------- shared by every state (metres) ----------
const FL=4.2, PO={x0:-17.8,x1:4,z0:-16.8,z1:16.8}, PY=12.6;                                    // storey; podium
const MB={x0:-12,x1:17.9,z0:1,z1:15.4}, MY=29.4, TB={x0:-10.4,x1:2.4,z0:-15,z1:12}, TY=37.8;     // white bar, top bar
const KC={x0:-16,x1:-10.4,z0:-13.4,z1:-7.8}, KX=-13.2, KZ=-10.6, KY=46.8;                 // lift core
const CV={x0:5.4,x1:14,z0:3,z1:13}, CY=5.6;                                             // pavilion under the bar
const AU={x0:4,x1:18.2,z0:-15,z1:-1.6}, AY=8.4, AS=7.4, AN=10;                            // auditorium: terrace up to AS, then AN steps down to its x1
const sy=i=>AY-(i+1)*(AY-.7)/AN, sw=(AU.x1-AS)/AN;
const WHITE=[[244,241,232],[236,233,224],[250,247,239],[229,226,217]];
// ---------- helpers shared by the Iranian offices (same text) ----------
const office=H=>{
  const C=IR(H), {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,lattice,R,J}=H, flip=C.flip, DK=[52,60,66];
  // window holes for a burnt wall: nx by ny openings, each fx by fy of its cell
  const gaps=(s0,s1,y0,y1,nx,ny,fx=.62,fy=.6)=>{ const o=[],e=(s1-s0)/nx,f=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) o.push([s0+(i+.5-fx/2)*e,s0+(i+.5+fx/2)*e,y0+(j+.5-fy/2)*f,y0+(j+.5+fy/2)*f]); return o; };
  // everything fn draws, turned and moved as one piece
  const tip=(fn,p,r,o='YXZ')=>{ const n=H.root.children.length; fn(); const g=H.group(...p); H.root.children.slice(n).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(...r,o); return g; };
  // rubble never dips under the ground; y lifts it onto a plinth
  const rub=(x0,x1,z0,z1,h,n,{y=0,...o}={})=>{ const k=H.root.children.length; H.rubble(x0,x1,z0,z1,h,n,o); const b=new THREE.Box3(),K=H.root.children.slice(k); K.forEach(c=>b.expandByObject(c)); const d=Math.max(0,-b.min.y); K.forEach(c=>c.position.y+=d+y); };
  // tower crane; jib runs from the mast along [ux,uz] for `len`
  const crane=(X,Z,top,[ux,uz],len,load=.6)=>{ const A=[],Y=[222,160,38],b=(u0,u1,y0,y1,w,q)=>ux?bb(A,X+Math.min(u0*ux,u1*ux),X+Math.max(u0*ux,u1*ux),y0,y1,Z-w,Z+w,q):bb(A,X-w,X+w,y0,y1,Z+Math.min(u0*uz,u1*uz),Z+Math.max(u0*uz,u1*uz),q),p=(u,y)=>[X+u*ux,y,Z+u*uz]; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,p(-4.6,top+1),p(len,top+1),ux?[0,0,1]:[1,0,0],[0,1,0],.6,Y,.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); b(-4.8,-2.6,top,top+1.8,1,[200,200,196]); b(.2,1.3,top-.5,top+1.2,.6,Y); A.push([bg(p(-3.4,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg(p(len*.7,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg([X,top+1.4,Z],[X,top+4.3,Z],.16,.1,6),Y]); const l=len*load; A.push([bg(p(l,top+.5),p(l,top-5),.06,.06,4),[40,40,40]]); b(l-1,l+1,top-6.2,top-5,.8,shade(C.CREAM[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,...p(-3.7,top+2)); };
  // yellow climbing form round the head of a concrete core
  const form=(o,y0,y1)=>{ const L=[]; block(o.x0+.1,o.x1-.1,o.z0+.1,o.z1-.1,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>{ const n=Math.max(2,Math.round((b-a)/1.15)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,y0,y1,-.05,.22,shade([222,160,38],.16)); F.bb(L,a-.3,b+.3,y0+.4,y0+.62,.2,.36,DK); F.bb(L,a-.3,b+.3,y1-.7,y1-.48,.2,.36,DK); F.bb(L,a-.7,b+.7,y0-.4,y0-.15,0,.95,shade([176,140,90],.2)); }); C.paving(L,o,y1-.05,y1+.1,{t:1.3,cols:[[222,160,38],[208,148,34]],v:.12}); mesh(L); };
  // pallets of stone or blocks, a bundle of bars
  const pallet=(x,z,y,cols)=>{ const L=[]; bb(L,x-1.1,x+1.1,y,y+.15,z-1.1,z+1.1,[176,140,90]); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-1.05+i*.71,x-.38+i*.71,y+.17+k*.52,y+.66+k*.52,z-1.04+j*1.05,z-.02+j*1.05,shade(pick(cols),.14)); mesh(L); };
  const bars=(x,z,y,l=6)=>{ const L=[]; for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,x+i*.24,x+.1+i*.24,y+.3+k*.2,y+.42+k*.2,z,z+l,shade(C.REBAR,.3)); [.2,.8].forEach(t=>bb(L,x-.3,x+1.7,y,y+.3,z+l*t-.15,z+l*t+.15,[150,116,74])); mesh(L); };
  // floor plates left hanging in a burnt frame
  const plates=(o,lv,keep=.6,cols)=>{ const L=[],q=cols||C.soot(C.CONCS),nx=Math.max(2,Math.round((o.x1-o.x0)/3.4)),nz=Math.max(2,Math.round((o.z1-o.z0)/3.4)),w=(o.x1-o.x0)/nx,d=(o.z1-o.z0)/nz; lv.forEach((y,k)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(R()<keep-k*.03) L.push([at(GEO(w-.1,.34,d-.1),o.x0+(i+.5)*w,y-.2+J(.25),o.z0+(j+.5)*d,J(.09),0,J(.09)),shade(pick(q),.2)]); }); mesh(L); };
  // burnt posts of the frame, all round
  const posts=(o,nx,nz,hf,w=.5,cols)=>{ const L=[],q=cols||C.soot(C.CONCS); for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=o.x0+(o.x1-o.x0)*i/nx,z=o.z0+(o.z1-o.z0)*j/nz,h=hf(x,z)+J(1.6); for(let y=0;y<h;y+=3) bb(L,x-w/2,x+w/2,y,Math.min(h,y+3)-.03,z-w/2,z+w/2,shade(pick(q),.2)); [-1,1].forEach(e=>L.push([bg([x+e*.12,h-.2,z],[x+e*.12+J(.7),h+.9,z+J(.7)],.05,.04,4),C.REBAR])); } mesh(L); };
  const mast=(x,z,y,h)=>{ const L=[]; L.push([bg([x,y,z],[x,y+h,z],.14,.05,7),[214,218,218]]); [.45,.62,.78].forEach((t,k)=>[[1,0],[0,1]].forEach(([a,b])=>{ const r=1-k*.22; L.push([bg([x-a*r,y+h*t,z-b*r],[x+a*r,y+h*t,z+b*r],.05,.05,4),[190,196,198]]); })); mesh(L); add(new THREE.SphereGeometry(.2,8,6),m.flame,x,y+h+.15,z); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const sides=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];
  return {sides,C,flip,gaps,tip,rub,crane,form,pallet,bars,plates,posts,mast,inn};
};
const kit=H=>{
  const O=office(H), {C,sides}=O, {m,mesh,bb,bg,at,GEO,shade,pick,face,block,R}=H, WS=C.soot(WHITE);
  // star lattice in front of a wall; every joint carries an eight-pointed star. on(s,y) = still there
  const screen=(F,a,b,c,d,{size=3.5,q=WHITE,on,stars=1,d0=.55,t=.44,dd=.36}={})=>{ const L=[],T=[],nx=Math.max(1,Math.round((b-a)/size)),ny=Math.max(1,Math.round((d-c)/size)),w=(b-a)/nx,h=(d-c)/ny,G=C.off(F,d0),z=()=>shade(pick(q),.06),bar=(p,r,k=1)=>{ if(!on||on((p[0]+r[0])/2,(p[1]+r[1])/2)) G.bar(L,p,r,t*k,dd,z()); };
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const x=a+i*w,y=c+j*h; bar([x,y],[x+w,y+h]); bar([x+w,y],[x,y+h]); bar([x+w/2,y],[x+w,y+h/2],.85); bar([x+w,y+h/2],[x+w/2,y+h],.85); bar([x+w/2,y+h],[x,y+h/2],.85); bar([x,y+h/2],[x+w/2,y],.85); }
    if(stars) for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const x=Math.min(b-.6,Math.max(a+.6,a+i*w)),y=Math.min(d-.6,Math.max(c+.6,c+j*h)); if(on&&!on(x,y)) continue; const G2=C.off(F,d0+.1),k=.92,p=shade((i+j)%2?C.TURQ[1]:C.TURQ[0],.08); G2.bar(T,[x-k/2,y],[x+k/2,y],k,dd,p); G2.bar(T,[x-k*.3536,y-k*.3536],[x+k*.3536,y+k*.3536],k,dd-.04,p); }
    if(L.length) mesh(L); if(T.length) mesh(T,C.TM()); };
  // edge of a floor in short pieces, standing d out
  const lip=(o,y0,y1,d,q=WHITE,mt)=>{ const L=[]; sides(o).forEach(([F,a,b])=>{ const n=Math.max(1,Math.round((b-a)/2.4)),e=(b-a+2*d)/n; for(let i=0;i<n;i++) F.bb(L,a-d+i*e+.03,a-d+(i+1)*e-.03,y0,y1,-.3,d,shade(pick(q),.06)); }); mesh(L,mt); };
  const posts4=(o,y0,y1,g=.8,q=WHITE)=>{ const L=[]; [[o.x0,o.z0],[o.x0,o.z1],[o.x1,o.z0],[o.x1,o.z1]].forEach(([x,z])=>{ const n=Math.round((y1-y0)/2.1),e=(y1-y0)/n; for(let i=0;i<n;i++) bb(L,x-g,x+g,y0+i*e+.02,y0+(i+1)*e-.02,z-g,z+g,shade(pick(q),.06)); }); mesh(L); };
  const podium=({glass=1,raw=0}={})=>{ const q=raw?C.CONCS:C.TRAV; block(PO.x0+1.3,PO.x1-1.3,PO.z0+1.3,PO.z1-1.3,0,PY,m.black); sides(O.inn(PO,1.2)).forEach(([F,a,b],k)=>{ const n=k%2?5:8,o={d:1.2,t:.8,cols:q,ring:raw?null:C.CREAM,tile:raw?0:1,glass}; C.eggcrate(F,a,b,.2,7.4,{nx:n,ny:1,sill:0,warm:.3,...o}); C.eggcrate(F,a,b,7.4,PY-.05,{nx:n*2-(k%2?0:0),ny:1,sill:.18,warm:.15,...o}); }); posts4(O.inn(PO,.65),0,PY-.05,.65,q); if(!raw) sides(PO).forEach(([F,a,b])=>C.frieze(F,a,b,7.4,{h:.9,d:.14})); };
  const podroof=()=>C.flatroof({...PO,y:PY,over:.2,p:.9,bh:.42,cols:C.TRAV}).top;
  const bar=({glass=1,scr=[1,1,1,1],q=WHITE}={})=>{ block(MB.x0+.2,MB.x1-.2,MB.z0+.2,MB.z1-.2,PY+.1,MY,m.black); sides(MB).forEach(([F,a,b],k)=>{ for(let f=0;f<4;f++){ if(glass) H.glaze(F,a+.3,b-.3,PY+.7+f*FL,PY+(f+1)*FL+.1,Math.round((b-a)/1.4),2,{warm:.14,fr:0,d:.08}); } if(scr[k]) screen(F,a+.4,b-.4,PY+.9,MY-.5,{q,stars:q===WHITE}); }); { const L=[]; for(let f=1;f<4;f++) sides(MB).forEach(([F,a,b])=>F.bb(L,a,b,PY+f*FL,PY+f*FL+.4,0,.24,[96,116,118])); C.paving(L,MB,PY-.12,PY+.1,{t:1.9,cols:WHITE}); mesh(L); } lip(MB,PY,PY+.75,.95,q); lip(MB,MY-.45,MY,.95,q); posts4(MB,PY+.7,MY-.4,.62,q); };
  const barroof=()=>{ const o={x0:MB.x0-.6,x1:MB.x1+.3,z0:MB.z0-.6,z1:MB.z1+.6}; return C.flatroof({...o,y:MY,over:.35,p:.9,bh:.42,cols:WHITE,deck:C.TRAV,merlons:{w:1.6,h:1.15}}).top; };
  const struts=(q=WHITE)=>[1.9,14.1].forEach(z=>{ const L=[]; [[10.6,16.4],[16.9,16.4]].forEach(([a,b],i)=>L.push([bg([a,.3,z],[b,PY-.1,z],.44,.44,10),q[i]])); L.push([at(GEO(8,.55,1.6),13.6,.27,z),C.TRAV[1]],[at(GEO(2.2,.5,1.4),16.3,PY-.3,z),q[1]]); mesh(L); });
  const pavilion=({glass=1,raw=0}={})=>{ block(CV.x0+.6,CV.x1-.6,CV.z0+.6,CV.z1-.6,0,CY-.1,m.black); sides(O.inn(CV,.7)).forEach(([F,a,b],k)=>{ if(k!==2) C.eggcrate(F,a,b,.05,CY-.4,{nx:k?4:5,ny:1,d:.7,t:.5,sill:0,cols:raw?C.CONCS:C.TURQ,ring:raw?null:C.CREAM,tile:0,glass,warm:.6}); }); posts4(O.inn(CV,.35),.05,CY-.4,.35,raw?C.CONCS:C.TURQ); lip(CV,CY-.5,CY,.3,raw?C.CONCS:C.CREAM); const L=[]; C.paving(L,CV,CY-.1,CY+.06,{t:1.7,cols:C.TRAV}); mesh(L); };
  // auditorium: terrace and steps in pale stone; the flanks carry a stepped line of merlons, a band of rosettes runs round the foot
  const steps=({raw=0,burnt=0,gone=0}={})=>{ const q=burnt?C.soot(C.TRAV):raw?C.CONCS:C.TRAV,L=[],mt=burnt?m.dark:m.slab,g=burnt?1.3:.1; block(AU.x0,AS,AU.z0+g,AU.z1-g,0,AY-.1,mt); C.paving(L,{x0:AU.x0,x1:AS,z0:AU.z0,z1:AU.z1},AY-.12,AY+.08,{t:1.7,cols:q});
    for(let i=0;i<AN;i++){ const a=AS+i*sw,y=sy(i); block(a,a+sw,AU.z0+g,AU.z1-g,0,y-.1,mt); const n=7,e=(AU.z1-AU.z0-2)/n; for(let j=0;j<n;j++){ if(R()<gone) continue; const c=q[(i*2+j)%q.length]; bb(L,a+.02,a+sw+.1,y-.38,y,AU.z0+1+j*e+.03,AU.z0+1+(j+1)*e-.03,shade(c,.08)); } }
    mesh(L); const top=x=>x<=AS+.1?AY:sy(Math.min(AN-1,Math.floor((x-AS)/sw)));
    [face('z',AU.z1),C.flip(face('z',AU.z0))].forEach(F=>{ if(burnt) C.brokenwall(F,AU.x0,AU.x1,s=>top(s)*.96-Math.abs(Math.sin(s*1.3))*1.1,{kind:'trav'}); else { C.wall(F,AU.x0,AU.x1,0,AY,raw?'conc':'trav',{top:s=>Math.max(.5,AY-(s-AS>0?(s-AS)/(AU.x1-AS)*(AY-.7):0)),k:.8}); if(!raw){ C.relief(F,AU.x0+.2,AS+1.6,1.3,3.6); const M=[]; for(let i=0;i<AN;i+=1){ const a=AS+i*sw,y=sy(i)+.0; F.bb(M,a,a+sw-.05,y-.2,y+.75,-.95,.12,shade(pick(q),.08)); F.bb(M,a+sw*.25,a+sw*.72,y+.75,y+1.25,-.95,.12,shade(pick(q),.08)); } mesh(M); } } });
    if(!burnt&&!raw) C.merlons(face('z',AU.z1),AU.x0+.2,AS,AY,{w:1.15,h:.95,cols:C.TRAV}); };
  const porch=(o={})=>C.persepolis(face('x',PO.x1),AU.z0+.4,AU.z1-.2,4,AY,7.4,{d:2.9,r:.5,...o});
  const topbar=({glass=1,raw=0}={})=>{ const q=raw?C.CONCS:WHITE; block(TB.x0+1.1,TB.x1-1.1,TB.z0+1.1,TB.z1-1.1,MY,TY,m.black); { const L=[]; C.paving(L,{...TB,z1:MB.z0-.9},MY-.15,MY+.05,{t:1.7,cols:q}); mesh(L); } sides(O.inn(TB,1)).forEach(([F,a,b],k)=>C.eggcrate(F,a,b,MY+.05,TY-.05,{nx:k%2?4:9,ny:2,d:1,t:.6,sill:.16,cols:q,ring:raw?null:C.TURQ,tile:raw?0:1,glass,warm:.14})); posts4(O.inn(TB,.55),MY,TY-.05,.55,q); };
  const toproof=()=>C.flatroof({...TB,y:TY,over:.3,p:.8,bh:.42,cols:WHITE,deck:C.TRAV}).top;
  // solar canopy: white table, three rows of tilted panels
  const canopy=(y,rows=3)=>{ const S=[],P=[],o=O.inn(TB,1),h=y+2.6; for(let i=0;i<3;i++) for(let j=0;j<5;j++){ const x=o.x0+(o.x1-o.x0)*i/2,z=o.z0+(o.z1-o.z0)*j/4; S.push([bg([x,y-.3,z],[x,h,z],.17,.17,6),WHITE[0]]); } for(let i=0;i<3;i++){ const x=o.x0+(o.x1-o.x0)*i/2; bb(S,x-.16,x+.16,h-.1,h+.2,o.z0-.5,o.z1+.5,WHITE[1]); } mesh(S); const n=13,e=(o.z1-o.z0+1)/n; for(let r=0;r<rows;r++) for(let j=0;j<n;j++){ const x=o.x0+(r+.5)*(o.x1-o.x0)/3; const g=GEO(3.3,.14,e-.14); g.rotateZ(-.24); P.push([at(g,x,h+.65,o.z0-.5+(j+.5)*e),shade([40,70,104],.2)]); const f=GEO(3.5,.1,e-.02); f.rotateZ(-.24); P.push([at(f,x,h+.58,o.z0-.5+(j+.5)*e),[214,220,220]]); } if(P.length) mesh(P); };
  const core=(o={})=>{ C.badgir(KX,KZ,KY,{w:5.6,kind:'trav',slots:4,head:(KY-TY-1.2)/KY,k:1.4,tile:1,...o}); if(o.part) return; [[face('x',KC.x1),KC.z0,KC.z1],[face('z',KC.z1),KC.x0,KC.x1],[C.flip(face('x',KC.x0)),KC.z0,KC.z1],[C.flip(face('z',KC.z0)),KC.x0,KC.x1]].forEach(([F,a,b],k)=>{ [20,28.6].forEach(y=>C.frieze(F,a,b,y,{h:1.5,d:.16})); if(k!==0) C.lattice(F,(a+b)/2,24.2,2.4,5.6,{q:C.TURQ,fq:C.CREAM,size:1.2,warm:1}); }); };
  const cast=h=>C.box(KC,.2,h,'conc',{core:m.slab,k:1.3});
  const slabs=()=>{ [PO,AU,CV].forEach(o=>C.solid(o,0,.2,m.slab)); block(3.8,17.9,1.1,14.9,0,.22,m.slab); };
  return {...O,WS,screen,lip,podium,podroof,bar,barroof,struts,pavilion,steps,porch,topbar,toproof,canopy,core,cast,slabs};
};

registerBuilding({ id:'ir-office-tech', name:'Star Lattice Offices', role:'Offices for a tech firm: stacked bars in a white star lattice · 3 × 3 tiles', dist:124, ty:21, seed:309,
build(H){
  const K=kit(H), {C}=K; K.podium(); const p=K.podroof(); K.bar(); const b=K.barroof(); K.struts(); K.pavilion(); K.steps(); K.porch(); K.topbar(); const t=K.toproof(); K.canopy(t); K.core(); K.mast(KX,KZ,KY,5.2);
  C.evapcoolers(6.4,8,b,{n:3,k:1.5}); C.evapcoolers(13.2,3.6,b,{n:2,ax:'x',k:1.5}); C.pomegranate(15.0,12.4,{y:b,k:1.1}); C.watertanks(-14.6,8,p,{n:3,k:1.4}); C.evapcoolers(-14.4,-2,p,{n:2,k:1.3}); C.planter(5.4,-13.4,{kind:'cypress',y:AY+.05,w:1.1}); C.planter(5.4,-3.2,{kind:'cypress',y:AY+.05,w:1.1});
},
// 1: slabs, the core in its yellow form, first posts of the podium, the lowest steps, tiles and bars on site
build1(H){
  const K=kit(H), {C}=K; K.slabs(); K.cast(6.4); K.form(K.inn(KC,-.1),6.4,9.4); C.cframe(K.inn(PO,.5),[7.0],{y0:.2,nx:4,nz:6,upto:.6,w:.7}); C.eggcrate(H.face('x',PO.x1-1.2),4,PO.z1-1.4,.2,7.4,{nx:3,ny:1,d:1.2,t:.8,sill:0,cols:C.CONCS,ring:null,tile:0,glass:0}); C.box(AU,.2,1.5,'conc',{core:H.m.slab}); K.pallet(8,-5,1.5,C.TURQ); K.pallet(8,-8,1.5,WHITE); K.pallet(11,-5,1.5,C.TRAV); K.bars(-6,-4,.2); H.siteboard(15.6,8,0);
},
// 2: raw pointed bays below, concrete frame of the two upper bars, the overhang on props, core ahead, crane
build2(H){
  const K=kit(H), {C}=K; K.slabs(); K.podium({raw:1,glass:0}); C.roofframe({kind:'flat',...PO,y:PY,over:.2,p:.9,part:.7}); K.steps({raw:1}); K.struts(C.CONCS); K.pavilion({raw:1,glass:0}); C.cframe(MB,[1,2,3,4].map(i=>PY+i*FL),{y0:PY-.1,nx:7,nz:3,w:.6,slabs:1}); { const L=[]; C.paving(L,MB,PY-.15,PY+.1,{t:2.2,cols:C.CONCS}); H.mesh(L); } C.cframe(TB,[MY+FL,TY],{y0:MY,nx:3,nz:6,w:.55,slabs:1,props:1}); K.cast(KY-6); K.form(K.inn(KC,-.1),KY-6,KY-2.8); { const L=[]; for(let x=6.4;x<16;x+=3) for(const z of [2,14]) L.push([H.bg([x,z>8&&x<14?.2:.2,z],[x,PY-.1,z],.13,.13,6),[222,160,38]]); H.mesh(L); } K.crane(4,-1,KY+9,[1,0],13,.8); H.siteboard(17.2,8,0);
},
// 3: podium tiled, the white bar glazed with half of its lattice hung, top bar still raw, porch of columns going up, canopy without panels
build3(H){
  const K=kit(H), {C}=K; K.slabs(); K.podium({glass:0}); K.podroof(); K.bar({glass:1,scr:[0,0,1,1]}); K.screen(H.face('z',MB.z1),MB.x0+.4,MB.x1-.4,PY+.9,MY-.5,{on:(s,y)=>y<PY+6+(5-s)*.7}); K.screen(H.face('x',MB.x1),MB.z0+.4,MB.z1-.4,PY+.9,MY-.5,{on:(s,y)=>y<PY+4+(s)*.35}); C.roofframe({kind:'flat',x0:MB.x0-.6,x1:MB.x1+.3,z0:MB.z0-.6,z1:MB.z1+.6,y:MY,over:.35,p:.9,part:.7}); K.struts(); K.pavilion({glass:0}); K.steps(); K.porch({part:'frame'}); K.topbar({raw:1,glass:0}); C.roofframe({kind:'flat',...TB,y:TY,over:.3,p:.8,part:.6}); K.canopy(TY+.3,0); K.core(); K.crane(4,-1,KY+9,[1,0],13,.6); H.scaffold(H.face('z',PO.z1),-15,-7,PY-1,.2);
},
// hit: the long overhang has snapped and hangs down to the ground, its lattice torn; frames above gutted, core and porch broken
destroyed1(H){
  const K=kit(H), {C,WS}=K, {m,face,block}=H, CS=C.soot(C.TRAV), HP={cols:[...WS,...CS,...C.HEAP,[60,120,112]]}; H.scorch(-17.4,17.4,-17,17); K.slabs();
  C.box({x0:PO.x0+1.25,x1:PO.x1-1.25,z0:PO.z0+1.25,z1:PO.z1-1.25},0,PY-2.6,'conc',{core:m.dark,cols:C.soot(C.CONCS).map(q=>C.K(q,.6)),k:1.3}); K.sides(K.inn(PO,1.2)).forEach(([F,a,b],k)=>{ const n=k%2?5:8; C.eggcrate(F,a,b,.2,7.4,{nx:n,ny:1,d:1.2,t:.8,sill:0,cols:CS,ring:null,tile:0,glass:0}); C.eggcrate(F,a,b,7.4,PY,{nx:n,ny:1,d:1.2,t:.8,sill:.18,cols:CS,ring:null,tile:0,glass:0,gone:k?0:.2}); }); K.plates(K.inn(PO,1),[7.4,PY],.85,CS); K.posts(PO,3,4,()=>PY+1,1.1,CS);
  // the part of the bar that still stands on the podium
  const S={...MB,x1:4}; K.posts(S,4,3,(x,z)=>MY-2-(x+12)*.35,.6,WS); K.plates(S,[PY+FL,PY+2*FL,PY+3*FL],.72,WS); C.box({x0:S.x0+1.5,x1:S.x1-3,z0:S.z0+1.5,z1:S.z1-1.5},PY-.2,PY+5,'conc',{core:m.dark,cols:WS,k:1.3}); K.screen(face('z',MB.z1),MB.x0+.4,3.6,PY+.9,MY-.5,{q:WS,stars:1,d0:.1,on:(s,y)=>y<MY-1-(s+12)*.55+Math.sin(s*2)*1.4}); K.screen(C.flip(face('x',MB.x0)),MB.z0+.4,MB.z1-.4,PY+.9,MY-.5,{q:WS,stars:0,d0:.1});
  // the overhang, hinged at the podium edge
  K.tip(()=>{ const o={x0:0,x1:11.6,z0:-6.6,z1:6.6}; C.solid(o,0,8,m.dark,-.8); K.lip(o,-.1,.6,.1,WS); K.lip(o,8,8.5,.1,WS); K.sides(o).forEach(([F,a,b])=>K.screen(F,a+.2,b-.2,.6,8,{q:WS,stars:1,d0:.05,on:(s,y)=>H.R()>.16})); K.plates(K.inn(o,.2),[8.5],.75,WS); },[4.0,PY-2.4,8],[0,0,-.62]);
  C.box({x0:TB.x0+1.6,x1:-4,z0:TB.z0+2,z1:-3},PY-.2,MY-5,'conc',{core:m.dark,cols:CS,k:1.3}); K.posts({...TB,z1:2},3,4,(x,z)=>TY-1-(x+10)*.8,.55,WS); K.plates({...TB,z1:1},[PY+FL,PY+2*FL,MY,MY+FL],.62,WS); K.core({part:'broken'}); K.steps({burnt:1,gone:.08}); K.porch({part:'broken'}); K.rub(4,17,0,16.4,5,190,{ember:.06,...HP}); K.rub(-15,3,-15,15,PY,110,{y:0,...HP}); K.rub(5,17,-14,-2,3,60,HP); C.sherds(3,17,-14,16,90,{h:4,k:1.6}); H.trim(face('z',MB.z1+.5),-12,-8,MY-2.4,.4);
},
// low heap: the steps with the feet of the columns, a stump of the core, torn sheets of the white lattice across the rubble
destroyed2(H){
  const K=kit(H), {C,WS}=K, {m}=H, CS=C.soot(C.TRAV), HG={cols:[...WS,...CS,...C.TRAV.map(q=>C.K(q,.85)),C.TURQ[1]]}; H.scorch(-17.4,17.4,-17,17); K.slabs(); K.sides(PO).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>3.2+Math.sin(s*.6+k*2)*2.4,{kind:'trav',t:1.1})); C.solid(KC,.2,9,m.dark,-.5); K.sides(KC).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>13-k*1.3-Math.abs(s-(a+b)/2)*.5,{kind:'trav',t:.6}));
  K.steps({burnt:1,gone:.2}); [-13.4,-10,-6.6,-3.2].forEach((z,i)=>C.bullcolumn(5.8,z,AY-.3,AY+[4.4,6,3.2,5][i],{r:.5,part:'broken'})); K.rub(-16.4,4,-15.4,15.4,5.4,420,HG); K.rub(4,17,0,15.6,3.4,220,HG); C.sherds(-14,16,-14,15,150,{h:4,k:1.8});
  [[[4.5,3.6,8],[-1.28,.2,.06],12,8],[[-7,5.6,6],[-1.2,-.4,-.1],9,7]].forEach(([p,r,w,h])=>K.tip(()=>K.screen(H.face('z',0),-w/2,w/2,-h/2,h/2,{q:WS,d0:0}),p,r));
}});
}
