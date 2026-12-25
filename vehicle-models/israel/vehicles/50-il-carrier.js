// Galil class carrier (invented): the Sa'ar 6 look on a 260 m aircraft carrier. 1 unit = 1 m: 260 m over the deck, 65 m wide, 9.4 m draft.
// Ski jump at the bow, angled landing deck with arrester wires, compact faceted island with a panel mast, two deck-edge lifts, ten F-35I and four Seahawks.
registerVehicle({ id:'il-carrier', nation:'Israel', name:'Galil class carrier', role:'Aircraft carrier with a ski jump, F-35I fighters and Seahawk helicopters', naval:true, draft:9.4,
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
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  const W=o.nh*(o.num.length*.8-.2);hullNum(o.num,sd>0?o.nx:o.nx+W,o.ny,o.nh,blk0,sd,.12);hullNum(o.num,sd>0?o.nx+.35:o.nx+W-.35,o.ny+.3,o.nh,white,sd,.2);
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
// ---- deck gear
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}};
const face=F((q,w,h)=>{bx(.3,h+.6,w+.6,trim,.02,-h/2-.3,0,q);bx(.3,h,w,arr,.12,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.15,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.15,-h/2+i*h/5,0,q)});
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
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
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
// broad funnel: casing, black cap, uptakes, louvres on both sides
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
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
const WL=9.4,D=27.4,HT=26.2,RX=82,XB=130.4,XS=-129.4,H={draft:WL,xs:y=>-120+Math.max(0,WL-y)*1.7-Math.max(0,y-WL)*.28,xb:y=>y>WL?112.4+(y-WL)*.99:112.4-(WL-y)*.5,yd:()=>HT,
 bw:s=>15.5*(s<.42?lerp(.72,1,Math.pow(Math.sin(s/.42*PI/2),.85)):1-Math.pow((s-.42)/.58,2.2)),bd:s=>16.8*(s<.4?lerp(.86,1,Math.pow(Math.sin(s/.4*PI/2),.85)):1-Math.pow(Math.max(0,s-.5)/.5,2.6)),yk:s=>s<.28?5.4*Math.pow((.28-s)/.28,1.4):0};
const deckF=paint(0x393e3e),deckB=paint(0x333838),deckC=paint(0x414646),skid=M(0x202424),blkS=paint(0x2c3131),hole=M(0x1a1d1d),yel=M(0x7f7650),jet=paint(0x697074),jetD=paint(0x4c5256),lit={emissive:new T.Color(0x10110f),emissiveIntensity:1},hullL=paint(0x8b9089,lit),litW=M(0xb4b6ae,{emissive:new T.Color(0x3c3d39),emissiveIntensity:1});
// ---- underwater body, boot topping, plating
skin(H.yk,()=>WL-.5,low,8,0,1,72,1.8);skin(()=>WL-.5,()=>WL+.9,blk0,1,0,1,72);skin(()=>WL+.9,()=>HT,hullL,5,0,1,72);deckCap(deck,72);
{const b=add(new T.SphereGeometry(2.6,16,12),low,106.5,2.62,0);b.scale.x=2.9}
SD.forEach((s,k)=>{const pz=6.6;bar([-101,3.8,s*pz],[-64,4.6,s*pz*.92],.4,steel,root,8);SD.forEach(d=>bar([-98,3.9,s*pz],[-97.4,7.4,s*pz+d*1.4],.26,low));const g=N(group(-101.6,3.8,s*pz),'propeller_'+(k+1));fuse(()=>{tube(.75,.5,1.9,mats.brass,-1.2,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.2,2.7,1.2,mats.brass,0,.35,0,q).rotation.y=.5}},g);bx(4,5.6,.6,low,-107,1.4,s*pz);patch(-36,36,1.9,2.2,low,s,.9,10)});
// ---- flight deck outline: [x, half width] on the starboard and the port side, stern to bow
const NZ=17,L1=[-47,-28],L2=[30.4,49.4],SB=[[XS,14.5],[-122,20],[-108,26.2],[L1[0],26.2],[L1[0],NZ],[L1[1],NZ],[L1[1],26.2],[L2[0],26.2],[L2[0],NZ],[L2[1],NZ],[L2[1],23.6],[62,21.4],[RX,17.6],[106,14.6],[XB,12]],PT=[[XS,15.5],[-116,22],[-92,28],[-50,33.4],[-6,37],[44,37.6],[53,35.4],[70,22.4],[RX,18.4],[106,15.4],[XB,12.6]];
const edge2=(x,s)=>{const A=s>0?SB:PT;for(let i=0;i<A.length-1;i++)if(A[i+1][0]>A[i][0]&&x>=A[i][0]&&x<=A[i+1][0])return lerp(A[i][1],A[i+1][1],(x-A[i][0])/(A[i+1][0]-A[i][0]));return 12};
const J=x=>x<RX?0:6*Math.pow((x-RX)/(XB-RX),2),dh=x=>D+J(x);
{const S=SB.filter(p=>p[0]<=RX),P=PT.filter(p=>p[0]<=RX).reverse().map(p=>[p[0],-p[1]]);plate([...S,...P],D-1.5,D-.35,hullM,root,0);plate([...S,...P],D-.4,D,deckF,root,0);
 const o=[],u=[],n=14,X=i=>lerp(RX-.2,XB,i/n);for(let i=0;i<n;i++){const a=X(i),b=X(i+1),q=(x,s,d)=>[x,dh(x)-d,s*edge2(x,s)];quad(o,q(a,-1,0),q(a,1,0),q(b,1,0),q(b,-1,0));quad(u,q(a,1,1.4),q(a,-1,1.4),q(b,-1,1.4),q(b,1,1.4))}mesh(o,deckF);mesh(u,hullM)}
// flared walls between hull and deck edge
const wallY=(x,E)=>x>RX?Math.max(D-2.8,dh(x)-3.6):lerp(D-2.8,D-7.2,clamp((E-16.9)/9)),secn=(x,E)=>{const yw=wallY(x,E),o=Math.max(0,E-zAt(x,18)),yl=x>98?lerp(19.4,HT-.1,clamp((x-98)/31)):x<-116?Math.max(18.6,yw-4):Math.max(14.6,yw-Math.max(3,o*.5));return[[x,Math.min(yl,yw-.2),zAt(x,Math.min(yl,yw-.2))-.15],[x,yw,E-.3],[x,yw+.01,E-.03],[x,dh(x)-.45,E-.03],[x,dh(x),E-.03]]};
SD.forEach(s=>{const A=s>0?SB:PT,R=[];A.forEach((a,i)=>{R.push(secn(a[0],a[1]));const b=A[i+1];if(b&&b[0]>a[0]){const n=Math.max(1,Math.round((b[0]-a[0])/6));for(let k=1;k<n;k++){const t=k/n,x=lerp(a[0],b[0],t);R.push(secn(x,lerp(a[1],b[1],t)))}}});
 for(const[j,m]of[[0,hullL],[2,hullM],[3,tm]]){const o=[];for(let i=0;i<R.length-1;i++){const q=(r,k)=>[r[k][0],r[k][1],s*r[k][2]],a=q(R[i],j),b=q(R[i+1],j),c=q(R[i+1],j+1),d=q(R[i],j+1);s>0?quad(o,a,b,c,d):quad(o,a,d,c,b)}mesh(o,m)}
 // slim team line on top of the edge
 const o=[];A.forEach((a,i)=>{const b=A[i+1];if(!b||b[0]===a[0]||a[1]===NZ)return;const n=a[0]>=RX?6:1;for(let k=0;k<n;k++){const u=lerp(a[0],b[0],k/n),v=lerp(a[0],b[0],(k+1)/n),p=(x,t,d)=>[x,dh(x)+.2,s*(lerp(a[1],b[1],t)-d)],t0=k/n,t1=(k+1)/n;s>0?quad(o,p(u,t0,.5),p(u,t0,0),p(v,t1,0),p(v,t1,.5)):quad(o,p(u,t0,0),p(u,t0,.5),p(v,t1,.5),p(v,t1,0))}});mesh(o,tm)});
// bow face under the ramp and stern gallery block
{const a=secn(XB,edge2(XB,1)),b=secn(XB,edge2(XB,-1)),o=[],y=a[1][1],t=dh(XB),q=[a[0]].concat();quad(o,[XB,y,a[1][2]],[XB,y,-b[1][2]],[XB,t,-b[1][2]],[XB,t,a[1][2]]);quad(o,[XB,a[0][1],Math.max(.05,a[0][2])],[XB,a[0][1],-Math.max(.05,b[0][2])],[XB,y,-b[1][2]],[XB,y,a[1][2]]);mesh(o,hullM);
 fuse(()=>{bx(.3,.5,22,trim,XB+.05,t-.6,-.3);bx(.3,.3,20,trim,XB+.05,y+.3,-.3)});fuse(()=>{for(const z of[-7,-3.6,3,6.4])bx(.34,1.1,1.3,dkg,XB+.02,y+1,z)})}
bx(9.6,7,29,hullM,-124.6,D-7.4,-.3);bx(.4,.45,24,tm,-129.42,D-.5,-.4);
// ---- thin ribbons painted on the deck, following the ramp
const rib=(x0,z0,x1,z1,w,m,h=.12)=>{const L=Math.hypot(x1-x0,z1-z0),nx=-(z1-z0)/L*w/2,nz=(x1-x0)/L*w/2,n=Math.max(x0,x1)>RX?Math.max(1,Math.ceil(Math.abs(x1-x0)/4)):1,o=[],P=(t,k)=>{const x=lerp(x0,x1,t)+k*nx,z=lerp(z0,z1,t)+k*nz;return[x,dh(x)+h*2,z]};for(let i=0;i<n;i++)quad(o,P(i/n,-1),P(i/n,1),P((i+1)/n,1),P((i+1)/n,-1));return mesh(o,m)};
const dash=(x0,z0,x1,z1,w,on,off,m)=>{const L=Math.hypot(x1-x0,z1-z0),u=(x1-x0)/L,v=(z1-z0)/L;for(let q=0;q+on<=L;q+=on+off)rib(x0+u*q,z0+v*q,x0+u*(q+on),z0+v*(q+on),w,m,.15)};
const SL=.147,AN=Math.atan(SL),cz=x=>2.4-(x+130)*SL,rz=x=>8.2-(x+30)*.05;
fuse(()=>{for(let x=-126;x<74;x+=8)for(let z=-35;z<25;z+=7){const q=R();if(q>.44)continue;const m=s=>Math.min(edge2(x,s),edge2(x+4,s),edge2(x+8,s));if(z<-m(-1)+1.4||z+7>m(1)-1.4)continue;bx(8,.05,7,q<.24?deckB:deckC,x+4,D-.01,z+3.5)}});
fuse(()=>{for(let x=-122;x<=126;x+=12){const e=edge2(x+.01,1),f=edge2(x+.01,-1);rib(x,-f+1.2,x,e-1.2,.18,skid,.07)}
 for(let i=0;i<70;i++){const z=-34+R()*58,x=-124+R()*196;if(z>edge2(x,1)-1.6||z<-edge2(x,-1)+1.6)continue;cy(.16,.16,.06,skid,x,D-.01,z,root,6)}});
// landing strip: dark worn surface, rubber marks, centre line, edge lines, threshold, wires
fuse(()=>{rib(-128.4,cz(-128.4),52,cz(52),17.6,blkS,.08)});
fuse(()=>{for(let i=0;i<64;i++){const x=-106+R()*42,l=8+R()*24,o=(R()<.5?-1:1)*(1.6+R()*1.7)+(R()-.5)*3;rib(x,cz(x)+o,x+l,cz(x+l)+o,.3+R()*.35,skid,.1+R()*.03)}rib(-86,cz(-86),20,cz(20),1.1,skid,.1);for(let i=0;i<16;i++){const x=-24+R()*50,l=20+R()*40,o=(R()-.5)*4.4;rib(x,rz(x)+o,x+l,rz(x+l)+o,.35+R()*.3,skid,.1)}});
fuse(()=>{for(const o of[-9.4,9.4])rib(-127.6,cz(-127.6)+o,50,cz(50)+o,.5,white,.15);dash(-122,cz(-122),50,cz(50),.6,5,4,white);for(let k=-4;k<=4;k++)if(k)rib(-126.6,cz(-126.6)+k*2.05,-120,cz(-120)+k*2.05,.62,white,.15);dash(-118,cz(-118)+11.6,24,cz(24)+11.6,.32,2.2,1.6,yel);
 // take-off run up the ski jump
 rib(-14,rz(-14),XB-1.4,rz(XB-1.4),.6,white,.15);for(const o of[-5,5])dash(-12,rz(-12)+o,XB-2,rz(XB-2)+o,.36,4,3,yel);for(const x of[-14,6])rib(x,rz(x)-4.6,x,rz(x)+4.6,.5,white,.15);
 dash(-104,14.4,-52,14.4,.28,1.6,1.2,yel);dash(-26,13,28,13,.28,1.6,1.2,yel);dash(52,11.8,80,10.4,.28,1.6,1.2,yel)});
// deck number, read from astern
fuse(()=>{const h=8.4,X0=61,Z0=-14.2;segs('50',h,(a,b,c,d)=>rib(X0+c,Z0+(a+b)/2,X0+d,Z0+(a+b)/2,b-a,white,.15))});
[-70,-46,-22].forEach(x=>{ring(3.4,3.8,white,x,D+.32,cz(x),root,32)});ring(3.4,3.8,white,20,D+.32,-27.6,root,32);
fuse(()=>[-101,-90,-79].forEach(x=>{const g=group(x,D,cz(x));g.rotation.y=AN;bx(.17,.32,23,steel,0,.1,0,g);SD.forEach(s=>{bx(1.6,.3,1.1,trim,0,0,s*11.6,g);for(const q of[3,6])bx(.6,.2,.16,steel,0,0,s*q,g)})}));
// blast deflectors behind the two take-off spots: one raised, one flat
[-24,-4].forEach((x,k)=>{const g=N(group(x,D,rz(x)),'jbd_'+(k+1));g.rotation.y=.05;fuse(()=>{bx(4.8,.14,10,hole,1.6,0,0,g);for(let i=0;i<5;i++){const z=-3.9+i*1.95;if(!k){const f=group(3.4,.1,z,g);f.rotation.z=PI-.85;bx(4,.22,1.8,sup,2,-.11,0,f);for(const q of[1,2,3])bx(.12,.3,1.75,trim,q,-.15,0,f);if(i%2)bar([.9,.1,z],[1.9,1.6,z],.12,steel,g)}else{bx(4.1,.2,1.8,trim,1.6,.03,z,g);bx(.1,.24,1.75,dkg,1,.03,z,g)}}},g)});
bx(.9,.09,14,tm,XS+2.2,D+.02,0);fuse(()=>{for(let i=0;i<34;i++){const x=-122+i*5.8,s=i%2?1:-1,z=s*(edge2(x+.01,s)-1.8-R()*2.4);bx(.8+R()*.7,.12,.8+R()*.6,i%3?trim:dkg,x,D-.01,z)}for(const[x,z]of[[56,17.4],[-22,17],[-54,21]]){bx(4.2,.14,3.2,trim,x,D-.01,z);bx(3.8,.18,2.8,dkg,x,D-.01,z)}});
rib(XB-3,-10.5,XB-3,10,.8,tm,.16);
// ---- walkways, nets, rafts and rails along the edge
SD.forEach(s=>{const A=s>0?SB:PT;A.forEach((a,i)=>{const b=A[i+1];if(!b||b[0]===a[0]||a[1]===NZ||a[0]>=RX)return;const dx=b[0]-a[0],dz=s*(b[1]-a[1]),L=Math.hypot(dx,dz),g=group(a[0],0,s*a[1]);g.rotation.y=-Math.atan2(dz,dx);
 fuse(()=>{bx(L-.4,.18,1.3,trim,L/2,D-2.2,s*.72,g);for(const h of[.55,1.1])bar([.3,D-2.02+h,s*1.33],[L-.3,D-2.02+h,s*1.33],.045,wire,g,4);range(.3,L-.3,2.4,x=>bar([x,D-2.02,s*1.33],[x,D-.92,s*1.33],.05,wire,g,3));range(1,L-1,3.4,x=>bx(.14,1,1.1,trim,x,D-3,s*.55,g).rotation.x=s*.5);
  range(1.6,L-1.6,2.6,x=>{if(R()<.84){const o=bx(2.35,.05,1.35,dkg,x,D-.5,s*.76,g);for(const q of[-1.15,1.15])bar([x+q,D-.55,0],[x+q,D-.4,s*1.46],.05,wire,g,4);bar([x-1.2,D-.42,s*1.46],[x+1.2,D-.42,s*1.46],.05,wire,g,4)}});
  for(let x=3;x<L-7;x+=12+R()*6){for(let k=0;k<4;k++){tube(.4,.4,1.3,white,x+k*1.5-.65,D-3.3,s*.7,g,10);bx(.12,1.1,.9,trim,x+k*1.5,D-3.5,s*.55,g)}}},g)});
 const P=[];range(RX+1,XB-.4,6,x=>P.push([x,dh(x)-.05,s*(edge2(x,s)-.12)]));rail(P,.5,wire,3,.05)});
// ---- openings, doors, louvres on the slab sides and the hull
SD.forEach(s=>fuse(()=>{const RUN=s>0?[[-104,-50],[-24,27],[51,60]]:[[-88,-52],[-46,42]];RUN.forEach(([a,b])=>{for(let x=a+2;x<b-3;){const q=R(),w=q<.28?5+R()*4:1.3,c=x+w/2;if(x+w>b-1)break;const Y=wallY(c,edge2(c,s))+.5,g=group(c,Y,s*(edge2(c,s)-.03));g.rotation.y=-s*Math.atan2(edge2(c+.5,s)-edge2(c-.5,s),1);
   if(q<.28){bx(w,1.9,.24,hole,0,.2,0,g);bx(w+.5,.2,.7,trim,0,2.1,0,g);bx(w+.5,.2,1,trim,0,0,s*.2,g);for(const e of[-.5,0,.5])bx(.2,2,.5,trim,e*(w+.2),.15,0,g);for(const h of[.55,1])bar([-w/2,h,s*.6],[w/2,h,s*.6],.04,wire,g,4)}else if(q<.55){bx(1.2,2,.24,trim,0,0,0,g);bx(.9,1.7,.32,sup,0,.1,0,g)}else if(q<.8){bx(2,1.3,.24,dkg,0,.4,0,g);for(let k=0;k<4;k++)bx(1.9,.1,.36,trim,0,.5+k*.3,0,g)}else{bx(.2,3,.3,trim,0,-.4,0,g);bx(.2,3,.3,trim,.6,-.4,0,g);bx(1.3,.7,.5,sup,.3,.8,0,g)}x+=w+2+R()*4}});
 patch(-119,100,WL+5.6,WL+5.8,trim,s,.15,44);for(let x=-112;x<92;x+=8.5)patch(x,x+.95,12.4,12.9,x%2?gl:dkg,s,.12);for(const x of[-84,-58,-14,14,66]){patch(x-2.2,x+2.2,11.2+(x%3?0:.4),13.4,trim,s,.1);for(let i=0;i<8;i++)patch(x-2.05,x+2.05,11.35+i*.25,11.48+i*.25,dkg,s,.16)}
 for(let x=70;x<112;x+=8)for(const y of[17.6,21])patch(x,x+.6,y,y+.5,gl,s,.12);
 {const x=108,y=17;patch(x-1.5,x+1.6,y+.2,y+2.4,blk0,s,.14);bx(.45,2.6,.45,steel,x,y-.4,s*(zAt(x,y+1)+.26));bx(2.4,.55,.55,steel,x,y-.5,s*(zAt(x,y)+.34));SD.forEach(k=>bx(.35,1,.45,steel,x+k*1,y-.1,s*(zAt(x,y+.4)+.34)))}
 for(let i=0;i<7;i++)for(const x of[-118,97])patch(x,x+.6,WL+1.2+i*.65,WL+1.44+i*.65,white,s,.13)}));
SD.forEach(s=>{const h=4.4,W=h*1.4,x=s>0?96.4:96.4+W;hullNum('50',x,14.2,h,blk0,s,.13);hullNum('50',s>0?x+.38:x-.38,14.5,h,litW,s,.22)});
// boat bays: dark recess, frame, inflatable on its rails
for(const[x,s]of[[-80,1],[8,1],[-20,-1],[-66,-1]]){const y=wallY(x,edge2(x,s))-3.9,z=lerp(zAt(x,y),edge2(x,s),.5);fuse(()=>{const g=group(x,y,s*z);bx(12,3.8,5,hole,0,0,-s*1.4,g);bx(12.8,.3,5.6,trim,0,-.3,-s*1,g);bx(12.8,.35,5,trim,0,3.7,-s*1.1,g);for(const e of[-6.2,6.2])bx(.4,4,5,trim,e,-.1,-s*1.2,g);for(const e of[-3.2,3.2]){bx(.24,.3,3.4,sup,e,3.4,s*.2,g);bar([e,3.4,s*.9],[e,2,s*.9],.04,dkg,g)}});rhib(x,y+.1,s*(z+.3),s>0?0:PI,8)}
// ---- lifts on the starboard edge: the after one at the flight deck, the forward one down at the hangar
const HD=17.2,lift=(n,[a,b],y)=>{const c=(a+b)/2,W=b-a-.5,d=11.6,g=N(group(c,y,NZ+d/2+.12),'elevator_'+n);fuse(()=>{bx(W,.34,d,deckB,0,-.34,0,g);bx(W,1.1,d-.2,hullM,0,-1.4,0,g);for(const q of[-6.4,0,6.4]){bar([q,-1.3,d/2-.4],[q,-4.6,-d/2+.3],.3,trim,g,6);bx(.6,3.6,.5,trim,q,-4.9,-d/2+.3,g)}SD.forEach(q=>bx(.28,.08,d-1.2,white,q*(W/2-.5),-.02,0,g));bx(W-1,.08,.28,white,0,-.02,-d/2+.6,g);for(const h of[.55,1.1])bar([-W/2,h-.2,d/2-.08],[W/2,h-.2,d/2-.08],.045,wire,g,4);range(-W/2,W/2,2.4,x=>bar([x,-.3,d/2-.08],[x,.9,d/2-.08],.05,wire,g,3))},g);bx(W,.55,.24,tm,0,-1.1,d/2,g);
 fuse(()=>{const z=NZ-.35;bx(W-.8,6.6,.8,hole,c,HD+.1,z);bx(W+.4,.6,1.5,trim,c,HD+6.8,z);bx(W+.4,.5,1.5,trim,c,HD-.4,z);for(const q of[-1,1]){bx(.7,10.4,1.4,trim,c+q*W/2,HD-1.2,z+.2);bx(.35,10,.5,dkg,c+q*W/2*.95,HD-1.2,z+.95)}if(y>HD+3)for(let k=0;k<9;k++)bx((W-1.4)/9-.12,6.4,.5,sup,c-(W-1.4)/2+(k+.5)*(W-1.4)/9,HD+.2,z+.3);else for(const[q,h,w]of[[-6,2.2,2.6],[-1.4,3.4,3],[4.6,2.4,3.6]])bx(w,h,.3,dkg,c+q,HD+.2,z+.42)});return g};
lift(1,L1,D);lift(2,L2,HD+.7);
// ---- F-35I, simplified: one merged shape, copied
let ac=4;const JP=(()=>{const g=group(0,0,0),J2=paint(0x747b7f);fuse(()=>{loft([[-6.5,1.55,2.45,.85],[-4.6,1.3,2.62,1.35],[-1.4,1.05,2.75,1.72],[1.6,1.05,2.75,1.7],[2.9,1.15,2.72,1.42],[4.4,1.35,2.62,.98],[6,1.6,2.45,.66],[7.1,1.8,2.28,.36],[7.85,1.98,2.08,.04]],jet,g,.36);
  loft([[-5.6,2.4,2.66,.4],[-2.6,2.6,3.08,.74],[.6,2.6,3.32,.72],[1.9,2.6,3.36,.56]],jet,g,.35);loft([[1.7,2.55,3.3,.5],[2.7,2.55,3.5,.56],[3.9,2.5,3.3,.52],[4.9,2.45,2.84,.36],[5.5,2.4,2.5,.12]],gl,g,.4);
  frustum([[1.7,-1.4],[-1.9,-5.35],[-3.5,-5.35],[-4.5,-1.4],[-4.5,1.4],[-3.5,5.35],[-1.9,5.35],[1.7,1.4]],[[1.5,-1.4],[-2,-5.3],[-3.45,-5.3],[-4.4,-1.4],[-4.4,1.4],[-3.45,5.3],[-2,5.3],[1.5,1.4]],2.08,2.3,jet,g);
  SD.forEach(s=>{frustum([[-4.7,s*.9],[-6.4,s*3.45],[-7.5,s*3.45],[-7.7,s*2.6],[-7.2,s*.9]],[[-4.8,s*.9],[-6.45,s*3.4],[-7.45,s*3.4],[-7.65,s*2.6],[-7.15,s*.9]],1.9,2.02,J2,g);
   const q=group(0,2.3,s*1.22,g);q.rotation.x=s*.42;frustum([[-3,-.09],[-6.2,-.09],[-6.2,.09],[-3,.09]],[[-5.1,-.04],[-6.9,-.04],[-6.9,.04],[-5.1,.04]],-.1,2.3,jet,q);frustum([[-4.55,-.075],[-6.75,-.075],[-6.75,.075],[-4.55,.075]],[[-4.8,-.07],[-6.85,-.07],[-6.85,.07],[-4.8,.07]],1.75,1.98,tm,q);
   loft([[-1.2,1.15,2.55,.42],[1.8,1.2,2.62,.5],[2.75,1.35,2.5,.42]],jet,group(0,0,s*1.42,g),.25);loft([[2.72,1.42,2.42,.34],[2.8,1.42,2.42,.34]],blk0,group(0,0,s*1.42,g),.2);
   bx(1.5,.03,.24,tm,-2.7,2.29,s*5,g);bx(.05,.04,3.3,jetD,-3.45,2.28,s*3.1,g);bx(2,.03,.05,jetD,-2,2.29,s*3.4,g);
   bar([-1.6,1.4,s*1.3],[-1.6,.42,s*1.6],.09,dkg,g,6);const o=cy(.4,.4,.28,blk0,-1.6,0,s*1.68,g,12);o.rotation.x=PI/2;o.position.y=.4;bx(1.4,.75,.06,jet,-1.5,.55,s*1.86,g)});
  for(const x of[-4,-2.4,-.4])bx(.05,.03,1.5,jetD,x,2.74-(x<-3?.12:0)+.3*(x>-3),0,g);tube(.56,.62,.95,dkg,-7.35,2.02,0,g,14);tube(.46,.46,.06,blk0,-7.38,2.02,0,g,12);
  bar([4.4,1.5,0],[4.5,.35,0],.08,dkg,g,6);const o=cy(.3,.3,.22,blk0,4.5,0,0,g,12);o.rotation.x=PI/2;o.position.y=.3;bx(1.1,.7,.05,jet,4.1,.75,.32,g)},g);root.remove(g);return g})();
const f35=(x,z,a,y=D)=>{const g=N(JP.clone(),'aircraft_'+(++ac));g.position.set(x,y+(x>RX?J(x):0),z);g.rotation.y=a;root.add(g)};
// bow park, take-off spot, after park, lift, port quarter
f35(56.6,14.6,.66);f35(70.4,13,.66);f35(-13,rz(-13),.05);for(let i=0;i<4;i++)f35(-60-i*12.6,17.4,1.12);f35(-37.4,21.4,PI/2+.12);f35(-34,-27.6,AN);f35(-15,-30.2,AN);
seahawk(20,D,-27.6,AN);[[-54,-25.6,AN,1],[-74,-23.4,AN,1],[-20.4,19,PI/2,1]].forEach(([x,z,a,f],i)=>{seahawk(x,D,z,a,f).name='aircraft_'+(i+2)});
// ---- island: faceted slab with the closed panel mast growing out of the bridge
const at=(z,f)=>{const n=root.children.length;f();const C=root.children.slice(n),g=N(group(0,0,z),'island');C.forEach(c=>g.add(c))};
at(19.6,()=>{const A=D+6.8,B=D+14.2,I=blk(-13,26.4,6.3,D-.1,A,sup,.9,1.7,.8,[3,1.6]);roof(I,deck,.1,.25);walls(I,-9,20,{doors:[-8,3,17.6],belt:3.2,flush:1,dress:0});door(I,'F',0,D+.05);door(I,'A',1.4,D+.05);louv(I,'A',-2,D+2.4,2.4,1.8);
 const BR=blk(-1,25,5.7,A,B,sup,.8,3.6,1.1,[3.2,1.2]);roof(BR,deck,.1,.25);walls(BR,1.4,18,{doors:[2.4],belt:2.2,dress:0,flush:1});strip(BR,'F',-2.4,2.4,5,D+11.3,1.3,trim);cornerGlass(BR,D+11.3,1.3);row(BR,'F',-2,2,3,D+8.4,.45,.45,gl,.14);
 fuse(()=>{const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]];plate(P(-.4,21.9,4.85,3.2,1.2),B-.6,B-.28,trim,root,0)});
 SD.forEach(s=>{const f=s>0?'S':'P';strip(BR,f,8.4,18.6,9,D+11.3,1.3,trim);for(const x of[-5.6,-1.8,7.6,11.4])louv(I,f,x,D+3.9,2.7,1.8);louv(BR,f,5,D+7.8,2.4,1.7);dress(I,-8,20,D+.3,2.6);dress(BR,2,17,A+.3,2.2);fuse(()=>{for(let i=0;i<6;i++)hang(I,f,-9+i*5.6,A-.6,.34,.2,white,.36);for(const x of[-10,2.2,15.4,20])hang(I,f,x,D+4.6,.45,.45,gl,.14)});
  rail([[24.4,A+.1,0],[24.4,A+.1,s*2.4],[21.6,A+.1,s*5.3],[-11,A+.1,s*5.3],[-11.9,A+.1,s*4],[-11.9,A+.1,0]],1,wire,1.7,.04);rail([[21,B+.1,0],[21,B+.1,s*1.6],[18,B+.1,s*4.4],[.4,B+.1,s*4.4]],1,wire,1.7,.04);
  satdome(18,B+.08,s*3.1,.95,.7);satdome(1.4,B+.08,s*3.2,1.05,.8);whip(.4,B+.1,s*4.1,7,-.7,s*1.4);typhoon(-9.6,A+.05,s*3.6,s>0?-PI/2-.5:PI/2+.5,{mini:true});decoys(23,A+.05,s*3.2,-s*.5);wing(16,D+9.6,4.9,7.2,s,3.2)});
 // flying control: glazed box looking over the flight deck
 fuse(()=>{const g=group(-2.6,A+.02,-3.4);frustum([[-3,-2.2],[3,-2.2],[3,2],[-3,2]],[[-2.8,-1.6],[2.8,-1.6],[2.8,2],[-2.8,2]],0,3.3,sup,g);const q=group(0,1.5,-2,g);q.rotation.x=.18;bx(5.3,1.2,.16,gl,0,0,0,q);for(let i=0;i<=5;i++)bx(.12,1.3,.26,trim,-2.65+i*1.06,-.05,0,q);for(const e of[-.12,1.2])bx(5.5,.12,.3,trim,0,e,0,q);bx(6.2,.14,4.2,trim,0,3.25,.2,g)});
 const FN=blk(-11,-2.2,3.1,A-.05,D+17.4,sup,1.6,1.2,.9,[1.2,1.2]);SD.forEach(s=>{const f=s>0?'S':'P';if(s>0)louv(FN,f,-6.4,A+1,4,2.2);louv(FN,f,-6.6,D+11.6,3.4,1.8);hang(FN,f,-6.6,D+15.6,3.4,.4,tm,.12)});louv(FN,'A',0,D+8.6,2.8,2.2);trunk(FN,'A',[-1.6,1.6],A+.2,D+16.6);funnel(FN,[.9,.9],2,.6,1.2);
 bx(.8,.08,4,tm,19.6,B+.09,0);rwsMast(18.4,B+.1,0,1.7);clutter(1,17,-3.6,3.6,B+.1,5,[[9.6,0,5.2],[18,3.1,1.2],[18,-3.1,1.2],[1.4,3.2,1.4],[1.4,-3.2,1.4]]);
 const PM=panelMast(9.6,B,{w0:3.35,w1:1.95,h:12.6,r:2.1,at:.5,stripe:1});topMast(9.6,PM.top,{r:1.3,h:9.6,arms:[[.44,4.4],[.6,3.4],[.78,2.2]]});fuse(()=>{bx(2.2,.14,1.5,trim,13,D+18,0);SD.forEach(s=>bar([13.8,D+18,s*.5],[12.2,D+16.6,s*.5],.08,trim))});bars(13.4,D+18.1,0,2.6,-.35)});
// ---- weapon sponsons: launch cells, Iron Dome hatches, Typhoon guns
const pod=(x,s,L,W)=>{const z=edge2(x,s)-.4,y=D-1.6,q=v=>s*(z+v);fuse(()=>{frustum([[x-L/2+3,q(-2)],[x+L/2-3,q(-2)],[x+L/2-3,q(.2)],[x-L/2+3,q(.2)]],[[x-L/2,q(-2)],[x+L/2,q(-2)],[x+L/2-1,q(W)],[x-L/2+1,q(W)]],y-6.6,y-1.6,hullM);frustum([[x-L/2,q(-2)],[x+L/2,q(-2)],[x+L/2-1,q(W)],[x-L/2+1,q(W)]],[[x-L/2,q(-2)],[x+L/2,q(-2)],[x+L/2-1,q(W)],[x-L/2+1,q(W)]],y-1.62,y,hullM);plate([[x-L/2+.1,q(-1.9)],[x+L/2-.1,q(-1.9)],[x+L/2-1.1,q(W-.1)],[x-L/2+1.1,q(W-.1)]],y-.02,y+.06,deck,root,0);bx(L*.6,.4,.1,trim,x,y-.9,q(W))});rail([[x-L/2+.1,y,q(1)],[x-L/2+1.1,y,q(W-.12)],[x+L/2-1.1,y,q(W-.12)],[x+L/2-.1,y,q(1)]],1,wire,1.7,.04);return[y+.06,s*z]};
for(const[x,s]of[[70,1],[-100,-1]]){const[y,z]=pod(x,s,15,7);at(z+s*3.7,()=>cells(x,y,8,4,1.12,{h:.4,lx:.1,lz:.1,gap:4}))}
for(const[x,s]of[[88,-1],[-112,1]]){const[y,z]=pod(x,s,15,5.6);domeCells(x-2,y,z+s*1.6,12);domeCells(x-2,y,z+s*3.7,12);typhoon(x+4.8,y,z+s*3,-s*PI/2+(x>0?.5:-.5)*s)}
for(const[x,s]of[[87,1],[-116,-1],[26,-1]]){const[y,z]=pod(x,s,9,4.2);typhoon(x+1.4,y,z+s*2.2,-s*PI/2+.3*s);locker(x-2.4,y,z+s*2,1.5)}
// landing light array, whips on the deck edge
fuse(()=>{const g=group(-44,D-1.4,-edge2(-44,-1)-1.4);bx(3.2,.3,3,trim,0,-.1,.4,g);bx(.5,2.2,1,trim,0,.1,0,g);bx(.35,.4,6,dkg,0,2.1,0,g);bx(.4,2.1,.7,dkg,0,1.4,0,g);for(let i=0;i<7;i++)bx(.4,.2,.2,mats.lamp,-.02,2.2,-2.7+i*.9,g)});
for(const[x,s]of[[58,1],[22,1],[-66,1],[-90,1],[40,-1],[-8,-1],[-58,-1],[-82,-1]])whip(x,D-2.05,s*(edge2(x,s)+.8),8,0,s*1);
// ---- deck tractors, weapon trolleys, mobile crane
const tug=(x,z,a)=>fuse(()=>{const g=group(x,D,z);g.rotation.y=a;bx(3.6,.62,1.8,yel,0,.34,0,g);bx(1.2,.4,1.4,dkg,-.5,.92,0,g);bx(1,.32,1.6,yel,1.1,.92,0,g);SD.forEach(s=>{for(const q of[-1.1,1.1]){const o=cy(.36,.36,.3,blk0,q,0,s*.82,g,10);o.rotation.x=PI/2;o.position.y=.36}})},root);
[[-25.6,15.4,1.4],[28,14.6,1.4],[-53,12.2,.2],[52,8.6,.4],[-98,13.6,.1],[-47,-26,.1],[78.6,8.6,-.2],[14.6,11.6,.1]].forEach(a=>tug(...a));
fuse(()=>{for(let i=0;i<6;i++){const X=21+i%3*3.6,z=12.2-(i/3|0)*1.9;bx(2.6,.22,1.1,trim,X,D+.32,z);for(const q of[-1,1])bx(.4,.4,1.2,blk0,X+q,D-.01,z);for(const e of[-.3,.3])tube(.18,.18,2.4,can,X-1.2,D+.72,z+e,root,8)}});
{const g=group(3,D,11.4);fuse(()=>{bx(7.4,.9,2.5,yel,0,.6,0,g);SD.forEach(s=>{for(const q of[-2.6,0,2.6]){const o=cy(.6,.6,.45,blk0,q,0,s*1.1,g,12);o.rotation.x=PI/2;o.position.y=.6}});bx(2.6,1.3,2,yel,-1.8,1.45,0,g);bx(1.2,1.3,.9,gl,.3,1.45,.6,g);for(const q of[-.3,.3])bar([-1,2.5,q-.3],[7.4,3.4,q-.3],.11,yel,g,4);for(let k=0;k<7;k++)bar([-.6+k*1.15,2.55+k*.12,k%2?.0:-.6],[.5+k*1.15,2.66+k*.12,k%2?-.6:.0],.05,yel,g,4);bar([7.3,3.4,-.3],[7.3,1.8,-.3],.04,dkg,g,4)},g)}
// ---- stern: open gallery, mooring ports, doors
fuse(()=>{const x=-129.5;bx(.9,4.4,20,hole,x+.36,D-6.4,-.3);for(const z of[-10.4,-3.6,3.2,9.8])bx(1.3,4.8,.5,trim,x+.5,D-6.6,z);bx(1.5,.45,21,trim,x+.5,D-2.1,-.3);bx(2.4,.35,21,trim,x+.1,D-6.8,-.3);for(const h of[.6,1.1])bar([x-1,D-6.45+h,-10.6],[x-1,D-6.45+h,10],.045,wire,root,4);range(-10.6,10,1.9,z=>bar([x-1,D-6.5,z],[x-1,D-5.35,z],.05,wire,root,3));for(const[z,w,h]of[[-7,2.4,2.2],[0,3,1.7],[6.6,2.6,2]])bx(.4,h,w,sup,x-.1,D-6.45,z);
 const X=H.xs(15);bx(.5,3.2,7,trim,X-.05,12.8,0);bx(.6,2.8,6.6,dkg,X-.07,13,0);for(let i=0;i<6;i++)bx(.7,.08,6.5,trim,X-.07,13.3+i*.42,0);SD.forEach(s=>{for(const z of[6.4,10])bx(.7,.9,1.2,hole,X,15.2,s*z)})});
} });
