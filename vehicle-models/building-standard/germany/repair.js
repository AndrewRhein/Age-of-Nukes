// German repair depot (de-repair), 4 × 4 tiles: the same plan as `repair`. Kept: the open service hall with a truck inside, the crane bay with the
// yellow travelling crane that carries a tank turret (it moves), the tank on its scissor lift, the workshop block, the engine test cell with a stack.
// German: a brick engine shed. The hall has a clinker front with two tall arched work bays, a gable with cream blind arches and the yellow board
// WERKSTATT, open brick arches towards the crane bay, a dark pantile roof with a long glass lantern on the ridge; the workshop in clinker under the
// same roof with dormers, the test cell in buff brick, one round clinker stack.
{
// ---------- every number (metres) ----------
const CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11;                  // service hall (CZ0..CM) and open crane bay (CM..CZ1)
const HW0=-13.5, HW1=-.6, HE=12.4, HR=5.6, GT=20.2, BAY=[-10.1,-4.0]; // hall walls (z), eave, rise, top of the gable, middles of the two bays
const RUNZ=[5,11], RY=10.4;                                    // crane bay column lines, crane runway height
const LX=4.2, LZ=5, LY=2.4, BX=LX+.6, HY=7.9;                  // scissor lift: centre and deck; crane bridge line, height of the turret on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=9.6;                 // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.6, SKZ=7.4, SKH=24;  // engine test cell and its stack
const DK=[48,52,56], LT=[255,226,160], Yq=[232,174,38], BUFF=[[222,188,132],[210,176,120],[232,200,148],[200,166,112]];

registerBuilding({ id:'de-repair', name:'German Repair Depot', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,hazard,shutter,mesh,GEO,block,flat,pipe,YEL,RED,c8,drum,cont,wheel,tufts}=H, KL=C.KLINKER, L0=[], Q0=[];
  const lamp=(F,s,y)=>{ F.bb(L0,s-.35,s+.35,y,y+.28,0,.9,DK); F.bb(Q0,s-.28,s+.28,y-.12,y,.12,.82,LT); };

  // ---------- floor: concrete slab with painted bay lines and a drain ----------
  { const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade([166,164,158],.14)); mesh(L);
    const P=[]; [[LX-6,LX+6,LZ-3.6,LZ-3.45],[LX-6,LX+6,LZ+3.45,LZ+3.6],[LX+5.85,LX+6,LZ-3.6,LZ+3.6]].forEach(([a,b,c,d])=>bb(P,a,b,.22,.25,c,d,YEL)); for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL);
    for(let i=0;i<8;i++) bb(P,CX0+1+i*2.1,CX0+2.7+i*2.1,.22,.25,LZ+6.2,LZ+6.5,[40,42,44]); mesh(P); }

  // ---------- crane bay: black steel columns with striped feet, runway girders ----------
  { const L=[], S=C.STAHL; [CX0+.4,CX1-.4].forEach(x=>RUNZ.forEach(z=>{ const h=RY+1.4, s=x<0?1:-1; bb(L,x-.32,x+.32,.2,h,z-.24,z+.24,S); bb(L,x-.14,x+.14,.2,h,z-.38,z+.38,C.K(S,1.3)); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]); for(let i=0;i<5;i++) bb(L,x-.36,x+.36,.4+i*.45,.85+i*.45,z-.42,z+.42,i%2?C.SCHWARZ:C.GELB);
      bb(L,x,x+s*1.1,RY-1.4,RY-.4,z-.2,z+.2,S); L.push([bg([x,RY-3,z],[x+s*.9,RY-1.4,z],.12,.12,4),S]); }));
    // runway girders along Z with rails
    [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.35,x+.35,RY-.4,RY+.5,CZ0-.3,CZ1+.3,STEEL[1]); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.3,CZ1+.3,[60,64,66]); }); [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40]); L.push([bg([x,RY-.6,RUNZ[0]],[x,RY-.6,CZ1],.1,.1,4),STEEL[0]]); [RUNZ[0],CZ1].forEach(z=>L.push([bg([x,RY-.4,z],[x,RY-2.6,z+(z>RUNZ[0]?-2.4:2.4)],.1,.1,4),STEEL[0]])); });
    mesh(L,m.beam); }

  // ---------- service hall: clinker front with two arched bays, open arches to the crane bay, gable, pantile roof with a glass lantern ----------
  { const F=face('x',CX1+.6), Z=face('z',HW1), W1=BAY.map(z=>[z,.2]), W2=[-2.6,3.6,9.7].map(x=>[x,.2]), g=[[-7,HE+3.2]];
    const pier=(ax,S,w,a,b,h)=>{ let p=a; [...S.map(([s])=>[s-w/2,s+w/2]),[b,b]].forEach(([q,r])=>{ if(q-p>.1) ax==='x'?bx(CX1,CX1+.58,0,HE,p,q,m.slab):bx(p,q,0,HE,HW1-.6,HW1-.02,m.slab); p=r; }); ax==='x'?bx(CX1,CX1+.58,h,HE,a,b,m.slab):bx(a,b,h,HE,HW1-.6,HW1-.02,m.slab); };
    pier('x',W1,4.7,HW0,HW1,9.0); pier('z',W2,4.8,CX0,CX1+.6,9.4);
    // open arches: buff voussoirs and jambs, nothing behind them, so the truck and the racks show
    const arch=(G,S,w,h)=>{ const r=w/2,hr=h-r; S.forEach(([s,y])=>{ for(let i=0;i<13;i++){ const a=PI*i/13+.02,b=PI*(i+1)/13-.02,q=.32,p=t=>[s-Math.cos(t)*(r+q),y+hr+Math.sin(t)*(r+q)]; G.bar(L0,p(a),p(b),.7,.42+(i%2)*.06,shade(i%2?KL[2]:BUFF[2],.12)); } [-1,1].forEach(e=>{ for(let i=0;i<7;i++) G.bb(L0,Math.min(s+e*r,s+e*(r+.6)),Math.max(s+e*r,s+e*(r+.6)),y+hr*i/7+.02,y+hr*(i+1)/7-.02,0,.42+(i%2)*.06,shade(i%2?KL[2]:BUFF[1],.12)); }); }); };
    arch(F,W1,4.7,8.8); arch(Z,W2,4.8,9.2); C.wall(F,HW0,HW1,.02,HE,'klinker',{bands:[4.6],holes:C.archholes(W1,4.7,8.8)}); C.wall(Z,CX0,CX1+.6,.02,HE,'klinker',{holes:C.archholes(W2,4.8,9.2)});
    [flip(face('z',HW0))].forEach(G=>{ const P=C.spread(CX0+.6,CX1,5).map(s=>[s,7]); bx(CX0,CX1+.6,0,HE,HW0+.02,HW0+.4,m.slab); C.fenster(G,P,1.8,3.6,{rahmen:C.ZIEGEL[2],style:'seg'}); C.wall(G,CX0,CX1+.6,.02,HE,'klinker',{bands:[4.6],holes:C.holes(P,1.8,3.6)}); }); BAY.forEach(z=>{ hazard(F,z-3.0,z-2.4,0,2.4,0,.55,1); hazard(F,z+2.4,z+3.0,0,2.4,0,.55,1); });
    bx(CX0,CX1+.5,HE-.3,HE,HW0,HW1,m.slab); C.bogenfries(Z,CX0,CX1+.6,HE-.1,{h:.8,w:1,q:KL[2],q2:C.CREMEF[1]}); const RF={kind:'gable',mat:'pfanne',x0:CX0-.2,x1:CX1-.25,z0:HW0,z1:HW1,y:HE,h:HR,over:.5,overl:0,verge:0,gable:'klinker',ends:[-1],ax:'x'}; C.seamroof(RF);
    C.giebel(F,HW0,HW1,HE+.7,GT,{n:3,t:.8,win:1.4}); bx(CX1-.2,CX1+.6,HE,HE+.75,HW0,HW1,m.slab); C.wall(F,HW0,HW1,HE,HE+.7,'klinker',{}); C.hsign(F,-7.05,11.05,'WERKSTATT',{size:1.2,pad:.4}); trim(F,HW0,HW1,HE+.45,.4);
    // glass lantern along the ridge
    const a=CX0+1.6,b=CX1-2.6,y=HE+HR-1.5,h=2.6; bx(a,b,y-.6,y+h,-8.5,-5.5,m.slab); [face('z',-5.5),flip(face('z',-8.5))].forEach(G=>{ H.glaze(G,a+.1,b-.1,y+.5,y+h-.15,14,2,{warm:.2,fr:0}); for(let i=0;i<=5;i++) G.bb(L0,a+(b-a)*i/5-.12,a+(b-a)*i/5+.12,y,y+h,0,.28,C.STAHL); G.bb(L0,a,b,y+h-.2,y+h+.05,0,.3,C.STAHL); }); H.glaze(face('x',b),-8.4,-5.6,y+.5,y+h-.15,3,2,{warm:.3,fr:0}); C.seamroof({kind:'gable',mat:'pfanne',x0:a,x1:b,z0:-8.5,z1:-5.5,y:y+h,h:1.2,over:.35,overl:.3,gable:'bretter',ax:'x',band:0,s:.7,fine:.8});
    [-7.05].forEach(z=>lamp(F,z,6.8)); { const Q=[]; [-1,5,10].forEach(x=>bb(Q,x-1.2,x+1.2,HE-.6,HE-.4,-7.3,-6.7,LT)); mesh(Q,m.sign); } }

  // ---------- the scissor lift and the tank on it, turret off ----------
  { const L=[]; bb(L,LX-5.2,LX+5.2,.22,.6,LZ-2.6,LZ+2.6,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); });
    L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]);
    bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[78,84,88]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>c8(L,x,LY,z,.08,1.1,YEL)));
    mesh(L); C.tank(LX,LZ,0,{y:LY,turret:0}); }

  H.truck(4.4,-7.2,0,[98,106,66],'tarp');

  // ---------- overhead crane: yellow box bridge on end trucks, trolley, the turret on the hook ----------
  { const L=[],x0=CX0+1.3,x1=CX1-1.3; [x0,x1].forEach(x=>{ bb(L,x-.6,x+.6,RY+.7,RY+1.6,LZ-2.2,LZ+2.2,Yq); [-1.6,1.6].forEach(o=>L.push([at(cy(.36,.36,.4,10),x,RY+.75,LZ+o,0,0,PI/2),[40,40,40]])); });
    bb(L,x0,x1,RY+1.0,RY+2.4,LZ-1.4,LZ-.4,Yq); bb(L,x0,x1,RY+1.0,RY+2.4,LZ+.4,LZ+1.4,Yq); for(let i=0;i<10;i++){ const x=x0+.8+i*1.6; bb(L,x-.06,x+.06,RY+1.1,RY+2.3,LZ+1.38,LZ+1.48,shade(Yq,.15)); } [x0+.2,x1-.2].forEach(x=>bb(L,x-.3,x+.3,RY+2.4,RY+2.6,LZ-1.5,LZ+1.5,[200,146,36])); [x0+.7,x1-.7].forEach(x=>{ for(let i=0;i<5;i++) bb(L,x-.62,x+.62,RY+.75+i*.18,RY+.84+i*.18,LZ+2.2,LZ+2.26,i%2?[26,24,20]:YEL); });
    // trolley and hoist: their own group with the pendant, lamp and the turret on the hook, so it can run along the bridge
    mesh(L); L.length=0; const tg=group(0,0,0); tg.name='trolley';
    bb(L,BX-1.3,BX+1.3,RY+2.4,RY+3.4,LZ-1.6,LZ+1.6,[60,64,66]); L.push([at(cy(.55,.55,2.4,12),BX,RY+3.0,LZ,PI/2),[90,96,100]]); bb(L,BX-1.4,BX+1.4,RY+3.4,RY+3.55,LZ-1.7,LZ+1.7,STEEL[1]);
    [-.3,.3].forEach(o=>L.push([bg([BX+o,RY+1.0,LZ],[BX+o,HY+2.6,LZ],.05,.05,4),[40,40,40]])); bb(L,BX-.5,BX+.5,HY+1.8,HY+2.6,LZ-.35,LZ+.35,YEL); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([BX,HY+1.8,LZ],[BX+a*1.1,HY+.9,LZ+b*1.0],.04,.04,4),[40,40,40]]));
    // control pendant, warning lamp
    L.push([bg([BX+1.2,RY+2.4,LZ+1.2],[BX+1.2,4.4,LZ+1.2],.03,.03,4),[30,30,30]]); bb(L,BX+1.0,BX+1.4,3.6,4.4,LZ+1.0,LZ+1.4,YEL); tg.add(mesh(L)); add(new THREE.SphereGeometry(.25,8,6),m.lamp,BX,RY+3.8,LZ,tg);
    trim(face('z',LZ+1.4),x0+.4,x1-.4,RY+1.7,.12);
    const t=C.turret(m.hull,m.dark); t.scale.setScalar(1.12); t.position.set(BX-.2,HY,LZ); t.rotation.y=.35; tg.add(t); }

  // ---------- workshop and stores block: clinker, tall windows, hipped pantile roof with dormers ----------
  { block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); const FX=face('x',OX1), FZ=face('z',OZ1), B=flip(face('x',OX0)), N=flip(face('z',OZ0)), RF={kind:'walm',mat:'pfanne',x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OE,h:5.6,over:.4,ax:'z',hip:.4,gable:'klinker'}, o={rahmen:C.ZIEGEL[2],style:'seg',k:.9,warm:.25};
    [[FX,OZ0,OZ1,[[1.2,7.3]],[[-.4,2.6,0,3.2]]],[FZ,OX0,OX1,[[-13,8],[-10.5,8],[-8,8]],[]],[B,OZ0,OZ1,[-11,-8,-5,-2,1].flatMap(s=>[[s,2.8],[s,6.8]]),[]],[N,OX0,OX1,[-12.6,-8.4].flatMap(s=>[[s,2.8],[s,6.8]]),[]]].forEach(([F,a,b,P,hs])=>{ C.fenster(F,P,1.4,2,o); C.wall(F,a,b,.02,OE,'klinker',{bands:[4.6],holes:[...hs,...C.holes(P,1.4,2)]}); }); C.doors(FX,1.1,2.0,2.9,{q:C.TANNE}); lamp(FX,1.1,3.5);
    C.seamroof(RF); C.gauben(RF,'x+',[1.1],{t:.14,w:1.7,h:1.1}); C.gauben(RF,'x-',[-10,-6,-2],{t:.14,w:1.8,h:1.15}); C.schornstein(-10.5,-10.6,OE+3,OE+8,{w:1.2,d:1.4}); }

  // ---------- engine test cell in buff brick and the round stack ----------
  { block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); const yt=flat(TX0,TX1,TZ0,TZ1,TE,{p:.7}), FX=face('x',TX1), FZ=face('z',TZ1), B=flip(face('x',TX0)), o={cols:BUFF,len:.9,h:.42}, A=[-13.4,-10].map(s=>[s,1.4]);
    C.wall(FX,TZ0,TZ1,.02,TE,'klinker',{...o,holes:[[TZ0+1,TZ1-1,0,4.9]]}); shutter(FX,TZ0+1.6,TZ1-1.6,.1,4.6,C.MOOS); hazard(FX,TZ0+1.0,TZ0+1.6,0,4.7,0,.5,1); hazard(FX,TZ1-1.6,TZ1-1.0,0,4.7,0,.5,1); FX.bx(TZ0+.9,TZ1-.9,4.6,5.1,0,.7,m.steel); C.archwins(FZ,A,2.1,3.7,{warm:.3,nx:3,ny:3,cols:KL,ring:KL}); C.wall(FZ,TX0,TX1,.02,1,'klinker',{}); C.wall(FZ,TX0,TX1,1,TE,'klinker',{...o,holes:C.archholes(A,2.1,3.7)}); C.wall(B,TZ0,TZ1,.02,TE,'klinker',o);
    [[FX,TZ0,TZ1],[FZ,TX0,TX1]].forEach(([F,a,b])=>{ C.bogenfries(F,a,b,TE+.15,{h:.6,w:.85,q:KL[2]}); trim(F,a,b,TE+.45,.4); }); C.schlot(SKX,SKZ,SKH,1.25,{y0:yt-.1}); pipe(L0,[[TX1-1.2,yt+.2,TZ0+1.6],[TX1-1.2,yt+1.2,TZ0+1.6],[SKX+.8,yt+1.2,SKZ-.6]],.36,[176,184,188]); }

  // ---------- parts racking along the back of the canopy, tool containers, props ----------
  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,C.MOOS))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[214,110,40])));
      [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([150,122,84],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([[86,112,66],[70,98,66],[150,150,146]]),.2)); }); }
    // track links stacked on the apron, road wheels, drums, a tool trolley
    for(let k=0;k<4;k++) bb(P,CX1+.9,CX1+3.0,.0+k*.28,.24+k*.28,CZ0+1,CZ0+3.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); [[CX1+1.4,LZ-3.2,C.MOOS],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,C.MOOS]].forEach(q=>drum(P,...q));
    bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,C.MOOS,1); cont(-3.7,.22,-6.6,[176,66,40],1);
    tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+.4],[CX1+2.8,CZ1+.2]]); }
  mesh(L0); mesh(Q0,m.sign);
} });
}
