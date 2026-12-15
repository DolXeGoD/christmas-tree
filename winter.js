const TAU=Math.PI*2;
const V=document.querySelector('#sky'), W=document.querySelector('#snow');
const c=V.getContext('2d'), front=W.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let w,h,tick=0,snowing=!reduce,seed=76,flakes=[],puffs=[],raf=0;
const rng=()=> (seed=seed*16807%2147483647)/2147483647;

function disc(ctx,x,y,r,color){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}
function haze(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'eb');g.addColorStop(.34,color+'6b');g.addColorStop(1,color+'00');
  disc(ctx,x,y,r,g);
}
function star(ctx,x,y,s,color){
  ctx.beginPath();ctx.moveTo(x-s*.74,y);
  for(const [i,j] of [[0,-1],[.74,0],[0,1],[-.74,0]])ctx.quadraticCurveTo(x,y,x+i*s,y+j*s);
  ctx.fillStyle=color;ctx.fill();
}
function landscape(){
  seed=671;
  // Soft snow banks framing the tree, with a clean central silhouette.
  const scale=Math.min(1.3,Math.max(.64,w/1200));
  for(let pass=0;pass<3;pass++){
    const g=c.createLinearGradient(0,h*.65,0,h);
    g.addColorStop(0,'#fffff9');g.addColorStop(1,'#ffdfd4');
    c.globalAlpha=[.35,.54,.62][pass];
    c.beginPath();c.moveTo(0,h);
    for(let i=0;i<=180;i++){
      const u=i/180;
      const y=.83+pass*.053-.08*(2*u-1)**2+.021*Math.sin(7*u+pass*2);
      c.lineTo(u*w,h*y);
    }
    c.lineTo(w,h);c.fillStyle=g;c.fill();
  }
  c.globalAlpha=1;
  for(let i=0;i<(w<h?38:84);i++){
    const x=rng()*w,y=rng()*h,r=(1+rng()**3*12)*scale;
    if(Math.abs(x-w*.5)<w*.14)continue;
    c.globalAlpha=.26+.41*rng();
    haze(c,x,y,r*2.45,i%3?'#ffffff':'#ffdf8b');
    disc(c,x,y,r,'#fffdf798');
  }
  c.globalAlpha=1;
  for(const [x,y,r] of [[.12,.39,9],[.30,.17,7],[.28,.58,10],[.80,.29,14],[.87,.57,7],[.07,.64,11],[.68,.19,8]]){
    star(c,w*x,h*y,r*scale,'#fffdf0');
  }
}
function reset(){
  const d=Math.min(2,devicePixelRatio||1);w=W.clientWidth;h=W.clientHeight;
  for(const el of [W,V]){
    el.width=w*d;el.height=h*d;el.getContext('2d').scale(d,d);
  }
  landscape();
  flakes=Array.from({length:Math.round(Math.min(153,w*h/6300))},(_,i)=>({
    x:rng()*w,y:rng()*h,r:rng()**2*2.44+.72,speed:11+rng()*26,phase:rng()*22,far:i%9===0
  }));
  start();
}
function draw(now){
  raf=0;
  const dt=Math.min(.05,(now-tick)/1000);
  if(now-tick<30){start();return}
  tick=now;front.clearRect(0,0,w,h);
  if(snowing)for(const f of flakes){
    f.y+=f.speed*dt;f.x+=Math.sin(now*.00095+f.phase)*dt*9;
    if(f.y>h+8){f.y=-6;f.x=Math.random()*w}
    const opacity=.6+.26*Math.sin(now*.001+f.phase);
    front.globalAlpha=opacity;
    if(f.far)haze(front,f.x,f.y,f.r*3,'#fffdf7');
    disc(front,f.x,f.y,f.r,'#ffffffda');
  }
  puffs=puffs.filter(p=>p.life>0);
  for(const p of puffs){
    p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=100*dt;
    front.globalAlpha=Math.max(0,Math.min(1,p.life*2));
    star(front,p.x,p.y,p.r*front.globalAlpha,p.color);
  }
  front.globalAlpha=1;
  if(puffs.length||snowing)start();
}
function start(){if(!raf)raf=requestAnimationFrame(draw)}
new ResizeObserver(reset).observe(W);
export function burst(x,y,big){
  if(reduce)return;
  for(let i=0;i<(big?40:17);i++){
    const a=rng()*TAU,s=(.3+rng())*(big?282:125);
    puffs.push({x,y,dx:s*Math.cos(a),dy:s*Math.sin(a)-44,r:4+9*rng(),life:.51+rng()*.83,color:['#fffbda','#ffc658','#ffab5f'][i%3]});
  }
  start();
}
