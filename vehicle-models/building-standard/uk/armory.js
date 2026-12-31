// British armoury (gb-armory), 4 × 4 tiles, finished building only: the same plan as `armory`. Kept: massive arsenal hall, its gate in the sun with the missile trailer
// rolling out past one shut steel leaf, the research block on its roof, the tall hoist tower with the yellow jib crane, the armour test range.
// British: a Norman keep. Grey rubble with flat buttresses and round-headed windows, four corner turrets under lead caps, a twin-towered pointed gate with a portcullis,
// a round castle tower for the hoist, and a white High-Tech laboratory set on the battlements.
{
const HX0=-14, HX1=9, HZ0=-12, HZ1=10, HE=14;                // arsenal hall: walls and eaves
const UX0=-13, UX1=-1, UZ0=-11, UZ1=2, UE=7.5;               // research block on the hall roof, its height above the roof
const TX0=-19.5, TX1=-12.5, TZ0=-17.5, TZ1=-10.5, TH=34;     // hoist tower
const DZ0=-1.5, DZ1=7.5, DH=10.5, PD=1.8, PJ=1.7, PL=3.0;    // blast door opening, its height, portal depth, jamb width, lintel height
const LF=(DZ1-DZ0)/2;                                        // one door leaf: half the opening
const RX0=11.5, RX1=19.5, RZ0=-15.5, RZ1=-5.5;              // armor test range
const PX=16.2, PZ=(RZ0+RZ1)/2, PT=.42;                       // test plate centre, its tilt back
const MZ=5.4, MX0=HX1-1.6, MX1=MX0+9.2;                       // missile trailer rolling out of the open half of the door
const BUT=[-11,-6,-1,4];                                     // buttress positions along both long walls
const JIB=13, CJ=5;                                          // tower jib reach toward +X, counter jib

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const G0=3, GW=9.6, GH=12.8, GA=9.2, GD=1.3;                  // gate: middle, width between towers, wall and arch height, depth

function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,hazard,block,CONC,YEL,THREE,PI}=H;
  // a ballistic missile: white body, olive bands, nose cone, four fins, along +X from x0
  const missile=(L,x0,y,z,{len=8.6,r=.56,burnt=0}={})=>{ const Wt=burnt?[82,78,74]:[226,228,222], Ol=burnt?[60,58,56]:[96,108,74], k=q=>shade(q,.05);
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
  const blastwall=(z,h,{cols=CONC,x0=RX0,x1=RX1,hf=null}={})=>{ const L=[],n=Math.round((x1-x0)/2.3); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n,b=a+(x1-x0)/n,hh=hf?hf((a+b)/2):h; for(let y=0;y<hh-.05;y+=1.5) bb(L,a+.03,b-.03,y+.03,Math.min(hh,y+1.5),z-.6,z+.6,shade(pick(cols),.12)); if(!hf) bb(L,a,b,hh,hh+.2,z-.7,z+.7,shade([196,192,182],.06)); } mesh(L,m.any); };
  return {missile,trailer,plate,stand,blastwall}; }

registerBuilding({ id:'gb-armory', name:'British Armoury', role:'Stores munitions and researches weapons and armor · 4 × 4 tiles', dist:118, ty:18, seed:288,

build(H){
  const C=GB(H), {flip}=C, {STEEL,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,unit,mesh,block,rounds,drum,forklift,lattice,YEL,RED,BLU,tufts,THREE}=H, K=kit(H), FX=face('x',HX1), FZ=face('z',HZ1), L=[], Q=[];

  // ---------- arsenal hall: the keep ----------
  C.keep({x0:HX0,x1:HX1,z0:HZ0,z1:HZ1},HE,{th:5.2,tr:2.15,caps:1,band:1,holes:[[G0-GW/2-.6,G0+GW/2+.6,0,HE-.6]]});
  { const S=[]; for(let i=0;i<13;i++) for(let j=0;j<7;j++) bb(S,HX0+.6+i*1.68+.04,HX0+.6+(i+1)*1.68-.04,HE,HE+.12,HZ0+.6+j*2.97+.03,HZ0+.6+(j+1)*2.97-.03,shade(pick(C.LEAD),.18).map(v=>v*.82)); mesh(S); unit(5.2,HE+.1,-7.4,2.6,1.1,2.8,1); }

  // ---------- twin-towered gate, portcullis half up, one steel leaf shut, the name ----------
  { C.gatetowers(FX,G0,{w:GW,h:GH,r:1.95,th:16.6,d:GD,ah:GA,open:1}); C.hsign(face('x',HX1+GD+1.15),G0,GH-1.75,'ARMOURY',{size:1.5,pad:.32});
    const F=face('x',HX1+GD+.1),a=G0-GW*.4+.1,b=G0+.2; for(let y=.1;y<5;y+=1) F.bb(L,a,b,y,y+.93,.05,.5,shade(pick([[112,118,120],[102,108,112],[122,128,130]]),.1)); [a+.4,b-.8].forEach(s=>F.bb(L,s-.16,s+.16,.1,5.1,.4,.66,[84,90,94])); for(let i=0;i<8;i++) F.bb(L,b-.45,b,.1+i*.63,.1+(i+1)*.63,.3,.62,i%2?[30,30,30]:[222,170,40]); [G0-2.6,G0+2.6].forEach(s=>{ F.bb(L,s-.3,s+.3,GA+.1,GA+.4,0,1.2,DK); }); }
  { const L=[]; K.trailer(L); K.missile(L,MX0-.8,2.8,MZ,{len:9.6,r:.64}); mesh(L); bx(MX0+2.7,MX0+3.3,2.12,3.48,MZ-.68,MZ+.68,m.team); }

  // ---------- research block: white panels and glass inside a tube frame, pipes and a stair drum ----------
  { const o={x0:-9.4,x1:2.2,z0:-7.4,z1:5.0},y0=HE+.1,y1=HE+UE; block(o.x0,o.x1,o.z0,o.z1,y0,y1,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ const Y=[y0+1.3,y0+4.2],hs=Y.map(y=>[a+.6,b-.6,y-.1,y+1.8]); Y.forEach(y=>H.glaze(F,a+.7,b-.7,y,y+1.7,Math.round((b-a-1.4)/1.15),1,{warm:.28})); C.wall(F,a,b,y0,y1,'panel',{holes:hs}); if(i<2){ C.xframe(F,a+.2,b-.2,y0,y1,{nx:3,ny:2,d:.85,r:.14}); C.teamline(F,a,b,y1-.55,{h:.38}); } });
    const ry=H.flat(o.x0,o.x1,o.z0,o.z1,y1,{p:.6,o:.2}); C.ducts(face('x',o.x1),[-6.6,-5.7],y0,y1+.9,{r:.36,d:1.3,cols:[[206,60,44],[186,196,198]]}); C.stairdrum(o.x0+2,o.z1+1.2,1.6,y0,y1+1.3,{band:0}); unit(-6.4,ry,-3.4,2.8,1.2,2.8,2); unit(-1,ry,-4.6,2.2,1.1,2.2,1); C.mastroof(-2.4,1.2,ry,5.4,3.4); add(new THREE.SphereGeometry(.2,8,6),m.lamp,-2.4,ry+5.5,1.2); }

  // ---------- armour test range between rubble walls ----------
  { block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); [[RZ0,3.0,RX0],[RZ1,2.2,RX0+3.2]].forEach(([z,h,a])=>{ bx(a,RX1,0,h,z-.55,z+.55,m.slab); [face('z',z+.55),flip(face('z',z-.55))].forEach(F=>C.wall(F,a,RX1,0,h,'castle',{len:1,h:.55})); C.wall(face('x',RX1),z-.55,z+.55,0,h,'castle',{len:1}); C.battlement(face('z',z+.55),a,RX1,h,{kind:'castle',cap:C.PORT[3],w:1.0,g:.7,h:.75,b:.3,d:1.1}); }); K.stand(0); K.plate();
    const x=RX0+1.5,z=RZ1-2; C.box({x0:x-1.2,x1:x+1.2,z0:z-1.1,z1:z+1.1},0,2.8,'castle',{len:.9,h:.5}); bb(L,x-1.35,x+1.35,2.8,3.05,z-1.25,z+1.25,C.LEAD[1]); bb(L,x+1.2,x+1.4,1.2,2.2,z-.7,z+.7,[96,150,160]); L.push([bg([RX1-1,0,RZ1-1.4],[RX1-1,7,RZ1-1.4],.12,.08,6),[196,204,208]]); bb(L,RX1-1.6,RX1-.4,6.8,7.5,RZ1-1.8,RZ1-1,[222,160,38]); }

  // ---------- hoist tower: round castle tower, corbelled head, yellow jib crane ----------
  { const cx=(TX0+TX1)/2,cz=(TZ0+TZ1)/2,r=3.95; C.drum(cx,cz,r,TH-1.2,{cren:0,slits:5,batter:.93}); const yt=C.drum(cx,cz,r+.3,TH+4.2,{y0:TH-1.2,batter:1,slits:1,band:1,w:1.25})+.1; mesh([[at(cy(r+.35,r-.25,.9,24),cx,TH-1.3,cz),shade(C.PORT[3],.06)]]);
    { const jy=yt+3.4;
    const L=[]; bb(L,cx-1.2,cx+1.2,yt,yt+.6,cz-1.2,cz+1.2,[96,100,102]); lattice(L,[cx,yt+.6,cz],[cx,jy+2.4,cz],[1,0,0],[0,0,1],.7,[222,160,38],.12);
    lattice(L,[cx-CJ,jy,cz],[cx+JIB,jy,cz],[0,1,0],[0,0,1],.5,[222,160,38],.1); bb(L,cx-CJ-.2,cx-CJ+1.8,jy-1.6,jy-.3,cz-.8,cz+.8,[160,158,150]); [cx+JIB-.5,cx-CJ+.5].forEach(x=>L.push([bg([cx,jy+2.4,cz],[x,jy+.5,cz],.05,.05,4),[50,48,44]]));
    bb(L,cx+.9,cx+2.3,jy-1.8,jy-.4,cz+.6,cz+1.9,[214,154,42]); bb(L,cx+1.0,cx+2.4,jy-1.4,jy-.6,cz+.7,cz+2.0,[80,134,148]);
    const hx=cx+JIB-1.6, hy=jy-3.2; bb(L,hx-.5,hx+.5,jy-.9,jy-.4,cz-.5,cz+.5,[52,56,60]); [-.2,.2].forEach(o=>L.push([bg([hx+o,jy-.9,cz],[hx+o,hy+.5,cz],.04,.04,4),[40,40,40]])); bb(L,hx-.4,hx+.4,hy,hy+.5,cz-.3,cz+.3,YEL); mesh(L);
    add(cy(.9,.9,.5,14),m.team,cx,jy+2.0,cz); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,jy+2.6,cz);
    }
    // louvred hoist slot down the sunny side
    const F=face('x',cx+r-.12); F.bb(L,cz-1.1,cz+1.1,HE+2,TH-3,-1,.06,[20,20,22]); for(let y=HE+2.2;y<TH-3.2;y+=.6) F.bb(L,cz-1,cz+1,y,y+.3,-.8,.25,[150,156,158]); [-1.25,1.25].forEach(o=>{ for(let y=HE+2;y<TH-3;y+=1) F.bb(L,cz+o-.25,cz+o+.25,y+.03,y+.97,-1,.42,shade(C.PORT[3],.12)); }); F.bb(L,cz-1.7,cz+1.7,TH-3,TH-2.4,-1,.5,C.PORT[1]); }

  // ---------- shells along the shaded wall, drums, forklift ----------
  { const P=[]; rounds(P,1.0,HZ1+2.2); rounds(P,3.6,HZ1+2.2,1.2); rounds(P,-1.6,HZ1+2.2); drum(P,HX1+PD+2.6,HZ1+2,BLU); drum(P,HX1+PD+3.6,HZ1+1.2,RED); drum(P,HX0+.6,HZ1+2.4,BLU); mesh(P); }
  forklift(HX1+PD+3.4,DZ0-PJ-3.0,PI*.5); mesh(L); tufts([[HX0-.6,HZ1+.9],[RX1+.4,RZ0-.6],[TX0-.8,TZ1+.8],[HX1+.4,HZ1+3.6]]);
} });
}
