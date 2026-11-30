import { onSaimochiServingPad } from './saimochi-pilgrimage.js';
import * as THREE from './vendor/three.module.min.js';
import { ISE_RENEWAL, onIseRenewalPlot } from './ise-landscape.js';
import { ISE_COURT, ISE_HALLS, ISE_SHRINE } from './ise-shrine-layout.js';
import { prunePlantBatch } from './homestead-groundcover.js';
import { BOUND, wrapDelta } from './terrain.js';
import { HERB_ATLAS_SIDE } from './meadow-herbs.js';
import { MEADOW_TILE, MEADOW_TILES, meadowExclusions, meadowTileKey, visitMeadowTile } from './meadow-layout.js';
import { ISE_SWARD_PATCHES, iseSwardDetail, visitIseSwardPatch } from './ise-sward-layout.js';

function leafFans(rows=3) {
  const points=[],uv=[],indices=[],normal=[];
  // Two bowed strips give the plant depth even when the camera looks down.
  // Nearby blades have a bending joint. Distant pairs use four triangles.
  for (let k=0;k<2;k++) {
    const a=k*Math.PI*.47, c=Math.cos(a),s=Math.sin(a), base=points.length/3;
    for (let row=0;row<rows;row++) for (let col=0;col<2;col++) {
      const v=row/(rows-1), x=col-.5, depth=(k ? -.17 : .21)*v*v;
      points.push(x*c-depth*s,v,x*s+depth*c);normal.push(0,1,0);uv.push(col,v);
    }
    for(let row=0;row<rows-1;row++){
      const n=base+row*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setIndex(indices);
  return g;
}

function renewalCover(x,z) {
  if(!onIseRenewalPlot(x,z,.65))return 1;
  const dx=x-ISE_RENEWAL.x,dz=z-ISE_RENEWAL.z;
  const c=Math.cos(ISE_SHRINE.yaw),s=Math.sin(ISE_SHRINE.yaw);
  const u=dx*c-dz*s,v=dx*s+dz*c;
  function stoneRow(u,v,width,depth){
    const w=width/2,d=depth/2,a=Math.abs(u),b=Math.abs(v);
    return a<w+.65 && b<d+.65 && (a>w-.92 || b>d-.92);
  }
  if(stoneRow(u,v,ISE_COURT.width,ISE_COURT.depth) ||
    ISE_HALLS.some(h=>stoneRow(u-h.x,v-h.z+ISE_COURT.z,h.width+1,h.depth+1.54)))return 0;
  // Keep occasional low tufts on the bare earth between the stone rows.
  return Math.sin(x*13.17+z*47.3)>.32 ? .34 : 0;
}

function meadowMaterial(atlas,time,traveller,band) {
  const material=new THREE.MeshLambertMaterial({map:atlas,alphaTest:.26,side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{meadowTime:time,meadowTraveller:traveller,meadowBand:band});
    shader.vertexShader='attribute vec3 planting; attribute vec4 habit; attribute vec2 tint; uniform float meadowTime; uniform vec2 meadowTraveller; uniform vec4 meadowBand; varying vec3 vHerbTint;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      float plate=habit.w;
      const float side=${HERB_ATLAS_SIDE.toFixed(1)};
      vMapUv=(vec2(mod(plate,side),side-1.-floor(plate/side))+uv)/side;
      vec2 plot=modelMatrix[3].xz+planting.xz;
      float reach=length(plot-cameraPosition.xz);
      float lod=smoothstep(meadowBand.x,meadowBand.y,reach)*(1.-smoothstep(meadowBand.z,meadowBand.w,reach));
      float age=tint.y;
      vHerbTint=mix(vec3(.93,1.,.9),vec3(1.35,1.07,.75),min(age*2.,1.));
      vHerbTint=mix(vHerbTint,vec3(1.40,1.41,1.40),smoothstep(.48,.96,age));
      vHerbTint*=mix(.68,1.06,uv.y)*tint.x;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      float sn=sin(habit.z),cs=cos(habit.z);
      vec2 fan=vec2(cs*position.x-sn*position.z,sn*position.x+cs*position.z);
      vec2 delta=plot-meadowTraveller;float trample=1.-smoothstep(.12,1.05,length(delta));
      float tip=uv.y*uv.y;
      vec2 wind=vec2(sin(dot(plot,vec2(.21,.14))+meadowTime*1.58),cos(plot.y*.23+meadowTime*1.13));
      vec2 offset=fan*habit.x+tip*habit.y*(vec2(.09,.035)*wind+trample*.31*delta/max(.12,length(delta)));
      transformed=planting+lod*vec3(offset.x,position.y*habit.y*(1.-.36*trample),offset.y);`);
    shader.fragmentShader='varying vec3 vHerbTint;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb *= vHerbTint;')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));');
  };
  return material;
}

function plantMesh(shape,material,positions,habits,tints,low,high,span,name){
  const g=new THREE.InstancedBufferGeometry();
  // Each patch owns its attributes so retiring it also releases the GPU buffers.
  g.setIndex(shape.index.clone());
  for(const [key,attr] of Object.entries(shape.attributes))g.setAttribute(key,attr.clone());
  g.setAttribute('planting',new THREE.InstancedBufferAttribute(new Float32Array(positions),3));
  g.setAttribute('habit',new THREE.InstancedBufferAttribute(new Float32Array(habits),4));
  g.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array(tints),2));
  g.instanceCount=positions.length/3;
  g.boundingBox=new THREE.Box3(new THREE.Vector3(-1,low,-1),new THREE.Vector3(span+1,high,span+1));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(g,material);
  mesh.name=name;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  return mesh;
}

export function createMeadow(scene,objects,coarse,residents,quality=()=>undefined) {
  const clearings=meadowExclusions(objects,residents),shape=leafFans(),swardShape=leafFans(2),cache=new Map();
  const time={value:0},traveller={value:new THREE.Vector2()},range=coarse?42:54;
  const atlas=new THREE.TextureLoader().load(new URL('./assets/world/meadow-herbs.webp?v=2',import.meta.url).href);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
  const material=meadowMaterial(atlas,time,traveller,{value:new THREE.Vector4(-2,-1,range-15,range)});
  const swardBand={value:new THREE.Vector4(range-13,range+7,0,1)};
  const swardMaterial=meadowMaterial(atlas,time,traveller,swardBand);
  const swards=ISE_SWARD_PATCHES.map(patch=>({patch,mesh:undefined}));
  const isCleared=(x,z,leafReach)=>onSaimochiServingPad(x,z,leafReach) ||
    clearings.get(meadowTileKey(x,z))?.some(f=>f(x,z));
  let swardQueue=[],swardQuality=null,swardDetail=iseSwardDetail(quality(),coarse);
  function placeSward(mesh,x,z){
    mesh.position.set(x,0,z);mesh.updateMatrix();
  }
  function prepareSwards(x,z){
    swardQueue=[];
    for(const sward of swards){
      const {patch,mesh}=sward,radius=patch.size*.71;
      const dx=wrapDelta(patch.x+patch.size*.5-x),dz=wrapDelta(patch.z+patch.size*.5-z);
      const distance=dx*dx+dz*dz,visible=distance<(swardDetail.reach+radius+6)**2;
      if(mesh){
        mesh.visible=visible;
        if(visible){
          placeSward(mesh,x+dx-patch.size*.5,z+dz-patch.size*.5);
          mesh.geometry.instanceCount=Math.ceil(mesh.userData.rootCount*swardDetail.density);
        }
      }else if(mesh!==null && visible){
        swardQueue.push({sward,distance});
      }
    }
    swardQueue.sort((a,b)=>b.distance-a.distance);
  }
  function makeSward(patch,x,z){
    const plots=[],positions=[],habits=[],tints=[];
    let low=Infinity,high=-Infinity;
    visitIseSwardPatch(patch,isCleared,(...plot)=>plots.push(plot));
    if(!plots.length)return null;
    // Every quality keeps an evenly spread prefix of the same root positions.
    plots.sort((a,b)=>a[9]-b[9]);
    for(const [px,y,pz,w,h,angle,plate,shade,hue] of plots){
      positions.push(px-patch.x,y,pz-patch.z);habits.push(w,h,angle,plate);tints.push(shade,hue);
      low=Math.min(low,y);high=Math.max(high,y+h);
    }
    const mesh=plantMesh(swardShape,swardMaterial,positions,habits,tints,low,high,patch.size,'常若の餅宮の下草');
    mesh.userData.rootCount=mesh.geometry.instanceCount;
    mesh.geometry.instanceCount=Math.ceil(mesh.userData.rootCount*swardDetail.density);
    placeSward(mesh,x+wrapDelta(patch.x-x),z+wrapDelta(patch.z-z));
    trimTile(mesh,patch.size);scene.add(mesh);
    return mesh;
  }
  const empty=[];
  let clipped=empty;
  function trimTile(m,span=MEADOW_TILE) {
    const x0=wrapDelta(m.position.x),z0=wrapDelta(m.position.z);
    const near=clipped.filter(p=>Math.abs(p.x-x0-span/2)<span/2+4 &&
      Math.abs(p.z-z0-span/2)<span/2+4);
    if(!near.length && !m.userData.pruned?.size)return;
    prunePlantBatch(m.geometry.attributes.planting,0,x0,z0,m.userData.pruned??=new Map(),near,.42);
  }
  function makeTile(i,j) {
    const canonical=v=>((v%MEADOW_TILES)+MEADOW_TILES)%MEADOW_TILES;
    const ci=canonical(i),cj=canonical(j),x0=ci*MEADOW_TILE-BOUND,z0=cj*MEADOW_TILE-BOUND;
    const positions=[],habits=[],tints=[];let low=Infinity,high=-Infinity;
    visitMeadowTile(ci,cj,clearings,(x,y,z,w,h,angle,plate,shade,hue)=>{
      const cover=renewalCover(x,z);
      if(!cover || onSaimochiServingPad(x,z,w*.5+.15*h))return;
      positions.push(x-x0,y,z-z0);habits.push(w*cover,h*cover,angle,plate);tints.push(shade,hue);
      low=Math.min(low,y);high=Math.max(high,y+h*cover);
    });
    if(!positions.length)return null;
    const m=plantMesh(shape,material,positions,habits,tints,low,high,MEADOW_TILE,'道端の草花');
    m.position.set(i*MEADOW_TILE-BOUND,0,j*MEADOW_TILE-BOUND);m.updateMatrix();
    trimTile(m);scene.add(m);return m;
  }
  let oldX=Infinity,oldZ=Infinity,pending=[];
  return (now,p,camera)=>{
    time.value=now;traveller.value.set(p.x,p.z);
    const plots=scene.userData.homesteadPlots || empty;
    if(plots!==clipped){
      clipped=plots;
      for(const m of cache.values())if(m)trimTile(m);
      for(const {mesh,patch} of swards)if(mesh)trimTile(mesh,patch.size);
    }
    const x=camera.position.x,z=camera.position.z;
    const moved=Math.abs(x-oldX)>4 || Math.abs(z-oldZ)>4;
    const currentQuality=quality(),qualityChanged=swardQuality!==currentQuality;
    if(qualityChanged){
      swardQuality=currentQuality;swardDetail=iseSwardDetail(currentQuality,coarse);
      swardBand.value.z=swardDetail.reach-64;swardBand.value.w=swardDetail.reach;
    }
    if(moved || qualityChanged)prepareSwards(x,z);
    if(moved){
      oldX=x;oldZ=z;
      const kept=new Set(),wanted=[];
      const limit=range+MEADOW_TILE*.72;
      for(let i=Math.floor((x+BOUND-limit)/MEADOW_TILE);i<=Math.floor((x+BOUND+limit)/MEADOW_TILE);i++)
        for(let j=Math.floor((z+BOUND-limit)/MEADOW_TILE);j<=Math.floor((z+BOUND+limit)/MEADOW_TILE);j++){
          const d=(x+BOUND-(i+.5)*MEADOW_TILE)**2+(z+BOUND-(j+.5)*MEADOW_TILE)**2;
          if(d>limit**2)continue;
          const key=i+','+j;kept.add(key);
          if(!cache.has(key))wanted.push({i,j,key,d});
        }
      for(const [key,m] of cache)if(!kept.has(key)){
        if(m){scene.remove(m);m.geometry.dispose();} cache.delete(key);
      }
      pending=wanted.sort((a,b)=>b.d-a.d);
    }
    const start=performance.now();
    while(pending.length) {
      const t=pending.pop();cache.set(t.key,makeTile(t.i,t.j));
      if(performance.now()-start>2.5)break;
    }
    if(swardQueue.length && performance.now()-start<2.5){
      const {sward}=swardQueue.pop();
      sward.mesh=makeSward(sward.patch,x,z);
    }
  };
}
