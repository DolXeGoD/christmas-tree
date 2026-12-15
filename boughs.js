import * as T from './three.module.js';

// Generate a transparent fir spray at startup. A single mesh holds hundreds of
// curved sprays with their own depth, normals, tints and slight rotations.
export function boughs(parent,at,radius) {
  let seed=127;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const c=document.createElement('canvas');c.width=c.height=384;
  const paint=c.getContext('2d');
  paint.lineCap='round';
  function shoot(x0,y0,x1,y1,breadth,tint){
    paint.strokeStyle='#8f9761';paint.lineWidth=3;
    paint.beginPath();paint.moveTo(x0,y0);paint.lineTo(x1,y1);paint.stroke();
    const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
    for(let i=0;i<50;i++){
      const t=i/52,x=x0+t*dx,y=y0+t*dy;
      const across=(i%2===0?1:-1)*(.33+rand()*.72)*breadth*(1-.84*t*t);
      const along=(.25+rand()*.49)*breadth;
      const value=Math.round((99+rand()*96+30*t)*tint);
      paint.strokeStyle='rgb('+value+','+Math.min(255,value+10)+','+(value-24)+')';
      paint.lineWidth=(3+rand()*3.5)*(1.08-.38*t);
      paint.beginPath();paint.moveTo(x,y);
      paint.quadraticCurveTo(x+dy/len*across*.46,y-dx/len*across*.46,x+dy/len*across+dx/len*along,y-dx/len*across+dy/len*along);
      paint.stroke();
    }
  }
  for(let j=0;j<8;j++){
    const t=j/8;
    for(const s of [-1,1]){
      shoot(192,12+243*t,192+s*(136-91*t+rand()*17),92+t*220,39-11*t,.84+rand()*.36);
    }
  }
  shoot(192,4,192,352,44,1);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const pos=[],norm=[],color=[],uv=[],idx=[];
  const vertex=(p,n,col,s,x,y)=>{
    pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);
    color.push(col.r*s,col.g*s,col.b*s);uv.push(x,y);
  };
  const shades=[0x2a8359,0x277d5e,0x3b8963,0x348160,0x1b7051,0x348858].map(h=>new T.Color(h));
  for(let level=0;level<18;level++){
    const baseY=level*.262+.62, n=36-level;
    for(let i=0;i<n;i++){
      const a=(i+rand()*.44)*Math.PI*2/n+level*2.39;
      const y=baseY+rand()*.186,r=radius(y);
      const size=Math.min(1,.4+r*.54);
      const reach=r*(.95+rand()*.14)+.071;
      const width=(.247+.148*rand())*size;
      const length=(.63+rand()*.36)*size;
      const lean=(rand()-.5)*.43,twist=(rand()-.5)*.54;
      const side=at(a+Math.PI/2,1),col=shades[Math.floor(rand()*shades.length)];
      const scale=1.1+rand()*.7;
      for(let j=0;j<=3;j++){
        const t=j/3;
        const center=at(a,reach-(1-t)*length*.78,y+length*(1-t)*(.68-.25*t)).addScaledVector(side,lean*t);
        for(let k=0;k<=2;k++){
          const p=center.clone().addScaledVector(side,(k-1)*width);
          p.y+=(k-1)*twist*width-(k===1?0:.044);
          const normal=at(a+(k-1)*.57,.82,.55+.15*t).normalize();
          vertex(p,normal,col,scale*(.24+.79*t),k*.5,1-t);
          if(j&&k){
            const end=pos.length/3-1;
            idx.push(end-4,end-1,end,end-4,end,end-3);
          }
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',pos],['normal',norm],['color',color],['uv',uv]])g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3));
  g.setIndex(idx);
  parent.add(new T.Mesh(g,new T.MeshLambertMaterial({map,alphaTest:.46,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true})));
}
