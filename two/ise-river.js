import * as THREE from './vendor/three.module.min.js';
import { clearWaterPigment } from './clear-water-pigment.js';
import { createIseBridge } from './ise-bridge.js';
import { createIseBridgeTorii } from './ise-shrine.js';
import { ISE_NAME, ISE_RIVER, iseRiverHalfWidth, iseRiverLevel, iseRiverX } from './ise-landscape.js';

function waterRibbon(clock) {
  const vertices=[],uv=[],indices=[];
  const rows=212, lanes=8;
  for(let j=0;j<=rows;j++){
    const z=ISE_RIVER.head+.3+(ISE_RIVER.mouth-ISE_RIVER.head-.3)*j/rows;
    const x=iseRiverX(z),y=iseRiverLevel(z),width=iseRiverHalfWidth(z);
    for(let i=0;i<=lanes;i++){
      vertices.push(x+(i*2/lanes-1)*width,y+.017,z);
      uv.push(i/lanes,z-ISE_RIVER.head);
      if(j<rows && i<lanes){
        const a=j*(lanes+1)+i,b=a+lanes+1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const water=new THREE.Mesh(g,clearWaterPigment(clock));
  water.name=ISE_NAME+'の清流';water.renderOrder=4;
  return water;
}

export function createIseRiver(groundAt) {
  const group=new THREE.Group(),clock={value:0};
  group.add(waterRibbon(clock),createIseBridgeTorii(groundAt),createIseBridge(groundAt));

  // The original scattered river stones remain visible through the blue-green surface.
  const stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial(),550);
  const pebble=new THREE.Object3D(),tint=new THREE.Color();
  let state=0x49534547;
  const random=()=>{
    state=(1664525*state+1013904223)>>>0;
    return state/0x100000000;
  };
  for(let i=0;i<stones.count;i++){
    const v=532+random()*225,u=iseRiverX(v)+(random()-.5)*2.45*iseRiverHalfWidth(v);
    const size=.11+random()**2*.59;
    pebble.position.set(u,groundAt(u,v)+.025,v);
    pebble.rotation.y=random()*Math.PI;
    pebble.scale.set(size,.38*size,.75*size);pebble.updateMatrix();
    stones.setMatrixAt(i,pebble.matrix);
    stones.setColorAt(i,tint.set(['#ada380','#8f9480','#b2aea0','#797b6d','#a98e73'][i%5]));
  }
  stones.receiveShadow=true;group.add(stones);
  return {group,clock};
}
