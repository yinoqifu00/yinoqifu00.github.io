// Articulated pick-and-place study. All mesh and scan samples are generated locally.
(() => {
  'use strict';
  const canvas = document.querySelector('#arm');
  const stage = canvas.parentElement;
  const pause = stage.querySelector('.playback');
  const scan = stage.querySelector('.scan');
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

  const WHITE=0, BLACK=1, METAL=2, BLUE=3, LED=4, GUN=5, GLASS=6, HOSE=8, AMBER=9;
  const BASE=0, WAIST=1, UPPER=2, FORE=3, WRIST=4, HAND=5, LEFT=6, RIGHT=7, CUBE=8;
  const vertices=[], indices=[], samples=[];
  let bone=BASE, seed=4242;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  // The scan samples use the exact same local surfaces and joint transforms as the shell.
  function skin(rows,mat) {
    const stride=rows[0].length;
    const start=vertices.length/8;
    for(const row of rows) for(const [p,n] of row) vertices.push(...p,...n,mat,bone);
    for(let i=1;i<rows.length;i++) for(let j=0;j<stride;j++){
      const a=start+(i-1)*stride+j, b=start+(i-1)*stride+(j+1)%stride;
      indices.push(a,b,b+stride,a,b+stride,a+stride);
      if(mat===LED || bone===CUBE)continue;
      const [p,n]=rows[i-1][j], [q]=rows[i-1][(j+1)%stride];
      const [r,m]=rows[i][j], [s]=rows[i][(j+1)%stride];
      const area=(len(cross(sub(q,p),sub(r,p)))+len(cross(sub(q,s),sub(r,s))))*.5;
      const count=Math.floor(area*720+rand());
      for(let k=0;k<count;k++){
        const v=clamp((k+rand())/count), u=rand();
        const point=lerp(lerp(p,q,u),lerp(r,s,u),v);
        samples.push(...point,...unit(lerp(n,m,v)),mat,bone);
      }
    }
  }
  // Each pair of adjacent rings defines a machined surface or bevel.
  function lathe(p,axis,profile,mat,steps=36) {
    const u=unit(cross(Math.abs(axis[2])>.98 ? Y : Z,axis)), v=cross(axis,u);
    const ring=Array.from({length:steps},(_,i)=>{
      const t=TAU*i/steps;
      return add(mul(u,Math.cos(t)),v,Math.sin(t));
    });
    for(let j=1;j<profile.length;j++){
      const [a,r]=profile[j-1],[b,s]=profile[j];
      if(a===b&&r===s)continue;
      skin([[a,r],[b,s]].map(([h,d])=>ring.map(e=>[
        add(add(p,axis,h),e,d), unit(add(mul(e,b-a),axis,r-s))
      ])),mat);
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
      return result;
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
        const t=j*TAU/10,n=add(mul(x,Math.cos(t)),up,Math.sin(t));
        return [add(p,n,r),n];
      });
    }),mat);
  }

  const upperLength=2.32, foreLength=2.78, drop=1.50, half=.338;
  function bearing(radius,capColor=WHITE){
    const r=radius;
    const ring=(side,offset,rad,w,mat)=>disc([0,0,side*offset*r],Z,rad*r,w*r,mat,.012,44);
    disc(O,Z,r,1.20*r,capColor,.055,52);
    for(const side of [-1,1]){
      ring(side,.59,.91,.16,BLACK);
      ring(side,.69,.85,.09,METAL);
      ring(side,.78,.79,.16,BLUE);
      ring(side,.868,.676,.048,LED);
      ring(side,.90,.62,.084,BLACK);
      ring(side,.955,.445,.054,GUN);
      ring(side,.992,.26,.044,METAL);
      ring(side,1.02,.178,.046,BLACK);
      ring(side,1.053,.092,.035,LED);
      for(let k=0;k<6;k++){
        const t=(k+.5)*TAU/6;
        disc([r*.536*Math.cos(t),r*.536*Math.sin(t),side*r*.95],Z,r*.043,r*.04,METAL,.002,7);
      }
    }
  }
  function chassis(l,fat,slim,offset){
    const f=fat,s=slim;
    const section=(y,r)=>[y,r,r*.755,r*.57];
    casing(O,[section(.06,f*.90),section(f*.90,f),section(f*1.4,f*.95),section(l-s*1.35,s),
      section(l-s*.70,s),section(l-.04,s*.78)],WHITE,7);
    for(const side of [-1,1]){
      box([0,f*1.07,side*(f*.747)],f*1.15,.115,.035,BLACK,.008);
      box([0,f*1.07,side*(f*.747+.018)],f*.78,.042,.018,LED,.006);
    }
    casing(O,[section(l*.67,s*1.17),section(l*.71,s*1.15)],GUN);
    casing(O,[section(l*.71,s*1.15),section(l*.73,s*1.12)],METAL);
    for(const sign of [-1,1]){
      const z=sign*s*.79;
      for(let i=0;i<4;i++) box([0,l*.78+i*.070,z],s*.96,.032,.018,GUN,.003);
    }
    // Flexible service lines on the back of each housing.
    for(const side of [-1,1]){
      const z=side*.104;
      hose([[f*.77,f*1.24,z],[f*2.07,f*1.50,z],[s*1.54,l-s*.71,z],[s*.31,l-s*.53,z]],
        offset? .043:.052,side===1?HOSE:BLUE);
    }
  }
  // Anchored turntable and geared base.
  bone=BASE;
  disc([0,.06,0],Y,.835,.12,BLACK,.03,64);
  disc([0,.139,0],Y,.80,.075,METAL,.015,64);
  lathe(O,Y,[[.16,.70],[.205,.70],[.38,.60],[.42,.55],[.42,0]],WHITE,64);
  disc([0,.419,0],Y,.558,.14,BLACK,.025,56);
  disc([0,.459,0],Y,.567,.034,LED,.005,56);
  for(let i=0;i<12;i++){
    const t=TAU*i/12;
    disc([.747*Math.cos(t),.188,.747*Math.sin(t)],Y,.037,.045,GUN,.008,6);
  }
  bone=WAIST;
  disc([0,-.461,0],Y,.555,.142,BLUE,.024,56);
  lathe(O,Y,[[-.408,.53],[-.323,.525],[-.22,.46],[0,.435],[.1,0]],WHITE,48);
  bone=UPPER;
  chassis(upperLength,.431,.347,0);
  bearing(.524);
  bone=FORE;
  chassis(foreLength,.385,.284,1);
  bearing(.46);
  bone=WRIST;
  disc([0,-.287,0],Y,.295,.33,WHITE,.042);
  disc([0,-.457,0],Y,.279,.081,BLUE);
  disc([0,-.532,0],Y,.236,.115,BLACK);
  disc([0,-.59,0],Y,.235,.04,LED);
  bearing(.343);
  bone=HAND;
  disc([0,-.669,0],Y,.242,.11,METAL);
  box([0,-.799,0],.955,.225,.428,GUN,.046,.055);
  box([0,-.814,0],.73,.162,.455,WHITE,.017);
  for(const s of [-1,1]){
    box([0,-.815,s*.232],.326,.067,.022,BLACK,.008);
    for(let k=-1;k<=1;k++) box([k*.081,-.815,s*.246],.051,.034,.018,k===1?AMBER:LED,.004);
  }
  for(const side of [-1,1]){
    bone=side<0?LEFT:RIGHT;
    box([side*.066,-.95,0],.221,.166,.315,METAL,.025);
    box([side*.094,-1.248,0],.116,.532,.258,BLACK,.022);
    box([side*.134,-1.193,0],.084,.308,.284,WHITE,.018);
    box([side*.043,-1.501,0],.086,.302,.276,HOSE,.011);
    for(const sign of [-1,1])disc([side*.106,-1.14,sign*.146],Z,.043,.024,BLUE,.005,16);
  }
  bone=CUBE;
  box(O,half*2,half*2,half*2,GLASS,.039,.055);

  const base=[1.27,0,0], shoulder=add(base,Y,1.028);
  const A=[-1.79,half+.006,.70], B=[-.98,half+.006,-.97];
  const blockX=unit([1,0,.018]),blockZ=cross(blockX,Y);
  // A full round trip has two transfers. Only the fingers touch the block.
  const period=6.15;
  function pose(clock){
    const pass=Math.floor(clock/period),t=clock%period;
    const from=pass%2?B:A, to=pass%2?A:B;
    const step=(a,b)=>ease((t-a)/(b-a));
    const carry=step(1.85,3.95);
    const rise=step(1.03,2.34)-step(3.44,4.73);
    const cube=add(lerp(from,to,carry),Y,rise*1.18);
    cube[2]+=Math.sin(carry*Math.PI)*.30;
    const open=1-step(.68,1.03)+step(4.74,5.10);
    const lift=1-step(0,.71)+step(5.1,6.15);
    const wrist=add(cube,Y,drop+.61*lift);
    // Solve the two rigid links in the rotating shoulder plane.
    const target=sub(wrist,shoulder);
    const direction=unit(target);
    const side=unit([-target[0],0,-target[2]]), normal=cross(side,Y);
    const d=len(target);
    const along=(upperLength**2-foreLength**2+d*d)/(2*d);
    const height=Math.sqrt(Math.max(0,upperLength**2-along**2));
    const elbow=add(add(shoulder,direction,along),cross(direction,normal),height);
    const gap=half+open*.153;
    const bones=[
      frame(base),frame(shoulder,side,Y,normal),
      between(shoulder,elbow,normal),between(elbow,wrist,normal),
      frame(wrist,side,Y,normal),frame(wrist,blockX,Y,blockZ),
      frame(add(wrist,blockX,-gap),blockX,Y,blockZ),
      frame(add(wrist,blockX,gap),blockX,Y,blockZ),frame(cube,blockX,Y,blockZ)
    ];
    return {bones,elbow,wrist,cube,open,rise,land:step(4.7,5.68),to};
  }

  // One indexed draw for the rigid assembly, one depth pass for moving shadows.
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
    uniform mat4 bones[9],projection;
    uniform float size;
    out vec3 world,local,N;
    flat out int m;
    flat out int part;
    void main(){
      mat4 tr=bones[int(bone)];
      local=pos;
      world=(tr*vec4(pos,1.)).xyz;
      N=mat3(tr)*normal;
      m=int(kind);
      part=int(bone);
      gl_Position=projection*vec4(world,1.);
      gl_PointSize=size;
    }`;
  const common=`
    uniform mat4 lightSpace;
    uniform highp sampler2DShadow shadowTex;
    uniform vec3 eye,cube;
    uniform bool dark;
    uniform float scan;
    const vec3 sun=normalize(vec3(-.51,1.,.55));
    float visibility(vec3 p,float radius,float bias){
      vec3 q=(lightSpace*vec4(p,1.)).xyz*.5+.5;
      float v=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        v+=texture(shadowTex,vec3(q.xy+vec2(i,j)*radius,q.z-bias));
      }
      return v/9.;
    }
    float plane(vec3 p){
      return p.y+.115*p.x+.045*p.z-mix(-.6,4.38,scan);
    }
  `;
  const depth=program(geometry,'void main(){}');
  const shell=program(geometry,common+`
    in vec3 world,local,N;
    flat in int m;
    uniform vec3 elbow,wrist;
    flat in int part;
    uniform bool points;
    out vec4 color;
    float stripe(float d, float width){
      return 1.-smoothstep(width,width+.013,abs(d));
    }
    // Three faces of the site mark, inset into the payload.
    float mark(vec2 p){
      p=abs(p);
      return 1.-smoothstep(.173,.184,max(p.x,p.y*.866+p.x*.5));
    }
    vec3 payload(vec3 n){
      vec3 a=abs(local);
      vec2 p=a.z>max(a.x,a.y)?local.xy:a.y>a.x?local.xz:local.zy;
      float d=max(abs(p.x),abs(p.y));
      float inset=stripe(d-.259,.003);
      vec3 blue=mix(vec3(.035,.163,.78),vec3(.04,.54,1.),.34+.5*n.y+.22*n.z+.25*p.y);
      blue+=inset*vec3(.055,.23,.4);
      float icon=mark(p);
      icon*=smoothstep(.008,.022,abs(p.y-.57*abs(p.x)));
      if(p.y<.013)icon*=smoothstep(.007,.019,abs(p.x));
      blue=mix(blue,p.y>.57*abs(p.x)?vec3(1.):(p.x>0.?vec3(.52,.85,1.):vec3(.79,.96,1.)),icon);
      return blue+vec3(.18,.42,.54)*smoothstep(.295,.319,d);
    }
    void main(){
      float delta=plane(world);
      vec3 n=normalize(N);
      if(points){
        if(delta>0.||dot(n,eye)<-.04||length(gl_PointCoord-.5)>.495)discard;
        float f=clamp(.46+.55*dot(n,sun)+.12*n.y,0.,1.);
        vec3 a=dark?vec3(.04,.29,.72):vec3(.04,.14,.68);
        vec3 b=dark?vec3(.57,.96,1.):vec3(.32,.77,1.);
        color=vec4(mix(a,b,f)+vec3(.6,.91,1.)*exp(18.*delta),1.);
        return;
      }
      if(m!=6&&delta<0.)discard;
      if(dot(n,eye)<-.05)n=-n;
      vec3 r=reflect(-eye,n);
      float nl=dot(n,sun);
      float vis=visibility(world,.00148,.0008+.0015*(1.-max(nl,0.)));
      float ao=1.-.29*exp(-5.*max(0.,length(world-elbow)-.35))
                  -.18*exp(-5.*max(0.,length(world-wrist)-.30))
                  -.24*exp(-3.*max(0.,length(world-vec3(1.27,1.028,0.))-.50));
      ao*=.83+.17*smoothstep(.05,.45,world.y);
      float fres=pow(clamp(1.-dot(n,eye),0.,1.),3.);
      float lit=.64+.17*n.y+.26*max(nl,0.)*vis+.085*max(0.,n.z)-.13*(1.-vis);
      vec3 tint=mix(vec3(.61,.70,.90),vec3(1.),smoothstep(.37,1.,lit));
      // Softbox reflections and a cool edge light.
      float key=pow(max(0.,dot(r,sun)),18.);
      float strip=smoothstep(.65,.80,r.y)*(.24+.76*smoothstep(-.32,.06,r.z));
      float edge=pow(max(0.,dot(r,normalize(vec3(.8,.38,-.38)))),7.);
      float reflection=.36*key*vis+.42*strip+.47*edge+.35*fres;
      vec3 env=mix(vec3(.082,.122,.206),vec3(.77,.87,1.),smoothstep(-.12,.12,r.y));
      env+=vec3(.47,.51,.65)*exp(-55.*(r.y+.48)*(r.y+.48));
      vec3 col;
      if(m==0)col=vec3(.96,.978,1.)*lit*tint+.27*reflection;
      else if(m==1)col=vec3(.055,.081,.15)*lit+reflection*vec3(.22,.26,.37);
      else if(m==2)col=env*(.75+.25*vis)+reflection*.58;
      else if(m==3)col=vec3(.045,.315,.94)*lit*tint+reflection*vec3(.22,.48,.81);
      else if(m==4)col=vec3(.23,.93,1.2);
      else if(m==5)col=vec3(.16,.21,.32)*lit+env*.12+reflection*.42;
      else if(m==6)col=payload(n)+reflection*.28;
      else if(m==8)col=vec3(.035,.047,.082)+reflection*.22;
      else if(m==9)col=vec3(1.,.58,.07);
      else col=vec3(1.);
      if(m==0&&(part==2||part==3)&&abs(local.z)>.23){
        // Asymmetric blue inlay and three small diagonal registration marks.
        float at=part==2?1.07:1.34;
        float t=local.y+.42*local.x-at;
        float mask=1.-smoothstep(.10,.116,abs(local.x));
        if(abs(t)<.14) {
          float slit=stripe(mod(t+.048,.096)-.048,.024);
          col=mix(col,vec3(.018,.25,.88)*lit,slit*mask);
        }
        float bezel=stripe(local.y-at-.24,.008);
        col=mix(col,vec3(.12,.21,.36),.58*bezel);
      }
      if(m!=4&&m!=6&&m!=9)col*=ao;
      col+=vec3(.02,.16,.32)*exp(-3.9*max(0.,length(world-cube)-.31));
      if(m!=6)col+=vec3(.06,.73,.94)*exp(-22.*abs(delta));
      if(dark&&m!=6)col=col*.93+fres*vec3(.12,.29,.49);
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
    uniform vec3 target;
    uniform vec2 stationA,stationB;
    uniform float landing;
    out vec4 color;
    float line(float radius,float thickness){
      return 1.-smoothstep(thickness,thickness+fwidth(radius),abs(radius));
    }
    float pad(vec2 p){
      float r=length(p);
      float ring=line(r-.58,.006);
      float dashes=step(.35,sin(atan(p.y,p.x)*24.))*line(r-.646,.007);
      return .56*ring+.46*dashes+.16*(1.-smoothstep(.39,.59,r));
    }
    void main(){
      vec2 p=world.xz;
      float fade=1.-smoothstep(1.8,3.78,length(p));
      vec2 g=p*2.;
      vec2 grid=abs(fract(g-.5)-.5)/max(fwidth(g),vec2(.001));
      float mesh=1.-smoothstep(.0,.85,min(grid.x,grid.y));
      float pts=1.-smoothstep(.2,1.3,length(grid));
      float radius=length(p-vec2(1.27,0.));
      float circ=line(radius-1.,.008)+.5*line(radius-1.075,.006);
      float shadow=1.-visibility(world,.0026,.0008);
      float baseAO=.63*(1.-smoothstep(.57,1.18,radius));
      float cubeAO=exp(-5.*dot(p-cube.xz,p-cube.xz))*.59/(1.+5.*(cube.y-.33));
      float spots=pad(p-stationA)+pad(p-stationB);
      float focus=length(p-cube.xz);
      float proximity=smoothstep(.0,.80,1.54-cube.y);
      float field=proximity*(.72*line(focus-.52,.018)+.42*exp(-pow(focus*1.65,2.)));
      float pulse=line(length(p-target.xz)-.52-landing*.55,.018)*sin(landing*3.14159);
      vec3 ink=dark?vec3(.26,.66,1.):vec3(.16,.44,.91);
      float art=(.16*mesh+.25*pts+.36*circ+spots+.84*pulse+field)*fade;
      float shade=clamp(shadow*.15*fade+baseAO+cubeAO,0.,1.);
      vec3 col=mix(ink,vec3(.035,.10,.26),min(1.,shade*3.7));
      col=mix(col,vec3(.0,.57,1.),min(1.,pulse+field*2.2));
      float edgeFade=smoothstep(0.,.075,1.-max(abs(screen.x),abs(screen.y)));
      color=vec4(col,min(1.,art+shade)*edgeFade);
    }`);

  function mesh(data,elements){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const [index,n,start] of [[0,3,0],[1,3,3],[2,1,6],[3,1,7]]){
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,n,gl.FLOAT,false,32,start*4);
    }
    if(elements){
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(elements),gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    return vao;
  }
  const solid=mesh(vertices,indices), cloud=mesh(samples);
  const count=indices.length, dots=samples.length/8;
  vertices.length=indices.length=samples.length=0;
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
  const lightSpace=camera(unit([-.51,1,.55]),[0,1,0],9,9);
  const initial=-.40;
  let yaw=initial, time=1.71, scanLevel=0, scanTo=0;
  function render(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h)return;
    const px=Math.max(1.45,Math.min(2,window.devicePixelRatio||1));
    if(canvas.width!==Math.floor(w*px)||canvas.height!==Math.floor(h*px)){
      canvas.width=w*px;canvas.height=h*px;
    }
    const {bones,elbow,wrist,cube,land,to}=pose(time);
    const transforms=new Float32Array(bones.flat());
    const s=Math.sin(yaw),c=Math.cos(yaw), tilt=.303;
    const eye=unit([-s,tilt,c]),scale=Math.min(w/6.22,h/5.24);
    const projection=camera(eye,[0,1.86+.10*Math.max(0,s),0],w/scale,h/scale);
    const dark=document.documentElement.dataset.theme==='dark';
    const drawSolid=()=>{
      gl.bindVertexArray(solid);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.viewport(0,0,resolution,resolution);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.p);
    gl.uniformMatrix4fv(depth.u.bones,false,transforms);
    gl.uniformMatrix4fv(depth.u.projection,false,lightSpace);
    drawSolid();

    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const {p,u} of [floor,shell]){
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.projection,false,projection);
      gl.uniformMatrix4fv(u.lightSpace,false,lightSpace);
      gl.uniform1i(u.dark,dark);
      gl.uniform3fv(u.cube,cube);
      gl.uniform1i(u.shadowTex,0);
      if(p===floor.p){
        gl.uniform1f(u.landing,land);
        gl.uniform3fv(u.target,to);
        gl.uniform2f(u.stationA,A[0],A[2]);
        gl.uniform2f(u.stationB,B[0],B[2]);
        gl.bindVertexArray(null);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }else{
        gl.uniform3fv(u.eye,eye);
        gl.uniform3fv(u.elbow,elbow);
        gl.uniform3fv(u.wrist,wrist);
        gl.uniformMatrix4fv(u.bones,false,transforms);
        gl.uniform1f(u.scan,scanLevel);
        gl.uniform1i(u.points,0);
        gl.uniform1f(u.size,Math.max(1.38,scale*.032)*px);
        drawSolid();
        if(scanLevel>0){
          gl.uniform1i(u.points,1);
          gl.bindVertexArray(cloud);
          gl.drawArrays(gl.POINTS,0,dots);
        }
      }
    }
  }

  let lost=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!motion.matches, visible=true, last=0, pending=0, start=null;
  function request(){
    if(!lost&&!pending&&visible&&!document.hidden)pending=requestAnimationFrame(tick);
  }
  function tick(now){
    pending=0;
    if(!visible||lost||document.hidden)return;
    // Bound the rate on high-refresh screens while keeping drag input responsive.
    if(playing&&!start&&last&&now-last<15){request();return;}
    const dt=last?Math.min(.09,(now-last)/1000):0;
    last=now;
    if(playing&&!start)time=(time+dt)%(2*period);
    const d=scanTo-scanLevel;
    scanLevel+=Math.sign(d)*Math.min(Math.abs(d),dt*1.27);
    render();
    if((playing&&!start)||scanTo!==scanLevel)request();
  }
  function togglePlay(value){
    playing=value;
    pause.setAttribute('aria-label',value?'Pause animation':'Play animation');
    pause.dataset.playing=String(value);
    last=0;request();
  }
  function toggleScan(){
    scanTo=1-scanTo;
    scan.setAttribute('aria-pressed',String(Boolean(scanTo)));
    if(motion.matches)scanLevel=scanTo;
    last=0; request();
  }
  pause.addEventListener('click',()=>togglePlay(!playing));
  scan.addEventListener('click',toggleScan);
  motion.addEventListener('change',()=>togglePlay(!motion.matches));
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    last=0; request();
  }).observe(canvas);
  new ResizeObserver(request).observe(canvas);
  new MutationObserver(request).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',()=>{last=0;request()});
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    start={x:e.clientX,yaw};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!start||!canvas.hasPointerCapture(e.pointerId))return;
    yaw=start.yaw+(e.clientX-start.x)*TAU/canvas.clientWidth;
    request();
  });
  canvas.addEventListener('lostpointercapture',()=>{start=null;last=0;request()});
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home',' '].includes(e.key))return;
    e.preventDefault();
    if(e.key===' ')return togglePlay(!playing);
    yaw=e.key==='Home'?initial:yaw+(e.key==='ArrowRight'?1:-1)*TAU/24;
    request();
  });
  canvas.addEventListener('dblclick',()=>{yaw=initial;request()});
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true;
    stage.classList.remove('ready');
  });
  render();
  stage.classList.add('ready');
  togglePlay(playing);
})();
