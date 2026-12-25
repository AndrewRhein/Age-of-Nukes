// Shahid Bagheri type drone carrier. 1 unit = 1 m: 240 m long, 32 m hull, 9 m draft.
// A converted container ship: slab hull with a flight deck laid over it on struts, runway slanting from the port quarter to the ski jump on the bow, the old ship's tall house left standing to starboard aft with its funnel behind.
// Rows of off-white delta drones (drawn about twice life size so they read from above) and twin-boom drones, three small faceted jets, a helicopter.
registerVehicle({ id:'ir-dronecarrier', nation:'Iran', name:'Drone carrier (Shahid Bagheri type)', role:'Converted container ship with an angled runway and ski jump, carrying attack drones, small jets and a helicopter', naval:true, draft:9,
build(K){
const {THREE:T,root,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
// small repeated parts are built one by one, then fused into one mesh per material
let cap=null;const cp=f=>(...a)=>{const o=f(...a);cap&&cap.push(o);return o},add=cp(K.add),plate=cp(K.plate),frustum=cp(K.frustum);
const fuse=(fn,into)=>{const old=cap,L=cap=[],r=fn(),B=new Map();cap=old;
 L.forEach(o=>{if(!o.parent)return;const p=into||o.parent,k=B.get(p)||B.set(p,new Map()).get(p);(k.get(o.material)||k.set(o.material,[]).get(o.material)).push(o)});
 B.forEach((k,p)=>k.forEach((l,m)=>{if(l.length<2){old&&old.push(l[0]);return}const P=[],Q=[],U=[],v=new T.Vector3(),n=new T.Matrix3();
  l.forEach(o=>{o.updateMatrix();const X=o.matrix.clone();for(let q=o.parent;q!==p;q=q.parent){q.updateMatrix();X.premultiply(q.matrix)}n.getNormalMatrix(X);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes;
   for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(X);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize();Q.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i))}o.parent.remove(o)});
  const g=new T.BufferGeometry();[['position',P,3],['normal',Q,3],['uv',U,2]].forEach(([k,a,s])=>g.setAttribute(k,new T.Float32BufferAttribute(a,s)));add(g,m,0,0,0,p)}));return r};
const F=f=>(...a)=>fuse(()=>f(...a));
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
const ring=(a,b,m,x,y,z,p=root,n=32)=>{const o=add(new T.RingGeometry(a,b,n),m,x,y,z,p);o.rotation.x=-PI/2;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
// loft through chamfered sections [x, yBottom, yTop, halfWidth]
const loft=(S,m,p=root,c=.35)=>{const o=[],R=S.map(([x,a,b,w])=>{const h=(b-a)*c,k=w*(1-c);return[[x,a,k],[x,a+h,w],[x,b-h,w],[x,b,k],[x,b,-k],[x,b-h,-w],[x,a+h,-w],[x,a,-k]]});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;quad(o,R[i][j],R[i+1][j],R[i+1][k],R[i][k])}
 for(let j=1;j<7;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);const e=R[R.length-1];o.push(...e[0],...e[j+1],...e[j])}return mesh(o,m,p)};
// hull surface: s 0 (stern) .. 1 (bow)
const half=(s,y)=>{s=clamp(s);const d=H.draft,k=H.yk(s);if(y>=d)return lerp(H.bw(s),H.bd(s),Math.pow(clamp((y-d)/(H.yd(s)-d)),.8));return H.bw(s)*Math.sqrt(1-Math.pow(1-clamp((y-k)/(d-k)),2.6))};
const hp=(s,y,o=0)=>[lerp(H.xs(y),H.xb(y),s),y,half(s,y)+o], sOf=(x,y)=>(x-H.xs(y))/(H.xb(y)-H.xs(y)), zAt=(x,y)=>half(sOf(x,y),y);
const dk=x=>{let y=H.yd(.5);for(let i=0;i<4;i++)y=H.yd(clamp(sOf(x,y)));return y};
const samp=(a,b,n)=>{const q=[];for(let i=0;i<=n;i++)q.push(lerp(a,b,i/n));if(H.brk&&H.brk>a&&H.brk<b)q.push(H.brk-.0006,H.brk+.0006);return q.sort((x,y)=>x-y)};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],SV=samp(s0,s1,ns),P=(i,j)=>{const s=SV[i];return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<SV.length-1;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],SV=samp(0,1,ns),P=i=>hp(SV[i],H.yd(SV[i]));for(let i=0;i<SV.length-1;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
// small wall fittings placed by a seeded random
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
// Iranian navy: sand-grey hull and houses, turquoise blue-green decks, black boot-topping, pale domes (paints of navies/28-ir-jamaran)
const hullM=paint(0x9c9a8d),sup=paint(0xa6a497),deck=paint(0x3f5f5b),fd=paint(0x34504e),low=paint(0x5e2d26),trim=paint(0x8a9189),dkg=paint(0x4d5350),lid=paint(0x7f867c),can=paint(0x7b8880),
 white=M(0xc0beb2),blk0=M(0x222423),wire=M(0x98978a),seam=M(0x928e7d),gl=M(0x1b2c33,{roughness:.35}),arr=M(0x5b625d),arr2=M(0x6a726c),dome=M(0xc6c4b8,{flatShading:false}),steel=mats.steel,tubeM=M(0x4c524e),yel=M(0xa38f58),org=M(0x8c5a3e),bul=paint(0x9c9a8d,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// Persian digits drawn as strokes: persNum on the hull side (x = left edge as read), persDeck flat on a deck
const PD={0:[.4,[[.2,.42],[.32,.54],[.2,.66],[.08,.54],[.2,.42]]],1:[.38,[[.04,1],[.24,.62],[.3,0]]],2:[.68,[[.02,1],[.2,.6],[.24,0]],[[.13,.76],[.3,.62],[.5,.66],[.6,1]]],3:[.84,[[.02,1],[.18,.6],[.22,0]],[[.12,.76],[.26,.64],[.4,.7],[.46,.94]],[[.42,.76],[.54,.64],[.7,.7],[.78,1]]],7:[.7,[[.02,1],[.34,0],[.66,1]]],8:[.7,[[.02,0],[.34,1],[.66,0]]],9:[.56,[[.46,.62],[.2,.54],[.06,.74],[.2,.97],[.42,.92],[.46,.62],[.5,0]]]};
const persSeg=(str,h,f)=>{let q=0;[...str].forEach(c=>{const[w,...L]=PD[c];L.forEach(l=>{for(let i=0;i<l.length-1;i++)f([(q+l[i][0])*h,l[i][1]*h],[(q+l[i+1][0])*h,l[i+1][1]*h])});q+=w+.16});return(q-.16)*h};
const persNum=(str,x,y,h,m,sd,out,t=.085)=>{const o=[];persSeg(str,h,(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),n=[-dy/L*h*t,dx/L*h*t],e=[dx/L*h*t*.6,dy/L*h*t*.6],P=(p,k,i)=>{const X=x+sd*(p[0]+i*e[0]+k*n[0]),Y=y+p[1]+i*e[1]+k*n[1];return[X,Y,sd*(zAt(X,Y)+out)]};quad(o,P(a,-1,-1),P(b,-1,1),P(b,1,1),P(a,1,-1))});return mesh(o,m)};
const persDeck=(str,x,y,z,h,m,ry)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;const W=persSeg(str,h,()=>{});persSeg(str,h,(a,b)=>{const o=bx(Math.hypot(b[0]-a[0],b[1]-a[1])+h*.1,.05,h*.17,m,(a[0]+b[0]-W)/2,-.02,h/2-(a[1]+b[1])/2,g);o.rotation.y=Math.atan2(b[1]-a[1],b[0]-a[0])})});
// complete hull: plating, boot topping, team line, scuttles, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  {const W=persSeg(o.num,o.nh,()=>{}),X=sd>0?o.nx:o.nx+W;persNum(o.num,X,o.ny,o.nh,blk0,sd,.13,.115);persNum(o.num,X,o.ny,o.nh,white,sd,.19,.075)}
  fuse(()=>{o.moor.forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.7,q=>dk(q)-1.8,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.56,q=>dk(q)-1.94,blk0,sd,.16)});
   {const x=o.anc,y=dk(x)-4.6;patch(x-1.2,x+1.3,q=>dk(q)-4.4,q=>dk(q)-2.5,dkg,sd,.12);bx(.35,2.1,.35,steel,x,y,sd*(zAt(x,y+1)+.2));bx(1.9,.45,.45,steel,x,y,sd*(zAt(x,y)+.26));SD.forEach(k=>bx(.3,.8,.35,steel,x+k*.8,y+.3,sd*(zAt(x,y+.4)+.26)))}
   for(let i=0;i<6;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.5,wl+.9+i*.6,wl+1.12+i*.6,white,sd,.12)});
  patch(o.bk[0],o.bk[1],o.bk[2],o.bk[2]+.22,low,sd,o.bk[3],10);
  (o.props||[o.prop]).forEach(([px,py,pz,pr,sx,nr],pi)=>{bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(pi*2+(sd>0?1:2)));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  nr||bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz)});
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*(o.cz||1.7));cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*(o.cz||1.7),root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*(o.cz||1.7),root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*(o.cz||1.7));
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min((o.cz||1.7)-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min((o.cz||1.7)*.76,zAt(u,dk(u))-.6),root,10)}});
  if(o.brk)fuse(()=>{const x=o.brk,y=dk(x),w=zAt(x,y)*.84,q=group(x,y-.15,0);const a=.52;const L=w/Math.cos(a);const g2=group(0,0,0,q);g2.rotation.y=sd>0?a:-a;bx(.14,1.25,L,hullM,0,0,sd*L/2,g2);for(let i=1;i<6;i++)bx(.9,.85,.08,hullM,-.45,0,sd*L*i/6,g2)});
  o.rail.forEach(([a,b])=>rail(edge(a,b,4.8,.2,sd),1.05,wire,2.3,.04));
 });
 cy(.06,.09,3.6,wire,H.xb(H.yd(1))-2.2,dk(BX+8)-.1,0,root,5);
 fuse(()=>range(o.fz[0],o.fz[1],4.6,x=>bx(.07,.05,zAt(x,dk(x))*1.8,seam,x,dk(x),0)));
 // transom
 const y=H.yd(0),tw=half(0,y);bx(.2,o.tb,tw*1.7,tm,SX-.02,y-1.15-o.tb,0);
};
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
// lattice mast: four legs, braced faces, one mesh
const lattice=F((x,y0,y1,a,b,n,r=.13)=>{const C=[[1,1],[1,-1],[-1,-1],[-1,1]],at=(k,f)=>[x+C[k%4][0]*lerp(a,b,f),lerp(y0,y1,f),C[k%4][1]*lerp(a,b,f)];for(let k=0;k<4;k++){bar(at(k,0),at(k,1),r*1.5,sup);for(let i=0;i<n;i++){bar(at(k,(i+1)/n),at(k+1,(i+1)/n),r*.8,sup);bar(at(k+(i%2),i/n),at(k+1-(i%2),(i+1)/n),r*.7,sup)}}});
// dish or drum directors: gunfire control and close-in
const dish=(x,y,z,ry,k=1)=>{cy(.5*k,.68*k,1*k,sup,x,y-.05,z,root,14);const g=N(group(x,y+1.6*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.9,.28,1.7,trim,-.1,-.75,0,g);SD.forEach(s=>bx(.6,1.3,.2,trim,-.1,-.6,s*.88,g));bx(1,1.1,1.2,sup,-.35,-.5,0,g);tube(.55,1,.45,sup,.1,.05,0,g,18);tube(1,1,.08,dome,.52,.05,0,g,18);tube(.1,.06,.7,dkg,.55,.05,0,g,6);bx(.5,.4,.45,dkg,-.3,.65,.2,g)},g)};
// row of bell-shaped emission sensors on a mast flank
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);t.userData.part='T';
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// broad funnel: casing, black cap, uptakes, louvres on both sides
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const bolts=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2*PI/n;bx(.1,.08,.1,steel,x+r*Math.cos(a),y,z+r*Math.sin(a))}};
const gun40=(x,y,z=0,ry=0)=>{const n=++tn,t=N(group(x,y,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(1.15,1.25,.22,trim,0,-.05,0,t,18);cy(1.05,1.05,.14,dkg,0,.16,0,t,18);bx(2.3,.12,1.7,trim,-.1,.28,0,t);
  frustum([[-.5,-1],[.95,-1],[1.15,-.75],[1.15,.75],[.95,1],[-.5,1]],[[-.35,-.82],[.45,-.82],[.6,-.6],[.6,.6],[.45,.82],[-.35,.82]],.38,1.75,sup,t);bx(.7,1.05,.34,dkg,.72,.75,0,t);SD.forEach(s=>{bx(1.1,.9,.06,sup,-1,.4,s*.9,t);bx(.6,.45,.08,trim,.1,.6,s*.98,t);bx(.35,.4,.35,trim,-.9,.42,s*.5,t);bx(.36,.5,.07,trim,-1.08,.75,s*.5,t)});bx(.7,.7,.7,trim,-.7,.95,0,t);for(let i=0;i<5;i++)bx(.5,.05,.09,yel,-.7,1.68,-.26+i*.13,t)},t);
 const b=N(group(.55,1.25,0,t),'barrel_'+n);b.rotation.z=.12;fuse(()=>{bx(.8,.32,.3,trim,-.1,-.16,0,b);tube(.1,.075,.7,trim,.3,0,0,b,10);tube(.05,.042,2.1,dkg,.95,0,0,b,10);tube(.05,.09,.28,dkg,3.0,0,0,b,10)},b);return t};
const kamand=(x,y,z=0,ry=0,k=1)=>{const n=++tn;fuse(()=>{cy(1.12*k,1.25*k,.5*k,sup,x,y-.05,z,root,20);cy(1.0*k,1.0*k,.12*k,dkg,x,y+.43*k,z,root,20);bolts(x,y+.44*k,z,1.1*k,12)});const t=N(group(x,y+.54*k,z),'turret_'+n);t.rotation.y=ry;t.scale.set(k,k,k);
 fuse(()=>{const O=(a,b,w,c)=>[[a,-w+c],[a+c,-w],[b-c,-w],[b,-w+c],[b,w-c],[b-c,w],[a+c,w],[a,w-c]];frustum(O(-1.1,.8,1,.3),O(-1.1,.85,1,.3),0,.95,sup,t);frustum(O(-1.1,.85,1,.3),O(-.9,.35,.72,.22),.95,1.6,sup,t);bx(.6,.75,.6,dkg,.6,.45,0,t);SD.forEach(s=>{const c=cy(.42,.42,.3,trim,0,0,0,t,14);c.rotation.x=PI/2;c.position.set(-.35,.5,s*1.02);bx(.5,.4,.08,trim,.35,.1,s*1.0,t)});bx(.08,.7,.8,trim,-1.12,.15,0,t);
  // tracking dish and camera box on the roof
  cy(.22,.3,.3,trim,-.45,1.55,-.2,t,12);bx(.4,.7,.5,sup,-.5,1.8,-.2,t);tube(.12,.5,.24,dome,-.32,2.2,-.2,t,16);tube(.04,.04,.3,dkg,-.14,2.2,-.2,t,6);bx(.42,.4,.36,trim,-.45,1.6,.42,t);bx(.04,.22,.22,gl,-.23,1.7,.42,t)},t);
 const b=N(group(.75,.82,0,t),'barrel_'+n);b.rotation.z=.1;fuse(()=>{tube(.26,.26,.5,trim,-.1,0,0,b,14);tube(.2,.2,.1,dkg,.4,0,0,b,12);for(let i=0;i<6;i++){const a=i*PI/3;tube(.04,.035,1.7,blk0,.45,.11*Math.cos(a),.11*Math.sin(a),b,7)}for(const u of[1.0,1.95])tube(.17,.17,.07,dkg,u,0,0,b,12)},b);return t};
const noor=(x,y,s,n,o={})=>fuse(()=>{const L=o.L||6,r=o.r||.42,a=o.a??.24,p=r*2+.28,q=group(x,y,o.z||0),h=o.h??1.05,rows=o.rows||1;q.rotation.y=-s*PI/2;const W=(n-1)*p;
 const g=group(0,h,0,q);g.rotation.z=a;for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const z=(i-(n-1)/2)*p,v=j*(r*2+.22);const m=Math.round(L/.86);if(o.box){bx(L,r*1.9,r*1.9,can,0,v-r*.95,z,g);for(let c=0;c<=m;c++)bx(.11,r*2.12,r*2.12,trim,-L/2+.2+c*(L-.4)/m,v-r*1.06,z,g);bx(.07,r*1.7,r*1.7,lid,L/2+.03,v-r*.85,z,g);bx(.09,.07,r*1.5,dkg,L/2+.05,v-.03,z,g);bx(.09,r*1.5,.07,dkg,L/2+.05,v-r*.75,z,g);bx(.07,r*1.7,r*1.7,dkg,-L/2-.03,v-r*.85,z,g)}else{tube(r,r,L,can,-L/2,v,z,g,14);for(let c=0;c<=m;c++)tube(r+.06,r+.06,.12,trim,-L/2+.2+c*(L-.52)/m,v,z,g,14);for(const e of[L/2-.02,-L/2-.08])tube(r+.03,r+.03,.1,lid,e,v,z,g,14);tube(r*.72,r*.72,.04,i%2?org:dkg,L/2+.07,v,z,g,12)}bar([-L/2+.2,v+r+.03,.14*r+z],[L/2-.2,v+r+.03,.14*r+z],.03,dkg,g);bx(.5,.05,.28,yel,L*.08,v+r+.0,z,g)}
 // cradles and slanted legs
 for(const u of[-L*.32,L*.29]){const Y=h+u*Math.sin(a)-r*1.1,X=u*Math.cos(a);bx(.2,.14,W+p*.95,dkg,X,Y-.12,0,q);if(rows>1)bx(.14,.12,W+p*.95,dkg,u,r+.05,0,g);for(let i=0;i<=n;i+=Math.max(1,n>2?2:1)){const z=(i-n/2)*p*.94;bar([X-.55,-.06,z],[X,Y,z],.06,dkg,q);bar([X+.4,-.06,z],[X,Y,z],.06,dkg,q);if(rows>1)bar([X,Y,z],[X-Math.sin(a)*(r*3.4),Y+r*3.6,z],.06,dkg,q)}}
 SD.forEach(e=>bx(L*.8,.1,.16,dkg,0,-.04,e*(W/2+p*.4),q))},root);
const asr=(x,y,z=0,k=1,ry=.35)=>{fuse(()=>cy(.3*k,.42*k,.6*k,dkg,x,y-.05,z,root,12));const r=N(group(x,y+.5*k,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);fuse(()=>{bx(.55,.35,.75,dkg,0,-.03,0,r);const q=group(.05,.28,0,r);q.rotation.z=.16;bx(.24,2.15,3.9,trim,0,0,0,q);bx(.06,1.95,3.7,arr2,.14,.1,0,q);for(let i=0;i<8;i++)bx(.06,.05,3.7,sup,.18,.18+i*.24,0,q);for(let i=-5;i<6;i++)bx(.06,1.95,.05,sup,.18,.1,i*.36,q);SD.forEach(s=>{bar([-.1,.3,s*1],[-.6,1.4,0],.055,dkg,q);bar([-.12,1.9,s*1.5],[-.12,.3,s*.3],.05,dkg,q)});bx(.36,.85,.9,dkg,-.28,.55,0,q);bx(.16,.24,2.2,dome,.0,2.18,0,q)},r)};
const mastPlat=(x,y,a,b,k=1)=>{bx(a*2,.14,b*2,trim,x,y,0);bx(a*2-.2,.05,b*2-.2,deck,x,y+.12,0);rail([[x-a,y+.12,-b],[x+a,y+.12,-b],[x+a,y+.12,b],[x-a,y+.12,b],[x-a,y+.12,-b]],.95,wire,1.3,.035);SD.forEach(s=>{for(const e of[1,-1]){bar([x+e*a*.85,y,s*b*.85],[x+e*a*.25,y-1.7*k,s*b*.25],.07,sup)}})};
const irMast=(x,y0,h,o)=>{const a=o.a,b=o.b,n=o.n||Math.round(h/(a*1.7)),w=f=>lerp(a,b,f),r=o.r||.1;lattice(x,y0-.05,y0+h,a,b,n,r);fuse(()=>{(o.plats||[]).forEach(([f,hx,hz])=>mastPlat(x+(o.dx||0),y0+h*f,hx,hz,a));bx(b*2+.9,.16,b*2+.9,trim,x,y0+h,0);bx(b*2+.8,.05,b*2+.8,deck,x,y0+h+.13,0);ladder(x-a*.9,y0+.2,y0+h-.4,0);
  // trunk of cables up the middle, emission sensor drums at the platforms' corners
  cy(b*.32,a*.32,h,trim,x,y0,0,root,10);(o.plats||[]).forEach(([f,hx,hz],i)=>{if(i%2==0)SD.forEach(s=>{for(const e of[1,-1]){cy(.2,.24,.45,trim,x+(o.dx||0)+e*(hx-.35),y0+h*f+.12,s*(hz-.35),root,10);cy(.3,.3,.5,dome,x+(o.dx||0)+e*(hx-.35),y0+h*f+.55,s*(hz-.35),root,10)}})})});
 (o.yards||[]).forEach(([f,L])=>fuse(()=>{const Y=y0+h*f;SD.forEach(s=>{bar([x,Y,0],[x,Y+L*.07,s*L],.09,sup);bar([x,Y-L*.28,s*w(f)*.8],[x,Y+L*.04,s*L*.55],.05,sup);for(const[k,q]of[[.45,.3],[.72,.25],[.97,.22]]){const v=Y+L*.07*k;cy(.035,.035,1.3,dkg,x,v,s*L*k,root,5);bx(q,q*1.3,q,trim,x,v-q*1.25,s*L*k)}})}));
 (o.bars||[]).forEach(([f,L,e=1],i)=>{const X=x+e*(w(f)+.95);fuse(()=>{bx(1.5,.12,1,trim,x+e*(w(f)+.6),y0+h*f,0);bar([X+e*.2,y0+h*f,0],[x+e*w(f),y0+h*f-1.1,0],.07,sup)});bars(X,y0+h*f+.12,0,L,.5-i)});
 if(o.radar)asr(x,y0+h+.15,0,o.radar,o.ry??.35);else if(o.dome){deckDome(x,y0+h+.1,0,o.dome)}
 SD.forEach(s=>{if(o.whip)bar([x,y0+h+.1,s*(b+.35)],[x-.3,y0+h+o.whip,s*(b+.6)],.045,dkg)})};
const deckDome=(x,y,z,r)=>{fuse(()=>{cy(r*.66,r*.85,r*.75,trim,x,y-.05,z,root,16);cy(r*.86,r*.7,.12,sup,x,y+r*.7-.08,z,root,16)});ball(r,dome,x,y+r*1.42,z)};
const irFunnel=(x0,x1,w,y0,y1,o={})=>{const h=y1-y0,F=blk(x0,x1,w,y0-.05,y1,sup,h*.13,h*.09,h*.07,[.5,.5]),n=o.n||2,r=o.r||.42;SD.forEach(s=>{const f=s>0?'S':'P',c=(F.A(y0+h*.4)+F.F(y0+h*.4))/2,L=x1-x0;louv(F,f,c,y0+h*.1,L*.52,h*.26);louv(F,f,c,y0+h*.44,L*.4,h*.18);hang(F,f,c+.05,y0+h*.76,L*.66,h*.09,tm,.1);fuse(()=>{for(const u of[-.36,.36])hang(F,f,c+L*u,y0+h*.36,.14,h*.44,trim,.14);bar([x1-h*.03-.5,y0,s*(w-.1)],[x1-h*.09-.5,y1-.1,s*(w-h*.07+.05)],.06,trim)})});ladder(x0+h*.07-.12,y0+.1,y1-.3,0);
 const q=(d,e)=>F.o(x0+F.a+d,x1-F.b-d,w-F.c-d);fuse(()=>{frustum(q(-.08),q(.05),y1-.05,y1+h*.13,blk0);const Y=y1+h*.13,X0=x0+F.a+r+.35,X1=x1-F.b-r-.35;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(X0,X1,n>1?i/(n-1):.5),z=s*(w-F.c)*.44;cy(r,r*1.06,.9,dkg,x,Y-.05,z,root,14);cy(r*1.08,r*1.08,.1,trim,x,Y+.55,z,root,14);cy(r*.8,r*.8,.05,blk0,x,Y+.82,z,root,12)})});return F};
const director=(x,y,z=0,ry=0,k=1)=>{fuse(()=>cy(.62*k,.8*k,.8*k,sup,x,y-.05,z,root,14));const t=N(group(x,y+.72*k,z),'radar_'+(++rn));t.rotation.y=ry;t.scale.set(k,k,k);fuse(()=>{cy(.66,.66,.2,dkg,0,0,0,t,14);bx(1,1.05,1.2,sup,0,.18,0,t);tube(.2,.8,.36,dome,.5,1.05,0,t,18);tube(.05,.05,.55,dkg,.7,1.05,0,t,6);SD.forEach(s=>{tube(.19,.19,.6,dkg,.1,.55,s*.74,t,10);tube(.15,.15,.03,gl,.7,.55,s*.74,t,10);bx(.4,.5,.12,trim,-.1,.35,s*.64,t)});bx(.5,.3,.5,trim,-.2,1.2,0,t)},t)};
const aerial=(a,b)=>bar(a,b,.022,dkg,root,3);
const ab212=(x,y,z=0,ry=0)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x9aa19b),hs=paint(0x5d7270);
 fuse(()=>{loft([[-2.8,1.45,2.7,.5],[-1.6,.8,2.85,1.1],[2,.72,2.8,1.18],[3,.8,2.2,1],[3.7,.95,1.7,.65],[4.1,1.1,1.45,.3]],hb,h);loft([[-1.6,.78,1.3,1.13],[2,.7,1.25,1.21],[3,.78,1.2,1.03]],hs,h,.2);loft([[-2.6,2.6,3.2,.4],[-1,2.6,3.45,.7],[1.2,2.65,3.45,.7],[2,2.7,2.95,.5]],hb,h);loft([[-8,2.15,2.5,.13],[-5,1.95,2.6,.25],[-2.6,1.7,2.7,.45]],hb,h);bx(.6,.42,.62,org,-6.3,2.08,0,h);frustum([[-8.4,-.08],[-7.3,-.08],[-7.3,.08],[-8.4,.08]],[[-9,-.06],[-8.4,-.06],[-8.4,.06],[-9,.06]],2.2,4,hs,h);bx(.7,.07,2.6,hb,-6.1,2.35,0,h);bx(.06,.75,1.7,gl,2.72,1.85,0,h).rotation.z=.6;bx(.8,.04,.5,tm,-.4,3.43,0,h);
  SD.forEach(s=>{bx(.9,.7,.05,gl,1.75,1.8,s*1.17,h);bx(1,.65,.05,gl,.3,1.8,s*1.18,h);bx(1,.65,.05,gl,-.85,1.8,s*1.15,h);bar([.95,.9,s*1.2],[.95,2.6,s*1.16],.02,dkg,h);bar([-1.8,.05,s*1.25],[2,.05,s*1.25],.05,dkg,h);bar([2,.05,s*1.25],[2.5,.3,s*1.25],.05,dkg,h);[-1,1.2].forEach(u=>bar([u,.05,s*1.25],[u,.9,s*.6],.05,dkg,h));tube(.17,.17,.7,dkg,-3,2.95,s*.28,h,8);bx(.7,.3,.05,dkg,.9,3,s*.7,h)})},h);
 const r=N(group(0,3.4,0,h),'rotor_1');r.rotation.y=.75;fuse(()=>{cy(.08,.1,.65,dkg,0,-.05,0,r,8);bx(.9,.12,.2,dkg,0,.5,0,r);SD.forEach(s=>{const b=bx(6.6,.05,.36,blk0,s*3.8,.54,0,r);b.rotation.z=-s*.02;bx(.35,.06,.37,white,s*6.9,.47,0,r)});bx(.06,.06,1.8,dkg,0,.35,0,r)},r);
 const q=N(group(-8.55,3.5,.12,h),'rotor_2');q.rotation.z=.6;fuse(()=>{tube(.05,.05,.3,dkg,-.15,0,0,q,6).rotation.y=PI/2;bx(.13,2.2,.04,dkg,0,-1.1,.08,q)},q);return h};
const WL=9,D=22.4,HT=20.8,RX=78,XB=120.4,XS=-119.6;
const H={draft:WL,xs:y=>-116.6+Math.max(0,WL-y)*1.5,xb:y=>y>WL?107.5+(y-WL)*.74:107.5-(WL-y)*.4,yd:()=>HT,
 bw:s=>15.8*(s<.3?lerp(.72,1,Math.sin(s/.3*PI/2)):s<.6?1:1-Math.pow((s-.6)/.4,2.1)),bd:s=>16.2*(s<.2?lerp(.94,1,Math.sin(s/.2*PI/2)):s<.72?1:1-Math.pow((s-.72)/.28,2.5)),yk:s=>s<.24?5.6*Math.pow((.24-s)/.24,1.4):0};
hull({num:'110',nx:66,ny:13.2,nh:4.8,bul:.2,bs:.9,bulb:[103.5,2.7,2.5],tb:.6,team:[[-116,113]],ports:[],moor:[[105,107.6],[-115.4,-112.6]],anc:107,prop:[-99,3.5,4.4,2.6,-62],bk:[-46,44,1.8,.9],bol:[],ck:.8,cap:98,cz:2,brk:0,rail:[],fz:[60,61]});
const deckF=paint(0x47635f),deckB=paint(0x415a57),deckC=paint(0x4d6b66),run=paint(0x36464a),skid=M(0x232a2b),hole=M(0x1a1f1f);
// ---- deck outline [x, half width], stern to bow
const SB=[[XS,15.2],[-112,17.6],[56,17.6],[66,16.6],[RX,14.2],[100,11.6],[XB,10.2]],PT=[[XS,21],[-110,26],[-40,26],[10,22.6],[44,20],[RX,14.6],[100,11.4],[XB,9.8]];
const edge2=(x,s)=>{const A=s>0?SB:PT;for(let i=0;i<A.length-1;i++)if(x>=A[i][0]&&x<=A[i+1][0])return lerp(A[i][1],A[i+1][1],(x-A[i][0])/(A[i+1][0]-A[i][0]));return 9.8};
const J=x=>x<RX?0:6.4*Math.pow((x-RX)/(XB-RX),2),dh=x=>D+J(x);
{const S=SB.filter(p=>p[0]<=RX),P=PT.filter(p=>p[0]<=RX).reverse().map(p=>[p[0],-p[1]]);plate([...S,...P],D-1.55,D-.3,hullM,root,0);plate([...S,...P],D-.35,D,deckF,root,0);
 const o=[],u=[],n=16,X=i=>lerp(RX-.2,XB,i/n),q=(x,s,d)=>[x,dh(x)-d,s*edge2(x,s)];for(let i=0;i<n;i++){const a=X(i),b=X(i+1);quad(o,q(a,-1,0),q(a,1,0),q(b,1,0),q(b,-1,0));quad(u,q(a,1,1.5),q(a,-1,1.5),q(b,-1,1.5),q(b,1,1.5))}mesh(o,deckF);mesh(u,hullM);
 const e=[];quad(e,q(XB,1,1.5),q(XB,-1,1.5),q(XB,-1,0),q(XB,1,0));mesh(e,hullM);
 // ramp sides: rim, then plating raking down on to the bow
 SD.forEach(s=>{const a=[],b=[],tip=H.xb(HT)-.05,w=x=>{const X=Math.min(x,tip);return[X,HT-.12,s*Math.max(.06,zAt(X,HT)-.05)]},g=(o,p,q,r,t)=>s>0?quad(o,p,q,r,t):quad(o,p,t,r,q);const N0=18;for(let i=0;i<N0;i++){const x=lerp(60,XB,i/N0),y=lerp(60,XB,(i+1)/N0);g(a,q(x,s,1.5),q(y,s,1.5),q(y,s,0),q(x,s,0));g(b,w(x),w(y),q(y,s,1.45),q(x,s,1.45))}mesh(a,hullM);mesh(b,hullM);
  fuse(()=>{for(let x=82;x<112;x+=5.2){const p=w(x),r=q(x,s,1.5);bar([p[0],p[1],p[2]*1.01],[r[0],r[1],r[2]+s*.02],.16,trim)}range(80,118,7.6,x=>{const r=q(x,s,.8);bx(1,.5,.2,dkg,x,r[1]-.2,r[2])})});
  // slim team line round the deck edge
  const t=[],A=s>0?SB:PT;A.forEach((c,i)=>{const d=A[i+1];if(!d)return;const n=c[0]>=RX?6:1,P=(x,k)=>[x,dh(x)+.1,s*(edge2(x,s)-k)];for(let k=0;k<n;k++){const u=lerp(c[0],d[0],k/n)+.001,v=lerp(c[0],d[0],(k+1)/n)-.001;g(t,P(u,.75),P(v,.75),P(v,.05),P(u,.05))}});const m=mesh(t,tm);m.material=tm})}
bx(.3,.42,28,tm,XS-.03,D-.75,-2.9);
// a run of triangular struts carries the overhang on the hull side, the look of the conversion
SD.forEach(s=>{const x0=-108,x1=58,n=30;fuse(()=>{for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n),E=edge2(x,s)-.5,z=zAt(x,HT-6);if(E-z<.8)continue;bar([x,HT-5.4,s*(zAt(x,HT-5.4)-.1)],[x,HT,s*E],.24,sup,root,6);bar([x,HT-.1,s*(z-.2)],[x,HT-.1,s*E],.22,trim,root,4);if(i<n&&s<0){const X=lerp(x0,x1,(i+1)/n);bar([x,HT-2.7,s*(z+(E-z)*.48)],[X,HT-2.7,s*(zAt(X,HT-6)+(edge2(X,s)-.5-zAt(X,HT-6))*.48)],.13,trim)}}})});
SD.forEach(s=>fuse(()=>{
 // slab side: rubbing strakes, side ports of the old holds, freeing slots, scuttles, marks
 patch(-115,100,12.4,12.62,trim,s,.16,46);patch(-115,96,16.4,16.58,trim,s,.12,46);for(let x=-108;x<84;x+=8)patch(x,x+1.1,14.4,14.9,x%3?gl:dkg,s,.12);
 for(const x of[-92,-58,-24,10,40]){patch(x-3,x+3,12.9,15.9,trim,s,.12);patch(x-2.8,x+2.8,13.05,15.75,hullM,s,.2);for(let i=-2;i<3;i++)patch(x+i*1.1-.06,x+i*1.1+.06,13.05,15.75,seam,s,.26)}
 for(const x of[-76,-42,-8,26]){patch(x-1.8,x+1.8,16.9,18.5,trim,s,.1);for(let i=0;i<7;i++)patch(x-1.7,x+1.7,17+i*.21,17.1+i*.21,dkg,s,.16)}
 for(let i=0;i<10;i++)for(const x of[-112,0,92])patch(x,x+.7,WL+.9+i*.55,WL+1.14+i*.55,white,s,.14);for(let x=-100;x<92;x+=16)patch(x,x+.1,WL+.8,HT-.3,seam,s,.06)}));
// ---- painted ribbons following the ramp
const rib=(x0,z0,x1,z1,w,m,h=.1)=>{const L=Math.hypot(x1-x0,z1-z0),nx=-(z1-z0)/L*w/2,nz=(x1-x0)/L*w/2,n=Math.max(x0,x1)>RX?Math.max(1,Math.ceil(Math.abs(x1-x0)/4)):1,o=[],P=(t,k)=>{const x=lerp(x0,x1,t)+k*nx,z=lerp(z0,z1,t)+k*nz;return[x,dh(x)+h*2,z]};for(let i=0;i<n;i++)quad(o,P(i/n,-1),P(i/n,1),P((i+1)/n,1),P((i+1)/n,-1));return mesh(o,m)};
const dash=(x0,z0,x1,z1,w,on,off,m)=>{const L=Math.hypot(x1-x0,z1-z0),u=(x1-x0)/L,v=(z1-z0)/L;for(let q=0;q+on<=L;q+=on+off)rib(x0+u*q,z0+v*q,x0+u*(q+on),z0+v*(q+on),w,m,.13)};
const SL=14/236,AN=-Math.atan(SL),cz=x=>-14.2+(x+118)*SL,HW=8.2;
fuse(()=>{for(let x=-118;x<76;x+=8)for(let z=-26;z<18;z+=6.5){const q=R();if(q>.42)continue;const m=s=>Math.min(edge2(x,s),edge2(x+4,s),edge2(x+8,s));if(z<-m(-1)+1||z+6.5>m(1)-1||x<XS+1)continue;bx(8,.05,6.5,q<.22?deckB:deckC,x+4,D-.01,z+3.25)}});
fuse(()=>{for(let x=-112;x<=116;x+=8.5){const e=edge2(x,1),f=edge2(x,-1);rib(x,-f+1,x,e-1,.14,skid,.05)}for(let i=0;i<150;i++){const x=-116+R()*192,z=-25+R()*42;if(z>edge2(x,1)-1.4||z<-edge2(x,-1)+1.4)continue;cy(.16,.16,.06,skid,x,D-.01,z,root,6)}});
fuse(()=>rib(-117.6,cz(-117.6),XB-.6,cz(XB-.6),HW*2,run,.07));
fuse(()=>{for(let i=0;i<46;i++){const x=-104+R()*50,l=8+R()*26,o=(R()<.5?-1:1)*(1+R()*1.6);rib(x,cz(x)+o,x+l,cz(x+l)+o,.25+R()*.3,skid,.09)}rib(-80,cz(-80),50,cz(50),.9,skid,.085);for(let i=0;i<12;i++){const x=4+R()*22,l=10+R()*14,o=(R()-.5)*3.4;rib(x,cz(x)+o,x+l,cz(x+l)+o,.3+R()*.25,skid,.09)}});
fuse(()=>{for(const o of[-HW+.5,HW-.5])rib(-117,cz(-117)+o,XB-1.6,cz(XB-1.6)+o,.55,white,.13);dash(-104,cz(-104),50,cz(50),.6,6,4.4,white);dash(76,cz(76),XB-3,cz(XB-3),.6,6,4.4,white);for(let k=-4;k<=4;k++)if(k)rib(-116,cz(-116)+k*1.6,-107.5,cz(-107.5)+k*1.6,.7,white,.13);
 rib(-40,cz(-40)-HW+.8,-40,cz(-40)+HW-.8,.5,white,.13);rib(-20,cz(-20)-HW+.8,-20,cz(-20)+HW-.8,.5,yel,.13);dash(-50,3.0,62,8.4,.3,2.6,1.8,yel);dash(-106,-23.4,8,-20.4,.3,2.6,1.8,yel);
 for(const k of[-.5,.5])for(let i=0;i<5;i++)rib(XB-24+i*4.4,cz(XB-24)+k*13,XB-22+i*4.4,cz(XB-24)+k*13,.6,yel,.14)});
// deck number in Persian digits, read from astern
{const n=root.children.length;persDeck('110',0,0,0,11,white,-PI/2+AN);const g=root.children.slice(n);g.forEach(o=>{o.position.set(63,D+.16,cz(63)+.2)})}
[-88,-10].forEach(x=>{ring(3.6,4,white,x,D+.3,cz(x),root,36)});
rib(XB-1.3,-9,XB-1.3,9.4,1.1,tm,.13);
// arrester wires near the after threshold, jet blast screen behind the first take-off spot
fuse(()=>[-96,-86].forEach(x=>{const g=group(x,D,cz(x));g.rotation.y=AN;bx(.16,.3,16.4,steel,0,.1,0,g);SD.forEach(s=>bx(1.6,.34,1.1,trim,0,0,s*8.8,g))}));
{const g=N(group(-34,D,cz(-34)),'jbd_1');g.rotation.y=AN;fuse(()=>{bx(4.6,.16,12,hole,1.2,0,0,g);for(let i=0;i<6;i++){const f=group(3,.1,-5+i*2,g);f.rotation.z=PI-.8;bx(3.8,.2,1.86,sup,1.9,-.1,0,f);for(const q of[1,2,3])bx(.1,.28,1.8,trim,q,-.14,0,f)}},g)}
// lift to the hold hangar, with its sunk rim
fuse(()=>{const x=-52,z=9.6;bx(13.4,.1,9.6,trim,x,D-.01,z);bx(12.8,.14,9,deckC,x,D-.01,z);for(let i=-2;i<3;i++)bx(.08,.17,8.8,skid,x+i*2.4,D-.01,z);SD.forEach(s=>{bx(13.4,.2,.24,yel,x,D-.01,z+s*4.7);bx(.24,.2,9.6,yel,x+s*6.6,D-.01,z)})});
// ---- walkways, nets, rafts and gun tubs along the edge
SD.forEach(s=>{const A=s>0?SB:PT;A.forEach((a,i)=>{const b=A[i+1];if(!b||a[0]>=RX||b[0]-a[0]<9)return;const dx=b[0]-a[0],dz=s*(b[1]-a[1]),L=Math.hypot(dx,dz),g=group(a[0],0,s*a[1]);g.rotation.y=-Math.atan2(dz,dx);
 fuse(()=>{bx(L-.4,.18,1.3,trim,L/2,D-1.7,s*.7,g);for(const h of[.55,1.1])bar([.3,D-1.52+h,s*1.3],[L-.3,D-1.52+h,s*1.3],.045,wire,g,4);range(.3,L-.3,2.6,x=>bar([x,D-1.6,s*1.3],[x,D-.42,s*1.3],.05,wire,g,3));range(1.8,L-1.8,2.8,x=>{if(R()<.8){const o=bx(2.5,.05,1.3,dkg,x,D-.42,s*.72,g);o.rotation.x=-s*.12;for(const q of[-1.2,1.2])bar([x+q,D-.5,0],[x+q,D-.28,s*1.42],.05,wire,g,4);bar([x-1.3,D-.28,s*1.42],[x+1.3,D-.28,s*1.42],.05,wire,g,4)}});
  for(let x=6;x<L-9;x+=20+R()*8){for(let k=0;k<4;k++){tube(.4,.4,1.3,white,x+k*1.5-.65,D-1.05,s*.72,g,10);bx(.12,.9,.9,trim,x+k*1.5,D-1.55,s*.62,g)}}},g)});
 const P=[];range(RX+1,XB-.4,6,x=>P.push([x,dh(x)-.05,s*(edge2(x,s)-.12)]));rail(P,.55,wire,3,.05)});
const tub=(x,s,k)=>{const E=edge2(x,s),z=s*(E+1.9),y=D-1.3;fuse(()=>{cy(2.8,1.4,1.8,hullM,x,y-1.8,z,root,20);cy(2.8,2.8,.3,trim,x,y-.1,z,root,20);cy(2.6,2.6,.08,deck,x,y+.18,z,root,20);for(let i=0;i<14;i++){const a=(i-6.5)*.3;const g=group(x+Math.sin(a)*2.7,y+.2,z+s*Math.cos(a)*2.7);bx(.86,.8,.08,sup,0,0,0,g,a*s)}for(const d of[-1.6,1.6])bar([x+d,y-.2,z],[x+d,y-4,s*(zAt(x,y-4)-.1)],.16,sup,root,6)});k(x,y+.24,z)};
for(const[x,s]of[[60,1],[-108,1],[-70,-1],[30,-1]])tub(x,s,(x,y,z)=>kamand(x,y,z,-s*PI/2+(x>0?s*.6:-s*.6),1.25));for(const[x,s]of[[40,1],[-30,-1],[-100,-1]])tub(x,s,(x,y,z)=>gun40(x,y,z,-s*PI/2+s*.3));
// ---- aircraft, each one merged shape, copied
let ac=1;const proto=f=>{const g=group(0,0,0);fuse(()=>f(g),g);root.remove(g);return g},put=(p,x,z,a)=>{const g=N(p.clone(),'aircraft_'+(++ac));g.position.set(x,dh(x),z);g.rotation.y=a;if(x>RX)g.rotation.z=Math.atan((dh(x+1)-dh(x-1))/2);root.add(g)};
const off=paint(0xcfcabb),off2=paint(0xaaa697),jt=paint(0x767d80),jt2=paint(0x575e62),pale=paint(0xb4b7b3);
// delta attack drone: cropped triangle wing, tip fins above and below, round nose, small engine and propeller behind; on a low trolley
const DEL=proto(g=>{const Y=1.25;frustum([[2.0,-.5],[-2.35,-2.75],[-3.15,-2.75],[-3.15,2.75],[-2.35,2.75],[2.0,.5]],[[1.9,-.42],[-2.4,-2.72],[-3.1,-2.72],[-3.1,2.72],[-2.4,2.72],[1.9,.42]],Y-.07,Y+.1,off,g);
 loft([[-3.0,Y-.32,Y+.4,.42],[-1.5,Y-.4,Y+.52,.55],[1.4,Y-.4,Y+.5,.54],[2.7,Y-.3,Y+.38,.42],[3.3,Y-.12,Y+.2,.2]],off,g,.32);tube(.2,.05,.25,dkg,3.28,Y+.04,0,g,10);
 SD.forEach(s=>{frustum([[-2.1,s*2.76-.05],[-3.35,s*2.76-.05],[-3.35,s*2.76+.05],[-2.1,s*2.76+.05]],[[-2.75,s*2.76-.04],[-3.4,s*2.76-.04],[-3.4,s*2.76+.04],[-2.75,s*2.76+.04]],Y-.02,Y+1.05,off,g);bx(.7,.42,.09,off2,-2.95,Y-.45,s*2.76,g);bx(.05,.03,2.1,off2,-2.55,Y+.1,s*1.6,g);bx(.42,.3,.24,dkg,-3.2,Y+.02,s*.3,g);bx(1.7,.03,.05,off2,-1.6,Y+.1,s*1.4,g)});
 bx(.06,.18,1.9,blk0,-3.6,Y-.04,0,g);tube(.12,.05,.35,dkg,-3.75,Y+.05,0,g,8);tube(.24,.24,.5,dkg,-3.4,Y+.05,0,g,10);for(const x of[-1.2,1,2.2])bx(.05,.03,.95,off2,x,Y+.49,0,g);bx(.5,.06,.4,off2,.2,Y+.5,0,g);
 bx(3.4,.14,.9,yel,-.4,.42,0,g);for(const x of[-1.6,1])bx(.16,.5,.7,dkg,x,.5,0,g);for(const x of[-1.5,1])SD.forEach(s=>{const o=cy(.24,.24,.18,blk0,x,0,s*.55,g,10);o.rotation.x=PI/2;o.position.y=.24})});
// twin-boom reconnaissance drone with straight wings, tail plane between the booms, pusher propeller and two small bombs
const TWB=proto(g=>{loft([[-2.4,1.1,1.85,.36],[-1.4,.92,2.0,.52],[1.6,.9,1.95,.52],[2.9,1.0,1.75,.4],[3.6,1.2,1.5,.14]],pale,g,.3);frustum([[.7,-6.4],[-.5,-6.4],[-.9,0],[-.5,6.4],[.7,6.4],[1.1,0]],[[.55,-6.4],[-.5,-6.4],[-.85,0],[-.5,6.4],[.55,6.4],[.9,0]],1.86,2.06,pale,g);
 SD.forEach(s=>{bar([.4,1.95,s*1.75],[-4.9,1.95,s*1.75],.13,pale,g,6);frustum([[-4.1,s*1.75-.06],[-5.2,s*1.75-.06],[-5.2,s*1.75+.06],[-4.1,s*1.75+.06]],[[-4.6,s*1.75-.04],[-5.25,s*1.75-.04],[-5.25,s*1.75+.04],[-4.6,s*1.75+.04]],1.9,3.1,pale,g);bar([-.2,1.0,s*.4],[-.4,.3,s*1.0],.06,dkg,g);const o=cy(.28,.28,.2,blk0,-.4,0,s*1.05,g,10);o.rotation.x=PI/2;o.position.y=.28;bx(1.2,.03,.3,tm,.05,2.05,s*5.4,g);tube(.13,.13,1.3,can,-.3,1.5,s*2.7,g,8);bx(.3,.3,.08,dkg,.2,1.6,s*2.7,g)});
 bx(.75,.09,3.5,pale,-4.95,2.95,0,g);bx(.08,1.9,.16,blk0,-2.75,.75,0,g);tube(.2,.2,.4,dkg,-2.75,1.6,0,g,8);ball(.26,blk0,2.5,.86,0,g);bar([2.2,1.0,0],[2.3,.26,0],.06,dkg,g);const o=cy(.24,.24,.18,blk0,2.3,0,0,g,10);o.rotation.x=PI/2;o.position.y=.24;bx(.9,.05,.7,dkg,-.6,2.04,0,g)});
// small faceted jet: flat chined body, canards, wings with drooped tips, two canted fins, one intake each side
const QJ=proto(g=>{loft([[-5.4,1.35,2.35,.95],[-3.4,1.1,2.6,1.35],[.4,1.05,2.7,1.4],[2.6,1.2,2.5,.98],[4.4,1.45,2.2,.55],[6.1,1.75,1.9,.06]],jt,g,.46);loft([[.6,2.55,3.1,.38],[1.7,2.4,3.25,.46],[2.9,2.3,2.85,.36],[3.8,2.1,2.3,.12]],gl,g,.42);loft([[-4.6,2.3,2.5,.35],[-1.6,2.5,2.95,.5],[.8,2.5,3.12,.42]],jt,g,.35);
 frustum([[1.1,-1.2],[-2.6,-3.9],[-4.1,-3.9],[-4.5,-1.2],[-4.5,1.2],[-4.1,3.9],[-2.6,3.9],[1.1,1.2]],[[1,-1.2],[-2.65,-3.88],[-4.05,-3.88],[-4.4,-1.2],[-4.4,1.2],[-4.05,3.88],[-2.65,3.88],[1,1.2]],1.78,1.96,jt,g);
 SD.forEach(s=>{const t=group(-3.3,1.87,s*3.86,g);t.rotation.x=s*.62;bx(1.4,.08,1.1,jt2,0,-.04,s*.5,t);frustum([[3.9,s*.5],[2.9,s*1.9],[2.3,s*1.9],[2.2,s*.5]],[[3.8,s*.5],[2.85,s*1.88],[2.35,s*1.88],[2.25,s*.5]],1.86,1.98,jt2,g);const q=group(0,2.3,s*.85,g);q.rotation.x=s*.5;frustum([[-2.4,-.08],[-5.0,-.08],[-5.0,.08],[-2.4,.08]],[[-4.4,-.04],[-5.6,-.04],[-5.6,.04],[-4.4,.04]],-.1,2.1,jt,q);bx(1.0,.24,.2,tm,-4.6,1.55,0,q);
  bx(.16,.72,.62,blk0,1.0,1.42,s*1.28,g);bx(1.7,.8,.5,jt,.15,1.38,s*1.3,g);bar([-1.9,1.3,s*.9],[-1.9,.36,s*1.3],.08,dkg,g,6);const o=cy(.36,.36,.24,blk0,-1.9,0,s*1.36,g,12);o.rotation.x=PI/2;o.position.y=.36;bx(.05,.03,2.4,jt2,-3.2,1.95,s*2.5,g)});
 tube(.44,.5,.6,dkg,-5.9,1.85,0,g,14);tube(.36,.36,.05,blk0,-5.93,1.85,0,g,12);bar([3.0,1.4,0],[3.1,.3,0],.07,dkg,g);const o=cy(.27,.27,.18,blk0,3.1,0,0,g,12);o.rotation.x=PI/2;o.position.y=.27});
// ranks: thirty deltas in three rows to starboard, more along the port edge; five twin-booms, three jets
for(let r=0;r<2;r++)for(let i=0;i<9;i++)put(DEL,-9.4+i*7.2+r*1.2,14.0-r*6.4+i*.05,.0);for(let i=0;i<8;i++)put(DEL,-104+i*7.4,-22.6+cz(-104+i*7.4)*0,0);
for(let i=0;i<3;i++)put(TWB,-38.6+i*9.6,10.2,0);
put(QJ,-24,cz(-24),AN);put(QJ,62.4,11.6,.55);put(QJ,72.6,9.9,.5);put(DEL,-62+92,cz(30),AN);put(TWB,-62,cz(-62)-.4,AN);
ab212(-10,D,-19.4,AN);
// tractors, bomb trolleys, launch racks with deltas stacked in a frame
const tug=(x,z,a)=>fuse(()=>{const g=group(x,D,z);g.rotation.y=a;bx(3.4,.6,1.8,yel,0,.34,0,g);bx(1.2,.4,1.4,dkg,-.5,.92,0,g);bx(1,.32,1.6,yel,1.1,.92,0,g);SD.forEach(s=>{for(const q of[-1.1,1.1]){const o=cy(.36,.36,.3,blk0,q,0,s*.82,g,10);o.rotation.x=PI/2;o.position.y=.36}})},root);
[[-14.2,15.2,1.2],[-13.6,5.4,.2],[54.4,13.8,.4],[-46,-21.4,.1],[14,-19.4,.1],[-104,12.4,.2]].forEach(a=>tug(...a));
for(const x of[24,34])fuse(()=>{const g=group(x,D,-18.2+(x-24)*.12);bx(7.6,.5,3.4,can,0,.1,0,g);for(const q of[-3.4,3.4])for(const s of SD)bar([q,.5,s*1.6],[q,3.6,s*1.6],.1,dkg,g);for(let k=0;k<3;k++){const h=group(0,1+k*.95,0,g);h.rotation.z=.12;frustum([[2.6,-.2],[-2.2,-1.5],[-2.8,-1.5],[-2.8,1.5],[-2.2,1.5],[2.6,.2]],[[2.6,-.2],[-2.2,-1.5],[-2.8,-1.5],[-2.8,1.5],[-2.2,1.5],[2.6,.2]],0,.16,off,h);bar([-2.6,.1,0],[3.1,.1,0],.26,off,h,8);SD.forEach(s=>bx(.7,.6,.05,off,-2.5,-.1,s*1.5,h));for(const s of SD)bar([-3.4,-.05,s*1.6],[3.4,-.05,s*1.6],.07,trim,h,4)}},root);
// ---- the old ship's house to starboard, its funnel behind, both on their own centre line
const at=(z,f)=>{const n=root.children.length;f();const C=root.children.slice(n),g=N(group(0,0,z),'island');C.forEach(c=>g.add(c))};
const HZ=8.6;at(HZ,()=>{const lev=[D+4.2,D+7.4,D+10.6,D+13.8,D+17],B0=blk(-88,-66,8.0,D-.1,lev[0],sup,0,.4,.1,[1.4,.5]);roof(B0,deck,.1,.2);walls(B0,-87,-68,{ports:[2.2],st:2.1,doors:[-86,-77,-69.4],dress:1,flush:1});let P0=B0,B;
 for(let k=1;k<4;k++){B=blk(-85.5+k*.3,-67.6-k*.25,6.9-k*.1,lev[k-1],lev[k],sup,.05,.2,.05,[1.2,.4]);roof(B,deck,.08,.15);const b=B;SD.forEach(s=>{const f=s>0?'S':'P';row(b,f,-83,-70,8,lev[k-1]+1.3,.62,.7,gl,.14);door(b,f,-84.2,lev[k-1]+.1)});row(b,'F',-5.2,5.2,7,lev[k-1]+1.3,.7,.7,gl,.14);row(b,'A',-4.6,4.6,5,lev[k-1]+1.3,.7,.7,gl,.14);
  // open gallery round each level
  const y=lev[k-1];fuse(()=>{plate([[-86.8,-7.7],[-66.7,-7.7],[-66.7,7.7],[-86.8,7.7]],y-.02,y+.12,trim,root,0)});rail([[-86.7,y+.1,-7.6],[-66.8,y+.1,-7.6],[-66.8,y+.1,7.6],[-86.7,y+.1,7.6],[-86.7,y+.1,-7.6]],1,wire,1.9,.045);SD.forEach(s=>stair(-86.3,y+.1,-82.4,lev[k]+.05,s*7.2))}
 // wheelhouse with outward raked windows and wings out to both sides
 const W=blk(-82,-67.4,6.6,lev[3],lev[4],sup,.4,-.5,-.05,[2,.6]);strip(W,'F',-4.2,4.2,9,lev[3]+1.45,1.25,trim);cornerGlass(W,lev[3]+1.45,1.25);SD.forEach(s=>{const f=s>0?'S':'P';strip(W,f,-79,-70,8,lev[3]+1.45,1.25,trim);door(W,f,-80.6,lev[3]+.1);wing(-71.4,lev[3]+.1,6.4,s>0?10.4:11.6,s,4);light(-72,lev[3]+.25,s*9.8,s)});
 {const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]],y=lev[4];plate(P(-82,-66.2,7.2,2.4,.7),y-.02,y+.24,trim,root,0);plate(P(-81.8,-66.5,6.9,2.3,.7),y+.2,y+.3,deck,root,0);const q=P(-81.6,-66.6,6.8,2.3,.7).map(([a,b])=>[a,y+.28,b]);rail([...q,q[0]],1,wire,1.8,.04)}
 const YR=lev[4]+.28;deckDome(-69.4,YR,4.2,1.25);deckDome(-69.6,YR,-4.2,1.0);deckDome(-79.8,YR,4.6,1.0);bx(.9,.06,6.4,tm,-67.6,YR+.02,0);director(-68.6,YR,0,0,1.3);SD.forEach(s=>{whip(-81,YR,s*6,9,-.8,s*1.4);kamand(-86.4,lev[0]+.1,s*5.4,PI-s*.5,.0001+.9)});
 irMast(-75.4,YR,13.6,{a:1.9,b:.9,n:6,r:.13,plats:[[.36,2.7,2.6],[.68,2.1,2.1]],yards:[[.52,7],[.86,5]],bars:[[.38,3.6,1],[.7,2.8,1]],radar:2,whip:5});
 // funnel
 const F=irFunnel(-100,-91.6,3.9,D,D+15,{n:3,r:.75});SD.forEach(s=>louv(F,s>0?'S':'P',-95.8,D+9.6,4,1.6));fuse(()=>{plate([[-101.6,-6.2],[-88,-6.2],[-88,6.2],[-101.6,6.2]],D-.02,D+2.6,sup,root,0);plate([[-101.4,-6],[-88.2,-6],[-88.2,6],[-101.4,6]],D+2.55,D+2.7,deck,root,0);SD.forEach(s=>{for(const x of[-99.4,-93,-90])bx(1,1.9,.14,trim,x,D+.1,s*6.22);bx(2.4,1.3,.14,dkg,-96.2,D+.7,s*6.22)})});rail([[-88.2,D+2.7,-6],[-101.4,D+2.7,-6],[-101.4,D+2.7,6],[-88.2,D+2.7,6]],1,wire,1.8,.04);SD.forEach(s=>{vent(-90.6,D+2.7,s*4.8,1.3);vent(-100.4,D+2.7,s*4.9,1.2)});
 aerial([-75.4,YR+12.6,0],[-96,D+15,0])});
// anti-ship missiles aft of the funnel, firing to starboard; boxes, crates and whips
noor(-110,D,1,6,{L:7,r:.55,a:.3,z:11.4,rows:1,h:1.4});
for(const[x,s]of[[50,1],[12,1],[-22,1],[-56,-1],[-6,-1],[48,-1]])whip(x,D-1.55,s*(edge2(x,s)+.75),8,0,s*1);
fuse(()=>{for(let i=0;i<30;i++){const s=i%2?1:-1,x=-114+i*6,z=s*(edge2(x,s)-1.6-R()*1.4);bx(.8+R()*.7,.12,.8+R()*.6,i%3?trim:dkg,x,D-.01,z)}});
// ---- stern: mooring deck openings, stern door, quarter ports
fuse(()=>{const x=-116.7;for(const z of[-11,-6.6,6.6,11]){bx(.3,2.2,3.2,trim,x,17,z);bx(.4,1.8,2.8,hole,x-.04,17.2,z)}bx(.3,5.6,6.4,trim,x,13.4,0);bx(.4,5.2,6,hullM,x-.04,13.6,0);for(let i=0;i<9;i++)bx(.5,.09,5.8,trim,x-.04,14+i*.52,0);for(const z of[-14,-9,-4,4,9,14])bar([x+.4,HT-3.4,z],[XS+.8,HT,z],.2,sup)});
} });
