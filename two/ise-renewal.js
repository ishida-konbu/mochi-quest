import * as THREE from './vendor/three.module.min.js';
import { createGravelSurface } from './ise-gravel.js';
import { ISE_RENEWAL } from './ise-landscape.js';
import { ISE_COURT, ISE_HALLS, ISE_SHRINE } from './ise-shrine-layout.js';
import { sculpture } from './pilgrimage-pigment.js';

const palette=['#aba797','#adafa4','#b7b6a5','#b9b1a0','#a6a698','#c3bdae'];

export function createIseRenewal(groundAt) {
  const group=new THREE.Group(), {x,z}=ISE_RENEWAL;
  const y=groundAt(x,z);
  group.position.set(x,y,z);
  group.rotation.y=ISE_SHRINE.yaw;
  group.name='式年遷宮の旧宮地';

  const {width,depth,z:centre}=ISE_COURT;
  const c=Math.cos(ISE_SHRINE.yaw), s=Math.sin(ISE_SHRINE.yaw);
  const floor=(u,v)=>groundAt(x+u*c+v*s,z-u*s+v*c)-y;
  const gravel=createGravelSurface(32,42,(row,col)=>{
    const u=(col-.5)*width,v=(row/31-.5)*depth;
    return [u,floor(u,v)+.038,v,1];
  },{color:'#d7d1bf'});
  gravel.name='旧宮地の敷石';
  group.add(gravel);

  const stones=sculpture(), pebble=new THREE.IcosahedronGeometry(1,1);
  const vertices=pebble.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
    const a=vertices.getX(i),b=vertices.getY(i),c=vertices.getZ(i);
    const bulge=1+.075*Math.sin(a*5.1+b*6.1+c*3.9);
    vertices.setXYZ(i,a*bulge,Math.min(.79,b)*bulge,c*bulge);
  }
  pebble.computeVertexNormals();
  let ordinal=0;
  function put(u,v,size,cross=0) {
    const i=ordinal++;
    const sx=size*(.48+.055*Math.sin(i*2.43)),sz=size*(.44+.052*Math.cos(i*1.87));
    const h=size*(.22+.024*Math.cos(i*2.62));
    stones.add(pebble,palette[i%palette.length],u,floor(u,v)+.068,v,
      sx,h,sz,.09*Math.cos(i*.91),cross+.22*Math.sin(i*1.71),.09*Math.sin(i*.64));
  }
  function line(u0,v0,u1,v1,spacing,size) {
    const count=Math.max(1,Math.round(Math.hypot(u1-u0,v1-v0)/spacing));
    for(let i=0;i<=count;i++){
      const t=i/count;
      put(u0+(u1-u0)*t,v0+(v1-v0)*t,size,Math.atan2(v1-v0,u1-u0));
    }
  }
  function outline(u,v,w,d,spacing,size) {
    const left=u-w/2+size*.53,right=u+w/2-size*.53;
    const back=v-d/2+size*.49,front=v+d/2-size*.49;
    for(const edge of [back,front])line(left,edge,right,edge,spacing,size);
    for(const edge of [left,right])line(edge,back+spacing,edge,front-spacing,spacing,size);
  }

  // The outer stones trace the exact dimensions of the present court. The
  // quieter rows mark the old veranda and the two former side buildings.
  outline(0,0,width,depth,.92,.72);
  for(const hall of ISE_HALLS) {
    const v=hall.z-centre, size=hall.ridgeLogs===10?.61:.47;
    outline(hall.x,v,hall.width+1,hall.depth+1.54,.8,size);
    for(const along of [-1,1]) for(const across of [-.43,0,.43])
      put(hall.x+hall.width*across,v+along*hall.depth*.39,size*.96);
  }

  const mesh=new THREE.Mesh(stones.finish(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94}));
  mesh.name='社殿の輪郭に並ぶ玉石';
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  return group;
}
