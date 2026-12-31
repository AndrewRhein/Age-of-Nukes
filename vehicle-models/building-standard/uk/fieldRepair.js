// British field repair station (gb-fieldRepair), 2 × 2 tiles, finished building only: the same plan as `fieldRepair`. Kept: two open lanes under a V roof between two long
// side buildings, tank and truck, the yellow jib crane (group `jib`) lifting the power pack, generator with its exhaust at the back.
// British: half-round corrugated huts in dark green with red-brick ends and round windows in place of the containers; the roof stands on splayed white tube struts.
{
const XA=-13.2, XB=6.6, KXS=[-9.9,-3.3,3.3];      // container stacks: x extent and container centres (three along x)
const KW=2.7, KH=2.75, KZ=8.6;                    // container width and height, inner face of each stack (|z|)
const ZO=KZ+KW, ZC=KZ+KW/2;                        // outer face and centre line of each stack
const FX=[-13.0,-6.6,0,6.4];                      // frame lines (on the container joints)
const ZE=ZO+.35, YV=7.3, YE=10.0, YT=2*KH;         // roof: half width to the eaves, valley and eave height, top of the stacks
const CX0=XA-.4, CX1=XB+.35;                       // roof x extent
const SX0=XA, SX1=12.9;                            // repair floor (the -z lane runs out into the crane's reach)
const CRX=14.6, CRZ=-4.3, MH=14.0, JY=10.8, JX=8.4; // jib crane: pillar, mast height, jib height, jib tip
const TKX=6.9, TKZ=-4.3;                          // tank in the -z lane, rear out in the sun toward +x
const GX=-14.85, GZ=-4.3;                         // generator container (along z) behind the -z lane
const ry=z=>YV+(YE-YV)*Math.min(1,Math.abs(z)/ZC); // underside of the roof at z (straight from valley to girder line)

const HZ=9.45, HR=2.45, HB=1.05;                   // huts: centre line, radius, height of the brick foot

registerBuilding({ id:'gb-fieldRepair', name:'British Field Repair Station', role:'Repairs vehicles near the front · 2 × 2 tiles', dist:84, ty:5.0, seed:52,
// the jib crane slews slowly with the power pack on its hook, about 30 degrees either way over the tank and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('jib'); if(g) g.rotation.y+=.5*Math.sin(2*Math.PI*t); } },

build(H){ const P=parts(H); P.slab(); P.huts(); P.frames(); P.struts(); P.roofs(); P.edges(); P.underside(); P.generator(); P.crane(); P.vehicles(); P.props(); } });

function parts(H){
  const C=GB(H), {tank,flip}=C, IW=C.IRONW;
  const {THREE,m,PI,V,Y,R,J,cy,at,bg,bb,bx,shade,pick,mesh,GEO,face,roof,trim,glaze,shutter,unit,stack,lattice,stairs,cont,truck,drum,wheel,c8,YEL,RED,BLU,BURNT,PRIMER}=H;
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], GV=[176,184,188];
  // straight member between two points, rectangular section w × h, kept upright
  const beam=(L,a,b,w,h,q)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A),len=d.length(),g=GEO(w,h,len),mx=new THREE.Matrix4().lookAt(B,A,Math.abs(d.y)>len*.98?V(1,0,0):Y); mx.setPosition(A.clone().add(B).multiplyScalar(.5)); g.applyMatrix4(mx); L.push([g,q]); };

  // repair floor between the stacks: cast panels, lane lines, drain, hazard kerb on the apron
  const slab=({paint=1,burnt=0}={})=>{ const L=[],P=[],nx=8,nz=6; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x0=SX0+i*(SX1-SX0)/nx,z0=-KZ+j*2*KZ/nz; if(z0>=-.01&&x0>XB+.3) continue; bb(L,x0+.03,x0+(SX1-SX0)/nx-.03,0,.25,z0+.03,z0+2*KZ/nz-.03,burnt?shade([108,104,98],.2):shade([166,164,158],.1)); } mesh(L);
    if(paint){ for(const [z,x1] of [[-KZ+.6,SX1-.8],[-.9,SX1-.8],[.9,XB+.6],[KZ-.6,XB+.6]]) bb(P,SX0+1,x1,.25,.27,z-.08,z+.08,YEL); for(let i=0;i<16;i++) bb(P,SX1-.3,SX1+.02,.02,.3,-KZ+i*KZ/16,-KZ+(i+1)*KZ/16,i%2?[26,24,20]:YEL);
      for(let i=0;i<7;i++) bb(P,SX1-1.6-i*.4,SX1-1.4-i*.4,.25,.27,-2.2,-1.3,[40,42,44]); mesh(P); } };
  const STEEL=[IW,IW,IW];
  // the huts: brick foot, corrugated half-round shell, brick ends with a round window and a door
  const huts=()=>{ const L=[],G=[],GRN=[[66,118,82],[58,106,74],[76,130,92],[54,98,68]]; for(const s of [1,-1]){ const zc=s*HZ,z0=zc-HR,z1=zc+HR,top=z=>HB+Math.sqrt(Math.max(0,HR*HR-(z-zc)**2)),o={x0:XA+.2,x1:XB-.1,z0,z1}; bx(o.x0,o.x1,0,HB,z0,z1,m.slab); C.faces(o).filter((_,i)=>i%2).forEach(([F,a,b])=>C.wall(F,a,b,0,HB,'red',{len:.78,h:.31,gap:.04}));
      const n=24; C.surf((u,v)=>[o.x0+(o.x1-o.x0)*u,HB+Math.sin(v*PI)*HR,zc-Math.cos(v*PI)*HR],n,9,{cols:i=>GRN[i%4],mid:p=>[p[0],HB-.5,zc],t:.12,v:.12}); for(let i=0;i<=n*2;i++){ const x=o.x0+(o.x1-o.x0)*i/(n*2),e=i===0||i===n*2; for(let j=0;j<10;j++){ const p=v=>[x,HB+Math.sin(v*PI)*(HR+.1),zc-Math.cos(v*PI)*(HR+.1)]; L.push([bg(p(j/10),p((j+1)/10),e?.15:.07,e?.15:.07,4),e?C.PORT[2]:shade(GRN[2],.1)]); } }
      [face('x',o.x1),flip(face('x',o.x0))].forEach((F,k)=>{ if(!k) { const K=[]; for(let i=0;i<10;i++){ const a=z0+(z1-z0)*i/10,b=a+(z1-z0)/10; F.bb(K,a,b,0,Math.max(HB,Math.min(top(a+.02),top(b-.02))),-.3,0,[70,34,28]); } mesh(K); } else { const K=[]; for(let i=0;i<10;i++){ const a=z0+(z1-z0)*i/10,b=a+(z1-z0)/10; F.bb(K,a,b,0,Math.max(HB,Math.min(top(a+.02),top(b-.02))),-.3,0,[70,34,28]); } mesh(K); }
        const d=zc,ho=k?[]:[[d-.75,d+.75,0,2.15]]; C.wall(F,z0,z1,0,HB+HR,'red',{len:.78,h:.31,gap:.04,top,holes:ho,bands:[HB]}); C.ovale(F,[[zc,2.85]],.85,.85,{q:C.PORT[2]}); if(!k){ F.bb(L,d-.7,d+.7,0,2.1,0,.12,C.DGREEN); F.bb(L,d-.05,d+.05,0,2.1,.1,.16,IW); [-.7,.7].forEach(q=>F.bb(L,d+q-.08,d+q+.08,0,2.2,0,.22,IW)); F.bb(L,d-.8,d+.8,2.1,2.25,0,.24,IW); C.teamline(F,z0+.1,d-.85,.72,{h:.2,d:.1}); C.teamline(F,d+.85,z1-.1,.72,{h:.2,d:.1}); } });
      // flat-topped dormer windows in the curve, a stove pipe each
      [-10.6,-6.4,-2.2,2.0].forEach(x=>{ const e=s>0?1:-1,zz=zc+e*(HR-.45); bb(L,x-.95,x+.95,HB+.1,HB+1.75,Math.min(zz-e*1.2,zz+e*.35),Math.max(zz-e*1.2,zz+e*.35),shade(GRN[1],.06)); const F=e>0?face('z',zz+.35):flip(face('z',zz-.35)); F.bb(L,x-.8,x+.8,HB+.3,HB+1.55,0,.05,IW); for(let i=0;i<2;i++) for(let j=0;j<2;j++) F.bb(G,x-.72+i*.74,x-.04+i*.74+.04,HB+.38+j*.57,HB+.9+j*.57,.04,.1,shade(pick(R()<.3?H.WARM:H.GLASS),.3)); }); [-8.5,.4].forEach(x=>L.push([bg([x,HB+HR-.1,zc-s*.5],[x,HB+HR+1.3,zc-s*.5],.13,.13,8),[60,64,64]],[at(cy(.26,.26,.1,8),x,HB+HR+1.4,zc-s*.5),[60,64,64]])); }
    mesh(L); mesh(G,m.pane); };
  // splayed white tubes from both feet of each hut up to the eaves beam
  const struts=()=>{ const L=[]; for(const s of [1,-1]){ const zt=s*(ZC+.75); bb(L,CX0+.2,CX1-.2,YE-.6,YE-.2,Math.min(zt-.18,zt+.18),Math.max(zt-.18,zt+.18),IW); for(const x of FX){ [[s*(HZ-HR-.25)],[s*(HZ+HR+.0)]].forEach(([z])=>{ L.push([bg([x,.1,z],[x,YE-.4,zt],.17,.14,8),IW]); bb(L,x-.32,x+.32,0,.2,z-.3,z+.12+(z<0?.18:0),[150,148,142]); }); } for(let i=0;i<3;i++){ const a=[FX[i],YE-3.4,s*(ZC+.55)],b=[FX[i+1],YE-.5,zt],c=[FX[i+1],YE-3.4,s*(ZC+.55)],d=[FX[i],YE-.5,zt]; L.push([bg(a,b,.07,.07,5),IW],[bg(c,d,.07,.07,5),IW]); } } mesh(L); };
  // Y columns in the valley, rafters from the valley to the girders, valley beam, purlins
  const frames=({primer=0,broken=0}={})=>{ const L=[],q=()=>primer?shade(pick(PRIMER),.2):shade(pick(STEEL),.15);
    FX.forEach((x,k)=>{ const lean=broken&&k===2; bb(L,x-.55,x+.55,.25,.4,-.55,.55,[150,148,142]);
      if(lean){ bb(L,x-.26,x+.26,.25,3.6,-.26,.26,q()); L.push([bg([x,3.6,0],[x+2.4,1.0,1.6],.22,.22,4),q()]); return; }
      bb(L,x-.26,x+.26,.25,4.6,-.26,.26,q()); for(const sz of [1,-1]) beam(L,[x,4.4,0],[x,ry(3.0)-.35,sz*3.0],.3,.3,q()); beam(L,[x,4.4,0],[x,YV-.3,0],.3,.3,q());
      if(!(broken&&k===1)) for(const sz of [1,-1]) beam(L,[x,YV-.1,sz*.4],[x,YE-.15,sz*ZC],.32,.6,q()); });
    if(!broken){ bb(L,CX0+.3,CX1-.3,YV-.55,YV-.1,-.28,.28,q()); for(const sz of [1,-1]) for(let i=1;i<6;i++){ const z=sz*i*ZC/6; bb(L,CX0+.3,CX1-.3,ry(z)-.32,ry(z)-.12,z-.09,z+.09,q()); } }
    else { bb(L,FX[0]+.3,FX[1]+1.2,YV-.55,YV-.1,-.28,.28,q()); L.push([bg([FX[2]+.2,3.6,0],[FX[3],YV-.3,.2],.2,.2,4),q()]); }
    mesh(L); };
  // V roof: small lead-grey sheets with two bands of roof glass on either slope and white ribs
  const roofs=()=>{ const L=[],G=[],k=(YE-YV)/ZC; for(const s of [1,-1]){ const f=(u,v)=>[CX0+(CX1-CX0)*u,YV+.2+k*ZE*v,s*ZE*v]; C.surf(f,15,8,{cols:(i,j)=>(j===2||j===5)?pick(C.GLASSC):pick(C.WELSH),mid:p=>[p[0],p[1]-4,p[2]],t:.14,v:.22}); beam(L,[(CX0+CX1)/2,YV+.02,0],[(CX0+CX1)/2,YV+.02+k*ZE,s*ZE],CX1-CX0-.1,.16,[70,74,78]); for(let i=0;i<=15;i++){ const a=f(i/15,0),b=f(i/15,1),big=i%5===0; a[1]+=.14; b[1]+=.14; L.push([bg(a,b,big?.17:.07,big?.17:.07,4),big?IW:shade(C.WELSH[2],.1)]); } } mesh(L); };
  // valley gutter with downpipes, white fascias on both eaves, verge trims on the V ends, team on the fascias and the sunny verge
  const edges=({part=0}={})=>{ const L=[]; bb(L,CX0-.1,CX1+.1,YV+.05,YV+.55,-.55,.55,W); bb(L,CX0-.1,CX1+.1,YV+.05,YV+.2,-.4,.4,[60,66,70]);
    for(const x of [FX[1],FX[2]]) L.push([bg([x+.4,YV+.1,.3],[x+.4,.3,.3],.14,.14,8),W]);
    for(const sz of [1,-1]){ const z=sz*(ZE+.1); bb(L,CX0-.1,CX1+.1,YE+.05,YE+.75,z-.18,z+.18,W); bb(L,CX0-.1,CX1+.1,YE-.1,YE+.05,z-.25,z+.25,[60,66,70]); L.push([bg([XA+.6,YE,z],[XA+.6,YT+.2,z],.12,.12,8),W]); }
    for(const x of [CX0-.1,CX1+.1]) for(const sz of [1,-1]) beam(L,[x,YV+.35,0],[x,YE+.45,sz*(ZE+.1)],.22,.32,W);
    mesh(L); trim(face('z',ZE+.28),CX0,CX1,YE+.4,.28); trim(flip(face('z',-ZE-.28)),CX0,CX1,YE+.4,.28);
    const T=[]; for(const sz of [1,-1]) beam(T,[CX1+.22,YV+.25,sz*.6],[CX1+.22,YE+.3,sz*(ZE-.1)],.08,.2,[255,255,255]); mesh(T,m.team); };
  // under the roof: high-bay lights over the lanes, a cable tray, hose reels and red tool cabinets at the Y columns
  const underside=()=>{ const L=[],G=[]; for(const x of [-9.9,-3.3,3.3]) for(const z of [-4.3,4.3]){ bb(L,x-.5,x+.5,ry(z)-1.2,ry(z)-.95,z-.5,z+.5,DK); bb(G,x-.42,x+.42,ry(z)-1.24,ry(z)-1.2,z-.42,z+.42,LT); L.push([bg([x,ry(z)-.95,z],[x,ry(z)-.3,z],.03,.03,4),DK]); }
    bb(L,CX0+.6,CX1-.6,YV-.9,YV-.75,-.75,-.4,[150,156,160]); for(const x of FX.slice(1,3)){ bb(L,x-.3,x+.3,2.0,2.7,.26,.42,RED); c8(L,x,2.1,.7,.3,.2,[40,40,40]); bb(L,x-.45,x+.45,.25,1.3,-.95,-.3,RED); } mesh(L); mesh(G,m.sign); };

  // generator container behind the -z lane, exhaust stack, day tank on cradles
  const generator=()=>{ cont(GX,0,GZ,[58,106,74],true); const F=flip(face('x',GX-1.45)),L=[]; for(let i=0;i<6;i++) F.bb(L,GZ-2.6+i*.8,GZ-2.1+i*.8,1.0,2.2,0,.08,[60,66,58]);
    stack(GX,GZ+2.3,11.5,.36,{y0:2.75,band:0,q:[176,178,172]}); L.push([bg([GX,2.75,GZ+1.6],[GX,3.4,GZ+2.3],.2,.2,8),[150,152,150]]); bb(L,GX-.6,GX+.6,2.75,2.95,GZ+1.7,GZ+3.0,DK);
    L.push([at(cy(.85,.85,3.0,14),GX,1.1,GZ+5.0,PI/2),[200,204,202]]); for(const z of [GZ+4.0,GZ+6.0]) bb(L,GX-.75,GX+.75,0,.55,z-.15,z+.15,DK); L.push([bg([GX+.6,.5,GZ+3.6],[GX+.6,.5,GZ+3.0],.06,.06,6),DK]); mesh(L); };

  // slewing jib crane on its pad: yellow pillar, jib over the tank, trolley, tie rod, team band under the head, power pack on the hook
  const cranePad=()=>{ const L=[]; bb(L,CRX-1.4,CRX+1.4,0,.55,CRZ-1.4,CRZ+1.4,[156,154,148]); const n=16; for(let i=0;i<n;i++){ const t=i/n; bb(L,CRX+1.4,CRX+1.44,.05,.5,CRZ-1.4+t*2.8,CRZ-1.4+(t+1/n)*2.8,i%2?[26,24,20]:YEL); bb(L,CRX-1.4+t*2.8,CRX-1.4+(t+1/n)*2.8,.05,.5,CRZ+1.4,CRZ+1.44,i%2?[26,24,20]:YEL); } mesh(L); };
  const crane=({jib=1,load=1,broken=0}={})=>{ const L=[],T=[],Y2=YEL,hy=broken?6.8:MH,PR=.5;
    cranePad(); L.push([at(cy(.75,.75,.4,16),CRX,.75,CRZ),DK]); for(let k=0;k<8;k++){ const a=k*PI/4; L.push([at(cy(.07,.07,.2,6),CRX+Math.cos(a)*.64,.98,CRZ+Math.sin(a)*.64),GV]); }
    const segs=Math.round((hy-.95)/1.6); for(let j=0;j<segs;j++){ const y0=.95+j*(hy-.95)/segs; L.push([at(cy(PR,PR,(hy-.95)/segs-.06,18),CRX,y0+(hy-.95)/segs/2,CRZ),shade(Y2,.12)]); }
    if(broken){ L.push([bg([CRX,hy,CRZ],[CRX-.9,hy+1.7,CRZ+.6],.45,.38,12),shade(Y2,.1).map(v=>v*.7)]); beam(L,[CRX-.5,hy+1.3,CRZ+.4],[CRX-4.6,1.0,CRZ+2.2],.5,.7,Y2.map(v=>v*.7)); bb(L,CRX-6.0,CRX-4.0,.0,1.1,CRZ+1.3,CRZ+3.2,[44,46,48]); mesh(L); return; }
    for(let y=1.2;y<JY-.7;y+=.4) bb(L,CRX+PR+.02,CRX+PR+.06,y,y+.05,CRZ-.25,CRZ+.25,DK); for(const o of [-.25,.25]) bb(L,CRX+PR+.02,CRX+PR+.07,1.0,JY-.7,CRZ+o-.03,CRZ+o+.03,DK);
    T.push([at(cy(PR+.03,PR+.03,.8,18),CRX,JY-1.5,CRZ),[255,255,255]]);
    if(jib){ const J0=L.length; // slewing head, jib beam over the tank, counterweight, hoist motor, tie rod from the mast top, warning light
      L.push([at(cy(.75,.75,.6,16),CRX,JY-.3,CRZ),DK]); bb(L,CRX-.8,CRX+1.8,JY,JY+.85,CRZ-.5,CRZ+.5,shade(Y2,.1)); bb(L,CRX+1.0,CRX+2.1,JY-.5,JY+1.2,CRZ-.7,CRZ+.7,[150,152,150]); bb(L,CRX+.2,CRX+.9,JY+.85,JY+1.5,CRZ-.4,CRZ+.4,[70,76,82]);
      bb(L,JX,CRX-.3,JY+.15,JY+.85,CRZ-.25,CRZ+.25,shade(Y2,.1)); bb(L,JX,CRX-.3,JY+.06,JY+.16,CRZ-.4,CRZ+.4,shade(Y2,.15)); bb(L,JX,CRX-.3,JY+.84,JY+.94,CRZ-.4,CRZ+.4,shade(Y2,.15)); bb(L,JX-.1,JX+.1,JY+.0,JY+1.0,CRZ-.42,CRZ+.42,DK);
      L.push([bg([CRX,MH+.05,CRZ],[JX+.5,JY+.9,CRZ],.06,.06,5),DK]); L.push([at(new THREE.ConeGeometry(.52,.7,16),CRX,MH+.3,CRZ),shade(Y2,.1)]); L.push([at(new THREE.SphereGeometry(.13,8,6),CRX,MH+.75,CRZ),[255,80,40]]);
      const tx=TKX+3.3; bb(L,tx-.45,tx+.45,JY-.3,JY+.08,CRZ-.42,CRZ+.42,DK); bb(L,tx-.3,tx+.3,JY-.65,JY-.3,CRZ-.32,CRZ+.32,[60,66,70]);
      if(load){ const ly=5.0; for(const o of [-.08,.08]) L.push([bg([tx+o,JY-.65,CRZ],[tx+o,ly+1.7,CRZ],.03,.03,4),[30,30,30]]); bb(L,tx-.3,tx+.3,ly+1.3,ly+1.8,CRZ-.3,CRZ+.3,YEL);
        for(const [a,b] of [[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]]) L.push([bg([tx,ly+1.3,CRZ],[tx+a,ly+.75,CRZ+b],.02,.02,4),[30,30,30]]);
        // the power pack: engine block, radiator side, exhaust stubs, a red guard
        bb(L,tx-1.1,tx+1.1,ly-.7,ly+.7,CRZ-1.2,CRZ+1.2,[76,80,84]); bb(L,tx-1.15,tx-.3,ly-.6,ly+.75,CRZ-1.25,CRZ+1.25,[54,58,62]); for(let i=0;i<5;i++) bb(L,tx-1.18,tx-1.12,ly-.5,ly+.6,CRZ-1.0+i*.5,CRZ-.8+i*.5,[30,32,30]);
        L.push([at(cy(.16,.16,.6,8),tx+.4,ly+.95,CRZ+.6),[96,92,86]],[at(cy(.16,.16,.6,8),tx+.4,ly+.95,CRZ-.6),[96,92,86]]); bb(L,tx+.3,tx+.9,ly+.7,ly+.92,CRZ-.9,CRZ+.9,[176,58,40]); bb(L,tx+.2,tx+1.1,ly-.9,ly-.7,CRZ-1.0,CRZ+1.0,DK); } const J=L.splice(J0), jm=mesh(J), sg=H.group(CRX,0,CRZ); sg.name='jib'; sg.add(jm); jm.position.set(-CRX,0,-CRZ); }
    mesh(L); mesh(T,m.team); };

  // the tank under repair (engine deck open under the crane) and a cargo truck in the other lane
  const vehicles=()=>{ tank(TKX,TKZ,PI,{aim:.2}); const L=[]; bb(L,TKX+2.2,TKX+4.3,1.95,2.02,TKZ-1.3,TKZ+1.3,[18,18,18]); bb(L,TKX+2.1,TKX+2.3,1.95,3.4,TKZ-1.4,TKZ+1.4,[110,120,80]); mesh(L);
    truck(.6,4.3,0,[98,106,66],'box'); };
  // tools and parts kept tight to the lanes and the apron: tyre stacks, road wheels, drums, a track run, a crate of spares
  const props=()=>{ const L=[]; wheel(L,-11.6,2.4,3); wheel(L,-11.6,4.4,2); for(let i=0;i<4;i++) L.push([at(cy(.45,.45,.3,14),TKX-1+i*.9,.45,TKZ-3.4,PI/2),[40,42,40]]);
    for(const [x,z,q] of [[12.4,-7.6,[176,58,40]],[12.4,-6.3,[52,96,150]],[11.1,-7.6,[176,58,40]]]) drum(L,x,z,q,.0);
    for(let i=0;i<10;i++) bb(L,-12.4+i*.62,-11.86+i*.62,.25,.42,-3.2,-2.0,[50,52,48]); bb(L,-12.6,-6,.25,.3,-3.3,-1.9,[150,152,148]);
    bb(L,9.6,11.0,.25,.4,-2.6,-1.2,[176,134,84]); for(let j=0;j<3;j++) bb(L,9.7,10.9,.4+j*.32,.7+j*.32,-2.5,-1.3,shade([110,122,90],.2)); mesh(L); };
  return {slab,huts,frames,struts,roofs,edges,underside,generator,crane,vehicles,props}; }
}
