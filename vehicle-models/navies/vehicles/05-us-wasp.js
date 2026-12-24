registerVehicle({id:'us-wasp',nation:'United States',name:'Wasp-type assault ship',role:'Amphibious assault ship with tiltrotors and hovercraft',naval:true,draft:8.1,build(K){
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
const deckNum=(str,h,x,y,z,m,stern)=>{const g=group(x,y,z),W=(str.length-1)*h*.72+h*.52;if(stern)g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)));for(const [a,b,c,e] of strokes(str,h))bx(+(b-a).toFixed(2),.22,+(e-c).toFixed(2),m,(a+b)/2-W/2,.1,h/2-(c+e)/2,g);return g;};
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
const attack=(p,c,c2,coax,fold)=>{
  loft([[-3.8,2.1,.65,.5],[-2,1.9,.95,.75],[2,1.8,.95,.75],[3.8,1.55,.7,.58],[5.2,1.35,.4,.4],[5.6,1.3,.2,.2]],c,p);loft([[-8.6,2.6,.26,.2],[-3.4,2.2,.6,.45]],c,p);
  hex([[1.4,2.3,-.72],[4.4,1.95,-.48],[4.4,1.95,.48],[1.4,2.3,.72],[1,3.1,-.45],[2.7,2.85,-.4],[2.7,2.85,.4],[1,3.1,.45]],glass,p);bx(.12,.8,1.2,c,2.6,2.5,0,p);
  loft([[-3,2.85,.3,.6],[-1.8,2.95,.45,.95],[.6,2.95,.4,.85]],c2,p);
  for(const s of [1,-1]){bx(1.2,.14,2.2,c2,-.6,1.9,s*1.7,p);cy(.28,.28,1.7,8,c2,-.5,1.5,s*1.7,p,'x');cy(.2,.28,.12,8,blk,.4,1.5,s*1.7,p,'x');bx(1.6,.4,.5,steel,-.5,1.66,s*2.5,p);for(const k of [-.13,.13])cy(.1,.1,1.8,6,steel,-.45,1.5,s*2.5+k,p,'x');wheel(p,1.6-coax*2.4,s*1.2,.38,1.1);cy(.25,.28,.6,8,blk,-3,2.9,s*.58,p,'x');}
  hex([[-9.3,2.4,-.11],[-7.5,2.4,-.11],[-7.5,2.4,.11],[-9.3,2.4,.11],[-9.8,4.3,-.08],[-8.8,4.3,-.08],[-8.8,4.3,.08],[-9.8,4.3,.08]],c,p);bx(.7,.35,.23,team,-9.15,3.95,0,p);bx(.9,.12,3.6,c,-7.6,2.7,0,p);for(const s of [1,-1])bx(1,.8,.12,c2,-7.6,2.9,s*1.8,p);
  wheel(p,coax?4:-7.2,0,.3,coax?.8:1.8);ball(.34,blk,5,1,0,p);cy(.07,.07,1.6,6,steel,4.2,1.05,coax?.65:0,p,'x');bx(1.2,.3,.36,steel,3.3,1.12,coax?.55:0,p);
  cy(.16,.26,coax?2.1:.8,6,steel,0,coax?4.2:3.6,0,p);rotor(p,0,4,0,7,coax?3:4,.5,{a:.2,fold});if(coax){rotor(p,0,5.2,0,7,3,.5,{a:1.2,fold});ball(.3,c2,0,5.45,0,p);}else tailRotor(p,-9.3,3.9,.2,1.35);};
// ---- vehicles, boats, weapons ----
const tug=(x,y,z,r,s,c=yel)=>{const g=group(x,y,z);g.rotation.y=r;g.scale.set(s,s,s);bx(4,.7,2,c,0,.85,0,g);bx(1.1,1,1.5,c,-.9,1.6,0,g);bx(.12,.55,1.3,glass,-.3,1.75,0,g);bx(1.2,.1,1.6,lite,-.9,2.15,0,g);for(const i of [-1.2,1.2])for(const k of [1,-1])cy(.42,.42,.32,8,rub,i,.42,k*.95,g,'z');return g;};
const rhib=(p,x,y,z,r,s)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);loft([[-3.8,.6,.5,.9],[2,.6,.55,1],[4.2,.85,.25,.2]],steel,g);for(const k of [1,-1])loft([[-4,.95,.3,.3],[2,.95,.32,.32],[4,1.15,.18,.18]],blk,g,1,8,k*1);bx(6,.15,1.6,lite,-.8,1,0,g);bx(1,1,.8,lite,-.4,1.5,0,g);bx(.1,.4,.7,glass,.12,2,0,g);bx(.5,1,.7,blk,-4,1.1,0,g);for(const k of [-.75,.75])bx(.1,1.4,.1,steel,-2.7,1.7,k,g);bx(.3,.1,1.6,org,-2.7,2.4,0,g);return g;};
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
// ===== US types: weapons and aircraft, true metres =====
const phal=(x,y,z,r)=>{const b=group(x,y,z);cy(1.15,1.3,.5,14,sup,0,.25,0,b);const t=name(group(0,.5,0,b),'turret');t.rotation.y=r;for(const s of [1,-1])bx(1.1,1.9,.35,sup,0,.9,s*.72,t);bx(1.1,.6,1.2,seam,-.5,.5,0,t);
  const q=name(group(.1,1.3,0,t),'barrel');q.rotation.z=.12;bx(1.1,.6,.7,sup,.1,0,0,q);cy(.14,.16,1.7,8,steel,1.4,0,0,q,'x');cy(.2,.2,.2,8,blk,1.9,0,0,q,'x');cy(.58,.62,1.7,14,lite,-.1,2.5,0,t);ball(.58,lite,-.1,3.35,0,t);return b;};
const boxLauncher=(x,y,z,r,nx,ny,w,h)=>{const b=group(x,y,z);cy(.9,1.1,.7,12,sup,0,.35,0,b);const t=name(group(0,.7,0,b),'turret');t.rotation.y=r;for(const s of [1,-1])bx(1.1,1.5,.3,sup,0,.7,s*(w/2+.1),t);const q=name(group(0,1.2,0,t),'barrel');q.rotation.z=.2;bx(3,h,w,greyC,0,0,0,q);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)bx(.12,h/ny-.14,w/nx-.14,seam,1.53,-h/2+(j+.5)*h/ny,-w/2+(i+.5)*w/nx,q);bx(3.1,.1,.14,seam,0,h/2,0,q);bx(.7,.6,.5,steel,.6,.2,w/2+.4,q);return b;};
const jet=(p,c,c2)=>{
  loft([[-6.3,1.85,.6,.62],[-4.6,1.85,.72,1.3],[-1,1.85,.75,1.75],[2.4,1.85,.72,1.6],[4,1.8,.6,.95],[5.6,1.72,.42,.55],[7.5,1.6,.08,.08]],c,p,.8,12);
  loft([[-5.6,2.45,.12,.3],[-3,2.6,.35,.8],[0,2.7,.42,.85],[2,2.75,.45,.7],[4.6,2.25,.2,.35]],c,p,.9,10);
  loft([[1.9,2.75,.42,.45],[2.6,2.85,.52,.5],[3.8,2.65,.45,.45],[5,2.25,.15,.2]],glass,p,1,10);
  bx(1.3,.12,1.2,c2,.7,3.1,0,p);cy(.62,.56,.9,12,blk,-6.6,1.85,0,p,'x');
  for(const s of [1,-1]){const z=s;hex([[3,1.85,z*1.3],[-3.4,1.85,z*1.3],[-3.1,1.92,z*5.35],[-1.6,1.92,z*5.35],[3,2.08,z*1.3],[-3.4,2.08,z*1.3],[-3.1,2.02,z*5.35],[-1.6,2.02,z*5.35]],c,p);
    hex([[-3.9,1.85,z*1.1],[-6.4,1.85,z*1.1],[-7.8,1.9,z*3.3],[-6.6,1.9,z*3.3],[-3.9,2.05,z*1.1],[-6.4,2.05,z*1.1],[-7.8,2,z*3.3],[-6.6,2,z*3.3]],c,p);
    hex([[-3.2,2.2,z*1.4],[-5.9,2.2,z*1.4],[-5.9,2.2,z*1.6],[-3.2,2.2,z*1.6],[-5.3,4.5,z*2.35],[-6.8,4.5,z*2.35],[-6.8,4.5,z*2.45],[-5.3,4.5,z*2.45]],c,p);
    bx(1.1,.07,1.1,team,-2.4,2.06,z*4.5,p);bx(1.6,.7,.35,blk,2.9,1.8,z*1.42,p).rotation.y=z*-.25;wheel(p,-1.4,z*1.6,.38,.8);}
  wheel(p,4.4,0,.3,.9);};
const osprey=(p,c,c2,fold)=>{
  loft([[-8.4,3.1,.35,.5],[-6.6,2.75,.75,.95],[-3.4,2.1,1.2,1.25],[4,2,1.25,1.25],[5.6,1.85,1.05,1.1],[7,1.55,.65,.75],[7.7,1.45,.3,.35]],c,p,.6,12);
  hex([[4.8,2.3,-1.05],[6.9,1.95,-.68],[6.9,1.95,.68],[4.8,2.3,1.05],[4.5,3.12,-.75],[5.5,2.95,-.6],[5.5,2.95,.6],[4.5,3.12,.75]],glass,p);bx(1.5,.07,.1,c,6.1,2.5,0,p).rotation.z=-.62;
  loft([[-2.4,3.3,.3,.8],[-1.4,3.5,.45,1.1],[1.4,3.5,.45,1.1],[2.4,3.2,.3,.7]],c2,p,.7);
  bx(1.4,.16,5.4,c,-8,3.5,0,p);for(const s of [1,-1]){hex([[-9.1,2.5,s*2.6],[-7.2,2.5,s*2.6],[-7.2,2.5,s*2.8],[-9.1,2.5,s*2.8],[-9.6,5.3,s*2.6],[-8.2,5.3,s*2.6],[-8.2,5.3,s*2.8],[-9.6,5.3,s*2.8]],c,p);bx(1,.45,.26,team,-8.75,4.9,s*2.7,p);
    loft([[-3.8,1.3,.3,.25],[-2.6,1.2,.55,.5],[1.4,1.2,.55,.5],[2.6,1.3,.3,.25]],c2,p,.7,8,s*1.45);wheel(p,-1,s*1.65,.4,.7);for(const x of [-3,-.6,1.6])bx(.5,.45,.1,glass,x,2.4,s*1.27,p);bx(.8,1.6,.1,c2,3.2,2,s*1.27,p);}wheel(p,5,0,.32,.8);cy(.06,.06,2.6,6,steel,7.6,1.35,.6,p,'x');
  const w=group(fold?-1.7:0,3.95,0,p);if(fold){w.rotation.y=PI/2;bx(1.5,.36,12.6,wD,-.2,.05,0,w);}else{bx(2.5,.42,14,c,0,.05,0,w);bx(.7,.2,13,c2,-1.3,-.02,0,w);}cy(.95,1.05,.5,14,c2,0,-.2,0,w);
  for(const s of [1,-1]){const n=group(0,.05,s*7.1,w),r=(X,Y)=>{const g=name(group(X,Y,0,n),'rotor');return g;};
    if(fold){loft([[-2.4,0,.5,.5],[-1,0,.7,.62],[1.4,0,.65,.6],[2.6,0,.35,.35]],c,n,.8,10);cy(.45,.5,.2,10,blk,-2.4,0,0,n,'x');const g=r(2.9,0);cy(.16,.32,.8,8,steel,0,0,0,g,'x');for(const k of [-1,0,1])bx(.5,.1,5.7,blk,-.45+k*.72,.1,-s*2.95,g).rotation.y=s*k*.05;}
    else{const q=group(0,0,0,n);q.rotation.z=PI/2;loft([[-2.4,0,.5,.5],[-1,0,.7,.62],[1.4,0,.65,.6],[2.6,0,.35,.35]],c,q,.8,10);cy(.45,.5,.2,10,blk,0,-2.4,0,n);const g=r(0,2.9);cy(.12,.34,.7,8,steel,0,.1,0,g);for(let i=0;i<3;i++){const h=group(0,0,0,g);h.rotation.y=i*PI*2/3+.3*s;bx(5.4,.12,.8,blk,3.1,.05,0,h);bx(.5,.14,.82,lite,5.5,.05,0,h);}}}};
const stallion=(p,c,c2,fold)=>{
  loft([[-7,2.9,.8,.9],[-5,2.3,1.35,1.35],[4.6,2.2,1.4,1.35],[6.4,2,1.15,1.2],[7.8,1.7,.75,.9],[8.4,1.6,.35,.5]],c,p,.6,12);
  hex([[6,2.35,-1.12],[8,1.95,-.75],[8,1.95,.75],[6,2.35,1.12],[5.6,3.35,-.85],[6.7,3.1,-.7],[6.7,3.1,.7],[5.6,3.35,.85]],glass,p);bx(1.8,.08,.12,c,7.2,2.65,0,p).rotation.z=-.65;
  loft([[-13.2,3.9,.45,.35],[-6.4,3.2,.75,.85]],c,p,.8,10);loft([[-4.4,3.7,.35,.8],[-2.8,4,.65,1.25],[2.4,4,.65,1.2],[4.2,3.6,.35,.7]],c2,p,.7);
  for(const s of [1,-1]){loft([[-1.2,4.05,.4,.4],[-.4,4.1,.55,.55],[2.4,4.1,.55,.55],[3.2,4.1,.4,.4]],c,p,1,10,s*1.7);cy(.36,.36,.15,10,blk,3.25,4.1,s*1.7,p,'x');cy(.35,.4,.7,10,blk,-1.5,4.05,s*1.8,p,'x');
    loft([[-4.6,1.2,.35,.35],[-3.4,1.2,.7,.65],[1.6,1.2,.7,.65],[2.8,1.2,.35,.35]],c2,p,.7,8,s*1.9);loft([[-3.2,1.25,.2,.2],[-2,1.25,.48,.48],[1.6,1.25,.48,.48],[2.8,1.25,.15,.15]],c,p,1,8,s*3.1);bx(1.2,.25,1.2,c2,-.4,1.6,s*2.7,p);wheel(p,-2.2,s*2,.45,.6);for(let i=0;i<4;i++)bx(.55,.5,.1,glass,-3.4+i*2,2.7,s*1.37,p);bx(.9,1.6,.1,c2,4.6,2.1,s*1.37,p);}wheel(p,5.8,0,.36,.7);
  cy(.5,.5,1.6,10,blk,-3.3,4.8,0,p,'x');const f=[[-14.6,3.7,-.16],[-12.4,3.7,-.16],[-12.4,3.7,.16],[-14.6,3.7,.16]];hex([...f,[-15.6,7.4,.5],[-14.4,7.4,.5],[-14.4,7.4,.7],[-15.6,7.4,.7]],c,p);bx(.95,.5,.5,team,-14.85,6.7,.5,p);bx(1.3,.14,3.6,c,-14.6,6.6,-1.6,p);
  {const g=name(group(-14.8,6.6,1,p),'rotor');cy(.2,.2,.5,8,steel,0,0,-.05,g,'z');for(let i=0;i<4;i++){const h=group(0,0,.15,g);h.rotation.z=i*PI/2+.5;bx(3,.32,.08,blk,1.5,0,0,h);}}
  cy(.3,.6,1.1,10,steel,.2,5,0,p);{const g=name(group(.2,5.6,0,p),'rotor');cy(.7,.8,.45,12,steel,0,0,0,g);for(let i=0;i<7;i++){const h=group(0,.05,0,g);h.rotation.y=fold?PI+(i-3)*.085:.25+i*PI*2/7;h.rotation.z=fold?-.06:-.025;const R=fold?11:12;bx(R-1,.1,.72,blk,R/2+.4,0,0,h);bx(1.6,.2,.3,steel,1,0,0,h);if(!fold)bx(.6,.12,.74,lite,R-.4,0,0,h);}}};
// hovercraft 26.4 x 14.3 m, bow +X, waterline at y=0
const lcac=(p,x,y,z)=>{const g=group(x,y,z,p);g.name='landing_craft';
  hex([[-12.6,-.4,-6.2],[12.4,-.4,-5.2],[12.4,-.4,5.2],[-12.6,-.4,6.2],[-13,1.4,-7],[13,1.4,-6],[13,1.4,6],[-13,1.4,7]],rub,g);bx(25,.5,12.8,steel,-.2,1.6,0,g);bx(24.6,.14,8,deckC,-.2,1.9,0,g);
  for(const s of [1,-1]){bx(20,1.9,2.1,greyC,-1,2.8,s*5.2,g);bx(20.2,.12,2.2,seam,-1,3.8,s*5.2,g);for(let i=0;i<5;i++)bx(1.6,.9,.2,seam,-9.4+i*4,2.9,s*6.28,g);for(const k of [-4,1,5])cy(.75,.75,.35,14,steel,k,3.95,s*5.2,g);
    cy(.55,.55,2.6,10,steel,8,4.2,s*5,g,'x');cy(.5,.5,.2,10,blk,-2.4,4.3,s*5.6,g);
    const d=group(-10.6,4.6,s*4,g);const o=ring(1.95,.2,1.5,greyC,.75,0,0,d);o.rotation.z=PI/2;const o2=ring(2.02,.28,.3,seam,.9,0,0,d);o2.rotation.z=PI/2;const f=name(group(0,0,0,d),'propeller');cy(.3,.3,1.1,8,steel,0,0,0,f,'x');for(let i=0;i<4;i++){const h=group(0,0,0,f);h.rotation.x=i*PI/2+.4;bx(.1,1.5,.42,blk,0,.95,0,h).rotation.y=.5;}
    bx(1.4,1.2,1,greyC,0,-2.2,0,d);for(const k of [-.8,.8])bx(1.1,3.6,.12,greyC,-1.3,0,k,d);bx(.15,.15,3.6,seam,-.75,0,0,d);}
  bx(2.6,1.7,2.1,greyC,7.4,4.6,5.1,g);bx(2.7,.6,2.2,glass,7.4,4.9,5.1,g);bx(2.8,.14,2.3,sup,7.4,5.5,5.1,g);bx(1.6,.12,1.2,team,7.4,5.6,5.1,g);cy(.04,.06,2,5,lite,6.4,6.4,5.1,g);bx(1.2,.12,.15,lite,6.4,6.7,5.1,g);
  for(const [X,c] of [[-4,sand],[3.4,sand2]]){bx(5.6,.9,2.1,c,X,2.9,0,g);bx(1.7,.9,1.9,c,X+.9,3.7,0,g);bx(.1,.5,1.6,glass,X+1.8,3.75,0,g);for(const a of [-1.9,1.9])for(const s of [1,-1])cy(.5,.5,.4,10,rub,X+a,2.45,s*.95,g,'z');}return g;};

// ===== HULL (true 257 x 32.3 m) =====
const D=27.7,d=8.1,grey=paint(0x79858b),greyB=paint(0x737e84),greyC=paint(0x808b8f),sup=paint(0x7d888d),deck=M(0x33383a),deckB=M(0x2f3436),deckC=M(0x393e40),bot=paint(0x5f322b),boot=M(0x1c1e1f),seam=M(0x70797d),inner=M(0x868d89),scuff=M(0x272b2c),
  gA=paint(0x69737a),gB=paint(0x59636a),jA=paint(0x636b70),jB=paint(0x555d62),mA=paint(0x737c7f),mB=paint(0x5f686b),wD=paint(0x3c4449),sand=paint(0x7d7258),sand2=paint(0x595c46);
const stern=u=>u<.28?4.2*(1-(u/.28)**2.1):0, bowT=(u,a,p)=>u<a?0:((u-a)/(1-a))**p;
const H=mkHull({d,top:26.9,xs:-125,fl:.95,xb:y=>y>=d?110+14.5*((y-d)/18.8)**1.15:106+4*(y/d),w0:u=>(15.5+.6*Math.min(1,u/.2))*(1-bowT(u,.6,1.55))+.3,w1:u=>16.1-10.2*bowT(u,.8,1.9),yb:stern});
H.skin([stern,u=>stern(u)+(d-stern(u))*.1,u=>stern(u)+(d-stern(u))*.3,u=>stern(u)+(d-stern(u))*.6,()=>7.4],bot,true);
H.skin([()=>7.4,()=>8.8],boot);H.skin([()=>8.8,()=>11,()=>14,()=>17,()=>20,()=>23.5,()=>26.9],grey);
loft([[92,2.9,2.3,1.1],[104,2.9,2.4,1.9],[110,3,2.1,1.7],[113.6,3.1,.9,.8]],bot);
let q=5;const rnd=()=>(q=q*16807%2147483647)/2147483647;
for(let i=0;i<14;i++)H.both(-122+i*16.95,-121.85+i*16.95,8.9,24.3,.2,seam);for(const y of [12.6,19])for(let i=0;i<8;i++)H.both(-124.6+i*28,-96.6+i*28,y,y+.14,.2,seam);
{const X=[-124.9,-70,-10,50,72,84,94,103,111,117,121.5];for(let i=0;i<10;i++)H.both(X[i],X[i+1],24.6,25.35,.28,team);}
// stern frame around the open dock
const ZW=8.4,YT=16.6;
for(const s of [1,-1])for(const [a,b] of [[4.2,7.4],[7.4,8.8],[8.8,17],[17,26.9]]){const m=a<7?bot:a<8?boot:grey,A=H.W(0,a+.01),B=H.W(0,b-.01),z=s*ZW;hex([[-125.3,a,z],[-123.6,a,z],[-123.6,a,s*A],[-125.3,a,s*A],[-125.3,b,z],[-123.6,b,z],[-123.6,b,s*B],[-125.3,b,s*B]],m);}
bx(1.7,26.9-YT,ZW*2+.2,grey,-124.45,(26.9+YT)/2,0);bx(1.7,.8,17,bot,-124.45,4.4,0);
bx(60,.4,17.2,steel,-94.6,4.8,0);bx(60,.4,17.2,inner,-94.6,YT+.2,0);bx(.5,12.4,17.2,inner,-65,10.7,0);
for(const s of [1,-1]){bx(60,12.2,.4,inner,-94.6,10.7,s*8.55);bx(59,.45,.5,steel,-94.6,10.6,s*8.3);for(let i=0;i<9;i++){bx(.35,6,.4,steel,-122+i*6,13.4,s*8.3);bx(1.2,.2,.3,mats.lamp,-119+i*6,YT-.05,s*5);}
  bx(.4,9.4,.6,seam,-125.5,12.2,s*8.9);bar([-125.3,14.6,s*8.8],[-133,7.6,s*8],.22,steel);bx(.7,1.2,1,steel,-125.6,17.6,s*7.6);}
bx(.4,.6,18.4,seam,-125.5,YT+.3,0);
{const r=group(-125.3,6.9,0);r.name='ramp';r.rotation.z=.07;bx(8.6,.6,16.4,greyB,-4.3,-.1,0,r);for(const s of [1,-1])bx(8.6,.9,.4,greyB,-4.3,.3,s*8,r);for(let i=0;i<8;i++)bx(.18,.2,15.4,steel,-.8-i*1.05,.28,0,r);}
lcac(root,-106.5,d,0);
deckNum('5',2.4,-125.4,21.3,0,white,true);
for(const s of [1,-1]){for(let i=0;i<2;i++){bx(.4,2.6,2.2,seam,-125.4,22.6,s*(10.4+i*2.9));bx(.5,2,1.6,blk,-125.45,22.6,s*(10.4+i*2.9));}for(const y of [11,13.2])bx(.45,.4,1.3,steel,-125.4,y,s*12.6);bx(.4,2.2,1.1,greyC,-125.4,17.6,s*12.4);for(let i=0;i<9;i++)bx(.4,.08,.5,rl,-125.45,9.2+i*.8,s*14.3);}
bx(.45,.12,30,seam,-125.4,20,0);
rail([[-126.5,-13.6],[-126.5,13.6]],D-.9,rl,root,3,.9);
// ===== FLIGHT DECK 250 x 32.3 =====
const DP=[[-126.6,-14],[-126.6,14],[-124.5,16.3],[92,16.3],[108,15],[119,12.6],[125.6,9.6],[126.3,8],[126.3,-8],[125.6,-9.6],[119,-12.6],[108,-15],[92,-16.3],[-124.5,-16.3]];
const edge=x=>{for(let i=3;i<7;i++){const [a,b]=[DP[i],DP[i+1]];if(x<=b[0])return a[1]+(b[1]-a[1])*Math.max(0,x-a[0])/(b[0]-a[0]);}return 9;};
K.plate(DP,26.8,27.3,grey,root,0);K.plate(DP.map(([x,z])=>[x*.9985,z*.985]),27.25,D,deck,root,0);
// overhang under the forward corners
for(const s of [1,-1]){const Q=[84,94,104,113,121];for(let i=0;i<4;i++){const a=Q[i],b=Q[i+1],f=(x,y,e)=>[x,y,s*(H.Z(x,y)-.3+e)];hex([f(a,21.5+i*.5,0),f(b,22+i*.5,0),[b,22+i*.5,0],[a,21.5+i*.5,0],[a,26.9,s*(edge(a)-.25)],[b,26.9,s*(edge(b)-.25)],[b,26.9,0],[a,26.9,0]],grey);}}
hex([[118,22.6,-5],[122.6,24.4,-3.4],[122.6,24.4,3.4],[118,22.6,5],[118,26.9,-12.4],[126,26.9,-8.4],[126,26.9,8.4],[118,26.9,12.4]],grey);
// plate wear, seams, scuffs
for(let i=0;i<20;i++)for(let j=0;j<5;j++){if(rnd()<.62)continue;const x=-114+i*11,z=-13+j*6.2;bx(10.8,.14,6,rnd()>.5?deckB:deckC,x,D+.02,z);}
for(let i=0;i<21;i++)bx(.14,.18,31,scuff,-119.5+i*11,D+.03,0);for(const z of [-9.9,-3.7,2.5])bx(236,.18,.14,scuff,-4,D+.03,z);
for(let i=0;i<11;i++)bx(4+rnd()*8,.2,.4,scuff,-112+i*20.8,D+.03,-6.5+(rnd()-.5)*7);
const cz=-6.6,spot=[96,68,40,8,-20,-46,-76,-108];
for(let i=0;i<41;i++)bx(3,.24,.32,yel,-121+i*6,D+.06,cz);
bx(212,.24,.28,white,-18,D+.06,4.9);bx(214,.24,.28,white,-16,D+.06,-15.1);bx(.28,.24,29,white,-124.4,D+.06,0);
spot.forEach((x,i)=>{ring(4,.28,.24,white,x,D,cz);bx(.28,.24,13,white,x,D+.06,cz);deckNum(String(i+1),2.4,x-5.8,D+.06,cz+5.4,white);});
deckNum('5',7.5,114,D+.07,5.5,white);
bx(1.1,.3,23,team,121.5,D+.06,0);bx(1.1,.3,29,team,-122.6,D+.06,0);bx(7,.28,4,team,-117,D+.05,11.2);deckNum('5',2.8,-117,D+.17,11.2,white);
for(const [x,z] of [[84,12],[34.6,1.8],[-38,8.6],[56,-13.4]]){bx(2.2,.22,1.8,seam,x,D+.05,z);bx(1.8,.3,1.4,deckC,x,D+.05,z);}
// deck-edge elevators, both raised
const EL=[[-16.5,-1],[-50.5,1]];
for(const [x,s] of EL){const e=name(group(x,D,s*16.2),'elevator');bx(15.2,.7,5.6,deckC,0,-.36,s*2.6,e);bx(15.2,.16,7.6,deckC,0,.02,s*-3.9,e);for(const [w,h,X,Z] of [[15.2,.25,0,s*5.2],[15.2,.25,0,s*-7.6],[.25,12.8,-7.4,s*-1.2],[.25,12.8,7.4,s*-1.2]])bx(w,.24,h,yel,X,.05,Z,e);
  for(const k of [-7,-2.4,2.4,7])hex([[k-.18,-3.2,0],[k+.18,-3.2,0],[k+.18,-3.2,s*.8],[k-.18,-3.2,s*.8],[k-.18,-.6,0],[k+.18,-.6,0],[k+.18,-.6,s*5.2],[k-.18,-.6,s*5.2]],greyB,e);bx(15,.35,.25,greyB,0,-.95,s*5.2,e);rail([[-7.4,s*5.5],[7.4,s*5.5]],-.5,rl,e,2.5,.5);
  H.patch(x-8.6,x+8.6,12.2,22.6,.22,greyC,s);H.patch(x-8,x+8,12.8,22,.3,blk,s);for(let i=0;i<4;i++)H.patch(x-7.6+i*1.6,x-6.3+i*1.6,12.9,21.8,.4,greyB,s);bx(17,.35,1.8,steel,x,12.4,s*16.8);rail([[x-8.4,s*17.6],[x+8.4,s*17.6]],12.5,rl,root,2.8,1);for(const k of [-9,9])H.patch(x+k-.35,x+k+.35,10.5,26,.75,greyB,s);}
const offEl=(x,s)=>EL.some(e=>e[1]===s&&Math.abs(x-e[0])<9.4);
// deck edge: nets, gallery walkways, life rafts
for(const s of [1,-1])for(let i=0;i<27;i++){const x=-121+i*8;if(x>90||offEl(x,s))continue;bx(7.8,.1,1.3,i%2?steel:seam,x,27.05,s*16.95).rotation.x=s*-.22;bx(8,.1,.1,rl,x,27.2,s*17.6);if(i%3==0)bx(.35,.25,.25,mats.lamp,x,D+.08,s*15.9);}
for(const s of [1,-1])for(const [a,b] of [[-118,-104],[-98,-64],[-36,-28],[4,30],[36,62],[66,88]]){if(offEl(a,s)||offEl(b,s))continue;const l=b-a,m=(a+b)/2;bx(l,.2,1.7,greyB,m,23.6,s*16.9);rail([[a,s*17.7],[b,s*17.7]],23.7,rl,root,6,1);for(let k=0;k<l/8;k++)bar([a+1+k*8,22,s*16],[a+1+k*8,23.5,s*17.6],.14,greyB);
  for(let k=0;k<Math.floor(l/9);k++)for(let j=0;j<3;j++)cy(.36,.36,1.35,10,lite,a+2+k*9+j*1.6,24.25,s*16.7,root,'x');for(let k=0;k<Math.floor(l/11);k++){H.patch(a+7+k*11,a+8+k*11,23.7,25.5,.26,seam,s);}}
rail([[92,16],[108,14.7],[119,12.3],[125.2,9.4]],D-.9,rl);rail([[92,-16],[108,-14.7],[119,-12.3],[125.2,-9.4]],D-.9,rl);
// ===== HULL SIDES =====
H.num('5',99,14.2,4.2,blk,.24);H.num('5',99.25,14.45,4.2,white,.34);
for(let i=0;i<21;i++){const x=-116+i*9.7;for(const s of [1,-1]){if(offEl(x,s)||x>92)continue;H.patch(x,x+.55,20.2,20.75,.26,blk,s);if(i%2)H.patch(x+3,x+4.4,18.6,19.7,.26,seam,s);if(i%3==1)H.patch(x+5.6,x+6.7,14,16.1,.24,seam,s);}}
for(const s of [1,-1]){
  // boat pockets with rigid boats
  for(const x of s>0?[-24,-10]:[14,28]){H.patch(x-.3,x+10.3,14.2,20.6,.24,greyC,s);H.patch(x,x+10,14.5,20.3,.32,blk,s);bx(10,.25,1.8,steel,x+5,14.7,s*16.7);rail([[x,s*17.5],[x+10,s*17.5]],14.8,rl,root,3.3,1);for(const k of [1,9]){bar([x+k,20,s*16.2],[x+k,19.6,s*18],.2,rl);bar([x+k,19.6,s*17.9],[x+k,16.8,s*17.1],.07,blk);}rhib(root,x+5,15.2,s*17,0,.95);}
  // fuelling stations and side ports
  for(const x of [-64,70])if(x<80){H.patch(x,x+5,13.4,17.4,.26,greyC,s);H.patch(x+.3,x+4.7,13.7,17.1,.34,blk,s);bar([x+2.5,17.2,s*H.Z(x,17)],[x+2.5,17.6,s*(H.Z(x,17)+1.6)],.2,rl);}
  H.patch(-88,-76,10.2,14.8,.24,greyC,s);for(let i=0;i<5;i++)H.patch(-87.6+i*2.3,-85.6+i*2.3,10.5,14.5,.32,greyB,s);
  for(let i=0;i<7;i++)H.patch(76,76.6,9.4+i*1.6,9.5+i*1.6,.3,rl,s);for(let i=0;i<5;i++){H.patch(103,103.4,3+i*1,3.4+i*1,.18,lite,s);H.patch(-120,-119.6,5+i*.8,5.3+i*.8,.18,lite,s);}
  for(const x of [104,-119,-112])H.patch(x,x+2.2,20,21.8,.28,blk,s);
  {const x=108,z=s*(H.Z(x,18)+.4);H.patch(x-1.2,x+1.2,17.6,20,.26,blk,s);bx(.4,2.4,.36,steel,x,17.8,z);bx(2.2,.45,.5,steel,x,16.7,z);H.patch(x-.5,x+.5,11,16.4,.2,rust,s,.4);}
  cy(.18,.18,150,8,seam,-20,11.4,s*16.3,root,'x');
  // shafts, struts, screws, rudders, bilge keels
  const zs=s*6.6;bar([-72,2.6,zs],[-106,3,zs],.75,bronze);bx(1.2,3,.4,bot,-104,4.6,zs);bx(1.2,3,.4,bot,-90,3.8,zs);screw(-107.4,3,zs,2.45,5);hex([[-117.5,.6,zs-.2],[-112.6,.6,zs-.2],[-112.6,.6,zs+.2],[-117.5,.6,zs+.2],[-117.8,5.6,zs-.4],[-112,5.6,zs-.4],[-112,5.6,zs+.4],[-117.8,5.6,zs+.4]],bot);
  bx(80,.9,.3,bot,-8,1.1,s*13).rotation.x=s*-.7;
  // stern sponsons for the close-in guns, bow sponsons for missiles
  hex([[-119,20.5,s*15],[-111,20.5,s*15],[-111,20.5,s*16],[-119,20.5,s*16],[-121,24.2,s*15],[-110,24.2,s*15],[-110,24.2,s*20.6],[-121,24.2,s*20.6]],grey);rail([[-121,s*16.4],[-121,s*20.4],[-110,s*20.4],[-110,s*16.4]],24.2,rl,root,2.4,1);phal(-115.5,24.2,s*18.4,PI-s*.8);
}
// anchor gear and breakwater line on the open deck end
boxLauncher(-123,D,-12.4,2.6,7,3,1.5,1.2);
// ===== ISLAND =====
const zi=11,w0=4.7;
const blk3=(x0,x1,h,y0,y1,m=sup,t=.25,tx=.5)=>taper([x0,x1,zi-h,zi+h],[x0+tx,x1-tx,zi-h+t,zi+h-t],D+y0,D+y1,m);
blk3(-34,31,w0,0,6);blk3(-31,29.5,4.3,6,9.2);blk3(-31,-13,4.1,9.2,12);blk3(8.4,29,4.4,9.2,12.2);
bx(65.4,.25,9.9,greyB,-1.5,D+6,zi);bx(61,.25,9,greyB,-.8,D+9.2,zi);
for(const s of [1,-1])bx(62,.4,.3,team,-1.5,D+5.2,zi+s*4.52);
// two window bands: flag bridge and pilot house, with wings
const brid=(x0,x1,h,y,wing)=>{taper([x0,x1,zi-h,zi+h],[x0,x1+.5,zi-h-.1,zi+h+.1],D+y,D+y+1.1,sup);taper([x0+.3,x1+.45,zi-h,zi+h],[x0+.3,x1-.1,zi-h+.25,zi+h-.25],D+y+1.1,D+y+2.3,glass);taper([x0,x1+.7,zi-h-.25,zi+h+.25],[x0,x1+.4,zi-h-.1,zi+h+.1],D+y+2.3,D+y+2.8,sup);
  const n=Math.round((x1-x0)/1.9);for(let i=0;i<=n;i++)for(const s of [1,-1])bx(.16,1.25,.24,sup,x0+.4+i*(x1-x0-.4)/n,D+y+1.7,zi+s*(h-.07));for(let i=0;i<=7;i++)bx(.26,1.3,.16,sup,x1+.2,D+y+1.7,zi-h+.3+i*(2*h-.6)/7);
  if(wing)for(const s of [1,-1]){bx(3,.2,2,greyB,x1-3,D+y,zi+s*(h+.9));bx(3,1,.12,sup,x1-3,D+y+.6,zi+s*(h+1.85));for(const k of [-1.45,1.45])bx(.12,1,1.8,sup,x1-3+k,D+y+.6,zi+s*(h+1));bar([x1-3,D+y-1.4,zi+s*h],[x1-3,D+y,zi+s*(h+1.6)],.18,sup);}};
brid(14,28.4,4.5,12.2,1);bx(12,.4,8.4,greyB,20.6,D+15.1,zi);brid(16,26.6,4,15.2,0);blk3(8.4,14,3.6,12.2,15.2);
rail([[8.6,zi-4.4],[14,zi-4.4]],D+12.2,rl);rail([[8.6,zi+4.4],[14,zi+4.4]],D+12.2,rl);
rail([[16,zi-4],[27,zi-4],[27,zi+4],[16,zi+4]],D+18,rl,root,3,1);bx(5,.16,3.2,team,20.6,D+18.05,zi);
phal(29,D+6.05,zi,0);phal(24.8,D+18,zi+2.2,0);boxLauncher(25,D+18,zi-2.2,0,7,3,1.3,1.1);
// primary flying control, port side aft
taper([-13,-4,zi-6.2,zi-4],[-13.3,-3.7,zi-6.7,zi-4],D+6.6,D+7.6,sup);taper([-13.2,-3.8,zi-6.6,zi-4],[-13,-4,zi-6.2,zi-4],D+7.6,D+9,glass);bx(10,.3,2.9,sup,-8.5,D+9.15,zi-5.2);for(let i=0;i<7;i++)bx(.16,1.4,.22,sup,-13+i*1.5,D+8.3,zi-6.5);
// funnels
for(const [a,b] of [[-29,-17],[-3,7]]){taper([a,b,zi-3.2,zi+3.2],[a+.6,b-1.6,zi-2.7,zi+2.7],D+9.2,D+17.6,sup);const c=(a+b)/2-.5,l=b-a-2.2;bx(l+.35,.8,5.75,team,c,D+16.9,zi);bx(l-.4,.35,4.9,blk,c,D+17.75,zi);
  for(let i=0;i<4;i++){const x=c-l/2+1.2+i*(l-2.4)/3;cy(.55,.6,1.7,12,blk,x,D+18.5,zi+(i%2?.95:-.95)).rotation.z=.18;}
  for(const k of [1,-1]){for(let i=0;i<2;i++)vent(a+3.1+i*(l/2),D+13.2,zi+k*2.98,k,l/2-1,3,seam);for(const x of [a+.9,b-1.5])bx(.12,7.6,.3,rl,x,D+13.2,zi+k*2.95);}}
// forward mast: plated foot, platforms, lattice topmast, air-search antenna
taper([9.4,14.6,zi-2.1,zi+2.1],[10.6,13.6,zi-1.3,zi+1.3],D+15.2,D+22,sup);deckRail(8.6,15.4,zi-2.7,zi+2.7,D+22,greyB,rl);lattice(12,zi,D+22,D+31.4,1.2,.5,5,rl,.17);
for(const [y,w] of [[25,7],[28,8.6],[30.4,5]]){bx(.18,.2,w,rl,12,D+y,zi);for(const s of [1,-1]){cy(.04,.05,1.5,5,rl,12,D+y+.8,zi+s*w*.46);bx(.35,.45,.35,seam,12,D+y+.3,zi+s*w*.3);bar([12,D+y-1.4,zi+s*.5],[12,D+y,zi+s*w*.35],.08,rl);}}
bx(2,.15,2,greyB,12,D+31.4,zi);cy(.06,.1,3.4,6,rl,12.6,D+33,zi);{const g=name(group(12,D+31.5,zi),'radar');cy(.18,.22,.5,8,steel,0,.2,0,g);bx(.25,.35,2.4,lite,0,.6,0,g);}
{const g=name(group(14.4,D+22.1,zi),'radar');cy(.4,.55,1.3,10,steel,0,.6,0,g);g.rotation.y=.5;const f=group(.5,2.9,0,g);f.rotation.z=.12;for(let j=0;j<5;j++)for(let i=0;i<6;i++){const a=(i-2.5)*1.2,b=a+1.2,c=v=>.09*v*v;if(i<5)bar([c(a),-1.6+j*.8,a],[c(b),-1.6+j*.8,b],.09,lite,f);if(j<1)bx(.1,3.3,.1,seam,c(a),0,a,f);}bar([0,-1.5,0],[2,-.6,0],.12,steel,f);bx(.3,.4,.7,steel,2,-.5,0,f);bx(.9,.25,.25,steel,-.3,-1.6,0,f);}
// after mast with three-dimensional radar
lattice(-9,zi,D+9.2,D+22.6,1.7,1,5,rl,.2);deckRail(-11.2,-6.8,zi-2.2,zi+2.2,D+22.7,greyB,rl);for(const s of [1,-1]){bx(.16,.18,3.6,rl,-9,D+19,zi+s*2.6);bx(.5,.6,.5,seam,-9,D+19.4,zi+s*3.9);cy(.05,.06,2,5,rl,-9,D+20,zi+s*4.3);}
{const g=name(group(-9,D+22.8,zi),'radar');cy(.55,.7,1.2,12,steel,0,.6,0,g);g.rotation.y=-.7;const f=group(.4,3.3,0,g);f.rotation.z=.2;bx(.35,4.1,4.3,seam,0,0,0,f);for(let i=0;i<9;i++)bx(.14,.12,4.2,lite,.24,-1.85+i*.46,0,f);for(const s of [1,-1])bx(.5,4.2,.12,lite,.05,0,s*2.2,f);bx(1.1,1,1.4,steel,-.6,-1.2,0,f);}
{const g=name(group(-26,D+12,zi-3.4),'radar');cy(.12,.18,2.6,8,rl,0,1.3,0,g);bx(.22,.3,2,lite,0,2.7,0,g);}
dome(1.15,-15,D+12,zi+2.4,.6);dome(1.15,-15,D+12,zi-2.4,.6);dome(1.2,10.6,D+15.2,zi+3.1,.5);dome(.7,17.4,D+18,zi+3,.5);dome(.7,17.4,D+18,zi-3,.5);dome(.9,-32.4,D+6.1,zi+2.4,.5);
for(const [x,y,z,h] of [[-30,12,3.4,7],[-30,12,-3.4,7],[9,12.2,-4,8],[9,12.2,4,8],[-33,6,4,6],[-33,6,-4,6]])whip(x,D+y,zi+z,h);
// island faces
for(const k of [1,-1]){const z=zi+k*4.6,z2=zi+k*4.2;windows(-28,27,8,D+7.8,z2,.6,.55,lite);windows(10,27,7,D+10.9,zi+k*4.32,.6,.55);windows(-28.6,-15,4,D+10.8,zi+k*4.02,.6,.55);
  for(let i=0;i<9;i++){const x=-31+i*7.4;door(x,D,z,seam,greyC);if(i%2)vent(x+3.4,D+2.8,z,k,2.4,1.7,seam);else{bx(1.4,1.1,.5,greyC,x+3,D+1.6,z);if(i<8)bx(.5,.5,.4,seam,x+4.6,D+1.3,z);bx(.4,.5,.35,red,x+1.3,D+1.2,z);}}
  for(let i=0;i<7;i++)bx(.12,5.4,.42,rl,-29+i*9.6,D+2.8,z);bx(62,.12,.42,rl,-1.5,D+4,z);bx(62,.16,.42,rl,-1.5,D+4.4,z);ladder(-13.6,D,D+6,z,rl);ladder(9.2,D+6,D+12.2,zi+k*4.42,rl);ladder(24,D,D+6,z,rl);
  rail([[-33.6,zi+k*4.85],[30.8,zi+k*4.85]],D+6.1,rl,root,6.5,1);rail([[-31,zi+k*4.4],[-13,zi+k*4.4]],D+9.3,rl,root,6,1);for(let i=0;i<8;i++)cy(.36,.36,1.3,10,lite,-22+i*1.55,D+6.6,zi+k*4.5,root,'x');
  bx(2,1,.9,seam,2,D+9.8,zi+k*3.8);bx(1.4,1.3,.8,greyC,-11.6,D+9.9,zi+k*3.6);door(26.6,D+6.1,z2,seam,greyC);}
rail([[30.8,zi-4.85],[30.8,zi+4.85]],D+6.1,rl);door(18,D+6.1,zi-4.2,seam,greyC);bx(.4,2.1,1,seam,30.9,D+1.2,zi-2);vent(29.4,D+3.4,zi-4.6,1,2.2,1.6,seam);for(let i=0;i<3;i++)bx(.4,1.6,1.4,seam,30.85,D+3.4,zi-.4+i*1.9);
// boat and aircraft crane parked behind the island
{const g=group(-37.6,D,13);g.rotation.y=.12;bx(5.4,.9,2.4,yel,0,1.1,0,g);for(const i of [-1.8,1.8])for(const s of [1,-1])cy(.6,.6,.5,12,rub,i,.6,s*1.1,g,'z');const t=group(-.6,1.5,0,g);t.name='crane';bx(1.9,1.2,1.9,yel,0,.6,0,t);bx(1,.9,.7,glass,.9,.8,.6,t);bar([0,1.1,-.2],[6.4,2.4,-.2],.4,yel,t);bx(.4,.6,.4,steel,6.4,2,-.2,t);}
// ===== AIRCRAFT =====
const proto=f=>{const g=new T.Group();f(g);return g;},P={os:proto(g=>osprey(g,gA,gB,false)),jt:proto(g=>jet(g,jA,jB)),ch:proto(g=>stallion(g,mA,mB,false)),cf:proto(g=>stallion(g,mA,mB,true)),hk:proto(g=>hawk(g,gA,gB,false)),hf:proto(g=>hawk(g,gA,gB,true)),ah:proto(g=>attack(g,mA,mB,0,false)),af:proto(g=>attack(g,mB,mA,0,true))};
N.rotor=0;const park=(k,x,z,r)=>{const g=P[k].clone();g.position.set(x,D+.02,z);g.rotation.y=r;name(g,'aircraft');g.traverse(o=>{if(o!==g&&/^rotor/.test(o.name))name(o,'rotor');});root.add(g);return g;};
park('os',96,cz+1,0);park('ah',68,cz-2,0);park('hk',40,cz-1.6,0);park('ch',8,cz,0);park('os',-46,cz-.6,0);park('cf',-104,cz-2,0);
park('os',46.5,7.6,1.45);park('os',76.5,7.6,1.45);
for(let i=0;i<5;i++)park('jt',-64+i*-11.2,9.4,.95);park('hf',-50.5,14.4,PI);park('af',-16.5,-15.4,PI);
// tractors, dollies, stores
tug(33.4,D+.03,4.2,.5,1);tug(-60,D+.03,1.4,.3,1);
for(let i=0;i<6;i++)bx(1.3,1+.3*(i%2),1.2,[greyC,seam,lite,sand2][i%4],33.4+(i%3)*1.7,D+.45,15-(i/3|0)*1.5);
for(let i=0;i<2;i++){const g=group(-29+i*4.4,D+.02,4.2);bx(3,.18,1.1,yel,0,.55,0,g);for(const k of [-1,1])for(const s of [1,-1])cy(.25,.25,.2,8,rub,k,.25,s*.5,g,'z');for(const s of [-.3,.3])cy(.17,.17,2.6,8,seam,0,.8,s,g,'x');}
}});
