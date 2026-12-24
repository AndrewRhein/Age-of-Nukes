// Admiral Kuznetsov (Project 11435) aircraft carrier. 1 unit = 1 m: 305 m long, 72 m over the deck, 10 m draft.
// Curved take-off ramp at the bow, landing deck angled 7 degrees, one large starboard island, folded Su-33 jets and Ka-27 helicopters in rows.
registerVehicle({ id:'ru-kuznetsov', nation:'Russia', name:'Admiral Kuznetsov', role:'Aircraft carrier with ski-jump bow, Su-33 fighters and heavy anti-ship missiles (Project 11435)', naval:true, draft:10,
build(K){
const {THREE:T,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
// small repeated parts are built one by one, then fused into one mesh per material
let cap=null,root=K.root;const group=(x,y,z,p=root)=>K.group(x,y,z,p);const cp=f=>(...a)=>{const o=f(...a);cap&&cap.push(o);return o},add=cp((g,m,x=0,y=0,z=0,p=root)=>K.add(g,m,x,y,z,p)),plate=cp((a,b,c,m,p=root,v)=>K.plate(a,b,c,m,p,v)),frustum=cp((a,b,c,d,m,p=root)=>K.frustum(a,b,c,d,m,p));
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
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const hullNum=F((str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out)));
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const o=(e,f,g)=>ch?[[e,-g+ch],[e+ch*.85,-g],[f-ch*.85,-g],[f,-g+ch],[f,g-ch],[f-ch*.85,g],[e+ch*.85,g],[e,g-ch]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
// weathering and fine structure
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const seams=F((xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))}));
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// Russian Navy: blue-grey sides and houses, red-brown weather decks, black boot-top and funnel caps
const hullM=paint(0x5a6b78),sup=paint(0x657783),deck=paint(0x4c2e27),fd=paint(0x3f4648),low=paint(0x552824),trim=paint(0x505f69),dkg=paint(0x3f474c),lid=paint(0x59666c),can=paint(0x7b8b95),
 white=M(0xc9cbc8),blk0=M(0x1f2123),wire=M(0x7b878f),seam=M(0x51606a),gl=mats.glass,arr=M(0x3d484f),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x5a6b78,{side:T.DoubleSide}),net=M(0x4a555b,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const decoy=F((x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// back-to-back planar search radar
const search3d=F((x,y,z,k,ry)=>{cy(.45,.6,.7,dkg,x,y-.05,z,root,14);const r=N(group(x,y+.62,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);cy(.4,.45,.5,trim,0,-.02,0,r,14);bx(1,.2,2.4,trim,0,.42,0,r);[1,-1].forEach(d=>{const q=group(d*.5,.5,0,r);q.rotation.z=d*.2;bx(.16,2.9,4,arr,0,0,0,q);[0,2.8].forEach(h=>bx(.24,.14,4.16,trim,0,h,0,q));SD.forEach(s=>bx(.24,2.9,.14,trim,0,0,s*2.02,q));for(let i=1;i<9;i++)bx(.22,.05,3.95,trim,0,i*.32,0,q)});bar([-.35,1.8,-1.4],[.35,1.8,-1.4],.06,trim,r);bar([-.35,1.8,1.4],[.35,1.8,1.4],.06,trim,r)});
// ---- deck gear
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>fuse(()=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}});
// round launcher covers: the rotary long-range missile drum (r about 1.9) and the small short-range one
const drum=F((x,y,z,r,a)=>{const n=20;cy(r,r+.1,.28,dkg,x,y-.06,z,root,n);cy(r-.16,r-.12,.34,lid,x,y,z,root,n);const q=group(x,y+.33,z);q.rotation.y=a;cy(r*.32,r*.34,.12,trim,r*.48,-.02,0,q,14);bx(r*.5,.13,.14,dkg,r*.5,.02,0,q);bx(r*.16,.16,r*.55,steel,r*.1,0,0,q);cy(r*.14,r*.14,.1,dkg,-r*.45,0,0,q,10);if(r>1.4)for(let i=0;i<12;i++){const b=i*PI/6;bx(.12,.08,.12,steel,Math.cos(b)*(r-.32),-.02,Math.sin(b)*(r-.32),q)}});
// ---- guns
// AK-630 six-barrel 30 mm mount: round shield, barrel cluster in a sleeve
const ak630=(x,y,z,ry)=>{const n=++tn;cy(1.15,1.25,.45,trim,x,y-.05,z,root,16);const t=N(group(x,y+.38,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(.9,1.02,1.25,sup,0,-.02,0,t,16);const d=ball(.9,sup,0,1.2,0,t,.62);SD.forEach(s=>{bx(.9,.95,.35,sup,.1,.25,s*.82,t);bx(.4,.3,.12,dkg,-.3,.5,s*1.02,t)});bx(.5,.3,.5,dkg,-.35,1.6,0,t)},t);
 const b=N(group(.5,.95,0,t),'barrel_'+n);b.rotation.z=.08;fuse(()=>{bx(.8,.62,.6,trim,.1,-.31,0,b);tube(.23,.21,1.5,dkg,.4,0,0,b,12);tube(.17,.17,.5,blk0,1.85,0,0,b,10);tube(.22,.22,.1,dkg,2.15,0,0,b,12)},b)};
// Kashtan: two rotary guns and eight missile tubes on one turret
const kashtan=(x,y,z,ry)=>{const n=++tn;fuse(()=>{cy(1.45,1.6,.6,trim,x,y-.05,z,root,18);cy(1.15,1.2,.3,dkg,x,y+.5,z,root,18)});const t=N(group(x,y+.75,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{frustum([[-1.2,-.8],[1,-.8],[1,.8],[-1.2,.8]],[[-.9,-.65],[.6,-.65],[.6,.65],[-.9,.65]],0,2.1,sup,t);cy(.5,.6,.35,trim,-.2,2.05,0,t,12);tube(.62,.5,.5,dome,.05,2.85,0,t,16);bx(.7,.9,.9,sup,-.35,2.4,0,t);bx(.5,.45,.45,dkg,.5,1.35,0,t)},t);
 const b=N(group(0,1.35,0,t),'barrel_'+n);b.rotation.z=.08;fuse(()=>SD.forEach(s=>{bx(.5,.4,1.1,trim,0,-.2,s*1,b);bx(1.7,.75,.62,sup,.1,-.5,s*1.45,b);tube(.24,.22,1.5,dkg,.9,-.12,s*1.45,b,10);tube(.18,.18,.4,blk0,2.35,-.12,s*1.45,b,10);for(let i=0;i<2;i++)for(let j=0;j<2;j++){tube(.17,.17,2.5,can,-1,.52+i*.38,s*(1.25+j*.4),b,8);tube(.13,.13,.04,blk0,1.49,.52+i*.38,s*(1.25+j*.4),b,8)}}),b)};
// ---- radars and directors
const tilt=(x,y,z,ry,k=1)=>{cy(.45*k,.6*k,.9*k,sup,x,y-.05,z,root,12);const g=N(group(x,y+1.4*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.8,.22,1.2,trim,-.1,-.62,0,g);tube(.62,.68,.9,sup,-.55,0,0,g,16);const b=ball(.63,dome,.35,0,0,g);b.scale.x=.5;SD.forEach(s=>bx(.45,.9,.14,trim,-.1,-.5,s*.7,g));tube(.2,.2,.7,dome,-.2,.75,0,g,10)},g)};
// row of bell-shaped emission sensors on a mast flank
const bells=F((x,y,z,n,p,s,r=.42)=>{bx(n*p+.3,.16,1.2,trim,x,y,z-s*.3);for(let i=0;i<n;i++){const u=x+(i-(n-1)/2)*p;cy(r*.8,r,.5,sup,u,y+.12,z,root,10);ball(r,dome,u,y+.72,z)}for(let i=0;i<n;i+=2)bar([x+(i-(n-1)/2)*p,y,z],[x+(i-(n-1)/2)*p,y-1.1,z-s*.75],.07,trim)});
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
const heloA=paint(0x7d8b93),heloB=paint(0x5f6e78);
// Ka-27: coaxial rotors, short boom, twin fins, four wheels
const ka27=(x,y,z,ry,no)=>{const h=N(group(x,y,z),'aircraft_'+no);h.rotation.y=ry;const hb=heloA,hs=heloB;fuse(()=>{
 loft([[-4.2,1.75,2.75,.5],[-3,1.15,2.95,.9],[-1.6,.72,3,1.12],[2.1,.7,3,1.15],[3.2,.8,2.65,1.05],[4.1,.95,1.95,.8],[4.6,1.1,1.55,.4]],hb,h,.3);loft([[-1.8,.68,1.15,1.14],[2.1,.66,1.15,1.18],[3.2,.77,1.15,1.07]],hs,h,.2);loft([[-6.9,2,2.45,.22],[-4.1,1.8,2.7,.48]],hb,h,.3);loft([[-2.6,2.9,3.5,.55],[-1.2,2.95,4,.95],[1,2.95,4,.95],[2.2,2.95,3.5,.7]],hb,h,.3);
 {const c=cy(.62,.66,.35,hs,3.05,.5,0,h,14)}bx(.06,1,1.75,gl,3.42,1.75,0,h).rotation.z=.62;
 SD.forEach(s=>{tube(.27,.27,.08,blk0,2.12,3.3,s*.42,h,10);tube(.2,.24,.5,dkg,-2.6,3.2,s*.85,h,10);bx(1,.8,.07,gl,2.3,1.75,s*1.13,h);bx(1.5,1.45,.07,hs,.2,1.1,s*1.15,h);bx(.6,.5,.08,gl,.2,1.85,s*1.16,h);bx(.6,.5,.08,gl,-1.2,1.85,s*1.12,h);
  bx(1.3,1.7,.1,hb,-6.9,1.7,s*1.75,h);bx(.4,1.75,.12,hs,-7.4,1.68,s*1.76,h);
  bar([1.9,1,s*1.05],[1.9,.35,s*1.35],.08,dkg,h);bar([-1.7,1.2,s*1],[-1.9,.4,s*1.75],.08,dkg,h);[[1.9,1.35,.25],[-1.9,1.78,.36]].forEach(([u,w,r])=>{const o=cy(r,r,.24,blk0,u,0,s*w,h,12);o.rotation.x=PI/2;o.position.y=r})});
 bx(1.1,.1,3.5,hb,-6.8,2.35,0,h)},h);
 const r=N(group(0,3.95,0,h),'rotor_'+no);fuse(()=>{cy(.16,.2,2,dkg,0,-.05,0,r,10);[[.45,0],[1.7,.55]].forEach(([u,a])=>{cy(.38,.38,.22,dkg,0,u,0,r,12);for(let i=0;i<3;i++){const q=group(0,u+.1,0,r);q.rotation.y=PI+(i-1)*(u<1?.16:.3);q.rotation.z=-.012;bx(.9,.12,.18,dkg,.75,-.05,0,q);bx(6.9,.06,.46,blk0,4.5,-.03,0,q)}})},r)};
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 range(x0+.6,x1-.6,2.9,x=>bar([x,b.y0+.1,s*(b.Z(b.y0+.1)+.02)],[x,b.y1-.1,s*(b.Z(b.y1-.1)+.02)],.045,seam));if(o.belt)bar([x0+.4,b.y0+o.belt,s*(b.Z(b.y0+o.belt)+.02)],[x1-.4,b.y0+o.belt,s*(b.Z(b.y0+o.belt)+.02)],.07,trim)});rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// Cross Sword fire-control radar: two dishes under a curved search panel, on a turning column; faces ry
const podkat=(x,y,z,ry)=>{fuse(()=>{cy(1.35,1.6,.9,sup,x,y-.05,z,root,18);cy(1.5,1.4,.2,trim,x,y+.8,z,root,18)});const g=N(group(x,y+1,z),'radar_'+(++rn));g.rotation.y=ry;fuse(()=>{bx(1.9,.35,2.4,trim,-.1,0,0,g);bx(1.5,2.1,1.7,sup,-.35,.3,0,g);SD.forEach(s=>{tube(.5,.82,.45,sup,.35,1.15,s*.92,g,16);tube(.84,.84,.08,dome,.78,1.15,s*.92,g,16);tube(.08,.05,.5,dkg,.84,1.15,s*.92,g,6);bx(.7,1.2,.3,trim,-.2,.4,s*1,g)});ball(.42,dome,.45,2.2,0,g);
 const n=8,W=1.9,X=v=>.12*v*v,q=group(-.1,2.75,0,g);q.rotation.z=-.12;const o=[];for(let i=0;i<n;i++){const a=lerp(-W,W,i/n),b=lerp(-W,W,(i+1)/n);quad(o,[X(a),0,a],[X(a),1.5,a],[X(b),1.5,b],[X(b),0,b]);[0,.5,1,1.5].forEach(h=>bar([X(a)+.04,h,a],[X(b)+.04,h,b],h%1.5?.03:.07,trim,q,4))}mesh(o,net,q);for(let i=0;i<=n;i++){const a=lerp(-W,W,i/n);bar([X(a),0,a],[X(a),1.5,a],i%n?.035:.07,trim,q,4)}bar([-.1,-.6,0],[0,.9,0],.14,trim,q);bar([.1,.2,0],[1.2,-.1,0],.06,trim,q);bx(.25,.3,.6,dkg,1.25,-.2,0,q)},g)};
// ---- carrier helpers: smooth bodies, flat and upright outlines, a sub-model with its own origin
const surf=(rows,m,p=root,flip)=>{const n=rows[0].length,P=[],U=[],I=[];rows.forEach(r=>r.forEach(q=>{P.push(...q);U.push(q[0]+q[2]*.7,q[1]+q[2]*.7)}));for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n,c=b+1,d=a+1;flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return m?add(g,m,0,0,0,p):g};
const body=(st,seg=12)=>{const e=st[st.length-1],s=[[st[0][0],st[0][1],.001,.001],...st,[e[0],e[1],.001,.001]];return surf(s.map(q=>{const r=[];for(let j=0;j<=seg;j++){const a=j/seg*PI*2;r.push([q[0],q[1]+Math.sin(a)*q[2],Math.cos(a)*q[3]])}return r}))};
const flt=(P,t)=>{const g=new T.ExtrudeGeometry(new T.Shape(P.map(q=>new T.Vector2(q[0],-q[1]))),{depth:t,bevelEnabled:false});g.rotateX(-PI/2);return g};
const upr=(P,t)=>{const g=new T.ExtrudeGeometry(new T.Shape(P.map(q=>new T.Vector2(...q))),{depth:t,bevelEnabled:false});g.translate(0,0,-t/2);return g};
const at=(x,y,z,ry,fn,name)=>{const g=group(x,y,z),o=root;g.rotation.y=ry;if(name)N(g,name);root=g;fuse(fn,g);root=o;return g};
// ---- main dimensions: deck 26 m over the keel, ramp from x=104 to the lip
const WL=10,D=26,RX=104,RR=160,dy=x=>x<=RX?D:D+RR-Math.sqrt(RR*RR-(x-RX)*(x-RX)),sl=x=>x<=RX?0:Math.asin((x-RX)/RR);
const H={draft:WL,xs:y=>-149.5+Math.max(0,WL-y)*1.7,xb:y=>y>WL?130+(y-WL)*.93:130-(WL-y)*.5,yd:s=>dy(lerp(-149.5,150,s))-1.5,
 bw:s=>17.5*(s<.45?lerp(.86,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2.3)),bd:s=>19.4*(s<.4?lerp(.9,1,s/.4):1-Math.pow(Math.max(0,(s-.42)/.58),4.2)),yk:s=>s<.28?6*Math.pow((.28-s)/.28,1.4):0};
const L1=[17,35],L2=[-61,-43],ZI=20;
const SB=[[-152.5,17.5],[-148,20],[-132,26.5],[-120,29.6],[L2[0],31.4],[L2[0],ZI],[L2[1],ZI],[L2[1],31.8],[L1[0],31.8],[L1[0],ZI],[L1[1],ZI],[L1[1],31],[66,30],[80,26.6],[92,24.2],[RX,22.6],[114,21.2],[126,19],[138,15.6],[146,12.6],[150.6,9.6],[152.5,6]],
 PT=[[-152.5,20],[-148,22.6],[-128,31],[-108,35],[-80,36.4],[24,36.4],[38,33.8],[58,26.6],[72,24.8],[RX,22.6],[114,21.2],[126,19],[138,15.6],[146,12.6],[150.6,9.6],[152.5,6]];
const edgeZ=(x,s)=>{const A=s>0?SB:PT;for(let i=0;i<A.length-1;i++)if(A[i+1][0]>A[i][0]&&x>=A[i][0]&&x<=A[i+1][0])return lerp(A[i][1],A[i+1][1],(x-A[i][0])/(A[i+1][0]-A[i][0]));return 6};
const fine=(A,st)=>{const R=[];A.forEach((a,i)=>{R.push(a);const b=A[i+1];if(b&&b[0]>a[0]){const n=Math.max(1,Math.round((b[0]-a[0])/st));for(let k=1;k<n;k++)R.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}});return R};
// ---- hull (lighter than the houses with a trace of its own light, since the deck keeps it in shade)
const side=paint(0x6f808d,{emissive:new T.Color(0x0a0e11),emissiveIntensity:1});
const scut=(x,y,sd)=>{const o=[],z=q=>sd*(zAt(q,y)+.06),c=[];for(let i=0;i<6;i++){const a=i*PI/3;c.push([x+Math.cos(a)*.26,y+Math.sin(a)*.26,z(x)])}for(let i=1;i<5;i++)sd>0?o.push(...c[0],...c[i],...c[i+1]):o.push(...c[0],...c[i+1],...c[i]);mesh(o,gl)};
{const n=80;skin(H.yk,()=>WL-.6,low,7,0,1,n,1.8);skin(()=>WL-.6,()=>WL+1,blk0,1,0,1,n);skin(()=>WL+1,H.yd,side,6,0,1,n);
 const b=add(new T.SphereGeometry(3.4,16,12),low,120,3.42,0);b.scale.x=2.7;
 const xs=[];range(-142,120,9,x=>xs.push(x));seams(xs,[.3,.62],.05);streaks(-146,118,9,5,WL+1.2,.09);
 SD.forEach(sd=>{fuse(()=>{for(const[a,b,st,y]of[[-138,112,3.3,14.4],[-120,104,3.3,17.2]])for(let x=a;x<b;x+=st)scut(x,y,sd)
   for(let x=-130;x<108;x+=13)patch(x,x+.9,12.2,12.7,dkg,sd,.12);
   const x=124,y=20.6;patch(x-1.6,x+1.6,20.2,22.8,dkg,sd,.12);bx(.45,2.9,.45,steel,x,y-1.6,sd*(zAt(x,y)+.25));bx(2.6,.6,.6,steel,x,y-1.8,sd*(zAt(x,y-1.5)+.34));SD.forEach(k=>bx(.4,1.1,.45,steel,x+k*1.1,y-1.4,sd*(zAt(x,y-1)+.36)));
   for(let i=0;i<8;i++)for(const q of[118,-143])patch(q,q+.7,WL+1.4+i*.75,WL+1.7+i*.75,white,sd,.12)});
  const W=3.8*(3*.8-.2);hullNum('068',sd>0?103:103+W,13.2,3.8,blk0,sd,.12);hullNum('068',sd>0?103.4:103+W-.4,13.6,3.8,white,sd,.2);
  patch(-45,45,2.2,2.5,low,sd,1.1,12);
  [[-124,14,-88],[-133,6.4,-98]].forEach(([px,z,sx],i)=>{const py=3.6;bar([px,py,sd*z],[sx,py+1,sd*z*.95],.42,steel);[1,-1].forEach(d=>bar([px+3,py,sd*z],[px+3.6,py+4.4,sd*z+d*1.6],.26,low));const g=N(group(px,py,sd*z),'propeller_'+(i*2+(sd>0?1:2)));fuse(()=>{tube(.75,.5,2,mats.brass,-1.2,0,0,g);for(let k=0;k<5;k++){const q=group(0,0,0,g);q.rotation.x=k*PI*2/5;bx(.2,2.9,1.3,mats.brass,0,.35,0,q).rotation.y=.5}},g)});
  bx(4.4,7,.6,low,-141,2.4,sd*9)})}
// ---- flight deck: flat part, then the ramp as a curved slab
{const S=SB.filter(q=>q[0]<=RX),P=PT.filter(q=>q[0]<=RX).reverse().map(q=>[q[0],-q[1]]);plate([...S,...P],D-1.4,D,fd,root,0);
 const R=fine(SB.filter(q=>q[0]>=RX),3);surf(R.map(([x,e])=>{const r=[];for(let j=0;j<=6;j++)r.push([x,dy(x),lerp(-e,e,j/6)]);return r}),fd,root,true);
 const o=[],low2=([x,e])=>dy(x)-1.6;R.forEach((a,i)=>{const b=R[i+1];if(!b)return;SD.forEach(s=>{const q=[[a[0],low2(a),s*a[1]],[b[0],low2(b),s*b[1]],[b[0],dy(b[0]),s*b[1]],[a[0],dy(a[0]),s*a[1]]];s>0?quad(o,...q):quad(o,q[0],q[3],q[2],q[1])});quad(o,[a[0],low2(a),-a[1]],[b[0],low2(b),-b[1]],[b[0],low2(b),b[1]],[a[0],low2(a),a[1]])});const e=R[R.length-1];quad(o,[e[0],low2(e),e[1]],[e[0],low2(e),-e[1]],[e[0],dy(e[0]),-e[1]],[e[0],dy(e[0]),e[1]]);mesh(o,hullM);
 bx(4.6,1.6,36,hullM,-149.9,23.2,-1)}
// sloping galleries that carry the deck out from the hull
const drop=(x,E)=>{const h=half(clamp((x+149.5)/299),19);return Math.max(1.6,Math.min(8.2,Math.max(0,E-h)*.6))};
SD.forEach(s=>{const A=fine(s>0?SB:PT,6),yw=x=>dy(x)-(x>RX?1.5:3.4),rows=A.map(([x,E])=>{const y0=yw(x),yl=Math.max(y0-drop(x,E),Math.min(y0-.2,WL+(x-130)/.93+.15)),h=Math.min(E,zAt(Math.min(x,149),yl));return[[x,yl,s*(h-.15)],[x,y0,s*(E-.3)],[x,y0+.01,s*(E-.05)],[x,dy(x)-1.3,s*(E-.05)]]});
 for(let j=0;j<3;j+=2)surf(rows.map(r=>[r[j],r[j+1]]),j?hullM:side,root,s<0)});
// strips that follow the ramp; flat() keeps only the faces that can be seen from above
const flat=fn=>{const old=cap,L=cap=[];const r0=root,g0=group(0,0,0);root=g0;fuse(fn,g0);root=r0;cap=old;[...g0.children].forEach(o=>{const a=o.geometry.attributes.position.array,b=o.geometry.attributes.normal.array,P=[];for(let i=0;i<a.length;i+=9)if(b[i+1]>.5)for(let k=0;k<9;k++)P.push(a[i+k]);g0.remove(o);if(P.length)mesh(P,o.material,r0)});r0.remove(g0)};
const dl=(x0,z0,x1,z1,w,m,t=.15)=>{const n=Math.max(x0,x1)>RX?Math.max(1,Math.ceil(Math.abs(x1-x0)/5)):1;for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n),c=lerp(z0,z1,i/n),d=lerp(z0,z1,(i+1)/n),ya=dy(a),yb=dy(b),L=Math.hypot(b-a,d-c),o=bx(Math.hypot(L,yb-ya)+(n>1?.05:0),t+.05,w,m,(a+b)/2,(ya+yb)/2-.05,(c+d)/2);o.rotation.y=-Math.atan2(d-c,b-a);o.rotation.z=Math.atan2(yb-ya,L)}};
const dash=(x0,z0,x1,z1,w,on,off,m,t)=>{const L=Math.hypot(x1-x0,z1-z0);for(let s=0;s+on<=L+.01;s+=on+off)dl(lerp(x0,x1,s/L),lerp(z0,z1,s/L),lerp(x0,x1,(s+on)/L),lerp(z0,z1,(s+on)/L),w,m,t)};
// deck edge: slim team line, walkway with rails, nets, rafts and brackets
SD.forEach(s=>fine(s>0?SB:PT,24).forEach((a,i,A)=>{const b=A[i+1];if(!b)return;const dx=b[0]-a[0],dz=s*(b[1]-a[1]),L=Math.hypot(dx,dz),notch=a[1]<=ZI&&a[0]>-100&&a[0]<60||b[1]<=ZI&&b[0]>-100&&b[0]<60;if(notch||L<1)return;
 fuse(()=>{const n=a[0]>=RX?Math.ceil(L/5):1;for(let k=0;k<n;k++){const p=lerp(a[0],b[0],k/n),q=lerp(a[0],b[0],(k+1)/n),z0=s*lerp(a[1],b[1],k/n),z1=s*lerp(a[1],b[1],(k+1)/n),l=Math.hypot(q-p,z1-z0),h=dy(q)-dy(p),e=Math.hypot(l,h);
   for(const[hh,w,o,y,m]of[[.55,.3,0,-1.05,tm],[.1,.45,-.75,-.02,tm],[.22,.3,-.15,-.02,trim]]){const c=bx(e+.05,hh,w,m,(p+q)/2,(dy(p)+dy(q))/2+y,(z0+z1)/2+s*o);c.rotation.y=-Math.atan2(z1-z0,q-p);c.rotation.z=Math.atan2(h,l)}}});
 if(a[0]>=92)return;
 at(a[0],0,s*a[1],-Math.atan2(dz,dx),()=>{bx(L-.3,.16,1.4,deck,L/2,D-2.3,s*.8);bx(L-.3,.3,.14,trim,L/2,D-2.38,s*1.5);for(let x=1.2;x<L-.8;x+=3.2)bx(.14,.9,1.1,sup,x,D-3.05,s*.6).rotation.x=s*.5;
  rail([[.3,D-2.15,s*1.46],[L-.3,D-2.15,s*1.46]],1.1,wire,2.2,.045);
  for(let x=1.6;x<L-1.6;x+=2.6)if(R()<.52){bx(2.3,.08,.1,wire,x,D-.4,s*1.55);for(const q of[-1.1,-.4,.4,1.1])bx(.08,.08,1.6,wire,x+q,D-.38,s*.8)}
  for(let x=3+R()*3;x<L-7;x+=11+R()*5)for(let k=0;k<4;k++){tube(.36,.36,1.3,white,x+k*1.6-.65,D-3,s*.75,root,8);bx(.12,.9,.9,trim,x+k*1.6,D-3.2,s*.5)}})}));
// openings, doors, louvres and pipes on the gallery walls
SD.forEach(s=>{const RUN=s>0?[[-118,-62],[-42,16],[36,64]]:[[-106,-82],[-78,22]];RUN.forEach(([x0,x1])=>{fuse(()=>{for(let x=x0+2;x<x1-3;){const q=R(),w=q<.3?5+R()*4:1.2;if(x+w>x1-1)break;const c=x+w/2,z=s*(edgeZ(c,s)-.05),Y=D-3.35;
  if(q<.3){bx(w,1.7,.3,blk0,c,Y,z);bx(w+.4,.2,.6,trim,c,Y+1.7,z);for(const e of[-.5,.5])bx(.2,1.9,.5,trim,c+e*(w+.2),Y,z)}else if(q<.6){bx(1,1.8,.2,trim,c,Y,z);bx(.75,1.5,.28,sup,c,Y+.12,z)}else if(q<.8){bx(1.7,1,.2,trim,c,Y+.4,z);for(let k=0;k<3;k++)bx(1.5,.13,.3,dkg,c,Y+.55+k*.28,z)}else for(const e of[0,.5])bx(.16,1.9,.36,can,c+e,Y,z);x+=w+1.6+R()*4}});
 // ribs under the slope and large working openings low on the hull
 fuse(()=>{for(let x=x0+3;x<x1-2;x+=6.4){const E=edgeZ(x,s),yl=D-3.4-drop(x,E);bar([x,D-3.5,s*(E-.5)],[x,yl+.1,s*(zAt(x,yl)+.05)],.13,trim,root,4)}})})});
// ---- deck surface
const SA=Math.tan(7*PI/180),AZ=x=>1.5-(x+152)*SA,E0=(x,s)=>Math.min(edgeZ(x-.3,s),edgeZ(x+.3,s));
const dA=paint(0x3a4042),dB=paint(0x464c4d),worn=paint(0x34393b),skid=M(0x26282a),yel=M(0xa8955a);
flat(()=>{for(let x=-148;x<142;x+=9)for(let z=-36;z<32;z+=7){const q=R();if(q>.4)continue;const lo=Math.min(E0(x,1),E0(x+9,1)),lp=Math.min(E0(x,-1),E0(x+9,-1));if(z<-lp+1.4||z+7>lo-1.4||x>92&&x<104||x<30&&Math.abs(z+3.5-AZ(x+4.5))<16.5)continue;dl(x,z+3.5,x+9,z+3.5,7,q<.2?dA:dB,.03)}
 for(let x=-146;x<=150;x+=12){const a=E0(x,1)-1.2,b=E0(x,-1)-1.2;bx(.14,.06,a+b,seam,x,dy(x)-.01,(a-b)/2)}for(const z of[-14,14])dl(-150,z,120,z,.12,seam,.05)});
{const hw=12.2,x0=-150.5,x1=36;dl(x0,AZ(x0),x1,AZ(x1),hw*2-.6,worn,.07);
 flat(()=>{for(let i=0;i<56;i++){const x=-122+R()*46,l=8+R()*24,o=(R()<.5?-1:1)*(1.8+R()*2.2)+(R()-.5)*3;dl(x,AZ(x)+o,x+l,AZ(x+l)+o,.3+R()*.3,skid,.11)}});
 flat(()=>{for(const o of[-hw,hw])dl(x0,AZ(x0)+o,x1,AZ(x1)+o,.5,white);dash(x0+6,AZ(x0+6),x1,AZ(x1),.55,6,5,white);for(const o of[-hw-1.6,hw+1.6])dash(x0+5,AZ(x0+5)+o,x1-4,AZ(x1-4)+o,.28,1.6,2,yel);
  for(let k=-4;k<=4;k++)if(k)dl(x0+1,AZ(x0+1)+k*2.5,x0+9,AZ(x0+9)+k*2.5,.7,white);dl(x1,AZ(x1)-hw,x1,AZ(x1)+hw,.5,white);
  for(const o of[-6,6])dl(-104,AZ(-104)+o,-74,AZ(-74)+o,.9,white);
  // lines from the three launch spots to the lip
  dash(46,-8.6,150,-3.4,.5,5,4,yel);dash(46,9.6,150,3.4,.5,5,4,yel);dash(-34,-12.5,46,-8.6,.4,3,4,yel);dl(98,-21,150,-9.2,.32,white);dl(98,21,150,9.2,.32,white);dl(151.6,-7,151.6,7,.7,white);for(let z=-6;z<=6;z+=3)dl(144,z,150,z,.5,white);
  dash(38,17.4,90,16.6,.28,2,2,white);dash(-128,14.6,-66,10,.28,2,2,white);dash(-108,-22,-20,-31,.28,2,2,white);
  for(const[x0,x1]of[L1,L2])dash(x0-1,ZI-1.2,x1+1,ZI-1.2,.35,1.5,1.2,white)});
 // four arresting wires
 fuse(()=>[-112,-101,-90,-79].forEach(x=>{const g=group(x,0,AZ(x));g.rotation.y=Math.atan(SA);bx(.15,.15,26,steel,0,D+.05,0,g);for(const s of[-1,1]){bx(1.5,.3,1,trim,0,D-.02,s*13.2,g);for(const q of[3,7,10])bx(.5,.18,.14,steel,0,D-.02,s*q,g)}}))}
// helicopter circles, tie-downs, hatches
[[-46,-27.4],[-20,-30.4],[-74,-25.6]].forEach(([x,z])=>{ring(3.3,3.65,white,x,D+.16,z,root,28);bx(3.4,.17,.34,white,x,D-.02,z)});
flat(()=>{for(let x=-144;x<94;x+=6)for(let z=-33;z<=30;z+=5.2)if(z<E0(x,1)-2&&z>-E0(x,-1)+2)bx(.28,.13,.28,steel,x,D-.005,z)});
fuse(()=>{for(let i=0;i<48;i++){const x=-146+i*4.9,s=i%2?1:-1,z=s*(E0(x,s)-2.6-R()*2.6);if(s>0&&x>-36&&x<14)continue;bx(1+R()*.8,.12,1+R()*.6,i%3?trim:dkg,x,D-.02,z)}[[44,24],[-38.5,14],[-69,13],[88,-14],[60,-12]].forEach(([x,z])=>{bx(4.6,.14,3.4,trim,x,D-.02,z);bx(4.2,.18,3,dA,x,D-.02,z);for(const q of[-1,1])bx(.3,.22,2.6,dkg,x+q*1.2,D-.02,z)});for(let x=-140;x<92;x+=9)SD.forEach(s=>{const z=s*(E0(x,s)-1.6);if(!(s>0&&(x>-64&&x<40)))cy(.12,.15,.2,white,x,D-.02,z,root,8)})});
// twelve flush hatches over the heavy anti-ship missiles
for(let i=0;i<4;i++)for(let j=-1;j<2;j++)fuse(()=>{const g=group(64+i*7,D,j*4.7+.4);bx(5.4,.12,3.5,trim,0,-.02,0,g);bx(5,.16,3.1,lid,0,-.02,0,g);bx(4.8,.05,.1,dkg,0,.13,.8,g);bx(4.8,.05,.1,dkg,0,.13,-.8,g);for(const q of[-1,0,1])bx(.4,.12,.3,steel,-2.6,.02,q,g)},root);
// blast deflectors behind the launch spots, one raised
[[37,10,0],[37,-7.6,1],[-44,-12.4,0]].forEach(([x,z,up],i)=>at(x,D,z,0,()=>{bx(4.8,.1,9.6,blk0,1.2,-.02,0);for(let k=0;k<5;k++){const q=-3.8+k*1.9;if(up){const f=group(3.2,.08,q);f.rotation.z=PI-.95;bx(4,.2,1.75,sup,2,-.1,0,f);for(const e of[1,2,3])bx(.1,.3,1.7,trim,e,-.15,0,f);if(k%2)bar([.6,0,q],[1.9,1.7,q],.09,steel)}else{bx(4.2,.12,1.75,trim,1.2,0,q);bx(.1,.17,1.7,dkg,.6,0,q)}}},'jbd_'+(i+1)));
// ---- lifts and hangar openings: the forward one up, the after one down with a jet on it
const lift=(n,[a,b],y)=>{const c=(a+b)/2,w=12.2,z=ZI+w/2+.1;const g=at(c,y,z,0,()=>{const L=b-a-.4;bx(L,.3,w,dA,0,-.3,0);bx(L,1.1,w-.2,hullM,0,-1.4,0);bx(L,.55,.3,tm,0,-1,w/2);for(const q of[-7,-2.4,2.4,7])bar([q,-1.3,w/2-.6],[q,-5,-w/2+.5],.22,trim);for(const q of[-1,1])bx(.28,.08,w-1.2,white,q*(L/2-.5),-.02,0);bx(L-1,.08,.28,white,0,-.02,w/2-.6);rail([[-L/2+.2,-.1,w/2+.05],[L/2-.2,-.1,w/2+.05]],1.1,wire,2,.045)},'elevator_'+n);
 fuse(()=>{const Z=ZI-.3;bx(16.4,7,.7,blk0,c,17.6,Z);if(n==1)for(let k=0;k<9;k++)bx(1.72,6.8,.4,can,c-7.1+k*1.78,17.7,Z+.3);else[[-5.4,2,2.6],[-1.6,3.2,2],[4.8,2.2,3.4]].forEach(([q,h,w])=>bx(w,h,.2,can,c+q,17.7,Z+.4));bx(17.6,.5,1.4,trim,c,24.6,Z);bx(17.6,.4,1.4,trim,c,17.2,Z);for(const q of[-8.7,8.7]){bx(.8,12.5,1.3,trim,c+q,13.4,Z+.4);bx(.35,12.5,.5,sup,c+q*.95,13.4,Z+1.1)}});return g};
lift(1,L1,D);const LG=lift(2,L2,18.1);
// ---- aircraft
let ac=0;const S0={flatShading:false},jA=M(0x6b7d89,S0),jB=M(0x4c5d69,S0),jN=M(0x9ba3a4,S0),jZ=M(0x2c2c2b,S0),can2=M(0x23292c,{flatShading:false,roughness:.25});
const wheel=(x,z,r,w)=>{const o=cy(r,r,w,mats.rubber,x,0,z,root,10);o.rotation.x=PI/2;o.position.y=r};
// Su-33: 21.2 m long, wings and tailplanes folded to 7.4 m
const su33=(x,z,a,o={})=>{const oldR=root;if(o.p)root=o.p;at(x,o.p?0:D,z,a,()=>{const put=(k,f,m,...q)=>add(memo(k,f),m,...(q.length?q:[0,0,0]));
 put('s1',()=>body([[-6.5,2.95,.25,.5],[-2,3.15,.6,.9],[1.5,3.15,.75,.85],[4,3.05,.76,.7],[6,2.85,.7,.63],[7.7,2.58,.58,.56]]),jA);put('s2',()=>body([[7.7,2.58,.58,.56],[9.1,2.3,.36,.36],[10.55,1.98,.04,.04]],10),jN);
 put('s3',()=>body([[2.1,3.6,.12,.22],[3.6,3.75,.44,.42],[5,3.58,.46,.42],[6.5,3.12,.12,.22]],10),can2);put('s4',()=>flt([[5.4,.55],[3.2,1.2],[1.2,2.1],[-1,2.5],[-6.6,2.6],[-9,2.3],[-9,1.7],[-6.4,.4],[-6.4,-.4],[-9,-1.7],[-9,-2.3],[-6.6,-2.6],[-1,-2.5],[1.2,-2.1],[3.2,-1.2],[5.4,-.55]],.5),jA,0,2.5,0);
 put('s5',()=>body([[-10.6,2.75,.13,.15],[-6.3,2.85,.32,.42]],8),jB);put('s6',()=>flt([[2.4,1.3],[.6,2.15],[-2.6,2.5],[-1.4,1.1]],.04),jB,0,3.0,0);put('s7',()=>flt([[-3.6,-.9],[-2.6,-2.5],[-6.4,-2.5],[-5.8,-.7]],.04),jB,0,3.0,0);
 bx(.1,.5,.9,jB,-3.2,3.3,0);bx(.9,.05,.5,jZ,-.4,3.86,0);
 SD.forEach(s=>{put('n1',()=>body([[-8.8,2.15,.62,.6],[-5,2.1,.7,.68],[-1,1.9,.7,.66],[2,1.8,.6,.6]],10),jB,0,0,s*1.36);bx(3,1.15,1.12,jB,1.1,1.25,s*1.36);bx(.1,.95,.95,jZ,2.62,1.35,s*1.36);put('n2',()=>body([[-10,2.15,.44,.44],[-8.8,2.15,.6,.6]],10),jZ,0,0,s*1.36);
  put('w1'+s,()=>flt([[1.1,s*2.1],[-.4,s*3.6],[-4.7,s*3.6],[-5,s*2.2]],.2),jA,0,2.75,0);put('c1'+s,()=>flt([[3.4,s*1],[1.9,s*2.9],[1.1,s*2.9],[1.5,s*1.4]],.1),jB,0,2.98,0);
  const f=group(0,2.85,s*3.55);if(!o.open)f.rotation.x=-s*1.78;add(memo('w2'+s,()=>flt([[-.4,0],[-3.1,s*3.7],[-5,s*3.7],[-4.7,0]],.16)),jA,0,-.08,0,f);add(memo('w3'+s,()=>flt([[-1.6,s*1.3],[-2.6,s*2.6],[-4.8,s*2.6],[-4.7,s*.9]],.22)),jB,0,-.11,0,f);bx(2.6,.14,.14,jN,-4,-.07,s*3.75,f);
  const v=group(-5.2,2.8,s*2.25);v.rotation.x=-s*.02;add(memo('v1',()=>upr([[0,0],[-2.3,3.1],[-3.7,3.1],[-3.5,0]],.14)),jA,0,0,0,v);add(memo('v2',()=>upr([[-1.5,2],[-2.3,3.11],[-3.71,3.11],[-3.64,2]],.18)),o.c?tm:jB,0,0,0,v);
  const t=group(0,2.55,s*2.65);if(!o.open)t.rotation.x=-s*1.42;add(memo('t1'+s,()=>flt([[-6.6,0],[-8.9,s*2.6],[-10.1,s*2.6],[-9.7,0]],.12)),jB,0,-.06,0,t);
  bx(2.4,.18,.3,jN,-2.6,2.45,s*3.1);bar([-1.3,2.5,s*2.1],[-1.3,.5,s*2.2],.1,jN);wheel(-1.3,s*2.3,.5,.34);wheel(6.1,s*.2,.31,.2)});bar([6.1,2.4,0],[6.1,.35,0],.08,jN);
 if(o.m)[-1,1].forEach(s=>{tube(.11,.11,3.6,jN,-3.4,2.18,s*3.1,root,8);tube(.17,.17,4,jN,-3.6,1.15,s*.0+s*.32,root,8)})},'aircraft_'+(++ac));root=oldR};
// Ka-27 at its true size, blades folded aft
const helo=(x,z,a)=>{const n=++ac,g=ka27(x,D,z,a,n)};
[-130.5,-120,-109.5,-99,-88.5,-78].forEach((x,i)=>su33(x,E0(x,1)-10.6,2.14,{c:i==0,m:i%2}));
[46,56.5,67,77.5].forEach((x,i)=>su33(x-1,E0(x,1)-10.4,1.05,{c:i==3,m:i%2==0}));
[-20.5,-9.5,1.5].forEach((x,i)=>su33(x,8.4,.92,{c:i==1,m:i%2==0}));
su33(0,-.9,PI/2,{p:LG});su33(50,-8.3,-.05,{open:1,c:1,m:1});
[[60,-19.6],[73,-18.6],[86,-17.9]].forEach(([x,z])=>helo(x,z,-.35));
// deck tractors, trolleys, crane truck, fire truck
const yT=paint(0x857748),wT=paint(0xa3a7a4),rT=paint(0x7c4236);
const tug=(x,z,a,m)=>at(x,D,z,a,()=>{bx(4.2,.75,2,m,0,.35,0);bx(1.3,.4,1.5,blk0,-.5,1.05,0);bx(1.2,.35,1.8,m,1.3,1.05,0);bx(.6,.1,.3,dkg,2.3,.5,0);for(const q of[-1.3,1.3])SD.forEach(s=>wheel(q,s*.95,.42,.34))});
[[-34.6,3.8,.4],[-40,24,1.4],[-68,20,.3],[-125,9.6,.5],[-94,8.6,.2],[12.5,5,.5],[38,25,1.3],[41,20,.2],[88,16,.1],[52,-19.6,-.2],[-88,-27.4,-.2],[-6,-32.5,.05]].forEach(([x,z,a],i)=>tug(x,z,a,i%4==1?wT:yT));
fuse(()=>{for(let i=0;i<9;i++){const x=-28+i*2.1+(i>4?26:0),z=17.4;bx(1.5,.2,.9,trim,x,D+.3,z);for(const q of[-.5,.5])bx(.3,.34,1,blk0,x+q,D-.02,z);tube(.17,.17,1.9,can,x-.9,D+.7,z,root,8)}for(let i=0;i<8;i++){const x=-68+i%4*1.9-1,z=25.4+(i>>2)*2;bx(1.5,1.1,1.4,i%3?trim:dkg,x,D-.02,z)}});
at(-31,D,-33.4,.04,()=>{bx(8.6,1,2.7,yT,0,.75,0);for(const q of[-3,0,3])SD.forEach(s=>wheel(q,s*1.2,.7,.5));bx(3.2,1.5,2.2,yT,-.6,1.7,0);bx(1.3,1.4,1,gl,2.6,1.7,.6);SD.forEach(s=>{bar([-1,3.3,s*.4],[7.2,2.9,s*.25],.1,yT);bar([-1,2.6,s*.4],[7.2,2.5,s*.25],.1,yT)});for(let k=0;k<8;k++)bar([-1+k,3.2-k*.05,.35],[k,2.6,-.35],.05,yT)});
at(-37,D,18.4,PI/2,()=>{bx(5.4,1.4,2,rT,0,.5,0);bx(1.3,.8,1.8,gl,1.6,1.8,0);bx(3,.4,1.6,dkg,-.8,1.85,0);for(const q of[-1.7,1.7])SD.forEach(s=>wheel(q,s*.9,.45,.36))});
// ---- island: long slab-sided block, bridge band, raked funnel, tower with four flat radar faces
{fuse(()=>{const rows=[];for(let x=-38;x<=16;x+=6){const E=33.4,yl=17.4;rows.push([[x,yl,zAt(x,yl)-.2],[x,22.6,E],[x,22.62,E],[x,D+.02,E]])}surf(rows,hullM,root,false);SD.forEach(k=>{const x=k>0?16:-38,o=[],q=[[x,17.4,zAt(x,17.4)-.2],[x,22.6,33.4],[x,D+.02,33.4],[x,D+.02,20]];k>0?(o.push(...q[0],...q[2],...q[1]),o.push(...q[0],...q[3],...q[2])):(o.push(...q[0],...q[1],...q[2]),o.push(...q[0],...q[2],...q[3]));mesh(o,hullM)});bx(54,.14,3,deck,-11,D-.02,31.9);bx(54,.55,.3,tm,-11,D-1.05,33.35)});
 rail([[-38,D+.1,33.2],[16,D+.1,33.2]],1.1,wire,2.2,.045);
 const IG=N(group(-3.5,0,25.6),'island'),old=root;root=IG;
 const T1=blk(-32,15.4,5.3,D-.1,32.6,sup,.2,.5,.2,1.4),T2=blk(-30.6,12.6,4.9,32.6,38,sup,.3,.5,.2,1.4),T3=blk(-11,14.2,6,38,42,sup,.2,-.5,-.12,1.9),T3b=blk(-31,-11,4.6,38,41.2,sup,.4,0,.2,0),T4=blk(-9.4,8.6,4.9,42,52.6,sup,1,1.2,.7,1.6),T5=blk(-2,6.2,3,52.6,56,sup,.3,.5,.3,.9);
 [T1,T2,T3,T3b,T4,T5].forEach(b=>roof(b,deck,.1,.25));
 walls(T1,-30.4,13.6,{ports:[1.8,4.8],doors:[-27,-13,1,10],st:2.5,louv:[[-20,29.4,3,1.6],[-6,29.4,3,1.6]],belt:3.3});walls(T2,-29,11,{ports:[1.7,4],doors:[-24,-3],st:2.5,louv:[[-19,33.6,2.8,1.7],[4,33.6,2.4,1.5]],belt:2.9});walls(T3b,-29.6,-12.4,{ports:[1.8],doors:[-26],dress:0});walls(T5,-.6,5,{ports:[1.8],doors:[3],dress:0});
 strip(T3,'F',-3.8,3.8,8,39.9,1.25,trim);cornerGlass(T3,39.9,1.25);['S','P'].forEach(f=>{strip(T3,f,-2,11.8,13,39.9,1.25,trim);door(T3,f,-5,38.15);louv(T3,f,-8.4,39.4,2.4,1.5)});strip(T2,'F',-3.2,3.2,7,35.5,1.1,trim);row(T1,'F',-3.4,3.4,6,30.6,.45,.45,gl,.14);
 // flat radar faces: tall octagonal plates on all four sides, small panels beside them
 const pan=(f,u,y,w,h)=>{const c=w*.24;fuse(()=>{const cz=f=='S'?1:-1,Y=y+h/2,g=f=='F'||f=='A'?group(f=='F'?T4.F(Y):T4.A(Y),Y,u):group(u,Y,cz*T4.Z(Y));g.rotation.y=f=='F'?0:f=='A'?PI:-cz*PI/2;const q=group(0,0,0,g);q.rotation.z=f=='F'?Math.atan(1.2/10.6):f=='A'?Math.atan(1/10.6):Math.atan(.7/10.6);
  const oct=(k)=>{const W=w/2*k,Hh=h/2*k,C=c*k;return[[-Hh+C,-W],[Hh-C,-W],[Hh,-W+C],[Hh,W-C],[Hh-C,W],[-Hh+C,W],[-Hh,W-C],[-Hh,-W+C]]};const pl=(k,t,m)=>{const g2=flt(oct(k),t);g2.rotateZ(-PI/2);add(g2,m,-.02,0,0,q)};pl(1,.3,trim);pl(.91,.42,dome);
  for(let i=-3;i<=3;i++){bx(.06,h*.84,.06,trim,.42,-h*.42,i*w*.12,q);bx(.06,.06,w*.84,trim,.42,i*h*.12,0,q)}},root)};
 pan('S',-.2,43.4,7.8,8);pan('P',-.2,43.4,7.8,8);pan('F',0,43.6,5.6,7.4);pan('A',0,43.6,5.6,7.4);
 SD.forEach(s=>{const f=s>0?'S':'P';fuse(()=>{for(const y of[43.6,46.4,49.2]){hang(T4,f,-6.4,y,1.5,1.8,trim,.2);hang(T4,f,-6.4,y+.2,1.1,1.4,arr,.3);hang(T4,f,5.9,y,1.3,1.8,trim,.2);hang(T4,f,5.9,y+.2,.95,1.4,arr,.3)}});
  // walkways that ring the block
  fuse(()=>{bx(44,.14,1.2,trim,-9,32.5,s*5.3);bx(24,.14,1.4,trim,1.4,37.95,s*5.4);for(let x=-30;x<12;x+=3)bar([x,32.5,s*5.8],[x,31.6,s*5.1],.07,trim)});rail([[-31,32.62,s*5.86],[13,32.62,s*5.86]],1.05,wire,2,.04);
  rail([[13.6,42.1,s*3.4],[11.9,42.1,s*5.8],[-10.6,42.1,s*5.8]],1.05,wire,1.9,.04);rail([[5.4,56.1,0],[5.4,56.1,s*2.5],[-1.5,56.1,s*2.5],[-1.5,56.1,0]],1,wire,1.4,.04);
  wing(8.4,37.95,5.9,8.6,s,4.6);light(7,38.15,s*7.8,s);light(10,38.15,s*7.4,s);
  podkat(11.2,42.1,s*3.4,-s*.4);radome(-8.9+.2,42.1,s*5.05,.75,.5);bells(2.6,38.1+4,s*5.5,3,1.5,s,.42);tilt(-29,41.3,s*3.2,-s*2.2,1);radome(-13,41.3,s*3.6,.9,.6);decoy(12.6,33,s*0+s*6.0,-s*1.5);
  whip(-10,42.1,s*5.6,9,-1,s*2.2);whip(12.6,42.1,s*5.2,7,.8,s*1.8);whip(-30.6,38.1,s*4.4,9,-1.6,s*2.4)});
 bx(.9,.08,8.4,tm,12.4,42.14,0);bx(4.6,.08,1.1,tm,-26.6,41.32,0);
 // number on both sides
 SD.forEach(s=>{const g=group(-10,27.2,s*5.24);if(s<0)g.rotation.y=PI;fuse(()=>segs('068',3.6,(a,b,c,d)=>{bx(b-a,d-c,.18,white,(a+b)/2-3.2,c,0,g)}),g)});
 // funnel
 const FN=blk(-26.4,-13,3.9,41.2,50.4,sup,2.6,1,.5,1.5),FT=blk(-23.6,-14.1,3.3,50.3,52.4,blk0,.5,.3,.1,1.2);bx(7.4,.3,5.2,blk0,-18.8,52.3,0);
 fuse(()=>{[-21.6,-18.8,-16].forEach(x=>SD.forEach(s=>{cy(.95,1.02,1.1,dkg,x,52.4,s*1.3,root,14);cy(.8,.8,.08,blk0,x,53.42,s*1.3,root,14)}));['S','P'].forEach(f=>{for(let i=0;i<8;i++)hang(FN,f,-22.4+i*1.05,46.4,.72,2.4,dkg,.16);[44.8,49.6].forEach(y=>hang(FN,f,-18.7,y,9,.12,trim,.24));louv(FN,f,-21.4,42,3.4,1.8);door(FN,f,-15.6,41.3);hang(FN,f,-18.7,45.2,8.6,.6,tm,.14)});louv(FN,'A',0,42.6,3.6,2.6);louv(FN,'F',0,42.6,3.6,2.6)});ladder(-26.2,41.3,44,1.4);
 // tower top: rotating air search radar aft, drum-shaped beacon and pole mast
 cy(1,1.3,1.6,sup,-5,52.5,0,root,16);search3d(-5,54,0,1.55,.5);
 fuse(()=>{cy(2,2.4,.8,trim,2,56,0,root,20);cy(2.05,2.05,3.6,dome,2,56.7,0,root,24);[57.4,58.4,59.4].forEach(y=>cy(2.12,2.12,.12,trim,2,y,0,root,24));cy(1.5,2.05,.6,sup,2,60.2,0,root,20);for(let i=0;i<8;i++){const a=i*PI/4;bx(.12,3.4,.12,trim,2+Math.cos(a)*2.08,56.8,Math.sin(a)*2.08)}
  cy(.3,.5,6.6,trim,2,60.6,0,root,12);cy(.12,.2,2.6,dkg,2,67,0,root,8);bx(3,.12,2.6,trim,2,63.3,0)});yard(2,62.4,5.4,.7);yard(2,65.2,3.6,.5);bars(3.1,63.4,0,2.4,.3);bars(12.2,42.1,0,2.8,-.4);
 SD.forEach(s=>{radome(5.4,52.65,s*2.6,.55,.45);radome(-1.4,52.65,s*3.4,.55,.45)});
 clutter(-29.6,-27.4,-2,2,41.3,2);clutter(-12.6,-11.2,-2.6,2.6,41.3,2);
 root=old;
 fuse(()=>{for(let i=0;i<6;i++){const x=-34+i*8.6;box2(x,D,32.6-.4,1.8,1.4,.9);raft(x+3,D,32.2,white);raft(x+4.7,D,32.2,white)}})}
// ---- weapon sponsons: gun and missile mounts with round launcher hatches, all below deck level
const spon=(x0,x1,s,Z,y,fn)=>{fuse(()=>{const c=(x0+x1)/2,e=x=>Math.min(edgeZ(x,s),zAt(x,y)+4)-1.2,q=[[x0,s*e(x0)],[x1,s*e(x1)],[x1-1.6,s*Z],[x0+1.6,s*Z]],P=s>0?q:q.slice().reverse();const yl=y-6.4,k=[[x0+2,s*(zAt(x0+2,yl)-.3)],[x1-2,s*(zAt(x1-2,yl)-.3)],[x1-2.4,s*(zAt(x1-2,yl)+.6)],[x0+2.4,s*(zAt(x0+2,yl)+.6)]];
  frustum(s>0?k:k.slice().reverse(),P,yl,y-1.1,side);frustum(P,P,y-1.12,y,sup);const i2=[[x0+.4,s*(e(x0)+.1)],[x1-.4,s*(e(x1)+.1)],[x1-1.8,s*(Z-.3)],[x0+1.8,s*(Z-.3)]];plate(s>0?i2:i2.slice().reverse(),y-.02,y+.08,deck,root,0)});rail([[x0+.2,y+.05,s*(edgeZ(x0,s)+1.4)],[x0+1.7,y+.05,s*(Z-.15)],[x1-1.7,y+.05,s*(Z-.15)],[x1-.2,y+.05,s*(edgeZ(x1,s)+1.4)]],1.1,wire,1.8,.045);fn(y+.08)};
SD.forEach(s=>{
 spon(74,103,s,32.4,20.6,y=>{kashtan(97.6,y,s*29.4,-s*.5);kashtan(91.6,y,s*29.8,-s*1.1);for(let i=0;i<3;i++)for(let j=0;j<2;j++)drum(78.6+i*3.1,y,s*(28.1+j*2.7),1.2,i+j*2);tilt(87.6,y,s*30.8,-s*1,.9)});
 const o=s>0?31.6:35.2;spon(-146,-118,s,s>0?33.2:35.6,20.6,y=>{kashtan(-140.4,y,s*(o-2.6),-s*2.2);kashtan(-134.6,y,s*(o-.4),-s*1.9);for(let i=0;i<3;i++)drum(-129.6+i*3.1,y,s*(o+.1),1.2,i);tilt(-143,y,s*(o-4.4),-s*2.4,.8)})});
[[-72,1,2.0],[-104,1,1.7],[56,1,1.1],[-96,-1,1.8],[6,-1,1.5],[46,-1,1.1]].forEach(([x,s,a])=>{const Z=Math.min(37.2,edgeZ(x,s)+(edgeZ(x,s)<34?3.2:1.4)),i=edgeZ(x,s)-1;fuse(()=>{bx(4.4,.4,Z-i,sup,x,21,s*(Z+i)/2);bx(4.2,.08,Z-i-.1,deck,x,21.38,s*(Z+i)/2);for(const q of[-1.8,1.8])bar([x+q,21.05,s*(Z-.3)],[x+q,18.6,s*(i-2.4)],.16,trim)});rail([[x-2.1,21.4,s*i],[x-2.1,21.4,s*(Z-.1)],[x+2.1,21.4,s*(Z-.1)],[x+2.1,21.4,s*i]],1,wire,1.4,.04);ak630(x,21.42,s*(Z-1.5),-s*a)});
// ---- landing aids, boats under the overhang, stern gallery, aerials
at(-58,D-1.6,-37.2,0,()=>{bx(4,.2,2,trim,0,0,.6);bx(.5,2.6,.9,trim,0,.1,.2);bx(.4,2,4.2,dkg,0,1.8,.4);for(const q of[-1.4,-.7,0,.7,1.4])bx(.1,.4,.4,gl,-.22,2.6,.4+q)});
at(-118,D-1.6,-33.6,0,()=>{bx(4.6,.2,2.4,trim,0,0,0);bx(4.4,1.9,.14,dkg,0,.1,.9);rail([[-2.2,.2,-1.1],[2.2,.2,-1.1]],1,wire,1.4,.04)});
for(const[x,s]of[[-92,1],[-79,1],[52,1],[-66,-1],[-52,-1],[16,-1],[30,-1]]){const z=zAt(x,15.4);fuse(()=>{bx(12,.25,5.6,trim,x,14.4,s*(z+2.5));for(const q of[-4,0,4])bar([x+q,14.4,s*(z+5)],[x+q,12,s*(zAt(x+q,12)+.05)],.14,trim);bx(11.6,4.4,.3,blk0,x,14.7,s*(z+.05))});rail([[x-5.9,14.6,s*(z+5.2)],[x+5.9,14.6,s*(z+5.2)]],1,wire,1.8,.045);boat(x,14.6,s*(z+3),s,9.4)}
fuse(()=>{const x=-149.6;bx(.8,4.8,27,blk0,x,17,0);for(const z of[-13.8,-6.9,0,6.9,13.8])bx(1.3,5.2,.7,trim,x-.1,16.8,z);bx(1.4,.5,28.4,trim,x-.1,21.8,0);bx(2.4,.35,28.4,trim,x-.6,16.6,0);for(const[z,w,h]of[[-10.4,2.6,2.4],[-3.6,3.2,1.8],[3.4,2,3],[10.4,3,2.2]])bx(.3,h,w,can,x-.5,17,z);for(let k=0;k<6;k++)bx(.4,.8,.8,blk0,x-.05,12.8,-11+k*4.4);for(const z of[-15.2,15.2])for(let k=0;k<9;k++)bx(.3,.1,.8,trim,x-.15,11.6+k*.6,z);bx(.3,.55,33,tm,-152.4,D-1.05,-1.3);
 for(let z=-18;z<=15;z+=3)bx(.5,.5,.5,trim,-152.5,D-1.7,z);bx(1,.05,26,yel,-151.4,D,-1.3)});rail([[-151.3,16.9,-14],[-151.3,16.9,14]],1.1,wire,1.8,.045);
for(const[x,s]of[[62,1],[41,1],[-66,1],[-106,1],[34,-1],[14,-1],[-10,-1],[-38,-1],[-88,-1]]){const z=s*(E0(x,s)+1);whip(x,D-2.2,z,11,-1.6,s*.7)}
} });
