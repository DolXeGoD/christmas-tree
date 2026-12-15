import * as T from './three.module.js';
import {boughs} from './boughs.js';

const V = (x,y,z) => new T.Vector3(x,y,z);
const Y = V(0,1,0);
const TAU = Math.PI*2;
const at = (a,r,y=0)=>V(Math.sin(a)*r,y,Math.cos(a)*r);
const radius = y => 2.41 - .416*y;
let seed = 1853;
const random = () => (seed = seed*16807 % 2147483647) / 2147483647;
const C = h => new T.Color(h);
const unit = new T.Object3D();
function merge(list, parent, mat) {
  const geo = new T.BufferGeometry(), p=[],n=[],c=[],idx=[];
  for(const {mesh, color} of list){
    mesh.updateMatrix();
    const g=mesh.geometry, v=g.attributes.position, no=g.attributes.normal, offset=p.length/3;
    const normalMatrix=new T.Matrix3().getNormalMatrix(mesh.matrix);
    const point = V();
    for(let i=0;i<v.count;i++){
      point.fromBufferAttribute(v,i).applyMatrix4(mesh.matrix); p.push(point.x,point.y,point.z);
      point.fromBufferAttribute(no,i).applyMatrix3(normalMatrix).normalize(); n.push(point.x,point.y,point.z);
      c.push(color.r,color.g,color.b);
    }
    if(g.index) for(const i of g.index.array)idx.push(offset+i);
    else for(let i=0;i<v.count;i++)idx.push(i+offset);
    g.dispose();
  }
  for(const [k,a] of [['position',p],['normal',n],['color',c]]) geo.setAttribute(k,new T.Float32BufferAttribute(a,3));
  geo.setIndex(idx);
  const out=new T.Mesh(geo,mat); parent.add(out);
  return out;
}
function tube(points, r, seg=16, sides=6) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),seg,r,sides,false);
}
function fir(parent) {
  const pos=[], col=[], normal=[], faces=[];
  // A branch is a cluster of curved sprigs. The inner rings darken towards the trunk.
  function sprig(start, end, side, w, h, curve, color, shade, snow=false) {
    const base=pos.length/3, dir=end.clone().sub(start);
    const up = dir.clone().cross(side).normalize();
    const front=dir.clone().normalize(), n=6;
    for(let k=0;k<=3;k++){
      const t=[0,.34,.74,1][k], scale=[.19,1,.79,.07][k];
      const p=start.clone().addScaledVector(dir,t);
      p.y+=curve*t*(t-1);
      for(let j=0;j<n;j++){
        const y=Math.sin(TAU*j/n), x=Math.cos(TAU*j/n);
        let f=p.clone().addScaledVector(side, x*w*scale).addScaledVector(up,y*h*scale);
        pos.push(f.x,f.y,f.z);
        let nor=side.clone().multiplyScalar(x*.68).addScaledVector(up,y).addScaledVector(front,[0,.15,.46,.95][k]).normalize();
        normal.push(nor.x,nor.y,nor.z);
        let value=snow?1:(.32+.68*t)*(.82+.22*y)*shade;
        col.push(color.r*value,color.g*value,color.b*value);
        if(k){
          const a=base+(k-1)*n+j, b=base+(k-1)*n+(j+1)%n;
          faces.push(a,b,a+n,b,b+n,a+n);
        }
      }
    }
  }
  const greens=['#187452','#218054','#126444','#156347','#207452','#24814e','#218058','#298656'].map(C);
  for(let layer=0;layer<13;layer++) {
    let y=.74+layer*.376, count=22-Math.floor(layer*1.27);
    for(let i=0;i<count;i++){
      const a=(i+random()*.4)*TAU/count+layer*2.4, out=at(a,1),side=at(a+Math.PI/2,1);
      const ht=y+(random()-.5)*.22, r=radius(ht)*(.87+random()*.155);
      const span=( .2+r*.48)*(.88+random()*.23), fall=.28+.18*r;
      const tip=at(a,r,ht), center=at(a,r-span,ht+fall), baseCol=greens[Math.floor(random()*greens.length)];
      const tint=.82+random()*.3;
      const axis=t=>center.clone().lerp(tip,t).addScaledVector(Y,t*(t-1)*.56);
      const w=(.067+.061*r);
      sprig(center,tip,side,w*1.14,w,.66,baseCol,tint);
      for (let k=0;k<5;k++) {
        const t=.22+k*.145, origin=axis(t);
        for (const s of [-1,1]){
          const len=w*(1.7-.16*k+random()*.4);
          const end=axis(t+.18).addScaledVector(side,s*len).addScaledVector(Y,.01+random()*.08);
          const lateral=side.clone().addScaledVector(out,-s*.74).normalize();
          const clr=greens[Math.floor(random()*greens.length)];
          sprig(origin,end,lateral,w*.5,w*.334,.255,clr,tint);
          const middle=origin.clone().lerp(end,.46);
          sprig(middle,end.clone().addScaledVector(out,w*.54).addScaledVector(Y,.068),lateral,w*.28,w*.25,.12,clr,tint*1.15);
        }
        const upright=axis(t+.22).addScaledVector(Y,w*(.7+random()*.6)).addScaledVector(out,.05);
        sprig(origin,upright,side,w*.43,w*.44,.13,baseCol,tint*1.15);
      }
      if(random()<.055 && layer<12){
        const snow=C('#b0cfbf');
        for(let k=-1;k<=1;k++) {
          const offset=side.clone().multiplyScalar(w*k*.61);
          const top=axis(.38+random()*.1).add(offset).addScaledVector(Y,w*.81);
          const end=axis(.84+random()*.12).add(offset).addScaledVector(Y,w*.62);
          sprig(top,end,side,w*.68,w*.33,.22,snow,1,true);
        }
      }
    }
  }
  const geom=new T.BufferGeometry();
  for(const [k,v] of [['position',pos],['normal',normal],['color',col]]) geom.setAttribute(k,new T.Float32BufferAttribute(v,3));
  geom.setIndex(faces);
  parent.add(new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,roughness:.94})));
  const inner=new T.Mesh(new T.ConeGeometry(1.78,4.91,28),new T.MeshStandardMaterial({color:0x0d4935}));
  inner.position.y=3.17;parent.add(inner);
  const trunk=new T.Mesh(new T.CylinderGeometry(.23,.3,1.22,12), new T.MeshStandardMaterial({color:0x75402c}));
  trunk.position.y=.52;parent.add(trunk);
}

function starGeo(r,thick) {
  const p=[],color=[];
  for(const d of [-1,1])for(let k=0;k<10;k++){
    const vertex = i=>[Math.sin(i*Math.PI/5)*r*(i%2?.49:1),Math.cos(i*Math.PI/5)*r*(i%2?.49:1),0];
    let a=vertex(k),b=vertex(k+1); if(d>0)[a,b]=[b,a];
    p.push(0,0,d*thick,...a,...b);
    const c=C(k%2?'#ffb529':'#ffe48a');
    color.push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.computeVertexNormals();return geo;
}
function glowTexture(){
  const e=document.createElement('canvas');e.width=e.height=128;
  const ctx=e.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [t,o] of [[0,1],[.12,.82],[.26,.44],[.48,.18],[.75,.055],[1,0]])grad.addColorStop(t,'rgba(255,255,255,'+o+')');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(e);
}
function fairyLights(parent) {
  const bulbs=[];
  const point = t=>{
    const a=t*TAU*5.95+.38, y=1.04+t*4.05+.15*Math.cos(a*3+.8);
    return at(a,radius(y)+.127,y);
  };
  const line = new T.Mesh(tube(Array.from({length:351},(_,i)=>point(i/350)),.012,480,5),
    new T.MeshStandardMaterial({color:0xf9bf5f,metalness:.46,roughness:.4}));
  parent.add(line);
  let prev=at(0,0);
  for(let i=0;i<=900;i++){
    const p=point(i/900);
    if(p.distanceTo(prev)<.232)continue;
    bulbs.push(p);prev=p;
  }
  const geo=new T.SphereGeometry(.039,7,5);
  const leds = new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xfffac0}),bulbs.length);
  const tex=glowTexture(), groups=[];
  for(let k=0;k<6;k++){
    const set=new T.BufferGeometry().setFromPoints(bulbs.filter((_,i)=>i%6===k));
    const halo=new T.Points(set,new T.PointsMaterial({color:0xff9917, map:tex, size:.61, depthWrite:false, transparent:true, blending:T.AdditiveBlending}));
    halo.renderOrder=3;parent.add(halo);groups.push(halo);
  }
  bulbs.forEach((p,i)=>{unit.position.copy(p);unit.updateMatrix();leds.setMatrixAt(i,unit.matrix);});
  parent.add(leds);
  const star=new T.Mesh(starGeo(.545,.215),new T.MeshStandardMaterial({vertexColors:true,emissive:0xf97e12,emissiveIntensity:.46,roughness:.2,metalness:.35}));
  star.position.y=5.77;star.rotation.y=-.14;parent.add(star);
  const halo = new T.Sprite(new T.SpriteMaterial({map:tex,color:0xffad1a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  halo.position.set(0,5.77,0);halo.scale.setScalar(2.06);parent.add(halo);
  const heart=new T.Sprite(halo.material.clone());heart.material.color.set(0xffe68b);
  heart.position.z=.23; heart.scale.setScalar(.66);star.add(heart);
  let sparkle=-10;
  return {
    star,burst(t){sparkle=t;},
    animate(t,angle,reduce){
      const dt=t-sparkle, surge=reduce?0:Math.max(0,1-dt/1.8);
      star.rotation.y=-.14-angle+TAU*(1-surge**3);
      star.scale.setScalar(1+surge*.21);
      halo.material.opacity=.64+(reduce?0:.1*Math.sin(t*2.5)+surge*.6);
      halo.scale.setScalar(2.15+surge*2);
      groups.forEach((g,i)=>{
        g.material.opacity=reduce?.75:1.05+.53*Math.sin(2.7*t+i*2.7);
        g.material.size=.94+surge*.86+Math.sin(2*t+i)*.05;
      });
    }
  };
}

// Folded velvet bows and peppermint crooks use the same local ornament axis.
function bow(size){
  const g=new T.Group(), parts=[];
  for(const side of [-1,1]){
    const positions=[],indices=[];
    for(let j=0;j<21;j++){
      const a=j/20*Math.PI*2, x=(1-Math.cos(a))*.48;
      for(let i=0;i<=4;i++){
        const v=i*.5-1;
        positions.push((.05+x+.065*Math.cos(v*3)*x)*side,(.11+.33*x)*v+.17*x,.27*Math.sin(a)+.04*Math.cos(6*v)*(1-x));
        if(i&&j){const n=j*5+i; indices.push(n,n-1,n-5,n-1,n-6,n-5);}
      }
    }
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setIndex(indices);geom.computeVertexNormals();
    parts.push(new T.Mesh(geom));
    const p=[],idx=[];
    for(let j=0;j<11;j++)for(let i=0;i<=4;i++){
      const t=j/10,v=i*.5-1;
      p.push(side*(.43*t+.08*Math.sin(t*5)+(.12+t*.123)*v),-1.12*t+.17*(1-Math.abs(v))*t**6,.04+.12*Math.cos(t*5)+.043*Math.sin(v*3+t));
      if(i&&j){const a=j*5+i;idx.push(a,a-1,a-5,a-1,a-6,a-5)}
    }
    const tail=new T.BufferGeometry();tail.setAttribute('position',new T.Float32BufferAttribute(p,3));tail.setIndex(idx);tail.computeVertexNormals();
    parts.push(new T.Mesh(tail));
  }
  const knot=new T.Mesh(new T.SphereGeometry(.198,10,7));knot.scale.set(.9,1.24,1.32);knot.position.z=.13;parts.push(knot);
  merge(parts.map(mesh=>({mesh,color:C('#d01632')})),g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54}));
  g.scale.setScalar(size);return g;
}
function candy(){
  const path=[V(-.117,-.35,0),V(-.117,-.15,0),V(-.117,.04,0),V(-.117,.19,0)];
  for(let i=1;i<=10;i++)path.push(V(-.117*Math.cos(i*Math.PI/10),.19+.117*Math.sin(i*Math.PI/10),0));
  const geo=tube(path,.046,84,12).toNonIndexed();
  const attr=geo.attributes.uv,colors=[];
  for(let i=0;i<attr.count;i+=3){
    const stripe=(attr.getX(i)*8+attr.getY(i))%1 <.49;
    const c=C(stripe?'#d30925':'#fff2d5');
    for(let k=0;k<3;k++)colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.29}));
}
function baubles(parent,interactive){
  const balls=[],fixtures=[];
  const palette=['#c70c22','#ec3041','#ffbd38','#fff1ca','#f8908d','#ec2237','#e89921'];
  const special=[[.46,4.34,'bow'],[-.64,3.75,'candy'],[-.02,2.56,'bow'],[.96,2.78,'candy'],[-1.03,1.64,'bow'],[.56,1.51,'bow'],[2,3.95,'bow'],[2.9,2.7,'bow'],[4.01,3.04,'candy'],[4.75,2.25,'bow'],[3.82,1.48,'bow'],[2,1.84,'candy']];
  for(const [a,y,type] of special){
    const obj=type==='bow'?bow(.27+random()*.056):candy();
    obj.position.copy(at(a,radius(y)+.19,y));obj.rotation.order='YXZ';obj.rotation.y=a;
    obj.rotation.z=type==='bow'?(random()-.5)*.5:-.42;
    parent.add(obj);interactive.push({obj,kind:'trinket',r:.3});
  }
  const busy=special.map(([a,y])=>at(a,radius(y)+.13,y));
  for(let layer=0;layer<7;layer++){
    const n=16-layer*2;
    for(let j=0;j<n;j++){
      const a=(j+.45)*TAU/n+layer*.84;
      const y=1.16+layer*.594+random()*.25, size=.103+random()*.088-layer*.007;
      const p=at(a,radius(y)+.111,y);
      if(busy.some(pt=>pt.distanceTo(p)<size+.31)) continue;
      const color=C(palette[Math.floor(random()*palette.length)]);
      const pivot=p.clone().addScaledVector(Y,size+.135);
      const anchor=at(a,radius(y+.31)-.13,y+.31);
      fixtures.push({mesh:new T.Mesh(tube([pivot,pivot.clone().addScaledVector(Y,.03),anchor],.009,6,4)),color:C('#eaba54')});
      const item={position:p,kind:'ball',r:size+.035,pivot,size,bearing:a,color,omega:0,theta:0};
      balls.push(item);interactive.push(item);busy.push(p);
    }
  }
  const gold=new T.MeshStandardMaterial({color:0xffc24d,roughness:.31,metalness:.55});
  const bodies=new T.InstancedMesh(new T.SphereGeometry(1,20,14),new T.MeshStandardMaterial({roughness:.184,metalness:.44}),balls.length);
  const caps=new T.InstancedMesh(new T.CylinderGeometry(.258,.35,.37,10),gold,balls.length);
  const wires=new T.InstancedMesh(new T.CylinderGeometry(.008,.008,.15,5),gold,balls.length);
  for(const [i,b] of balls.entries())bodies.setColorAt(i,b.color);
  merge(fixtures,parent,new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.58}));
  parent.add(bodies,caps,wires);
  const part=new T.Object3D();
  // Each ornament swings about its hook. Integrate in small steps after a slow frame.
  const tangent=V();
  const animate=(dt,rotation)=>{
    for(let i=0;i<balls.length;i++){
      const b=balls[i];
      const steps=Math.ceil(dt*120),t=dt/steps;
      for(let j=0;j<steps;j++){
        const force=-42*Math.sin(b.theta)/(.14+b.size)-3.6*b.omega;
        b.omega+=force*t;
        b.theta+=b.omega*t;
        b.theta=T.MathUtils.clamp(b.theta,-1.08,1.08);
      }
      const theta=b.theta+rotation*.095;
      part.rotation.set(0,b.bearing,theta,'YXZ');
      const place=(mesh,d,s)=>{
        tangent.set(Math.cos(b.bearing)*Math.sin(theta),-Math.cos(theta),-Math.sin(b.bearing)*Math.sin(theta));
        part.position.copy(b.pivot).addScaledVector(tangent,d);
        part.scale.setScalar(s);part.updateMatrix();mesh.setMatrixAt(i,part.matrix);
      };
      place(bodies,b.size+.135,b.size);
      b.position.copy(part.position);
      place(caps,.128,b.size);
      place(wires,.071,1);
    }
    for(const item of [bodies,caps,wires])item.instanceMatrix.needsUpdate=true;
  };
  animate(.01,0);
  return animate;
}

export function makeFir(parent){
  seed=1853;
  fir(parent);
  boughs(parent,at,radius);
  const objects=[];
  const swing=baubles(parent,objects);
  const lights=fairyLights(parent);
  objects.push({obj:lights.star,kind:'star',r:.54});
  return {objects,lights,swing};
}
export {at,radius};
