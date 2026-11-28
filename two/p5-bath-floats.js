import * as T from './vendor/three.module.min.js';
import {CropSurface} from './p5-crop-mesh.js';

const tau=Math.PI*2;

// Each item has its own centre of buoyancy. All the rind, sepals, stems,
// seams and ties travel in the same draw as their parent fruit or pouch.
function citrus(patch,r,seed,withLeaf){
  const rind=['#deb444','#efc44f','#dca541','#e7ba4b','#e7be5f'][seed%5];
  patch(20,11,(u,v)=>{
    const a=u*tau,latitude=(v-.5)*Math.PI,c=Math.cos(latitude),h=Math.sin(latitude);
    const lobe=1+.039*Math.cos(7*a+seed)*c+.026*Math.sin(4*a+3*latitude)*c;
    const radius=r*c*lobe;
    const crown=Math.max(0,h);
    const y=r*(.92*h-.16*crown**14+.026*Math.sin(a*7+seed)*crown*c);
    return [radius*Math.cos(a),y,radius*Math.sin(a)*.97,.91+.055*c+.047*Math.cos(4*a+seed)*c];
  },rind,1);
  const crown=.755*r;
  for(let i=0;i<5;i++){
    const a=i*tau/5+seed;
    patch(2,4,(u,v)=>{
      const width=(u-.5)*r*.23*Math.sin(v*Math.PI),reach=r*(.018+.37*v);
      return [reach*Math.cos(a)-width*Math.sin(a),crown+r*(.035+.088*v+.03*Math.sin(v*Math.PI)),
        reach*Math.sin(a)+width*Math.cos(a)];
    },i%2?'#71753e':'#65703d');
  }
  patch(8,1,(u,v)=>[r*(.052*Math.cos(tau*u)+.038*v),crown+r*(.09+.17*v),r*.052*Math.sin(tau*u)],'#6e603c');
  if(withLeaf)leaf(patch,[0,crown+.014,0],seed*2.39996+1.6,r*1.03,r*.19,'#626e3b',.025);
}

function leaf(patch,base,angle,length,width,tint,curl,lobed=false){
  const s=Math.sin(angle),c=Math.cos(angle);
  patch(4,lobed?14:8,(u,v)=>{
    const mid=u*2-1,blade=Math.sin(Math.PI*v)**.81;
    const lobes=lobed?1-.54*Math.abs(Math.sin(3.5*tau*v))**4:1;
    const lateral=width*mid*blade*lobes+width*.16*Math.sin(Math.PI*v);
    return [base[0]+s*length*v+c*lateral,base[1]+curl*v+
      width*(.30*Math.sin(Math.PI*v)-.40*Math.abs(mid)*blade+.15*mid*v),
      base[2]+c*length*v-s*lateral,.85+.14*blade+.047*mid];
  },tint,2);
}

function sprig(patch,angle,scale,seed){
  const s=Math.sin(angle),c=Math.cos(angle),length=.25*scale;
  patch(5,1,(u,v)=>[s*length*v+.004*c*Math.cos(tau*u),.012+.016*v+.004*Math.sin(tau*u),
    c*length*v-.004*s*Math.cos(tau*u)],'#8b8d56');
  for(let i=0;i<5;i++){
    const t=.16+i*.16,turn=i===4?0:(i%2?1:-1)*1.03;
    leaf(patch,[s*length*t,.016+.016*t,c*length*t],angle+turn,(.155-.012*i)*scale,
      (.040-.002*i)*scale,i%2?'#677f49':'#879053',.013,seed%2===0);
  }
}

function herbPouch(patch){
  // A wet linen belly, drawstring waist and loose gathered mouth. The lower
  // hemisphere sits underwater, with the knot above the wet line.
  const contour=[[.014,-.068],[.089,-.050],[.126,-.006],[.119,.035],[.091,.067],
    [.048,.095],[.031,.109],[.054,.128],[.060,.150]];
  patch(30,contour.length-1,(u,v)=>{
    const i=Math.round(v*(contour.length-1)),[r,h]=contour[i],a=u*tau;
    const pleat=Math.cos(7*a+.48*Math.sin(a*3))*(.035+.12*v*v);
    return [.018*v+r*(1+pleat)*Math.cos(a),h+.006*v*Math.sin(5*a),
      .76*r*(1+pleat)*Math.sin(a),.89+.13*pleat+.055*Math.cos(a*7)*v];
  },'#bea579',3);
  patch(30,1,(u,v)=>{
    const a=u*tau,r=(1-v)*.060*(1+.16*Math.cos(7*a+.48*Math.sin(a*3)));
    return [.018+r*Math.cos(a),.150-.037*v+.006*(1-v)*Math.sin(5*a),.76*r*Math.sin(a)];
  },'#8a785a',3);
  for(let turn=0;turn<2;turn++)patch(6,24,(u,v)=>{
    const a=tau*v,r=.037+.002*Math.cos(tau*u);
    return [.013+r*Math.cos(a),.104+.004*turn+.003*Math.sin(tau*u)+.003*Math.sin(a),r*.79*Math.sin(a)];
  },'#776440');
  for(const side of [-1,1])patch(4,12,(u,v)=>{
    const a=tau*v,r=.0036*Math.cos(tau*u);
    return [.046+.044*(1-Math.cos(a))+r,.108+.008*Math.sin(a)+.0036*Math.sin(tau*u),
      side*.017*(1-Math.cos(a))+.013*Math.sin(a)+r];
  },'#907752');
}

// Two pieces of cassia bark retain their rolled, open ends and are tied
// crosswise with fibre. The pale cut rhizomes have darker, irregular skins.
function rolledBark(patch){
  for(const side of [-1,1]){
    const cx=side*.030,r=.028,length=.156+(side+1)*.016;
    const profile=(u,v,radial)=>{
      const angle=u*tau*1.24,radius=r*(.70+.30*u)*radial;
      return [cx+radius*Math.cos(angle)+.033*(v-.5),
        .019+radius*Math.sin(angle),length*(v-.5)+.007*Math.sin(3*angle)];
    };
    for(const [scale,tint] of [[1,'#926044'],[.81,'#65452e']])
      patch(19,4,(u,v)=>[...profile(u,v,scale),.83+.12*Math.cos(tau*6*u+.36*Math.sin(4*v))],tint);
    for(const end of [0,1])patch(19,1,(u,v)=>profile(u,end,.81+.19*v),'#c5976b');
  }
  for(const z of [-.007,.002,.011])patch(18,4,(u,v)=>{
    const a=u*tau,r=.003*Math.cos(tau*v);
    return [(.058+r)*Math.cos(a),.020+(.029+r)*Math.sin(a),z+.0032*Math.sin(tau*v)];
  },'#cead79');
}

function driedRoot(patch,seed){
  const perimeter=a=>.056*(1+.14*Math.cos(3*a+seed)+.093*Math.sin(5*a));
  patch(24,1,(u,v)=>{
    const a=u*tau,r=perimeter(a);
    return [r*Math.cos(a),-.005+.025*v,r*.71*Math.sin(a)];
  },'#967049');
  patch(24,7,(u,v)=>{
    const a=u*tau,r=(1-v)*perimeter(a);
    return [r*Math.cos(a),.020+.006*Math.sin(v*Math.PI),r*.71*Math.sin(a),
      .82+.13*Math.cos(13*v+.57*Math.sin(3*a))];
  },'#d1ae72');
}

export const maxBathFloats=14;

export function bathFloatLayout(kind,rx,rz){
  // From each front shoulder around the back, in uneven groups. The entry
  // between the handrail and stair remains open even in a one-person tub.
  if(kind==='yuzu'){
    const angles=[-138,-121,-103,-82,-66,-40,-21,4,24,52,72,91,120,140];
    const ring=[.86,.77,.88,.80,.88,.80,.88,.76,.87,.84,.76,.89,.76,.88];
    const sizes=[.104,.079,.097,.086,.079,.095,.083,.099,.077,.101,.084,.092,.084,.101];
    const small=Math.min(rx,rz);
    return angles.flatMap((degrees,i)=>{
      if((small<1.31 && i===1)||(small<1.45 && i===4)||(small<1.60 && i===10))return [];
      const a=degrees*Math.PI/180;
      const inset=small<1.31?.045:.025;
      const size=small<1.31?.68:small<1.45?.90:1;
      return [new T.Vector3((rx-inset)*ring[i]*Math.sin(a),-(rz-inset)*ring[i]*Math.cos(a),sizes[i]*size)];
    });
  }
  const positions=kind==='herbal'?[[.88,.31,.118],[-.92,-.32,.035],[.19,-.93,.035],[.91,-.40,.035]]:
    kind==='kampo'?[[-.75,-.61,.068],[-.83,-.44,.052],[.89,-.34,.066],[.88,-.13,.058]]:[];
  return positions.map(([u,v,r])=>new T.Vector3(u*(rx-.135),v*(rz-.135),r));
}

const radians=Math.PI/180;
const stackWake=[
  [0.0,-4.4,15.6,44.9,84.2,112.1,131.9,156.6,175.9,217.8,239.1,278.2],
  [0.533,-7.5,9.8,50.3,79.1,99.8,116.6,136.7,173.9,222.0,250.6,281.0],
  [0.867,-9.2,6.4,54.0,75.7,92.2,107.2,124.4,162.9,225.3,257.8,282.8],
  [1.133,-9.8,4.5,57.5,72.2,86.6,100.1,115.1,150.9,230.1,263.5,284.7],
  [1.4,-7.5,5.5,53.0,69.8,82.4,94.6,107.6,135.9,242.5,269.2,286.7],
  [1.6,0.8,12.0,21.5,71.5,83.2,94.8,106.6,118.9,255.7,273.2,288.2],
  [1.8,29.4,39.3,48.6,83.7,95.6,107.4,119.5,127.9,264.4,276.5,289.6],
  [2.067,67.0,79.0,90.6,103.1,114.8,126.5,138.5,148.9,265.9,278.0,291.1],
  [2.667,72.4,85.0,96.9,109.9,121.9,133.7,145.8,160.9,266.2,278.3,291.4],
  [3.4,70.1,82.2,93.9,106.6,118.4,130.1,142.1,162.9,266.3,278.4,291.5],
  [3.733,65.4,77.8,89.4,102.1,113.9,125.6,137.6,160.9,267.2,279.3,293.4],
  [4.0,37.7,49.5,85.2,97.9,109.7,121.3,133.4,150.9,266.5,278.6,308.2],
  [4.267,16.0,44.5,82.2,95.1,108.9,120.7,132.7,147.9,259.8,273.1,341.1],
  [4.533,8.0,44.3,78.6,92.7,109.3,122.4,146.2,161.9,251.5,266.3,356.4],
  [4.867,3.0,38.9,70.0,89.9,110.2,125.4,151.7,170.9,240.4,257.3,336.7],
  [5.133,-0.1,30.4,60.4,87.6,110.9,128.0,154.1,174.9,231.4,250.1,309.0],
  [5.533,-4.4,15.7,45.0,84.2,112.1,131.9,156.7,175.9,217.9,239.1,278.4]
];
function wakeAngle(i,t){
  let k=1;while(k<stackWake.length-1&&stackWake[k][0]<t)k++;
  const a=stackWake[k-1],b=stackWake[k],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
  return (a[i+1]+u*(b[i+1]-a[i+1]))*radians;
}

const signed=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function yuzuWake(layout,rx,rz){
  const n=layout.length,home=layout.map(p=>Math.atan2(p.x/rx,p.y/rz));
  const targets=new Float64Array(n);
  let dir=null,stacked=false,slots=[];
  function align(heading,mode){
    stacked=mode==="kagami"&&n===11;
    dir=heading;
    const bearings=[];
    for(const side of [1,3]){
      const count=side===1?Math.ceil(n/2):Math.floor(n/2);
      for(let i=0;i<count;i++)bearings.push(heading+side*Math.PI/2+(i-(count-1)/2)*.243);
    }
    if(stacked)for(let i=0;i<11;i++)bearings[i]=heading+wakeAngle(i,0);
    let best=-Infinity,rotation=0;
    for(let j=0;j<n;j++){
      let total=0;
      for(let i=0;i<n;i++)total+=Math.cos(home[i]-bearings[(n-1-i+j)%n]);
      if(total>best){best=total;rotation=j;}
    }
    for(let i=0;i<n;i++){slots[i]=(n-1-i+rotation)%n;targets[i]=signed(bearings[slots[i]]-home[i]);}
  }
  return function update(player,yaw,contacts,drift,approach=1){
    if(!player){
      if(dir!==null)layout.forEach((point,i)=>contacts[i].copy(point));
      dir=null;drift.value=1;return;
    }
    if(dir===null)align(player.heading-yaw,player.mode);
    const d=player.bathPose,travel=d?.steps?.travel??(d?1:approach);
    const push=ease(travel/.74);
    drift.value=1-.95*push;
    for(let i=0;i<n;i++){
      const age=d?.accessAge??(d?1.05+3.5-player.activityTime:0);
      const underBranch=stacked&&slots[i]===7?ease(1-Math.abs(age-4.20)/.26):0;
      const p=layout[i],extra=stacked?wakeAngle(slots[i],age-.033)-wakeAngle(slots[i],0):0,phi=home[i]+push*(targets[i]+extra)+.054*underBranch;
      const willow=.049*underBranch;
      const inset=Math.max(stacked?.099:n===11?.099:.128,p.z+.018)+willow;
      const reach=Math.hypot(p.x/rx,p.y/rz);
      contacts[i].x=Math.sin(phi)*(rx*reach+push*(rx-inset-rx*reach));
      contacts[i].y=Math.cos(phi)*(rz*reach+push*(rz-inset-rz*reach));
    }
  };
}

export function bathFloats(kind,layout,clock,contacts={points:{value:layout},drift:{value:1}}){
  if(!layout.length)return null;
  const surface=new CropSurface(),centres=[],styles=[];
  const fruit=kind==='yuzu';
  layout.forEach(({x,y:z,z:radius},i)=>{
    const angle=Math.atan2(-x,-z);
    const patch=(across,along,point,color,style=0)=>{
      surface.patch(across,along,(s,t)=>{
        const [dx,y,dz,ink=1]=point(s,t);
        centres.push(x,z,i*2.47);styles.push(style);
        return [x+dx,y,z+dz,ink];
      },color);
    };
    if(fruit)citrus(patch,radius,i,i%4===0);
    else if(kind==='kampo'){
      if(i%2===0)rolledBark(patch);
      else driedRoot(patch,i);
    }
    else if(i===0)herbPouch(patch);
    else sprig(patch,angle+(i-2)*.48,.80+.08*i,i);
  });
  const g=surface.geometry();
  g.setAttribute('floatCentre',new T.Float32BufferAttribute(centres,3));
  g.setAttribute('paintType',new T.Float32BufferAttribute(styles,1));
  g.boundingSphere.radius+=.04;
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.floatTime=clock;
    shader.uniforms.floatContacts=contacts.points;shader.uniforms.floatDrift=contacts.drift;
    shader.vertexShader='attribute vec3 floatCentre; attribute float paintType; uniform float floatTime,floatDrift; uniform vec3 floatContacts['+maxBathFloats+']; varying vec4 bathPaint;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        bathPaint=vec4(uv,paintType,position.y);
        float t=floatTime*.58+floatCentre.z, roll=.07*sin(t*.81);
        vec2 p=position.xy-vec2(floatCentre.x,0.);
        transformed.xy+=vec2(-p.y,p.x)*roll;
        vec2 flow=floatContacts[int(floor(floatCentre.z/2.47+.5))].xy-floatCentre.xy;
        transformed+=vec3(flow.x+floatDrift*.018*sin(t),.009*sin(1.31*t),flow.y+floatDrift*.022*cos(.89*t));`);
    shader.fragmentShader='varying vec4 bathPaint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 uv=bathPaint.xy;
      if(bathPaint.z>.5 && bathPaint.z<1.5){
        vec2 rind=uv*vec2(44.,24.);
        rind.x+=.5*mod(floor(rind.y),2.);
        vec2 cell=floor(rind);
        float oil=fract(sin(dot(cell,vec2(12.8,78.2)))*4375.13);
        float pit=length(fract(rind)-.5);
        float edge=max(fwidth(pit),.025);
        float gland=(1.-smoothstep(.08-edge,.13+edge,pit))*(.10+.13*oil);
        diffuseColor.rgb*=(1.-gland)*mix(.78,1.,smoothstep(-.013,.008,bathPaint.w));
      }else if(bathPaint.z>1.5 && bathPaint.z<2.5){
        float midrib=1.-smoothstep(.012,.036+fwidth(uv.x),abs(uv.x-.5));
        diffuseColor.rgb*=1.+.28*midrib;
      }else if(bathPaint.z>2.5){
        vec2 texel=uv*vec2(54.,19.);
        vec2 weave=cos(texel*6.28318)*exp(-5.*fwidth(texel));
        diffuseColor.rgb*=1.+.046*(weave.x+weave.y);
      }`);
  };
  const mesh=new T.Mesh(g,m);
  mesh.name=fruit?'萼を残して浮かぶ柚子':kind==='kampo'?'紐で束ねた桂皮と乾姜の切片':'結び紐の薬草袋と浮き葉';
  mesh.receiveShadow=true;
  return mesh;
}
