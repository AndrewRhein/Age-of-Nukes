// Agricultural field (game id `field`), 3 × 3 tiles. Replaces B-060. Ground surface with four growth stages instead
// of the six states: `grow1` tilled and planted, `grow2` sprouting, `grow3` half grown, `build` (the finished model)
// fully grown and ready to harvest.
// A modern irrigated row-crop plot, 36 × 36 m: 30 ridged rows of maize running along Z (so the sun from +X picks out
// every row) inside a gravel headland. Along the +Z headland runs the irrigation main on low saddles, feeding a drip
// line down every row, with sprinkler risers standing above the crop;
// at the +X / +Z corner a small pump and filter station (two filter tanks, pump, valve manifold) on a concrete pad, and
// the white field marker post with its number plate and a thin team-colour band. Same base, rows, main and station in
// every stage, so nothing moves when the crop grows; only the soil and the plants change.
{
// ---------- shared dimensions (metres) ----------
const HL=18, HW=1.4, IN=HL-HW;                       // half lot, headland width, inner edge of the headland
const YB=.08, YF=.12;                                 // soil base top, furrow floor
const NR=30, RS=2*IN/NR, ROW=i=>-IN+RS*(i+.5);         // rows along Z at these x, spacing 1.1 m
const PZ=17.0;                                        // irrigation main along the +Z headland
const ST={x0:13.4,x1:17.8,z0:13.0,z1:17.8};           // pump and filter station pad in the +X / +Z corner
const rowEnd=x=>x>ST.x0-.5?ST.z0-.6:IN-.2;            // rows stop short of the station
const SOIL=[[88,70,55],[80,64,50],[95,76,60],[74,59,47]], DRY=[[120,101,80],[128,108,86],[112,95,75]], GRAVEL=[[150,144,128],[160,154,138],[142,136,120],[166,158,140]];
const GREEN=[[78,132,46],[88,144,52],[70,120,40],[96,150,58]], RIPE=[[186,152,76],[196,162,84],[174,142,68],[204,172,94]], CONC=[[172,170,164],[182,180,174],[164,162,157]];

// base: soil slab, gravel headland in short laid pieces, edge strip
function ground(H){
  const {bb,mesh,shade,pick}=H, L=[];
  bb(L,-HL,HL,0,YB,-HL,HL,[64,48,34]);
  for(const s of [-1,1]) for(let k=0;k<24;k++){ const a=-HL+k*1.5; bb(L,a+.02,a+1.48,YB-.04,YB+.05,s>0?IN:-HL,s>0?HL:-IN,shade(pick(GRAVEL),.12)); bb(L,s>0?IN:-HL,s>0?HL:-IN,YB-.04,YB+.05,a+.02,a+1.48,shade(pick(GRAVEL),.12)); }
  for(const s of [-1,1]){ bb(L,-IN,IN,YB,YB+.07,s*IN-.08,s*IN+.08,[120,116,104]); bb(L,s*IN-.08,s*IN+.08,YB,YB+.07,-IN,IN,[120,116,104]); }
  mesh(L);
}
// ridged rows; fresh = dark moist tilled soil with seed drill marks, otherwise settled soil. Each ridge is laid as clods
// of uneven length, height and tilt, drawn without the sheet grain so it reads as earth, not boards
function soil(H,fresh){
  const {bb,mesh,shade,pick,J,R,at,GEO,m}=H, L=[], k=1.06, S=(fresh?SOIL:DRY).map(q=>q.map(c=>c*k));
  bb(L,-IN,IN,YB,YF,-IN,IN,(fresh?[70,52,36]:[88,68,48]).map(c=>c*k*.8));
  for(let i=0;i<NR;i++){ const x=ROW(i), z1=rowEnd(x);
    for(let z=-IN;z<z1-.05;){ const l=Math.min(z1-z,.5+R()*.9), q=shade(pick(S),.16), h=.17+J(.05);
      L.push([at(GEO(.62+J(.06),h,l+.02),x+J(.04),YF+h/2,z+l/2,J(.05),J(.12),J(.05)),q]);
      L.push([at(GEO(.34+J(.05),.07,l-.04),x+J(.05),YF+h+.01,z+l/2,J(.04),J(.15),J(.04)),q.map(c=>c*1.04)]);
      if(R()<.5) L.push([at(GEO(.12+R()*.1,.07,.12+R()*.1),x+(R()<.5?-.36:.36),YF+.03,z+R()*l,0,R()*3,0),shade(q,.2)]); z+=l; }
    if(fresh) bb(L,x-.03,x+.03,YF+.24,YF+.255,-IN+.2,z1-.2,[136,114,86]); }
  mesh(L,m.leaf);
}
// plants along every row. stage 2 sprouting, 3 half grown, 4 ripe
function crop(H,stage){
  const {mesh,shade,pick,R,J,at,GEO,THREE}=H, L=[], E=[], y0=YF+.24;
  const put=(w,h,d,x,y,z,rx,ry,rz,q)=>L.push([at(GEO(w,h,d),x,y,z,rx,ry,rz),q]);
  for(let i=0;i<NR;i++){ const xr=ROW(i), z1=rowEnd(xr), step=stage===2?.26:stage===3?.45:.55;
    for(let zr=-IN+.3+R()*.1;zr<z1-.2;zr+=step*(.85+R()*.3)){ const x=xr+J(.08), zz=zr, t=(R()<.5?1:-1)*Math.PI/2+J(.9);
      if(stage===2){ const h=.22+R()*.14, q=shade(pick(GREEN).map(c=>c*1.08),.2), a=R()*Math.PI; put(.06,h,.06,x,y0+h/2,zz,0,0,0,q); for(const s of [-1,1]) put(.32,.04,.11,x+s*.13*Math.cos(a),y0+h-.02,zz-s*.13*Math.sin(a),0,a,s*.3,shade(q,.15)); put(.12,.1,.12,x,y0+h,zz,0,a,0,shade(q,.1)); continue; }
      // stage 3 green and leafy, stage 4 ripe and dry: a stalk, a canopy clump made of a few leaf masses, blades sticking
      // out across the row, and on ripe plants a tassel and one or two ears. The clumps join into a row, the gaps stay dark.
      const ripe=stage===4, h=ripe?1.75+R()*.3:.7+R()*.2, q=shade(pick(ripe?RIPE:GREEN),ripe?.14:.16), lean=J(.08);
      put(.12,h*.6,.12,x,y0+h*.3,zz,lean,0,J(.08),shade(q.map(c=>c*.8),.1));
      for(let k=0;k<3;k++){ const w=.42+R()*.2, hh=h*(.22+R()*.1), y=y0+h*(.42+k*.16); put((ripe?1:.72)*w*(1-k*.18),hh,.5+R()*.2,x+J(.08),y,zz+J(.12),J(.15),J(.5),J(.15),shade(q,.14)); }
      for(let k=0;k<3;k++){ const a=t+J(.6)+(k-1)*.9, l=.4+R()*.18; put(l,.035,.13,x+Math.cos(a)*l*.42,y0+h*(.5+k*.12),zz+Math.sin(a)*l*.42,0,-a,-.5,shade(q.map(c=>c*1.06),.16)); }
      if(!ripe) continue;
      put(.16,.3,.16,x,y0+h+.1,zz,lean,t,0,shade([232,212,150],.12)); for(let k=0;k<3;k++) put(.04,.24,.04,x+Math.cos(t+k*2.1)*.1,y0+h+.02,zz+Math.sin(t+k*2.1)*.1,0,0,(k-1)*.5,shade([236,218,160],.1));
      const ex=R()<.5?1:-1; E.push([at(GEO(.17,.44,.17),x+ex*.3,y0+h*.6,zz+J(.1),0,0,ex*.45),shade([230,190,72],.1)]);
      if(R()<.45) E.push([at(GEO(.16,.4,.16),x-ex*.3,y0+h*.52,zz+J(.1),0,0,-ex*.45),shade([224,182,66],.1)]); } }
  if(L.length) mesh(L); if(E.length) mesh(E);
}
// irrigation main with sprinkler risers, pump and filter station, field marker post
function kit(H,{risers=1}={}){
  const {bb,mesh,m,at,cy,bg,GEO,shade,pick,add,merge,THREE,YEL}=H, G=[], C=[], T=[], W=[];
  const pipe=(a,b,r,q=[196,204,208])=>G.push([bg(a,b,r,r,10),q]);
  const yP=.62;                                                                         // main centre height
  pipe([-IN,yP,PZ],[ST.x0+.6,yP,PZ],.16); G.push([at(cy(.2,.2,.1,12),-IN,yP,PZ,0,0,Math.PI/2),[150,156,160]]);
  for(let k=0;k<10;k++){ const x=-IN+.6+k*3; bb(G,x-.08,x+.08,YB,yP-.12,PZ-.25,PZ+.25,[120,126,130]); bb(G,x-.16,x+.16,YB,YB+.06,PZ-.32,PZ+.32,[150,148,142]); G.push([at(cy(.19,.19,.12,12),x+.3,yP,PZ,0,0,Math.PI/2),[150,156,160]]); }
  // drip feed from the main to every row: small valve and a lay-flat line along the ridge top (black)
  for(let i=0;i<NR;i++){ const x=ROW(i); if(x>ST.x0-.5) continue; pipe([x,yP-.05,PZ-.12],[x,YF+.3,IN-.1],.035,[40,42,44]); pipe([x,YF+.3,IN-.1],[x,YF+.27,-IN+.3],.03,[34,36,38]); bb(G,x-.06,x+.06,yP-.1,yP+.06,PZ-.24,PZ-.1,[60,110,150]); }
  // sprinkler risers standing above the crop, impact heads, stays
  if(risers) for(const x of [-13.6,-6.8,0,6.8]){ const top=3.1; pipe([x,yP,PZ],[x,top,PZ],.06,[176,184,188]); G.push([at(cy(.1,.1,.18,10),x,top+.05,PZ),[60,62,64]]);
    G.push([bg([x,top+.12,PZ],[x+.1,top+.3,PZ-.42],.035,.035,6),[200,170,60]],[bg([x,top+.15,PZ],[x-.05,top+.22,PZ+.22],.03,.03,6),[60,62,64]]);
    for(const s of [-1,1]) G.push([bg([x,1.8,PZ],[x+.4,YB,PZ+s*.55],.015,.015,4),[150,156,160]]); }
  // station pad, two filter tanks with domed lids, pump on a skid, manifold, hydrant, small control box
  { const {x0,x1,z0,z1}=ST; for(let i=0;i<2;i++) for(let j=0;j<2;j++){ const xa=x0+i*(x1-x0)/2, za=z0+j*(z1-z0)/2; bb(C,xa+.03,xa+(x1-x0)/2-.03,0,.2,za+.03,za+(z1-z0)/2-.03,shade(pick(CONC),.06)); }
    for(const [x,z] of [[15.0,16.4],[16.3,16.4]]){ for(let k=0;k<3;k++) W.push([at(cy(.48,.48,.42,16),x,.42+k*.44,z),shade([214,218,216],.05)]); W.push([at(new THREE.SphereGeometry(.48,16,6,0,Math.PI*2,0,Math.PI/2).scale(1,.5,1),x,1.5,z),[200,206,206]]);
      for(let k=0;k<3;k++){ const a=k*2.1+.4; G.push([bg([x+Math.cos(a)*.42,.2,z+Math.sin(a)*.42],[x+Math.cos(a)*.42,.46,z+Math.sin(a)*.42],.04,.04,4),[100,106,110]]); } G.push([at(cy(.5,.5,.06,16),x,1.36,z),[60,62,64]]); }
    T.push([at(cy(.5,.5,.08,16),15.0,1.2,16.4),[255,255,255]],[at(cy(.5,.5,.08,16),16.3,1.2,16.4),[255,255,255]]);
    pipe([15.0,.75,15.6],[16.3,.75,15.6],.1); for(const x of [15.0,16.3]) pipe([x,.75,15.6],[x,.75,15.9],.1); pipe([ST.x0+.6,yP,PZ],[14.4,yP,PZ],.16); pipe([14.4,yP,PZ],[15.0,.75,15.6],.12);
    bb(G,13.8,15.2,.2,.34,13.6,14.6,[80,84,88]); W.push([at(cy(.3,.3,.8,14),14.5,.7,14.1,0,0,Math.PI/2),[60,112,160]],[at(GEO(.42,.5,.42),14.0,.62,14.1),[54,100,146]]);
    G.push([at(cy(.18,.18,.1,12),14.9,.7,14.1,0,0,Math.PI/2),[60,62,64]]); pipe([14.9,.7,14.1],[15.0,.7,15.6],.1);
    for(const x of [13.8,14.2]){ G.push([at(cy(.13,.13,.08,10),x,.9,PZ+.2,Math.PI/2),[200,40,30]]); pipe([x,.62,PZ],[x,.9,PZ],.05); }
    bb(G,17.2,17.6,.2,1.4,13.4,14.1,[206,208,204]); bb(G,17.18,17.22,.6,1.1,13.55,13.95,[40,44,46]); bb(G,17.15,17.65,1.4,1.46,13.35,14.15,[150,156,160]);
    G.push([at(cy(.11,.11,.9,10),13.8,.65,17.2),YEL],[at(cy(.16,.16,.1,10),13.8,1.1,17.2),[24,24,24]]); }
  // field marker post at the front corner: white post, number plate, thin team band
  { const x=17.4, z=17.4, top=2.5; bb(G,x-.08,x+.08,YB,top,z-.08,z+.08,[232,234,232]); bb(G,x-.11,x+.11,YB,YB+.12,z-.11,z+.11,[110,114,116]);
    const P=[], o=(d,y,w,h,q)=>P.push([at(GEO(.03,h,w),x+d,y,z+d,0,-Math.PI/4,0),q]);
    o(.09,1.9,.72,.5,[226,230,228]); o(.105,1.98,.44,.07,[30,34,36]); o(.105,1.84,.3,.07,[30,34,36]); mesh(P);
    T.push([at(GEO(.2,.18,.2),x,top-.22,z),[255,255,255]]); G.push([at(GEO(.22,.05,.22),x,top+.02,z),[90,96,100]]); }
  mesh(G); mesh(C); mesh(W); add(merge(T),m.team);
}

registerBuilding({ id:'field', name:'Agricultural field', role:'Grows food for the barn, ready to harvest · 3 × 3 tiles', dist:84, ty:1, seed:60,
build(H){ ground(H); soil(H,0); crop(H,4); kit(H); },
// growth 1: freshly tilled and planted, dark moist ridges, seed drill line on each ridge
grow1(H){ ground(H); soil(H,1); kit(H); },
// growth 2: sprouting, two-leaf seedlings along the ridges
grow2(H){ ground(H); soil(H,0); crop(H,2); kit(H); },
// growth 3: half grown, leafy green rows, soil still showing between them
grow3(H){ ground(H); soil(H,0); crop(H,3); kit(H); } });
}
