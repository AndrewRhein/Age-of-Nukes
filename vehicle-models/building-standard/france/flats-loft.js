// French warehouse lofts (fr-flats-loft), 4 × 4 tiles: the same plan as `flats-loft`. Kept: the long six-storey brick block with deep arched windows
// between piers, the roof terrace with its pool, the glazed storey on the roof, the gabled boiler house on the sunlit side that is now the lobby, the
// tall round chimney beside it, and the steel balconies.
// French: a spinning mill of the north, as at Roubaix. Orange-red brick with cream stone bands and copings, wide segmental windows in thin steel frames,
// a row of saw-tooth rooflights with glass, brick gables and zinc slopes in place of the penthouse, a slate roof on the boiler house, a glass and
// iron canopy, and the old word FILATURE on the gable.
{
// ---------- shared by every state (metres) ----------
const MX0=-13.8, MX1=10, MZ0=-19.8, MZ1=19.8;    // mill block
const G0=5.2, FH=4.2, NF=5, ME=G0+NF*FH;          // tall ground floor, five loft floors, eave
const FLR=Array.from({length:NF},(_,i)=>G0+i*FH);
const MXC=(MX0+MX1)/2, PT=ME+1.25;                // top of the parapet round the roof terrace
const TN=5, TZ0=-18.2, TW=5.3, TX0=-11.6, TX1=8.0, TL=1.2, TH=4.5;   // saw-tooth rooflights: number, start, depth, ends in x, low wall, height
const AX0=MX1, AX1=19.8, AZ0=-6, AZ1=12, AE=15, AR=4.4, AZC=(AZ0+AZ1)/2;   // boiler house, ridge along x
const CX=16, CZ=-11.6, CB=7.4, CH=46, CR0=1.85, CR1=1.25, PH=2.2;          // chimney: centre, plinth top, top, radii, half plinth
const BANDS=[1.3,...FLR.map(y=>y+.35)], WW=3.0, WH=3.0;                    // pale brick courses, loft windows
const BR=[[204,120,82],[192,108,72],[214,133,94],[180,97,65],[208,126,87]];
const IRON=[42,46,50], DK=[52,60,66], LT=[255,226,160], WOOD=[[160,124,88],[146,112,80],[172,134,96]];
const roofs=()=>({ boil:{x0:AX0-1,x1:AX1-.45,z0:AZ0,z1:AZ1,y:AE,h:AR,over:.5,kind:'gable',ax:'x',gable:'brick',gcols:BR,mat:'slate'} });
const slopeT=i=>{ const a=TZ0+i*TW,b=a+TW; return {kind:'lean',A:[TX0-.2,ME+TL+.12,a+.05],B:[TX1+.2,ME+TL+.12,a+.05],C:[TX1+.2,ME+TH+.12,b+.1],D:[TX0-.2,ME+TH+.12,b+.1],mat:'zinc',band:0,s:.6}; };
const aslope=z=>AE+AR*(1-Math.abs(z-AZC)/((AZ1-AZ0)/2+.5));
const astep=z=>aslope(z)+1.0;      // brick gable of the boiler house, standing above its roof

function kit(H){
  const C=FR(H), {THREE,m,PI,at,bg,cy,bb,shade,pick,face,mesh,add,GEO,block,glaze}=H, flip=C.flip, PB=C.CREAM, FX=face('x',MX1),FZ=face('z',MZ1),AF=face('x',AX1),AG=face('z',AZ1);
  const bays=(s0,s1,w=5.2)=>C.spread(s0+.5,s1-.5,Math.round((s1-s0-1)/w));
  const dark=(F,P,w,h)=>{ const k=[]; P.forEach(([s,y])=>F.bb(k,s-w/2,s+w/2,y,y+h,0,.05,[18,18,18])); if(k.length) mesh(k); };
  // the mill wall up to y1: arched windows, pale bands, piers. glass 0 = open black holes
  const facade=(F,s0,s1,y1,{gw=1,skip=[],glass=1,from=0,warm=.13,pier=1,rough=0}={})=>{ const S=bays(s0,s1),ok=(s,y)=>!skip.some(([a,b,c,d])=>s>a-1&&s<b+1&&y>c-1&&y<d), P=FLR.filter(y=>y>from-.1&&y+FH<y1+.2).flatMap(y=>S.map(s=>[s,y+.75])), G=gw&&from<1?S.filter(s=>ok(s,1.6)).map(s=>[s,.75]):[];
    if(glass){ if(P.length) C.archwins(F,P,WW,WH,{rise:.65,nx:4,ny:3,cols:BR,q:[58,72,70],ring:C.CREAM,warm,rw:.36,rd:.3}); if(G.length) C.archwins(F,G,WW,3.8,{rise:.8,nx:4,ny:3,cols:BR,q:[58,72,70],ring:C.CREAM,warm:.3,rw:.36,rd:.3}); } else { dark(F,P,WW,WH-.25); dark(F,G,WW,3.5); }
    const hs=[...(glass?C.archholes(P,WW,WH):P.map(([s,y])=>[s-WW/2,s+WW/2,y,y+WH-.25])),...(glass?C.archholes(G,WW,3.8):G.map(([s,y])=>[s-WW/2,s+WW/2,y,y+3.5])),...skip]; const bands=rough?[]:BANDS.filter(b=>b>from&&b<y1-.4); if(from<1) C.rustic(F,s0+.02,s1-.02,.02,.75,{h:.37,holes:skip}); C.brick(F,s0+.02,s1-.02,Math.max(.75,from),y1,{cols:BR,bands,holes:hs,h:.52,len:1.25});
    if(pier) [s0+.42,...S.slice(1).map((s,i)=>(s+S[i])/2),s1-.42].forEach(s=>C.brick(F,s-.42,s+.42,Math.max(.75,from),y1-.05,{cols:BR,bands,len:.84,h:.52,d1:.48})); };
  // toothed brick cornice under an eave, team strip below it where the roof brings none
  const teeth=(F,s0,s1,y,team=1)=>{ const L=[]; for(let s=s0+.15;s<s1-.2;s+=.72) F.bb(L,s,s+.38,y-1.0,y-.5,0,.5,shade(PB[0],.12)); const n=Math.round((s1-s0)/1.5); for(let i=0;i<n;i++) F.bb(L,s0+(s1-s0)*i/n+.02,s0+(s1-s0)*(i+1)/n-.02,y-.5,y-.05,0,.62,shade(pick(BR),.12)); mesh(L); if(team) H.trim(F,s0+.2,s1-.2,y-1.3,.5); };
  // stepped gable standing in front of a roof, with a round window, pale copings and small pinnacles
  const gablewall=(F,s0,s1,y0,top,c,cy0,r,{raw=0}={})=>{ const pd=F.p+.1*(F.sg||1),e=(s1-s0)/24,L=[]; let a=s0; while(a<s1-.01){ let b=a+e; while(b<s1-.01&&Math.abs(top(b+e/2)-top(a+e/2))<.01) b+=e; const h=top(a+e/2); F.bx(a,b,y0,h,-.5,0,m.slab); if(!raw) F.bar(L,[a,top(a)+.1],[b,top(b)+.1],.36,.34,shade(PB[0],.06)); a=b; } if(!raw){ [s0+.5,s1-.5].forEach(s=>{ F.bb(L,s-.55,s+.55,y0+.2,top(s)+1.0,-.6,.3,shade(pick(BR),.08)); F.bb(L,s-.7,s+.7,top(s)+1.0,top(s)+1.35,-.75,.45,shade(PB[1],.06)); }); F.bb(L,c-.6,c+.6,top(c)-.4,top(c)+.9,-.6,.4,shade(PB[0],.06)); F.bb(L,c-.8,c+.8,top(c)+.9,top(c)+1.2,-.75,.55,shade(PB[1],.06)); }
    C.brick(F,s0+.02,s1-.02,y0,top(c),{cols:BR,h:.52,len:1.1,top,bands:raw?[]:[y0+.9],holes:[[c-r,c+r,cy0-r,cy0+r]]}); if(!raw){ mesh(L); C.brick(F.sg<0?face(F.ax,F.p+.5):flip(face(F.ax,F.p-.5)),s0+.02,s1-.02,y0,top(c),{cols:BR,h:.52,len:1.1,top}); }
    const W=[],G=[]; F.bb(W,c-r,c+r,cy0-r,cy0+r,0,.1,shade(BR[1],.05)); for(let i=0;i<20;i++){ const q=i/20*2*PI,p=(i+1)/20*2*PI,R=r-.12; F.bar(W,[c+Math.cos(q)*R,cy0+Math.sin(q)*R],[c+Math.cos(p)*R,cy0+Math.sin(p)*R],.36,.34,shade(raw?pick(BR):PB[i%3],.1)); } const ds=new THREE.CylinderGeometry(r-.25,r-.25,.14,20); F.ax==='x'?ds.rotateZ(PI/2):ds.rotateX(PI/2); F.ax==='x'?ds.translate(pd,cy0,c):ds.translate(c,cy0,pd); raw?add(ds,m.black):mesh([[ds,[104,150,158]]],m.pane); if(!raw){ [-.33,.33].forEach(o=>{ F.bb(W,c+o*r-.05,c+o*r+.05,cy0-r*.8,cy0+r*.8,.1,.24,[58,72,70]); F.bb(W,c-r*.8,c+r*.8,cy0+o*r-.05,cy0+o*r+.05,.1,.24,[58,72,70]); }); } mesh(W); };
  // steel balcony with a timber deck
  const balcony=(L,F,s,y,w=3.5,d=1.35)=>{ F.bb(L,s-w/2,s+w/2,y-.24,y,.1,d,IRON); for(let k=0;k<3;k++) F.bb(L,s-w/2+.05,s+w/2-.05,y,y+.06,.15+k*(d-.2)/3,.1+(k+1)*(d-.2)/3,shade(pick(WOOD),.2)); F.bb(L,s-w/2,s+w/2,y+1.04,y+1.14,d-.1,d,IRON); for(let q=s-w/2;q<=s+w/2+.01;q+=w/9) F.bb(L,q-.035,q+.035,y,y+1.05,d-.08,d-.01,IRON); [s-w/2,s+w/2].forEach(q=>{ F.bb(L,q-.05,q+.05,y+1.04,y+1.14,.1,d,IRON); F.bb(L,q-.04,q+.04,y+.5,y+.58,.1,d,IRON); }); };
  // brick parapet with a cream coping round the flat roof
  const parapet=(raw=0)=>{ block(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,ME-.3,ME+.02,m.deck); const L=[]; [[FX,MZ0,MZ1],[flip(face('x',MX0)),MZ0,MZ1],[FZ,MX0,MX1],[flip(face('z',MZ0)),MX0,MX1]].forEach(([F,a,b],i)=>{ F.bx(a,b,ME-.05,PT-.02,-.5,-.02,m.slab); C.brick(F,a+.02,b-.02,ME-.02,PT,{cols:BR,h:.42,len:1.25}); if(raw) return; const n=Math.round((b-a)/1.6); for(let k=0;k<n;k++) F.bb(L,a-.1+(b-a+.2)*k/n+.015,a-.1+(b-a+.2)*(k+1)/n-.015,PT,PT+.26,-.62,.3,shade(PB[k%3],.06)); }); if(L.length) mesh(L); };
  // saw-tooth rooflights: brick gable ends, steel windows on the front of each tooth, zinc behind. part 'done' | 'frame' | 'half'
  const sheds=(part='done')=>{ const L=[],I=[]; for(let i=0;i<TN;i++){ const a=TZ0+i*TW,b=a+TW-.05,bare=part==='frame'||part==='half'&&i>1,y=s=>ME+TL+(TH-TL)*(s-a)/(b-a);
      if(bare){ for(let k=0;k<=5;k++){ const x=TX0+.2+(TX1-TX0-.4)*k/5,q=()=>shade(pick(H.PRIMER),.15); L.push([bg([x,ME,b],[x,ME+TH,b],.14,.14,4),q()],[bg([x,ME,a],[x,ME+TL,a],.14,.14,4),q()],[bg([x,ME+TL,a],[x,ME+TH,b],.14,.14,4),q()]); } [[TL,a],[TH,b],[(TL+TH)/2,(a+b)/2]].forEach(([h,z])=>L.push([bg([TX0+.2,ME+h,z],[TX1-.2,ME+h,z],.12,.12,4),shade(H.PRIMER[0],.15)])); continue; }
      const g=H.extrude([[a,ME],[b,ME],[b,ME+TH-.05],[a,ME+TL-.05]],TX1-TX0-.1,m.slab,0,H.root,0); g.rotation.y=-PI/2; g.position.x=MXC*0+(TX0+TX1)/2; [face('x',TX1),flip(face('x',TX0))].forEach(F=>{ C.brick(F,a+.02,b-.02,ME,ME+TH,{cols:BR,h:.46,len:1.1,top:y}); F.bar(L,[a,y(a)+.12],[b,y(b)+.12],.34,.34,shade(PB[0],.06)); F.bb(L,b-.5,b+.02,ME+TL,ME+TH+.3,.02,.3,shade(PB[1],.06)); });
      const F=face('z',b); F.bb(L,TX0,TX1,ME,ME+.95,0,.12,shade(BR[1],.06)); F.bb(L,TX0,TX1,ME+.95,ME+1.12,0,.24,shade(PB[0],.05)); glaze(F,TX0+.3,TX1-.3,ME+1.15,ME+TH-.3,15,3,{warm:part==='done'?.32:0,d:.1,fr:0}); for(let k=0;k<=5;k++){ const s=TX0+.2+(TX1-TX0-.4)*k/5; F.bb(I,s-.12,s+.12,ME+1.1,ME+TH-.15,0,.26,[58,72,70]); } F.bb(L,TX0-.1,TX1+.1,ME+TH-.3,ME+TH+.05,0,.3,shade(C.ZINC[2],.06)); C.seamroof(slopeT(i)); } if(L.length) mesh(L); if(I.length) mesh(I); };
  // terrace at the front end: larch boards, plunge pool with a stone rim, planters, stair head
  const terrace=()=>{ const L=[],W=[],G=[],z0=TZ0+TN*TW+.4,z1=MZ1-.6,x0=MX0+.6,x1=MX1-.6; for(let z=z0,j=0;z<z1-.1;z+=.5,j++) for(let x=x0-(j%2)*1.4;x<x1;x+=2.8) bb(L,Math.max(x,x0)+.02,Math.min(x+2.78,x1),ME,ME+.14,z,z+.46,shade(pick(WOOD),.16));
    const p=[-5.6,3.6,z0+2.2,z1-1.6]; [[p[0]-.5,p[1]+.5,p[2]-.5,p[2]],[p[0]-.5,p[1]+.5,p[3],p[3]+.5],[p[0]-.5,p[0],p[2],p[3]],[p[1],p[1]+.5,p[2],p[3]]].forEach(q=>bb(L,q[0],q[1],ME+.1,ME+.5,q[2],q[3],shade(PB[1],.05))); for(let i=0;i<8;i++) for(let j=0;j<5;j++) bb(W,p[0]+(p[1]-p[0])*i/8+.02,p[0]+(p[1]-p[0])*(i+1)/8-.02,ME+.1,ME+.34,p[2]+(p[3]-p[2])*j/5+.02,p[2]+(p[3]-p[2])*(j+1)/5-.02,shade([116,196,204],.1));
    [[5.2,z0+1,3.2,1],[x1-1.0,z0+3.6,1,4.6]].forEach(([x,z,w,d])=>{ bb(L,x,x+w,ME+.1,ME+.75,z,z+d,shade(C.ZINC[1],.06)); H.bush(G,x+w/2,ME+.8,z+d/2,w*.42,.4,d*.42,Math.round(w*d*3)); });
    const s=[x0+.6,x0+4.4,z0+1.6,z0+5.2],y=ME+3.1; block(...s,ME,y,m.slab); [[face('x',s[1]),s[2],s[3]],[face('z',s[3]),s[0],s[1]],[flip(face('x',s[0])),s[2],s[3]],[flip(face('z',s[2])),s[0],s[1]]].forEach(([F,a,b],i)=>{ C.brick(F,a,b,ME+.1,y,{cols:BR,h:.46,holes:i?[]:[[a+1.1,b-1.1,0,ME+2.4]]}); }); face('x',s[1]).bx(s[2]+1.15,s[3]-1.15,ME+.14,ME+2.35,0,.1,m.dark); bb(L,s[0]-.25,s[1]+.25,y,y+.24,s[2]-.25,s[3]+.25,shade(PB[0],.05)); C.seamroof({x0:s[0],x1:s[1],z0:s[2],z1:s[3],y:y+.2,h:.9,over:.1,kind:'hip',mat:'zinc',band:0,s:.5});
    mesh(L); mesh(W,m.pane); mesh(G,m.leaf); };
  // round brick chimney with pale rings and a corbelled crown
  const rr=y=>CR0+(CR1-CR0)*(y-CB)/(CH-CB);
  const chimney=(y0,top,{cap=1,rag=0,cols=BR,pale=PB}={})=>{ const L=[],n=16; let j=0; for(let y=y0;y<top-.05;y+=.95,j++){ const yy=Math.min(top,y+.95),r=rr(y+.5),k=Math.floor((y-CB)/.95),band=k%8===5||k===Math.floor((CH-3.4-CB)/.95); for(let i=0;i<n;i++){ if(rag&&y>top-rag*(.5+.5*Math.sin(i*1.9))) continue; const t=(i+(j%2)/2)/n*2*PI,o=band?.1:0; L.push([at(GEO(2*(r+o)*Math.tan(PI/n)-.05,yy-y-.05,.26),CX+Math.sin(t)*(r+o),(y+yy)/2,CZ+Math.cos(t)*(r+o),0,t,0),shade(pick(band?pale:cols),band?.1:.2)]); } } add(new THREE.CylinderGeometry(rr(top)-.05,rr(y0)-.05,top-y0-rag,16),m.black,CX,(y0+top-rag)/2,CZ);
    if(cap){ [[0,.45,.2,0],[.45,1.0,.42,1],[1.0,1.7,.62,0],[1.7,2.0,.74,1]].forEach(([a,b,o,p])=>{ for(let i=0;i<n;i++){ const t=i/n*2*PI,r=CR1+o-.1; L.push([at(GEO(2*(CR1+o)*Math.tan(PI/n)-.03,b-a-.03,.4),CX+Math.sin(t)*r,CH+(a+b)/2,CZ+Math.cos(t)*r,0,t,0),shade(p?PB[0]:pick(BR),.1)]); } }); add(cy(CR1-.1,CR1-.1,.2,16),m.black,CX,CH+1.75,CZ); add(cy(rr(CH-1.6)+.24,rr(CH-1.6)+.24,.9,18),m.team,CX,CH-1.5,CZ); L.push([bg([CX+CR1+.6,CH+1.2,CZ],[CX+CR1+.6,CH+5,CZ],.06,.05,4),IRON]);
      for(let y=CB+1;y<CH;y+=.6){ const r=rr(y)+.42; L.push([at(GEO(.7,.08,.1),CX+r*.707,y,CZ+r*.707,0,PI/4,0),IRON]); } [-.32,.32].forEach(o=>L.push([bg([CX+(rr(CB)+.42)*.707+o*.707,CB+.6,CZ+(rr(CB)+.42)*.707-o*.707],[CX+(rr(CH)+.42)*.707+o*.707,CH,CZ+(rr(CH)+.42)*.707-o*.707],.05,.05,4),IRON])); } mesh(L); };
  const plinth=(h=CB,burnt=0)=>{ const x0=CX-PH,x1=CX+PH,z0=CZ-PH,z1=CZ+PH; block(x0+.02,x1-.02,z0+.02,z1-.02,0,h,m.slab); [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]].forEach(([F,a,b])=>{ if(burnt){ C.brokenwall(F,a,b,s=>h,{kind:'brick',cols:C.burn(BR),t:.3,rough:.5}); return; } C.rustic(F,a,b,.02,.75,{h:.37}); C.brick(F,a,b,.75,h,{cols:BR,bands:[1.3,h-1.6]}); if(h===CB){ C.stringcourse(F,a-.1,b+.1,CB,{h:.6,d:.4,q:PB[0]}); } }); };
  return {C,flip,FX,FZ,AF,AG,facade,teeth,gablewall,balcony,parapet,sheds,terrace,chimney,plinth,bays,dark,RF:roofs(C),
    entry:[AZC-2.3,AZC+2.3,0,3.9], street:[-3.6,-.2,0,3.9]}; }
const AW=[[AZC,4.9]], AS=[[AZ0+2.9,4.9],[AZ1-2.9,4.9]], ASD=[AX0+2.7,AX1-2.6].flatMap(s=>[[s,1.6],[s,8.2]]);

registerBuilding({ id:'fr-flats-loft', name:'French Mill Lofts', role:'Converted northern spinning mill · 4 × 4 tiles', dist:114, ty:18, seed:211,

build(H){
  const {m,PI,bg,cy,bb,bx,shade,face,trim,glaze,mesh,block,pipe,stairs,tufts}=H, K=kit(H), {C,flip,FX,FZ,AF,AG,facade,balcony,RF}=K, PB=C.CREAM, L=[],Q=[],I=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.28,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  // ---------- the mill: six storeys of arched windows, stepped gable, grey roof with a glass lantern ----------
  { block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); facade(FX,MZ0,MZ1,ME+.05); facade(FZ,MX0,MX1,ME+.05,{skip:[K.street]}); facade(flip(face('x',MX0)),MZ0,MZ1,ME+.05,{gw:0}); facade(flip(face('z',MZ0)),MX0,MX1,ME+.05);
    K.parapet(); K.teeth(FX,MZ0,MZ1,ME+.62); K.teeth(FZ,MX0,MX1,ME+.62); K.teeth(flip(face('x',MX0)),MZ0,MZ1,ME+.62,0); K.teeth(flip(face('z',MZ0)),MX0,MX1,ME+.62,0); K.sheds(); K.terrace();
    // street door under a steel canopy
    const [a,b]=K.street,c=(a+b)/2; FZ.bx(a+.1,b-.1,.1,3.6,0,.12,m.black); glaze(FZ,a+.2,b-.2,.15,3.4,3,2,{warm:.5,fr:0}); C.marquise(FZ,a-.5,b+.5,4.2,{d:1.3}); lampAt(FZ,a-.7,3.0); lampAt(FZ,b+.7,3.0); stairs(FZ,a,b,0,2,.14,.45,C.STONE);
    const S=K.bays(MX0,MX1),T=K.bays(MZ0,MZ1); FLR.slice(1).forEach((y,i)=>{ [S[0],S[S.length-1]].forEach(s=>balcony(I,FZ,s,y+.6)); T.forEach((s,j)=>{ if((s>AZ1+1||s<AZ0-1)&&j%2===0||y>AE+4&&j%2===0) balcony(I,FX,s,y+.6); }); }); C.downpipe(FX,[MZ0+.2,MZ1-.2],.2,ME-1.2,{d:.66}); }

  // ---------- boiler house, now the lobby: stepped gable, tall arched windows, the sign ----------
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const o={cols:BR,q:[58,72,70],ring:C.CREAM,rw:.44,rd:.36}; C.archwins(AF,AW,4.8,8.6,{...o,nx:5,ny:5,warm:.25}); C.archwins(AF,AS,2.6,7.2,{...o,nx:3,ny:4,warm:.2}); const hs=[...C.archholes(AW,4.8,8.6),...C.archholes(AS,2.6,7.2),K.entry]; C.rustic(AF,AZ0,AZ1,.02,.75,{h:.37,holes:[K.entry]}); C.brick(AF,AZ0+.02,AZ1-.02,.75,AE,{cols:BR,bands:[1.3,4.4],holes:hs}); [AZ0+.45,AZ0+5.55,AZ1-5.55,AZ1-.45].forEach(s=>C.brick(AF,s-.45,s+.45,.75,AE-.9,{cols:BR,len:.9,d1:.5,bands:[1.3,4.4,13]}));
    K.teeth(AF,AZ0,AZ1,AE+.4); K.gablewall(AF,AZ0,AZ1,AE+.3,astep,AZC,AE+4.3,.8); C.hsign(face('x',AX1+.2),AZC,AE+1.5,'FILATURE',{size:1.45,pad:.4});
    // glass doors under a steel canopy
    AF.bx(AZC-2.2,AZC+2.2,.1,3.7,0,.12,m.black); glaze(AF,AZC-2.0,AZC+2.0,.15,3.5,4,2,{warm:.5,fr:0}); C.marquise(AF,AZC-3.2,AZC+3.2,4.35,{d:1.4}); lampAt(AF,AZC-2.9,3.0); lampAt(AF,AZC+2.9,3.0); stairs(AF,AZC-2.4,AZC+2.4,0,2,.14,.4,C.STONE);
    C.archwins(AG,ASD,2.4,4.6,{...o,rise:.55,nx:3,ny:3}); C.rustic(AG,AX0,AX1,.02,.75,{h:.37}); C.brick(AG,AX0+.02,AX1-.02,.75,AE,{cols:BR,bands:[1.3,7.2],holes:C.archholes(ASD,2.4,4.6)}); [AX0+.9,(AX0+AX1)/2,AX1-.45].forEach(s=>C.brick(AG,s-.42,s+.42,.75,AE-1,{cols:BR,len:.84,d1:.48,bands:[1.3,7.2]})); K.teeth(AG,AX0+.4,AX1,AE-.05,0); const B=flip(face('z',AZ0)); C.brick(B,AX0+.02,AX1-.02,.02,AE,{cols:BR,bands:[1.3,7.2]}); K.teeth(B,AX0+.4,AX1,AE-.05,0); C.seamroof(RF.boil); [13,16.4].forEach(x=>C.lucarne(RF.boil,'z+',x,{t:.2,w:1.5,h:1.5}));
    pipe(I,[[AX0+5,AE-3.4,AZ0-.1],[AX0+5,AE-3.4,CZ],[CX-1.4,AE-3.4,CZ]],.5,[84,90,94]); }

  // ---------- chimney ----------
  K.plinth(); face('x',CX+PH).bx(CZ-.6,CZ+.6,.3,2.3,.05,.24,m.dark); bb(L,CX-PH-.3,CX+PH+.3,CB,CB+.35,CZ-PH-.3,CZ+PH+.3,shade(PB[1],.08)); K.chimney(CB+.35,CH);
  mesh(L); mesh(Q,m.sign); mesh(I); tufts([[AX1+.6,AZ0-1],[MX1+.6,MZ1-.6],[AX1+.5,AZ1+.6],[-13,20.8],[CX+2.8,CZ+2.6]]);
},

// 1: slabs, granite foot, first brick piers, chimney plinth begun, bricks and timber on site
build1(H){
  const {m,block,face,steelframe,siteboard,mesh,bb,shade,pick,YEL}=H, K=kit(H), {C,FX,FZ,AF}=K, P=[];
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); [[FX,MZ0,MZ1],[FZ,MX0,MX1],[AF,AZ0,AZ1]].forEach(([F,a,b])=>C.rustic(F,a,b,.02,.75,{h:.37})); K.plinth(3.2);
  steelframe(MX0+.4,MX1-.6,MZ0+.4,MZ1-1.2,ME,{nx:4,nz:8,floors:6,upto:.2}); const S=K.bays(MX0,MX1); [MX0+.45,...S.slice(1).map((s,i)=>(s+S[i])/2),MX1-.45].forEach((s,i)=>{ const h=[4.2,3.6,3.9,2.9,2.4,3.3][i%6]; FZ.bx(s-.6,s+.6,.4,h,-.5,0,m.slab); C.brick(FZ,s-.62,s+.62,.75,h,{cols:BR,len:.8,d1:.2,bands:[1.3]}); });
  [[13,-1],[13,1.6],[16,-1],[2,-16.6]].forEach(([x,z])=>{ bb(P,x-1,x+1,.38,.56,z-1,z+1,[170,130,82]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(P,x-.95+i*.48,x-.5+i*.48,.56,1.6,z-.95+j*.48,z-.5+j*.48,shade(pick(BR),.2)); }); for(let k=0;k<6;k++) bb(P,11.4,19,.4+(k>>1)*.42,.8+(k>>1)*.42,6+(k%2)*.7,6.55+(k%2)*.7,shade(pick(C.WOOD),.2)); [[MX1-.4,MZ1-.4],[MX0+.4,MZ1-.4]].forEach(([x,z])=>bb(P,x-.12,x+.12,.4,2,z-.12,z+.12,YEL)); mesh(P); siteboard(18.4,9.6,.38);
},

// 2: brick shell up to the third loft floor, iron frame above it with bare rafters, boiler house framed, chimney half way up, crane
build2(H){
  const {m,block,face,steelframe,siteboard,scaffold,mesh,bb,bg,at,GEO,shade,pick,lattice,add,cy,YEL}=H, K=kit(H), {C,flip,FX,FZ,AF,AG,facade,RF}=K, y=FLR[2];
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); steelframe(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,ME,{nx:4,nz:8,floors:6}); [...FLR,ME].forEach((y,k)=>H.bx(MX0+.6,MX1-.6,y-.42,y-.12,MZ0+.6,MZ1-.6,m.deck)); K.sheds('frame');
  block(MX0,MX1,MZ1-.6,MZ1,.1,y,m.slab); block(MX1-.6,MX1,MZ0,MZ1,.1,y,m.slab); facade(FZ,MX0,MX1,y,{glass:0,skip:[K.street]}); FZ.bx(K.street[0],K.street[1],.1,3.9,0,.05,m.black); facade(FX,MZ0,MZ1,y,{glass:0});
  steelframe(AX0+.4,AX1-.6,AZ0+.6,AZ1-.6,AE,{nx:2,nz:3,floors:3}); C.roofframe({...RF.boil,step:1.8}); block(AX1-.6,AX1,AZ0,AZ1,.1,4.4,m.slab); AF.bx(K.entry[0],K.entry[1],.1,3.9,0,.05,m.black); C.brick(AF,AZ0,AZ1,.05,4.4,{cols:BR,bands:[1.3],holes:[K.entry]});
  scaffold(FZ,MX0+.3,MX1-.3,FLR[3],.5); scaffold(FX,AZ1+.6,MZ1-.3,FLR[2],.5); K.plinth(); K.chimney(CB,27,{cap:0});
  { const R=[]; for(let i=0;i<16;i++){ const t=i/16*2*Math.PI; R.push([at(GEO(1.1,.12,.9),CX+Math.sin(t)*2.05,26.2,CZ+Math.cos(t)*2.05,0,t,0),[196,150,92]],[bg([CX+Math.sin(t)*2.4,26.2,CZ+Math.cos(t)*2.4],[CX+Math.sin(t)*2.4,27.3,CZ+Math.cos(t)*2.4],.05,.05,4),YEL]); } mesh(R); }
  { const L=[],X=-2,Z=-2,top=ME+13,Yq=[222,160,38]; lattice(L,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); lattice(L,[X,top+1,Z+5.6],[X,top+1,Z-17.4],[1,0,0],[0,1,0],.62,Yq,.11); bb(L,X-1.6,X+1.6,0,.6,Z-1.6,Z+1.6,[150,148,142]); bb(L,X-1,X+1,top-.6,top+1.4,Z+3.6,Z+5.8,[176,174,168]); bb(L,X+.6,X+2.2,top-1.8,top+.2,Z-.8,Z+.8,Yq); [[Z-16,top+1.6],[Z+5,top+1.6]].forEach(q=>L.push([bg([X,top+5.4,Z],[X,q[1],q[0]],.07,.07,4),[60,54,44]])); L.push([bg([X,top+1.6,Z],[X,top+5.4,Z],.2,.2,4),Yq]);
    const hz=Z-13,hy=ME+7; L.push([bg([X,top+.4,hz],[X,hy+.4,hz],.05,.05,4),[40,40,40]]); for(let k=0;k<4;k++) bb(L,X-2.4,X+2.4,hy-.4+(k>>1)*.4,hy+(k>>1)*.4,hz-.6+(k%2)*.6,hz-.15+(k%2)*.6,shade(pick(C.WOOD),.2)); mesh(L); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); } siteboard(18.4,9.6,.38);
},

// 3: walls and most windows done, top storey still open, roof half sheeted, no lantern glass, plain gables, chimney waiting for its crown
build3(H){
  const {m,block,face,steelframe,siteboard,scaffold,mesh,bg,at,GEO,shade,pick}=H, K=kit(H), {C,flip,FX,FZ,AF,AG,facade,RF}=K, y=FLR[4], o={warm:0};
  block(MX0,MX1,MZ0,MZ1,0,ME-.05,m.slab); [[FX,MZ0,MZ1,{}],[FZ,MX0,MX1,{skip:[K.street]}],[flip(face('x',MX0)),MZ0,MZ1,{gw:0}],[flip(face('z',MZ0)),MX0,MX1,{}]].forEach(([F,a,b,e])=>{ facade(F,a,b,y,{...o,...e}); facade(F,a,b,ME-.02,{from:y,glass:0,rough:1}); }); FZ.bx(K.street[0],K.street[1],.1,3.9,0,.05,m.black);
  K.parapet(1); K.sheds('half');
  scaffold(FX,MZ0+.3,AZ0-.6,ME-1,.6); scaffold(FX,AZ1+.6,MZ1-.3,ME-1,.6);
  block(AX0,AX1,AZ0,AZ1,0,AE-.05,m.slab); C.archwins(AF,AW,4.8,8.6,{cols:BR,nx:5,ny:5,q:[58,72,70],ring:C.CREAM,warm:0}); K.dark(AF,AS,2.6,6.6); AF.bx(K.entry[0],K.entry[1],.1,3.9,0,.05,m.black); C.brick(AF,AZ0,AZ1,.05,AE+.3,{cols:BR,bands:[1.3,4.4],holes:[...C.archholes(AW,4.8,8.6),...AS.map(([s,y])=>[s-1.3,s+1.3,y,y+6.6]),K.entry]}); K.gablewall(AF,AZ0,AZ1,AE+.3,astep,AZC,AE+4.3,.8,{raw:1}); K.dark(AG,ASD,2.4,4.2); C.brick(AG,AX0,AX1,.05,AE,{cols:BR,bands:[1.3,7.2],holes:ASD.map(([s,y])=>[s-1.2,s+1.2,y,y+4.2])}); C.brick(flip(face('z',AZ0)),AX0,AX1,.05,AE,{cols:BR}); C.roofframe({...RF.boil,part:.5});
  K.plinth(); K.chimney(CB,CH-4,{cap:0}); { const R=[]; for(let i=0;i<16;i++){ const t=i/16*2*Math.PI; R.push([at(GEO(1.1,.12,.9),CX+Math.sin(t)*1.75,CH-4.8,CZ+Math.cos(t)*1.75,0,t,0),[196,150,92]],[bg([CX+Math.sin(t)*2.1,CH-4.8,CZ+Math.cos(t)*2.1],[CX+Math.sin(t)*2.1,CH-3.7,CZ+Math.cos(t)*2.1],.05,.05,4),[222,160,38]]); } mesh(R); }
  siteboard(18.4,13.6,0);
},

// 1: gutted: ragged walls with pale arches round black holes, charred rafters, the stepped gable half standing, chimney snapped
destroyed1(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,at,GEO,shade,pick,trim}=H, K=kit(H), {C,flip,FX,FZ,AF,AG,RF}=K, L=[], PALE2=[[170,160,138],[150,140,120]];
  scorch(MX0,AX1,MZ0,MZ1); block(MX0+.7,MX1-.7,MZ0+.7,MZ1-.7,0,2,m.dark);
  const wall=(F,a,b,hf,fr=1)=>{ const S=K.bays(a,b),P=[]; [0,...FLR].forEach((y,k)=>S.forEach(s=>{ if(Math.min(hf(s-1.6),hf(s+1.6))>y+4.2) P.push([s,y+.75,k?WH-.1:3.7]); })); const D=[],W=[]; P.forEach(([s,y,h])=>{ F.bb(D,s-WW/2-.1,s+WW/2+.1,y-.1,y+h+.1,-.62,-.5,[14,13,12]); if(!fr) return; const n=7; for(let i=0;i<n;i++){ const f=t=>[s+(t-.5)*(WW+.4),y+h-.5+.6*(1-(2*t-1)**2)]; F.bar(W,f(i/n),f((i+1)/n),.42,.3,shade(pick(PALE2),.14)); } F.bb(W,s-WW/2-.25,s+WW/2+.25,y-.3,y,0,.36,shade(PALE2[1],.12)); }); if(D.length) mesh(D); if(W.length) mesh(W); C.brokenwall(F,a,b,hf,{kind:'brick',t:.6,cols:C.burn(BR),bands:BANDS,holes:P.map(([s,y,h])=>[s-WW/2,s+WW/2,y,y+h])}); };
  wall(FX,MZ0,MZ1,s=>s<-8?18-Math.abs(s+15)*.4:s<6?13+Math.sin(s)*2:21-(s-6)*.4); wall(FZ,MX0,MX1,s=>s<-4?ME+1+(s+13)*.5:s<0?20:15-s*.3); wall(face('x',MX0+.6),MZ0,MZ1,s=>27-Math.abs(s-4)*.3,0); wall(face('z',MZ0+.6),MX0,MX1,s=>28-Math.abs(s+2)*.3,0); for(let i=0;i<4;i++){ const t=slopeT(i),d=[1,1.6,2.6,4][i],q=p=>[p[0]*.93,p[1]-d,p[2]]; C.brokenroof({...t,A:q(t.A),B:q(t.B),C:q(t.C),D:q(t.D),keep:[.5,.42,.35,.25][i],drop:10}); [TX0+.6,-5.2,1.4,TX1-.6].forEach(x=>{ const x1=x*.93,z=TZ0+i*TW; L.push([bg([x,.3,z+.2],[x1,ME+TL-d+.1,z+.2],.2,.2,6),[58,54,50]],[bg([x,.3,z+TW-.1],[x1,ME+TH-d+.1,z+TW-.05],.2,.2,6),[52,48,44]]); }); [[TL,.2],[TH,TW-.05]].forEach(([h,o])=>L.push([bg([TX0*.93,ME+h-d,TZ0+i*TW+o],[TX1*.93,ME+h-d,TZ0+i*TW+o],.13,.13,4),[56,52,48]])); } C.brokenwall(face('x',TX1),TZ0,TZ0+2*TW,s=>ME-1+TL+(TH-TL)*(((s-TZ0)%TW)/TW)-(s-TZ0)*.12,{kind:'brick',cols:C.burn(BR),y0:ME-6});
  [FLR[1],FLR[3]].forEach((y,k)=>{ for(let x=MX0+.8;x<MX1-2.5-k*3;x+=2.6) for(let z=MZ0+.8;z<MZ1-5-k*9;z+=2.6) if(Math.abs(Math.sin(x*3+z*7+k))>.3) bb(L,x,x+2.5,y-.3,y,z,z+2.5,shade(pick([[86,82,78],[70,66,62],[100,94,88]]),.2)); });
  FX.bb(L,-13.6,-10.2,FLR[2]-.24,FLR[2],-.2,1.4,[34,32,30]); for(let q=-13.4;q<-10.4;q+=.45) FX.bb(L,q,q+.06,FLR[2],FLR[2]+1.05,1.3,1.38,[34,32,30]); FX.bb(L,-13.6,-10.2,FLR[2]+1,FLR[2]+1.1,1.28,1.4,[34,32,30]);
  // boiler house: most of the stepped gable stands with its big black arch
  block(AX0,AX1-.7,AZ0+.7,AZ1-.7,0,2.4,m.dark); { const hs=[[AZC-2.4,AZC+2.4,4.9,12],[AZ0+1.6,AZ0+4.2,4.9,10],[AZ1-4.2,AZ1-1.6,4.9,9],K.entry]; hs.forEach(h=>AF.bx(...h,-.62,-.5,m.black)); const W=[]; for(let i=0;i<9;i++){ const f=t=>[AZC+Math.cos(t)*2.7,9.9+Math.sin(t)*2.7]; AF.bar(W,f(i/9*Math.PI),f((i+1)/9*Math.PI),.5,.36,shade(pick(PALE2),.14)); } mesh(W); C.brokenwall(AF,AZ0,AZ1,s=>s<-1?9+(s+6)*.9:s<8?astep(s)-1.2:13-(s-8)*1.2,{kind:'brick',cols:C.burn(BR),t:.6,bands:[1.3,4.4],holes:hs}); C.brokenwall(AG,AX0,AX1,s=>12-Math.abs(s-15)*.6,{kind:'brick',cols:C.burn(BR),holes:ASD.slice(0,1).concat(ASD.slice(2,3)).map(([s,y])=>[s-1.2,s+1.2,y,y+4])}); C.brokenwall(face('z',AZ0+.6),AX0,AX1,s=>9,{kind:'brick',cols:C.burn(BR)}); C.brokenroof({...RF.boil,y:AE-2.2,keep:.4,drop:9}); }
  K.plinth(CB,1); K.chimney(CB,31,{cap:0,rag:4,cols:C.burn(BR).slice(5,10),pale:PALE2}); trim(FZ,MX0+.5,MX0+6,21.4,.45); mesh(L);
  const pile=[...C.burn(BR),[170,160,138],[120,116,108]]; rubble(MX0+.7,MX1-.7,MZ0+.7,MZ1-.7,6.5,300,{ember:.1,cols:pile}); rubble(AX0,AX1-.7,AZ0+.7,AZ1-.7,4,110,{ember:.1,cols:pile}); C.tilefall(MX0+2,MX1-2,MZ0+3,MZ1-3,20,'zinc',7);
},

// 2: heap of brick; the chimney stump and a fallen length of its banded shaft show what it was
destroyed2(H){
  const {m,face,rubble,scorch,mesh,at,cy,GEO,shade,pick,group,add,merge,PI}=H, K=kit(H), {C,FX,FZ,AF}=K, o={kind:'brick',cols:C.burn(BR),rough:.9};
  scorch(MX0,AX1,MZ0,MZ1); C.brokenwall(FX,MZ0,MZ1,s=>2.4+Math.sin(s*.7),{...o,t:.6}); C.brokenwall(FZ,MX0,MX1,s=>3.2+Math.sin(s),{...o,t:.6}); C.brokenwall(face('x',MX0+.6),MZ0,MZ1,s=>4.4,o); C.brokenwall(face('z',MZ0+.6),MX0,MX1,s=>5,o); C.brokenwall(AF,AZ0,AZ1,s=>2.2,o);
  const pile=[...C.burn(BR),...BR,[180,168,144],[120,116,108]]; rubble(MX0+.4,MX1-.2,MZ0+.4,MZ1-.4,7.4,300,{cols:pile}); rubble(AX0-.6,AX1-.4,AZ0+.2,AZ1-.2,3.6,110,{cols:pile}); C.tilefall(MX0+2,MX1-1,MZ0+3,MZ1-3,36,'zinc',6); C.tilefall(AX0,AX1-1,AZ0+1,AZ1-1,14,'slate',3);
  K.plinth(CB-1,1); K.chimney(CB-1,CB+1.4,{cap:0,rag:1.4,cols:C.burn(BR).slice(5,10)});
  { const g=group(15.2,2.0,4.6); g.rotation.set(PI/2,.1,0); const L=[],n=16,r=1.6; for(let j=0;j<10;j++) for(let i=0;i<n;i++){ if(j>7&&(i*5+j)%3===0) continue; const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.06,.94,.26),Math.sin(t)*r,j-5,Math.cos(t)*r,0,t,0),shade(pick(j%4===2?[[186,174,150],[170,160,138]]:[[132,70,54],[116,62,48],[146,80,60]]),.2)]); } add(merge(L),m.any,0,0,0,g); add(cy(r-.1,r-.1,9.6,16),m.black,0,-.3,0,g); }
}
}); }
