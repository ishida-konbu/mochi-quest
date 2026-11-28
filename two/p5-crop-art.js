import * as T from './vendor/three.module.min.js';
import {CropSurface,cropPlantGeometry} from './p5-crop-mesh.js';
import {CROPS} from './p5-farming.js';
import {terrainContactHeight} from './terrain.js';

function relief(size,height,roughness) {
  const data=new Uint8Array(size*size*4),surface=new Uint8Array(data.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const sample=(u,v)=>height((u+size)%size/size,(v+size)%size/size);
    const dx=(sample(x+1,y)-sample(x-1,y))*.52,dy=(sample(x,y+1)-sample(x,y-1))*.52;
    const length=Math.hypot(dx,dy,1),offset=4*(x+y*size);
    data.set([128-127*dx/length,128-127*dy/length,128+127/length,255],offset);
    const h=sample(x,y),r=Math.round(255*Math.max(.27,Math.min(1,roughness+h*.065)));
    surface.set([255,r,0,255],offset);
  }
  return [data,surface].map(bytes=>{
    const t=new T.DataTexture(bytes,size,size);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
  });
}
const tau=Math.PI*2;
const [leafNormal,leafRoughness]=relief(64,(u,v)=>.28*Math.sin(tau*(11*u+Math.sin(tau*v)*.23))+
  .65*Math.exp(-100*Math.abs(u-.5)),.82);
const [loamNormal,loamRoughness]=relief(64,(u,v)=>.6*Math.sin(tau*(5*u+3*v))*
  Math.sin(tau*(7*v-u))+.48*Math.cos(tau*13*u)*Math.sin(tau*(11*v+u)),.92);
const plantMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,
  normalMap:leafNormal,roughnessMap:leafRoughness});
const soil=new T.MeshStandardMaterial({vertexColors:true,roughness:1,normalMap:loamNormal,roughnessMap:loamRoughness});
const wetLoam=soil.clone();wetLoam.roughness=.55;
const paddyWater=new T.MeshStandardMaterial({color:'#86998a',transparent:true,opacity:.55,roughness:.26,depthWrite:false});
const geometryCache=new Map();
function plantedBed(plot,paddy,wet) {
  const surface=new CropSurface();
  // The perimeter falls back into the underlying terrain; each furrow follows its local height.
  surface.patch(48,14,(u,v)=>{
    const x=(u-.5)*2.40,z=(v-.5)*2.40,edge=Math.min(u,1-u,v,1-v);
    const fade=Math.min(1,Math.max(0,edge*26)),wave=(1+Math.cos(tau*((x+.95)/.38+.018*Math.sin(v*8))))/2;
    const clod=(Math.sin(37*x+12*z)*Math.sin(31*z-13*x)+Math.cos(24*x-17*z))*.004;
    const border=Math.max(0,1-Math.abs(edge-.035)*25)*.053;
    const lift=(paddy?.026+.019*wave:.039+.067*wave)+clod+border;
    return [x,terrainContactHeight(plot.x+x,plot.z+z)-plot.y-.018+fade*lift,z,
      .73+wave*.19+clod*8+border*1.2];
  },paddy&&wet?'#726f4e':wet?'#856647':'#ae8960');
  const ground=new T.Mesh(surface.geometry(),wet?wetLoam:soil);
  ground.receiveShadow=true;ground.userData.dispose=()=>ground.geometry.dispose();return ground;
}
// Clip the shallow water table against the actual moist furrows. On a
// sloping site only the low hollows hold water; the outer bund stays dry.
function floodHollows(ground){
  const g=ground.geometry,position=g.attributes.position,index=g.index.array;
  const heights=[];
  for(let i=0;i<position.count;i++)heights.push(position.getY(i));
  heights.sort((a,b)=>a-b);
  const level=heights[Math.floor(heights.length*.52)]+.001,points=[];
  const v=i=>new T.Vector3().fromBufferAttribute(position,i);
  for(let i=0;i<index.length;i+=3){
    const tri=[v(index[i]),v(index[i+1]),v(index[i+2])];
    if(tri.some(p=>Math.max(Math.abs(p.x),Math.abs(p.z))>1.10))continue;
    const polygon=[];
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3];
      if(a.y<level)polygon.push(a);
      if((a.y<level)!==(b.y<level))polygon.push(a.clone().lerp(b,(level-a.y)/(b.y-a.y)));
    }
    for(let j=1;j+1<polygon.length;j++)for(const p of [polygon[0],polygon[j],polygon[j+1]])points.push(p.x,level,p.z);
  }
  const water=new T.BufferGeometry();water.setAttribute('position',new T.Float32BufferAttribute(points,3));water.computeVertexNormals();
  const mesh=new T.Mesh(water,paddyWater);mesh.userData.dispose=()=>water.dispose();return mesh;
}
// Geometry is shared per species and growth stage. Instances retain the planted grid and terrain contacts.
export function cropPatch(plot,stage,wet=true) {
  const root=new T.Group();root.position.set(plot.x,plot.y,plot.z);
  const id=plot.crop,orchard=!!CROPS[id].repeat,paddy=id==='rice'||id==='brownRice';
  root.name=CROPS[id].name;
  const ground=plantedBed(plot,paddy,wet);root.add(ground);
  if(paddy&&wet)root.add(floodHollows(ground));
  const key=id+'/'+stage;
  if(!geometryCache.has(key))geometryCache.set(key,cropPlantGeometry(id,stage));
  const plants=new T.InstancedMesh(geometryCache.get(key),plantMaterial,orchard?1:36);
  const m=new T.Object3D();
  for(let i=0;i<plants.count;i++) {
    const x=orchard?0:(i%6-2.5)*.38,z=orchard?0:(Math.floor(i/6)-2.5)*.38;
    const scale=orchard?1:.84+.16*(.5+.5*Math.sin(81.32*i));
    m.position.set(x,terrainContactHeight(plot.x+x,plot.z+z)-plot.y+(paddy?.020:.062),z);
    m.rotation.y=i*2.39996;m.scale.setScalar(scale);m.updateMatrix();plants.setMatrixAt(i,m.matrix);
  }
  plants.computeBoundingSphere();plants.receiveShadow=true;root.add(plants);
  if(stage>=3&&(paddy||id==='millet')){
    const farKey=key+'/distance';
    if(!geometryCache.has(farKey))geometryCache.set(farKey,cropPlantGeometry(id,stage,true));
    root.userData.updateDistance=p=>{
      const near=plants.geometry===geometryCache.get(key),limit=near?23:19;
      plants.geometry=geometryCache.get(Math.hypot(p.x-plot.x,p.z-plot.z)<limit?key:farKey);
    };
  }
  return root;
}
