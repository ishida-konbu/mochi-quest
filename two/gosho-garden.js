import {GOSHO_FALLS_WALK} from './gosho-planting-layout.js';
import {dressGoshoPlantings} from './gosho-plantings.js';
import {clearWaterPigment} from './clear-water-pigment.js';
import {dressGoshoStream} from './gosho-stream-art.js';
import {nearGoshoStream} from './gosho-stream-layout.js';
import * as T from './vendor/three.module.min.js';
import { GARDEN_PINES,GOSHO_BRIDGE,GOSHO_POND,GOSHO_WALKS,gardenBridgePoint,goshoShorePoint } from './gosho-garden-layout.js';

const {atan2,cos,sin,PI}=Math;
const vec=(x,y,z)=>new T.Vector3(x,y,z);

function ribbon(points,width,groundAt){
  const positions=[],uv=[],edge=[],indices=[];
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>vec(x,0,z)),false,'centripetal');
  const length=curve.getLength(),n=Math.ceil(length/.65);
  for(let i=0;i<=n;i++){
    const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n);
    for(let j=0;j<=6;j++){
      const w=(j/6-.5)*width,x=p.x+t.z*w,z=p.z-t.x*w;
      positions.push(x,groundAt(x,z)+.038,z);uv.push(w*.87,i/n*length*.87);edge.push(Math.abs(j/3-1));
    }
  }
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
    const a=i*7+j,b=a+8,x=(positions[a*3]+positions[b*3])*.5,z=(positions[a*3+2]+positions[b*3+2])*.5;
    // The trail climbs onto the planks. Its dirt print must end at the
    // creek banks instead of continuing across the bed below the bridge.
    if(!nearGoshoStream(x,z,.29))indices.push(a,a+7,a+1,a+1,a+7,a+8);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('pathEdge',new T.Float32BufferAttribute(edge,1));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function courtPine(p,q,groundAt){
  const base=groundAt(q.x,q.z)-.09,{h,yaw}=q;
  const point=(u,y,v)=>vec(q.x+h*(u*cos(yaw)+v*sin(yaw)),base+h*y,q.z+h*(v*cos(yaw)-u*sin(yaw)));
  const trunk=[[0,0,0],[.024,.26,.018],[-.045,.48,.026],[.043,.67,.005],[.012,.83,-.036],[.068,.96,-.058]];
  for(let i=1;i<trunk.length;i++)
    p.link(point(...trunk[i-1]),point(...trunk[i]),h*(.068-i*.0084),'#6e6550',false,true,true,p.wood);
  // Trained garden pines have exposed elbows below separate, flattened pads of needles.
  for(let i=0;i<10;i++){
    const j=1+Math.floor(i*.39),[u,y,v]=trunk[j],a=i*2.4+q.yaw;
    const span=(.40-i*.028)*(1+.12*sin(i*3.1)),du=cos(a)*span,dv=sin(a)*span;
    const elbow=point(u+du*.47,y-.032,v+dv*.47),tip=point(u+du,y+.072,v+dv);
    p.link(point(u,y,v),elbow,h*(.029-i*.0019),'#6f604c',false,true,true,p.wood);
    p.link(elbow,tip,h*(.018-i*.0012),'#72664b',false,true,true,p.wood);
    for(let k=0;k<7;k++){
      const b=k*2.399+i,spread=(k===0?0:.092)*(1-.038*i);
      const spr=point(u+du+cos(b)*spread,y+.102+.03*cos(k*1.7),v+dv+sin(b)*spread);
      if(k%2===0)p.link(tip,spr,h*.0084,'#6b644e',false,false,true,p.wood);
      const w=h*(.255-i*.012);
      for(const rot of [0,1.47])
        p.part('plane',spr.x,spr.y,spr.z,w,w*.78,1,k%3?'#c2ccab':'#99b18b',b+rot,-.62-.48*sin(k),.18*cos(b),p.sprays.pine,true,true);
    }
  }
}

// Low clipped shrubs crown the projecting banks in groups of three or five.
// Their crowns overlap at different heights; only the sunny tips carry flowers.
function plantedBanks(p,groundAt,random){
  for(const [x,z,size,flower] of [[88.3,-838.6,.90,0],[91.3,-837.1,1.35,1],
    [94.5,-835.2,1.06,0],[68.2,-821.4,1.05,1],[65.2,-822.0,.83,0],
    [59,-837.6,1.20,0],[54.8,-841.2,1.44,1],[48.2,-833.5,1.54,0],
    [82.7,-843.8,.98,0],[98,-818.9,.87,1],[104.4,-819.2,.90,0],
    [100.5,-850.8,.76,0],[94,-851.9,.90,1],[66.6,-852.7,1.66,0],
    [122.5,-822.8,1.24,1],[121,-817.3,1.37,0]]){
    for(let i=0;i<5;i++){
      const a=i*2.40,d=i===0?0:(.39+random()*.56)*size;
      const u=x+cos(a)*d,v=z+sin(a)*d,y=groundAt(u,v),w=size*(.64+.40*random()),h=w*(.5+.2*random());
      p.part('ball',u,y+.20*h,v,w*.87,h*.75,w*.73,'#616e47',a,0,0,p.solid,true,true);
      for(let j=0;j<13;j++){
        const b=j*2.4+i,r=.77*Math.sqrt(j/13),xx=u+w*r*cos(b),zz=v+w*.81*r*sin(b);
        const top=y+h*(.15+.77*Math.sqrt(1-r*r));
        p.part('plane',xx,top,zz,w*.61,w*.365,1,j%4?'#bec792':'#a2b378',b,-.79,.21*sin(b),p.sprays.oak,true,true);
        if(flower && j%3===0 && i%2===0){
          const bud=.037+.022*random();
          for(let k=0;k<3;k++)
            p.part('ball',xx+.047*cos(k*2.1),top+.036,zz+.044*sin(k*2.1),bud,.028,bud,
              k%2?'#dfad9d':'#cf9ea1',b,0,0,p.fine,false,true);
        }
      }
    }
  }
}
function pondSurface(clock){
  const q=GOSHO_POND,pos=[q.x,q.level,q.z],uv=[.5,0],idx=[];
  for(let i=0;i<144;i++){
    const v=goshoShorePoint(i*PI/72,1.045);
    pos.push(v.x,q.level,v.z);uv.push(.5+(v.x-q.x)/(2.1*q.rx),v.z-q.z);
    idx.push(0,1+(i+1)%144,1+i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,clearWaterPigment(clock,true));
  mesh.renderOrder=4;mesh.receiveShadow=true;mesh.name='御池・入江と中島';
  return mesh;
}

export function createGoshoGarden(p,art,groundAt){
  const group=new T.Group(),clock={value:0};
  group.name='御所の池庭';group.add(pondSurface(clock));
  const surface=new T.MeshLambertMaterial({map:art.trail,color:'#d1c3a7',side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const earthen=surface.clone();earthen.color.set('#b1af98');
  const mossy=surface.clone();mossy.color.set('#879472');
  for(const path of [earthen,mossy]){
    path.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float pathEdge; varying float edgeBlend;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nedgeBlend=pathEdge;');
      shader.fragmentShader='varying float edgeBlend;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          float margin=smoothstep(.68,1.,edgeBlend);
          float grit=sin(vMapUv.y*14.+1.4*sin(vMapUv.y*6.3))+sin(37.*vMapUv.y+9.*vMapUv.x);
          if(edgeBlend>.955+.030*grit)discard;
          diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.80,.65),margin*(.74+.11*grit));
        `);
    };
  }
  for(const walk of GOSHO_WALKS){
    const mesh=new T.Mesh(ribbon(walk.points,walk.w,groundAt),walk===GOSHO_FALLS_WALK?mossy:walk.w<2?earthen:surface);
    mesh.receiveShadow=true;group.add(mesh);
  }
  // Small graded beach stones, scattered above and below the waterline on one shore.
  let state=28561;
  const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<1600;i++){
    const t=random(),a=-1.92+2.78*t,r=.85+random()*(.18+.14*sin(PI*t)),q=goshoShorePoint(a,r);
    const span=.055+random()**2*.18,y=groundAt(q.x,q.z);
    p.part('rock',q.x,y+.017,q.z,span,span*.44,span*(.72+.26*random()),
      ['#bab6a1','#b4adaa','#cfc8b1','#929989','#a4a599'][i%5],random()*PI,.04,0,p.stone,false,true);
  }
  for(const q of GARDEN_PINES)courtPine(p,q,groundAt);
  plantedBanks(p,groundAt,random);
  dressGoshoPlantings(p,group,art,groundAt,random);
  const {width}=GOSHO_BRIDGE,pt=(t,u=0,off=0)=>{
    const q=gardenBridgePoint(t,u,groundAt);return vec(q.x,q.y+off,q.z);
  };
  for(let i=0;i<32;i++){
    const q=gardenBridgePoint((i+.5)/32,0,groundAt),dy=pt((i+1)/32).y-pt(i/32).y;
    p.part('box',q.x,q.y-.09,q.z,width+.08,.18,q.length/32+.012,
      ['#aa8e67','#927457','#a08664'][i%3],q.yaw,-atan2(dy,q.length/32),0,p.wood,true,true);
  }
  for(const u of [-width/2,width/2]){
    for(let i=0;i<8;i++)for(const [offset,radius,color] of [[-.23,.19,'#715946'],[.43,.066,'#865f46'],[.79,.104,'#896349']]){
      p.link(pt(i/8,u,offset),pt((i+1)/8,u,offset),radius,color,true,true,true,p.wood);
    }
    for(let i=0;i<=8;i+=2){
      const q=pt(i/8,u),bottom=groundAt(q.x,q.z)-.15;
      p.part('box',q.x,(q.y+.90+bottom)/2,q.z,.138,q.y+.90-bottom,.14,'#805b45',0,0,0,p.wood,true,true);
      p.part('ball',q.x,q.y+.96,q.z,.10,.135,.10,'#646e5f',0,0,0,p.solid,true,true);
    }
  }
  dressGoshoStream(p,groundAt);
  return {group,clock};
}
