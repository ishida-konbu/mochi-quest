import * as T from './vendor/three.module.min.js';
import { FOOD_COLOR } from './p5-cooking-patterns.js';

import {moonCakes,isMoonStack} from './p5-cooking-art.js';

import {addCutFilling,cutFillingFace} from './p55-enrobed-pastry.js';
import {foxPocketCut} from './p55-fox-pocket.js';
import {cutFaceMaterial,cutUv,fillingTile,smoothRiceTile,halfRiceTile} from './p55-pastry-cut.js';

const CUT=.029;
const plane=new T.Plane(new T.Vector3(0,0,-1),CUT);
const stamp=p=>Math.round(p.x*200000)+','+Math.round(p.y*200000);

// The notebook lifts away the front of the actual serving. Build the
// newly exposed faces from intersections with its skin, leaf, layers and tie.
export function sectionServing(serving,recipe){
  const group=serving.group, positions=[],colors=[],uv=[];
  const sheets=recipe.stages?.some(s=>s.operation==='stack')&&!isMoonStack(recipe);
  const twist=recipe.stages?.some(s=>s.operation==='twist');
  const thin=serving.skin?.userData?.thinPastry;
  if(thin)addCutFilling(serving.skin);
  group.updateWorldMatrix(true,true);
  const worldPlane=plane.clone();
  const worldToServing=group.matrixWorld.clone().invert();
  const layer=recipe.fillings.find(item=>item.placement==='layer'||item.placement==='inside');
  const layerColor=layer && FOOD_COLOR[layer.id] ? new T.Color(FOOD_COLOR[layer.id]) : null;
  // Three clips against a world-space plane. Follow the actual pastry even
  // when the notebook puts the dish on a rotated worktop in another village.
  const updatePlane=()=>worldPlane.copy(plane).applyMatrix4(group.matrixWorld);
  function triangle(a,b,c,color,z=CUT+.0002,substrate=0){
    const tile=substrate===true?fillingTile(layer?.id):Number(substrate);
    for(const p of [a,b,c]){
      positions.push(p.x,p.y,z);colors.push(color.r,color.g,color.b);uv.push(...cutUv(p,tile));
    }
  }
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    // The pastry sheets already contain their own coloured filling. The
    // kneading blank only supplies the earlier cooking animation.
    if(sheets && mesh===serving.skin){mesh.visible=false;return;}
    const original=mesh.material,mat=original.clone();
    mat.onBeforeCompile=original.onBeforeCompile;
    mat.customProgramCacheKey=original.customProgramCacheKey.bind(original);
    mat.clippingPlanes=[worldPlane];mesh.material=mat;mesh.userData.sectionMaterial=true;
    mesh.onBeforeRender=updatePlane;
    const {position,color}=mesh.geometry.attributes,index=mesh.geometry.index?.array;
    if(!index||!color)return;
    const adjacency=new Map(), edges=new Map();
    const local=worldToServing.clone().multiply(mesh.matrixWorld);
    const points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(local));
    for(let i=0;i<index.length;i+=3){
      const crossings=[];
      for(let k=0;k<3;k++){
        const a=points[index[i+k]],b=points[index[i+(k+1)%3]];
        if((a.z<CUT)===(b.z<CUT))continue;
        crossings.push(a.clone().lerp(b,(CUT-a.z)/(b.z-a.z)));
      }
      if(crossings.length!==2)continue;
      const [a,b]=crossings,[ka,kb]=crossings.map(stamp);
      if(ka===kb)continue;
      const edge={a,b,ka,kb,color:new T.Color().fromBufferAttribute(color,index[i])};
      for(const key of [ka,kb]){if(!adjacency.has(key))adjacency.set(key,[]);adjacency.get(key).push(edge);}
      edges.set(edge,true);
    }
    for(const edge of edges.keys()){
      if(!edges.get(edge))continue;
      const ring=[edge.a],col=edge.color.clone().multiplyScalar(.94);let last=edge.kb;
      edges.set(edge,false);
      for(let n=0;n<adjacency.size;n++){
        if(last===edge.ka)break;
        const next=adjacency.get(last)?.find(e=>edges.get(e));if(!next)break;
        const forward=next.ka===last;
        ring.push(forward?next.a:next.b);edges.set(next,false);last=forward?next.kb:next.ka;
      }
      if(last!==edge.ka||ring.length<3)continue;
      if(mesh.userData.cutFilling){cutFillingFace(mesh.userData.cutFilling,ring,triangle,CUT+.00058);continue;}
      const contour=ring.map(p=>new T.Vector2(p.x,p.y));
      // Grain and core intersections sit over the cut outer skin.
      // At a pressed twist the pink strand owns the shared cut. Keep its
      // surface clear of the white dough and the earlier kneading blank.
      let capDepth=CUT+.0002;
      if(twist && mesh!==serving.skin)capDepth+=edge.color.b>edge.color.g?.00025:.00012;
      if(mesh===serving.grains)capDepth=CUT+.00055;
      const riceTile=mesh===serving.skin&&!thin&&!mesh.userData.foxFold&&recipe.base!=='tideKuzu'?
        (serving.halfPounded?halfRiceTile:smoothRiceTile):0;
      const tile=sheets && layerColor && Math.abs(edge.color.r-layerColor.r)+Math.abs(edge.color.g-layerColor.g)+Math.abs(edge.color.b-layerColor.b)<.018 ? fillingTile(layer.id) : riceTile;
      for(const [i,j,k] of T.ShapeUtils.triangulateShape(contour,[]))triangle(ring[i],ring[j],ring[k],col,capDepth,tile);
    }
  });
  const fox=serving.skin?.userData?.foxFold;
  if(fox)foxPocketCut(CUT,triangle);
  const fillings=sheets||fox||thin?[]:recipe.fillings.filter(f=>['inside','layer'].includes(f.placement));
  const total=fillings.reduce((n,f)=>n+f.amount,0),radius=.056+.0007*Math.min(total,65),height=.017+Math.min(total,40)*.00026;
  let fraction=0;
  for(const f of fillings){
    const lo=fraction,hi=fraction+=f.amount/total,col=new T.Color(FOOD_COLOR[f.id]);
    const fillings=isMoonStack(recipe)?moonCakes.map(([x,y,z])=>{
      const depth=(CUT-z)/.044,extent=Math.sqrt(Math.max(0,1-depth*depth));
      return [x,y,.043*extent,.028*extent];
    }):[[0,serving.height*.49,radius,height]];
    for(const [cx,cy,rx,ry] of fillings)if(rx>0)for(let i=0;i<44;i++){
      const at=(x,n)=>({x:cx+x*rx,y:cy+(n*2-1)*ry*Math.sqrt(Math.max(0,1-x*x))});
      const a=i/22-1,b=(i+1)/22-1;
      triangle(at(a,lo),at(b,lo),at(b,hi),col,CUT+.0007,fillingTile(f.id));
      triangle(at(a,lo),at(b,hi),at(a,hi),col,CUT+.0007,fillingTile(f.id));
    }
  }
  if(recipe.stages?.some(s=>s.operation==='dry')){
    const wet=recipe.stages.some(s=>s.operation==='soak');
    const crumb=new T.Color(wet?'#efdfbd':'#c9b794');
    for(let i=0;i<(wet?20:61);i++){
      const a=i*2.39996,r=Math.sqrt((i+.5)/(wet?20:61)),x=.119*r*Math.cos(a),y=serving.height*(.5+.36*r*Math.sin(a));
      const k=wet?.0011:.0024;
      triangle({x:x-k,y},{x:x+k*.6,y:y+k},{x:x+k,y:y-k*.44},crumb,CUT+.0009);
    }
  }
  if(!positions.length)return;
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const material=cutFaceMaterial();
  const exposed=new T.Mesh(geom,material);exposed.userData.sectionMaterial=true;group.add(exposed);
}
