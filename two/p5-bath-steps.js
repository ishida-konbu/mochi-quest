import {Vector3} from './vendor/three.module.min.js';
import {placeRiceGrip,reachRiceGrip} from './mochi-model.js';
import {footfallShapes,addFootfallShapes} from './working-torso.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// The travelling skin keeps its original pose tracks and vertex indices. Its
// six heel offsets are installed only while this private-bath action is drawn.
function stepSkin(hero,enabled){
  const r=hero.rice,body=r.body;
  if(enabled&&!hero.wetSkin){
    const original=body.geometry,g=original.clone(),joints=r.hands.map(h=>body.skeleton.bones.indexOf(h)),mitt=new Set();
    const {position,skinIndex,skinWeight}=g.attributes;
    for(let i=0;i<position.count;i++)for(let k=0;k<4;k++)if(joints.includes(skinIndex.getComponent(i,k))&&skinWeight.getComponent(i,k)>.45)mitt.add(i);
    addFootfallShapes(g,mitt);
    const old=body.morphTargetDictionary,dict={...old},n=original.morphAttributes.position.length;
    g.morphAttributes.position.slice(n).forEach((a,i)=>{dict[a.name]=n+i;});
    hero.wetSkin={original,g,old,dict,n};
  }
  const data=hero.wetSkin;
  if(enabled&&body.geometry!==data.g){
    body.geometry=data.g;body.morphTargetDictionary=data.dict;
    while(body.morphTargetInfluences.length<data.n+6)body.morphTargetInfluences.push(0);
  }else if(!enabled&&data&&body.geometry===data.g){
    body.geometry=data.original;body.morphTargetDictionary=data.old;body.morphTargetInfluences.length=data.n;
  }
}
const delta=new Vector3(),current=new Vector3(),target=new Vector3(),point=new Vector3();
function soles(rice){
  const {position,skinIndex,skinWeight}=rice.body.geometry.attributes;
  return rice.legs.map((leg,i)=>{
    const joint=rice.body.skeleton.bones.indexOf(leg),verts=[];
    for(let j=0;j<position.count;j++)if(skinIndex.getX(j)===joint&&skinWeight.getX(j)>.72)verts.push(j);
    verts.sort((a,b)=>position.getY(a)-position.getY(b));
    return {verts:verts.slice(0,8),axes:footfallShapes[i].map(k=>rice.body.morphTargetDictionary[k])};
  });
}
export function plantPrivateSteps(hero,bath,palm){
  const stride=bath?.steps,rice=hero.rice;
  if(!stride&&!hero.wetGaitActive)return;
  hero.wetGaitActive=!!stride;stepSkin(hero,!!stride);
  if(!stride)return;
  hero.wetSoles??=soles(rice);
  for(const sole of hero.wetSoles)for(const k of sole.axes)rice.body.morphTargetInfluences[k]=0;
  if(!stride?.weight)return;
  hero.root.updateMatrixWorld(true);
  const body=rice.body;
  for(const [i,s] of hero.wetSoles.entries()){
    current.set(0,0,0);
    for(const v of s.verts)current.add(body.getVertexPosition(v,point));
    current.divideScalar(s.verts.length);
    const mark=stride.feet[i];target.set(mark.x,mark.y,mark.z);body.worldToLocal(target);
    delta.subVectors(target,current).multiplyScalar(stride.weight);
    // Keep each heel joined to its flank when the traveller starts from an
    // oblique angle on the approach instead of overextending a short leg.
    for(const [j,id] of s.axes.entries())body.morphTargetInfluences[id]=clamp(delta.getComponent(j),j===1?-.88:-.91,j===1?.72:.91);
  }
  const brace=stride.rail;if(!brace)return;
  placeRiceGrip(rice,0,palm);palm.getWorldPosition(current);
  const si=Math.sin(stride.heading),co=Math.cos(stride.heading);
  const along=clamp((current.x-brace.x)*si+(current.z-brace.z)*co,0,brace.length);
  target.set(brace.x+along*si,brace.y,brace.z+along*co);
  const grip=stride.weight*(1-smooth((current.distanceTo(target)-.17)/.24));
  if(grip>.001)reachRiceGrip(rice,0,palm,{point:target,strength:grip,handoff:true});
}
