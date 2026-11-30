import * as T from './vendor/three.module.min.js';
import { forestGeometry,forestMaterial,forestTexture } from './forest-mesh.js';
import { HERB_ATLAS_SIDE,HERB_FORMS } from './meadow-herbs.js';
import { GOSHO_FALLS_WALK,GOSHO_GARDEN_TREES } from './gosho-planting-layout.js';
import { GOSHO_WALKS,distanceToWalk,pondRadius } from './gosho-garden-layout.js';
import { nearGoshoStream } from './gosho-stream-layout.js';

const {cos,sin,PI}=Math;
const treesNear=(x,z)=>GOSHO_GARDEN_TREES.some(q=>Math.hypot(q.x-x,q.z-z)<.38);
const besideWalk=(x,z,pad)=>GOSHO_WALKS.some(w=>distanceToWalk(x,z,w)<w.w/2+pad);

function specimenTrees(p,groundAt){
  const atlas=new T.TextureLoader().load(forestTexture('forest-sprays'));
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const finish=forestMaterial(atlas);
  for(const q of GOSHO_GARDEN_TREES){
    const name='gosho-tree-'+q.form;
    if(!p.shapes[name]){
      const mesh=forestGeometry(q.form);
      if(q.kind==='maple' && q.form%4===0){
        // Keep the original palmate leaf shapes and branching. In the shadier
        // groves the leaf canopy runs from cold green to sunlit yellow-green.
        const uv=mesh.attributes.uv,color=mesh.attributes.color;
        const shade=new T.Color('#4a7843'),sun=new T.Color('#afd281'),c=new T.Color();
        for(let i=0;i<uv.count;i++){
          if(uv.getX(i)>.75 && uv.getY(i)<.25)continue;
          const t=Math.min(1,color.getX(i)*1.45);
          c.copy(shade).lerp(sun,t);color.setXYZ(i,c.r,c.g,c.b);
        }
      }
      mesh.userData.range=270;p.shapes[name]=mesh;
    }
    p.part(name,q.x,groundAt(q.x,q.z),q.z,q.h,q.h,q.h,'#ffffff',q.yaw,0,0,finish,true,64);
  }
}

const plantBeds=[
  // Species indices in the game's botanical atlas, with shaded ferns and
  // dwarf bamboo on the hill, coarse sedges and arrowhead at the water.
  [45,-836,5.1,6.7,[4,12,13]],[45.5,-846.2,3.7,4.7,[4,12,13]],
  [46.7,-855.3,4.2,4.4,[4,13,5]],[53,-856.0,3.3,2.5,[13,4,12]],
  [56.6,-845.7,3.8,2.6,[4,5,13]],[61.8,-851.9,3.0,4.1,[12,4,13]],
  [44,-868.2,4.1,3.0,[4,12,13]],[53.7,-866.2,4.2,2.2,[4,5,1]],
  [59.5,-861.3,6,2.5,[4,13,1]],[65.6,-858.7,2.5,2.4,[4,13,12]],
  [61.5,-826.3,3.1,2.05,[1,14,5]],[68,-820.3,4.0,1.8,[1,14,4]],
  [87.3,-823,3.6,1.4,[1,14,4]],[91.5,-835.2,3.4,2.4,[14,1,5]],
  [99.5,-820.0,4.3,2.6,[4,1,15]],[109.3,-817.0,5.7,2.7,[12,4,15]],
  [83,-814.7,8.0,1.8,[4,1,15]],[58.5,-816,4.6,1.7,[4,12,5]],
  [122.1,-834.7,3.5,7.6,[4,12,15]],[122,-821.9,3.1,3.8,[12,4,15]],
  [120.4,-874.2,4.4,6.3,[12,4,13]],[55.3,-873.3,7.1,4.8,[4,13,12]],
];

function borderPlants(p,groundAt,random){
  const atlas=new T.TextureLoader().load(new URL('./assets/world/meadow-herbs.webp?v=2',import.meta.url).href);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const mat=new T.MeshLambertMaterial({map:atlas,alphaTest:.34,side:T.DoubleSide});
  const shape=plate=>{
    const name='gosho-herb-'+plate;
    if(p.shapes[name])return name;
    const g=new T.PlaneGeometry(1,1,1,2);
    g.translate(0,.49,0);
    const uv=g.attributes.uv,pos=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      pos.setZ(i,.18*v*v+.08*(1-Math.abs(u-.5)*2));
      n.setXYZ(i,0,1,0);
      uv.setXY(i,((plate%HERB_ATLAS_SIDE)+.017+u*.966)/HERB_ATLAS_SIDE,
        (HERB_ATLAS_SIDE-1-Math.floor(plate/HERB_ATLAS_SIDE)+.017+v*.966)/HERB_ATLAS_SIDE);
    }
    g.userData.range=85;p.shapes[name]=g;return name;
  };
  for(const [cx,cz,rx,rz,species] of plantBeds){
    const total=Math.round(rx*rz*3.20);
    for(let i=0;i<total;i++){
      const angle=random()*2*PI,r=Math.sqrt(random()),x=cx+rx*r*cos(angle),z=cz+rz*r*sin(angle);
      if(besideWalk(x,z,.22) || nearGoshoStream(x,z,.16) || pondRadius(x,z)<1.005 || treesNear(x,z))continue;
      const kind=species[Math.floor(random()*species.length)],form=Math.floor(random()*HERB_FORMS);
      const y=groundAt(x,z)-.028,leaf=shape(kind*HERB_FORMS+form),yaw=random()*PI;
      const h=(.28+.51*random())*(kind===12?1.26:1),w=h*(kind===4||kind===5?1.55:1.17);
      for(const a of [yaw,yaw+1.54])p.part(leaf,x,y,z,w,h,1,'#e1efd0',a,0,.065*sin(a),mat,false,48);
    }
  }
}

// Broken edges and individual granite faces follow the grade across the
// whole stone. A projecting edge remains only a few centimetres above soil.
function lookoutPaving(group,art,groundAt,random){
  const route=new T.CatmullRomCurve3(GOSHO_FALLS_WALK.points.map(([x,z])=>new T.Vector3(x,0,z)));
  const length=route.getLength(),slabs=Math.ceil(length/.67),xyz=[],uv=[],colors=[],index=[];
  const tones=['#9c9e8f','#979789','#aba997','#898f80','#a6a394'];
  const tint=new T.Color();
  const vertex=(x,z,lift)=>{
    xyz.push(x,groundAt(x,z)+lift,z);uv.push(x*.76,z*.76);colors.push(tint.r,tint.g,tint.b);
  };
  for(let i=0;i<slabs;i++){
    const t=(i+.5)/slabs,c=route.getPointAt(t),d=route.getTangentAt(t),cut=random()*.26-.13;
    const widths=i%4===0?[[-.54,.54]]:[[-.54,cut-.027],[cut+.027,.54]];
    for(const [lo,hi] of widths){
      const w=(hi-lo)*.49,h=length/slabs*.45,u=(hi+lo)*.5,bevel=.055+.048*random();
      const x=c.x+d.z*u,z=c.z-d.x*u;
      const ring=[[-w,-h+bevel],[-w+bevel,-h],[w-bevel,-h],[w,-h+bevel],
        [w,h-bevel],[w-bevel,h],[-w+bevel,h],[-w,h-bevel]];
      const first=xyz.length/3;tint.set(tones[Math.floor(random()*tones.length)]);vertex(x,z,.079);
      for(let j=0;j<ring.length;j++){
        const [a,b]=ring[j];
        vertex(x+d.z*a+d.x*b,z-d.x*a+d.z*b,.060+.009*random());
        index.push(first,first+1+(j+1)%8,first+1+j);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:art.rock,vertexColors:true,side:T.DoubleSide}));
  mesh.name='滝見の延段';mesh.receiveShadow=true;group.add(mesh);
}

export function dressGoshoPlantings(p,group,art,groundAt,random){
  lookoutPaving(group,art,groundAt,random);
  specimenTrees(p,groundAt);
  borderPlants(p,groundAt,random);
}
