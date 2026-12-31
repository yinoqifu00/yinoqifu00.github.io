// Interactive assembly. The arm, its joints and its materials are built locally.
(() => {
  'use strict';
  const canvas = document.querySelector('#arm');
  const stage = canvas.parentElement;
  const rail=stage.querySelector('input');
  const hint=stage.querySelector('.arm-hint');
  const reset=stage.querySelector('.arm-reset');
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true, premultipliedAlpha:false });
  if (!gl) return;

  const TAU = 2*Math.PI, X=[1,0,0], Y=[0,1,0], Z=[0,0,1], O=[0,0,0];
  const add = (a,b,k=1) => [a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
  const sub = (a,b) => add(a,b,-1);
  const mul = (v,k) => [v[0]*k,v[1]*k,v[2]*k];
  const cross = ([x,y,z],[u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const len = v => Math.sqrt(dot(v,v));
  const unit = v => mul(v,1/(len(v)||1));
  const mix = (a,b,t) => a+(b-a)*t;
  const lerp = (a,b,t) => add(a,sub(b,a),t);
  const clamp = x => Math.min(1,Math.max(0,x));
  const ease = t => (t=clamp(t), t*t*t*(10+t*(-15+6*t)));
  const frame = (p,x=X,y=Y,z=Z) => [...x,0,...y,0,...z,0,...p,1];
  const between = (a,b,z) => {
    const y=unit(sub(b,a));
    return frame(a,cross(y,z),y,z);
  };

  const IVORY=0, RUBBER=1, STEEL=2, ORANGE=3, CARBON=4, TITANIUM=5, COPPER=6;
  const BASE=0, WAIST=1, ARM=2, ELBOW=3, LINK=4, WRIST=5, HAND=6, LEFT=7, RIGHT=8;
  const vertices=[],indices=[];
  // Rigid parts carry a local extraction axis and a window along the assembly timeline.
  let bone=BASE, slide=[0,0,0,0,1];
  function piece(joint,offset=O,begin=0,end=1){
    bone=joint; slide=[...offset,begin,end];
  }
  function skin(rows,mat){
    const stride=rows[0].length,start=vertices.length/13;
    for(const row of rows) for(const [p,n] of row)vertices.push(...p,...n,mat,bone,...slide);
    for(let i=1;i<rows.length;i++)for(let j=0;j<stride;j++){
      const a=start+(i-1)*stride+j,b=start+(i-1)*stride+(j+1)%stride;
      // A collapsed end ring needs only one triangle per sector.
      if(rows[i-1][j][0]!==rows[i-1][(j+1)%stride][0])indices.push(a,b,b+stride);
      if(rows[i][j][0]!==rows[i][(j+1)%stride][0])indices.push(a,b+stride,a+stride);
    }
  }
  // Each pair of adjacent rings defines a machined surface or bevel.
  function lathe(p,axis,profile,mat,steps=36) {
    const u=unit(cross(Math.abs(axis[2])>.98 ? Y : Z,axis)), v=cross(axis,u);
    steps=Math.min(steps,Math.max(8,Math.ceil(21*Math.sqrt(Math.max(...profile.map(pair=>pair[1]))))*2));
    const ring=Array.from({length:steps},(_,i)=>{
      const t=TAU*i/steps;
      return add(mul(u,Math.cos(t)),v,Math.sin(t));
    });
    for(let j=1;j<profile.length;j++){
      const [a,r]=profile[j-1],[b,s]=profile[j];
      if(a===b&&r===s)continue;
      skin([[a,r],[b,s]].map(([h,d])=>{
        const center=add(p,axis,h);
        return ring.map(e=>[d?add(center,e,d):center,unit(add(mul(e,b-a),axis,r-s))]);
      }),mat);
    }
  }
  function disc(p,axis,r,width,mat,bevel=.008,steps=36){
    const h=width*.5, e=Math.min(bevel,h*.8,r*.35);
    lathe(p,axis,[[-h,0],[-h,r-e],[-h+e,r],[h-e,r],[h,r-e],[h,0]],mat,steps);
  }
  // Extrude a rounded rectangle along the local Y axis, with optional taper.
  function casing(pos,sections,mat,segments=4){
    const contours=sections.map(([h,w,d,r])=>{
      const result=[];
      for(let i=0;i<4;i++)for(let j=0;j<=segments;j++){
        const t=(i+j/segments)*Math.PI/2, x=Math.cos(t),z=Math.sin(t);
        const a=(i===0||i===3?1:-1)*(w-r), b=(i<2?1:-1)*(d-r);
        result.push([add(pos,[a+r*x,h,b+r*z]),[x,0,z]]);
      }
      return result.reverse();
    });
    for(let i=1;i<contours.length;i++){
      const a=contours[i-1],b=contours[i];
      const surface=[a,b].map(row=>row.map(([p,n],j)=>{
        const delta=sub(b[j][0],a[j][0]);
        return [p,unit(add(mul(n,delta[1]),Y,-dot(n,delta)))];
      }));
      skin(surface,mat);
    }
  }
  function box(p,w,h,d,mat,bevel=.015,radius=bevel){
    const a=w/2,b=d/2,k=h/2;
    const e=Math.min(bevel,k*.8,a*.4,b*.4),r=Math.min(Math.min(a,b)*.94,Math.max(radius,e+.001));
    casing(p,[[-k,0,0,0],[-k,a-e,b-e,r-e],[-k+e,a,b,r],
      [k-e,a,b,r],[k,a-e,b-e,r-e],[k,0,0,0]],mat,2);
  }
  function hose(points,r,mat){
    const curve=[];
    for(let j=0;j+3<points.length;j+=3){
      for(let i=0;i<=18;i++){
        if(j&&i===0)continue;
        const t=i/18;
        const [a,b,c]=[0,1,2].map(n=>lerp(points[j+n],points[j+n+1],t));
        curve.push(lerp(lerp(a,b,t),lerp(b,c,t),t));
      }
    }
    let up=Z;
    skin(curve.map((p,i)=>{
      const f=unit(sub(curve[Math.min(i+1,curve.length-1)],curve[Math.max(i-1,0)]));
      const x=unit(cross(f,up));up=cross(x,f);
      return Array.from({length:10},(_,j)=>{
        const t=-j*TAU/10,n=add(mul(x,Math.cos(t)),up,Math.sin(t));
        return [add(p,n,r),n];
      });
    }),mat);
  }

  function bolts(center,axis,r,n,size,mat=STEEL){
    const a=X,b=cross(axis,a);
    for(let i=0;i<n;i++){
      const t=TAU*(i+.5)/n;
      const p=add(add(center,a,r*Math.cos(t)),b,r*Math.sin(t));
      disc(p,axis,size,.021,mat,.004,12);
      disc(add(p,axis,.011),axis,size*.56,.004,RUBBER,0,6);
    }
  }
  const upperLength=2.48,foreLength=3.06;
  // Concentric motor core, stator, reduction gear housing, and end plates.
  function motor(j,r,begin){
    const at=(z,d,w,mat,b=.018)=>disc([0,0,z*r],Z,d*r,w*r,mat,b*r,56);
    piece(j);
    at(0,.94,1.17,CARBON,.09);
    at(0,1.01,.92,IVORY,.08);
    for(const s of [-1,1]){
      const extract=(dist,start)=>piece(j,[0,0,dist*s*r],begin+start,begin+start+.39);
      at(s*.48,.996,.044,STEEL);
      at(s*.56,.95,.14,RUBBER,.04);
      at(s*.65,.69,.14,COPPER);
      at(s*.73,.59,.08,TITANIUM);
      at(s*.79,.38,.16,STEEL);
      at(s*.87,.25,.025,CARBON);
      extract(.78,.12);
      lathe(O,mul(Z,s),[[.627,.69],[.627,.88],[.65,.92],[.71,.92],[.735,.90],[.735,.69],[.627,.69]].map(a=>a.map(q=>q*r)),STEEL,48);
      extract(1.62,.06);
      at(s*.805,.87,.17,CARBON,.035);
      at(s*.906,.795,.065,TITANIUM);
      at(s*.948,.49,.056,COPPER);
      at(s*.982,.32,.026,STEEL);
      at(s*1.002,.22,.018,RUBBER);
      at(s*.942,.72,.025,RUBBER);
      bolts([0,0,s*.951*r],mul(Z,s),.61*r,8,.052*r);
      extract(2.54,0);
      at(s*1.024,.508,.126,STEEL,.055);
      at(s*1.089,.465,.02,IVORY);
      at(s*1.107,.24,.028,TITANIUM);
      at(s*1.121,.185,.023,CARBON);
      at(s*1.134,.074,.014,STEEL);
      piece(j);
    }
  }
  function link(j,L,w,b,begin){
    const section=(h,r)=>[h,r,r*.76,r*.70];
    const start=w*.93, end=L-b*1.06;
    piece(j);
    casing(O,[[start-.09,0,0,0],section(start-.09,w*.81),section(start+.24,w*.93),section(end-.16,b*.91),section(end+.16,b*.75),[end+.16,0,0,0]],CARBON,6);
    // Cast shell around a tapered spine, with grooves and removable service covers.
    piece(j,[0,.05,0],begin,begin+.37);
    const seam=end-.55,k=mix(w,b,(seam-start-.17)/(end-start-.38));
    casing(O,[[start,0,0,0],section(start,w*.91),section(start+.045,w),section(start+.17,w),
      section(seam-.024,k),section(seam-.01,k*.96),[seam-.01,0,0,0]],IVORY,9);
    casing(O,[section(seam-.012,k*.957),section(seam+.013,k*.957)],RUBBER,9);
    casing(O,[[seam+.01,0,0,0],section(seam+.01,k*.96),section(seam+.029,k),
      section(end-.21,b),section(end-.055,b*.97),section(end,b*.88),[end,0,0,0]],IVORY,9);
    for(const s of [-1,1]){
      const z=s*w*.748;
      piece(j,[0,0,s*.83],begin,begin+.39);
      box([0,start+.155,z],w*.85,.171,.042,CARBON,.011,.02);
      for(let i=-1;i<=1;i++)box([i*w*.20,start+.155,z+s*.024],.041,.096,.009,i<0?ORANGE:TITANIUM,.004);
      piece(j,[0,0,s*.64],begin+.05,begin+.48);
      box([0,end-.21,s*b*.767],b*1.00,.31,.067,TITANIUM,.018,.026);
      for(let i=0;i<5;i++)box([0,end-.314+i*.051,s*(b*.767+.035)],b*.84,.028,.008,RUBBER,.003);
    }
    // Exposed guide rails and captive fittings.
    for(const s of [-1,1]){
      const z=s*w*.393;
      piece(j,[-.48,0,s*.32],begin+.08,begin+.50);
      const x=-w*.80;
      disc([x,(start+end)*.5,z],Y,.057,end-start+.09,STEEL,.004,20);
      for(const h of [start+.06,end-.04]){
        box([x+.074,h,z],.36,.18,.20,CARBON,.019,.052);
        disc([x,h,z],Y,.089,.205,TITANIUM,.009,20);
      }
    }
    // Cable loom with ferrules, routed along the outside of the links.
    for(const [z,r,mat] of [[-.104,.060,RUBBER],[.016,.037,ORANGE],[.125,.061,RUBBER]]){
      piece(j,[.70,0,z*1.62],begin,begin+.47);
      const a=start+.23,bh=end-.16;
      hose([[w*.80,a,z],[w+.52,a+.07,z],[b+.54,bh-.1,z],[b*.84,bh,z]],r,mat);
      for(const [x,y] of [[w,a],[b,bh]])disc([x,y,z],X,r*1.29,.15,TITANIUM,.012,18);
    }
  }

  piece(BASE);
  disc([0,.057,0],Y,.911,.114,RUBBER,.026,72);
  disc([0,.139,0],Y,.935,.106,TITANIUM,.020,72);
  disc([0,.195,0],Y,.914,.031,STEEL,.006,72);
  bolts([0,.218,0],Y,.807,10,.05,CARBON);
  disc([0,.257,0],Y,.685,.12,CARBON,.025,64);
  piece(BASE,[0,.28,0],.69,.99);
  lathe(O,Y,[[.278,0],[.278,.722],[.307,.732],[.53,.629],[.555,.592],[.555,0]],IVORY,72);
  piece(BASE,[0,.53,0],.63,.95);
  disc([0,.567,0],Y,.607,.084,STEEL,.009,64);
  disc([0,.629,0],Y,.598,.094,RUBBER,.01,64);
  disc([0,.66,0],Y,.606,.027,ORANGE,.005,64);
  piece(WAIST);
  disc([0,-.459,0],Y,.592,.153,TITANIUM,.032,64);
  lathe(O,Y,[[-.416,0],[-.416,.563],[-.365,.563],[-.136,.45],[.07,.437],[.1,0]],IVORY,60);
  motor(WAIST,.552,.44);
  link(ARM,upperLength,.442,.382,.35);
  motor(ELBOW,.479,.26);
  link(LINK,foreLength,.402,.306,.19);
  motor(WRIST,.346,.09);
  piece(WRIST);
  disc([0,-.32,0],Y,.309,.322,IVORY,.040);
  disc([0,-.47,0],Y,.295,.11,CARBON);
  piece(WRIST,[0,-.21,0],.105,.51);
  disc([0,-.541,0],Y,.274,.06,STEEL);
  disc([0,-.572,0],Y,.273,.032,ORANGE);
  disc([0,-.624,0],Y,.246,.075,CARBON);
  piece(HAND);
  disc([0,-.697,0],Y,.272,.09,TITANIUM);
  box([0,-.847,0],.904,.266,.425,CARBON,.033,.063);
  box([0,-.951,0],.936,.075,.463,STEEL,.012);
  for(const s of [-1,1]){
    piece(HAND,[0,0,s*.62],.04,.42);
    box([0,-.829,s*.221],.777,.186,.04,TITANIUM,.012);
    for(const d of [-1,1])disc([d*.315,-.832,s*.246],Z,.035,.016,STEEL,.005,10);
    box([0,-.83,s*.246],.28,.069,.015,RUBBER,.004);
    box([-.076,-.83,s*.256],.069,.037,.005,ORANGE,.002);
    piece(s<0?LEFT:RIGHT);
    box([0,-1.036,0],.246,.122,.331,TITANIUM,.012);
    box([s*.044,-1.204,0],.145,.348,.26,CARBON,.018);
    box([0,-1.38,0],.219,.127,.216,CARBON,.018);
    box([-s*.058,-1.502,0],.106,.301,.213,TITANIUM,.013);
    box([-s*.129,-1.536,0],.051,.247,.216,RUBBER,.009);
    for(const d of [-1,1]){
      disc([s*.045,-1.174,d*.134],Z,.052,.022,STEEL,.005,24);
      disc([s*.045,-1.174,d*.150],Z,.028,.014,RUBBER,.003,6);
      disc([0,-1.38,d*.105],Z,.03,.019,STEEL,.005,12);
    }
  }
  const base=[1.63,0,0],pivot=add(base,Y,1.16);
  const rest=[-2.15,2.48,0],up=unit([.26,1,0]),side=cross(up,Z);
  const phase=(v,a,b)=>ease((v-a)/(b-a));

  // Two-link planar IK. The tool keeps a constant pitch as the elbow bends.
  function pose(goal,t,grasp=0){
    const target=sub(goal,pivot),dir=unit(target),distance=len(target);
    const along=(upperLength**2-foreLength**2+distance**2)/(2*distance);
    const lift=Math.sqrt(Math.max(0,upperLength**2-along**2));
    const hinge=add(add(pivot,dir,along),cross(dir,Z),lift);
    const y1=unit(sub(hinge,pivot)),y2=unit(sub(goal,hinge));
    // The base, then the upper arm, then the tool seat in sequence.
    const shoulder=add(pivot,Y,.97*phase(t,.56,1));
    const arm=add(shoulder,y1,.36*phase(t,.47,.95));
    const elbow=add(arm,y1,upperLength+.38*phase(t,.40,.87));
    const link=add(elbow,X,-1.02*phase(t,.25,.80));
    const wrist=add(add(link,y2,foreLength),X,-1.12*phase(t,.14,.68));
    // Lift the tool before the flange and fingers separate.
    const clearance=phase(t,.015,.37)*(3.35-goal[1])*(1-phase(t,.51,.90));
    wrist[1]+=clearance;
    link[1]+=clearance*.47;
    const hand=add(wrist,up,-.82*phase(t,.08,.55));
    const gap=.337-.167*grasp+.39*phase(t,0,.43);
    const tips=add(hand,up,-.47*phase(t,.025,.38));
    const bones=[
      frame(base),frame(shoulder),between(arm,add(arm,y1),Z),frame(elbow),
      between(link,add(link,y2),Z),frame(wrist,side,up,Z),frame(hand,side,up,Z),
      frame(add(tips,side,-gap),side,up,Z),frame(add(tips,side,gap),side,up,Z)
    ];
    return {bones,shoulder,elbow,wrist,hand,tips};
  }
  function program(vertex,fragment){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const name=gl.getActiveUniform(p,i).name.replace('[0]','');
      u[name]=gl.getUniformLocation(p,name);
    }
    return {p,u};
  }
  const geometry=`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in float kind;
    layout(location=3) in float bone;
    layout(location=4) in vec3 slide;
    layout(location=5) in vec2 interval;
    uniform mat4 bones[9],projection;
    uniform float split;
    out vec3 world,N;
    flat out int m;
    flat out int part;
    void main(){
      mat4 tr=bones[int(bone)];
      world=(tr*vec4(pos+slide*smoothstep(interval.x,interval.y,split),1.)).xyz;
      N=mat3(tr)*normal;
      m=int(kind);
      part=int(bone);
      gl_Position=projection*vec4(world,1.);
    }`;
  const common=`
    uniform mat4 lightSpace;
    uniform highp sampler2DShadow shadowTex;
    uniform bool dark;
    const vec3 sun=normalize(vec3(-.54,1.,.38));
    float visibility(vec3 p,float radius,float bias){
      vec3 q=(lightSpace*vec4(p,1.)).xyz*.5+.5;
      float v=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        v+=texture(shadowTex,vec3(q.xy+vec2(i,j)*radius,q.z-bias));
      }
      return v/9.;
    }
  `;
  const depth=program(geometry,'void main(){}');
  const shell=program(geometry,common+`
    in vec3 world,N;
    flat in int m;
    uniform vec3 eye,elbow,wrist,shoulder;
    flat in int part;
    uniform float grip;
    out vec4 color;
    float shade(vec3 p,float radius){
      return exp(-5.*max(0.,length(world-p)-radius));
    }
    float soft(float x,float w){
      return exp(-x*x*w);
    }
    // Neutral photographic studio, with overhead diffuser, flags and long lateral strips.
    vec3 studio(vec3 r){
      float x=r.x,y=r.y,z=r.z;
      float l=.14+.50*smoothstep(-.19,.57,y)+.19*y;
      l+=.51*soft(y+.45,12.)+.20*soft(y-.04,80.);
      l*=1.-.84*soft(y+.10,56.);
      l+=.78*soft(x-.68,36.)*smoothstep(-.63,.5,y);
      l+=.39*soft(x+.76,42.)*(.8+.2*z);
      l+=.54*smoothstep(.44,.56,y)*(1.-smoothstep(.75,.82,y));
      l*=1.-.69*soft(x-.25,56.)*(1.-smoothstep(-.45,.23,z));
      return l*mix(vec3(.91,.96,1.05),vec3(1.04,1.01,.97),smoothstep(-.25,.29,y));
    }
    void main(){
      vec3 n=normalize(N);
      if(dot(n,eye)<0.)n=-n;
      vec3 r=reflect(-eye,n);
      float nl=dot(n,sun);
      float vis=visibility(world,.0014,.00045+.0009*(1.-max(nl,0.)));
      float ao=1.-.25*shade(elbow,.38)-.24*shade(wrist,.26)-.26*shade(shoulder,.46);
      ao*=.71+.29*smoothstep(.04,.54,world.y);
      float fres=pow(clamp(1.-dot(n,eye),0.,1.),3.5);
      float lit=.62+.21*n.y+.30*max(nl,0.)*vis+.06*abs(n.z)-.15*(1.-vis);
      float fill=pow(max(0.,dot(r,normalize(vec3(.85,.31,-.53)))),9.);
      float highlight=pow(max(0.,dot(r,sun)),14.)*vis;
      vec3 env=studio(r)*(.63+.37*vis);
      vec3 light=mix(vec3(.88,.93,1.),vec3(1.,.99,.965),smoothstep(.36,.9,lit));
      vec3 diffuse=lit*light;
      vec3 spec=.40*env+vec3(.47*highlight+.51*fill+.4*fres);
      vec3 col;
      if(m==0){
        col=vec3(.975,.965,.935)*diffuse+.21*spec;
      }
      else if(m==1)col=vec3(.074,.070,.067)*diffuse+.095*spec;
      else if(m==2)col=env*.80+.13*diffuse+.37*spec;
      else if(m==3)col=vec3(1.03,.362,.054)*diffuse+.15*spec;
      else if(m==4)col=vec3(.133,.14,.149)*diffuse+.35*spec;
      else if(m==5)col=vec3(.33,.344,.35)*diffuse+.42*spec+.12*env;
      else col=vec3(.83,.36,.14)*(.51*diffuse+.88*env);
      col*=ao;
      if(dark)col+=vec3(.21,.23,.26)*fres+.065*max(n.y,0.);
      if(part>=6)col+=grip*vec3(.15,.18,.22)*(.35+fres);
      color=vec4(col,1.);
    }`);
  const floor=program(`
    uniform mat4 projection;
    out vec3 world;
    out vec2 screen;
    void main(){
      vec2 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      world=vec3(uv.x-.5,0.,uv.y-.5)*14.;
      gl_Position=projection*vec4(world,1.);
      screen=gl_Position.xy;
    }`,common+`
    in vec3 world;
    in vec2 screen;
    uniform vec3 base,hand,elbow;
    out vec4 color;
    void main(){
      vec2 p=world.xz-base.xz;
      float r=length(p);
      vec2 q=p-vec2(.54,-.38);
      float contact=.52*(1.-smoothstep(.73,1.08,r))+.25*exp(-1.21*r*r);
      float shade=contact+.109*exp(-.70*dot(q,q))+.053*exp(-.52*distance(world.xz,elbow.xz));
      vec2 g=world.xz-hand.xz+vec2(.36,0.);
      shade+=.132*exp(-1.19*dot(g,g))/max(1.,hand.y-1.);
      float fade=smoothstep(.0,.15,1.-max(abs(screen.x),abs(screen.y)));
      color=vec4(dark?vec3(.01):vec3(.105,.124,.159),min(.92,shade)*fade);
    }`);
  function mesh(data,elements){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const [index,n,start] of [[0,3,0],[1,3,3],[2,1,6],[3,1,7],[4,3,8],[5,2,11]]){
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,n,gl.FLOAT,false,52,start*4);
    }
    if(elements){
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(elements),gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    return vao;
  }
  const solid=mesh(vertices,indices);
  const count=indices.length;
  vertices.length=indices.length=0;
  const resolution=768;
  const lightMap=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,lightMap);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,resolution,resolution);
  for(const [param,v] of [
    [gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]
  ])gl.texParameteri(gl.TEXTURE_2D,param,v);
  const fbo=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,lightMap,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return;
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  function camera(eye,center,w,h){
    const horizontal=unit(cross(Y,eye));
    const x=mul(horizontal,2/w),y=mul(cross(eye,horizontal),2/h),z=mul(eye,-.15);
    return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0,
      -dot(x,center),-dot(y,center),-dot(z,center),1];
  }
  gl.enable(gl.CULL_FACE);
  const lightSpace=camera(unit([-.54,1,.38]),[0,2,0],12,12);
  const initial=.385,elevation=.275;
  let yaw=initial,pitch=elevation,goal=rest,level=0,grasp=0,view,hot=false;
  let lastShadow='';
  function render(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const px=Math.max(1.65,Math.min(2,window.devicePixelRatio||1));
    if(canvas.width!==Math.floor(w*px)||canvas.height!==Math.floor(h*px)){
      canvas.width=w*px;canvas.height=h*px;
    }
    const {bones,shoulder,elbow,wrist,hand,tips}=pose(goal,level,grasp);
    const transforms=new Float32Array(bones.flat());
    const spread=phase(level,.07,.96);
    const angle=yaw-1.035*spread,tilt=pitch+.066*spread;
    const s=Math.sin(angle),c=Math.cos(angle);
    const eye=[-s*Math.cos(tilt),Math.sin(tilt),c*Math.cos(tilt)];
    const horizontal=[c,0,s],vertical=cross(eye,horizontal);
    const center=[-.2-1.02*spread,1.98+.87*spread,0];
    // Fit the extreme points of the housings in screen space. Keep a steady
    // center during manipulation, shifting only when a part would leave the view.
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    const bound=(p,r,z=0)=>{
      const u=dot(p,horizontal),v=dot(p,vertical);
      const a=r+Math.abs(horizontal[2])*z,b=r+Math.abs(vertical[2])*z;
      x0=Math.min(x0,u-a);x1=Math.max(x1,u+a);
      y0=Math.min(y0,v-b);y1=Math.max(y1,v+b);
    };
    const track=(p,r,start)=>{
      const f=clamp((level-start)/.39);
      bound(p,r*.96,r*(.77+1.99*f*f*(3-2*f)));
    };
    track(shoulder,.552,.44);track(elbow,.479,.26);track(wrist,.346,.09);
    const end=add(tips,up,-1.51);
    for(const d of [-1,1])bound(add(end,side,d*(.30+.39*phase(level,0,.43))),.211);
    for(const [j,L,beg] of [[ARM,upperLength,.35],[LINK,foreLength,.19]]){
      const matrix=bones[j];
      const cable=add(add(matrix.slice(12,15),matrix.slice(4,7),L*.5),matrix.slice(0,3),.77+.7*phase(level,beg,beg+.47));
      bound(cable,.26);
    }
    const bottom=dot(base,vertical)-Math.sin(tilt)*.94;
    x0=Math.min(x0,dot(base,horizontal)-.94);x1=Math.max(x1,dot(base,horizontal)+.94);
    y0=Math.min(y0,bottom-.09);
    const w0=5.96+3.29*spread,h0=4.86+2.13*spread;
    const scale=Math.min(w/Math.max(w0,x1-x0+.42),h/Math.max(h0,y1-y0+.40));
    const fit=(value,lo,hi,size)=>Math.max(hi-size/2+.19,Math.min(lo+size/2-.19,value));
    const cx=fit(dot(center,horizontal),x0,x1,w/scale);
    const cy=fit(dot(center,vertical),y0,y1,h/scale);
    const focus=add(mul(horizontal,cx),vertical,cy);
    const project=p=>[w/2+scale*(dot(horizontal,p)-cx),h/2-scale*(dot(vertical,p)-cy)];
    view={scale,horizontal,vertical,handle:project(add(hand,up,-1.12))};
    const projection=camera(eye,focus,w/scale,h/scale);
    const dark=document.documentElement.dataset.theme==='dark';
    const drawSolid=u=>{
      gl.uniformMatrix4fv(u.bones,false,transforms);
      gl.uniform1f(u.split,level);
      gl.bindVertexArray(solid);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
    };
    const shadowKey=[...goal,level,grasp].join(',');
    if(lastShadow!==shadowKey){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.viewport(0,0,resolution,resolution);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth.p);
      gl.uniformMatrix4fv(depth.u.projection,false,lightSpace);
      drawSolid(depth.u);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      lastShadow=shadowKey;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const {p,u} of [floor,shell]){
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.projection,false,projection);
      gl.uniform1i(u.dark,dark);
      gl.uniform3fv(u.elbow,elbow);
      if(p===floor.p){
        gl.uniform3fv(u.hand,hand);
        gl.uniform3fv(u.base,base);
        gl.bindVertexArray(null);
        gl.disable(gl.CULL_FACE);
        gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.depthMask(true);
        gl.enable(gl.CULL_FACE);
      }else{
        gl.uniformMatrix4fv(u.lightSpace,false,lightSpace);
        gl.uniform1i(u.shadowTex,0);
        gl.uniform3fv(u.eye,eye);
        gl.uniform3fv(u.shoulder,shoulder);
        gl.uniform3fv(u.wrist,wrist);
        gl.uniform1f(u.grip,hot?1:0);
        drawSolid(u);
      }
    }
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const target=stage.querySelector('.grip-target');
  const touch=matchMedia('(pointer: coarse)');
  const normalHint=hint.textContent;
  let lost=false,visible=true,pending=0,last=0,gesture=null,transition=null;
  let spin=0,closed=false,gripTarget=0,intro=!motion.matches;
  function request(){
    if(!lost&&!pending&&visible&&!document.hidden)pending=requestAnimationFrame(tick);
  }
  function onGrip(e){
    if(!view||level>0)return false;
    const box=canvas.getBoundingClientRect(),[x,y]=view.handle;
    return Math.hypot(e.clientX-box.left-x,e.clientY-box.top-y)<Math.max(29,.72*view.scale);
  }
  function hover(value){
    if(hot===value)return;
    hot=value;
    canvas.toggleAttribute('data-handle',value);
    request();
  }
  function describe(){
    const percent=Math.round(level*100);
    rail.value=percent;
    rail.style.setProperty('--at',percent+'%');
    rail.setAttribute('aria-valuetext',!percent?'Assembled':percent===100?'Exploded':percent+'% exploded');
    const to=transition?transition.to:level;
    canvas.setAttribute('aria-label',to>=.5?'Assemble robotic arm':'Explode robotic arm');
    const verb=touch.matches?'Tap':'Click';
    const action=transition?'reverse':level>=.5?'assemble':'explode';
    const label=level>0?'Drag to rotate · '+verb+' to '+action:hot?'Drag to pose · '+verb+' to grip or release':normalHint;
    // Give just the jaws a two-axis touch target, leaving the rest of the page scrollable.
    target.hidden=level>0||!view;
    if(!target.hidden){
      target.style.left=view.handle[0]+'px';
      target.style.top=view.handle[1]+'px';
      target.style.width=target.style.height=2*Math.max(29,.72*view.scale)+'px';
    }
    if(hint.textContent!==label)hint.textContent=label;
    reset.hidden=goal===rest && Math.abs(yaw-initial)<.002 && Math.abs(pitch-elevation)<.002 && !closed;
  }
  function interrupt(){
    transition=null;intro=false;spin=0;
    gripTarget=closed?1:0;
  }
  function animate(to,home=false){
    interrupt();hover(false);
    if(home)yaw=initial+Math.atan2(Math.sin(yaw-initial),Math.cos(yaw-initial));
    const distance=Math.abs(to-level);
    transition={from:level,to,home,yaw,pitch,goal,elapsed:0,
      duration:motion.matches?0:(home ? .62 : 1.82*Math.pow(distance,.65))};
    if(home){closed=false;gripTarget=0;}
    request();
  }
  function toggle(){
    const at=transition?transition.to:level;
    animate(at>=.5?0:1);
  }
  function tick(now){
    pending=0;
    if(lost||!visible||document.hidden)return;
    const dt=last?Math.min(.08,(now-last)/1000):0;
    last=now;
    if(transition){
      const a=transition;
      a.elapsed+=dt;
      const p=a.duration?clamp(a.elapsed/a.duration):1;
      // The parts have their own staggered easing, so the timeline travels evenly.
      level=mix(a.from,a.to,p);
      if(a.home){
        yaw=mix(a.yaw,initial,ease(p));
        pitch=mix(a.pitch,elevation,ease(p));
        goal=p===1?rest:lerp(a.goal,rest,ease(p));
      }
      if(p===1){
        level=a.to;transition=null;
        if(intro){intro=false;grasp=.92;gripTarget=0;}
      }
    }
    if(Math.abs(spin)>.028){
      yaw+=spin*dt;spin*=Math.exp(-7.6*dt);
    }else spin=0;
    if(motion.matches||Math.abs(gripTarget-grasp)<.004)grasp=gripTarget;
    else grasp=mix(grasp,gripTarget,1-Math.exp(-10*dt));
    render();describe();
    if(transition||spin||grasp!==gripTarget)request();
    else last=0;
  }
  const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
  function position(x,y){
    return [limit(x,-2.73,-.61),limit(y,1.79,3.33),0];
  }
  function moveGrip(start,dx,dy){
    const {scale,horizontal,vertical}=start.view;
    // Map a pointer offset back onto the links' plane, damped near an edge-on view.
    const c=horizontal[0];
    const x=dx/scale*c/Math.max(.13,c*c);
    const y=(-dy/scale-vertical[0]*x)/vertical[1];
    goal=position(start.goal[0]+x,start.goal[1]+y);
  }
  const tiltLimit=a=>limit(a,.095,.82);
  rail.addEventListener('input',()=>{
    interrupt();level=Number(rail.value)/100;
    hover(false);request();
  });
  stage.querySelectorAll('[data-level]').forEach(button=>{
    button.addEventListener('click',()=>animate(Number(button.dataset.level)));
  });
  reset.addEventListener('click',()=>animate(level,true));
  stage.addEventListener('pointerdown',e=>{
    if(e.target!==canvas&&e.target!==target)return;
    spin=0;
    if(!e.isPrimary||e.button!==0||gesture)return;
    const grip=onGrip(e);
    gesture={x:e.clientX,y:e.clientY,prev:e.clientX,time:e.timeStamp,yaw,pitch,goal,view,
      id:e.pointerId,drag:false,grip,speed:0};
    canvas.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(e.target!==canvas&&e.target!==target){hover(false);return;}
    const g=gesture;
    if(!g){
      if(e.pointerType==='mouse')hover(onGrip(e));
      return;
    }
    if(g.id!==e.pointerId)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.drag&&Math.hypot(dx,dy)<5)return;
    if(!g.drag){
      interrupt();g.drag=true;hover(g.grip);
    }
    if(g.grip)moveGrip(g,dx,dy);
    else{
      const k=4.18/canvas.clientWidth;
      yaw=g.yaw+dx*k;
      pitch=tiltLimit(g.pitch+dy*2.4/canvas.clientHeight);
      const v=1000*k*(e.clientX-g.prev)/Math.max(10,e.timeStamp-g.time);
      g.speed=mix(g.speed,limit(v,-3.5,3.5),.48);
      g.prev=e.clientX;g.time=e.timeStamp;
    }
    request();
  });
  canvas.addEventListener('pointerup',e=>{
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    gesture=null;
    if(!g.drag){
      if(g.grip){
        interrupt();closed=!closed;gripTarget=closed?1:0;
      }else toggle();
    }else if(!g.grip&&!motion.matches&&e.timeStamp-g.time<65)spin=g.speed;
    hover(e.pointerType==='mouse'&&onGrip(e));request();
  });
  canvas.addEventListener('click',e=>{if(e.detail===0)toggle()});
  canvas.addEventListener('lostpointercapture',e=>{
    if(gesture?.id===e.pointerId){gesture=null;hover(false);}
  });
  stage.addEventListener('pointerleave',()=>{if(!gesture)hover(false)});
  canvas.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()==='g'&&!level&&!e.repeat&&!e.metaKey&&!e.ctrlKey){
      interrupt();closed=!closed;gripTarget=closed?1:0;request();return;
    }
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','Enter',' '].includes(e.key))return;
    e.preventDefault();
    if(e.key===' '||e.key==='Enter'){if(!e.repeat)toggle();return;}
    if(e.key==='Home')return animate(0,true);
    interrupt();hover(false);
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
    if(e.shiftKey&&level===0)goal=position(goal[0]+dx*.14,goal[1]+dy*.14);
    else{yaw+=dx*.16;pitch=tiltLimit(pitch+dy*.09);}
    request();
  });
  motion.addEventListener('change',()=>{
    if(motion.matches){
      if(transition)transition.duration=0;
      spin=0;request();
    }
  });
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;last=0;request();
  }).observe(canvas);
  new ResizeObserver(request).observe(canvas);
  new MutationObserver(request).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',()=>{last=0;request()});
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true;
    stage.classList.remove('ready');
  });
  if(intro){
    level=1;grasp=.92;gripTarget=.92;
    transition={from:1,to:0,elapsed:-.32,duration:2.65};
  }
  render();describe();
  stage.classList.add('ready');
  request();
})();
