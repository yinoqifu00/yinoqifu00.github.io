// A small parametric point cloud. Surfaces are sampled once, then projected
// only when the reader interacts, resizes the canvas or switches themes.
(() => {
  const canvas = document.querySelector('#arm');
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  if (!ctx) return;
  const tau = 2*Math.PI, pts = [];
  const plus = (a,b,k=1) => a.map((x,i)=>x+b[i]*k);
  const len = a => Math.hypot(...a);
  const unit = a => a.map(x=>x/len(a));
  const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
  const X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
  let seed=82;
  const random = () => (seed = seed*16807 % 2147483647)/2147483647;
  function dot(p,n,tone) {
    const shade=tone+random()*.18-.09;
    if(random()<.53)pts.push([p[0],p[1],p[2],n[0],n[1],n[2],shade]);
  }
  // Revolve a profile of [axial offset, radius, tone] around a local axis.
  function lathe(o,axis,profile) {
    const u=unit(cross(axis,Math.abs(axis[2])>.96?Y:Z)), v=cross(axis,u);
    for(let i=1;i<profile.length;i++){
      const [a,r]=profile[i-1], [b,s,tone=0]=profile[i];
      const l=Math.hypot(b-a,s-r),m=Math.ceil(l*48);
      for(let j=0;j<m;j++){
        const f=(j+.5)/m, rad=r+(s-r)*f, count=Math.ceil(tau*rad*46);
        const p=plus(o,axis,a+(b-a)*f);
        for(let k=0;k<count;k++){
          const t=tau*(k+.34*random()+.5*(j%2))/count;
          const d=plus(u.map(x=>x*Math.cos(t)),v,Math.sin(t));
          const point=plus(plus(p,d,rad),axis,(random()-.5)*.012);
          dot(point,plus(d.map(x=>x*(b-a)/l),axis,(r-s)/l),tone);
        }
      }
    }
  }
  function box(o,a,b,w,h,d,tone=0){
    const axes=[a,b,cross(a,b)], size=[w,h,d];
    for(let i=0;i<3;i++)for(const side of [-1,1]){
      const j=(i+1)%3,k=(i+2)%3, n=axes[i].map(x=>side*x);
      const center=plus(o,n,size[i]/2);
      const rows=Math.ceil(size[j]*49),cols=Math.ceil(size[k]*49);
      for(let u=0;u<rows;u++)for(let v=0;v<cols;v++){
        const p=plus(center,axes[j],((u+.27+.46*random())/rows-.5)*size[j]);
        dot(plus(p,axes[k],((v+.27+.46*random())/cols-.5)*size[k]),n,tone);
      }
    }
  }
  function joint(o,r){
    const profile=[[-.82,0],[-.82,.61,-.18],[-.77,.72],[-.64,.74],[-.64,.9,-.22],[-.53,1,.03],
      [.5,1],[.61,.95],[.68,.83],[.68,.75,-.4],[.73,.75,-.36],[.8,.68],[.8,.58,.02],
      [.81,.55,-.32],[.81,.16,.06],[.83,.16,-.1],[.83,0,-.18]];
    lathe(o,Z,profile.map(([z,d,t])=>[z*r,d*r,t]));
    for(let j=0;j<10;j++){
      const t=j*tau/10;
      lathe(plus(plus(o,X,.63*r*Math.cos(t)),Y,.63*r*Math.sin(t)),Z,
        [[.8*r,.045*r],[.84*r,.045*r,-.32],[.84*r,0,-.5]]);
    }
  }
  function link(a,b,r,s){
    const axis=unit(plus(b,a,-1)), l=len(plus(b,a,-1));
    lathe(a,axis,[[0,r],[r*.97,r],[r*1.04,r*.94,-.25],[r*1.17,r*.94,-.34],
      [r*1.17,r],[r*1.3,r],[l-s*1.7,s*.9,.025],[l-s*1.25,s*.91],
      [l-s*1.25,s,-.25],[l-s*1.1,s,-.34],[l-s,s],[l,s]]);
  }
  const base=[1.05,0,0], shoulder=[1.05,1.07,0], elbow=[1.96,3.66,0], wrist=[-.9,2.83,0];
  lathe(base,Y,[[0,0],[0,.86],[.09,.89,-.3],[.16,.89,-.28],[.2,.8],[.2,.7],[.52,.62],[.54,.59],
    [.61,.59,-.38],[.62,.62,-.25],[.75,.62],[.82,.56],[.82,0]]);
  for(let j=0;j<10;j++){
    const t=j*tau/10;
    lathe(plus(plus(base,X,.762*Math.cos(t)),Z,.762*Math.sin(t)),Y,[[.19,.045],[.24,.045,-.3],[.24,0,-.34]]);
  }
  link(shoulder,elbow,.45,.385);
  link(elbow,wrist,.394,.28);
  joint(shoulder,.56); joint(elbow,.51); joint(wrist,.38);
  const grip=[-.52,-Math.sqrt(1-.52*.52),0], across=[-grip[1],grip[0],0];
  lathe(wrist,grip,[[0,.31],[.47,.31],[.5,.28],[.57,.28,-.36],[.6,.32],[.82,.32],
    [.86,.28],[.86,.22],[1,.22,-.3],[1,0]]);
  const tool=plus(wrist,grip,1.1);
  box(tool,across,grip,.82,.27,.42,-.08);
  for(const k of [-1,1]){
    const jaw=plus(tool,across,.33*k);
    box(plus(jaw,grip,.23),across,grip,.18,.23,.34,-.32);
    box(plus(jaw,grip,.48),across,grip,.10,.34,.21,-.09);
    box(plus(plus(jaw,grip,.65),across,-.06*k),across,grip,.2,.11,.21,-.26);
  }

  const initial=-.37;
  let angle=initial, frame=0;
  function render(){
    frame=0;
    const dark=document.documentElement.dataset.theme==='dark';
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2.5,Math.max(1.5,window.devicePixelRatio));
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      canvas.width=w*ratio; canvas.height=h*ratio;
    } else {
      ctx.clearRect(0,0,w,h);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const c=Math.cos(angle),s=Math.sin(angle),tilt=.306,ct=Math.sqrt(1-tilt*tilt);
    // Keep the elbow inside the frame even when the arm turns away.
    const scale=Math.min(w/6.25,h/5.25), ox=w*.5;
    const oy=h*.5+scale*(1.79+.36*Math.max(0,s+.15));
    canvas.nextElementSibling.hidden=Math.abs(angle-initial)>.05;
    // Project the grid and the model from the same viewpoint.
    ctx.save();
    ctx.transform(c,-s*tilt,s,c*tilt,ox,oy);
    const fade=ctx.createRadialGradient(0,0,scale*.6,0,0,scale*3.56);
    fade.addColorStop(0,dark?'#83adff87':'#5788f789');
    fade.addColorStop(.65,dark?'#83adff40':'#5788f757');
    fade.addColorStop(1,'#598af000');
    ctx.strokeStyle=fade; ctx.lineWidth=.78;
    ctx.beginPath();
    for(let i=-4;i<4;i+=.45){
      ctx.moveTo(i*scale,-4*scale);ctx.lineTo(i*scale,4*scale);
      ctx.moveTo(-4*scale,i*scale);ctx.lineTo(4*scale,i*scale);
    }
    ctx.stroke();
    const shadow=ctx.createRadialGradient(1.05*scale,0,0,1.05*scale,0,1.4*scale);
    shadow.addColorStop(0,dark?'#2f68d494':'#1050de99');shadow.addColorStop(1,'#3060f600');
    ctx.fillStyle=shadow;ctx.fillRect(-scale,-2*scale,4*scale,4*scale);
    ctx.restore();
    // Soften the edges of the ground plane, leaving the points crisp.
    ctx.save();
    ctx.globalCompositeOperation='destination-in';
    for(const gradient of [ctx.createLinearGradient(0,0,0,h),ctx.createLinearGradient(0,0,w,0)]){
      gradient.addColorStop(0,'transparent');gradient.addColorStop(.08,'#000');
      gradient.addColorStop(.9,'#000');gradient.addColorStop(1,'transparent');
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
    const size=scale*.0205, colors=dark?['#a3cdff','#78b3ff','#5396ff','#4682ec','#2e64c0','#1d437f']:['#a0c6ff','#669ffa','#387ef2','#1259db','#1644b6','#062777'];
    const layers=Array.from({length:32},()=>[]);
    for(const p of pts){
      const [x,y,z,nx,ny,nz,t]=p;
      const front=ct*(c*nz-s*nx)+tilt*ny;
      if(front<0)continue;
      const depth=ct*(c*z-s*x)+tilt*y;
      const light=.53*ny-.53*(c*nx+s*nz)+.27*front+t;
      const k=Math.max(0,Math.min(5,Math.floor(3.9-light*4.3)));
      layers[Math.max(0,Math.min(31,Math.floor(14+depth*5)))].push(ox+scale*(c*x+s*z),oy+scale*(tilt*(c*z-s*x)-ct*y),k);
    }
    ctx.globalAlpha=.87;
    for(const group of layers){
      for(let i=0;i<group.length;i+=3){
        ctx.fillStyle=colors[group[i+2]];
        ctx.fillRect(group[i],group[i+1],size,size);
      }
    }
    ctx.globalAlpha=1;
  }
  const draw=()=>{if(!frame)frame=requestAnimationFrame(render)};
  new ResizeObserver(draw).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  let start;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    start=[e.clientX,angle];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!start||!canvas.hasPointerCapture(e.pointerId))return;
    angle=start[1]+(e.clientX-start[0])*tau/canvas.clientWidth;draw();
  });
  canvas.addEventListener('lostpointercapture',()=>{start=null});
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();
    angle=e.key==='Home'?initial:angle+(e.key==='ArrowRight'?1:-1)*Math.PI/12;
    draw();
  });
  canvas.addEventListener('dblclick',()=>{angle=initial;draw()});
  draw();
})();
