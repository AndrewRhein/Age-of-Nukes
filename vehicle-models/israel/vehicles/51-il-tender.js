// Repair ship in the look of the Sa'ar 6 (invented). 1 unit = 1 m: 130 m long, 19.6 m beam, 5.6 m draft.
// Bridge and panel mast forward, open work deck with a heavy crane, spare parts and a launch on the slip, tall workshop hall with roller doors, funnels, helicopter deck over the stern.
registerVehicle({ id:'il-tender', nation:'Israel', name:'Repair ship', role:'Repairs damaged ships at sea with a heavy crane and workshops', naval:true, draft:5.6,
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
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};let q=0;[...str].forEach(c=>{const o=c=='1'?-.41*h:0;[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+q+o,r[1]+q+o,r[2],r[3])});q+=h*(c=='1'?.4:.8)})};
const hullNum=F((str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out)));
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
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// Israeli navy: neutral light grey hull and houses, dark grey weather decks, black boot-topping (paints of navies/33-il-saar6)
const hullM=paint(0x7f847d),sup=paint(0x858a83),deck=paint(0x424947),fd=paint(0x373d3d),low=paint(0x55302a),trim=paint(0x6f746e),dkg=paint(0x3e4543),lid=paint(0x60665f),can=paint(0x878c84),
 white=M(0xb4b6ae),blk0=M(0x1d2121),wire=M(0x747a74),seam=M(0x6f746e),gl=mats.glass,arr=M(0x4d5757),arr2=M(0x5a6564),dome=M(0xb4b6ae,{flatShading:false}),steel=mats.steel,tubeM=M(0x5a5d59),bul=paint(0x7f847d,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// complete hull: plating, boot topping, team line, scuttles, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 if(o.bulb){const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  const W=o.nh*(o.num.length*.8-.2);hullNum(o.num,sd>0?o.nx:o.nx+W,o.ny,o.nh,blk0,sd,.12);hullNum(o.num,sd>0?o.nx+(o.ns||.35):o.nx+W-(o.ns||.35),o.ny+(o.ns||.35)*.86,o.nh,white,sd,.2);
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
 o.nojack||cy(.06,.09,3.6,wire,H.xb(H.yd(1))-2.2,dk(BX+8)-.1,0,root,5);
 if(o.fz)fuse(()=>range(o.fz[0],o.fz[1],4.6,x=>bx(.07,.05,zAt(x,dk(x))*1.8,seam,x,dk(x),0)));
 // transom
 const y=H.yd(0),tw=half(0,y);bx(.2,o.tb,tw*1.7,tm,SX-.02,y-1.15-o.tb,0);
};
// ---- deck gear
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}};
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
// dish or drum directors: gunfire control and close-in
const tilt=(x,y,z,ry,k=1)=>{cy(.45*k,.6*k,.9*k,sup,x,y-.05,z,root,12);const g=N(group(x,y+1.4*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.8,.22,1.2,trim,-.1,-.62,0,g);tube(.62,.68,.9,sup,-.55,0,0,g,16);const b=ball(.63,dome,.35,0,0,g);b.scale.x=.5;SD.forEach(s=>bx(.45,.9,.14,trim,-.1,-.5,s*.7,g));tube(.2,.2,.7,dome,-.2,.75,0,g,10)},g)};
// row of bell-shaped emission sensors on a mast flank
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,cr,y0,nk)=>{const FY=y0+.14,w0=zAt(x0+.3,y0),w1=zAt(x1,y0),e=x1-x0;fuse(()=>{SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,y0),o=bx(2.3,.06,1.1*nk,dkg,x,y0-.2,s*(e+.42*nk));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,y0-.35,s*(zAt(x+u,y0)-.1)],[x+u,y0+.04,s*(e+nk)],.05,wire,root,4);bar([x-1.2,y0+.04,s*(e+nk)],[x+1.2,y0+.04,s*(e+nk)],.05,wire,root,4)}));range(-w0+1,w0-1,2.4,z=>{const o=bx(1.1*nk,.06,2.2,dkg,x0-.42*nk,y0-.2,z);o.rotation.z=-.2;bar([x0-.95*nk,y0-.02,z-1.1],[x0-.95*nk,y0-.02,z+1.1],.05,wire,root,4)})});
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],y0-.02,FY,fd,root,0);ring(cr-.42,cr,tm,cx,FY+.13,0,root,48);ring(cr*.62,cr*.62+.34,white,cx,FY+.12,0,root,48);
 fuse(()=>{const z=Math.min(w0,w1)-1;SD.forEach(s=>{bx(e-1.4,.1,.2,white,(x0+x1)/2,FY-.02,s*z);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.12,.15,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.18,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});bx(e-1.4,.1,.18,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+cr+.7])bx(.22,.1,z*2,white,x,FY-.02,0);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)bx(.26,.05,.26,steel,x,FY-.01,z*w0*.27+.3)});});return FY};
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const lay=(b,m=deck,ins=.25)=>plate(b.o(1,ins),b.y1-.02,b.y1+.1,m,root,0);
const redge=(b,x0,x1,st=4)=>SD.forEach(s=>{const P=[],y=b.y1+.05;range(x0,x1,st,x=>P.push([x,y,s*(b.Z(b.y1,x)-.18)]));rail(P,1,wire,2,.04)});
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);t.userData.part='T';
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const octo=(g,r,x,m,t)=>{const o=add(memo('oc'+r+t,()=>new T.CylinderGeometry(r,r,t,8)),m,x,0,0,g);o.rotation.set(0,PI/8,-PI/2,'ZYX');return o};
const cells=(x,y,nx,nz,p,o={})=>{const h=o.h||.4,lx=o.lx??.25,lz=o.lz??.2,gp=o.gap||99,g=group(x,y,0);g.rotation.z=o.tilt||0;const gx=Math.floor((nx-1)/gp)*.35,gz=Math.floor((nz-1)/gp)*.35,L=nx*p+gx,W=nz*p+gz,R=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]];
 fuse(()=>{frustum(R(L/2+.35+lx,W/2+.35+lz),R(L/2+.35,W/2+.35),-.6,h,sup,g);bx(L+.12,.08,W+.12,blk0,0,h-.02,0,g);
  const put=(i,n,q)=>(i-(n-1)/2)*p+Math.floor(i/gp)*.35-q/2;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const u=put(i,nx,gx),v=put(j,nz,gz),e=v<0?-1:1;bx(p*.88,.1,p*.88,lid,u,h+.05,v,g);bx(p*.7,.04,p*.7,trim,u,h+.14,v,g);bx(p*.5,.05,p*.1,lid,u,h+.17,v-e*p*.16,g);for(const d of[-.25,.25])bx(p*.14,.12,p*.12,steel,u+d*p,h+.08,v+e*p*.4,g)}
  const rim=(a,b,c,d)=>{bx(a,.16,b,sup,c,h-.02,d,g)};SD.forEach(s=>{rim(L+.55,.16,0,s*(W/2+.2));rim(.16,W+.55,s*(L/2+.2),0)});
  if(gp<99){for(let k=gp;k<nx;k+=gp){const u=(put(k-1,nx,gx)+put(k,nx,gx))/2;bx(.26,.17,W+.1,trim,u,h,0,g)}for(let k=gp;k<nz;k+=gp){const v=(put(k-1,nz,gz)+put(k,nz,gz))/2;bx(L+.1,.17,.26,trim,0,h,v,g)}}
 },root);return{L:L+.7+lx*2,W:W+.7+lz*2,top:h}};
const domeCells=(x,y,s,n=5)=>fuse(()=>{const g=group(x,y,s*1.0),L=n*.62+.4;frustum([[-L/2-.15,-.85],[L/2+.15,-.85],[L/2+.15,.85],[-L/2-.15,.85]],[[-L/2,-.72],[L/2,-.72],[L/2,.72],[-L/2,.72]],-.05,.75,sup,g);bx(L-.2,.06,1.24,blk0,0,.73,0,g);
 for(let i=0;i<n;i++)SD.forEach(k=>{const u=(i-(n-1)/2)*.62;bx(.52,.08,.52,lid,u,.77,k*.3,g);bx(.36,.04,.36,trim,u,.84,k*.3,g);bx(.3,.07,.07,steel,u,.79,k*.58,g)});SD.forEach(k=>{bx(L*.7,.36,.07,trim,0,.2,k*.8,g);for(let i=0;i<4;i++)bx(L*.64,.04,.1,dkg,0,.26+i*.07,k*.8,g)})},root);
const typhoon=(x,y,z,ry=0,o={})=>{const n=++tn,k=o.mini?.72:1;fuse(()=>{cy(.62*k,.72*k,.12,trim,x,y-.03,z,root,18);cy(.42*k,.55*k,.42*k,sup,x,y+.06,z,root,16);for(let i=0;i<10;i++){const a=i*PI/5;bx(.07*k,.06,.07*k,steel,x+.63*k*Math.cos(a),y+.07,z+.63*k*Math.sin(a))}});
 const t=N(group(x,y+.08+.42*k,z),'turret_'+n);t.rotation.y=ry;if(o.main)t.userData.part='T';
 fuse(()=>{cy(.5*k,.5*k,.12*k,dkg,0,-.02,0,t,18);frustum([[-.5*k,-.44*k],[.42*k,-.44*k],[.42*k,.44*k],[-.5*k,.44*k]],[[-.42*k,-.34*k],[.24*k,-.34*k],[.24*k,.34*k],[-.42*k,.34*k]],.08*k,.52*k,sup,t);
  SD.forEach(s=>{frustum([[-.3*k,s*.33*k-.05*k],[.28*k,s*.33*k-.05*k],[.28*k,s*.33*k+.05*k],[-.3*k,s*.33*k+.05*k]],[[-.14*k,s*.33*k-.05*k],[.14*k,s*.33*k-.05*k],[.14*k,s*.33*k+.05*k],[-.14*k,s*.33*k+.05*k]],.5*k,1.08*k,sup,t);const c=cy(.11*k,.11*k,.12*k,steel,0,0,0,t,10);c.rotation.x=PI/2;c.position.set(0,.92*k,s*.42*k)});
  // ammunition boxes on the left, feed chute, junction boxes, rear access panel
  bx(.72*k,.56*k,.34*k,can,-.12*k,.42*k,-.62*k,t);bx(.76*k,.05*k,.38*k,trim,-.12*k,.97*k,-.62*k,t);bx(.5*k,.3*k,.02,trim,-.12*k,.55*k,-.8*k,t);bar([.02*k,.9*k,-.5*k],[.08*k,1.02*k,-.12*k],.06*k,dkg,t,6);bx(.06,.28*k,.4*k,trim,-.5*k,.15*k,0,t);bx(.24*k,.2*k,.14*k,trim,-.3*k,.52*k,.4*k,t);
  bar([-.4*k,.2*k,.44*k],[-.1*k,.62*k,.44*k],.025*k,dkg,t)},t);
 if(!o.mini||o.main)bx(.5*k,.03,.34*k,tm,-.12*k,1.02*k,-.62*k,t);
 const b=N(group(0,.92*k,0,t),'barrel_'+n);if(o.main)b.userData.part='GN';
 fuse(()=>{bx(1.05*k,.24*k,.26*k,dkg,-.12*k,-.12*k,0,b);bx(.6*k,.12*k,.36*k,trim,.02,-.2*k,0,b);bx(.34*k,.16*k,.2*k,trim,-.74*k,-.08*k,0,b);
  if(o.mini){tube(.035,.032,.45,dkg,.28,.02,0,b,8);tube(.022,.02,.55,dkg,.7,.02,0,b,8);tube(.034,.034,.12,dkg,1.22,.02,0,b,8);bx(.5,.18,.3,sup,-.05,.08,0,b)}
  else{tube(.085,.07,.5,trim,.4,0,0,b,12);tube(.05,.036,1.5,dkg,.88,0,0,b,10);tube(.058,.058,.26,dkg,2.32,0,0,b,10);for(let i=0;i<3;i++)tube(.064,.064,.025,trim,2.35+i*.08,0,0,b,10);tube(.03,.03,.02,blk0,2.575,0,0,b,8);tube(.032,.032,.8,steel,.36,-.13,0,b,8);bx(.62,.2,.32,sup,-.1,.12,0,b);bx(.4,.03,.2,trim,-.1,.32,0,b)}
  // stabilised sight on the right arm
  bx(.2*k,.1*k,.3*k,trim,0,-.05*k,.5*k,b);bx(.36*k,.42*k,.32*k,sup,.02*k,-.2*k,.68*k,b);bx(.04,.16*k,.14*k,gl,.2*k,.0,.62*k,b);bx(.04,.1*k,.1*k,gl,.2*k,-.14*k,.75*k,b);bx(.4*k,.03,.36*k,trim,.04*k,.22*k,.68*k,b)},b);return t};
const satdome=(x,y,z,r,h)=>{fuse(()=>{cy(r*.7,r*.86,h,sup,x,y-.05,z,root,16);cy(r*.92,r*.78,.18,trim,x,y+h-.1,z,root,16);bx(r*.5,h*.6,.08,trim,x,y+h*.12,z+r*.78)});ball(r,dome,x,y+h+r*.66,z)};
const rwsMast=(x,y,z,k=1)=>{fuse(()=>{cy(.16*k,.24*k,.55*k,trim,x,y-.04,z,root,12);bx(.24*k,.6*k,.12*k,trim,x,y+.5*k,z+.36*k);bx(.24*k,.6*k,.12*k,trim,x,y+.5*k,z-.36*k);bx(.26*k,.12*k,.84*k,trim,x,y+.46*k,z)});const g=N(group(x,y+.92*k,z),'director_'+(++rn));fuse(()=>{ball(.32*k,sup,0,0,0,g);bx(.06*k,.2*k,.18*k,gl,.29*k,0,-.07*k,g);bx(.06*k,.12*k,.12*k,gl,.29*k,-.14*k,.12*k,g)},g)};
const panelMast=(x,y,o)=>{const{w0,w1,h,r}=o,c=o.c??w0*.16,at=o.at??.42,g=group(x,y,0);g.rotation.y=PI/4;const O=(w,k)=>[[-w,-w+k],[-w+k,-w],[w-k,-w],[w,-w+k],[w,w-k],[w-k,w],[-w+k,w],[-w,w-k]],an=Math.atan((w0-w1)/h),wa=t=>lerp(w0,w1,t);
 frustum(O(w0+.25,c+.1),O(w0+.12,c+.06),-.1,.55,sup,g);frustum(O(w0,c),O(w1,c*w1/w0),0,h,sup,g);
 for(let i=0;i<4;i++){const q=group(0,0,0,g);q.rotation.y=i*PI/2;const f=group(wa(at),h*at,0,q);f.rotation.z=an;
  octo(f,r*1.14,.03,trim,.14);octo(f,r*1.02,.08,arr,.16);const n=5,p=r*1.72/n;fuse(()=>{for(let a=0;a<n;a++)for(let b=0;b<n;b++){const u=(a-2)*p,v=(b-2)*p;if(Math.abs(a-2)+Math.abs(b-2)<4)bx(.05,p*.86,p*.86,arr2,.17,u-p*.43,v,f)}
   for(let k=0;k<16;k++){const a=k*PI/8;bx(.08,.09,.09,steel,.1,Math.sin(a)*r*1.05-.045,Math.cos(a)*r*1.05,f)}
   bx(.1,.1,r*2.1,trim,.02,-r*1.45,0,f);for(let k=0;k<4;k++)bx(.1,.07,r*.9,dkg,.02,-r*1.45-.3-k*.17,-r*.35,f);bx(.12,.62,.5,trim,.01,-r*1.45-.85,r*.55,f);bx(.14,.5,.38,dkg,.02,-r*1.45-.79,r*.55,f);
   const H1=h*(1-at);for(let k=0;k<Math.floor((H1-r*1.3)/.34);k++)bx(.12,.045,.42,wire,.03,r*1.3+k*.34,-wa(.9)*.5,f);
  });if(o.stripe)bx(.07,.11,w1*1.5,tm,.02,(h*(1-at))/Math.cos(an)*.72,0,f);
  // sensor boxes under the crown
  const e=group(wa(.93),h*.93,0,q);e.rotation.z=an;fuse(()=>{SD.forEach(s=>{bx(.34,.5,.5,trim,.1,-.3,s*w1*.5,e);bx(.1,.34,.34,arr,.28,-.22,s*w1*.5,e)})})}
 const W=w1*1.28;frustum(O(w1,c*w1/w0),O(W,c*.7),h-.02,h+.35,trim,g);frustum(O(W,c*.7),O(W,c*.7),h+.35,h+.45,dkg,g);const P=O(W-.08,c*.7).map(([a,b])=>{const v=V(a,0,b).applyAxisAngle(V(0,1,0),PI/4);return[x+v.x,y+h+.45,v.z]});rail([...P,P[0]],1,wire,1.1,.03);return{top:y+h+.45,w:W}};
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const topMast=(x,y,o)=>{const{r,h,arms}=o;fuse(()=>{const O=(a,b)=>[[-a,-a+b],[-a+b,-a],[a-b,-a],[a,-a+b],[a,a-b],[a-b,a],[-a+b,a],[-a,a-b]].map(([p,q])=>[x+p,q]);frustum(O(r,r*.5),O(r*.72,r*.36),y-.05,y+h*.36,sup);
  for(let i=0;i<8;i++){const a=i*PI/4+PI/8,q=group(x+Math.cos(a)*r*.86,y+h*.16,Math.sin(a)*r*.86);q.rotation.y=-a;bx(.24,.62,.44,trim,0,-.3,0,q);bx(.12,.46,.32,arr,.1,-.22,0,q)}
  cy(r*.95,r*.72,.14,trim,x,y+h*.36,0,root,16);cy(r*.46,r*.52,.6,dome,x,y+h*.36+.1,0,root,14);cy(.13,.22,h*.62,trim,x,y+h*.38,0,root,10);cy(.05,.08,h*.2,steel,x,y+h*.98,0,root,8);cy(.26,.26,.42,dome,x,y+h*.86,0,root,12);
  arms.forEach(([f,L])=>SD.forEach(s=>{const Y=y+h*f;bar([x,Y,0],[x,Y+L*.1,s*L],.08,trim);for(const[k,b]of[[.45,.3],[.72,.24],[.98,.2]]){const q=Y+L*.1*k;bx(b,b*1.2,b,trim,x,q-b*1.15,s*L*k);cy(.03,.03,.9,dkg,x,q,s*L*k,root,5)}bar([x,Y-L*.35,0],[x,Y+L*.05,s*L*.55],.045,trim)}));
  for(const u of[.5,.62])bx(.16,.2,.16,mats.lamp,x+.26,y+h*u,0);for(const u of[.5,.62])bx(.4,.05,.1,trim,x+.12,y+h*u-.04,0)})};
const decoys=(x,y,z,ry)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.55,.65,.3,sup,0,-.05,0,g,14);bx(1,.16,1.3,trim,0,.24,0,g);SD.forEach(s=>bx(.5,.75,.1,trim,0,.35,s*.68,g));const q=group(0,.75,0,g);q.rotation.z=.5;bx(.95,.78,1.18,sup,0,-.36,0,q);bx(.05,.7,1.08,blk0,.48,-.32,0,q);for(let i=0;i<4;i++)for(let j=0;j<6;j++)tube(.07,.07,.1,dkg,.46,-.22+i*.17,(j-2.5)*.17,q,8);bx(.05,.5,.8,trim,-.49,-.24,0,q)},root);
const rhib=(x,y,z,ry=0,L=7)=>fuse(()=>{const g=group(x,y,z),k=L/7;g.rotation.y=ry;g.scale.set(k,k,k);for(const u of[-1.7,1.5])bx(.16,.52,1.5,trim,u,-.05,0,g);loft([[-3.2,.42,1.05,.8],[0,.36,1.05,.82],[2.2,.46,1.15,.55],[3.2,.85,1.25,.12]],can,g,.3);
 SD.forEach(s=>{bar([-3.3,1.05,s*.93],[1.7,1.08,s*.93],.25,tubeM,g,10);bar([1.7,1.08,s*.93],[2.75,1.18,s*.52],.24,tubeM,g,10);bar([2.75,1.18,s*.52],[3.35,1.3,s*.1],.23,tubeM,g,10);for(let i=0;i<5;i++)tube(.262,.262,.06,trim,-2.8+i*1,1.06,s*.93,g,10);bar([-2.7,1.33,s*.93],[1.4,1.36,s*.93],.02,wire,g,4);bar([-2.5,1,s*.66],[-2.5,2.5,s*.56],.035,wire,g);bx(.42,.9,.38,blk0,-3.3,.85,s*.36,g);bx(.3,.16,.3,trim,-3.3,1.74,s*.36,g)});
 bx(4.6,.05,1.4,dkg,-.6,1,0,g);bar([-2.5,2.5,-.56],[-2.5,2.5,.56],.035,wire,g);bx(.2,.1,.5,trim,-2.5,2.52,0,g);bx(.7,.8,.8,can,.45,1.03,0,g);const w=bx(.05,.42,.78,gl,.72,1.8,0,g);w.rotation.z=.35;for(const u of[-.35,-1.05,-1.75]){bx(.5,.42,.5,trim,u,1.03,0,g);bx(.52,.1,.52,blk0,u,1.44,0,g);bx(.08,.42,.46,blk0,u-.24,1.48,0,g)}},root);
const boatDavit=(x,y,z,s,L=7)=>fuse(()=>{const i=z-s*1.9;for(const u of[-.22,.22])bar([x+u*L,y-.05,i],[x+u*L,y+3,i],.13,sup,root,8);bar([x-.22*L,y+2.95,i],[x+.22*L,y+2.95,i],.1,sup,root,6);for(const u of[-.22,.22]){bar([x+u*L,y+2.9,i],[x+u*L,y+3.45,z],.1,sup,root,6);bar([x+u*L,y+1.9,i],[x+u*L,y+3.2,z-s*.9],.055,steel);bar([x+u*L,y+3.45,z],[x+u*L,y+1.3,z],.022,dkg,root,4);bx(.22,.28,.22,dkg,x+u*L,y+3.05,z)}bx(.7,.5,.5,trim,x,y-.03,i);const o=cy(.2,.2,.6,steel,x,0,0,root,12);o.rotation.z=PI/2;o.position.set(x,y+.6,i)});
const seahawk=(x,y,z,ry=0,fold=0)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x7d8485),hs=paint(0x5f6768),tu=M(0x3d4344);
 // [x, bottom, top, half width]
 fuse(()=>{loft([[-9.05,1.75,2.35,.2],[-7,1.5,2.42,.34],[-5,1.18,2.5,.52],[-3.7,.82,2.62,.86],[-2.7,.58,2.68,1.12],[1.9,.52,2.68,1.14],[2.9,.52,2.5,1.12],[3.7,.58,2,.98],[4.4,.7,1.6,.72],[4.85,.9,1.35,.34]],hb,h,.26);
  loft([[-3.8,2.4,2.72,.34],[-2.4,2.5,3.28,.82],[-1.2,2.55,3.48,1.02],[1.1,2.55,3.46,1.02],[2.1,2.55,3.2,.8],[2.7,2.45,2.72,.5]],hb,h,.32);
  loft([[2.35,1.72,2.56,1.09],[3.1,1.6,2.42,1.07],[3.85,1.45,1.95,.93]],gl,h,.22);bar([3.02,2.44,0],[4.02,1.72,0],.05,hb,h,4);SD.forEach(s=>{bar([3.1,2.42,s*.6],[3.85,1.95,s*.62],.05,hb,h,4);bar([2.62,1.62,s*1.1],[2.62,2.5,s*.86],.05,hb,h,4)});
  // fin leaning back, stabilator, tail wheel pair moved well forward as on the naval type
  loft([[-9.1,1.72,2.3,.17],[-8.6,1.72,2.35,.2]],hb,h,.2);frustum([[-9.35,-.15],[-7.9,-.15],[-7.9,.15],[-9.35,.15]],[[-10.5,-.09],[-9.6,-.09],[-9.6,.09],[-10.5,.09]],1.95,4.35,hb,h);bx(1,.09,4.2,hb,-9.35,1.92,0,h);bx(.2,.05,4.1,hs,-9.78,1.94,0,h);
  SD.forEach(s=>{loft([[-2.7,2.7,3.2,.28],[-1.6,2.62,3.34,.37],[.6,2.62,3.34,.38],[1.1,2.7,3.28,.3]],hs,group(0,0,s*.86,h),.3);tube(.24,.27,.2,blk0,1.02,2.98,s*.86,h,12);tube(.27,.2,.55,dkg,-3.2,2.98,s*1.0,h,12);
   bx(1.75,1.55,.06,hs,-.2,.78,s*1.14,h);bx(.62,.55,.07,gl,.25,1.62,s*1.15,h);bx(.62,.55,.07,gl,-.62,1.62,s*1.15,h);bx(.95,.9,.05,hs,1.95,.92,s*1.13,h);bx(.7,.5,.07,gl,2.0,1.72,s*1.1,h);
   bar([1.75,.95,s*1.08],[1.75,.36,s*1.36],.09,dkg,h,8);bar([.9,1,s*1.1],[1.7,.42,s*1.34],.06,dkg,h,6);{const o=cy(.36,.36,.24,blk0,1.75,0,s*1.42,h,16);o.rotation.x=PI/2;o.position.y=.36;const q=cy(.17,.17,.26,steel,1.75,0,s*1.42,h,10);q.rotation.x=PI/2;q.position.y=.36}
   {const o=cy(.24,.24,.14,blk0,-4.3,0,s*.16,h,14);o.rotation.x=PI/2;o.position.y=.24}bx(.7,.12,.7,hs,-1.55,1.12,s*1.42,h);tube(.2,.2,2.4,can,-2.75,.92,s*1.72,h,12);tube(.2,.05,.3,can,-.35,.92,s*1.72,h,12);tube(.05,.2,.3,can,-3.05,.92,s*1.72,h,12);bx(1.1,.2,.05,tm,-6.2,1.95,s*.42,h);bx(.36,.3,.3,trim,4.35,1.0,s*.62,h)});
  bar([-4.3,1.2,0],[-4.3,.24,0],.08,dkg,h,8);cy(.75,.66,.24,hs,2.6,.3,0,h,18);ball(.24,blk0,4.72,.82,0,h);bx(1.2,.05,.34,tm,-6.2,2.46,0,h);for(let i=0;i<5;i++)for(let j=0;j<4;j++)bx(.13,.13,.05,dkg,-2.35+i*.2,.85+j*.22,-1.17,h);cy(.03,.04,.5,dkg,-5.4,2.45,0,h,5);bar([-4.8,2.62,.25],[-8.2,2.5,.2],.015,wire,h,4)},h);
 const r=N(group(0,3.42,0,h),'rotor_1');fuse(()=>{cy(.15,.24,.5,dkg,0,-.05,0,r,10);cy(.3,.38,.18,dkg,0,.34,0,r,12);cy(.18,.26,.14,trim,0,.52,0,r,10);for(let i=0;i<4;i++){const b=group(0,.42,0,r);b.rotation.y=fold?PI+(i-1.5)*.15:i*PI/2+PI/4;b.rotation.z=-.02;bx(.9,.12,.18,dkg,.6,-.06,0,b);bx(6.2,.06,.5,tu,4.1,-.06,0,b);const e=bx(1.05,.055,.42,tu,7.6,-.055,-.1,b);e.rotation.y=.28}},r);
 const t=N(group(-10.0,4.1,.18,h),'rotor_2');t.rotation.x=.3;fuse(()=>{const o=cy(.13,.13,.36,dkg,0,0,0,t,10);o.rotation.x=PI/2;o.position.set(0,0,.05);for(let i=0;i<4;i++){const q=group(0,0,.18,t);q.rotation.z=i*PI/2+.5;bx(.24,1.6,.05,tu,0,.08,0,q)}},t);return h};
// ---- service-ship gear: deck crane, freight box, spare propeller, workshop paints
const buff=paint(0x73746a);
const yel=paint(0x86774a);
const oliv=paint(0x5b604e);
const rustB=paint(0x5a473f);
const brz=M(0x4d4331);
const tk=paint(0x54483a);
const kcrane=(x,y,z,h,ry,L,el,k=1)=>{const g=N(group(x,y,z),'crane');fuse(()=>{cy(1.15*k,1.45*k,h,sup,0,-.05,0,g,18);cy(1.55*k,1.55*k,.3,trim,0,h-.4,0,g,18);cy(1.9*k,2*k,.35,trim,0,-.05,0,g,18);for(let i=0;i<Math.floor(h/.45);i++)bx(.05,.05,.5,wire,-1.46*k,.3+i*.45,0,g);if(k>1.2){const P=[];for(let i=0;i<=12;i++){const a=i*PI/6;P.push([2.7*k*Math.cos(a),h-.9,2.7*k*Math.sin(a)])}cy(2.75*k,2.75*k,.16,trim,0,h-1.05,0,g,20);for(let i=0;i<12;i++){for(const f of[.5,1])bar([P[i][0],P[i][1]+f,P[i][2]],[P[i+1][0],P[i+1][1]+f,P[i+1][2]],.035,wire,g,4);bar(P[i],[P[i][0],P[i][1]+1,P[i][2]],.035,wire,g,4)}}},g);
 const t=group(0,h,0,g);t.rotation.y=ry;fuse(()=>{cy(1.4*k,1.4*k,.4,dkg,0,-.1,0,t,18);bx(2.8*k,2.1*k,2.2*k,sup,-.5*k,.25,0,t);bx(2.9*k,.12,2.3*k,trim,-.5*k,.25+2.1*k,0,t);bx(1.5*k,1.8*k,1.05*k,sup,.6*k,.4,1.5*k,t);bx(.1,.95*k,.85*k,gl,1.36*k,1.05*k,1.5*k,t);bx(1.1*k,.95*k,.08,gl,.62*k,1.05*k,2.04*k,t);bx(1.6*k,1.5*k,1.9*k,trim,-2.5*k,.4,0,t);for(let i=0;i<4;i++)bx(1.3*k,.06,1.94*k,dkg,-2.5*k,.7+i*.3*k,0,t);const w=cy(.45*k,.45*k,1.5*k,dkg,-1.4*k,0,0,t,14);w.rotation.x=PI/2;w.position.y=2.75*k;
 const b=group(.6*k,1.75*k,0,t);b.rotation.z=el;const J=(x,a)=>[[x,-a],[x,a]];frustum([[0,-.68*k],[L,-.34*k],[L,.34*k],[0,.68*k]],[[0,-.6*k],[L,-.3*k],[L,.3*k],[0,.6*k]],-.4*k,.55*k,buff,b);for(let i=1;i<9;i++)bx(.12,1.05*k,(1.36-i*.075)*k,trim,L*i/9,-.45*k,0,b);bx(1.2*k,1*k,.95*k,dkg,L,-.45*k,0,b);for(const s of SD)bar([.8*k,-1.4*k,s*.35*k],[L*.36,-.35*k,s*.35*k],.2*k,steel,b,8);bar([-1.8*k,2*k,0],[L*.97,.75*k,0],.05,dkg,b);bar([-1.8*k,2*k,.3],[L*.97,.75*k,.2],.05,dkg,b);for(const s of SD)bar([-1.8*k,2*k,0],[0,.3,s*.5*k],.15*k,trim,b,6);bar([1,.6*k,.55*k],[L*.9,.62*k,.3*k],.03,wire,b,4);
 const hx=Math.cos(el)*L+.7*k,hy=Math.sin(el)*L+1.8*k,D=Math.min(hy+h*.55,7*k);for(const s of SD)bar([hx,hy-.3,s*.22*k],[hx,hy-D,s*.12*k],.04,dkg,t);bx(.7*k,.95*k,.55*k,yel,hx,hy-D-.9*k,0,t);bar([hx,hy-D-.9*k,0],[hx,hy-D-1.5*k,0],.1*k,dkg,t);const q=group(L*.62,0,0,b);bx(.5,.3,.4,mats.lamp,0,-.75*k,0,q)},t)};
const cont=(x,y,z,m,L=6.06)=>fuse(()=>{bx(L,2.5,2.4,m,x,y,z);for(let i=0;i<=Math.round(L/.55);i++)SD.forEach(s=>bx(.16,2.2,.08,m,x-L/2+.2+i*(L-.4)/Math.round(L/.55),y+.15,z+s*1.22));SD.forEach(s=>{[0,2.38].forEach(h=>bx(L+.06,.14,.14,trim,x,y+h,z+s*1.18));SD.forEach(k=>bx(.16,2.56,.16,trim,x+k*(L/2-.05),y,z+s*1.16))});bx(.06,2.1,2,trim,x+L/2+.02,y+.2,z);for(const q of[-.5,.5])bx(.1,2,.06,wire,x+L/2+.05,y+.25,z+q)});
const prop=(x,y,z,r,m=brz)=>fuse(()=>{bx(r*1.7,.3,r*1.7,tk,x,y-.03,z);cy(r*.2,r*.27,r*.5,m,x,y+.25,z,root,14);cy(r*.09,r*.14,r*.2,m,x,y+.25+r*.48,z,root,10);for(let i=0;i<5;i++){const q=group(x,y+.4+r*.12,z);q.rotation.y=i*PI*2/5;const b=group(0,0,0,q);b.rotation.x=.42;const P=[[r*.12,-r*.14],[r*.55,-r*.36],[r*.96,-r*.2],[r,r*.06],[r*.7,r*.3],[r*.12,r*.14]];frustum(P,P,0,.07,m,b)}});
const drumR=(x,y,z,r,w,m=blk0)=>fuse(()=>{for(const d of[-w/2,w/2]){const o=cy(r,r,.08,tk,x,0,z+d,root,16);o.rotation.x=PI/2;o.position.y=y+r}const o=cy(r*.66,r*.66,w-.1,m,x,0,z,root,14);o.rotation.x=PI/2;o.position.y=y+r});
const WL=5.6,DY=11.2,H={draft:WL,xs:y=>-64.8+Math.max(0,WL-y)*1.05,xb:y=>y>WL?57.6+(y-WL)*.92:57.6-(WL-y)*.45,yd:s=>DY+(s>.68?2.5*Math.pow((s-.68)/.32,1.6):0),
 bw:s=>9.3*(s<.3?lerp(.82,1,Math.sin(s/.3*PI/2)):s<.52?1:1-Math.pow((s-.52)/.48,2.1)),bd:s=>9.8*(s<.25?lerp(.95,1,Math.sin(s/.25*PI/2)):s<.58?1:1-Math.pow((s-.58)/.42,2.6)),yk:s=>s<.26?3.6*Math.pow((.26-s)/.26,1.4):0};
hull({num:'74',nx:44.6,ny:7.3,nh:2.5,ns:.26,bul:.95,bs:.9,bulb:[54.2,1.8,2.1],tb:.42,team:[[-64.4,56.4]],ports:[[-30,40,3.6,2.6]],moor:[[53.4,55.2],[-64,-62.2],[-60,-58.2]],anc:55,prop:[-53,2.1,4.2,1.95,-32],bk:[-24,24,1.3,.4],seam:7,
 bol:[55.6,49.6,2,-16.5,-62.6],ck:.85,cap:51.6,cz:1.5,brk:48.6,rail:[[44,56.4]],fz:[46,55]});
SD.forEach(s=>fuse(()=>{patch(-64.3,50,WL+2.8,WL+2.94,trim,s,.12,44);for(const x of[-50,-38,-26,30]){patch(x-1.4,x+1.4,6.7,8.1,trim,s,.08);for(let i=0;i<6;i++)patch(x-1.25,x+1.25,6.8+i*.21,6.91+i*.21,dkg,s,.13)}
 for(const[x,w]of[[-6,4.6],[12,3.4]]){patch(x-.14,x+w+.14,7,10.4,seam,s,.09);patch(x,x+w,7.12,10.28,trim,s,.14);patch(x+w/2-.05,x+w/2+.05,7.12,10.28,seam,s,.18)}for(let x=-60;x<42;x+=8)patch(x,x+.8,9.1,9.5,x%16?gl:dkg,s,.09)}));
const wins=F((b,f,u0,u1,st,y,w=.7,h=.7)=>range(u0,u1,st,u=>{hang(b,f,u,y-.07,w+.14,h+.14,trim,.1);hang(b,f,u,y,w,h,gl,.15)}));
// ---- foredeck
typhoon(46.4,dk(46.4),0,0);SD.forEach(s=>{hatch(53.6,dk(53.6),s*.9,.7);vent(47.4,dk(47.4),s*3.6,.9);locker(44.6,dk(44.6),s*5,1.4);buoy(45.6,dk(45.6),s*6.3,s);reel(49.9,dk(49.9),s*2.4)});
clutter(43.6,47,-5,5,x=>dk(x),5,[[46.4,0,1.8],[47.4,3.6,1],[47.4,-3.6,1],[44.6,5,1],[44.6,-5,1]]);
// ---- forward block carried up from the hull side, raked bridge on top
const Y1=14.6,A=flush(19.5,42.4,DY-.1,Y1,.55,.3,1.5,2.4);lay(A);redge(A,20.4,37.4);walls(A,20,38,{doors:[21.4,36.6],flush:1,dress:0,belt:2.5});
SD.forEach(s=>{const f=s>0?'S':'P';wins(A,f,24.6,33.6,1.8,12.9);louv(A,f,35-.2,12.3,1.2,1.3);dress(A,20.4,37,DY+.2,1.7);fuse(()=>{for(let i=0;i<5;i++)hang(A,f,22+i*3.6,14.1,.28,.16,white,.34)})});door(A,'F',0,dk(42.2)+.05);[-3,3].forEach(z=>louv(A,'F',z,dk(42)+.5,1.8,1.1));
const Y2=17.6,Y3=21.4,B=blk(21,39.6,7.7,Y1,Y2,sup,.3,.9,.5,[2.6,.6]),C=blk(23.4,38.7,7.1,Y2,Y3,sup,.6,2.5,1.1,[3.2,.8]);roof(B,deck,.08,.2);roof(C,deck,.1,.22);
SD.forEach(s=>{const f=s>0?'S':'P';wins(B,f,25,34,1.8,15.7);door(B,f,22.6,Y1+.1);strip(C,f,28,33.6,6,19.2,1.1,trim);door(C,f,25.6,Y2+.1);louv(C,f,27-.1,18.0-.1,.01+1,.9);wing(32.4,Y2+.2,6.4,9.9,s,3);light(31.6,Y2+.35,s*8.9,s);dress(B,24,34,Y1+.1,.8);
 rail([[38.7,Y2+.05,0],[38.7,Y2+.05,s*4.5],[36.2,Y2+.05,s*7],[21.6,Y2+.05,s*7],[21.6,Y2+.05,0]],1,wire,1.7,.035);rail([[35.8,Y3+.08,0],[35.8,Y3+.08,s*2.7],[33.2,Y3+.08,s*5.6],[24.4,Y3+.08,s*5.6],[24.4,Y3+.08,0]],1,wire,1.6,.035);
 satdome(25.6,Y3+.08,s*4.4,1.05,.7);satdome(32.6,Y3+.08,s*4.2,.5,.45);whip(24.6,Y3+.08,s*3,7,-.8,s*1);decoys(22.2-.9,Y1+.08,s*8.4,-s*PI/2);rhib(28.6,Y1+.08,s*8.55,0,6);boatDavit(28.6,Y1+.08,s*8.55,s,6);for(let i=0;i<3;i++)raft(34.2+i*1.45-.2,Y1+.08,s*7.9-s*i*.25,white);
 fuse(()=>{for(let i=0;i<4;i++)hang(C,f,25+i*2.8,20.8,.28,.16,white,.34)})});
strip(C,'F',-3,3,5,19.2,1.1,trim);cornerGlass(C,19.2,1.1);wins(B,'F',-4.2,4.2,1.68,15.7);wins(B,'A',-5.6,5.6,1.86,15.7);wins(C,'A',-4,4,2,19);SD.forEach(d=>{door(A,'A',d*7,DY+.12);louv(A,'A',d*3.4,12.2,2.4,1.5)});
fuse(()=>{const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]];plate(P(23.9,36.7,6.3,3,.8),Y3-.36,Y3-.12,trim,root,0)});
bx(.8,.07,5.4,tm,34.6,Y3+.1,0);rwsMast(33.4,Y3+.1,0,1.4);bars(34.9,Y3+.1,-1.9,2.1,.4);clutter(25,33,-3.4,3.4,Y3+.1,7,[[28.6,0,3.8],[33.4,0,.9],[25.6,4.4,1.3],[25.6,-4.4,1.3]]);
const PM=panelMast(28.6,Y3,{w0:2.5,w1:1.4,h:8,r:1.45,at:.52,stripe:0});topMast(28.6,PM.top,{r:.9,h:7.4,arms:[[.46,3],[.66,2.2]]});
fuse(()=>{bx(1.7,.1,1.1,trim,31,Y3+2.3,0);SD.forEach(s=>bar([31.7,Y3+2.3,s*.4],[30.4,Y3+1.1,s*.4],.06,trim))});bars(31.3,Y3+2.36,0,1.8,-.4);
// ---- work deck: dark plating, hold covers, rails
const X0=-17.4,X1=19.4;
fuse(()=>{for(let i=0;i<17;i++)bx(.07,.05,18.4,seam,X0+1.3+i*2.2,DY,0);SD.forEach(s=>bx(X1-X0-1,.06,.16,white,(X0+X1)/2,DY,s*7.9))});
SD.forEach(s=>{rail(edge(X0,X1,4.2,.2,s),1.05,wire,2.1,.04);pipes(-16.6,18.6,DY+.02,s*8.5,.07);for(let i=0;i<3;i++)buoy(-10+i*11.6,DY,s*9.2,s);
 fuse(()=>{for(const x of[-12.6,9.4]){tube(.75,.75,3.6,blk0,x-1.8,DY+.85,s*7.2,root,14);for(const u of[-1.7,0,1.7])tube(.81,.81,.14,dkg,x+u-.07,DY+.85,s*7.2,root,14);bx(3.2,.24,1,trim,x,DY-.04,s*7.2)}})});
// slip with a damaged launch on the blocks: grey sides, dark red bottom, a plate missing at the bow
{const x=-7.5,z=-3.4,g=N(group(x,DY+1.1,z),'workboat');fuse(()=>{loft([[-6.6,.9,1.35,1.4],[-6,.32,1.4,1.65],[-1.8,.05,1.45,1.85],[2.6,0,1.5,1.75],[5,.3,1.6,1.1],[6.6,.95,1.7,.22]],low,g,.4);loft([[-6.62,1.3,2.15,1.55],[-1.8,1.35,2.2,1.95],[2.6,1.4,2.4,1.9],[5.2,1.5,2.65,1.28],[7.2,1.65,2.9,.14]],hullM,g,.12);loft([[-6.4,2.1,2.26,1.42],[-1.8,2.14,2.3,1.78],[2.6,2.33,2.5,1.74],[5.2,2.58,2.75,1.1]],deck,g,.2);
  frustum([[-2.4,-1.2],[1.9,-1.2],[1.9,1.2],[-2.4,1.2]],[[-2.2,-1.05],[1.4,-1.05],[1.4,1.05],[-2.2,1.05]],2.25,4.25,sup,g);bx(3.5,.1,2.4,trim,-.4,4.23,0,g);bx(.1,.7,1.9,gl,1.62,3.25,0,g).rotation.z=.25;SD.forEach(s=>{for(let i=0;i<3;i++)bx(.75,.6,.08,gl,-1.6+i*1.05,3.3,s*1.13,g)});bar([-1.4,4.25,0],[-1.4,6.1,0],.06,trim,g,6);bx(.16,.14,1.1,white,-1.3,5.4,0,g);bx(1.6,.5,1.4,trim,-4.2,2.2,0,g);bx(1.3,.1,1.1,lid,-4.2,2.68,0,g);bx(1.6,.8,.06,rustB,3.4,1.55,1.68,g).rotation.y=.18;bx(.8,1,.1,low,-6.7,.2,0,g);bar([-6.6,.5,0],[-4.8,.65,0],.1,steel,g,8);
  range(-6,4,2,u=>SD.forEach(s=>bar([u,2.2,s*1.66],[u,3,s*1.66],.03,wire,g,4)));SD.forEach(s=>bar([-6,3,s*1.66],[4,3.1,s*1.66],.03,wire,g,4))},g);
 fuse(()=>{bx(15,.24,4.6,trim,x,DY-.03,z);for(let i=0;i<7;i++){bx(.55,.85,1.3,tk,x-5.2+i*1.6,DY+.2,z);bx(.5,.16,1.05,dkg,x-5.2+i*1.6,DY+1,z)}for(let i=0;i<5;i++)SD.forEach(s=>{bar([x-5+i*2.4,DY+2.6,z+s*1.8],[x-5+i*2.4,DY+.2,z+s*3.1],.11,trim,root,6);bx(.5,.16,.6,dkg,x-5+i*2.4,DY,z+s*3.1)});
  // staging along the boat
  bx(8.5,.08,.8,tk,x+.4,DY+2.1,z+2.75);for(let i=0;i<4;i++)for(const d of[-.35,.35])bar([x-3.6+i*2.7,DY,z+2.75+d],[x-3.6+i*2.7,DY+3.1,z+2.75+d],.04,wire,root,4);bar([x-3.6,DY+3.1,z+3.1],[x+4.5,DY+3.1,z+3.1],.035,wire,root,4)})}
// heavy crane to starboard, second small one by the bridge block
kcrane(3.6,DY,4.6,8.4,PI+.2,27,.44,1.75);kcrane(16.2,DY,-6.4,5,PI-.5,12,.3,.85);
bx(1.5,.06,3.4,tm,-3.4,DY+.02,5.4);
// spare parts: propellers, freight boxes, shafting, plates, cable drums, gas bottles, welding sets
prop(-13.2,DY,3.3,1.9);prop(-9,DY,3.6,1.6);prop(-13.4,DY+.02,-8+.9,.95,steel);
cont(14.6,DY+.02,1.7,oliv);cont(14.6,DY+.02,4.3,can);cont(14.6,DY+2.58,3,rustB);cont(14.4,DY+.02,-1.3,can);cont(3.6,DY+.02,-6.3,oliv);
fuse(()=>{for(const x of[-4.9+7,6.6])bx(.24,1.3,2.2,trim,x,DY-.02,-1.2);for(let i=0;i<3;i++)tube(.22,.22,6.8,steel,1,DY+.45,-1.9+i*.65,root,12);for(let i=0;i<4;i++)tube(.14,.14,6.4,i%2?rustB:lid,1.2,DY+1.45,-1.95+i*.45,root,10);
 for(let i=0;i<5;i++){const o=bx(3.6,1.8,.07,i%2?rustB:lid,8.9,DY,2.6-i*.24);o.rotation.x=-.08}for(const x of[7.3,10.5])bx(.18,2,2,trim,x,DY-.02,2);
 for(let i=0;i<8;i++)cy(.15,.15,1.4,i%3?can:oliv,18.2+(i%2)*.4,DY,3.6-Math.floor(i/2)*.42-3,root,8);
 for(const[x,z]of[[-15.6,-7.2],[10.8,-7.4],[-6,7.4]]){bx(1.5,.9,.7,yel,x,DY+.04,z);bx(1,.26,.5,dkg,x,DY+.94,z)}});
drumR(-1.2,DY,8,.7,.8);drumR(12.2,DY,7.4,.6,.7);drumR(-15.6,DY,6.6,.8,.9);clutter(-16,18,-8,-7.6,DY,3,[[-13.4,-7.1,1.6],[-15.6,-7.2,1.4],[10.8,-7.4,1.4],[3.6,-6.3,4],[16.2,-6.4,2.4],[-12.6,-7.2,2.4],[9.4,-7.2,2.4]]);
// ---- workshop hall: hull-wide base, high hall with three roller doors on to the work deck
const Y4=20.2,W=flush(-41.6,-17.4,DY-.1,Y4,.95,.4,.35);lay(W);redge(W,-40.6,-18.4,3);walls(W,-41,-18,{doors:[-40.2,-19.4],flush:1,dress:0,belt:3.3});
SD.forEach(s=>{const f=s>0?'S':'P';wins(W,f,-37.6,-21.6,2,18.4);louv(W,f,-37.4,15.4,2.6,1.7);louv(W,f,-33.6,15.4,2.6,1.7);dress(W,-40,-24,DY+.25,2.4);
 fuse(()=>{hang(W,f,-25.2,DY+.3,5.6,4.4,seam,.1);hang(W,f,-25.2,DY+.4,5.3,4.1,trim,.18);for(let i=0;i<9;i++)hang(W,f,-25.2,DY+.6+i*.43,5.1,.07,dkg,.24);for(let i=0;i<6;i++)hang(W,f,-39.6+i*4,19.7,.3,.18,white,.38);for(let i=0;i<9;i++)hang(W,f,-39.4+i*1.6,14.5+.05,.9,.1,trim,.2)})});
fuse(()=>{const X=y=>W.F(y);for(const z of[-5.9,0,5.9]){bx(.36,6,4.9,trim,X(DY+3)+.04,DY,z);bx(.42,5.6,4.4,blk0,X(DY+3)+.05,DY+.05,z);bx(.56,2.6,4.4,can,X(DY+4)+.06,DY+3.05,z);for(let i=0;i<7;i++)bx(.62,.06,4.3,dkg,X(DY+4)+.06,DY+3.15+i*.36,z);bx(1.1,.14,5.1,trim,X(DY+6)+.5,DY+6.05,z);bx(.4,.22,.5,mats.lamp,X(DY+6)+.6,DY+5.85,z);bx(.7,1.1,1.5,oliv,X(DY)+.1,DY+.05,z-1.1);bx(.7,1.35,.8,yel,X(DY)+.1,DY+.05,z+1.2)}
 // overhead rail with a travelling hoist reaching out of the middle door
 bx(4.6,.36,.3,yel,X(DY+6)+2,DY+6.4,0);SD.forEach(s=>bar([X(DY+7.6),DY+8,s*.9],[X(DY+6)+4,DY+6.7,0],.09,trim));bx(.8,.5,.6,dkg,X(DY+6)+2.7,DY+5.9,0);bar([X(DY+6)+2.7,DY+5.9,0],[X(DY+6)+2.7,DY+4.2,0],.04,dkg);bx(.3,.4,.24,yel,X(DY+6)+2.7,DY+3.85,0)});
wins(W,'F',-7,7,2,18.4);SD.forEach(s=>{for(let i=0;i<2;i++)vent(-20-i*2.2,Y4+.08,s*6.8,1.1);});
// roof: skylight ridge, funnels side by side, sensors, Iron Dome cells, small gun
fuse(()=>{for(const x of[-22.6,-27.6]){frustum([[x-1.9,-3.4],[x+1.9,-3.4],[x+1.9,3.4],[x-1.9,3.4]],[[x-.5,-3.1],[x+.5,-3.1],[x+.5,3.1],[x-.5,3.1]],Y4+.02,Y4+1.1,trim);SD.forEach(k=>{for(let i=0;i<4;i++){const q=group(x+k*1.2,Y4+.58,(i-1.5)*1.55);q.rotation.z=-k*.65;bx(1.25,.06,1.25,gl,0,.02,0,q)}})}});
SD.forEach(s=>{const g=group(0,0,s*4.6),FN=blk(-38.8,-32.4,2.1,Y4,26.6,sup,1.3,1,.6,[.9,.9],g);['S','P'].forEach(f=>{louv(FN,f,-36,Y4+1.1,2.6,1.8);louv(FN,f,-35.6,Y4+3.6,2,1.1);hang(FN,f,-35.5,25.5,2.7,.34,tm,.1)});louv(FN,'F',0,Y4+1.2,2.2,2);const c=blk(-37.2,-33.7,1.35,26.55,27.7,blk0,.25,.25,.12,[.6,.6],g);fuse(()=>{for(const x of[-36.3,-34.7]){cy(.48,.52,.8,dkg,x,27.6,0,g,14);cy(.38,.38,.05,blk0,x,28.39,0,g,14)}},g);ladder(-39,Y4+.1,25.6,s*4.6);
 satdome(-40.2,Y4+.05,s*6.9,.9,.7);typhoon(-30.2,Y4+.05,s*6.6,-s*PI/2);whip(-41,Y4+.05,s*4.9,6,-.8,s*.9);light(-18.6,Y4+.08,s*6.6,s);light(-40.8,Y4+.08,s*2.2,-s);locker(-28.6,Y4+.08,s*4.9,1.3);buoy(-18.4,Y4+.08,s*4.4,s);for(let i=0;i<4;i++)raft(-26.6+i*1.5,Y4+.08,s*7.9,white)});
domeCells(-31.2,Y4+.05,0,5);bx(.9,.07,8,tm,-18.7,Y4+.1,0);rail([[-41,Y4+.08,-8.4],[-41,Y4+.08,8.4]],1,wire,1.6,.035);rail([[-18,Y4+.08,-8.4],[-18,Y4+.08,8.4]],1,wire,1.6,.035);
{const x=-36;const Q=blk(x-.9,x+.9,.95,Y4,24.4,sup,.35,.35,.35,[.35,.35]);door(Q,'F',0,Y4+.1);tilt(x,24.4,0,PI,.8)}
clutter(-40,-20,-2,2,Y4+.1,3,[[-36,0,1.8],[-31.2,0,3],[-27.6,0,3.8],[-22.6,0,3.8]]);
// hangar door, crew doors, flight control window
fuse(()=>{const y=DY+.1,X=W.A(14);bx(.34,5.6,6.4,trim,X+.04,y,0);bx(.4,5.4,6,lid,X-.02,y+.02,0);for(let k=0;k<11;k++)bx(.46,.06,5.9,dkg,X-.03,y+.35+k*.46,0);SD.forEach(d=>{door(W,'A',d*6.4,DY+.15);hang(W,'A',d*5,18.2,.5,.3,white,.4);hang(W,'A',d*7.4,15.6,1.4,1,trim,.12)});bx(.7,.95,2.6,sup,W.A(18)+.1,17.7,4.6);bx(.12,.6,2.3,gl,W.A(18)-.27,17.9,4.6)});
// ---- flight deck
const FY=fdeck(-64.4,-41.8,-53.6,5.4,DY,.28);seahawk(-52,FY,0,0);
fuse(()=>{const x=-64.9;bx(.18,2.4,4,trim,x,7.2,1.6);bx(.22,2.2,3.7,dkg,x-.03,7.3,1.6);for(let i=0;i<5;i++)bx(.26,.05,3.6,trim,x-.04,7.5+i*.42,1.6);SD.forEach(s=>{bx(.18,.7,1,trim,x,8.5,s*5.8);bx(.22,.5,.8,blk0,x-.02,8.6,s*5.8)})});
bar([-64.6,DY,0],[-65,DY+3,0],.05,wire,root,6);
} });
