// Agricultural field (game id `field`), 4 × 4 tiles, worked soil about 3.7 tiles across. Ground surface with four growth
// stages instead of the six states: `grow1` freshly hoed and planted, `grow2` sprouting, `grow3` half grown, `build` (the
// finished model) ripe and ready to harvest.
// Worked straight into the ground: there is no slab, kerb or platform. The soil lies level with the grass, its outline is
// uneven and breaks up into clods and tufts, and the furrows between the rows are trodden by whoever farms it. Rows are
// wide enough for a farmer to stand between. What lies about is what a farmer carries: a wheelbarrow, crates, a hoe
// leaning on the marker post, a coil of hose. The outline, the rows and the tools are the same in every stage, so
// nothing moves when the crop grows.
{
const HL=21, NR=15, RS=2.55, ROW=i=>(i-(NR-1)/2)*RS;   // half width of the soil, rows along Z this far apart
const LOAM=[92,70,50], WET=[70,51,35], DUST=[112,92,66];
const GREEN=[[78,122,44],[90,136,50],[70,110,38],[100,144,58]], RIPE=[[196,160,78],[208,172,90],[182,146,66],[214,182,104]];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// smooth value noise, the same in every stage
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,z)=>{const X=Math.floor(x),Z=Math.floor(z),f=x-X,g=z-Z,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return (hash(X,Z)*(1-u)+hash(X+1,Z)*u)*(1-v)+(hash(X,Z+1)*(1-u)+hash(X+1,Z+1)*u)*v};
// how far inside the uneven outline a point lies: 1 well inside, 0 at the rim, negative in the grass
const inside=(x,z)=>{const c=6.5, ax=Math.abs(x), az=Math.abs(z), qx=Math.max(0,ax-(HL-c)), qz=Math.max(0,az-(HL-c));
  return (c-Math.hypot(qx,qz)-2.7*noise(x*.33+9,z*.33+4)-.7*noise(x*1.1+3,z*1.1))/1.6};
const rowEnd=i=>[-17.6+1.6*noise(i*1.7,2),17.6-1.8*noise(i*1.3,8)];
const nearRow=x=>{const t=x/RS+(NR-1)/2, i=Math.round(t); return i<0||i>=NR?1:Math.min(1,Math.abs(t-i)*2)};

// level soil laid in small flat pieces: moist where it was hoed, trodden pale in the furrows and round the rim
function ground(H,wet){
  const {mesh,at,GEO,J,R,m}=H, L=[], s=.62;
  for(let x=-HL-1;x<=HL+1;x+=s) for(let z=-HL-1;z<=HL+1;z+=s){
    const d=inside(x,z); if(d<=0||d<.55&&hash(x*3.1,z*2.7)>.3+d*1.2) continue;
    const furrow=nearRow(x), worn=noise(x*.22+40,z*.22), path=Math.abs(x)<HL&&Math.abs(z)<17?0:.55;
    let q=mix(wet?WET:mix(LOAM,WET,.25),DUST,Math.min(.9,.16*worn+(furrow>.55?.2:0)*worn+path*.75+Math.max(0,.6-d)*.5));
    q=q.map(c=>c*(.9+.2*hash(x*7.3,z*5.9)));
    L.push([at(GEO(s*1.06,.05,s*1.06),x,.03+.02*hash(x,z),z,0,(hash(z,x)-.5)*.5,0),q]); }
  mesh(L,m.leaf);
}
// low hoed ridges: rounded clods of uneven length, no straight edge anywhere
function ridges(H,wet){
  const {mesh,at,R,J,shade,m,THREE}=H, L=[], clod=(a,b,c)=>new THREE.IcosahedronGeometry(1,1).scale(a,b,c);
  for(let i=0;i<NR;i++){ const [z0,z1]=rowEnd(i);
    for(let z=z0;z<z1;){ const l=.55+R()*.5, x=ROW(i)+J(.1);
      const q=shade(mix(wet?WET:LOAM,wet?LOAM:DUST,.12+R()*.22),.14);
      L.push([at(clod(.62+R()*.14,.26+R()*.1,l*.85),x,.06,z+l/2,0,J(.35),0),q]);
      if(R()<.75) L.push([at(clod(.1+R()*.14,.08+R()*.08,.1+R()*.14),x+(R()<.5?-1:1)*(.6+R()*.5),.07,z+R()*l,0,R()*3,0),shade(q,.2)]);
      z+=l; } }
  // loose clods that spill into the grass
  for(let k=0;k<260;k++){ const a=R()*Math.PI*2, r=HL*(.86+R()*.3)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))), x=Math.cos(a)*r, z=Math.sin(a)*r, d=inside(x,z);
    if(d<-1.1||d>1) continue; const w=.1+R()*.2; L.push([at(clod(w,w*.6,w),x,.05,z,0,R()*3,0),shade(mix(LOAM,DUST,.4),.2)]); }
  mesh(L,m.leaf);
}
// grass creeping back over the rim, and a few weeds in the furrows
function tufts(H){
  const {mesh,at,GEO,R,J,shade}=H, L=[];
  for(let k=0;k<620;k++){ const x=(R()*2-1)*(HL+1), z=(R()*2-1)*(HL+1), d=inside(x,z); if(!(d>-.5&&d<.75||d>1&&k%40===0)) continue;
    const q=shade([92,108,48],.2); for(let j=0;j<4;j++){ const h=.35+R()*.45, a=R()*Math.PI*2; L.push([at(GEO(.07,h,.07),x+Math.cos(a)*.14,h/2,z+Math.sin(a)*.14,Math.sin(a)*.4,0,-Math.cos(a)*.4),shade(q,.12)]); } }
  mesh(L);
}
// plants, one at a time along every ridge. 2 sprouting, 3 half grown, 4 ripe
function crop(H,stage){
  const {mesh,shade,pick,R,J,at,GEO}=H, L=[], put=(w,h,d,x,y,z,rx,ry,rz,q)=>L.push([at(GEO(w,h,d),x,y,z,rx,ry,rz),q]);
  const ripe=stage===4, step=[0,0,.95,.92,.8][stage];
  for(let i=0;i<NR;i++){ const [z0,z1]=rowEnd(i);
    for(let z=z0+.3;z<z1-.2;z+=step*(.8+R()*.4)){ if(R()<.05) continue; const x=ROW(i)+J(.16), y=.28;
      if(stage===2){ const q=shade(pick(GREEN),.16), a=R()*3; for(let k=0;k<4;k++){ const b=a+k*Math.PI/2; put(.5,.05,.2,x+Math.cos(b)*.24,y+.2,z+Math.sin(b)*.24,0,-b,.45,shade(q,.12)); } continue; }
      const h=ripe?2.3+R()*.5:1.15+R()*.35, q=shade(pick(ripe?RIPE:GREEN),.13), lean=J(.1);
      put(.13,h,.13,x,y+h/2,z,lean,0,J(.1),shade(q.map(c=>c*.82),.1));
      // long leaves that arch out and droop, thinner towards the top
      const n=ripe?8:7; for(let k=0;k<n;k++){ const a=k*2.4+R()*.7, t=.18+.72*k/n, l=(ripe?.95:.85)*(1.15-t*.55), c=Math.cos(a), s=Math.sin(a), g=shade(q.map(v=>v*(.84+t*.28)),.12);
        put(l*.6,.05,.2,x+c*l*.28,y+h*t+.1,z+s*l*.28,0,-a,.6,g); put(l*.6,.045,.16,x+c*l*.72,y+h*t+.14,z+s*l*.72,0,-a,-.45,g); }
      if(ripe){ for(let k=0;k<4;k++) put(.07,.5,.07,x+J(.12),y+h+.14,z+J(.12),J(.4),0,J(.4),shade([226,204,140],.1));
        const a=R()*6.3; put(.24,.62,.24,x+Math.cos(a)*.24,y+h*.52,z+Math.sin(a)*.24,Math.sin(a)*.4,0,-Math.cos(a)*.4,shade([232,190,78],.1)); } } }
  if(L.length) mesh(L);
}
// what the farmer leaves at the edge
function tools(H,stage){
  const {bb,mesh,m,at,cy,bg,GEO,shade,add,merge}=H, W=[], G=[], T=[], C=[], WOOD=[138,104,66], IRON=[112,116,118];
  const rod=(a,b,r,q,L=W)=>L.push([bg(a,b,r,r,8),q]);
  // marker post with a thin cloth band in the owner's colour, hoe and rake leaning on it
  { const x=19.2,z=19.2; rod([x,0,z],[x,3.1,z],.16,shade(WOOD,.05)); T.push([at(GEO(.46,.42,.46),x,2.55,z),[255,255,255]]);
    rod([x-1.5,0,z+.3],[x-.1,3.3,z+.1],.07,[166,130,84]); G.push([at(GEO(.75,.1,.3),x-.02,3.36,z+.1,0,.3,.4),IRON]);
    rod([x+.4,0,z-1.5],[x+.05,3.2,z-.1],.07,[160,124,80]); G.push([at(GEO(.12,.1,1),x+.05,3.25,z-.1),IRON]); }
  // wheelbarrow
  { const x=19,z=11.6; for(const s of [-1,1]){ rod([x+s*.45,.85,z-1.1],[x+s*.6,1.05,z+1.9],.07,WOOD); rod([x+s*.45,.85,z+.6],[x+s*.5,0,z+.9],.06,IRON,G); }
    W.push([at(GEO(1.35,.62,1.7),x,1.15,z,0,0,0),[92,112,82]]); W.push([at(GEO(1.1,.1,1.45),x,1.48,z),stage===4?[226,186,84]:[74,55,38]]);
    G.push([at(cy(.45,.45,.18,14),x,.45,z-1.35,0,0,Math.PI/2),[44,44,46]]); }
  // slatted crates: empty while the crop grows, filled at the harvest
  for(const [x,z,r] of [[11.5,19.6,.1],[13.6,19.4,-.18],[12.4,19.5,.06]]){ const y=x===12.4?1.02:0; if(y&&stage<4) continue;
    for(let k=0;k<3;k++) for(const s of [-1,1]){ C.push([at(GEO(1.8,.26,.08),x,y+.2+k*.32,z+s*.6,0,r,0),shade(WOOD,.08)]); C.push([at(GEO(.08,.26,1.2),x+s*.86,y+.2+k*.32,z,0,r,0),shade(WOOD,.08)]); }
    C.push([at(GEO(1.65,.1,1.1),x,y+(stage===4?.86:.12),z,0,r,0),stage===4?[230,188,76]:[104,78,50]]); }
  // hose laid along the headland with a coil at the end
  for(let k=0;k<16;k++){ const p=t=>[-17+t*1.6,.12,18.9+.5*Math.sin(t*.9)]; rod(p(k),p(k+1),.09,[58,84,62],G); }
  for(let k=0;k<3;k++) G.push([at(new H.THREE.TorusGeometry(.75-k*.12,.1,6,20),-18.2,.12+k*.14,18.6,Math.PI/2),[58,84,62]]);
  mesh(W); mesh(G); mesh(C); add(merge(T),m.team);
}
const all=(H,stage)=>{ ground(H,stage===1); ridges(H,stage===1); tufts(H); if(stage>1) crop(H,stage); tools(H,stage); };
registerBuilding({ id:'field', name:'Agricultural field', role:'Grows food for the barn, ready to harvest · 4 × 4 tiles', dist:96, ty:1, seed:60,
build(H){ all(H,4); }, grow1(H){ all(H,1); }, grow2(H){ all(H,2); }, grow3(H){ all(H,3); } });
}
