registerVehicle({id:'au-canberra',nation:'Australia',name:'Canberra class',role:'Landing helicopter dock with ski-jump and well deck',naval:true,draft:7.2,build(K){
// ---- small toolbox ----
const {THREE:T,root,mats,M,paint,add,box,group}=K, team=mats.team, G={}, N={}, PI=Math.PI;
const geo=(k,f)=>G[k]||(G[k]=f()), name=(g,n)=>{N[n]=(N[n]||0)+1;g.name=n+'_'+N[n];return g;};
const bx=(w,h,d,m,x,y,z,p=root)=>add(geo('b'+[w,h,d],()=>Math.min(w,h,d)>1?box(w,h,d,.08):new T.BoxGeometry(w,h,d)),m,x,y,z,p);
const cy=(a,b,h,s,m,x,y,z,p=root,ax='y')=>{const o=add(geo('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s)),m,x,y,z,p);if(ax==='x')o.rotation.z=PI/2;if(ax==='z')o.rotation.x=PI/2;return o;};
const ball=(r,m,x,y,z,p=root)=>add(geo('s'+r,()=>new T.SphereGeometry(r,12,8)),m,x,y,z,p);
const ring=(r,w,h,m,x,y,z,p=root)=>add(geo('r'+[r,w,h],()=>{const s=new T.Shape();s.absarc(0,0,r,0,PI*2);const o=new T.Path();o.absarc(0,0,r-w,0,PI*2,true);s.holes.push(o);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:12});g.rotateX(-PI/2);return g;}),m,x,y,z,p);
const tris=(pos,m,p=root)=>{const g=new T.BufferGeometry(),n=pos.length/3,uv=new Float32Array(n*2);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();for(let i=0;i<n;i++){uv[i*2]=pos[i*3]+pos[i*3+2]*.7;uv[i*2+1]=pos[i*3+1]+pos[i*3+2]*.7;}g.setAttribute('uv',new T.BufferAttribute(uv,2));return add(g,m,0,0,0,p);};
// solid from 4 bottom + 4 top corners
const hex=(q,m,p)=>{const c=[0,1,2].map(i=>q.reduce((a,b)=>a+b[i],0)/8),o=[];
  for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[0,1,2],[0,2,3]]){const [a,b,d]=t.map(i=>q[f[i]]),u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    const s=n[0]*(a[0]+b[0]+d[0]-3*c[0])+n[1]*(a[1]+b[1]+d[1]-3*c[1])+n[2]*(a[2]+b[2]+d[2]-3*c[2]);s<0?o.push(...a,...d,...b):o.push(...a,...b,...d);}
  return tris(o,m,p);};
// tapered block: bottom rect [x0,x1,z0,z1] at y0, top rect at y1
const RC=[[0,2],[1,2],[1,3],[0,3]], taper=(b,t,y0,y1,m,p)=>hex([...RC.map(([i,j])=>[b[i],y0,b[j]]),...RC.map(([i,j])=>[t[i],y1,t[j]])],m,p);
// rounded body through sections [x, centreY, halfHeight, halfWidth], x ascending
const loft=(S,m,p,e=.75,n=12,z=0)=>{const f=v=>Math.sign(v)*Math.abs(v)**e,R=S.map(s=>[...Array(n)].map((_,i)=>{const a=(i+.5)/n*PI*2;return [s[0],s[1]+s[2]*f(Math.sin(a)),z+s[3]*f(Math.cos(a))];})),o=[],l=R[R.length-1];
  for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;o.push(...R[i][j],...R[i+1][j],...R[i+1][k],...R[i][j],...R[i+1][k],...R[i][k]);}
  for(let j=1;j<n-1;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);o.push(...l[0],...l[j+1],...l[j]);}
  return tris(o,m,p);};
const bar=(a,b,w,m,p=root)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),l=A.distanceTo(B).toFixed(1),o=add(geo('k'+w+l,()=>new T.BoxGeometry(w,w,+l+.05)),m,0,0,0,p);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),B.sub(A).normalize());return o;};
const rail=(P,y,m,p=root,step=4.4,h=1.15)=>{for(let i=0;i<P.length-1;i++){const [a,b]=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/step));for(const k of [.55,1])bar([a[0],y+h*k,a[1]],[b[0],y+h*k,b[1]],.09,m,p);for(let j=i?1:0;j<=n;j++)bx(.1,h,.1,m,a[0]+(b[0]-a[0])*j/n,y+h/2,a[1]+(b[1]-a[1])*j/n,p);}};
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
// each stroke of a number as [x0,x1,y0,y1]
const strokes=(str,h)=>{const t=h*.13,w=h*.52,o=[];[...str].forEach((c,i)=>{const X=i*h*.72;for(const s of SEG[c])o.push(({a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,h/2-t/2,h/2+t/2],b:[w-t,w,h/2,h],c:[w-t,w,0,h/2],f:[0,t,h/2,h],e:[0,t,0,h/2]})[s].map((v,k)=>k<2?v+X:v));});return o;};
const deckNum=(str,h,x,y,z,m,stern)=>{const g=group(x,y,z),W=(str.length-1)*h*.72+h*.52;if(stern)g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)));for(const [a,b,c,e] of strokes(str,h))bx(+(b-a).toFixed(2),.3,+(e-c).toFixed(2),m,(a+b)/2-W/2,.1,h/2-(c+e)/2,g);return g;};
// ---- hull: H = {d, top, xs, xb(y), w0(u), w1(u), yb(u), fl} ----
const mkHull=H=>{
  const L=H.xb,U=[0,.05,.1,.16,.22,.3,.4,.5,.58,.64,.7,.75,.8,.84,.88,.91,.94,.97,1];
  const W=(u,y)=>{if(y>=H.d){const k=Math.min(1,(y-H.d)/(H.top-H.d))**H.fl;return H.w0(u)*(1-k)+H.w1(u)*k;}const b=H.yb(u),t=Math.min(1,Math.max(0,(y-b)/(H.d-b))*1.7);return H.w0(u)*(.68+.32*Math.sqrt(1-(1-t)**2));};
  const X=(u,y)=>H.xs+u*(L(y)-H.xs), Z=(x,y)=>W(Math.max(0,Math.min(1,(x-H.xs)/(L(y)-H.xs))),y);
  const skin=(lv,m,bottom)=>{const o=[],q=(a,b,c,d,f)=>f?o.push(...a,...b,...c,...a,...c,...d):o.push(...a,...c,...b,...a,...d,...c),P=(u,y,s)=>[X(u,y),y,s*W(u,y)];
    for(let i=0;i<U.length-1;i++){const a=U[i],b=U[i+1];for(let j=0;j<lv.length-1;j++)for(const s of [1,-1])q(P(a,lv[j](a),s),P(b,lv[j](b),s),P(b,lv[j+1](b),s),P(a,lv[j+1](a),s),s>0);if(bottom)q(P(a,lv[0](a),1),P(b,lv[0](b),1),P(b,lv[0](b),-1),P(a,lv[0](a),-1),false);}
    for(let j=0;j<lv.length-1;j++)q(P(1,lv[j](1),1),P(1,lv[j](1),-1),P(1,lv[j+1](1),-1),P(1,lv[j+1](1),1),true);
    return tris(o,m);};
  // raised patch following the hull side; t narrows the lower edge (rust streaks)
  const patch=(x0,x1,y0,y1,out,m,s,t=0)=>{const f=(x,y,k)=>[x,y,s*(Z(x,y)+k)],a=x0+t,b=x1-t;return hex([f(a,y0,-.4),f(b,y0,-.4),f(b,y0,out),f(a,y0,out),f(x0,y1,-.4),f(x1,y1,-.4),f(x1,y1,out),f(x0,y1,out)],m);};
  const both=(...a)=>{patch(...a,1);patch(...a,-1);};
  const num=(str,x,y,h,m,out=.3)=>{for(const s of [1,-1]){const w=(str.length-1)*h*.72+h*.52;for(const [a,b,c,e] of strokes(str,h))s>0?patch(x-w/2+a,x-w/2+b,y+c,y+e,out,m,s):patch(x+w/2-b,x+w/2-a,y+c,y+e,out,m,s);}};
  return {W,X,Z,skin,patch,both,num};};
// ---- shared small materials (muted) ----
const white=M(0xc4c6c0),yel=M(0x8c8060),blk=M(0x202324),org=M(0x9a5834),red=M(0x74382f),glass=M(0x1c2c34,{roughness:.35}),steel=M(0x44494a,{roughness:.75}),lite=M(0x959c9a),bronze=M(0x85703f,{roughness:.55}),rub=mats.rubber,rust=M(0x7b6a59),rl=M(0x79827f);
// ---- aircraft (nose +X, wheels at y=0, true metres; scale the group) ----
const heliAt=(x,y,z,r,s,p=root)=>{const g=name(group(x,y,z,p),'aircraft');g.rotation.y=r;g.scale.set(s,s,s);return g;};
const rotor=(p,x,y,z,R,n,ch,o={})=>{const g=name(group(x,y,z,p),'rotor');cy(.35,.45,.4,8,steel,0,0,0,g);for(let i=0;i<n;i++){const h=group(0,.08,0,g);h.rotation.y=o.fold?PI+(i-(n-1)/2)*.13:(o.a||.4)+i*PI*2/n;h.rotation.z=-.02;bx(R-.8,.09,ch,blk,R/2-.4,0,0,h);bx(.8,.1,ch,yel,R-.5,0,0,h);bx(1.4,.2,.25,steel,.8,0,0,h);}return g;};
const tailRotor=(p,x,y,z,R)=>{const g=name(group(x,y,z,p),'rotor');cy(.16,.16,.4,6,steel,0,0,0,g,'z');for(let i=0;i<4;i++){const h=group(0,0,.12,g);h.rotation.z=i*PI/2+.4;bx(R,.24,.08,blk,R/2,0,0,h);}};
const wheel=(p,x,z,r=.42,top=1)=>{cy(r,r,.32,10,rub,x,r,z,p,'z');bx(.16,top,.16,steel,x,r+top/2,z*.93,p);};
const hawk=(p,c,c2,fold)=>{
  loft([[-4.6,2.1,.7,.7],[-3,1.9,1.05,1.1],[2.4,1.85,1.1,1.15],[4,1.65,.9,1],[5.1,1.4,.6,.75],[5.6,1.3,.3,.4]],c,p);
  loft([[-10.6,2.7,.26,.18],[-4,2.25,.65,.6]],c,p);loft([[-3.8,3.1,.3,.7],[-2.4,3.25,.5,1.05],[1.4,3.25,.45,.95],[2.3,2.95,.25,.6]],c2,p);
  hex([[2.6,2.1,-1.1],[4.55,1.9,-.82],[4.55,1.9,.82],[2.6,2.1,1.1],[2.2,2.9,-.8],[2.9,2.78,-.7],[2.9,2.78,.7],[2.2,2.9,.8]],glass,p);bx(1.9,.08,.12,c,3.6,2.4,0,p).rotation.z=-.5;
  for(const s of [1,-1]){bx(1.8,1.3,.1,c2,-.4,1.85,s*1.16,p);bx(.6,.5,.12,glass,-.8,2.2,s*1.19,p);bx(.6,.5,.12,glass,.1,2.2,s*1.19,p);bx(.7,.6,.12,glass,1.75,2.2,s*1.13,p);cy(.28,.34,.9,8,blk,-3.8,3.2,s*.68,p,'x');cy(.3,.3,.15,8,blk,1.3,3.3,s*.72,p,'x');wheel(p,2.3,s*1.35);bx(.9,.25,.4,c2,2.2,1.1,s*1.15,p);bx(1,.12,2,c,-10.1,2.75,s*1,p);cy(.24,.24,2,8,c2,-1.8,1.3,s*1.5,p,'x');bx(.3,.2,.6,c2,-1.8,1.4,s*1.25,p);}
  hex([[-11.4,2.5,-.13],[-9.6,2.5,-.13],[-9.6,2.5,.13],[-11.4,2.5,.13],[-12.4,4.9,-.1],[-11.4,4.9,-.1],[-11.4,4.9,.1],[-12.4,4.9,.1]],c,p);bx(.8,.4,.27,team,-11.75,4.5,0,p);
  wheel(p,-9.2,0,.3,1.7);tailRotor(p,-11.8,4.6,.25,1.5);cy(.18,.3,.8,6,steel,0,3.85,0,p);rotor(p,0,4.2,0,8.2,4,.55,{fold});};
const chinook=(p,c,c2)=>{
  loft([[-7.6,2.5,.75,1.45],[-6.5,2.15,1.2,1.7],[5,2.1,1.25,1.7],[6.6,1.95,1.05,1.5],[7.8,1.65,.65,1],[8.2,1.55,.3,.5]],c,p,.55);
  hex([[5.8,2.3,-1.5],[7.6,2.05,-1],[7.6,2.05,1],[5.8,2.3,1.5],[5.3,3.2,-1.1],[6.3,3.05,-.9],[6.3,3.05,.9],[5.3,3.2,1.1]],glass,p);bx(1.6,.08,.12,c,6.8,2.65,0,p).rotation.z=-.7;
  taper([3.6,7,-.9,.9],[4.6,6.4,-.55,.55],3,4.4,c2,p);taper([-8.2,-4,-.95,.95],[-7.9,-5.4,-.55,.55],3,5.9,c,p);bx(1.2,.35,1.16,team,-6.8,5.4,0,p);bx(6.5,.4,1.1,c2,-.6,3.4,0,p);for(let i=0;i<4;i++)bx(.25,.15,1.7,c2,-3+i*1.8,3.37,0,p);
  for(const s of [1,-1]){loft([[-5.8,1.4,.4,.3],[-5,1.3,.65,.6],[4,1.3,.65,.6],[4.8,1.4,.4,.3]],c2,p,.7,8,s*1.8);cy(.55,.5,2.2,10,c2,-5.4,3.9,s*1.4,p,'x');cy(.4,.4,.3,10,blk,-6.6,3.9,s*1.4,p,'x');cy(.42,.42,.3,10,steel,-4.3,3.9,s*1.4,p,'x');for(let i=0;i<5;i++)cy(.26,.26,.14,8,glass,-3.4+i*1.6,2.6,s*1.71,p,'z');wheel(p,3.6,s*1.8,.45,.7);wheel(p,-4.8,s*1.8,.45,.7);}
  bx(2.2,.16,2.4,c2,-8.3,1.1,0,p).rotation.z=.3;
  for(const [x,y,a] of [[5.6,4.6,.2],[-6.6,6.1,1.2]]){cy(.22,.35,.5,6,steel,x,y-.15,0,p);rotor(p,x,y+.15,0,9,3,.7,{a});}};
const attack=(p,c,c2,coax,fold)=>{
  loft([[-3.8,2.1,.65,.5],[-2,1.9,.95,.75],[2,1.8,.95,.75],[3.8,1.55,.7,.58],[5.2,1.35,.4,.4],[5.6,1.3,.2,.2]],c,p);loft([[-8.6,2.6,.26,.2],[-3.4,2.2,.6,.45]],c,p);
  hex([[1.4,2.3,-.72],[4.4,1.95,-.48],[4.4,1.95,.48],[1.4,2.3,.72],[1,3.1,-.45],[2.7,2.85,-.4],[2.7,2.85,.4],[1,3.1,.45]],glass,p);bx(.12,.8,1.2,c,2.6,2.5,0,p);
  loft([[-3,2.85,.3,.6],[-1.8,2.95,.45,.95],[.6,2.95,.4,.85]],c2,p);
  for(const s of [1,-1]){bx(1.2,.14,2.2,c2,-.6,1.9,s*1.7,p);cy(.28,.28,1.7,8,c2,-.5,1.5,s*1.7,p,'x');cy(.2,.28,.12,8,blk,.4,1.5,s*1.7,p,'x');bx(1.6,.4,.5,steel,-.5,1.66,s*2.5,p);for(const k of [-.13,.13])cy(.1,.1,1.8,6,steel,-.45,1.5,s*2.5+k,p,'x');wheel(p,1.6-coax*2.4,s*1.2,.38,1.1);cy(.25,.28,.6,8,blk,-3,2.9,s*.58,p,'x');}
  hex([[-9.3,2.4,-.11],[-7.5,2.4,-.11],[-7.5,2.4,.11],[-9.3,2.4,.11],[-9.8,4.3,-.08],[-8.8,4.3,-.08],[-8.8,4.3,.08],[-9.8,4.3,.08]],c,p);bx(.7,.35,.23,team,-9.15,3.95,0,p);bx(.9,.12,3.6,c,-7.6,2.7,0,p);for(const s of [1,-1])bx(1,.8,.12,c2,-7.6,2.9,s*1.8,p);
  wheel(p,coax?4:-7.2,0,.3,coax?.8:1.8);ball(.34,blk,5,1,0,p);cy(.07,.07,1.6,6,steel,4.2,1.05,coax?.65:0,p,'x');bx(1.2,.3,.36,steel,3.3,1.12,coax?.55:0,p);
  cy(.16,.26,coax?2.1:.8,6,steel,0,coax?4.2:3.6,0,p);rotor(p,0,4,0,7,coax?3:4,.5,{a:.2,fold});if(coax){rotor(p,0,5.2,0,7,3,.5,{a:1.2,fold});ball(.3,c2,0,5.45,0,p);}else tailRotor(p,-9.3,3.9,.2,1.35);};
// ---- vehicles, boats, weapons ----
const tank=(p,x,y,z,r,s,c)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);taper([-3.4,3.5,-1.2,1.2],[-3.2,2.5,-1.6,1.6],.5,1.5,c,g);for(const k of [1,-1]){bx(6.8,.9,.6,rub,0,.45,k*1.45,g);bx(6.4,.12,.75,c,-.2,1.2,k*1.5,g);for(let i=0;i<6;i++)cy(.32,.32,.12,8,steel,-2.6+i*1.03,.4,k*1.8,g,'z');}const t=name(group(-.3,1.45,0,g),'turret');taper([-1.7,1.6,-1.3,1.3],[-1.5,.7,-1,1],0,.8,c,t);cy(.35,.35,.2,8,steel,-.3,.85,.5,t);bx(.7,.08,.6,team,-.9,.83,-.4,t);bx(.8,.5,2,c,-2,.45,0,t);const b=name(group(1.2,.42,0,t),'barrel');cy(.09,.12,4.4,8,c,2.2,0,0,b,'x');cy(.15,.15,.6,8,c,2.4,0,0,b,'x');b.rotation.z=.03;return g;};
const truck=(p,x,y,z,r,s,c,load)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);bx(7,.3,1.4,steel,0,.95,0,g);bx(1.7,1.5,2.2,c,2.5,1.8,0,g);bx(.12,.6,1.8,glass,3.36,2.1,0,g);bx(4.8,load?1.7:.6,2.3,load||c,-1.1,load?1.95:1.4,0,g);if(load)for(let i=0;i<4;i++)bx(.1,1.75,2.4,c,-3+i*1.3,1.97,0,g);for(const i of [-2.6,-1.3,2.4])for(const k of [1,-1])cy(.5,.5,.4,10,rub,i,.5,k*1,g,'z');return g;};
const tug=(x,y,z,r,s,c=yel)=>{const g=group(x,y,z);g.rotation.y=r;g.scale.set(s,s,s);bx(4,.7,2,c,0,.85,0,g);bx(1.1,1,1.5,c,-.9,1.6,0,g);bx(.12,.55,1.3,glass,-.3,1.75,0,g);bx(1.2,.1,1.6,lite,-.9,2.15,0,g);for(const i of [-1.2,1.2])for(const k of [1,-1])cy(.42,.42,.32,8,rub,i,.42,k*.95,g,'z');return g;};
const rhib=(p,x,y,z,r,s)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);loft([[-3.8,.6,.5,.9],[2,.6,.55,1],[4.2,.85,.25,.2]],steel,g);for(const k of [1,-1])loft([[-4,.95,.3,.3],[2,.95,.32,.32],[4,1.15,.18,.18]],blk,g,1,8,k*1);bx(6,.15,1.6,lite,-.8,1,0,g);bx(1,1,.8,lite,-.4,1.5,0,g);bx(.1,.4,.7,glass,.12,2,0,g);bx(.5,1,.7,blk,-4,1.1,0,g);for(const k of [-.75,.75])bx(.1,1.4,.1,steel,-2.7,1.7,k,g);bx(.3,.1,1.6,org,-2.7,2.4,0,g);return g;};
// landing craft: bow +X, waterline at y=0
const lcraft=(p,x,y,z,r,L,W,c,dk)=>{const g=group(x,y,z,p);g.rotation.y=r;const h=L/2,q=W/2;hex([[-h,-1,-q],[h-4,-1,-q],[h-4,-1,q],[-h,-1,q],[-h,.7,-q],[h,.7,-q],[h,.7,q],[-h,.7,q]],c,g);bx(L-1,.3,W-1.2,dk,-.2,.75,0,g);
  for(const s of [1,-1]){bx(L-1,1.5,.5,c,-.3,1.35,s*(q-.25),g);bx(L-1,.12,.62,dk,-.3,2.15,s*(q-.25),g);for(let i=0;i<6;i++)cy(.38,.38,.3,8,rub,-h+2+i*(L-5)/5,.7,s*(q+.08),g,'z');for(let i=0;i<5;i++)bx(.15,1.3,.12,dk,-h+1.5+i*(L-4)/4,1.3,s*(q-.55),g);rail([[-h+1,s*(q-.2)],[-h+7,s*(q-.2)]],2.15,lite,g,1.5,.9);}
  const rp=group(h-.4,.8,0,g);rp.name='craft_ramp';rp.rotation.z=1.05;bx(3.6,.25,W-.9,c,1.8,0,0,rp);for(let i=0;i<5;i++)bx(.15,.15,W-1.4,dk,.6+i*.6,-.17,0,rp);
  bx(3.4,2.4,2,c,-h+2.4,2,q-1.2,g);bx(2.6,1.3,1.8,c,-h+2.4,3.8,q-1.2,g);bx(2.7,.5,1.9,glass,-h+2.4,4,q-1.2,g);bx(2.8,.14,2,c,-h+2.4,4.5,q-1.2,g);bx(1.6,.1,1,team,-h+2.4,4.6,q-1.2,g);cy(.05,.07,1.6,6,lite,-h+1.6,5.3,q-1.2,g);bx(.9,.15,.2,lite,-h+1.6,5.7,q-1.2,g);bx(3,.8,W-3.4,steel,-h+2.2,1.3,-.9,g);for(let i=0;i<4;i++)bx(.4,.1,W-3.8,blk,-h+1.2+i*.7,1.75,-.9,g);return g;};
// remote gun mount
const gun=(x,y,z,r,s,c)=>{const b=group(x,y,z);b.scale.set(s,s,s);cy(1.1,1.25,.6,12,c,0,.3,0,b);const t=name(group(0,.6,0,b),'turret');t.rotation.y=r;taper([-1.1,1,-.7,.7],[-.9,.5,-.55,.55],0,1.2,c,t);bx(.7,.08,.7,team,-.2,1.22,0,t);bx(.5,.45,.4,glass,.3,1.4,.4,t);const q=name(group(.6,.7,0,t),'barrel');q.rotation.z=.25;bx(1,.4,.4,steel,.2,0,0,q);cy(.07,.09,2.8,8,steel,1.9,0,0,q,'x');cy(.12,.12,.3,8,blk,3.2,0,0,q,'x');bx(.8,.7,.45,c,0,.6,-.9,t);bx(.8,.7,.45,c,0,.6,.9,t);return b;};
const dome=(r,x,y,z,h=1,p=root,m=lite)=>{cy(r*.5,r*.65,h,8,lite,x,y+h/2,z,p);ball(r,m,x,y+h+r*.75,z,p);};
const screw=(x,y,z,R,n,p=root)=>{const g=name(group(x,y,z,p),'propeller');cy(R*.2,R*.26,R*.6,8,bronze,0,0,0,g,'x');for(let i=0;i<n;i++){const h=group(0,0,0,g);h.rotation.x=i*PI*2/n;bx(.18,+(R*.86).toFixed(2),+(R*.5).toFixed(2),bronze,0,R*.52,0,h).rotation.y=.6;}return g;};
const windows=(x0,x1,n,y,z,w,h,fr)=>{for(let i=0;i<n;i++){const x=n>1?x0+(x1-x0)*i/(n-1):x0;if(fr)bx(w+.3,h+.3,.24,fr,x,y,z);bx(w,h,.4,glass,x,y,z);}};
const windowsX=(z0,z1,n,y,x,w,h)=>{for(let i=0;i<n;i++)bx(.4,h,w,glass,x,y,n>1?z0+(z1-z0)*i/(n-1):z0);};
const whip=(x,y,z,h,p=root)=>{cy(.2,.25,.6,6,lite,x,y+.3,z,p);cy(.05,.09,h,5,lite,x,y+h/2,z,p);};
// four-legged lattice mast with cross bracing, n bays
const lattice=(x,z,y0,y1,a,b,n,m,w=.2)=>{const P=(k,i)=>{const r=a+(b-a)*k/n;return [x+r*[1,1,-1,-1][i%4],y0+(y1-y0)*k/n,z+r*[1,-1,-1,1][i%4]];};for(let i=0;i<4;i++){bar(P(0,i),P(n,i),w*1.3,m);for(let k=0;k<n;k++){bar(P(k,i),P(k+1,i+1),w*.7,m);bar(P(k+1,i),P(k+1,i+1),w*.8,m);}}bx(b*2+.3,.2,b*2+.3,m,x,y1,z);};
// platform with railing
const deckRail=(x0,x1,z0,z1,y,m,rm)=>{bx(x1-x0,.25,z1-z0,m,(x0+x1)/2,y,(z0+z1)/2);rail([[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]].map(p=>[p[0]+(p[0]===x0?.1:-.1),p[1]+(p[1]===z0?.1:-.1)]),y+.12,rm,root,2.8,1.1);};
// louvred vent, door, ladder on a wall facing z (k = +-1)
const vent=(x,y,z,k,w,h,c)=>{bx(w,h,.3,c,x,y,z);const n=Math.round(h/.45);for(let j=0;j<n;j++)bx(w-.3,.16,.44,blk,x,y-h/2+(j+.5)*h/n,z);};
const door=(x,y,z,c,c2)=>{bx(1.3,2.3,.24,c,x,y+1.2,z);bx(.95,1.9,.4,c2,x,y+1.2,z);};
const ladder=(x,y0,y1,z,m)=>{for(const s of [-.3,.3])bx(.08,y1-y0,.4,m,x+s,(y0+y1)/2,z);for(let y=y0+.4;y<y1;y+=.6)bx(.6,.08,.44,m,x,y,z);};
// ===== HULL (true 230 x 32 m) =====
const D=27.5,d=7.2,grey=paint(0x77838a),greyB=paint(0x79858a),greyC=paint(0x858f91),sup=paint(0x7c878a),deck=M(0x33393a),deckB=M(0x2f3536),deckC=M(0x383e3f),bot=paint(0x64332b),boot=M(0x1c1e1f),seam=M(0x6a7579),inner=M(0x868d89),green=paint(0x474d38),green2=paint(0x3a4030),navy=paint(0x707b80),navy2=paint(0x616c71),scuff=M(0x272c2d);
const stern=u=>u<.3?3.9*(1-(u/.3)**2.2):0, bowT=(u,a,p)=>u<a?0:((u-a)/(1-a))**p;
const H=mkHull({d,top:26.4,xs:-113,fl:.85,xb:y=>y>=d?101+12*((y-d)/19.2):96+5*(y/d),w0:u=>(14.6+.9*Math.min(1,u/.2))*(1-bowT(u,.58,1.8))+.35,w1:u=>15.7-9.2*bowT(u,.8,1.9),yb:stern});
H.skin([stern,u=>stern(u)+(d-stern(u))*.12,u=>stern(u)+(d-stern(u))*.3,u=>stern(u)+(d-stern(u))*.6,()=>6.6],bot,true);
H.skin([()=>6.6,()=>8],boot);H.skin([()=>8,()=>12,()=>17,()=>22,()=>26.4],grey);
loft([[88,2.9,2.3,1.2],[98,2.9,2.4,1.7],[103,3,1.9,1.4],[106,3.1,.8,.7]],bot);
// plating tone changes, seams, rust weeps
let q=5;const rnd=()=>(q=q*16807%2147483647)/2147483647;
for(let i=0;i<21;i++)H.both(-112+i*10.4,-111.8+i*10.4,8.2,23.6,.24,seam);for(const y of [12.4,17.2])for(let i=0;i<12;i++)H.both(-112.6+i*17.5,-95.1+i*17.5,y,y+.18,.24,seam);
// continuous team stripe
{const X=[-112.9,-60,0,50,66,76,86,95,103,109.5];for(let i=0;i<9;i++)H.both(X[i],X[i+1],24,24.9,.3,team);}
// stern frame around the open dock, z -8.6..8.6, y 4..15.2
for(const s of [1,-1])for(const [a,b] of [[4,6.6],[6.6,8],[8,16],[16,26.4]]){const m=a<6?bot:a<7?boot:grey,A=H.W(0,a+.01),B=H.W(0,b-.01),z=s*8.6;hex([[-113.2,a,z],[-111.6,a,z],[-111.6,a,s*A],[-113.2,a,s*A],[-113.2,b,z],[-111.6,b,z],[-111.6,b,s*B],[-113.2,b,s*B]],m);}
bx(1.6,11.2,17.4,grey,-112.4,20.8,0);bx(1.6,.8,17.4,bot,-112.4,4.2,0);
bx(56,.4,17.6,steel,-84.6,4.5,0);bx(56,.4,17.6,inner,-84.6,15.4,0);bx(.5,11.4,17.6,inner,-57,9.9,0);
for(const s of [1,-1]){bx(56,11,.4,inner,-84.6,9.9,s*8.7);bx(55,.5,.5,steel,-84.6,9.4,s*8.5);for(let i=0;i<11;i++){bx(.4,7,.5,steel,-110+i*5,11.6,s*8.55);bx(1.2,.2,.3,mats.lamp,-107.6+i*5,15.1,s*5);}
  bx(.4,9,.6,seam,-113.4,11,s*9);bar([-113.2,12.8,s*9.1],[-121,5.2,s*8.2],.32,steel);bar([-113.2,9.2,s*9.1],[-117,6.2,s*8.4],.6,lite);}
bx(.4,.6,18.4,seam,-113.4,15.4,0);for(const z of [-6,-2,2,6])bx(.36,.3,1.2,mats.lamp,-113.3,16.2,z);
{const r=group(-113.2,5.1,0);r.name='ramp';r.rotation.z=.09;bx(11.5,.6,16.8,grey,-5.7,-.1,0,r);for(const s of [1,-1])bx(11.5,1.1,.5,greyB,-5.7,.3,s*8.1,r);for(let i=0;i<9;i++)bx(.25,.25,15.6,steel,-1.2-i*1.2,.3,0,r);}
deckNum('02',3.4,-113.3,20.6,0,white,true);
for(const s of [1,-1]){for(let i=0;i<2;i++){bx(.4,2.6,2.2,seam,-113.3,21.4,s*(10.2+i*2.9));bx(.5,2,1.6,blk,-113.35,21.4,s*(10.2+i*2.9));}for(let i=0;i<3;i++)bx(.5,.5,1.6,steel,-113.4,13+i*-2.2,s*12.4);bx(.4,2.4,1.1,greyC,-113.3,17.5,s*12.4);}
rail([[-114.2,-15.6],[-114.2,15.6]],D,rl,root,3.4,1);
// ===== FLIGHT DECK =====
const edge=x=>x<78?16:H.W((x+113)/226,26.4)+.6, sb=[];for(let x=78;x<=113;x+=5)sb.push([x,edge(x)]);
{const P=[[-114.5,-16],[-114.5,16],...sb,[114.5,5],[114.5,-11.5],[104,-15],[86,-16]],sh=new T.Shape(P.map(p=>new T.Vector2(p[0],-p[1])));sh.holes.push(new T.Path([[-111,-11],[-94,-11],[-94,3],[-111,3]].map(p=>new T.Vector2(p[0],-p[1]))));
 for(const [y,t,m] of [[26.2,.9,grey],[27.1,.4,deck]]){const g=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.rotateX(-PI/2);add(g,m,0,y,0);}}
for(const [w,l,x,z] of [[17.4,.4,-102.5,-11.2],[17.4,.4,-102.5,3.2],[.4,14,-111.2,-4],[.4,14,-93.8,-4]])bx(w,6,l,inner,x,24.3,z);bx(17,.4,14,steel,-102.5,21.4,-4);
{const e=name(group(-102.5,25.4,-4),'elevator');bx(16.4,.7,13.4,deckC,0,-.35,0,e);for(const s of [1,-1]){bx(16,.24,.4,yel,0,.06,s*6.3,e);for(const i of [-6,6])cy(.35,.35,3.6,8,lite,i,-2.2,s*4,e);}hawk(heliAt(2.2,.05,0,0,1.05,e),navy,navy2,true);}
for(const z of [-11.4,3.4])bx(17.6,.3,.4,yel,-102.5,D+.05,z);for(const x of [-111.4,-93.6])bx(.4,.3,15,yel,x,D+.05,-4);
{const e=name(group(48.5,D+.05,10.4),'elevator');bx(13,.26,8.4,deckC,0,0,0,e);for(const s of [1,-1]){bx(13,.34,.35,yel,0,0,s*4.1,e);bx(.35,.34,8.4,yel,s*6.4,0,0,e);}}
// deck plates of slightly different wear, seams, tyre marks
for(let i=0;i<16;i++)for(let j=0;j<4;j++){if(rnd()<.65)continue;const x=-88+i*10.4,z=-12.4+j*6.2;if(x<76)bx(10.2,.16,6,rnd()>.5?deckB:deckC,x,D+.03,z);}
for(let i=0;i<17;i++)bx(.18,.2,24,scuff,-93.2+i*10.4,D+.05,-3.8);for(const z of [-9.3,-3.1,3.1])bx(168,.2,.16,scuff,-9,D+.05,z);
for(let i=0;i<14;i++)bx(4+rnd()*7,.22,.5,scuff,-85+i*11.4,D+.04,-6+(rnd()-.5)*7);
const cz=-5.6,spot=[63,35,7,-21,-49,-77];
for(let i=0;i<34;i++)bx(3,.3,.4,white,-91+i*5.1,D+.08,cz);
bx(170,.3,.32,white,-8,D+.08,5.6);bx(200,.3,.32,white,-14,D+.08,-14.6);
spot.forEach((x,i)=>{ring(6.6,.45,.32,white,x,D,cz);ring(3,.35,.32,yel,x,D,cz);bx(.4,.3,15,white,x,D+.1,cz);deckNum(String(i+1),3.2,x-8.6,D+.1,2.6,white);});
bx(1.1,.36,25,team,76.6,D+.06,-3.4);bx(1.1,.36,31,team,-113.4,D+.06,0);bx(12,.34,4.4,team,-101,D+.04,10.4);deckNum('02',3.2,-101,D+.2,10.4,white);
// ===== SKI JUMP =====
const ry=x=>5.4*((x-78)/36.5)**1.9, zp=x=>-15.4+3*Math.max(0,(x-88)/26.5), zs=x=>3.4-1*Math.max(0,(x-88)/26.5);
for(let i=0;i<12;i++){const w=36.5/12,a=78+i*w,b=a+w,y=x=>x>104?D-.4+(x-104)*.33:D-.4;hex([[a,y(a),zp(a)],[b,y(b),zp(b)],[b,y(b),zs(b)],[a,y(a),zs(a)],[a,D+.12+ry(a),zp(a)],[b,D+.12+ry(b),zp(b)],[b,D+.12+ry(b),zs(b)],[a,D+.12+ry(a),zs(a)]],i%3?deck:deckC);
  const st=(z0,z1,m,h,k=1)=>{const B=a+w*k,f=(x,z,e)=>[x,D+ry(x)+e,z];hex([f(a,z0,-.1),f(B,z0,-.1),f(B,z1,-.1),f(a,z1,-.1),f(a,z0,h),f(B,z0,h),f(B,z1,h),f(a,z1,h)],m);};
  st(cz-.22,cz+.22,white,.34,.65);for(const s of [1,-1]){st(cz+s*6.6-.18,cz+s*6.6+.18,yel,.34);if(i>1)st(cz+s*4.6-.35,cz+s*4.6+.35,team,.36);}
  const m=a+w/2;if(i>3)for(const z of [zp(m),zs(m)]){bx(2.7,.25,.3,lite,m,D+ry(m)-.4,z);bx(.2,Math.max(.6,+ry(m).toFixed(1)),.35,greyB,m,D+ry(m)/2,z);}}
bx(.5,.7,13.8,greyC,114.6,D+5.2,-5);
hex([[106,20.5,-4],[110,22.5,-3],[110,22.5,3],[106,20.5,4],[104,27.2,-13.4],[114.3,30.8,-12.2],[114.3,30.8,2.2],[104,27.2,3]],grey);
// ===== DECK EDGE: nets, liferafts, catwalks =====
for(const s of [1,-1])for(let i=0;i<48;i++){const x=-111+i*4;if(x>(s<0?84:76))continue;bx(3.7,.12,1.5,i%2?steel:seam,x,26.9,s*16.7).rotation.x=s*-.2;bx(3.9,.14,.14,lite,x,27.08,s*17.4);if(i%2)bx(.16,.16,1.6,lite,x+1.9,26.85,s*16.7);if(i%4==0)bx(.4,.3,.3,mats.lamp,x,D+.1,s*15.8);}
for(const s of [1,-1])for(let g=0;g<7;g++)for(let i=0;i<4;i++){const x=-92+g*24+i*1.9;if(x>74)continue;cy(.42,.42,1.5,10,lite,x,25.6,s*16.2,root,'x');if(i%2)bx(.2,.25,1.2,steel,x,25.1,s*16);}
rail(sb.map(([x,z])=>[Math.min(x,112.5),z-.3]).concat([[114.2,4.6]]),D,rl);
// ===== HULL SIDES =====
H.num('02',84,12,4.4,blk,.26);H.num('02',84.3,12.25,4.4,white,.36);
for(let i=0;i<19;i++){const x=-88+i*9;if(x>28||x<-32)H.both(x,x+.8,19.6,20.4,.3,blk);if(i%2)H.both(x+2,x+3.6,21.2,22.4,.28,seam);}
for(const s of [1,-1]){
  // boat bays
  for(let i=0;i<6;i++){const x=-30+i*9.6;H.patch(x-.3,x+8.3,13.2,19.6,.26,greyC,s);H.patch(x,x+8,13.5,19.3,.34,blk,s);bx(8,.3,1.8,steel,x+4,13.8,s*16.1);rail([[x,s*16.9],[x+8,s*16.9]],13.9,rl,root,3.4,1);
    if(i<4){for(const k of [.8,7.2]){bar([x+k,19,s*15.6],[x+k,18.7,s*17.6],.22,lite);bar([x+k,18.7,s*17.5],[x+k,16,s*16.8],.08,blk);}
      if(i%2)rhib(root,x+4,14.3,s*16.6,0,.82);else{const g=group(x+4,14.2,s*16.7);loft([[-3.2,1,.8,.8],[2.4,1,.85,.9],[3.4,1.2,.4,.3]],org,g);bx(3.6,.7,1.4,lite,-.4,1.9,0,g);bx(2.6,.3,1.5,glass,-.3,2,0,g);}}
    else{for(let k=0;k<4;k++)bx(1.5,1.3,1,[lite,seam,green,seam][k],x+1.4+k*1.8,14.6,s*15.9);}}
  // vehicle side door, pilot door, draught marks, ladder rungs
  H.patch(-78,-68,8.6,13.6,.26,greyC,s);H.patch(-77.6,-68.4,8.9,13.3,.34,seam,s);for(let i=0;i<4;i++)H.patch(-77.3+i*2.25,-75.4+i*2.25,9.1,13.1,.42,grey,s);
  H.patch(36,38,9.4,12.2,.3,seam,s);H.patch(36.3,37.7,9.7,11.9,.38,greyB,s);for(let i=0;i<10;i++)H.patch(40,40.7,8.4+i*1.2,8.55+i*1.2,.34,lite,s);
  for(let i=0;i<5;i++){H.patch(93,93.5,2.4+i*1,2.8+i*1,.2,lite,s);H.patch(-108,-107.5,4.6+i*.8,4.9+i*.8,.2,lite,s);}
  // mooring openings, anchor
  for(const x of [90,-105,-99])H.patch(x,x+2.6,19,21.2,.3,blk,s);
  {const z=s*(H.Z(99,16.5)+.35);H.patch(97.8,100.2,16.4,19,.26,blk,s);bx(.45,2.6,.4,steel,99,16.6,z);bx(2.4,.5,.55,steel,99,15.4,z);cy(.4,.4,.5,8,steel,99,18,z,root,'z');H.patch(98.4,99.6,9.5,15.2,.24,rust,s,.45);}
  for(const x of [80,84]){const w=s*H.Z(x,2.9);cy(1.3,1.3,.5,14,lite,x,2.9,w,root,'z');cy(1.05,1.05,.65,14,blk,x,2.9,w,root,'z');}bx(4,.35,3.4,bot,16,2.2,s*15.6).rotation.x=s*.35;bx(76,.9,.3,bot,-10,1,s*12.4).rotation.x=s*-.7;
  // steering pods, a propeller at each end
  const g=group(-101,2.45,s*7.6);taper([-1.4,1.6,-.4,.4],[-1.9,2.1,-.7,.7],.6,2,bot,g);loft([[-3.8,0,.6,.6],[-2.2,0,.95,.95],[2.2,0,.95,.95],[3.8,0,.6,.6]],bot,g,1);bx(2.4,.2,3.8,bot,0,0,0,g);screw(-4,0,0,2.25,4,g);screw(4,0,0,2.25,4,g);}
// ===== ISLAND =====
const zi=11.3;
taper([-27,39,7.4,15.3],[-26.6,38.4,7.6,15.1],D,D+5.6,sup);taper([-24,34,7.9,14.9],[-23.6,33.4,8.1,14.7],D+5.6,D+8.8,sup);taper([-6,32,8.1,14.7],[-5.8,31.6,8.2,14.6],D+8.8,D+11.6,sup);
bx(66.6,.3,8.5,greyB,6,D+5.6,zi);bx(58.6,.3,7.5,greyB,5,D+8.8,zi);bx(64.6,.45,.3,team,6,D+4.9,7.55);bx(64.6,.45,.3,team,6,D+4.9,15.15);
// bridge with raked window band and wings
taper([14,33,6.9,15.9],[14,33.8,6.7,16.1],D+11.6,D+12.7,sup);taper([14.2,33.6,6.85,15.95],[14.2,32.8,7.2,15.6],D+12.7,D+14,glass);taper([13.8,33.7,6.6,16.2],[13.8,33.2,6.8,16],D+14,D+14.6,sup);
for(let i=0;i<13;i++)for(const z of [6.98,15.82])bx(.18,1.35,.25,sup,14.9+i*1.45,D+13.35,z);for(let i=0;i<8;i++)bx(.3,1.4,.18,sup,33.3,D+13.35,7.5+i*1.1);
bx(9,.2,4,team,25,D+14.65,zi);rail([[14,6.9],[33.2,6.9],[33.2,15.9],[14,15.9],[14,6.9]],D+14.6,rl,root,3.4,1);
bx(3,1,2,seam,18,D+15,9);cy(.5,.5,1,8,lite,30,D+15,14);
// flying-control bay facing the deck
taper([-12,-1,6.4,8.4],[-12.3,-.7,5.9,8.4],D+6.4,D+7.4,sup);taper([-12.2,-.8,6,8.4],[-12,-1,6.4,8.4],D+7.4,D+8.7,glass);bx(11.6,.35,2.8,sup,-6.5,D+8.9,7.2);for(let i=0;i<7;i++)bx(.18,1.3,.25,sup,-11.9+i*1.8,D+8.05,6.1);
// forward mast: plated tower, platforms, rotating 3D radar, lattice topmast
taper([1.5,11,8.6,14.2],[3.6,9.4,9.8,12.8],D+11.6,D+20.5,sup);for(const y of [15.2,18]){bx(8.6,.25,6.6,greyB,6.3,D+y,zi);rail([[2,8.1],[10.6,8.1],[10.6,14.5],[2,14.5],[2,8.1]],D+y+.1,rl,root,3.4,1);}
deckRail(2.6,10.4,8.6,14,D+20.6,greyB,rl);cy(.8,1.1,1.8,10,sup,7.4,D+21.6,zi);{const g=name(group(7.4,D+22.6,zi),'radar');g.rotation.y=.6;cy(.6,.6,.7,10,steel,0,0,0,g);bx(1.3,2.7,4.6,lite,.1,1.6,0,g);bx(.3,2.2,4.1,steel,.75,1.6,0,g);bx(.5,.8,1.4,steel,-.7,.9,0,g);}
lattice(4,zi,D+20.7,D+28,.75,.35,5,lite,.16);bx(.18,.18,4.4,lite,4,D+26,zi);bx(.18,.18,2.8,lite,4,D+27.4,zi);cy(.05,.08,3,5,lite,4,D+29.2,zi);for(const s of [1,-1]){bx(.5,.7,.5,steel,4,D+26.3,zi+s*2.1);bx(.3,.5,.3,steel,4,D+27.6,zi+s*1.3);bx(.7,.3,3.6,sup,6.4,D+16.9,zi+s*3.8);dome(1,6.4,D+17,zi+s*4.7,.5);bx(1.2,1.1,.35,steel,6.4,D+13.6,zi+s*2.55);bx(1.4,.9,.3,steel,6.4,D+19.4,zi+s*1.9);}
{const g=name(group(12.6,D+11.6,9.4),'radar');cy(.3,.4,4,8,lite,0,2,0,g);bx(.4,.4,3.4,lite,0,4.2,0,g);}
// funnel casing with uptakes and louvres
taper([-21,-4.6,8.6,14.2],[-20.4,-6.4,9.1,13.7],D+8.8,D+15.4,sup);bx(14.4,.5,5,team,-13.4,D+15.3,zi);bx(13.4,.3,4.2,blk,-13.4,D+15.7,zi);for(let i=0;i<5;i++){const x=-18.4+i*2.5;cy(.6,.65,2,10,steel,x,D+16.5,zi+(i%2?.9:-.9)).rotation.z=.2;cy(.5,.5,.1,10,blk,x-.2,D+17.5,zi+(i%2?.9:-.9)).rotation.z=.2;}
for(const k of [1,-1])for(let i=0;i<3;i++)vent(-17.6+i*4.6,D+11.5,zi+k*2.6,k,3.6,3,seam);rail([[-23.4,8.2],[-6.2,8.2]],D+8.9,rl);rail([[-23.4,14.6],[-6.2,14.6]],D+8.9,rl);
// aft lattice mast with search radar
lattice(-23,zi,D+8.9,D+20.5,1.5,.8,6,lite,.2);deckRail(-24.8,-21.2,zi-1.8,zi+1.8,D+20.6,greyB,rl);{const g=name(group(-23,D+20.7,zi),'radar');cy(.35,.5,1.2,8,steel,0,.6,0,g);bx(.35,1.3,4,lite,0,1.8,0,g);bx(.7,.3,.4,steel,.5,1.5,0,g);}bx(.16,.16,5,lite,-23,D+17.4,zi);for(const s of [1,-1]){bx(.4,.6,.4,steel,-23,D+17.7,zi+s*2.4);whip(-21+s*2,D+8.9,zi+s*2.8,8);whip(12.8,D+11.6,zi+s*2.9,7);whip(37,D+5.7,zi+s*3.2,6);}
dome(1.3,-25.4+.4,D+5.7,9.4,.5);dome(1.3,36.4,D+5.7,zi,.6);dome(.8,28.5,D+14.6,8.4,.6);
// island faces: windows, doors, vents, ladders, pipes, liferafts
for(const k of [1,-1]){const z=zi+k*3.9,z2=zi+k*3.48,z3=zi+k*3.28;windows(-20,32,18,D+7.4,z2,.8,.7,lite);windows(-3,12,6,D+10.4,z3,.8,.7,lite);
  for(let i=0;i<9;i++){const x=-24+i*7.4;door(x,D,z,seam,greyC);if(i%2)vent(x+3.4,D+2.6,z,k,2.6,1.8,seam);else{bx(1.6,1.1,.5,greyC,x+3.2,D+1.8,z);if(i<8)bx(.6,.6,.45,red,x+4.9,D+1.4,z);}}
  for(let i=0;i<6;i++){bx(.14,5,.5,lite,-20.4+i*11,D+2.7,z);}bx(60,.14,.5,lite,5,D+4.2,z);ladder(-15.6,D,D+5.6,z+k*.1,lite);ladder(13.4,D+5.6,D+11.6,zi+k*3.6,lite);
  rail([[-26.4,zi+k*4],[38.2,zi+k*4]],D+5.7,rl);for(let i=0;i<8;i++)cy(.38,.38,1.3,8,lite,16+i*1.6,D+6.2,zi+k*3.85,root,'x');}
rail([[38.2,7.4],[38.2,15.2]],D+5.7,rl);windowsX(9.2,13.4,5,D+7.4,33.8,.7,.7);
bx(.3,2.4,1.4,seam,38.8,D+1.4,zi);vent(35.6,D+4,7.5,1,3,1.4,seam);for(let i=0;i<4;i++)bx(1.4,.6,1.4,seam,-3.6+i*.01,D+11.9,9+i*1.55);for(let i=0;i<6;i++)bx(1.1,.7,.9,i%2?greyC:seam,15.4+i*2.6,D+9.2,i%2?8.6:14);
// ===== WEAPONS =====
gun(-108,D,13.4,2.7,.95,sup);gun(104,D,edge(104)-2,-.4,.95,sup);
for(const x of [-86,82]){const z=-17.6;bx(5,.4,4,grey,x,25.6,z);for(const k of [-2,2])bar([x+k,22.6,-15.4],[x+k,25.4,-19.2],.3,grey);gun(x,25.8,z-.1,PI/2+.3,.95,sup);rail([[x-2.4,-16.4],[x-2.4,-19.5],[x+2.4,-19.5],[x+2.4,-16.4]],25.8,rl,root,1.6,1);}
// ===== AIRCRAFT AND DECK TRAFFIC =====
hawk(heliAt(63,D+.05,cz,0,1.1),navy,navy2);chinook(heliAt(34,D+.05,cz,0,1.05),green,green2);hawk(heliAt(7,D+.05,cz,0,1.1),green,green2);chinook(heliAt(-21,D+.05,cz,0,1.05),green,green2);hawk(heliAt(-49,D+.05,cz,0,1.1),green,green2);hawk(heliAt(-77,D+.05,cz,0,1.1),navy,navy2);
attack(heliAt(-41,D+.05,11.4,PI,1.1),green,green2,0,true);attack(heliAt(-57,D+.05,11.4,PI,1.1),green,green2,0,true);attack(heliAt(-73,D+.05,11.4,PI,1.1),green2,green,0,true);
tug(75,D+.05,7.6,.5,1);tug(-34.5,D+.05,3.6,1.2,1,lite);tug(-88,D+.05,9,.3,1);truck(root,60,D+.05,10.6,0,1,green,green2);
{const g=group(68,D+.05,10.6);g.rotation.y=-.15;bx(6,.8,2.4,yel,0,1.1,0,g);for(const i of [-2,0,2])for(const s of [1,-1])cy(.6,.6,.5,10,rub,i,.6,s*1.2,g,'z');const t=group(-1,1.5,0,g);t.name='crane';bx(2.4,1.3,2,yel,0,.65,0,t);bx(1.1,.9,.7,glass,1,.8,.6,t);bar([0,1.2,-.2],[7,3.6,-.2],.5,yel,t);bar([7,3.6,-.2],[7,1.8,-.2],.1,blk,t);bx(.4,.5,.4,steel,7,1.6,-.2,t);}
for(let i=0;i<7;i++)bx(1.6,1.1,1.5,[green,lite,green2,seam][i%4],-31.4-(i%2)*1.9,D+.6,14.4-(i>>1)*1.9);
// ===== LANDING CRAFT IN THE DOCK =====
{const a=lcraft(root,-112.5,d,-4.1,PI,23,6.6,greyB,deckC);tank(a,3.4,.9,0,0,.95,green);truck(a,-4.6,.9,-.9,0,.85,green,green2);const b=lcraft(root,-106,d,4.1,0,23,6.6,greyB,deckC);truck(b,3,.9,0,0,1,green,green2);}
}});
