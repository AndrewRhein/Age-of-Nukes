// French tank factory (fr-mill), 4 × 4 tiles: the same plan as `mill`. Kept: four saw-tooth glass halls, the tall assembly bay with a tank
// rolling out of its striped door, three stacks, the tower crane lifting a turret, the workshop block with its second shutter.
// French: a northern works of 1900 kept in use. Orange brick with cream stone bands, wide factory windows and riveted lattice posts in grey-green iron,
// zinc saw-teeth, an iron and glass arch over the bay door, a diamond lattice on its flank, the name ATELIERS DE CHARS, round brick stacks with cream
// rings, a white rendered workshop, and a Leclerc-like tank in three-tone paint.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=15, AE=17, NT=4, TH=6.2;          // saw-tooth production hall: walls, eaves, teeth, tooth height
const BX0=4, BX1=16, BZ0=-16, BZ1=-.4, BH=22.8, DZ=[-13,-3.4], DH=11;  // tall assembly bay and its tank door
const WX0=4, WX1=15, WZ0=-.4, WZ1=14, WH=13.2;                        // workshop and offices
const STACKS=[[6.4,-17.9,42,1.4],[9.7,-17.9,37,1.3],[12.8,-17.9,32,1.2]];  // exhaust stacks: x, z, height, radius
const CX=9.4, CZ=3.6, CY0=14, CY1=31, JIB=9.2;                        // tower crane: mast line, mast foot on the roof, jib height, jib reach
const TX=15.2;                                                         // the finished tank, half out of the door

const TW=(AX1-AX0)/NT, ZC=(DZ[0]+DZ[1])/2;
const BANDS=[6.0,10.75], LES=[AX0+.5,-11,-6,-1,AX1-.5], HB=[-13.5,-8.5,-3.5,1.5];   // cream courses, lattice posts and window bays of the hall
const VX0=9.8, VR=3.7, WLO=[7.0,3.1], WUP=[11.7,4.2], WW=3.5;                                  // glass arch over the bay: back edge, rise; hall windows: sill and height, width
const HEAP=[[136,76,54],[98,58,44],[150,86,60],[66,48,41],[150,140,120],[104,102,98],[70,66,62]];
const FIRE=[[84,70,62],[70,60,54],[96,80,68]], BCONC=[[104,102,98],[86,84,80],[122,119,112],[72,69,66]], BRB=[[126,70,50],[92,54,42],[140,80,56],[68,48,40],[108,60,44]];

// stage parts, drawn from the same dimensions as the finished model
const kit=H=>{
  const C=FR(H), {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,PRIMER,BURNT,YEL,STEEL,CONC,CLAD,face,add,group,merge,bx,skin,glaze,posts,trim,hazard,shutter,extrude,root,roof,stack}=H, V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bar:F.bar,bx:F.bx}), blocks={tw:2.3,th:1.5,cols:C.BLANC,mt:m.any};
  const brick=(F,a,b,c,d,o={})=>C.brick(F,a,b,c,d,{cols:C.NBRICK,band:C.CREAM,...o}), foot=(F,a,b,c,d,o={})=>C.wall(F,a,b,c,d,'refend',{len:2,d1:.3,...o}), aw=(F,P,w,h,o={})=>C.archwins(F,P,w,h,{cols:C.NBRICK,ring:C.CREAM,q:C.IRON[0],...o});
  // flat riveted lattice post bolted to a wall
  const lpost=(F,s,y0,y1,o={})=>C.treillis(F,s-.5,s+.5,y0,y1,{step:1.0,w:.15,d:.42,...o});
  // square lattice from A to B (crane mast, jib, a fallen or bent boom)
  const latt=(L,A,B,{w=.85,q=[222,160,38]}={})=>{ const a=V(...A),b=V(...B),d=b.clone().sub(a).normalize(); let ux=new THREE.Vector3().crossVectors(d,V(0,1,0)); if(ux.length()<.1) ux=V(1,0,0); ux.normalize(); const uy=new THREE.Vector3().crossVectors(d,ux).normalize(); const n=Math.max(2,Math.round(a.distanceTo(b)/1.6)),c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w));
    c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(q,.2)]); for(let i=0;i<n;i++) L.push([bg(a.clone().lerp(b,i/n).add(c[k]).toArray(),a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]).toArray(),.075,.075,4),shade(q,.3)]); }); };
  // the tower crane while the plant goes up: stands on its own footing through the workshop
  const crane=(L,top,{jib=1,load=0}={})=>{ bb(L,CX-1.6,CX+1.6,0,.8,CZ-1.6,CZ+1.6,[150,148,142]); latt(L,[CX,.8,CZ],[CX,top,CZ]); if(!jib) return; latt(L,[CX-6.5,CY1+1,CZ],[CX+JIB,CY1+1,CZ]); [[CX+JIB-1,CY1+1.6],[CX-5.4,CY1+1.6]].forEach(q=>L.push([bg([CX,CY1+5,CZ],[q[0],q[1],CZ],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>L.push([bg([CX+o,CY1+1.6,CZ],[CX,CY1+5,CZ],.14,.14,4),[222,160,38]]));
    bb(L,CX-6.6,CX-4.6,CY1-1.2,CY1+.8,CZ-.9,CZ+.9,[160,158,150]); bb(L,CX+.8,CX+2.3,CY1-1.7,CY1+.2,CZ+.5,CZ+2.0,[214,154,42]); bb(L,CX+1.0,CX+2.4,CY1-1.3,CY1-.4,CZ+.7,CZ+2.1,[80,134,148]);
    const hx=CX+JIB-1.4; bb(L,hx-.7,hx+.7,CY1-.2,CY1+.3,CZ-.7,CZ+.7,[52,56,60]); if(load){ const y=CY1-load; [-.25,.25].forEach(o=>L.push([bg([hx+o,y+1.2,CZ],[hx+o,CY1,CZ],.08,.08,4),[52,56,60]])); bb(L,hx-.5,hx+.5,y+.8,y+1.4,CZ-.35,CZ+.35,YEL); [-1.6,1.6].forEach(o=>L.push([bg([hx,y+.9,CZ],[hx,y+.35,CZ+o],.05,.05,4),[52,56,60]])); for(let i=0;i<4;i++) bb(L,hx-.3+(i%2)*.4-.2,hx-.3+(i%2)*.4+.2,y-.1+(i>>1)*.4,y+.3+(i>>1)*.4,CZ-3.4,CZ+3.4,shade(pick(PRIMER),.2)); } };
  // saw-tooth roof trusses of the production hall (frames only)
  const teeth=(L,which,{cols=PRIMER,nz=6,purl=1,zs=null,ridge=1}={})=>which.forEach(i=>{ const a=AX0+i*TW,b=a+TW,c=()=>shade(pick(cols),.2); for(const z of zs||[...Array(nz+1).keys()].map(k=>AZ0+.4+k*(AZ1-AZ0-.8)/nz)){ const F=face('z',z-.2); F.bar(L,[a+.1,AE+.1],[b,AE+TH],.4,.4,c()); F.bar(L,[b,AE],[b,AE+TH],.4,.4,c()); } if(!ridge) return; bb(L,b-.22,b+.22,AE+TH-.4,AE+TH,AZ0+.2,AZ1-.2,c()); if(purl) [.35,.7].forEach(t=>bb(L,a+TW*t-.12,a+TW*t+.12,AE+TH*t+.05,AE+TH*t+.3,AZ0+.2,AZ1-.2,c())); bb(L,a,a+.3,AE-.3,AE+.1,AZ0+.2,AZ1-.2,c()); });
  // one finished saw-tooth: zinc slope, glass in iron bars, brick gable with cream coping and a lozenge
  const tooth=i=>{ const a=AX0+i*TW,b=a+TW; extrude([[a,AE],[b,AE],[b,AE+TH]],AZ1-AZ0-.24,m.clad,0,root,0); C.seamroof({kind:'lean',A:[a-.05,AE+.12,AZ1+.5],B:[a-.05,AE+.12,AZ0-.5],C:[b-.15,AE+TH+.12,AZ0-.5],D:[b-.15,AE+TH+.12,AZ1+.5],mat:'zinc',band:0,s:.6}); const F=face('x',b); glaze(F,AZ0+.5,AZ1-.5,AE+.55,AE+TH-.3,15,4,{warm:.1,d:.12,fr:0});
    const L=[]; bb(L,b-.35,b+.5,AE+TH-.12,AE+TH+.3,AZ0-.7,AZ1+.7,shade(C.IRON[0],.1)); bb(L,b-.05,b+.45,AE+.1,AE+.5,AZ0-.4,AZ1+.4,C.IRON[1]); for(let k=0;k<=5;k++){ const z=AZ0+.4+k*(AZ1-AZ0-.8)/5; bb(L,b,b+.34,AE+.5,AE+TH,z-.16,z+.16,C.IRON[1]); } const FZ=face('z',AZ1-.12); FZ.bar(L,[a-.1,AE+.2],[b,AE+TH+.05],.5,.62,shade(C.CREAM[1],.1)); FZ.bar(L,[b-.1,AE],[b-.1,AE+TH],.4,.5,shade(C.CREAM[1],.1)); { const c=b-1.6,y=AE+2.1,k=.95; [[0,1,1,0],[1,0,0,-1],[0,-1,-1,0],[-1,0,0,1]].forEach(([p,q,u,v])=>FZ.bar(L,[c+p*k,y+q*k],[c+u*k,y+v*k],.26,.3,shade(C.CREAM[0],.1))); FZ.bb(L,c-.25,c+.25,y-.25,y+.25,.02,.28,C.CREAM[0]); } mesh(L,m.any);
    brick(face('z',AZ1-.12),a+.1,a+TW-.2,AE+.1,AE+TH,{top:x=>AE+TH*(x-a)/TW-.25}); brick(flip(face('z',AZ0+.12)),a+.1,a+TW-.2,AE+.1,AE+TH,{len:1.8,h:.6,top:x=>AE+TH*(x-a)/TW-.25}); };
  // long brick wall of the hall: stone foot, a lattice post every bay, two rows of wide windows. x1 = how far along it is finished, glass 0 = openings only
  const hallwall=(x1=AX1,{glass=1}={})=>{ const F=face('z',AZ1-.14), S=HB.filter(c=>c+2.4<x1+.1), lo=S.map(s=>[s,WLO[0]]), up=S.map(s=>[s,WUP[0]]), hs=[...C.archholes(lo,WW,WLO[1]),...C.archholes(up,WW,WUP[1])]; brick(F,AX0+.05,x1-.05,2.2,AE-.05,{bands:BANDS,holes:[...hs,[-10.3,-2.7,0,6.2]]}); foot(F,AX0,x1,.02,2.2,{holes:[[-10.4,-2.6,0,2.3]]}); aw(F,lo,WW,WLO[1],{rise:.4,nx:4,ny:3,glass}); aw(F,up,WW,WUP[1],{rise:.7,nx:4,ny:3,glass});
    LES.filter(s=>s<=x1).forEach(s=>lpost(F,s,2.3,AE-1)); C.cornice(F,AX0,x1,AE+.12,{h:.95,d:.6,q:C.CREAM[0],bs:.75}); brick(flip(face('x',AX0+.14)),AZ0+.1,AZ1-.1,.1,AE-.1,{len:1.8,h:.6,bands:BANDS}); brick(flip(face('z',AZ0+.14)),AX0+.1,AX1-.1,.1,AE-.1,{len:1.8,h:.6,bands:BANDS}); };
  // brick skin of the assembly bay. front 0 leaves the sunlit face above the door open
  const baywall=(front=1)=>{ const F=face('x',BX1),B=face('z',BZ1),D0=DZ[0]-.8,D1=DZ[1]+.8, W=C.spread(BZ0+1.3,BZ1-1.3,3).map(s=>[s,DH+2.35]), hb=[4.6,7.6,DH+1.95,DH+5.45], yt=front?BH-.05:DH+1.6;
    brick(F,BZ0+.05,BZ1-.05,2.2,yt,{bands:hb,holes:[[D0,D1,0,DH+.75],...C.archholes(W,3.5,2.8)]}); [[BZ0,D0],[D1,BZ1]].forEach(([a,b])=>foot(F,a,b,.02,2.2)); if(front) aw(F,W,3.5,2.8,{rise:.45,nx:4,ny:2,warm:.2}); [BZ0+.55,BZ1-.55].forEach(s=>lpost(F,s,2.3,yt));
    brick(B,BX0+.05,BX1-.02,14.1,BH-.05,{}); C.treillis(B,BX0+.2,BX1-.1,14.4,BH-1.1,{step:2.6}); brick(flip(face('z',BZ0)),BX0,BX1,.1,BH-.05,{len:1.8,h:.6,bands:hb}); brick(flip(face('x',BX0)),BZ0,BZ1,AE,BH-.05,{len:1.8,h:.6}); };
  // barrel roof in zinc over the front of the bay, its end a fan of glass between iron ribs. part 'done' | 'frame' (ribs only)
  const attic=(part='done')=>{ const n=14,c=(BZ0+BZ1)/2,W=(BZ1-BZ0)/2+.15,y0=BH+.55,F=face('x',BX1-.35),p=(k,o=0)=>{ const t=PI*k/n; return [c+Math.cos(t)*(W+o),y0+Math.sin(t)*(VR+o)]; },L=[],G=[],B=[],hy=(z,o=0)=>VR*Math.sqrt(Math.max(0,1-((z-c)/(W+o))**2)),I=()=>shade(C.IRON[0],.1),nx=5,ex=(BX1-VX0)/nx;
    bb(L,VX0,BX1+.35,y0-.55,y0,c-W-.2,c+W+.2,shade(part==='done'?C.CREAM[1]:PRIMER[0],.06)); for(let k=0;k<n;k++){ const [a,u]=p(k),[b,v]=p(k+1),l=Math.hypot(b-a,v-u); for(let i=0;i<=(part==='done'?0:nx);i++) C.beam(L,[VX0+.1+i*ex*.97,u,a],[VX0+.1+i*ex*.97,v,b],.2,.3,shade(pick(part==='done'?C.IRON:PRIMER),.2)); if(part==='done') for(let i=0;i<nx;i++){ const g=GEO(ex-.05,.16,l+.05); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.atan2(v-u,b-a))); g.translate(VX0+(i+.5)*ex,(u+v)/2+.1,(a+b)/2); L.push([g,shade(pick(C.ZINC),.24)]); if(k%2===0) C.beam(L,[VX0+i*ex,u+.2,a],[VX0+(i+1)*ex,u+.2,a],.12,.22,shade(C.ZQ,.1)); }
      F.bar(L,[a,u],[b,v],.5,.95,part==='done'?I():shade(PRIMER[1],.1)); }
    { const Bk=flip(face('x',VX0+.05)); if(part==='done') brick(Bk,c-W,c+W,y0,y0+VR,{top:z=>y0+hy(z)-.05}); }
    if(part==='done'){ const N=18; for(let i=0;i<N;i++){ const a=c-W+2*W*i/N,b=a+2*W/N,h=Math.min(hy(a),hy(b),9)-.1,hm=hy((a+b)/2)-.15; bb(B,VX0,BX1-.35,y0,y0+Math.max(.1,hm),a,b,BLK); for(let j=0;j*1.05<h-.1;j++) F.bb(G,a+.04,b-.04,y0+.05+j*1.05,Math.min(y0+h,y0+(j+1)*1.05)-.02,.02,.12,shade(pick(R()<.14?H.WARM:H.GLASS),.4)); } for(let k=1;k<8;k++){ const t=PI*k/8,q=[c+Math.cos(t)*W,y0+Math.sin(t)*VR],e=[c+Math.cos(t)*2.1,y0+Math.sin(t)*1.0]; F.bar(L,e,q,.2,.32,I()); } for(let k=0;k<8;k++){ const e=k=>[c+Math.cos(PI*k/8)*2.1,y0+Math.sin(PI*k/8)*1.0]; F.bar(L,e(k),e(k+1),.24,.36,I()); } F.bb(L,c-W,c+W,y0-.1,y0+.2,0,.9,I()); mesh(B,m.black); mesh(G,m.pane); C.epi(BX1-.4,y0+VR+.2,c,.7); } mesh(L); };
  // jagged top of a snapped stack or torn wall
  const BLK=[8,8,8], jag=(L,x,z,y,r,h,cols=FIRE)=>{ for(let i=0;i<16;i++){ if(R()<.3) continue; const t=i/16*2*PI,k=h*Math.pow(R(),1.6)+.2; L.push([at(GEO(2*r*Math.tan(PI/16)*.9,k,.16),x+Math.sin(t)*r,y+k/2,z+Math.cos(t)*r,J(.35),t,J(.35)),shade(pick(cols),.3)]); } };
  const stackPart=(x,z,h,r,{band=1,cols}={})=>{ if(cols){ const L=[],n=Math.max(1,Math.round(h/1.5)),e=h/n; for(let j=0;j<n;j++) L.push([at(cy(r,r,e-.1,14),x,(j+.5)*e,z),shade(pick(cols),.35)]); mesh(L,m.any); add(cy(r-.1,r-.1,h-.2,12),m.black,x,h/2,z); } else C.bstack(x,z,h,r,{band}); };
  const pads=()=>{ const L=[]; STACKS.forEach(([x,z,,r])=>L.push([at(cy(r+.15,r+.15,.5,16),x,.25,z),shade([170,168,162],.1)])); mesh(L,m.any); };
  const beams=(L,x,z,n,len,al)=>{ for(let i=0;i<n;i++){ const y=.3+(i>>1)*.42,o=(i%2)*.7-.35; al?bb(L,x+o-.2,x+o+.2,y,y+.4,z-len/2,z+len/2,shade(pick(PRIMER),.3)):bb(L,x-len/2,x+len/2,y,y+.4,z+o-.2,z+o+.2,shade(pick(PRIMER),.3)); } [-1,1].forEach(s=>al?bb(L,x-.8,x+.8,0,.3,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60]):bb(L,x+s*len*.35-.15,x+s*len*.35+.15,0,.3,z-.8,z+.8,[120,92,60])); };
  const crate=(L,x,z,w,d,h,q=[176,140,90])=>{ bb(L,x-w/2,x+w/2,0,h,z-d/2,z+d/2,shade(q,.15)); [-1,0,1].forEach(o=>bb(L,x-w/2-.05,x+w/2+.05,h*.5+o*h*.35-.08,h*.5+o*h*.35+.08,z-d/2-.05,z+d/2+.05,shade(q.map(a=>a*.78),.1))); };
  const panels=(L,x,z,k,al)=>{ for(let i=0;i<k;i++) al?bb(L,x-1.15,x+1.15,.3+i*.28,.54+i*.28,z-.75,z+.75,shade(pick(CONC),.2)):bb(L,x-.75,x+.75,.3+i*.28,.54+i*.28,z-1.15,z+1.15,shade(pick(CONC),.2)); bb(L,x-1.2,x+1.2,0,.3,z-1.2,z+1.2,[120,92,60]); };
  // a burnt wreck of the tank, turret blown off or still on
  const wreck=(turretOff)=>{ const t=C.tank(TX,ZC,0,{hull:m.dark,dark:m.rub,turret:turretOff?0:1,aim:PI}); t.scale.setScalar(1.2); return t; };
  return {C,brick,foot,aw,lpost,hallwall,baywall,attic,flip,blocks,latt,crane,teeth,tooth,jag,stackPart,pads,beams,crate,panels,wreck,V};
};

registerBuilding({ id:'fr-mill', name:'French Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// in the game the tower crane on the workshop roof slews slowly with the turret on its hook, about thirty-five degrees
// toward the front over the workshop roof and back; it never swings the load over the taller assembly bay.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const {skin,CONC,THREE,add,extrude,root,m,PI,V,cy,at,bg,merge,bar,bx,shade,bb,roof,pick,face,frame,trim,STEEL,HZ,glaze,posts,hazard,shutter,unit,tank,turret,mesh,GEO,flat,lattice,pipe,RED,BLU,YEL,drum,cont,rounds,wheel,barrier,tufts,forklift,sign}=H;
  const K=kit(H), {C,flip}=K, blocks=K.blocks;
  // ---------- main production hall: saw-tooth north lights running the full length, brick walls ----------
  { bx(AX0,AX1,0,2.2,AZ0+.14,AZ1-.14,m.slab); bx(AX0+.14,AX1,2.2,AE,AZ0+.14,AZ1-.14,m.slab); for(let i=0;i<NT;i++) K.tooth(i); K.hallwall(); const FZ=face('z',AZ1-.12); trim(FZ,AX0+1.1,-10.7,3.0,.42); trim(FZ,-2.3,AX1-1.1,3.0,.42);
    bx(-10.4,-2.6,0,6.2,AZ1-.2,AZ1,m.dark); shutter(face('z',AZ1),-9.6,-3.4,.1,5.6,[86,114,98]); hazard(face('z',AZ1),-10.2,-9.6,0,5.7,0,.5,1); hazard(face('z',AZ1),-3.4,-2.8,0,5.7,0,.5,1); bx(-10.4,-2.6,5.6,6.2,AZ1-.1,AZ1+.7,m.slab); }

  // ---------- tall assembly bay: shutter up, tanks on the line, one rolling out ----------
  { const x0=4,x1=16,z0=-16,z1=-.4,F=face('x',x1),B=face('z',z1);
    [[z0,DZ[0]],[DZ[1],z1]].forEach(([a,b])=>{ bx(x1-.5,x1,0,2.2,a,b,m.slab); bx(x1-.5,x1,2.2,BH,a,b,m.clad); }); bx(x1-.5,x1,DH,BH,DZ[0],DZ[1],m.clad); bx(x0,x1,0,BH,z0,z0+.4,m.clad); bx(x0,x1-.02,0,BH,z1-.4,z1,m.clad); bx(x0,x0+.4,0,BH,z0,z1,m.clad); bx(x0,x1,BH-.3,BH,z0,z1,m.deck);
    [[x0,x1-.5,z1-.5,z1+.3],[x0,x1-.5,z0-.3,z0+.5],[x0-.1,x0+.6,z0-.3,z1+.3]].forEach(q=>bx(q[0],q[1],BH,BH+.75,q[2],q[3],m.slab)); C.cornice(B,x0,x1,BH+.85,{h:1,d:.45,q:C.CREAM[0],bs:.75}); K.attic();
    bx(x0+.4,x1+.2,0,.16,z0+.4,z1-.4,m.inC); bx(x0+.42,x0+.6,.1,BH-.4,z0+.4,z1-.4,m.inC); bx(x0+.5,x1-.5,.1,BH-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC); 
    { const L=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(L,x-.25,x+.25,DH+.4,DH+.9,z0+.4,z1-.4,[190,140,40]); } add(merge(L),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    // door frame, hazard posts, rolled shutter, light strip
    hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); shutter(F,DZ[0],DZ[1],DH-2.2,DH,[168,174,164]); trim(F,z0,z1+.1,DH+1.25,.55); trim(B,x0,x1,DH+1.25,.4);
    K.baywall();
    // the plant's name in two lines over the windows
    C.hsign(F,ZC,BH-2.75,['ATELIERS','DE CHARS'],{size:1.4,pad:.6});
    // roof plant
    unit(6.9,BH,-12.4,3.2,1.5,4.4,2); unit(7.4,BH,-5.6,2.6,1.5,3.6,2); { const L=[]; bb(L,4.9,5.7,BH+.4,BH+1.2,-10.2,-2.2,[150,152,148]); for(let i=0;i<6;i++) bb(L,4.8,5.8,BH+.35,BH+1.26,-10+i*1.4,-9.85+i*1.4,[90,92,92]); [-9,-4].forEach(z=>bb(L,5.1,5.5,BH,BH+.5,z-.2,z+.2,[70,70,70])); add(merge(L),m.any); } }

  // ---------- low workshop and offices: concrete, ribbon glazing, second shutter ----------
  const mosaic=(F,a,b)=>{ const L=[],n=Math.round((b-a)/.8); for(let i=0;i<n;i++) for(let j=0;j<2;j++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,8.12+j*.5,8.6+j*.5,.1,.26,shade(pick(C.BLANC),.16)); mesh(L); };
  { const x0=4,x1=15,z0=-.4,z1=14,H=13.2,FX=face('x',x1),FZ=face('z',z1); bx(x0,x1,0,H,z0,z1,m.slab); bx(x0,x1+.5,H,H+.9,z0,z1+.5,m.slab); bx(x0+.3,x1-.1,H+.8,H+.95,z0,z1-.1,m.deck); trim(FX,z0+.1,z1+.4,H+.45,.62); trim(FZ,x0,x1+.4,H+.45,.62);
    glaze(FX,.6,z1-.6,9.4,11.8,12,2,{warm:.2}); glaze(FZ,x0+.7,x1-.6,9.4,11.8,9,2,{warm:.2}); FX.bx(z0,z1,7.6,8.1,0,.45,m.steel); FZ.bx(x0,x1,7.6,8.1,0,.45,m.steel); glaze(FX,7.8,z1-.6,4.2,6.8,6,2,{warm:.25}); glaze(FZ,x0+.7,x1-.6,4.2,6.8,9,2,{warm:.3}); glaze(FZ,x0+.7,8.6,1.0,2.7,4,1,{warm:.4}); shutter(FX,.9,6.3,.1,5.9,[176,120,60]); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.5,0,.9,m.steel); FX.bx(9.6,11.2,.1,2.8,0,.2,m.dark); FX.bx(9.1,11.7,2.9,3.15,0,1.3,m.steel); posts(FX,[7.35,z1-.25],0,H,.24,.4); posts(FZ,[x0+.3,9.3,x1-.25],0,H,.24,.4);
    { const wx=[[.3,13.7,9.1,12.1],[7.5,13.7,3.9,7.1],[0,7.3,0,6.6],[9.1,11.7,0,3.2],[-1,15,7.5,8.2]], wz=[[4.4,14.7,9.1,12.1],[4.4,14.7,3.9,7.1],[4.4,8.9,.7,3],[3,16,7.5,8.2]]; skin(FX,z0+.1,z1-.1,.05,H-.1,{...blocks,holes:wx}); skin(FZ,x0+.1,x1-.1,.05,H-.1,{...blocks,holes:wz}); mosaic(FX,7.6,13.6); mosaic(FX,.4,6.9); mosaic(FZ,4.7,9.0); mosaic(FZ,9.6,14.6); }
    unit(12.4,H+.9,11.4,2.8,1.4,3.0); unit(6.4,H+.9,11.6,2.4,1.2,2.4); { const x=6.0,z=6.6; add(cy(.16,.2,2.4,8),m.steel,x,H+2,z); const g=new THREE.SphereGeometry(1.5,16,6,0,PI*2,0,1.05); g.rotateX(PI); g.translate(0,1.5,0); g.rotateZ(-.75); g.rotateY(-.5); const q=add(g,m.dish,x+.2,H+3.2,z); bar([x+.2,H+3.2,z],[x+1.3,H+4.6,z+.6],.07,m.dark,4); } }

  // ---------- exhaust stacks: steel, guyed on a frame behind the bay ----------
  STACKS.forEach(([x,z,h,r])=>C.bstack(x,z,h,r,{}));
  { const L=[]; [6,14,22,29].forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,STEEL[0])); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,29.3,-16.85,-16.55,STEEL[1])); [6.4,9.4,12.4].forEach(x=>bb(L,x-.15,x+.15,22,22.3,-17.4,-16.0,STEEL[0])); add(merge(L),m.beam); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=9.4,Z=3.6,y0=14,y1=31,L=[],JL=[],Yq=[222,160,38],w=.85; const lat=(A,B,ux,uy,L=JL)=>{ /* square lattice between A and B */ const a=V(...A),b=V(...B),n=Math.round(a.distanceTo(b)/1.6); const c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w)); c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(Yq,.2)]); for(let i=0;i<n;i++){ const p=a.clone().lerp(b,i/n).add(c[k]),q=a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]); L.push([bg(p.toArray(),q.toArray(),.075,.075,4),shade(Yq,.3)]); } }); };
    // the mast stays put; the jib, its ties, cab, trolley, hook and the turret on it slew as one group about the mast
    lat([X,y0,Z],[X,y1,Z],V(1,0,0),V(0,0,1),L); const n0=root.children.length; lat([X-6.5,y1+1,Z],[X+JIB,y1+1,Z],V(0,1,0),V(0,0,1)); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>JL.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>JL.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Yq])); bb(L,X-1.5,X+1.5,y0-.5,y0+.4,Z-1.5,Z+1.5,[140,138,130]); add(merge(L),m.any); add(merge(JL),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+JIB-1.4,ty=16.5; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }

  // ---------- tanks: primer hull on the line, finished one driving out ----------
  { const zc=(DZ[0]+DZ[1])/2; C.tank(TX,zc,0,{aim:PI}).scale.setScalar(1.2); const L=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([150,146,136],.3)); add(merge(L),m.any); bx(15.2,17.4,0,.14,.6,6.6,m.slab); }

  // ---------- finish: trims, downpipes, lamps, ladders, rails, access ----------
  { const L=[],Q=[],W=[214,220,222],DK=[52,60,66],LT=[255,226,160]; const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
    const FX=face('x',16),OX=face('x',15),HZ=face('z',15),OZ=face('z',14);
    // eaves, corner trims and downpipes
    bb(L,14.9,15.22,0,13.2,13.8,14.2,W);
    C.downpipe(HZ,[AX0+.2,-6,AX1-.2],.1,16.2,{d:.42}); C.downpipe(FX,[-14.5],.1,21.6,{d:.4}); pipe(L,[[15.35,12.9,7.3],[15.35,.2,7.3]],.13,W);
    // roof edge rails on the bay and the workshop
    const rail=(pts,y)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.7)); [.6,1.15].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y-.1,z],[x,y+1.15,z],.06,.06,4),YEL]); } } }; rail([[4.2,-.35],[15.2,-.35]],BH+.95); rail([[4.4,14.2],[15.2,14.2],[15.2,.2]],14.1);
    // caged ladder up the bay corner, door lamps, bay number, warning lights
    
    [-13.9,-8.2,-2.6].forEach(s=>lampAt(FX,s,12.5)); [-12.4,.9].forEach(s=>lampAt(HZ,s,5.4)); [.1,7.1,12.6].forEach(s=>lampAt(OX,s,8.4)); [5.6,10.4,14.2].forEach(s=>lampAt(OZ,s,8.4)); 
    
    // window mullion fins and sills in pale metal
    [[OX,.3,13.7],[OZ,4.4,14.7]].forEach(([F,a,b])=>[[9.15,12.05]].forEach(([c,d])=>{ F.bb(L,a,b,c-.1,c+.15,0,.5,W); F.bb(L,a,b,d-.1,d+.15,0,.42,W); }));
    // duct and cable tray across the workshop wall, transformer by the stacks
    pipe(L,[[15.6,8.8,8.6],[15.6,8.8,13.4]],.2,[176,184,188]); bb(L,15.0,16.6,.1,2.2,-18.9,-17.1,[96,120,112]); for(let i=0;i<5;i++) bb(L,16.6,16.9,.3,2,-18.7+i*.34,-18.55+i*.34,[116,140,132]);
    mesh(L); mesh(Q,m.sign); }

  // ---------- modern clutter along the walls ----------
  const P=[]; [[16.0,-1.0,BLU],[16.1,-2.3,RED],[16.2,8.4,BLU],[17.4,8.9,YEL],[3.0,16.0,RED],[1.6,16.0,BLU],[2.3,17.0,RED]].forEach(q=>drum(P,...q));
  cont(8.4,0,16.4,[176,66,40]); cont(8.8,2.75,16.3,[58,104,128]);
  cont(-13.4,0,16.5,[86,112,66]);
  rounds(P,16.6,11.0); rounds(P,16.8,13.6); rounds(P,13.8,16.4);  wheel(P,-1.0,16.2,4); wheel(P,17.6,-14.8,3);
  { const x=-6.6,z=16.9; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([92,98,66],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[62,66,46]]); }); }
  mesh(P); forklift(17.8,3.8,PI/2); [[18.6,8.4,.05],[18.8,11.8,-.04],[17.8,-17.2,PI/2]].forEach(q=>barrier(...q)); tufts([[-15.8,15.6],[3.6,15.5],[15.6,14.6],[16.6,-15.9],[18.2,10.0],[-10,17.3]]);
},

// ---------- 1: slabs and footings, first columns, crane mast starting, steel, glass and panels on site ----------
build1(H){
  const K=kit(H), C=K.C, {m,bx,bb,mesh,face,skin,steelframe,siteboard,shade,pick,PRIMER,CONC,CLAD,YEL,tufts}=H;
  bx(AX0,AX1,0,.6,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.6,BZ0,BZ1,m.slab); bx(WX0,WX1,0,.6,WZ0,WZ1,m.slab); K.pads();
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:4,nz:6,floors:2,upto:.27}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:3,upto:.24});
  // workshop: first precast panels on the lit corner
  skin(face('x',WX1),WZ0+.1,WZ1-.1,.6,3.6,{...K.blocks,holes:[[.9,6.3,0,6],[9.6,11.2,0,3]]}); skin(face('z',WZ1),WX0+.1,WX1-.1,.6,2.1,K.blocks);
  // granite foot and the first brick courses of the hall
  { const F=face('z',AZ1-.14); K.foot(F,AX0,-6,.02,2.2,{d1:.3,holes:[[-10.4,-2.6,0,2.3]]}); bx(AX0+.1,-10.4,.5,2.2,AZ1-.6,AZ1-.14,m.slab); K.brick(F,AX0,-10.4,2.2,3.6,{top:s=>3.6-(s+16)*.22}); bx(AX0+.2,-12.5,2.2,2.8,AZ1-.6,AZ1-.14,m.slab); }
  const L=[]; K.crane(L,6.2,{jib:0}); { const [x,z,,r]=STACKS[0]; } mesh(L,m.any); C.bstack(STACKS[0][0],STACKS[0][1],3.8,STACKS[0][3],{full:STACKS[0][2]});
  const D=[]; K.beams(D,-6,17.0,8,9); K.beams(D,-12,-8,6,7.5,1); K.beams(D,-1,-3,6,6,1); [[1.2,9.4],[-1.6,9.4],[-4.4,9.4]].forEach(([x,z])=>{ bb(D,x-1.1,x+1.1,.6,.8,z-1.6,z+1.6,[150,116,74]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(D,x-1.05+i*.53,x-.57+i*.53,.8+k*.34,1.1+k*.34,z-1.5,z+1.5,shade(pick(C.BRICK),.2)); }); K.panels(D,18.4,-12,5); K.panels(D,18.4,-7.6,4); K.panels(D,18.4,9.4,4);
  for(let i=0;i<5;i++) bb(D,-14.6+i*1.5,-13.4+i*1.5,.6,1.1+(i%2)*.4,4,9.2,shade(pick(CLAD),.2)); mesh(D,m.any);
  siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
},
// ---------- 2: every frame up with its saw-tooth trusses, bay framed and scaffolded, stacks rising, crane at full height ----------
build2(H){
  const K=kit(H), C=K.C, {m,bx,bb,mesh,face,skin,glaze,steelframe,scaffold,siteboard,hazard,shade,pick,PRIMER,CONC,STEEL,tufts}=H;
  bx(AX0,AX1,0,2.2,AZ0+.14,AZ1-.14,m.slab); K.foot(face('z',AZ1-.14),AX0,AX1,.02,2.2,{holes:[[-10.4,-2.6,0,2.3]],d1:.3}); bx(-10.4,-2.6,0,2.2,AZ1-.2,AZ1-.1,m.black); K.pads();
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:4,nz:6,floors:2}); bx(AX0+.5,AX1-.5,AE/2-.6,AE/2-.4,AZ0+.5,AZ1-.5,m.deck);
  const L=[]; K.teeth(L,[0,1,2,3]); K.crane(L,CY1,{load:9});
  // brick going up between the frames, stepped down toward the open end, arches waiting for their glass
  { const F=face('z',AZ1-.14), top=x=>x<-11?AE-1.4:x<-6?10.4:x<-1?6.6:3.6, lo=[-13.5,-8.5].map(c=>[c,WLO[0]]),up=[[-13.5,WUP[0]]]; [[AX0,-11],[-11,-6],[-6,-1],[-1,AX1]].forEach(([a,b])=>bx(a,b,2.2,top((a+b)/2)-.1,AZ1-.5,AZ1-.16,m.black)); K.brick(F,AX0+.05,AX1-.05,2.2,AE,{bands:BANDS,top,holes:[...C.archholes(lo,WW,WLO[1]),...C.archholes(up,WW,WUP[1]),[-10.3,-2.7,0,6.2]]}); K.aw(F,lo,WW,WLO[1],{rise:.4,glass:0}); K.aw(F,up,WW,WUP[1],{rise:.7,glass:0}); [[AX0+.5,AE-1.6],[-11,10],[-6,6.4],[-1,5],[AX1-.5,4]].forEach(([s,h])=>K.lpost(F,s,2.3,h)); }
  // assembly bay: full frame, door frame set, scaffold up the sunlit face
  bx(BX0,BX1,0,.6,BZ0,BZ1,m.slab); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:3}); hazard(face('x',BX1),DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(face('x',BX1),DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); face('x',BX1).bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel);
  scaffold(face('x',BX1),DZ[1]+1.0,BZ1-.2,BH-2); scaffold(face('x',BX1),BZ0+.2,DZ[0]-1.0,BH-2);
  K.attic('frame');
  // workshop: ground floor in precast concrete, frame above
  bx(WX0,WX1,0,7.6,WZ0,WZ1,m.slab); bx(WX0+.3,WX1-.3,7.6,7.9,WZ0+.3,WZ1-.3,m.deck); skin(face('x',WX1),WZ0+.1,WZ1-.1,.05,7.5,{...K.blocks,holes:[[.3,6.9,0,6.6],[9.1,11.7,0,3.2],[7.5,13.7,3.9,7.1]]}); skin(face('z',WZ1),WX0+.1,WX1-.1,.05,7.5,{...K.blocks,holes:[[4.4,14.7,3.9,7.1],[4.4,8.9,.7,3]]});
  face('x',WX1).bx(.3,6.9,.1,6.6,-.1,.05,m.black); face('x',WX1).bx(7.5,13.7,3.9,7.1,-.1,.05,m.black); face('z',WZ1).bx(4.4,14.7,3.9,7.1,-.1,.05,m.black); { const Q=[]; [[face('x',WX1),7.5,13.7],[face('z',WZ1),4.4,14.7]].forEach(([F,s0,s1])=>{ for(let x=s0;x<=s1+.01;x+=(s1-s0)/6) F.bb(Q,x-.12,x+.12,3.9,7.1,0,.3,STEEL[1]); F.bb(Q,s0,s1,3.75,3.95,0,.4,STEEL[2]); }); for(let z=.3;z<=6.91;z+=1.32) face('x',WX1).bb(Q,z-.12,z+.12,.1,6.6,0,.3,PRIMER[0]); face('x',WX1).bb(Q,.3,6.9,6.0,6.6,0,.6,PRIMER[1]); mesh(Q,m.any); } steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,WH,{nx:2,nz:3,floors:2});
  // stacks going up section by section
  [23,14,6].forEach((h,i)=>C.bstack(STACKS[i][0],STACKS[i][1],h,STACKS[i][3],{full:STACKS[i][2]}));
  [6,14].forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,shade(pick(PRIMER),.2))); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,14.3,-16.85,-16.55,shade(pick(PRIMER),.2))); mesh(L,m.any);
  const D=[]; K.beams(D,-6,17.0,4,9); K.crate(D,1.2,16.6,4.2,2.4,1.8); K.panels(D,18.4,-12,3); mesh(D,m.any); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
},
// ---------- 3: closed in; last saw-tooth and the bay's lit face still open, no shutter, no tank, stacks topped out ----------
build3(H){
  const K=kit(H), C=K.C, {m,bx,bb,mesh,face,skin,glaze,posts,trim,shutter,hazard,scaffold,siteboard,unit,merge,add,shade,pick,PRIMER,CONC,STEEL,tufts}=H, flip=K.flip, B=K.blocks;
  // production hall: walls and three teeth finished, the fourth still frame
  bx(AX0,AX1,0,2.2,AZ0+.14,AZ1-.14,m.slab); bx(AX0+.14,AX1,2.2,AE,AZ0+.14,AZ1-.14,m.slab); const FZ=face('z',AZ1);
  K.hallwall(-1); K.foot(face('z',AZ1-.14),-1,AX1,.02,2.2,{d1:.3}); { const F=face('z',AZ1-.14); K.brick(F,-1,AX1-.05,2.2,10.4,{bands:BANDS,holes:C.archholes([[1.5,WLO[0]]],WW,WLO[1])}); bx(-1,AX1,10.4,AE,AZ1-.2,AZ1-.1,m.black); F.bx(1.5-WW/2,1.5+WW/2,WLO[0],10.1,0,.05,m.black); }
  for(let i=0;i<3;i++) K.tooth(i); const L=[]; K.teeth(L,[3]); mesh(L,m.beam);
  bx(-10.4,-2.6,0,6.2,AZ1-.2,AZ1,m.dark); shutter(FZ,-9.6,-3.4,.1,5.6,[86,114,98]); hazard(FZ,-10.2,-9.6,0,5.7,0,.6,1); hazard(FZ,-3.4,-2.8,0,5.7,0,.6,1); scaffold(face('z',AZ1),-1.0,4,15.5);
  // assembly bay: three faces closed, the lit face sheeted only below the door head, door still an empty opening
  { const F=face('x',BX1); [[BZ0,DZ[0]],[DZ[1],BZ1]].forEach(([a,b])=>{ bx(BX1-.5,BX1,0,2.2,a,b,m.slab); bx(BX1-.5,BX1,2.2,DH+1.6,a,b,m.clad); }); bx(BX0,BX1,0,BH,BZ0,BZ0+.4,m.clad); bx(BX0,BX1-.02,0,BH,BZ1-.4,BZ1,m.clad); bx(BX0,BX0+.4,0,BH,BZ0,BZ1,m.clad); bx(BX0,BX1,BH-.3,BH,BZ0,BZ1,m.deck); bx(BX0+.4,BX1+.2,0,.16,BZ0+.4,BZ1-.4,m.inC);
    hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); 
    K.baywall(0);
    const S=[]; for(let i=0;i<=4;i++){ const z=BZ0+.3+i*(BZ1-BZ0-.6)/4; bb(S,BX1-.5,BX1-.1,DH+1.6,BH,z-.2,z+.2,shade(pick(PRIMER),.2)); } [15.4,18.8].forEach(y=>bb(S,BX1-.5,BX1-.1,y,y+.4,BZ0,BZ1,shade(pick(PRIMER),.2))); mesh(S,m.any); bx(BX1-.9,BX1-.5,DH+1.6,BH-.3,BZ0+.4,BZ1-.4,m.black); scaffold(F,BZ0+.2,BZ1-.2,BH-2.2); K.attic('frame');
    [[BX0,BX1+.4,BZ1-.5,BZ1+.3],[BX1-.5,BX1+.4,BZ0-.3,BZ1+.3],[BX0,BX1+.4,BZ0-.3,BZ0+.5],[BX0-.1,BX0+.6,BZ0-.3,BZ1+.3]].forEach(q=>bx(q[0],q[1],BH,BH+.75,q[2],q[3],m.slab)); }
  // workshop finished in concrete and glass, roof plant waiting
  { const FX=face('x',WX1),FW=face('z',WZ1); bx(WX0,WX1,0,WH,WZ0,WZ1,m.slab); bx(WX0,WX1+.5,WH,WH+.9,WZ0,WZ1+.5,m.slab); bx(WX0+.3,WX1-.1,WH+.8,WH+.95,WZ0,WZ1-.1,m.deck); trim(FX,WZ0+.1,WZ1+.4,WH+.45,.62); trim(FW,WX0,WX1+.4,WH+.45,.62);
    glaze(FX,.6,WZ1-.6,9.4,11.8,12,2,{warm:.1}); glaze(FW,WX0+.7,WX1-.6,9.4,11.8,9,2,{warm:.1}); FX.bx(WZ0,WZ1,7.6,8.1,0,.45,m.steel); FW.bx(WX0,WX1,7.6,8.1,0,.45,m.steel); glaze(FX,7.8,WZ1-.6,4.2,6.8,6,2,{warm:.1}); glaze(FW,WX0+.7,WX1-.6,4.2,6.8,9,2,{warm:.1}); FX.bx(.9,6.3,.1,5.9,-.05,.1,m.black); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.5,0,.9,m.steel); posts(FX,[7.35,WZ1-.25],0,WH,.24,.4); posts(FW,[WX0+.3,9.3,WX1-.25],0,WH,.24,.4);
    skin(FX,WZ0+.1,WZ1-.1,.05,WH-.1,{...B,holes:[[.3,13.7,9.1,12.1],[7.5,13.7,3.9,7.1],[0,7.3,0,6.6],[-1,15,7.5,8.2]]}); skin(FW,WX0+.1,WX1-.1,.05,WH-.1,{...B,holes:[[4.4,14.7,9.1,12.1],[4.4,14.7,3.9,7.1],[3,16,7.5,8.2]]}); unit(12.4,WH+.9,11.4,2.8,1.4,3.0); }
  // stacks: two finished, the tallest still a section short; crane lifting it
  STACKS.forEach(([x,z,h,r],i)=>C.bstack(x,z,i?h:h-6,r,{full:h}));
  const N=[]; K.crane(N,CY1,{load:2}); [6,14,22,29].forEach(y=>bb(N,4.9,13.9,y,y+.3,-16.85,-16.55,STEEL[0])); [4.9,13.7].forEach(x=>bb(N,x,x+.3,0,29.3,-16.85,-16.55,STEEL[1])); bb(N,15.2,17.4,0,.14,.6,6.6,[170,168,162]); mesh(N,m.any);
  siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
},
// ---------- just hit: saw-tooth roofs gone, walls torn, crane toppled across the hall, tank burnt in the door ----------
destroyed1(H){
  const K=kit(H), C=K.C, {m,bx,bb,mesh,face,broken,rubble,scorch,steelframe,trim,shade,pick,BURNT,tufts,add,cy}=H, flip=K.flip;
  scorch(AX0,BX1+2,BZ0-2,AZ1+2); bx(AX0,AX1,0,.4,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.3,BZ0,BZ1,m.slab);
  // hall: torn walls, a row of burnt saw-tooth trusses at the far end, bare columns
  C.brokenwall(face('z',AZ1),AX0,AX1,s=>s<-12.5?13:s<-5?2.6+Math.abs(Math.sin(s*.8))*4:s<0?7.4:4.2,{kind:'nbrick',bands:BANDS}); C.brokenwall(flip(face('x',AX0)),AZ0,AZ1,s=>s<-5?AE-Math.abs(s+10)*.4:9-Math.abs(s)*.3,{kind:'nbrick',bands:BANDS}); C.brokenwall(flip(face('z',AZ0)),AX0,AX1,s=>AE+(s<-6?TH*.5:-2),{kind:'nbrick',bands:BANDS});
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:4,nz:6,floors:2,upto:.8,cols:FIRE,brace:0}); const L=[]; K.teeth(L,[0,1,2],{cols:FIRE,zs:[AZ0+.4,AZ0+5.3],ridge:0}); K.teeth(L,[0],{cols:FIRE,zs:[AZ0+10.2],ridge:0}); [0,1,2].forEach(i=>{ const b=AX0+(i+1)*TW; bb(L,b-.22,b+.22,AE+TH-.4,AE+TH,AZ0+.2,AZ0+5.5+(i===0?4.9:0),FIRE[0]); }); { const F=face('z',AZ0+5.3); F.bar(L,[AX0+3*TW+.4,AE-.6],[AX1-.4,AE-4.2],.4,.4,FIRE[1]); }
  trim(face('z',AZ1),AX0+1.1,AX0+4.2,3.0,.5);
  // what is left of the piers, pale bands and arched openings along the hall; torn oxide roof sheets on the first two teeth
  { const F=face('z',AZ1); K.foot(F,AX0,AX1,.02,2.2,{cols:C.burn(C.LIME),d1:.3,holes:[[-10.4,-2.6,0,2.3]]}); [[AX0+.5,13],[-11,7.5],[-6,4.6],[-1,9.5],[AX1-.5,6]].forEach(([s,h])=>K.lpost(F,s,2.3,h,{q:[62,66,62]})); const o={cols:BRB,ring:[[150,138,116],[128,116,98]],glass:0,rd:.36,fill:.2}; C.archwins(F,[[-13.6,WLO[0]]],3.0,WLO[1],{rise:.4,...o}); C.archwins(F,[[1.5,3.0]],WW,2.6,{rise:.4,...o}); }
  [0,1].forEach(i=>{ const a=AX0+i*TW,b=a+TW,z1=i?AZ0+5:AZ0+10; C.brokenroof({kind:'lean',A:[a,AE+.3,z1],B:[a,AE+.3,AZ0+.2],C:[b,AE+TH+.2,AZ0+.2],D:[b,AE+TH+.2,z1],mat:'zinc',keep:.55}); }); C.sheetfall(AX0+1,AX1-3,-4,12,34,C.ZINC,3.2);
  // assembly bay: the door frame still stands round the burnt tank, a high corner remains
  { const F=face('x',BX1); C.brokenwall(F,BZ0,BZ1,s=>s<DZ[0]-.8?19-(s-BZ0)*1.2:s>DZ[1]+.8?9.5:0,{kind:'nbrick',bands:[4.6,7.6,12.9,16.3]}); K.foot(F,BZ0,DZ[0]-.8,.02,2.2,{cols:C.burn(C.LIME),d1:.3}); K.lpost(F,BZ0+.55,2.3,17,{q:[62,66,62]}); K.lpost(F,BZ1-.55,2.3,9,{q:[62,66,62]}); C.brokenwall(flip(face('z',BZ0)),BX0,BX1,s=>21-(s-BX0)*.5,{kind:'nbrick',bands:BANDS}); C.brokenwall(flip(face('x',BX0)),BZ0,BZ1,s=>20-(s-BZ0)*.4,{kind:'nbrick',bands:BANDS});
    for(let i=0;i<14;i++){ [DZ[0]-.8,DZ[1]].forEach((a,k)=>F.bb(L,a,a+.8,i*.62,i*.62+.6,-.2,.7,i%2?[30,28,26]:k?[120,92,40]:[150,112,44])); } F.bar(L,[DZ[0]-1.0,8.68],[DZ[1]+1.0,6.6],.7,.9,[60,56,52]); }
  // the end of the glass arch still hangs on the high corner
  { const c=(BZ0+BZ1)/2,W=(BZ1-BZ0)/2+.15; for(let k=0;k<7;k++){ const e=k=>{ const t=PI*(1-k/15); return [c+Math.cos(t)*W,17+Math.sin(t)*VR]; },[a,u]=e(k),[b,v]=e(k+1); C.beam(L,[15.7,u,a],[15.7,v,b],.9,.45,[66,72,68]); if(k<5) C.beam(L,[12.6,u,a],[12.6,v,b],.3,.35,FIRE[1]); if(k%2===0&&k<5) C.beam(L,[12.6,u,a],[15.7,u,a],.2,.25,FIRE[0]); } C.beam(L,[15.7,17,BZ0+.4],[15.7,20,BZ0+4.2],.2,.25,[66,72,68]); C.beam(L,[17.4,.4,-9.4],[17.8,1.5,-3.0],.4,.4,[70,76,72]); }
  // workshop: concrete shell burnt out
  broken(face('x',WX1),WZ0,WZ1,s=>s>.6&&s<6.6?0:6.5+Math.abs(Math.cos(s*.5))*4,{cols:BCONC,w:2.3}); broken(face('z',WZ1),WX0,WX1,s=>9-Math.abs(s-9)*.5,{cols:BCONC,w:2.3});
  // crane: mast snapped at the roof and laid across the hall, jib folded on the rubble
  K.latt(L,[CX,6.5,CZ],[-9.5,8.6,8.2],{q:[170,124,40]}); K.latt(L,[-9.5,8.6,8.2],[-12.2,2.2,-6.4],{q:[160,116,38]}); bb(L,CX-1.6,CX+1.6,0,6.2,CZ-1.6,CZ+1.6,[96,92,86]);
  // stacks: one torn off, one standing scorched, one snapped low
  STACKS.forEach(([x,z,h,r],i)=>{ if(i===1) C.bstack(x,z,h,r,{}); else C.bstack(x,z,h*[.6,1,.36][i],r,{part:'broken'}); });
  [6,14].forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,FIRE[0])); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,17,-16.85,-16.55,FIRE[1]));
  mesh(L,m.any); K.wreck(1); { const t=C.turret(m.dark,m.rub); t.position.set(18.4,.95,-1.2); t.rotation.set(0,-PI/2,.38); }
  H.cont(8.4,0,16.4,[70,52,44]); H.cont(-13.4,0,16.5,[62,60,48]);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,5.5,260,{ember:.08}); rubble(BX0+.4,BX1-1.2,BZ0+.4,BZ1-.4,4.2,90,{ember:.08}); rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4.6,110,{ember:.06}); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- burnt out: low heaps, stack stumps, the crane boom bent over the rubble, tank hull in the doorway ----------
destroyed2(H){
  const K=kit(H), C=K.C, {m,bx,bb,mesh,face,broken,rubble,scorch,tufts}=H, flip=K.flip;
  scorch(AX0-1,BX1+2.5,BZ0-2.5,AZ1+2); scorch(AX0,AX1,AZ0,AZ1); bx(BX0,BX1,0,.3,BZ0,BZ1,m.slab);
  broken(face('z',AZ1),AX0,AX1,s=>1.8+Math.abs(Math.sin(s*.9)),{w:1.3,cols:BRB}); broken(flip(face('x',AX0)),AZ0,AZ1,s=>2.6,{w:1.3,cols:BRB}); broken(flip(face('z',AZ0)),AX0,BX1,s=>3.4-Math.abs(s)*.06,{w:1.3,cols:BRB});
  broken(face('x',BX1),BZ0,BZ1,s=>s>DZ[0]-.8&&s<DZ[1]+.8?0:2.6,{w:1.3,cols:BRB}); broken(face('x',WX1),WZ0,WZ1,s=>1.6+Math.abs(Math.cos(s*.5)),{cols:BCONC,w:2.3}); broken(face('z',WZ1),WX0,WX1,s=>2.2,{cols:BCONC,w:2.3});
  const L=[]; K.latt(L,[CX+2.4,.9,CZ+5.4],[1.2,6.6,3.0],{q:[160,116,38]}); K.latt(L,[1.2,6.6,3.0],[-9.6,1.2,-2.6],{q:[150,108,36]}); K.latt(L,[-9.6,1.2,-2.6],[-12.6,.9,-9.8],{q:[140,100,34],w:.7});
  STACKS.forEach(([x,z,h,r],i)=>C.bstack(x,z,[4.2,2.4,3.4][i],r,{part:'broken'}));
  mesh(L,m.any); K.wreck(1); C.sheetfall(AX0+1,AX1-1,AZ0+1,AZ1-1,50,C.ZINC,2.4); { const G=[]; [[17.0,.55,-15.4,18.4,.5,-10.6]].forEach(q=>G.push([H.bg(q.slice(0,3),q.slice(3),1.0,1.05,12),[128,72,52]],[H.bg([17.5,.58,-13.6],[17.9,.56,-12.2],1.06,1.07,12),[190,184,172]])); mesh(G); }
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,4.4,320,{ember:.04,cols:HEAP}); rubble(BX0+.3,BX1-1,BZ0+.3,BZ1-.3,3.6,110,{cols:HEAP}); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.6,120,{cols:HEAP}); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
}

}); }
