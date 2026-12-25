// Iranian military research center (ir-research), 4 × 4 tiles: the same plan as `research`. Kept: the five-storey laboratory block with its two-storey
// podium, the big test dome on a drum in the sun with its equipment hatch, the tall antenna mast, the wind tunnel with its bell mouth along the
// front, the cryogenic tanks and the test round on its cradle, the atom sign.
// Iranian: the test dome is a huge turquoise tiled dome with a white net on a brick drum with pointed windows, its hatch a tiled gate; the laboratories
// stand behind a turquoise star lattice in a sand concrete block with merlons and a brick wind tower on the roof; an arcade with a tall tiled portal and
// the board پژوهشگاه (research institute); a white tunnel with turquoise rings, brick flues with rings of tile.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, LX0=-22, LX1=-1.4, LZ0=-22, LZ1=-9, LE=22.4, FL=[0,5.2,9.6,14.0,18.4];   // lab tower: box, roof height, floor levels
const PZ1=-3.4, PE=9.4;                                                        // two-storey podium in front of the lab
const DX=10.4, DZ=-10.6, DR=9.2, DE=10.4, DH=12;                               // test dome: centre, drum radius, drum height, height of the shell
const MX=3.2, MZ=-19.2, MH=35, MW0=1.9, MW1=.55;                               // antenna mast: base, height, half widths
const TZ=11.2, TY=5.2;                                                         // wind tunnel axis
const TX=[-21.6,-16.6,-6.2,3.2,9.2,12.2], TR=[3.9,3.9,2.7,2.7,4.6,4.6];        // fan | diffuser | test section | contraction | settling | mouth
const SX=-16.8;                                                                // the blank white bay with the atom sign ends here
const GL=[[104,130,146],[124,148,162],[84,108,124],[146,168,178],[70,92,108]], DK=[52,60,66], LT=[255,226,160], PO=[-10.6,10.4,14.4,1.5];   // glass; tiled portal of the podium: middle, width, height, depth
const trr=x=>x<=TX[1]?TR[0]:x<=TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):x<=TX[4]?TR[3]+(TR[4]-TR[3])*(x-TX[3])/(TX[4]-TX[3]):TR[4];
const SAD=[TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2];
const lab={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1}, pod={x0:LX0,x1:LX1,z0:LZ1,z1:PZ1}, hatch={x0:DX+DR-1.6,x1:20.9,z0:DZ-2.9,z1:DZ+2.9}, ctrl={x0:TX[2]+.6,x1:TX[3]-2.4,z0:TZ-2.4,z1:TZ+2.6}, HY=7.6, TOP=TY+3;
const RF={ lab:{kind:'flat',...lab,y:LE,over:.7,p:.95,ax:'x',merlons:{w:1.7,h:1.25}}, pod:{kind:'flat',...pod,y:PE,over:.35,p:.85,ax:'x'}, hatch:{kind:'flat',...hatch,y:HY,over:.2,p:.55,bh:.3,t:1.6}, ctrl:{kind:'flat',...ctrl,y:TOP+3.6,over:.3,p:.5,bh:.28,t:1.6} };

const kit=H=>{
  const C=IR(H), {flip}=C, {THREE,GEO,at,bg,bb,bx,cy,mesh,add,shade,pick,face,block,m,YEL,R,J}=H, WB=()=>pick(C.WHITEB);
  Object.values(RF).forEach(r=>{ r.cols=C.CONCS; if(r.merlons) r.merlons.cols=C.CONCS; });
  const FX=face('x',LX1), FZ=face('z',LZ1), FP=face('z',PZ1);
  const pane=(F,s0,s1,y0,y1,nx,ny,{warm=.16}={})=>{ F.bx(s0,s1,y0,y1,0,.06,m.black); const G=[],w=(s1-s0)/nx,h=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(G,s0+i*w+.07,s0+(i+1)*w-.07,y0+j*h+.07,y0+(j+1)*h-.07,.06,.13,shade(pick(R()<warm?H.WARM:GL),.35)); mesh(G,m.pane); };
  const rail=(L,pts,y,q=YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // lapped plate tube along X
  const tube=(L,x0,x1,r0,r1,cols,{n=20,seg=1.7,core=1}={})=>{ const k=Math.max(1,Math.round(Math.abs(x1-x0)/seg)); for(let j=0;j<k;j++){ const a=x0+(x1-x0)*j/k,b=x0+(x1-x0)*(j+1)/k,r=r0+(r1-r0)*(j+.5)/k,sl=Math.atan2(r1-r0,x1-x0); for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI,g=GEO(Math.abs(b-a)/Math.cos(sl)-.08,.22,2*r*Math.tan(PI/n)-.06); g.rotateZ(sl); g.translate(0,r,0); g.rotateX(t); g.translate((a+b)/2,TY,TZ); L.push([g,shade(pick(cols),.18)]); } } if(core) add(bg([x0,TY,TZ],[x1,TY,TZ],r0-.12,r1-.12,n),m.black); };
  const hoop=(L,x,r,q=C.TURQ[1])=>L.push([at(cy(r+.08,r+.08,.62,24),x,TY,TZ,0,0,PI/2),shade(q,.06)],[at(cy(r-.02,r-.02,1.1,24),x,TY,TZ,0,0,PI/2),C.CREAM[0]]), ribhoop=(L,x,r,q)=>{ for(let i=0;i<16;i++){ const a=i/16*2*PI,b=(i+1)/16*2*PI; L.push([bg([x,TY+Math.cos(a)*r,TZ+Math.sin(a)*r],[x,TY+Math.cos(b)*r,TZ+Math.sin(b)*r],.16,.16,4),shade(q,.1)]); } };
  const saddles=(L,q=C.BETON,on=SAD)=>on.forEach(x=>{ const r=trr(x); bb(L,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(pick(q),.1)); bb(L,x-.8,x+.8,0,.3,TZ-r*.8,TZ+r*.8,shade(q[3],.08)); });
  // test dome: turquoise tile with a white net on a brick drum with tall pointed windows
  const dome=(o={})=>C.dome(DX,DZ,0,DR,{h:DH,drum:DE,...o});
  // equipment hatch: a tiled gate to the sun
  const gate=(o={})=>{ const {x0,x1,z0,z1}=hatch; block(x0,x1,z0,DZ-1.95,0,HY,m.black); block(x0,x1,DZ+1.95,z1,0,HY,m.black); block(x0,x1-2.5,z0,z1,0,HY,m.black); block(x1-2.5,x1,DZ-1.95,DZ+1.95,5.9,HY,m.black); C.wall(face('z',z1),x0,x1,.02,HY,'conc',{len:1.4}); C.wall(flip(face('z',z0)),x0,x1,.02,HY,'conc',{len:1.4}); C.iwan(face('x',x1),DZ,5.8,9.6,{d:.8,bk:.8,yb:HY+.4,b:.62,aw:3.9,ah:6,open:1,n:2,...o}); };
  // tapered square lattice tower
  const tower=(L,x,z,y0,h,w0,w1,q,{top=1}={})=>{ const n=Math.max(1,Math.round(h/3.2)),K=[[1,1],[1,-1],[-1,-1],[-1,1]]; for(let k=0;k<n;k++){ const a=y0+h*k/n,b=y0+h*(k+1)/n,wa=w0+(w1-w0)*k/n,wb=w0+(w1-w0)*(k+1)/n; K.forEach(([i,j],c)=>{ const [i2,j2]=K[(c+1)%4]; L.push([bg([x+i*wa,a,z+j*wa],[x+i*wb,b,z+j*wb],.15,.15,4),q],[bg([x+i*wa,a,z+j*wa],[x+i2*wb,b,z+j2*wb],.07,.07,4),q],[bg([x+i2*wa,a,z+j2*wa],[x+i*wb,b,z+j*wb],.07,.07,4),q]); if(k<n-1||top) L.push([bg([x+i*wb,b,z+j*wb],[x+i2*wb,b,z+j2*wb],.08,.08,4),q]); }); } };
  const feet=(L,q=C.BETON[1])=>[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,q));
  // front of the lab: glass behind a big turquoise star lattice in a cream frame. top = height reached
  const LAT=[[FZ,SX+.6,LX1-1],[FX,LZ0+1.1,LZ1-1]], labwall=(top=LE,{glass=1,screen=1}={})=>{ const L=[], y0=PE+1.4, y1=Math.min(top,LE)-2.2, hs=LAT.map(([,a,b])=>[a,b,y0,y1]); block(LX0,LX1,LZ0,LZ1,0,top-.05,m.black);
    LAT.forEach(([F,a,b])=>{ if(glass) pane(F,a,b,y0,y1,Math.round((b-a)/1.3),Math.round((y1-y0)/2.1),{warm:.2}); else F.bx(a,b,y0,y1,0,.05,m.black); FL.slice(1).filter(y=>y>y0&&y<y1).forEach(y=>F.bb(L,a,b,y-.25,y+.25,0,.3,C.CONCS[1])); if(screen){ C.gereh(L,F,a,b,y0,y1,{size:4.9,q:C.TURQ,d0:.42,t:.38,dd:.26}); [[a-.4,b+.4,y1,y1+.45],[a-.4,b+.4,y0-.45,y0],[a-.4,a,y0,y1],[b,b+.4,y0,y1]].forEach(v=>F.bb(L,...v,0,.8,C.CREAM[0])); } });
    C.wall(FZ,LX0,LX1,PE-.2,top,'conc',{holes:[hs[0]]}); C.wall(FX,LZ0,LZ1,.02,top,'conc',{holes:[hs[1]]}); C.wall(flip(face('x',LX0)),LZ0,LZ1,.02,top,'conc',{k:1.2}); C.wall(flip(face('z',LZ0)),LX0,LX1,.02,top,'conc',{k:1.2}); mesh(L); if(top>=LE) LAT.forEach(([F])=>C.frieze(F,F===FZ?LX0:LZ0,F===FZ?LX1:LZ1,LE-.85,{h:1.2,d:.3,size:1.2})); };
  // podium: arcade left and right of the tiled portal
  const PL=[[LX0,PO[0]-PO[1]/2,2],[PO[0]+PO[1]/2,LX1,1]], podwall=(glass=1,{portal={}}={})=>{ const X=face('x',LX1),q=[[(LZ1+PZ1)/2,1.4]]; block(LX0,LX1,LZ1,PZ1,0,PE,m.black); PL.forEach(([a,b,n])=>C.arcade(FP,a,b,n,.02,PE-.05,{d:.9,pier:.9,ah:6.6,cols:C.TRAV,back:glass?'glass':'dark',warm:.3})); C.iwan(FP,PO[0],PO[1],PO[2],{d:PO[3],bk:1,yb:PE+.8,b:1.05,aw:5.2,ah:7.9,n:3,...portal}); C.archwins(X,q,2.6,5.6,{glass,warm:.3,ny:3}); C.wall(X,LZ1,PZ1+.9,.02,PE,'conc',{holes:C.archholes(q,2.6,5.6)}); C.wall(flip(face('x',LX0)),LZ1,PZ1,.02,PE,'conc',{k:1.2}); };
  // sign: pale atom on a dark board
  const atom=(F,c,y,s)=>{ const K=[],S=[],W=[],n=4,k=s/3.4; for(let i=0;i<n;i++) for(let j=0;j<n;j++) F.bb(K,c-s/2+i*s/n+.01,c-s/2+(i+1)*s/n-.01,y-s/2+j*s/n+.01,y-s/2+(j+1)*s/n-.01,.12,.34,shade(C.SIGNTEAL,.08)); mesh(K,m.sign); [[-1.18,1.18,1.06,1.18],[-1.18,1.18,-1.18,-1.06],[-1.18,-1.06,-1.06,1.06],[1.06,1.18,-1.06,1.06]].forEach(([a,b,d,e])=>F.bb(W,c+a*s/2,c+b*s/2,y+d*s/2,y+e*s/2,.05,.34,C.TURQ[1])); [[-1,1,.98,1.06],[-1,1,-1.06,-.98],[-1.06,-.98,-1.06,1.06],[.98,1.06,-1.06,1.06]].forEach(([a,b,d,e])=>F.bb(W,c+a*s/2,c+b*s/2,y+d*s/2,y+e*s/2,.05,.44,C.WHT)); mesh(W); for(let q=0;q<3;q++){ const a=q*PI/3+PI/2,p=v=>{ const px=Math.cos(v)*1.42*k,py=Math.sin(v)*.52*k; return [c+px*Math.cos(a)-py*Math.sin(a),y+px*Math.sin(a)+py*Math.cos(a)]; }; for(let i=0;i<14;i++) F.bar(S,p(i/14*2*PI),p((i+1.05)/14*2*PI),.17*k,.46+q*.012,[240,244,242]); } F.bb(S,c-.24*k,c+.24*k,y-.24*k,y+.24*k,.34,.54,[244,196,44]); mesh(S,m.sign); };
  const section=(glass=1)=>{ const x0=TX[2],x1=TX[3],z0=TZ-3,z1=TZ+3,y0=TY-3,F=face('z',z1),P=C.spread(x0+.4,x1-.4,3).map(s=>[s,y0+1.1]); block(x0,x1,z0,z1,y0,TOP,m.black); C.archwins(F,P,1.9,3.5,{glass,warm:.5}); C.wall(F,x0,x1,y0,TOP,'conc',{len:1.6,h:1.2,holes:C.archholes(P,1.9,3.5)}); C.wall(face('x',x1),z0,z1,y0,TOP,'conc',{len:1.6,h:1.2}); C.ring({x0,x1,z0,z1},TOP-.12,{h:.3,d:.4,q:C.CREAM[1]}); [x0+.8,x1-.8].forEach(x=>bx(x-.6,x+.6,0,y0,z0+.6,z1-.6,m.slab)); };
  const control=(glass=1)=>{ const T=TOP+3.6,A=C.spread(ctrl.x0+.2,ctrl.x1-.2,3).map(s=>[s,TOP+.7]),B=C.spread(ctrl.z0+.2,ctrl.z1-.2,2).map(s=>[s,TOP+.7]); C.box(ctrl,TOP,T,'buff',{k:.8,hz:C.archholes(A,1.4,2.3),hx:C.archholes(B,1.4,2.3)}); C.archwins(face('z',ctrl.z1),A,1.4,2.3,{glass,warm:.4}); C.archwins(face('x',ctrl.x1),B,1.4,2.3,{glass,warm:.4}); };
  const slabs=(mt=m.slab)=>{ block(LX0,LX1,LZ0,PZ1,0,.5,mt); add(cy(DR+.4,DR+.4,.5,32),mt,DX,.25,DZ); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  return {C,flip,FX,FZ,FP,pane,rail,tube,hoop,ribhoop,saddles,dome,gate,tower,feet,labwall,LAT,podwall,PL,atom,section,control,slabs,inn};
};
const TUBE=()=>[[240,238,230],[230,228,219],[246,245,239],[223,221,211]], NOSE=[222,204,160], BROWN=[122,84,50];

registerBuilding({ id:'ir-research', name:'Iranian Research Center', role:'Researches military technology · 4 × 4 tiles', dist:118, ty:13, seed:89,

build(H){
  const K=kit(H), {C,FX,FZ,FP}=K, {THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,hazard,shutter,unit,mesh,GEO,block,pipe,BLU,RED,c8,drum:drm,tufts,stack,silo,dishAt}=H, L=[], Q=[];

  // ---------- lab tower: star lattice, atom sign, wind tower, brick flues, coolers ----------
  { K.labwall(); K.atom(FZ,(LX0+SX)/2-.05,17,3.9); const y=C.seamroof(RF.lab).top; C.badgir(LX0+4,LZ0+3.8,LE+10.4,{w:4.4,d:4.4,y0:y-.2,kind:'buff',slots:3,head:.5,k:1.1}); [-13.4,-10,-6.6].forEach(x=>C.bstack(x,LZ0+2.6,y+6.6,.8,{y0:y-.2,rings:[.5],band:0})); C.evapcoolers(-5,-12.8,y,{n:2,k:1.45}); C.evapcoolers(-9.6,-12.8,y,{n:2,k:1.45}); unit(-14.2,y,-12.8,3,1.5,3.6,2); C.watertanks(-19,-11.8,y,{n:2,k:1.4,ax:'x'}); }

  // ---------- podium: arcade and tiled portal with the name board ----------
  { K.podwall(1,{portal:{team:1,merlons:1}}); C.hsign(face('z',PZ1+PO[3]+.05),PO[0],10.85,'پژوهشگاه',{size:7.4/(C.textw('پژوهشگاه',1)+.8),pad:.4}); const y=C.seamroof(RF.pod).top; C.evapcoolers(-3.8,-6.4,y,{n:1,k:1.35}); C.evapcoolers(-19,-6.2,y,{n:2,ax:'x',k:1.35}); [-3.6,3.6].forEach(o=>{ const F=face('z',PZ1+PO[3]); F.bb(L,PO[0]+o-.35,PO[0]+o+.35,4.6,4.9,0,.9,DK); F.bb(Q,PO[0]+o-.28,PO[0]+o+.28,4.48,4.6,.12,.82,LT); }); H.stairs(face('z',PZ1+PO[3]),PO[0]-3.4,PO[0]+3.4,0,2,.16,.6,C.TRAV[1]); }

  // ---------- test dome: turquoise tile, brick drum, tiled hatch to the sun, link bridge ----------
  { K.dome(); C.teamring(DX,DZ,DR+.12,8.1,{h:.55,n:44}); K.gate(); const {x1,z1}=hatch,X=face('x',x1),Z=face('z',z1); C.seamroof({...RF.hatch,x1:x1-1}); shutter(face('x',x1-.4),DZ-1.95,DZ+1.95,.1,4.6,[44,140,130]); [-1,1].forEach(e=>hazard(face('x',x1+.8),DZ+e*2.25-.27,DZ+e*2.25+.27,0,4,-.05,.35,1)); X.bb(L,DZ-2.7,DZ+2.7,0,.12,.8,1.5,C.CONCS[1]); Z.bb(L,x1-2.4,x1-.9,3.2,4.7,.1,.25,[226,176,40]); Z.bb(L,x1-1.85,x1-1.45,3.75,4.15,.25,.32,[30,30,30]);
    { const a=-13.8,b=-10.2,p=LX1,q=DX-DR+.6; bx(p,q,5.0,5.5,a,b,m.white); bx(p,q,9.0,9.4,a,b,m.white); K.pane(face('z',b),p+.1,q-.1,5.5,9,2,2,{warm:.3}); K.pane(C.flip(face('z',a)),p+.1,q-.1,5.5,9,2,2,{warm:.3}); } }

  // ---------- antenna mast ----------
  { const W=[232,234,230]; K.tower(L,MX,MZ,0,MH,MW0,MW1,W); K.feet(L); [12,22,31].forEach(y=>{ const w=MW0+(MW1-MW0)*y/MH+.9; bb(L,MX-w,MX+w,y,y+.15,MZ-w,MZ+w,C.CONCS[1]); K.rail(L,[[MX-w,MZ+w],[MX+w,MZ+w],[MX+w,MZ-w]],y+.15,undefined,.9); }); [[26,0],[26,PI/2],[26,PI],[28.6,PI/4],[28.6,-PI/4]].forEach(([y,a])=>{ const w=MW0+(MW1-MW0)*y/MH+.2; bb(L,MX+Math.cos(a)*w-.35,MX+Math.cos(a)*w+.35,y,y+2.4,MZ+Math.sin(a)*w-.35,MZ+Math.sin(a)*w+.35,[238,238,232]); }); L.push([bg([MX,MH,MZ],[MX,MH+5.5,MZ],.12,.06,6),W]); [[.35,.35,3],[-.35,.35,2.4]].forEach(([a,b,h])=>L.push([bg([MX+a,MH,MZ+b],[MX+a,MH+h,MZ+b],.04,.03,4),DK])); for(let y=.6;y<MH;y+=.55){ const w=MW0+(MW1-MW0)*y/MH; bb(L,MX+w+.05,MX+w+.12,y,y+.07,MZ-.25,MZ+.25,DK); }
    dishAt(MX+MW0*.9+1.0,13.6,MZ+MW0*.9+1.0,1.7,PI/4,.95); dishAt(MX+1.2,23.2,MZ+1.2,1.2,PI/4+.5,1.05); { const T=[]; for(let i=0;i<4;i++){ const w=MW0+(MW1-MW0)*(MH-3)/MH+.08,a=i*PI/2; T.push(at(GEO(2*w,1.1,.14),MX+Math.cos(a)*w,MH-3,MZ+Math.sin(a)*w,0,-a+PI/2,0)); } add(H.merge(T),m.team); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,MX,MH+5.6,MZ); add(new THREE.SphereGeometry(.22,8,6),m.lamp,MX,22.3,MZ+MW1+.6); }

  // ---------- wind tunnel ----------
  { const T=[],P=TUBE(C); [[0,1],[1,2],[3,4],[4,5]].forEach(([a,b])=>K.tube(T,TX[a],TX[b],TR[a],TR[b],P)); [TX[0]+.2,TX[1],TX[1]+3.5,TX[1]+7,TX[2],TX[3],TX[3]+3,TX[4],TX[5]-1.4].forEach(x=>K.hoop(T,x,trr(x)+.2)); mesh(T);
    { const g=new THREE.TorusGeometry(TR[5]+.25,.55,10,32); g.rotateY(PI/2); add(g,m.white,TX[5]+.2,TY,TZ); const G=[]; { const T2=[]; for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI,r=TR[5]+.42; const b=GEO(.5,.42,2*r*Math.tan(PI/24)-.05); b.translate(0,r,0); b.rotateX(t); b.translate(TX[5]+.62,TY,TZ); T2.push([b,i%2?C.TURQ[1]:C.OCHRE[0]]); } mesh(T2); } for(let i=-4;i<=4;i++){ const h=Math.sqrt(Math.max(0,TR[5]**2-(i*.95)**2)); G.push([bg([TX[5],TY-h,TZ+i*.95],[TX[5],TY+h,TZ+i*.95],.07,.07,4),[104,118,126]],[bg([TX[5],TY+i*.95,TZ-h],[TX[5],TY+i*.95,TZ+h],.07,.07,4),[104,118,126]]); } mesh(G); add(at(cy(TR[5]-.1,TR[5]-.1,.3,24),0,0,0,0,0,PI/2),m.dark,TX[5]-.25,TY,TZ); }
    { const F=[]; F.push([at(cy(1.0,1.0,1.4,14),TX[0]+.4,TY,TZ,0,0,PI/2),[60,64,66]]); for(let i=0;i<7;i++){ const g=GEO(.12,TR[0]-.8,.9); g.translate(0,(TR[0]-.8)/2+.6,0); g.rotateY(.5); g.rotateX(i/7*2*PI); g.translate(TX[0]-.3,TY,TZ); F.push([g,[190,196,196]]); } mesh(F); }
    K.section(); K.control(); const y=C.seamroof(RF.ctrl).top; C.evapcoolers(-1.8,TZ+.1,y,{n:2,k:1.1}); C.watertanks(-4.3,TZ,y,{n:1,k:1.1}); const cz1=ctrl.z1; K.rail(L,[[ctrl.x1,cz1+.2],[TX[3]-.2,cz1+.2],[TX[3]-.2,TZ-2.5]],TOP); for(let yy=.4;yy<TOP;yy+=.5) bb(L,TX[3]+.3,TX[3]+.42,yy,yy+.08,TZ-2.3,TZ-1.5,DK); [TZ-2.35,TZ-1.5].forEach(z=>bb(L,TX[3]+.3,TX[3]+.42,0,TOP+1.1,z,z+.08,DK));
    K.saddles(L); K.rail(L,[[TX[1]+.5,TZ+.8],[TX[2]-.4,TZ+.8]],TY+TR[1]-.2,undefined,.9); bb(L,TX[1]+.5,TX[2]-.4,TY+TR[2]+.3,TY+TR[2]+.45,TZ-.7,TZ+.7,C.CONCS[3]); for(let x=TX[1]+1;x<TX[2]-.5;x+=2.4) bb(L,x,x+.15,TY+TR[2]-.5,TY+TR[2]+.3,TZ-.1,TZ+.1,DK); }

  // ---------- cryogenic tanks, test round on its cradle ----------
  { [3.4,7.6].forEach(z=>{ silo(18.6,z,1.5,9.4,{rows:5,n:14,q:[238,238,232]}); const E=[]; C.tiles(C.cylmap(18.6,z,1.72),[0,2*PI*1.72,5.2,6.4],{pat:'chain',size:1.2,ny:1}); [5.12,6.48].forEach(y=>C.hoop(E,18.6,z,y,.16,1.82,C.CREAM[0],.3,20)); mesh(E); }); const P=[]; for(let i=0;i<5;i++) bb(P,14.6+i*.5,14.75+i*.5,.3,3.0,2.4,8.6,C.CONCS[0]); bb(P,14.4,17.0,0,.3,2.2,8.8,C.BETON[1]); bb(P,14.4,17.0,3.0,3.2,2.2,8.8,C.CONCS[3]); pipe(P,[[17.1,2.0,5.5],[18.6,2.0,5.5]],.12,[200,206,208]);
    const mz=14.6; bb(P,12.4,21.0,0,.5,mz-1.1,mz+1.1,[150,142,112]); for(let i=0;i<7;i++) bb(P,12.5+i*1.22,13.1+i*1.22,.5,.56,mz+1.0,mz+1.1,i%2?[30,30,30]:[226,170,40]); bb(P,13.3,14.3,.5,1.3,mz-.8,mz+.8,DK); [-.5,.5].forEach(o=>P.push([bg([17.2,.5,mz+o],[17.9,2.0,mz+o],.16,.16,6),[150,156,158]]));
    { const M=[]; M.push([GEO(8.6,.3,1.2).translate(3.0,-.05,0),[92,96,88]]); [-.7,.7].forEach(o=>M.push([GEO(8.4,.2,.14).translate(3.0,.2,o),[200,204,206]])); M.push([bg([-1.0,1.05,0],[6.2,1.05,0],.78,.78,14),NOSE],[bg([6.2,1.05,0],[8.0,1.05,0],.78,.08,14),BROWN],[bg([-1.3,1.05,0],[-1.0,1.05,0],.6,.7,14),DK]); for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; M.push([at(GEO(1.4,.08,.9),-.4,1.05+Math.sin(a)*1.1,Math.cos(a)*1.1,a,0,0),[92,96,88]]); } M.push([at(cy(.82,.82,.5,14),2.6,1.05,0,0,0,PI/2),BROWN],[at(cy(.82,.82,.5,14),4.6,1.05,0,0,0,PI/2),BROWN]); const g=mesh(M); g.position.set(13.8,1.35,mz); g.rotation.z=.3; }
    [[6.2,4.4,[196,176,136]],[7.0,5.4,RED],[5.6,5.6,[196,176,136]]].forEach(q=>drm(P,...q)); for(let i=0;i<6;i++) c8(P,-.4+(i%3)*.6,0,4.2+(i>>1>0?.6:0)*(i>>1),.24,1.6,[92,124,100],10); mesh(P); }
  mesh(L); mesh(Q,m.sign); tufts([[-21.6,6],[21.6,-21.4],[1.4,21],[21.6,14],[-2,-21.6],[-21.6,21]]);
},

// 1: slabs, first concrete columns, first courses of the brick drum and the portal, tunnel saddles, mast footings, bars, bricks and tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,shade,pick,block,face,add,cy}=H, L=[], raw=(F,a,b,h)=>C.wall(F,a,b,.02,h,'buff',{cols:C.RAW}); K.slabs(); C.cframe(K.inn(lab,.5),[5],{y0:.5,nx:5,nz:3,upto:.5,w:.65,slabs:0,props:0}); C.cframe({...K.inn(pod,.5),z0:LZ1+1},[5],{y0:.5,nx:5,nz:1,upto:.3,w:.6,slabs:0,props:0}); K.PL.forEach(([a,b])=>{ raw(K.FP,a,b,1.4); block(a,b,PZ1-.5,PZ1-.02,.3,1.3,m.slab); }); [-1,1].forEach(e=>{ const a=PO[0]+(e<0?-PO[1]/2:2.6),b=PO[0]+(e<0?-2.6:PO[1]/2); block(a+.05,b-.05,PZ1-.5,PZ1+PO[3]-.05,.1,2.9,m.black); raw(face('z',PZ1+PO[3]),a,b,3); C.wall(face('x',b),PZ1-.5,PZ1+PO[3],.02,3,'buff',{cols:C.RAW}); });
  C.shell(C.cylmap(DX,DZ,DR*.985),0,2*PI*DR*.985,.3,3.4,{closed:1,cols:C.RAW,len:1.1,h:.5,k0:-.5,back:0,on:(u,v)=>v<2.2+1.1*Math.sin(u*.16+.6)}); K.feet(L); SAD.forEach(x=>bb(L,x-.8,x+.8,0,.3,TZ-3,TZ+3,C.BETON[1])); [TX[2]+.8,TX[3]-.8].forEach(x=>bb(L,x-.6,x+.6,0,1.6,TZ-2.4,TZ+2.4,shade(C.BETON[0],.1)));
  for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,-2,6,.3+k*.2,.42+k*.2,1.2+i*.26,1.3+i*.26,shade(C.REBAR,.3)); [0,4].forEach(x=>bb(L,x-.15,x+.15,0,.3,1,3.2,[150,116,74])); for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,8+i*1.5,9.4+i*1.5,.02+k*.6,.58+k*.6,4.6+j*1.3,5.8+j*1.3,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,15+i*.9,15.8+i*.9,.02+k*.4,.38+k*.4,4.6,6.6,shade(pick(i%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(15.4,17.4,0);
},

// 2: concrete skeleton of the lab to its roof, brick drum up with the wooden ribs of the dome, portal in raw brick, hoops of the tunnel on their saddles, mast part way
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,bb,shade}=H, L=[]; K.slabs(); C.cframe(K.inn(lab),FL.slice(1),{y0:.5,nx:5,nz:3,w:.65}); C.cframe(K.inn(lab),[LE-.4],{y0:FL[4],nx:5,nz:3,w:.65,slabs:0,props:0}); C.roofframe({...RF.lab,part:.35}); C.cframe({...K.inn(pod),z0:LZ1+.8},[4.8],{y0:.5,nx:5,nz:1,w:.6}); C.cframe({...K.inn(pod),z0:LZ1+.8},[PE-.4],{y0:4.8,nx:5,nz:1,w:.6,slabs:0,props:0}); C.roofframe({...RF.pod,part:.3}); K.PL.forEach(([a,b,n])=>C.eggcrate(K.FP,a,b,.02,7,{nx:n,ny:1,d:.9,t:.9,glass:0,sill:0,cols:C.RAW,ring:C.RAW,tile:0})); C.iwan(K.FP,PO[0],PO[1],PO[2],{d:PO[3],bk:1,yb:PE+.8,b:1.05,aw:5.2,ah:7.9,part:'frame'}); scaffold(K.FZ,LX0+.4,-16.4,LE-1.4,.4);
  K.dome({part:'frame',share:.22}); K.tower(L,MX,MZ,0,18,MW0,MW0+(MW1-MW0)*18/MH,[232,234,230]); K.feet(L); K.saddles(L); [...SAD,TX[1]+8,TX[3]+1].forEach(x=>K.ribhoop(L,x,trr(x),C.TRAV[1])); [TX[2]+.8,TX[3]-.8].forEach(x=>bb(L,x-.6,x+.6,0,TY-3,TZ-2.4,TZ+2.4,shade(C.BETON[0],.1))); mesh(L); C.cframe({x0:TX[2]+.2,x1:TX[3]-.2,z0:TZ-2.8,z1:TZ+2.8},[TOP],{y0:2.2,nx:2,nz:1,w:.5}); siteboard(15.4,17.4,0);
},

// 3: lab closed but its top floor, no lattice yet, portal and hatch tiled half way, dome in bare brick up to its last rings, tunnel plated without the mouth, mast topped out
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,bg}=H, L=[]; K.labwall(FL[4],{glass:0,screen:0}); C.solid(K.inn(lab,1.4),FL[4]-.1,LE-.6,m.black); C.cframe(K.inn(lab),[LE-.3],{y0:FL[4],nx:5,nz:3,w:.65,slabs:0,props:0}); C.roofframe({...RF.lab,part:.6,prop:2.6}); K.podwall(0,{portal:{tiled:.55}}); C.seamroof(RF.pod); scaffold(K.FX,LZ0+.4,LZ1-.4,LE-1,.6);
  K.dome({part:'frame',share:.7}); K.gate({tiled:.5}); C.seamroof({...RF.hatch,x1:hatch.x1-1,band:0});
  { const P=TUBE(); K.tube(L,TX[0],TX[1],TR[0],TR[1],P); K.tube(L,TX[1],TX[2],TR[1],TR[2],P); [TX[0]+.2,TX[1],TX[1]+5].forEach(x=>K.hoop(L,x,trr(x)+.2)); [TX[3],TX[3]+2,TX[3]+4,TX[4],TX[5]-1.4].forEach(x=>K.ribhoop(L,x,trr(x),C.TRAV[0])); [-1,1].forEach(o=>L.push([bg([TX[3],TY+o*2.7,TZ],[TX[4],TY+o*4.6,TZ],.14,.14,4),C.TRAV[2]],[bg([TX[4],TY+o*4.6,TZ],[TX[5]-1.4,TY+o*4.6,TZ],.14,.14,4),C.TRAV[2]])); K.saddles(L); K.section(0); }
  K.tower(L,MX,MZ,0,MH,MW0,MW1,[232,234,230]); K.feet(L); mesh(L); siteboard(15.4,17.4,0);
},

// hit: lab gutted behind its torn lattice, the great dome burst open, half the portal, wind tower split, mast folded over, tunnel broken at the test section
destroyed1(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,mesh,bb,bg,at,GEO,shade,pick,THREE,add,cy,R,J}=H, L=[], BW=[[150,146,134],[128,124,114],[104,100,92],[84,80,74]], BB=C.soot(C.CONCS), HP={cols:C.HEAP}, w={glass:0,burnt:1};
  scorch(-22,21.6,-21.8,16); K.slabs(m.deck);
  // lab: ragged walls, burnt slabs, scraps of the turquoise lattice
  { const hz=s=>s<SX?18.4:16-Math.abs(s+12)*.45, hx=s=>s<-15?17.4-(s+22)*.6:10.4, [a,b]=K.LAT[0].slice(1); C.brokenwall(K.FZ,LX0,LX1,hz,{kind:'conc',t:.6,holes:[[a,b,PE+1.4,30]]}); { const G=[]; C.gereh(G,K.FZ,a,a+9.9,PE+1.4,PE+8,{size:4.9,q:C.soot(C.TURQ).slice(0,8).concat(C.TURQ),d0:.42,t:.38,dd:.26}); mesh(G.filter((_,i)=>i%7!==3&&i%11!==5)); } C.brokenwall(K.FX,LZ0,LZ1,hx,{kind:'conc',t:.6,holes:[[LZ0+1.1,LZ1-1.1,2.2,4.8],[LZ0+1.1,LZ1-1.1,5.6,9]]}); C.brokenwall(face('x',LX0+.6),LZ0,PZ1,s=>(s<-9?17:7.4)+Math.sin(s*.8)*1.8,{kind:'conc',t:.6}); C.brokenwall(face('z',LZ0+.6),LX0,LX1,s=>17+Math.sin(s*.6)*2.6-(s>-6?5:0),{kind:'conc',t:.6}); C.cframe({x0:LX0+.8,x1:LX1-1,z0:LZ0+.8,z1:LZ1-.8},[5.2,9.6,14],{y0:.5,nx:5,nz:2,w:.6,slabs:0,props:0});
    [5.2,9.6,14.0].forEach((y,k)=>{ for(let i=0;i<6;i++) for(let j=0;j<3;j++) if(R()>.34+k*.12) L.push([at(GEO(3.1,.32,3.6),LX0+2.2+i*3.2,y-.2+J(.3),LZ0+2.6+j*3.8,J(.09),0,J(.09)),shade(pick(BB),.22)]); }); C.brokenroof({...RF.lab,y:LE-5.4,keep:.32,drop:9}); C.badgir(LX0+4,LZ0+3.8,LE+8,{w:4.4,d:4.4,y0:LE-9,kind:'buff',slots:3,head:.4,part:'broken'});
    block(LX0+.5,LX1-.5,LZ1,PZ1-.6,.3,6,m.dark); K.PL.forEach(([p,q,n],i)=>{ C.eggcrate(K.FP,p,q,.02,7,{nx:n,ny:1,d:.9,t:.9,glass:0,sill:0,cols:C.soot(C.TRAV),gone:.001}); C.brokenwall(K.FP,p,q,s=>8.4-i,{kind:'conc',y0:6.8,t:.6}); }); C.iwan(K.FP,PO[0],PO[1],PO[2],{d:PO[3],bk:1,yb:PE-1,b:1.05,aw:5.2,ah:7.9,part:'broken'}); C.brokenwall(face('x',LX1),LZ1,PZ1,s=>6.6,{kind:'conc',t:.5}); C.brokenroof({...RF.pod,y:PE-2.4,keep:.42,drop:6}); C.teamline(K.FX,LZ0+1,LZ0+4.2,13.6,{d:.2}); }
  rubble(LX0+.6,LX1-.6,LZ0+.6,PZ1-.6,4.0,190,{ember:.1,...HP});
  // the dome: drum with its windows, the shell torn open towards the front
  K.dome({part:'broken'}); add(cy(DR-1,DR-1,DE-2,26),m.rub,DX,(DE-2)/2,DZ); { const O=[]; for(let i=0;i<14;i++){ const a=(i+.5)/14*2*PI; O.push([at(GEO(.12,4.8,1),DX+Math.cos(a)*(DR+.12),3.6,DZ+Math.sin(a)*(DR+.12),0,-a,0),[10,9,8]]); } mesh(O); } rubble(DX-DR+1.4,DX+DR-1.4,DZ-DR+1.4,DZ+DR-1.4,10.4,190,{ember:.12,...HP}); C.sherds(DX-8,DX+9,DZ+6,DZ+14,80,{h:.9,k:1.8});
  block(hatch.x0,hatch.x1,hatch.z0,hatch.z1,0,4.4,m.rub); C.iwan(face('x',hatch.x1),DZ,5.8,9.6,{d:.8,bk:.8,yb:HY,b:.62,aw:3.9,ah:6,part:'broken'}); C.brokenwall(face('z',hatch.z1),hatch.x0,hatch.x1,s=>5.6,{kind:'conc'});
  // mast folded over the back
  { const q=[142,142,136]; K.tower(L,MX,MZ,0,16,MW0,MW0+(MW1-MW0)*16/MH,q,{top:0}); K.feet(L,[130,126,118]); const E=[[1,1],[1,-1],[-1,-1],[-1,1]],w=1.2; for(let k=0;k<5;k++){ const a=[MX-k*3.4,16+2.4-k*.9,MZ+k*.3-1],b=[MX-(k+1)*3.4,16+2.4-(k+1)*.9,MZ+(k+1)*.3-1]; E.forEach(([i,j])=>L.push([bg([a[0],a[1]+i*w*.6,a[2]+j*w],[b[0],b[1]+i*w*.6,b[2]+j*w],.13,.13,4),q])); L.push([bg([a[0],a[1]-w*.6,a[2]-w],[b[0],b[1]+w*.6,b[2]+w],.07,.07,4),q]); } }
  // tunnel
  K.tube(L,TX[0],TX[1],TR[0],TR[1],BW,{core:0}); K.tube(L,TX[1],TX[2]-2.5,TR[1],TR[2]+.3,BW,{core:0}); [TX[0]+.2,TX[1],TX[1]+5].forEach(x=>K.hoop(L,x,trr(x)+.2,[34,110,102])); add(bg([TX[0],TY,TZ],[TX[2]-2.5,TY,TZ],TR[0]-.3,TR[2],20),m.dark); K.saddles(L,BB,SAD.slice(0,3));
  { const D=[],n=18; for(let j=0;j<4;j++) for(let i=0;i<n;i++){ if((i*3+j*5)%11===0) continue; const r=2.4+j*.42,t=(i+j%2/2)/n*2*PI,g=GEO(1.62,.22,2*r*Math.tan(PI/n)-.05); g.translate(0,r,0); g.rotateX(t); g.translate(j*1.62-2.4,0,0); D.push([g,shade(pick(BW),.18)]); } { const q=new THREE.TorusGeometry(4.0,.5,8,24); q.rotateY(PI/2); q.translate(4.0,0,0); D.push([q,[40,124,116]]); } const g=mesh(D); g.position.set(7.4,3.4,TZ+.2); g.rotation.set(.3,.16,.2); }
  bb(L,TX[2],TX[3],0,1.2,TZ-2.6,TZ+2.6,[92,88,82]); mesh(L); C.brokenwall(face('z',TZ+3),TX[2],TX[3],s=>4.4-Math.abs(s+4)*.4,{kind:'conc',t:.5}); rubble(TX[2]-1,TX[3]+1,TZ-3.2,TZ+3.2,2.6,80,{ember:.12,...HP}); H.silo(18.6,3.4,1.5,4.4,{rows:3,n:14,dome:0,q:[150,148,140]});
},

// low heap: the brick ring of the drum with a big piece of the turquoise dome in it, one pier of the portal and the tunnel's bell mouth still say what stood here
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh,bg,shade,THREE,add}=H, L=[], BW=[[150,146,134],[128,124,114],[104,100,92]], HP={cols:C.HEAP};
  scorch(-22,21.6,-21.8,16); K.slabs(m.deck); rubble(LX0+.3,LX1-.3,LZ0+.3,PZ1-.3,4.2,280,{cols:[...C.HEAP,...C.soot(C.CONCS)]}); C.brokenwall(face('z',LZ0+.6),LX0,LX1,s=>2.6+1.4*Math.sin(s*.5),{kind:'conc',t:.6}); C.brokenwall(face('x',LX0+.6),LZ0,PZ1,s=>2.4+1.2*Math.sin(s*.6),{kind:'conc',t:.6}); C.eggcrate(K.FP,LX0,LX0+3.8,.02,5.4,{nx:1,ny:1,d:.9,t:.7,glass:0,sill:0,cols:C.soot(C.TRAV),gone:.001}); H.block(LX0+.1,LX0+3.7,PZ1-.6,PZ1-.05,.3,5,m.dark); { const a=PO[0]+2.7,b=PO[0]+PO[1]/2; H.block(a+.1,b-.1,PZ1,PZ1+PO[3]-.1,0,5,m.dark); C.brokenwall(face('z',PZ1+PO[3]),a,b,s=>6.2-Math.abs(s-b)*.7,{kind:'tile',pat:'chain',t:.5}); C.brokenwall(face('x',b),PZ1,PZ1+PO[3],s=>5.6,{t:.5}); }
  C.shell(C.cylmap(DX,DZ,DR*.985),0,2*PI*DR*.985,.1,5,{closed:1,cols:C.soot(C.BUFF),len:1.1,h:.5,k0:-.6,back:0,on:(u,v)=>v<2.6+1.7*Math.sin(u*.22+2.4)+.6*Math.sin(u*.9)}); rubble(DX-DR+.8,DX+DR-.8,DZ-DR+.8,DZ+DR-.8,3,180,HP); C.lay(()=>C.dome(0,0,0,6.2,{h:8,drum:0,part:'broken',core:0}),[DX-.6,2.2,DZ+1],[.42,.3,-.4]); C.sherds(DX-9,DX+9,DZ-8,DZ+12,130,{h:1.8,k:1.8});
  { const g=new THREE.TorusGeometry(TR[5]+.25,.55,10,32); g.rotateX(PI/2-.12); add(g,m.steel,TX[4]+1,.75,TZ+1); const E=[]; for(let i=0;i<14;i++){ const a=i/16*2*PI; E.push([H.at(H.GEO(.6,.5,1.6),TX[4]+1+Math.cos(a)*(TR[5]+.45),1.1-Math.sin(a)*.55,TZ+1+Math.sin(a)*(TR[5]+.45),0,-a,0),i%2?[36,130,122]:[176,136,52]]); } mesh(E); } rubble(TX[0],TX[3],TZ-3,TZ+3,1.8,120,{cols:[...C.HEAP,...BW]}); K.feet(L,[130,126,118]); L.push([bg([MX,.5,MZ],[MX-9,1.2,MZ+2.4],.5,.3,4),[130,130,124]]); K.tube(L,TX[0],TX[0]+3,TR[0]*.62,TR[0]*.62,BW,{core:0}); K.ribhoop(L,TX[0]+3,TR[0]*.62+.1,[34,120,112]); mesh(L);
}});
}
