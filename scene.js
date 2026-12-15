import * as T from './three.module.js';
import { makeFir, radius, at } from './fir.js';


const PI=Math.PI, two=PI*2, clamp=T.MathUtils.clamp;
const v=(...xyz)=>new T.Vector3(...xyz);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

function studio(){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,256);
  for(const [t,color] of [[0,'#fffdf2'],[.26,'#fff7df'],[.45,'#bd9480'],[.5,'#5e3d38'],[.62,'#967064'],[1,'#ffe1cb']])g.addColorStop(t,color);
  ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
  ctx.fillStyle='#fff';ctx.fillRect(48,50,62,42);ctx.fillRect(300,72,28,38);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.mapping=T.EquirectangularReflectionMapping;
  return tex;
}
function spot(color,opacity,x,z,w,d){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d'),gradient=c.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'white');gradient.addColorStop(.52,'rgba(255,255,255,.69)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=gradient;c.fillRect(0,0,128,128);
  const plane=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color,map:new T.CanvasTexture(canvas),transparent:true,opacity,depthWrite:false}));
  plane.rotation.x=-PI/2;plane.position.set(x,-.008,z);return plane;
}
function littleWorld(){
  const group=new T.Group();
  group.add(spot('#713e3a',.29,.04,0,4.4,4.7));
  const ground=spot('#ad6866',.18,.17,-.2,6.5,5.6);
  ground.position.y=-.022;group.add(ground);
  group.add(spot('#6e4131',.48,0,0,2.36,2.45));
  const brass=new T.MeshStandardMaterial({color:0xcf8b35,roughness:.36,metalness:.59});
  const pot=new T.Mesh(new T.CylinderGeometry(.74,.598,.622,56),new T.MeshStandardMaterial({color:0x992039,roughness:.62}));
  pot.position.y=.311;group.add(pot);
  for(const y of [.061,.51,.594]){
    const edge=new T.Mesh(new T.TorusGeometry(.598+y*.233,y===.594?.037:.012,8,56),brass);
    edge.rotation.x=Math.PI/2;edge.position.y=y;group.add(edge);
  }
  return group;
}
function cardTexture(photo){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=448;
  const c=canvas.getContext('2d');
  c.fillStyle='#fffcf1';c.fillRect(0,0,384,448);
  c.fillStyle='#f3dbbe';c.fillRect(20,20,344,344);
  c.fillStyle='#b31b37';c.font='36px serif';c.textAlign='center';c.fillText('♥',192,419);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  const image=new Image();
  image.onload=()=>{
    const s=Math.min(image.width,image.height);
    c.drawImage(image,(image.width-s)/2,(image.height-s)/2,s,s,20,20,344,344);
    tex.needsUpdate=true;
  };
  image.src=photo.src;
  return tex;
}
function photoObject(photo){
  const pivot=new T.Group();
  const width=.678;
  const frame=new T.Mesh(new T.BoxGeometry(width,width*7/6,.038),new T.MeshStandardMaterial({color:0xfff5df,roughness:.65}));
  frame.position.y=-.52;
  const pic=new T.Mesh(new T.PlaneGeometry(width,width*7/6),new T.MeshBasicMaterial({map:cardTexture(photo)}));
  pic.position.set(0,-.52,.021);
  const pin=new T.Mesh(new T.BoxGeometry(.069,.215,.085),new T.MeshStandardMaterial({color:0xd29955,roughness:.6}));
  pin.position.set(0,-.129,.048);pin.rotation.x=-.16;
  const thread=new T.Mesh(new T.CylinderGeometry(.011,.011,.27,6),new T.MeshStandardMaterial({color:0xffcd65}));
  thread.position.y=-.003;
  pivot.add(frame,pic,pin,thread);
  return pivot;
}
function layouts(n){
  // Start with a constellation facing the viewer. Extra photos fill the other sides.
  const first=[
    [-.23,4.08],[.57,3.18],[-.69,2.96],[.025,2.04],[-.719,1.71],[.762,1.76],
    [2.95,4.15],[3.77,3.25],[2.25,2.94],[3.17,2.08],[2.50,1.53],[4.1,1.75],
    [1.47,2.44],[-1.55,2.44],[1.58,3.64],[-1.46,3.64],[1.72,1.38],[-1.63,1.38]
  ];
  if(n===1)return [[0,2.96]];
  if(n===2)return [[-.48,3.44],[.45,2.34]];
  if(n===3)return [[-.12,3.8],[.60,2.48],[-.63,2.05]];
  if(n<19) return first.slice(0,n);
  return [[4,4.21],[6,3.23],[7,2.28],[7,1.34]].flatMap(([c,y],row)=>Array.from({length:c},(_,i)=>[(i+row%2*.44)*two/c-.2,y])).slice(0,n);
}

export function christmasScene(canvas,{show,twinkle}) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const cam=new T.PerspectiveCamera(34,1,.1,80);
  const scene=new T.Scene(), world=new T.Group();scene.add(world);
  scene.environment=studio();scene.environmentIntensity=.4;
  scene.add(new T.HemisphereLight(0xfff5e6,0xe9bcb5,.93));
  const sun=new T.DirectionalLight(0xfff1dc,2.06);sun.position.set(-4.5,7.4,4.4);scene.add(sun);
  const rim=new T.DirectionalLight(0xffce89,2.62);rim.position.set(3,4,-3);scene.add(rim);
  const fill=new T.DirectionalLight(0xfff8ef,.6);fill.position.set(4,2,4);scene.add(fill);
  const mesh=makeFir(world);
  scene.add(littleWorld());
  const baseObjects=mesh.objects;
  const album=new T.Group();world.add(album);
  let angle=.025,speed=0,target=null,zoom=1,wantedZoom=1,hover=null,down=null,paused=false,active=true;
  let last=performance.now(),dragging=false,distance=12,items=[],screen=[];
  const touches=new Map();
  let renderWidth=0,renderHeight=0;
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(2600000/(w*h)));
    if(w===renderWidth&&h===renderHeight&&renderer.getPixelRatio()===dpr)return;
    renderWidth=w;renderHeight=h;
    if(renderer.getPixelRatio()!==dpr) renderer.setPixelRatio(dpr);
    renderer.setSize(w,h,false);
    cam.aspect=w/h;
    distance=12.45*Math.max(1,.63/cam.aspect);
    cam.updateProjectionMatrix();camera();
    // Resizing clears the WebGL buffer, even between animation frames.
    if(!paused&&active){renderer.render(scene,cam);project()}
  }
  function camera(){
    const dist=distance/zoom;
    cam.position.set(0,3.01+dist*.124,dist*.988);
    cam.lookAt(0,3.01,0);cam.updateMatrixWorld();
  }
  function turnTo(index){
    const item=items.find(i=>i.index===index);
    if(!item)return;
    target=angle+Math.atan2(Math.sin(-item.bearing-angle),Math.cos(-item.bearing-angle));
    speed=0;
  }
  function setCards(photos){
    for(const p of album.children){
      p.traverse(x=>{x.geometry?.dispose(); x.material?.map?.dispose();x.material?.dispose()});
    }
    album.clear();hover=null;
    const now=performance.now()/1000;
    items=layouts(photos.length).map(([a,y],index)=>{
      const obj=photoObject(photos[index]), scale=photos.length>18?.84:photos.length===1?1.48:photos.length<=3?1.22:1;
      obj.position.copy(at(a,radius(y)+.42,y+.52*scale));
      obj.rotation.order='YXZ';obj.rotation.y=a-.37*Math.sin(a);
      obj.rotation.x=-.14;
      obj.scale.setScalar(scale);album.add(obj);
      return {obj,bearing:a,kind:'photo',index,scale,r:.452,created:now+index*.052};
    });
    angle=reduced?0:-.62;target=0;speed=0;wantedZoom=1;
    mesh.lights.burst(now);
  }
  function project(){
    const rect=canvas.getBoundingClientRect(),unit=rect.height/(2*Math.tan(cam.fov*PI/360));
    screen=[];
    for(const o of [...baseObjects,...items]){
      let point;
      if (o.kind==='photo')point=v(0,-.52,0).applyMatrix4(o.obj.matrixWorld);
      else point=(o.position||o.obj.position).clone().applyMatrix4(world.matrixWorld);
      if(point.z<-.02&&o.kind!=='star')continue;
      const px=o.r*unit/cam.position.distanceTo(point);
      point.project(cam);
      screen.push({o,x:rect.left+(point.x+1)*rect.width/2,y:rect.top+(1-point.y)*rect.height/2,r:Math.max(22,o.kind==='photo'?px*o.scale:px),z:point.z});
    }
    screen.sort((a,b)=>Number(b.o.kind==='photo')-Number(a.o.kind==='photo')||a.z-b.z);
  }
  function hit(x,y){
    return screen.find(s=>Math.hypot(x-s.x,y-s.y)<=s.r)?.o;
  }
  function activate(x,y){
    const o=hit(x,y);
    speed=0;
    if(o?.kind==='photo'){turnTo(o.index);show(o.index);return;}
    if(o?.kind==='ball')o.omega=reduced?0:12;
    if(o?.obj)o.swing=performance.now()/1000;
    if(o?.kind==='star'){
      mesh.lights.burst(performance.now()/1000);twinkle(x,y,true);
    } else {
      twinkle(x,y,false);
      if(!o)target=angle+.112;
    }
  }
  const pinch=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    const p={x:e.clientX,y:e.clientY};
    touches.set(e.pointerId,p);
    down={...p,originX:p.x,originY:p.y,time:performance.now()};
    if(touches.size>1){down.dist=pinch();down.zoom=wantedZoom;dragging=true;}
    target=hover=null;speed=0;
    canvas.classList.add('turning');
  });
  canvas.addEventListener('pointermove',e=>{
    if (!touches.has(e.pointerId)||!down) {
      if(e.pointerType==='mouse'&&!down){
        hover=hit(e.clientX,e.clientY);
        canvas.classList.toggle('interested',!!hover);
      }
      return;
    }
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(touches.size>1){wantedZoom=clamp(down.zoom*pinch()/Math.max(1,down.dist),.89,1.45);return;}
    const dx=e.clientX-down.x,now=performance.now();
    if(Math.hypot(e.clientX-down.originX,e.clientY-down.originY)>5)dragging=true;
    const delta=dx*5.6/Math.min(canvas.clientWidth,canvas.clientHeight);
    if(dragging){
      angle+=delta;speed=clamp(delta*1000/Math.max(8,now-down.time),-3.7,3.7);
      down.x=e.clientX;down.y=e.clientY;down.time=now;
    }
  });
  const release=e=>{
    if(!touches.delete(e.pointerId))return;
    if(touches.size){Object.assign(down,touches.values().next().value);speed=0;return;}
    if(!dragging&&e.type==='pointerup')activate(e.clientX,e.clientY);
    if(e.type==='pointercancel'||performance.now()-down.time>110||reduced)speed=0;
    down=null;dragging=false;canvas.classList.remove('turning');
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
  canvas.addEventListener('pointerleave',()=>hover=null);
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||innerWidth<760)return;
    e.preventDefault();
    wantedZoom=clamp(wantedZoom-e.deltaY*.001,.89,1.45);
  },{passive:false});
  function step(direction){
    target=(target??angle)+direction*PI*.36;speed=0;
  }
  function reset(){target=angle+Math.atan2(-Math.sin(angle),Math.cos(angle));wantedZoom=1;speed=0}
  canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1);
    else if(e.key==='Home')reset();
    else if(e.key==='Enter'&&items.length){const c=screen.filter(s=>s.o.kind==='photo')[0];if(c)show(c.o.index)}
    else return;
    e.preventDefault();
  });
  function render(now){
    requestAnimationFrame(render);
    const still=!down&&target===null&&Math.abs(speed)<.003&&Math.abs(zoom-wantedZoom)<.001;
    const hz=still?(document.querySelector('dialog[open]')?15:reduced?20:36):60;
    if(!active||paused||now-last<1000/hz-1)return;
    const dt=Math.max(.001,Math.min(.05,(now-last)*.001));last=now;
    const t=now*.001;
    if(target!==null){
      angle+=(target-angle)*(reduced?1:1-Math.exp(-dt*5.95));
      if(Math.abs(target-angle)<.001)target=null;
    }else if(!down){angle+=speed*dt;speed*=Math.exp(-dt*3.9)}
    zoom+=(wantedZoom-zoom)*(1-Math.exp(-dt*8));
    world.rotation.y=angle;
    for(const it of items){
      const age=clamp((t-it.created)*2.4,0,1),wave=reduced?0:Math.sin(t*1.37+it.index*4)*.032;
      const swing=clamp(speed*.049,-.16,.16);
      it.obj.rotation.z=wave+(it.index%2===1?-.1:.126)+swing;
      const factor=reduced?1:1-Math.pow(1-age,3)*Math.cos(5*age);
      it.obj.scale.setScalar((hover===it?1.12:1)*it.scale*Math.max(.001,factor));
    }
    for(const it of mesh.objects)if(it.kind==='trinket'){
      it.rest??=it.obj.rotation.z;
      const elapsed=t-(it.swing||-100);
      it.obj.rotation.z=it.rest+(reduced?0:Math.sin(elapsed*17)*Math.exp(-elapsed*3)*.62)+(hover===it?.14:0);
    }
    mesh.swing(dt,reduced?0:speed);
    mesh.lights.animate(t,angle,reduced);
    camera();renderer.render(scene,cam);project();
  }
  new ResizeObserver(resize).observe(canvas);resize();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{active=!document.hidden});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;});
  canvas.addEventListener('webglcontextrestored',()=>{paused=false;});
  render(performance.now()+35);
  return {step,reset,setCards,turnTo};
}
