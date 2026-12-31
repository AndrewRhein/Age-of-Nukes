// British guard tower (gb-guard), 2 × 2 tiles, finished building only: the same plan as `guard`. Kept: sloped skirt, square shaft with three levels of firing slits,
// the overhanging fighting top with its slit band, the remote cannon turret on the roof (`turret`, same place and swing), door portal on the sunny side behind
// sandbags, the barrier along the shaded side, searchlight and mast.
// British: a border peel tower. Grey rubble with pale corner stones, corbelled battlements, a round corner turret under a slate cone, an iron-studded pointed door.
{
const K0=5.3, S=3.75, KH=2.9, SY=13.6, F=4.75, FY0=14.6, FY1=18.2;   // skirt foot, shaft half size, skirt top, shaft top, fighting top: half size, floor, roof
const TX=.6, TR=1.85, CX=-3.7, CZ=3.7, CR=1.75;                       // gun ring; corner turret
const DP=[3.6,5.75,-1.5,1.5,4.0], TWZ=6.15;                           // door portal; barrier line
const DK=[52,60,66], LT=[255,226,160];
registerBuilding({ id:'gb-guard', name:'British Guard Tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },
build(H){
  const C=GB(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,add,group,face,block,frustum,PI}=H, L=[], Q=[], B=[], o={x0:-S,x1:S,z0:-S,z1:S}, t={x0:-F,x1:F,z0:-F,z1:F}, KD={len:.85,h:.46,gap:.06};
  const slit=(G,s,y,w=.34,h=1.5)=>{ G.bb(L,s-w/2-.26,s+w/2+.26,y-h/2-.2,y+h/2+.24,0,.24,shade(C.PORT[3],.08)); G.bb(B,s-w/2,s+w/2,y-h/2,y+h/2,.1,.29,[12,14,16]); };
  // ---------- skirt and shaft ----------
  const cr=(r,y)=>[[r,y,r],[r,y,-r],[-r,y,-r],[-r,y,r]], a=cr(K0,0), b=cr(S+.15,KH); block(-S,S,-S,S,0,FY0,m.slab);
  a.forEach((p,i)=>{ const j=(i+1)%4; C.surf(C.quadmap(p,a[j],b[j],b[i]),11,6,{cols:C.CASTLE,stag:1,v:.26,mid:q=>[0,q[1]-1,0]}); });
  C.faces(o).forEach(([G,p,q],i)=>{ C.wall(G,p,q,KH,SY,'castle',KD); G.bb(L,p-.15,q+.15,KH-.05,KH+.26,0,.3,shade(C.PORT[3],.06)); [7.0,10.4].forEach(y=>G.bb(L,p,q,y,y+.22,0,.24,shade(C.PORT[3],.08))); [[5.2,[-1.5,1.5]],[8.8,[0]],[12.1,[-1.5,1.5]]].forEach(([y,ss])=>ss.forEach(s=>{ if(!(i===0&&y<6)) slit(G,s,y); })); });
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([i,j])=>C.quoins(i*S,j*S,KH+.3,SY-.4,i,j,{h:.6,l:.85}));
  // ---------- corbels, fighting top, battlements ----------
  C.faces(t).forEach(([G,p,q],i)=>{ const n=7; for(let k=0;k<n;k++){ const s=p+.5+(q-p-1)*k/(n-1); [[SY-.7,.45,.4],[SY-.25,.45,.75],[SY+.2,.45,1.05]].forEach(([y,h,d])=>G.bb(L,s-.3,s+.3,y,y+h,-1.1,d-1.05,shade(pick(C.PORT),.12))); } block(-F,F,-F,F,FY0,FY1,m.slab);
    C.wall(G,p,q,FY0,FY1,'castle',KD); G.bb(L,p-.1,q+.1,FY0-.02,FY0+.28,-.6,.2,shade(C.PORT[3],.06)); [-2.4,0,2.4].forEach(s=>{ if(!(i===1&&s<-1)) { G.bb(L,s-.85,s+.85,16.0,17.0,0,.24,shade(C.PORT[3],.08)); G.bb(B,s-.6,s+.6,16.25,16.75,.1,.3,[12,14,16]); } }); });
  C.leadroof(t,FY1,{par:{kind:'castle',cap:C.PORT[3],w:1.05,g:.72,h:.85,b:.45,d:.42,o:.12}});
  // round corner turret on a cone of corbels, slate cap
  C.surf(C.ringmap(CX,CZ,.5,CR,11.6,14.6),j=>[6,9,12,12][j],4,{cols:C.PORT,mid:p=>[CX,p[1]+1,CZ]}); C.drum(CX,CZ,CR,21.6,{y0:14.6,batter:1,slits:1,cren:0,band:0}); C.surf(C.ringmap(CX,CZ,CR+.45,.06,21.6,26.0),j=>Math.max(5,15-j*2),7,{cols:C.WELSH,stag:1,mid:p=>[CX,p[1]-2,CZ]}); mesh([[at(cy(.05,.1,1.1,6),CX,26.3,CZ),C.GILTB],[at(new THREE.SphereGeometry(.2,8,6),CX,26.1,CZ),C.TERRA]]);
  // ---------- roof cannon: same measurements as `guard`, dark green ----------
  { const y=FY1+.12, g=group(TX,y,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); const GN=[[50,78,58],[44,68,51],[58,88,66]], hm=C.hullm(); add(cy(TR,TR+.1,.45,24),m.dark,0,.22,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g);
    frustum([[1.5,-.9],[1.5,.9],[-.2,1.35],[-1.6,1.25],[-1.6,-1.25],[-.2,-1.35]],[[1.05,-.7],[1.05,.7],[-.3,1.0],[-1.45,.95],[-1.45,-.95],[-.3,-1.0]],.45,1.75,hm,g);
    const M=[],G=[]; M.push([at(GEO(1.2,.9,.9),1.35,1.05,0),GN[1]],[at(cy(.11,.13,3.3,10),3.2,1.1,0,0,0,-PI/2),[46,52,48]],[at(cy(.17,.17,1.0,10),2.2,1.1,0,0,0,-PI/2),GN[2]],[at(cy(.16,.16,.42,10),4.85,1.1,0,0,0,-PI/2),[34,36,34]]); [-.24,.24].forEach(e=>M.push([at(GEO(.3,.06,.24),4.85,1.1+e,0),[34,36,34]]));
    M.push([at(GEO(.8,.55,.45),.2,1.95,-.95),GN[0]],[at(GEO(.9,.6,.5),-.5,.75,1.45),GN[0]],[at(GEO(.75,.06,.45),-.5,1.08,1.45),GN[1]],[bg([-1.2,1.75,.6],[-1.3,3.4,.6],.03,.02,4),[40,40,40]],[at(GEO(.5,.08,.5),-.9,1.78,-.4),GN[1]]); G.push([at(GEO(.06,.36,.3),.62,1.98,-.95),[60,110,126]]); g.add(mesh(M)); g.add(mesh(G,m.pane)); }
  // searchlight, mast
  { const mx=-3.3,mz=-3.3,y=FY1,tp=y+5; L.push([bg([mx,y,mz],[mx,tp,mz],.1,.06,6),[200,206,208]],[bg([mx+.7,y,mz],[mx+.7,y+3.2,mz],.04,.02,4),DK]); add(cy(.17,.17,.6,8),m.team,mx,tp-1.2,mz); Q.push([at(new THREE.SphereGeometry(.14,8,6),mx,tp+.1,mz),[240,60,40]]); L.push([at(cy(.26,.34,1.7,10),3.4,y+.85,-3.4),DK],[at(cy(.42,.42,.8,14),3.5,y+2.0,-3.4,0,0,PI/2-.3),C.DGREEN]); Q.push([at(cy(.36,.36,.1,14),3.9,y+2.13,-3.4,0,0,PI/2-.3),[255,236,190]]); }
  // ---------- pointed door in a gabled porch ----------
  { const [x0,x1,z0,z1,h]=DP, G=face('x',x1), w=1.8, ht=3.0, yy=e=>1.75+1.25*Math.pow(Math.max(0,1-Math.abs(e)/(w/2)),.62); block(x0,x1,z0,z1,0,h,m.slab); C.wall(G,z0,z1,0,h,'castle',{...KD,holes:[[-w/2,w/2,0,ht]]}); [face('z',z1),flip(face('z',z0))].forEach(E=>C.wall(E,x0,x1,0,h,'castle',KD)); C.seamroof({x0,x1,z0,z1,y:h,h:1.5,over:.22,kind:'gable',ax:'x',mat:'welsh',fine:.62,gable:'brick',gcols:C.CASTLE,band:0,s:.5});
    G.bb(B,-w/2,w/2,0,ht,0,.03,[10,10,10]); for(let i=0;i<8;i++){ const p=-w/2+w*i/8,q=p+w/8; G.bb(L,p,q,yy((p+q)/2),ht,0,.12,shade(pick(C.CASTLE),.14)); G.bb(L,p+.02,q-.02,.08,yy((p+q)/2)-.04,.03,.16,shade([86,60,40],.2)); G.bar(L,[p,yy(p)+.1],[q,yy(q)+.1],.28,.3,shade(C.PORT[3],.08)); } [-1,1].forEach(e=>{ for(let k=0;k<3;k++) G.bb(L,e*(w/2+.14)-.17,e*(w/2+.14)+.17,k*.58+.02,k*.58+.56,0,.3,shade(C.PORT[3],.1)); }); [.6,1.5].forEach(y=>G.bb(L,-w/2+.1,w/2-.1,y,y+.12,.16,.22,DK));
    G.bb(L,-.3,.3,3.45,3.7,0,.6,DK); G.bb(Q,-.24,.24,3.36,3.45,.1,.55,LT); }
  // ---------- rubble garden wall in place of the concrete barriers; sandbags at the door ----------
  { const x0=-5.2,x1=4.2,h=2.9,d=.5; block(x0,x1,TWZ-d,TWZ+.1,0,h,m.slab); C.faces({x0,x1,z0:TWZ-d,z1:TWZ+.1}).forEach(([G,p,q])=>C.wall(G,p,q,0,h,'castle',KD)); const n=11; for(let i=0;i<n;i++) bb(L,x0-.1+(x1-x0+.2)*i/n+.02,x0-.1+(x1-x0+.2)*(i+1)/n-.02,h,h+(i%2?.5:.24),TWZ-d-.14,TWZ+.24,shade(pick(C.PORT),.12)); }
  H.sandbags(DP[1]+1.0,-.4,3.8,3,PI/2); H.sandbags(DP[1]+.1,2.6,1.6,3,0);
  mesh(L); mesh(Q,m.sign); mesh(B,m.black); H.tufts([[-K0+.2,-K0+.6,.7],[K0-.3,-K0+.4,.7]]);
} });
}
