// Japanese armoury (jp-armory), 4 × 4 tiles: the same plan as `armory`. Kept: the massive arsenal hall with one huge blast-door portal, one leaf shut and
// the other rolled out along its track, a missile on its trailer coming out, the research block on the roof, the tall hoist tower with a yellow jib,
// and the armor test stand with the pocked plate between two low blast walls.
// Japanese: a castle storehouse. The hall stands on a leaning base of fitted granite, white plaster with barred slit windows over black boards, under a
// silver tiled eave; the research block is the upper tier with a great hipped gable roof; the blast doors are iron-strapped castle gates under an
// undulating gable with the board 武器庫 (armoury); the hoist tower is a two-tier corner turret on a stone foot.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-14, HX1=9, HZ0=-12, HZ1=10, HE=14;                // arsenal hall: walls and eaves
const UX0=-13, UX1=-1, UZ0=-11, UZ1=2, UE=7.5;               // research block on the hall roof, its height above the roof
const TX0=-19.5, TX1=-12.5, TZ0=-17.5, TZ1=-10.5, TH=34;     // hoist tower
const DZ0=-1.5, DZ1=7.5, DH=10.5, PD=1.8, PJ=1.7, PL=3.0;    // blast door opening, its height, portal depth, jamb width, lintel height
const LF=(DZ1-DZ0)/2;                                        // one door leaf: half the opening
const RX0=11.5, RX1=19.5, RZ0=-15.5, RZ1=-5.5;              // armor test range
const PX=16.2, PZ=(RZ0+RZ1)/2, PT=.42;                       // test plate centre, its tilt back
const MZ=5.4, MX0=HX1-1.6, MX1=MX0+9.2;                       // missile trailer rolling out of the open half of the door
const JIB=13, CJ=5;                                          // tower jib reach toward +X, counter jib
const W=[226,228,226], DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'jp-armory', name:'Japanese Armoury', role:'Stores munitions and researches weapons and armor · 4 × 4 tiles', dist:118, ty:18, seed:288,

build(H){
  const C=JP(H), {flip}=C, {THREE,add,group,m,PI,GEO,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,mesh,block,rounds,drum,forklift,lattice,STEEL,YEL,RED,BLU,tufts}=H, L0=[], Q0=[];
  const FX=face('x',HX1), FZ=face('z',HZ1), lamp=(F,s,y)=>{ F.bb(L0,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q0,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  // a ballistic missile: white body, olive bands, nose cone, four fins, along +X from x0
  const missile=(L,x0,y,z,{len=8.6,r=.56,burnt=0}={})=>{ const Wt=burnt?[82,78,74]:[226,228,222], Ol=burnt?[60,58,56]:[176,40,36], k=q=>shade(q,.05);
    L.push([at(cy(r,r,len-2.2,18),x0+(len-2.2)/2,y,z,0,0,PI/2),k(Wt)],[at(new THREE.ConeGeometry(r,2.2,18),x0+len-1.1,y,z,0,0,-PI/2),k(Wt)]);
    [.8,len*.55].forEach(o=>L.push([at(cy(r+.02,r+.02,.5,18),x0+o,y,z,0,0,PI/2),k(Ol)])); L.push([at(cy(r*.8,r*.95,.4,16),x0-.2,y,z,0,0,PI/2),[50,50,50]]);
    for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; L.push([at(GEO(1.2,.08,.9),x0+.7,y+Math.sin(a)*(r+.4),z+Math.cos(a)*(r+.4),a,0,0),k(Ol)]); } };
  // missile transport trailer: low frame, cradle saddles, six wheels, drawbar toward +X
  const trailer=(L,{burnt=0}={})=>{ const F=burnt?[52,50,48]:[74,82,58], X0=MX0, X1=MX1, y=1.15;
    bb(L,X0,X1,y-.35,y,MZ-1.1,MZ+1.1,F); [-1.05,1.05].forEach(o=>bb(L,X0,X1,y-.55,y,MZ+o-.12,MZ+o+.12,F.map(a=>a*.85)));
    [X0+1.4,X0+4.6,X0+7.6].forEach(x=>{ bb(L,x-.3,x+.3,y,y+.85,MZ-.95,MZ+.95,F); bb(L,x-.32,x+.32,y+.85,y+.97,MZ-.6,MZ+.6,[40,40,40]); });
    [X0+.9,X0+2.1,X0+7.0].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.62,.62,.5,14),x,.62,MZ+s*1.32,PI/2),[30,28,27]]); if(!burnt) L.push([at(cy(.3,.3,.56,10),x,.62,MZ+s*1.32,PI/2),[120,118,110]]); }));
    L.push([bg([X1,y-.3,MZ],[X1+1.6,.7,MZ],.12,.12,4),F]); bb(L,X1+1.4,X1+1.9,0,.7,MZ-.2,MZ+.2,[60,60,58]); };
  // the armor test plate on its yellow stand, facing +X, pocked with hits
  const plate=({burnt=0,down=0}={})=>{ const L=[],Q=[],w=6.2,h=4.6,t=.55, P=burnt?[60,58,56]:[78,84,88], Y=burnt?[50,48,46]:[222,160,38];
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,-t/2,t/2,j*h/3+.03,(j+1)*h/3-.03,-w/2+i*w/4+.03,-w/2+(i+1)*w/4-.03,shade(P,.12));
    bb(L,-t/2-.1,t/2+.1,-.15,0,-w/2-.1,w/2+.1,Y); bb(L,-t/2-.1,t/2+.1,h,h+.15,-w/2-.1,w/2+.1,Y);
    [[.9,-1.6],[1.6,.8],[2.7,-.4],[3.4,1.7],[2.2,2.2],[1.1,1.9],[3.6,-2.1],[.7,.2]].forEach(([y,z],i)=>{ const r=.16+(i%3)*.06; L.push([at(cy(r+.12,r+.12,.06,10),t/2+.02,y,z,0,0,PI/2),burnt?[44,42,40]:[176,170,160]]); Q.push([at(cy(r,r,.08,10),t/2+.04,y,z,0,0,PI/2),[24,22,20]]); });
    const g=group(down?PX-1:PX,down?.3+t/2+.1:1.3,PZ); g.rotation.z=down?PI/2:PT; add(H.merge(L),m.any,0,0,0,g); add(H.merge(Q),m.any,0,0,0,g); return g; };
  const stand=(burnt)=>{ const L=[],Y=burnt?[70,64,56]:YEL; [PZ-3.0,PZ+3.0].forEach(z=>{ L.push([bg([PX-2.4,.7,z],[PX-.5,4.6,z],.16,.16,6),Y],[bg([PX+1.0,.7,z],[PX+.2,1.5,z],.16,.16,6),Y]); bb(L,PX-2.8,PX+1.4,.3,.7,z-.3,z+.3,Y); }); bb(L,PX-.6,PX+.6,.3,1.3,PZ-3.3,PZ+3.3,burnt?[60,56,52]:[96,100,102]); mesh(L); };
  // a low concrete blast wall along x at z, h high, with a coping; hf gives a ragged height
  const blastwall=(z,h,{cols=C.ISHI,x0=RX0,x1=RX1,hf=null}={})=>{ const L=[],n=Math.round((x1-x0)/2.3); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n,b=a+(x1-x0)/n,hh=hf?hf((a+b)/2):h; for(let y=0;y<hh-.05;y+=1.5) bb(L,a+.03,b-.03,y+.03,Math.min(hh,y+1.5),z-.6,z+.6,shade(pick(cols),.12)); if(!hf) bb(L,a,b,hh,hh+.2,z-.7,z+.7,shade(C.KAWARA[0],.08)); } mesh(L,m.any); };

  // ---------- arsenal hall: fitted granite, black boards, white plaster with slits, tiled eave round the flat roof ----------
  { const SB=6.2, o={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, mid=[DZ0-PJ,DZ1+PJ,0,HE]; block(HX0,HX1,HZ0,HZ1,0,HE,m.black); C.ishigaki({x0:HX0,x1:HX1-.2,z0:HZ0,z1:HZ1},0,SB,{b:.24,sori:1.4,k:1.2});
    const S1=[HZ0+2.8,HZ0+6], S2=C.spread(HX0+.6,HX1-.6,6), hz=C.slits(FZ,S2,11,{w:1.5,h:1.7}), hx=C.slits(FX,S1,11,{w:1.4,h:1.7}); [[FX,HZ0,HZ1,[mid,...hx]],[FZ,HX0,HX1,hz],[flip(face('x',HX0)),HZ0,HZ1,[]],[flip(face('z',HZ0)),HX0,HX1,[]]].forEach(([F,a,b,hs],i)=>{ C.wall(F,a,b,SB,9,'yaki',{holes:hs}); C.wall(F,a,b,9,HE,'plaster',{holes:hs}); const sg=i?[[a,b]]:[[a,mid[0]],[mid[1],b]]; sg.forEach(([p,q])=>{ F.bb(L0,p,q,8.85,9.15,0,.4,C.WHT); F.bb(L0,p,q,SB-.1,SB+.2,0,.4,C.WHT); }); });
    [-9,-1.5,5.5].forEach(x=>lamp(FZ,x,8)); C.irondoors(face('z',HZ1+1.35),HX1-5.4,1.6,2.6);
    const y=C.tileroof({...o,y:HE,h:1.5,run:1.7,over:1,kind:'skirt',tw:.9,th:.78}).top; C.acroof(3.6,y,-7.6,4,{k:1.5}); C.watertank(4.4,y,6.2,{w:3,d:2.6,h:2,leg:1.5}); C.acroof(-6,y,6.4,5,{ax:'x',k:1.5}); }

  // ---------- research block as the upper tier: black boards, white walls, lattice windows, hipped gable roof ----------
  { const y0=HE+.1, y1=HE+UE, F=face('x',UX1), Z=face('z',UZ1); block(UX0,UX1,UZ0,UZ1,y0,y1,m.black); const hx=C.spread(UZ0+.4,UZ1-.4,4).map(s=>C.koshi(F,s-1.1,s+1.1,y0+3.5,y0+5.5,{warm:.6,step:.5})), hz=C.spread(UX0+.4,UX1-.4,4).map(s=>C.koshi(Z,s-1.1,s+1.1,y0+3.5,y0+5.5,{warm:.6,step:.5}));
    [[F,UZ0,UZ1,hx],[Z,UX0,UX1,hz],[flip(face('x',UX0)),UZ0,UZ1,[]],[flip(face('z',UZ0)),UX0,UX1,[]]].forEach(([G,a,b,hs])=>{ C.wall(G,a,b,y0,y0+2.9,'yaki',{}); C.wall(G,a,b,y0+2.9,y1,'plaster',{holes:hs}); G.bb(L0,a,b,y0+2.8,y0+3.05,0,.38,C.WHT); });
    C.tileroof({x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y:y1,h:5.6,over:1.1,kind:'irimoya',ax:'z',gable:'lattice',tw:.92,th:.82}); C.chidori(F,(UZ0+UZ1)/2,y1+.75,5.2,2.6,{out:.55,len:4}); }

  // ---------- the blast door: granite jambs, iron-strapped leaves, undulating gable, the board ----------
  { const x0=HX1, x1=HX1+PD, z0=DZ0-PJ, z1=DZ1+PJ, P=face('x',x1), top=DH+PL; [[z0,DZ0],[DZ1,z1]].forEach(([a,b])=>{ block(x0,x1,a,b,0,DH,m.slab); C.wall(P,a,b,.02,DH,'stone',{tw:1.5,th:1.1}); }); block(x0,x1,z0,z1,DH,top,m.black); [face('z',z1),flip(face('z',z0))].forEach(G=>{ C.wall(G,x0,x1,.02,DH,'stone',{th:1.1}); C.wall(G,x0,x1,DH,top,'plaster',{}); }); C.wall(P,z0,z1,DH,top,'plaster',{});
    bb(L0,x0-.2,x1+.1,DH-.3,DH+.3,z0,z1,shade(C.POST,.1)); hazard(P,DZ0-.55,DZ0,0,DH-.3,0,.36,1); hazard(P,DZ1,DZ1+.55,0,DH-.3,0,.36,1); C.irondoors(face('x',HX1+.35),DZ0+LF/2,LF-.8,DH-.8); C.irondoors(face('x',x1+.15),DZ1+PJ+.3+LF/2,LF-.6,DH-.9); block(x1+.05,x1+.3,DZ1+PJ+.1,DZ1+PJ+LF+.4,.05,DH-.4,m.dark);
    // dark interior behind the open half: racks of shells under warm light
    bx(HX1-6,HX1+.05,0,DH,DZ0+LF,DZ1,m.black); const L=[],Q=[];
    for(let k=1;k<3;k++){ const x=HX1-1.4-k*1.8; [0,1,2,3].forEach(j=>{ const y=.3+j*1.8; bb(L,x-.6,x+.6,y,y+.12,DZ0+LF+.2,DZ1-.4,[44,98,150]); for(let i=0;i<6;i++) L.push([at(cy(.22,.24,1.1,8),x,y+.68,DZ0+LF+.6+i*.62),H.shade([214,160,52],.25)]); }); }
    bb(Q,HX1-5.8,HX1-5.6,DH-1.2,DH-1.0,DZ0+LF+.4,DZ1-.4,LT); mesh(L); mesh(Q,m.sign);
    const T=[]; bb(T,HX1+PD+.05,HX1+PD+1.1,DH+.1,DH+.55,DZ0,DZ1+PJ+LF+.4,STEEL[1]); bb(T,HX1+PD+.2,HX1+PD+1.0,0,.12,DZ0,DZ1+PJ+LF+.4,[60,62,64]); bb(T,HX1+PD+.1,HX1+PD+1.1,0,DH+.55,DZ1+PJ+LF+.25,DZ1+PJ+LF+.55,STEEL[0]); mesh(T);
    C.hsign(face('x',x1+1.25),(DZ0+DZ1)/2,DH+1.5,'武器庫',{size:2.35,style:'white'}); [-3.2,3.2].forEach(q=>bb(L0,x1,x1+1.3,DH+2.7,DH+2.95,(DZ0+DZ1)/2+q-.12,(DZ0+DZ1)/2+q+.12,shade(C.POST,.1))); C.karahafu(face('x',HX1),z0-1.1,z1+1.1,top+.05,3.7,{d:PD+1.3,back:2.2,k:1.2}); }

  // ---------- missile on its trailer, rolled half out of the open door ----------
  { const L=[]; trailer(L); missile(L,MX0-.8,2.8,MZ,{len:9.6,r:.64}); mesh(L); bx(MX0+2.7,MX0+3.3,2.12,3.48,MZ-.68,MZ+.68,m.team); }
  // ---------- armor test range: two low blast walls, the pocked plate on its stand, a camera mast and hut ----------
  { block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); blastwall(RZ0,3.2); blastwall(RZ1,2.6,{x0:RX0+3.2}); stand(0); plate();
    const L=[],Q=[]; L.push([bg([RX1-1.0,0,RZ1-1.4],[RX1-1.0,7.5,RZ1-1.4],.12,.08,6),[196,204,208]]); bb(L,RX1-1.6,RX1-.4,7.2,7.9,RZ1-1.8,RZ1-1.0,[222,160,38]); bb(L,RX1-1.65,RX1-1.55,7.35,7.75,RZ1-1.65,RZ1-1.15,[30,30,30]); bb(L,RX1-1.5,RX1-.5,0,.3,RZ1-1.9,RZ1-.9,[180,180,174]);
    bb(L,RX0+.3,RX0+2.9,0,3.0,RZ1-3.2,RZ1-.9,C.PLASTER[0]); C.tileroof({x0:RX0+.3,x1:RX0+2.9,z0:RZ1-3.2,z1:RZ1-.9,y:3,h:1.1,over:.4,kind:'gable',ax:'z',tw:.55,th:.5,band:0,verge:.3}); bb(L,RX0+2.9,RX0+3.0,1.3,2.4,RZ1-2.7,RZ1-1.4,[96,160,178]); bb(Q,RX0+2.92,RX0+3.0,1.35,1.5,RZ1-2.6,RZ1-1.5,LT);
    L.push([bg([RX0+3.0,.5,RZ1-2],[PX-.6,.5,PZ+3.3],.06,.06,4),[30,30,30]]); mesh(L); mesh(Q,m.sign); }

  // ---------- hoist tower: two-tier corner turret on a stone foot, louvred shaft, yellow jib from the lookout ----------
  { const o={x0:TX0+.2,x1:TX1-.2,z0:TZ0+.2,z1:TZ1-.2}, F=face('x',o.x1), Z=face('z',o.z1), B=flip(face('x',o.x0)), N=flip(face('z',o.z0)), Y1=25, Y2=TH-1, cz=(TZ0+TZ1)/2, cx=(TX0+TX1)/2; C.ishigaki({...o,x1:o.x1-.4,z1:o.z1-.3},0,8,{b:.11,sori:1.3,k:1.1}); block(o.x0,o.x1,o.z0,o.z1,0,Y1,m.black);
    const slot=[cz-1.3,cz+1.3,9.6,22.4], hz=[17.5,21.5].flatMap(y=>C.slits(Z,[cx-1.5,cx+1.5],y,{w:1.1,h:1.5})); F.bx(slot[0],slot[1],slot[2],slot[3],-.05,.05,m.black); for(let y=slot[2]+.1;y<slot[3]-.2;y+=.5) F.bb(L0,slot[0],slot[1],y,y+.24,.05,.32,shade(C.POST,.1)); [slot[0],slot[1]].forEach(s=>F.bb(L0,s-.18,s+.18,slot[2],slot[3],0,.42,C.WHT));
    [[F,o.z0,o.z1,[slot]],[Z,o.x0,o.x1,hz],[B,o.z0,o.z1,[]],[N,o.x0,o.x1,[]]].forEach(([G,a,b,hs])=>{ C.wall(G,a,b,8,14,'yaki',{holes:hs}); C.wall(G,a,b,14,Y1,'plaster',{holes:hs}); [[8,.36],[13.95,.36]].forEach(([y,d])=>{ if(hs.length===1){ G.bb(L0,a,slot[0]-.2,y-.1,y+.2,0,d,C.WHT); G.bb(L0,slot[1]+.2,b,y-.1,y+.2,0,d,C.WHT); } else G.bb(L0,a,b,y-.1,y+.2,0,d,C.WHT); }); });
    C.tileroof({...o,y:Y1,h:1.5,run:1.3,over:1,kind:'skirt',tw:.78,th:.68}); const u={x0:o.x0+.7,x1:o.x1-.7,z0:o.z0+.7,z1:o.z1-.7}; block(u.x0,u.x1,u.z0,u.z1,Y1,Y2+3.4,m.black);
    [[face('x',u.x1),u.z0,u.z1],[face('z',u.z1),u.x0,u.x1],[flip(face('x',u.x0)),u.z0,u.z1],[flip(face('z',u.z0)),u.x0,u.x1]].forEach(([G,a,b],i)=>{ const h=C.koshi(G,a+.6,b-.6,Y2+.2,Y2+2.1,{warm:.6,step:.45}); C.wall(G,a,b,Y1+1,Y2-2.4,'yaki',{}); C.wall(G,a,b,Y2-2.4,Y2+3.4,'plaster',{holes:[h]}); G.bb(L0,a-.1,b+.1,Y2-.5,Y2-.2,0,.5,shade(C.POST,.1)); });
    C.tileroof({...u,y:Y2+3.4,h:3.8,over:1.25,kind:'irimoya',ax:'x',gable:'white',tw:.78,th:.68,band:0});
    // jib out of the lookout toward the sun, tie rods to the ridge, trolley and hook; cab under it
    const L=[], jy=Y2+1.4, X0=u.x1-.4, X1=cx+JIB, G=[222,160,38]; lattice(L,[X0,jy,cz],[X1,jy,cz],[0,1,0],[0,0,1],.5,G,.11); [-1,1].forEach(s=>L.push([bg([u.x1+.1,Y1+3.4,cz+s*1.4],[X0+4.6,jy-.5,cz+s*.4],.13,.13,4),G])); bb(L,X0+1.2,X0+2.6,jy-1.9,jy-.5,cz+.6,cz+1.8,[214,154,42]); bb(L,X0+1.3,X0+2.7,jy-1.5,jy-.8,cz+.7,cz+1.9,[80,134,148]);
    const hx=X1-1.6, hy=jy-3.4; bb(L,hx-.5,hx+.5,jy-.9,jy-.4,cz-.5,cz+.5,DK); [-.2,.2].forEach(q=>L.push([bg([hx+q,jy-.9,cz],[hx+q,hy+.5,cz],.05,.05,4),[40,40,40]])); bb(L,hx-.4,hx+.4,hy,hy+.6,cz-.3,cz+.3,YEL); for(let k=0;k<5;k++) L.push([bg([cx,Y2+6.4+k*1.2,cz],[cx,Y2+7.6+k*1.2,cz],.16-.02*k,.14-.02*k,6),k%2?[238,236,228]:C.ORANGE]); mesh(L); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,Y2+12.5,cz);
    const Q=[], s=o.z1-.9; for(let yy=.6;yy<Y1;yy+=.5) F.bb(Q,s-.35,s+.35,yy,yy+.07,.35,.45,[196,202,202]); [s-.38,s+.38].forEach(q=>F.bb(Q,q-.05,q+.05,.5,Y1,.3,.5,[196,202,202])); mesh(Q); }

  // ---------- finish: shells on pallets along the shaded wall, drums, forklift at the door ----------
  { const P=[]; rounds(P,1.0,HZ1+3.6); rounds(P,3.6,HZ1+3.6,1.2); rounds(P,-1.6,HZ1+3.6); drum(P,HX1+PD+1.0,HZ1+1.2,BLU); drum(P,HX1+PD+2.3,HZ1+1.4,RED); drum(P,HX0+.6,HZ1+3.2,BLU); mesh(P);
    forklift(HX1+PD+3.0,DZ0-PJ-1.8,PI*.5); tufts([[HX0-.6,HZ1+.6],[RX1+.4,RZ0-.6],[TX0-.8,TZ1+.8],[HX1+.4,HZ1+4.6]]); }
  mesh(L0); mesh(Q0,m.sign);
}});
}
