// Oil field (ground feature, not a game building), 3 × 3 tiles. Drawn under every oil reserve on the map, so the place
// a pump goes reads from the field itself: oil-soaked dark ground with glossy seep puddles, an old capped wellhead
// with red handwheels on its concrete cellar pad, survey stakes with orange bands, a warning board and a few drums.
// Mostly flat, so a pump built on top covers it and the stained ground still shows around the pump.
{
const R0=6.4;                                                    // radius of the stained ground
registerBuilding({ id:'oilfield', name:'Oil Field', role:'Oil reserve on the map · 3 × 3 tiles', dist:40, ty:1, seed:63,
build(H){
  const {m,THREE,PI,R,J,cy,at,bg,bb,GEO,mesh,shade,pick,c8,drum,tufts,RED,YEL}=H;
  const OIL=[[30,27,24],[38,33,28],[26,24,22],[44,38,31]], SAND=[[92,80,58],[80,70,52],[104,90,64]], GLOSS=[[14,14,16],[20,20,22]];
  // stained ground: overlapping thin patches, darkest at the middle, a brown fringe at the edge
  const L=[]; for(let i=0;i<46;i++){ const a=R()*2*PI, d=Math.sqrt(R())*R0*.9, r=1.0+R()*1.7, x=Math.cos(a)*d, z=Math.sin(a)*d*.9; if(Math.hypot(x,z)+r>R0+.8) continue; L.push([at(cy(r,r*.92,.04,9).scale(1+R()*.7,1,.8+R()*.3),x,.02+i*.0006,z,0,R()*3,0),shade(pick(d>R0*.62?SAND:OIL),.15)]); }
  for(let i=0;i<22;i++){ const a=R()*2*PI, d=R()*R0*.5, r=.9+R()*1.3; L.push([at(cy(r,r,.04,9).scale(1+R()*.8,1,.8+R()*.3),Math.cos(a)*d,.05+i*.0006,Math.sin(a)*d,0,R()*3,0),shade(pick(OIL),.1)]); }
  // glossy seep puddles with a thin pale sheen edge
  [[2.4,1.6,1.1],[-2.2,2.6,.8],[-1.2,-2.8,1.0],[3.4,-2.0,.6],[.6,3.8,.55]].forEach(([x,z,r])=>{ L.push([at(cy(r+.14,r+.14,.05,12),x,.08,z),[60,58,54]],[at(cy(r,r,.07,12),x,.09,z),pick(GLOSS)]); });
  mesh(L);
  // wellhead: cellar pad, casing flange, master valves with red handwheels, a gauge, the blind cap on top
  { const W=[]; const S=[150,156,160], D=[70,74,76];
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) bb(W,-1.2+i*1.2+.03,-1.2+(i+1)*1.2-.03,0,.28,-1.2+j*1.2+.03,-1.2+(j+1)*1.2-.03,shade([176,172,164],.1));
    W.push([at(cy(.62,.62,.18,16),0,.37,0),D],[at(cy(.34,.34,.5,14),0,.71,0),S],[at(cy(.5,.5,.12,16),0,1.0,0),D],[at(cy(.3,.3,.55,14),0,1.33,0),S],[at(cy(.48,.48,.12,16),0,1.66,0),D],[at(cy(.26,.26,.42,14),0,1.93,0),S],[at(cy(.36,.36,.14,14),0,2.2,0),D]);
    for(let k=0;k<8;k++){ const a=k/8*2*PI; [1.0,1.66].forEach(y=>W.push([at(cy(.05,.05,.16,6),Math.cos(a)*.42,y,Math.sin(a)*.42),[40,40,40]])); }
    [[.71,1],[1.33,-1]].forEach(([y,s])=>{ W.push([at(cy(.06,.06,.5,6),0,y,s*.45,PI/2,0,0),D],[at(new THREE.TorusGeometry(.26,.045,6,14),0,y,s*.72),[176,44,34]]); [0,PI/2].forEach(r=>W.push([at(GEO(.04,.5,.04),0,y,s*.72,0,0,r),[176,44,34]])); });
    // side outlet capped with a blind flange, a pressure gauge
    W.push([at(cy(.16,.16,.9,10),.75,1.33,0,0,0,PI/2),S],[at(cy(.28,.28,.08,12),1.22,1.33,0,0,0,PI/2),D],[at(cy(.04,.04,.4,6),0,2.45,0),D],[at(cy(.14,.14,.08,12),0,2.7,0,PI/2,0,0),[230,228,220]]);
    mesh(W); }
  // a short leaking stub with its own puddle, and an old wooden cribbing pile beside it
  { const P=[]; P.push([bg([2.0,0,1.0],[2.4,.7,1.3],.16,.16,8),[96,94,88]],[at(cy(.22,.22,.06,10),2.4,.72,1.3),[60,60,58]]); for(let i=0;i<3;i++) bb(P,-4.4+i*.05,-2.6,.05+i*.22,.25+i*.22,-1.0+(i%2)*.3,-.75+(i%2)*.3,shade([150,116,76],.2)); for(let i=0;i<3;i++) bb(P,-4.3,-2.7,.05+i*.22,.25+i*.22,-.2+(i%2)*.3,.05+(i%2)*.3,shade([150,116,76],.2)); mesh(P); }
  // survey stakes with orange and white bands and a small flag, a yellow warning board
  { const S=[]; [[-5.2,-4.6],[5.0,-4.8],[5.2,4.6],[-4.8,5.0]].forEach(([x,z],k)=>{ S.push([at(GEO(.12,1.9,.12),x,.95,z),[214,206,190]]); [.6,1.2,1.7].forEach((y,i)=>S.push([at(GEO(.14,.22,.14),x,y,z),i%2?[236,236,230]:[230,110,34]])); if(k%2===0) S.push([at(GEO(.04,.4,.5),x,1.7,z+.28),[230,110,34]]); });
    [-.5,.5].forEach(o=>S.push([at(GEO(.1,1.8,.1),4.4+o,.9,1.8),[96,94,88]])); S.push([at(GEO(.08,.8,1.4),4.4,1.6,1.8,0,0,0),YEL],[at(GEO(.1,.3,.3),4.36,1.62,1.8),[30,30,30]],[at(GEO(.1,.14,.14),4.36,1.85,1.8),[30,30,30]]); mesh(S); }
  // drums: two standing, one tipped over and leaking
  { const D=[]; drum(D,-3.6,3.4,[40,40,38]); drum(D,-2.5,3.9,RED); D.push([at(cy(.62,.62,1.65,12),-3.4,.62,4.9,0,.4,PI/2),shade([40,40,38],.1)]); D.push([at(cy(.9,.9,.03,10),-2.6,.03,5.0),pick(GLOSS)]); mesh(D); }
  tufts([[-5.8,0],[5.9,1.2],[0,-6.1],[1.2,6.0],[-4.2,-5.4,.8],[4.6,5.2,.8]]);
}}); }
