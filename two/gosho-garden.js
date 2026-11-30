import {planarReflection} from './planar-reflection.js';
import * as T from './vendor/three.module.min.js';
import { GARDEN_PINES,GOSHO_BRIDGE,GOSHO_POND,GOSHO_WALKS,gardenBridgePoint,goshoShorePoint } from './gosho-garden-layout.js';

const {atan2,cos,sin,PI}=Math;
const vec=(x,y,z)=>new T.Vector3(x,y,z);

function ribbon(points,width,groundAt){
  const positions=[],uv=[],indices=[];
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>vec(x,0,z)),false,'centripetal');
  const length=curve.getLength(),n=Math.ceil(length/.65);
  for(let i=0;i<=n;i++){
    const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n);
    for(let j=0;j<=6;j++){
      const w=(j/6-.5)*width,x=p.x+t.z*w,z=p.z-t.x*w;
      positions.push(x,groundAt(x,z)+.038,z);uv.push(w*.87,i/n*length*.87);
      if(i<n && j<6){const a=i*7+j;indices.push(a,a+7,a+1,a+1,a+7,a+8);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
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
function pondSurface(clock,mirror){
  const q=GOSHO_POND,pos=[q.x,q.level,q.z],idx=[];
  for(let i=0;i<144;i++){
    const v=goshoShorePoint(i*PI/72,1.045);
    pos.push(v.x,q.level,v.z);idx.push(0,1+(i+1)%144,1+i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.MeshPhongMaterial({color:'#588478',shininess:74,specular:'#a8c5ae',transparent:true,opacity:.71,depthWrite:false,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    s.uniforms.pondTime=clock;s.uniforms.pondImage=mirror.texture;s.uniforms.pondView=mirror.projection;
    s.uniforms.pondVisible=mirror.visible;
    s.vertexShader='varying vec2 gardenUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngardenUv=position.xz;');
    s.fragmentShader='varying vec2 gardenUv;uniform float pondTime,pondVisible;uniform mat4 pondView;uniform sampler2D pondImage;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 p=gardenUv, c=p-vec2(91.4,-832.5);
      float a=sin(p.x*2.8+p.y*3.7+pondTime*1.55+.8*sin(p.y*.82-pondTime*.45));
      float b=sin(p.y*5.2-p.x*.54-pondTime*1.32);
      float r=sin(length(c)*13.-pondTime*3.6)*exp(-.66*length(c));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.035*a+.058*r,0.,.026*b));
      float angle=1.-max(0.,dot(normal,normalize(vViewPosition)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.58,.50),.51*angle+.045*(a+b));
      diffuseColor.a=.50+.40*angle;
    `).replace('#include <opaque_fragment>',`
      if(pondVisible>.5){
        vec4 projected=pondView*vec4(gardenUv.x,${GOSHO_POND.level},gardenUv.y,1.);
        vec2 screen=projected.xy/projected.w*.5+.5+vec2(a*.0017,b*.0014);
        if(all(greaterThan(screen,vec2(0.))) && all(lessThan(screen,vec2(1.)))){
          vec4 image=texture2D(pondImage,screen);
          float sheen=(.30+.58*angle)*image.a;
          outgoingLight=mix(outgoingLight,image.rgb,sheen);
          diffuseColor.a+=sheen*(1.-diffuseColor.a);
        }
      }
      #include <opaque_fragment>
    `);
  };
  const mesh=new T.Mesh(g,m);mesh.renderOrder=4;mesh.receiveShadow=true;mesh.name='御池・入江と中島';return mesh;
}

export function createGoshoGarden(p,art,groundAt){
  const group=new T.Group(),clock={value:0};
  const mirror=planarReflection(4,384,256);mirror.visible={value:0};
  const sphere=new T.Sphere(vec(GOSHO_POND.x,GOSHO_POND.level,GOSHO_POND.z),21);
  const frustum=new T.Frustum(),vp=new T.Matrix4(),lastCamera=new T.Vector3(Infinity,0,0);
  let lastCapture=-Infinity,lit=false;
  group.name='御所の池庭';group.add(pondSurface(clock,mirror));
  const surface=new T.MeshLambertMaterial({map:art.trail,color:'#d1c3a7',side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  for(const walk of GOSHO_WALKS){
    const mesh=new T.Mesh(ribbon(walk.points,walk.w,groundAt),surface);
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
  function reflect(renderer,scene,camera,time,detail){
    mirror.visible.value=0;
    if(!detail || !group.visible || camera.position.y<=GOSHO_POND.level+.05 ||
      camera.position.distanceToSquared(sphere.center)>95**2)return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(!frustum.intersectsSphere(sphere))return;
    if(!lit){scene.traverse(o=>{if(o.isLight)o.layers.enable(4);});lit=true;}
    if(time<lastCapture || time-lastCapture>.12 || camera.position.distanceToSquared(lastCamera)>.75){
      mirror.draw(renderer,scene,camera,GOSHO_POND.level);
      lastCapture=time;lastCamera.copy(camera.position);
    }
    mirror.visible.value=1;
  }
  return {group,clock,reflect};
}
