// British repair depot (gb-repair), 4 × 4 tiles, finished building only: the same plan as `repair`. Kept: open-sided service canopy, crane bay with the yellow crane whose
// `trolley` carries a turret over the tank on its scissor lift, workshop block behind, engine test cell with its tall stack.
// British: a railway engine shed. Dark green iron columns under two glazed platform roofs with toothed white edges, red-brick workshops with coped gables and round
// windows, a square brick chimney.
{
const CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11, RHI=16.2, RLO=13.6;   // service canopy (CZ0..CM) and open crane bay (CM..CZ1); roof height at the back and at the eave
const COLZ=[-13,-7,-1], RUNZ=[5,11], RY=10.4;                  // canopy column lines, crane bay column lines, crane runway height
const LX=4.2, LZ=5, LY=2.4;                                    // scissor lift: centre and deck height
const BX=LX+.6, HY=7.9;                                       // crane bridge line (x) and the turret's height on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=10.5;               // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.6, SKZ=7.4, SKH=24;  // engine test cell and its silencer stack
const RF=13.4, TG=RF-.6;                                     // service hall: flat roof deck hung under external lattice girders (top chord TG)
const RH=x=>TG;                                              // column head height on the hall lines

registerBuilding({ id:'gb-repair', name:'British Repair Depot', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const C=GB(H), {flip,tank,turret}=C, {CONC,WARM,THREE,add,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,shutter,unit,mesh,GEO,block,pipe,YEL,BLU,RED,c8,drum,cont,wheel,tufts}=H, STEEL=[[36,82,62],[44,94,72],[32,72,56]];
  const W=C.STUC[2], DK=[40,60,52], LT=[255,226,160], Yq=[222,160,38];
  // ---------- floor: concrete slab with painted bay lines and a drain ----------
  { const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade([166,164,158],.14)); mesh(L);
    const P=[]; [[LX-6,LX+6,LZ-3.6,LZ-3.45],[LX-6,LX+6,LZ+3.45,LZ+3.6],[LX+5.85,LX+6,LZ-3.6,LZ+3.6]].forEach(([a,b,c,d])=>bb(P,a,b,.22,.25,c,d,YEL)); for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL);
    for(let i=0;i<8;i++) bb(P,CX0+1+i*2.1,CX0+2.7+i*2.1,.22,.25,LZ+6.2,LZ+6.5,[40,42,44]); mesh(P); }

  // ---------- platform canopy: green iron columns and brackets, two glazed ridge roofs, toothed edges ----------
  { const L=[]; [CX0+.4,CX1-.4].forEach(x=>COLZ.concat(RUNZ).forEach(z=>{ const h=z>CM?RY+1.4:TG+.2; bb(L,x-.32,x+.32,.2,h,z-.24,z+.24,STEEL[1]); bb(L,x-.12,x+.12,.2,h,z-.38,z+.38,STEEL[0]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]);
      const s=x<0?1:-1; bb(L,x,x+s*1.1,RY-1.4,RY-.4,z-.2,z+.2,STEEL[1]); L.push([bg([x,RY-3,z],[x+s*.9,RY-1.4,z],.12,.12,4),STEEL[0]]); if(z<=CM) bb(L,x-.42,x+.42,TG+.2,TG+.4,z-.42,z+.42,DK); }));
    // runway girders along Z with rails
    [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.35,x+.35,RY-.4,RY+.5,CZ0-.3,CZ1+.3,STEEL[1]); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.3,CZ1+.3,[60,64,66]); }); [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40]); L.push([bg([x,RY-.6,RUNZ[0]],[x,RY-.6,CZ1],.1,.1,4),STEEL[0]]); [RUNZ[0],CZ1].forEach(z=>L.push([bg([x,RY-.4,z],[x,RY-2.6,z+(z>RUNZ[0]?-2.4:2.4)],.1,.1,4),STEEL[0]])); });
    mesh(L); }
  { const L=[],G=[],X0=CX0-.6,X1=CX1+.6,zs=[CZ0-.6,-7,CM+.6],n=15,h=3.0;
    zs.slice(0,2).forEach((a,k)=>{ const b=zs[k+1],c=(a+b)/2,w=(b-a)/2; [[-1,a],[1,b]].forEach(([s,e])=>{ for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const x0=X0+(X1-X0)*i/n,x1=X0+(X1-X0)*(i+1)/n,p=t=>[RF+.3+h*t,e-s*w*t],[ya,za]=p(j/4),[yb,zb]=p((j+1)/4),an=Math.atan2(h,w); G.push([at(GEO(x1-x0-.1,.1,Math.hypot(w,h)/4-.08),(x0+x1)/2,(ya+yb)/2,(za+zb)/2,s*an,0,0),shade(j===0?pick(C.WELSH):H.R()<.05?WARM[0]:pick(C.GLASSC),.26)]); }
        for(let i=0;i<=n;i++){ const x=X0+(X1-X0)*i/n,big=i%5===0; L.push([bg([x,RF+.3,e],[x,RF+.3+h,c],big?.16:.08,big?.16:.08,4),big?STEEL[1]:W]); } [.25,.62].forEach(t=>L.push([bg([X0,RF+.38+h*t,e-s*w*t],[X1,RF+.38+h*t,e-s*w*t],.08,.08,4),W])); });
      bb(L,X0,X1,RF+.1+h,RF+.45+h,c-.35,c+.35,shade(STEEL[1],.05)); for(let i=0;i<9;i++) bb(L,X0+1+i*2.1,X0+2.4+i*2.1,RF+.4+h,RF+1.0+h,c-.45,c+.45,shade(pick(C.LEAD),.1));
      // glazed gable to the sun and to the back
      [face('x',X1),flip(face('x',X0))].forEach(F=>{ const N=10; for(let i=0;i<N;i++){ const s0=a+(b-a)*i/N,s1=s0+(b-a)/N,t=1-Math.abs((s0+s1)/2-c)/w; F.bb(G,s0+.06,s1-.06,RF+.2,RF+.25+h*t,-.1,.02,shade(pick(H.GLASS),.3)); F.bb(L,s0-.05,s0+.05,RF,RF+.3+h*(1-Math.abs(s0-c)/w),-.06,.12,W); } F.bar(L,[a-.1,RF+.3],[c,RF+.45+h],.34,.3,W); F.bar(L,[c,RF+.45+h],[b+.1,RF+.3],.34,.3,W); });
    }); bx(X0,X1,RF-.1,RF+.25,-7.35,-6.65,m.dark); mesh(L); mesh(G,m.pane);
    const FX=face('x',X1-1.0),FZ=face('z',CM-.4); C.valance(FX,zs[0],zs[2],RF-.15,{d:1.15,h:.95}); C.valance(FZ,X0,X1,RF-.15,{d:1.15,h:.95}); C.teamline(face('x',X1+.1),zs[0],zs[2],RF+.18,{h:.34,d:.1}); C.teamline(face('z',CM+.6),X0,X1,RF+.18,{h:.34,d:.1}); C.hsign(face('x',X1+.3),(zs[0]+zs[2])/2,RF+1.55,'REPAIRS',{size:1.3,pad:.4,bg:C.SIGNGRN});
    // curved spandrels under the eaves
    const B=[]; COLZ.forEach(z=>[[CX0+.4,1],[CX1-.4,-1]].forEach(([x,s])=>{ [[0,1,s,0],...(z<CM?[[0,1,0,1]]:[]),...(z>CZ0?[[0,1,0,-1]]:[])].forEach(([_,__,dx,dz])=>{ const p=t=>[x+dx*2.3*Math.sin(t*PI/2),RF-2.9+2.6*(1-Math.cos(t*PI/2)),z+dz*2.3*Math.sin(t*PI/2)]; for(let i=0;i<5;i++) B.push([bg(p(i/5),p((i+1)/5),.13,.13,5),STEEL[1]]); B.push([at(new THREE.TorusGeometry(.5,.08,5,14),x+dx*.72,RF-.95,z+dz*.72,0,dx?0:PI/2,0),W]); }); })); mesh(B); }

  // ---------- scissor lift, tank, truck, overhead crane with the trolley ----------
  { const L=[]; bb(L,LX-5.2,LX+5.2,.22,.6,LZ-2.6,LZ+2.6,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); });
    L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]);
    bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[78,84,88]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>c8(L,x,LY,z,.08,1.1,YEL)));
    mesh(L); tank(LX,LZ,0,{y:LY,turret:0}); }
  H.truck(4.4,-7.2,0,[86,100,72],'tarp');
  { const L=[],x0=CX0+1.3,x1=CX1-1.3; [x0,x1].forEach(x=>{ bb(L,x-.6,x+.6,RY+.7,RY+1.6,LZ-2.2,LZ+2.2,Yq); [-1.6,1.6].forEach(o=>L.push([at(cy(.36,.36,.4,10),x,RY+.75,LZ+o,0,0,PI/2),[40,40,40]])); });
    bb(L,x0,x1,RY+1.0,RY+2.4,LZ-1.4,LZ-.4,Yq); bb(L,x0,x1,RY+1.0,RY+2.4,LZ+.4,LZ+1.4,Yq); for(let i=0;i<10;i++){ const x=x0+.8+i*1.6; bb(L,x-.06,x+.06,RY+1.1,RY+2.3,LZ+1.38,LZ+1.48,shade(Yq,.15)); } [x0+.2,x1-.2].forEach(x=>bb(L,x-.3,x+.3,RY+2.4,RY+2.6,LZ-1.5,LZ+1.5,[200,146,36])); [x0+.7,x1-.7].forEach(x=>{ for(let i=0;i<5;i++) bb(L,x-.62,x+.62,RY+.75+i*.18,RY+.84+i*.18,LZ+2.2,LZ+2.26,i%2?[26,24,20]:YEL); });
    // trolley and hoist: their own group with the pendant, lamp and the turret on the hook, so it can run along the bridge
    mesh(L); L.length=0; const tg=group(0,0,0); tg.name='trolley';
    bb(L,BX-1.3,BX+1.3,RY+2.4,RY+3.4,LZ-1.6,LZ+1.6,[60,64,66]); L.push([at(cy(.55,.55,2.4,12),BX,RY+3.0,LZ,PI/2),[90,96,100]]); bb(L,BX-1.4,BX+1.4,RY+3.4,RY+3.55,LZ-1.7,LZ+1.7,STEEL[1]);
    [-.3,.3].forEach(o=>L.push([bg([BX+o,RY+1.0,LZ],[BX+o,HY+2.6,LZ],.05,.05,4),[40,40,40]])); bb(L,BX-.5,BX+.5,HY+1.8,HY+2.6,LZ-.35,LZ+.35,YEL); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([BX,HY+1.8,LZ],[BX+a*1.1,HY+.9,LZ+b*1.0],.04,.04,4),[40,40,40]]));
    // control pendant, warning lamp
    L.push([bg([BX+1.2,RY+2.4,LZ+1.2],[BX+1.2,4.4,LZ+1.2],.03,.03,4),[30,30,30]]); bb(L,BX+1.0,BX+1.4,3.6,4.4,LZ+1.0,LZ+1.4,YEL); tg.add(mesh(L)); add(new THREE.SphereGeometry(.25,8,6),m.lamp,BX,RY+3.8,LZ,tg);
    trim(face('z',LZ+1.4),x0+.4,x1-.4,RY+1.7,.12);
    const t=turret(); t.scale.setScalar(1.12); t.position.set(BX-.2,HY,LZ); t.rotation.y=.35; tg.add(t); }

  // ---------- workshop: red brick, slate, coped gable with a round window ----------
  { const E=OE-2.2,FX=face('x',OX1),FZ=face('z',OZ1),NZ=flip(face('z',OZ0)),BX=flip(face('x',OX0)); block(OX0,OX1,OZ0,OZ1,0,E,m.slab); const bands=C.courses(0,E,2.6),hs=[[-11.4,-4,0,6.1],[-1.7,1.5,0,4.4]];
    shutter(FX,-10.8,-4.6,.1,5.8,C.DGREEN); hazard(FX,-11.4,-10.8,0,5.9,0,.55,1); hazard(FX,-4.6,-4,0,5.9,0,.55,1); C.fandoor(FX,-.1,{w:1.6,h:2.5,q:C.DGREEN}); C.wall(FX,OZ0,OZ1,0,E,'red',{bands,holes:hs}); C.wall(FZ,OX0,OX1,0,E,'red',{bands});
    const P=C.spread(OZ0+.6,OZ1-.6,4).map(s=>[s,1.6]); C.archwins(BX,P,2.1,5,{nx:3}); C.wall(BX,OZ0,OZ1,0,E,'red',{bands,holes:C.archholes(P,2.1,5)}); const P2=[-12.6,-8.4].map(s=>[s,1.6]); C.archwins(NZ,P2,2.1,5,{nx:3}); C.wall(NZ,OX0,OX1,0,E,'red',{bands,holes:C.archholes(P2,2.1,5)});
    C.seamroof({x0:OX0+.3,x1:OX1-.3,z0:OZ0,z1:OZ1,y:E,h:4.6,over:.4,kind:'gable',ax:'z',mat:'welsh',gable:'brick',gcols:C.RED}); [FZ,NZ].forEach(F=>C.gablend(F,(OX0+OX1)/2,OX1-OX0-.6,E,4.6,{over:.4,n:2,round:2})); C.chim(-13,-9,E+.5,E+5.4,{w:1.1,d:2.4,kind:'red',pots:4}); }

  // ---------- engine test cell: brick box with battlement-white parapet, louvres, the square chimney ----------
  { const o={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1},FX=face('x',TX1),FZ=face('z',TZ1),L=[]; block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); const a=TZ0+1.4,b=TZ1-1.4; shutter(FX,a+.2,b-.2,.1,4.4,C.DGREEN); hazard(FX,a-.3,a+.2,0,4.5,0,.5,1); hazard(FX,b-.2,b+.3,0,4.5,0,.5,1); FX.bb(L,a-.5,b+.5,4.5,5,0,.6,W); C.wall(FX,TZ0,TZ1,0,TE,'red',{bands:[1.3,3.2,5.4],holes:[[a-.3,b+.3,0,5]]});
    const P=[[-13.1,1.1],[-10.3,1.1]]; C.archwins(FZ,P,1.8,3.7,{nx:2,warm:.4}); C.wall(FZ,TX0,TX1,0,TE,'red',{bands:[5.4],holes:C.archholes(P,1.8,3.7)}); C.wall(flip(face('x',TX0)),TZ0,TZ1,0,TE,'red',{bands:[1.3,3.2,5.4]}); mesh(L); const y=C.leadroof(o,TE,{par:{kind:'red',w:.95,g:.65,h:.7,b:.4,cap:C.PORT[2]}}); C.millstack(SKX,SKZ,SKH,2.7,{y0:y,taper:.72}); const K=[]; pipe(K,[[TX1-1.2,y,TZ0+1.4],[TX1-1.2,y+1.2,TZ0+1.4],[SKX+1,y+1.2,SKZ-.4]],.34,[176,184,188]); mesh(K); }

  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,[40,86,66]))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[214,110,40])));
      [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([150,122,84],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([[86,112,66],[60,96,130],[150,150,146]]),.2)); }); }
    // track links stacked on the apron, road wheels, drums, a tool trolley
    for(let k=0;k<4;k++) bb(P,CX1+.9,CX1+3.0,.0+k*.28,.24+k*.28,CZ0+1,CZ0+3.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); [[CX1+1.4,LZ-3.2,BLU],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,BLU]].forEach(q=>drum(P,...q));
    bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,[40,86,66],1); cont(-3.7,.22,-6.6,[176,66,40],1);
    tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+.4],[CX1+2.8,CZ1+.2]]); }
} });
}
