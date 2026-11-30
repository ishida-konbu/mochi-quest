import * as THREE from './vendor/three.module.min.js';
import { WORLD_BOUND, TERRAIN_TILES, TERRAIN_SUBDIVISIONS } from './geography.js';
import { createGravelSurface } from './ise-gravel.js';
import { sculpture } from './pilgrimage-pigment.js';
import { ISE_BRIDGE, ISE_DECK, ISE_NAME, ISE_RIVER, iseRiverHalfWidth, iseRiverLevel, iseRiverX } from './ise-landscape.js';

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
  const m=new THREE.MeshPhongMaterial({color:'#80b7ad',side:THREE.DoubleSide,
    shininess:82,specular:'#a4c9bd',transparent:true,depthWrite:false});
  m.onBeforeCompile=shader=>{
    shader.uniforms.iseFlow=clock;
    shader.vertexShader='varying vec2 streamUv;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nstreamUv=uv;');
    shader.fragmentShader='varying vec2 streamUv; uniform float iseFlow;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float u=streamUv.x, z=streamUv.y;
        float wave=sin(z*2.3-iseFlow*2.8+sin(u*25.+z*.19)*.73);
        float crossing=sin(z*1.32-iseFlow*1.39-u*19.);
        float glint=smoothstep(.77,.995,wave*crossing);
        float edge=smoothstep(.34,.50,abs(u-.5));
        float shallow=1.-smoothstep(218.,253.,z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.84,.75),.43*glint+.16*edge);
        diffuseColor.a=(.28+.23*glint-.06*edge)*shallow;
      `);
  };
  const water=new THREE.Mesh(g,m);
  water.name=ISE_NAME+'の清流';water.renderOrder=4;
  return water;
}

export function createIseRiver(groundAt,washedStones) {
  const group=new THREE.Group(),clock={value:0};
  // Follow exactly the same triangles as the surveyed river bed so the wash
  // cannot lift above the bank on a sharp bend or cut through its shallow bars.
  const step=2*WORLD_BOUND/(TERRAIN_TILES*TERRAIN_SUBDIVISIONS);
  const startX=425, startZ=Math.floor(ISE_RIVER.head/step)*step;
  const columns=Math.ceil((522-startX)/step);
  const rows=1+Math.ceil((ISE_RIVER.mouth-startZ)/step);
  const bed=createGravelSurface(rows,columns,(i,t)=>{
    const u=startX+t*columns*step,v=startZ+i*step;
    const shore=iseRiverHalfWidth(v)+4.3+.47*Math.sin(v*.21)+.23*Math.cos(v*.59);
    const across=Math.abs(u-iseRiverX(v))/shore;
    const edge=1-THREE.MathUtils.smoothstep(across,.67,1);
    const lower=THREE.MathUtils.smoothstep(v,ISE_RIVER.head,ISE_RIVER.head+13);
    const upper=1-THREE.MathUtils.smoothstep(v,ISE_RIVER.mouth-18,ISE_RIVER.mouth);
    return [u,groundAt(u,v)+.035,v,edge*lower*upper];
  },{color:'#cec4ac',wash:washedStones});
  bed.name='清流の玉砂利';
  group.add(bed,waterRibbon(clock));
  const bridge=sculpture();
  const {x,z,width,length}=ISE_BRIDGE,deck=ISE_DECK;
  const cedar=['#97714c','#a88155','#987851','#b28d60','#92704e'];
  for(let i=0;i<52;i++)
    bridge.box(cedar[i%cedar.length],x+length*((i+.5)/52-.5),deck-.12,z,length/52-.018,.24,width);
  for(const side of [-1,1]){
    const bank=z+side*(width/2-.13);
    bridge.box('#816045',x,deck-.32,bank,length,.36,.22);
    bridge.box('#764f33',x,deck+1.02,bank,length+.3,.14,.21);
    bridge.box('#a98055',x,deck+.53,bank,length,.103,.12);
    for(let i=0;i<9;i++){
      const u=x+(i-4)*length/8;
      bridge.box('#9d7754',u,deck+.47,bank,.16,1.16,.16);
      bridge.box('#6d523c',u,deck+1.11,bank,.23,.08,.23);
    }
    for(const offset of [-7.1,-2.36,2.36,7.1]){
      const u=x+offset,bottom=groundAt(u,bank)-.20;
      bridge.box('#7c654d',u,(deck+bottom)/2,bank,.31,deck-bottom,.31);
    }
  }
  for(const side of [-1,1]) {
    bridge.box('#aaa99a',x+side*(length/2-.24),deck-.58,z,.76,1.15,width+.28);
  }
  const crossing=new THREE.Mesh(bridge.finish(),new THREE.MeshLambertMaterial({vertexColors:true}));
  crossing.name=ISE_NAME+'の木橋';crossing.castShadow=crossing.receiveShadow=true;group.add(crossing);

  // Soft rounded gravel stays visible through the blue-green surface.
  const stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial(),1170);
  stones.name='川床と岸の玉石';
  const pebble=new THREE.Object3D(),tint=new THREE.Color();
  let state=0x49534547;
  const random=()=>{
    state=(1664525*state+1013904223)>>>0;
    return state/0x100000000;
  };
  for(let i=0;i<stones.count;i++){
    const v=532+random()*225;
    const u=iseRiverX(v)+(random()-.5)*(2*iseRiverHalfWidth(v)+6.5);
    const size=.038+random()**2*(i%8===0?.34:.15);
    pebble.position.set(u,groundAt(u,v)+.047,v);
    pebble.rotation.y=random()*Math.PI;
    pebble.scale.set(size,.38*size,.75*size);pebble.updateMatrix();
    stones.setMatrixAt(i,pebble.matrix);
    stones.setColorAt(i,tint.set(['#c7c0ab','#9b9f91','#d9d2bd','#929283','#b5aa96'][i%5]));
  }
  stones.receiveShadow=true;group.add(stones);
  return {group,clock};
}
