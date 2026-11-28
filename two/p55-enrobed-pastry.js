import * as T from './vendor/three.module.min.js';
import {regionalKey,sampleRecipe} from './p5-cooking.js';
import {regionalFoodFinish} from './p5-cooking-finish.js';

const tau=Math.PI*2;
const pastries={
  'kyo.whiteThin':{rx:.143,rz:.133,height:.135,wall:.009,closure:6,skin:'#fff7e6',paste:'#e5cda0',speck:'#efe2c2',flecks:60},
  'peach.thinFruit':{rx:.153,rz:.132,height:.140,wall:.008,closure:5,skin:'#ffdfd0',paste:'#e6a68a',speck:'#ffd4ae',flecks:42},
  'peach.thinWrap':{rx:.142,rz:.127,height:.171,wall:.0075,closure:4,skin:'#fff4e7',paste:'#cc8379',speck:'#eba89a',flecks:25},
  'spring.yusteam':{rx:.180,rz:.105,height:.094,wall:.008,closure:5,skin:'#fff5df',paste:'#ac7e58',speck:'#dfb98c',flecks:50},
  'inari.whiteSesameAn':{rx:.177,rz:.141,height:.090,wall:.007,closure:7,skin:'#fff0dc',paste:'#c2a16f',speck:'#f3e0b2',flecks:77}
};
const keys=new Map(Object.keys(pastries).map(id=>[regionalKey(sampleRecipe(id)),id]));
export function thinPastryId(recipe){
  return recipe.stages?.some(stage=>Object.hasOwn(pastries,stage.techniqueId))?keys.get(regionalKey(recipe)):undefined;
}

// The stretched sheet follows the filling. The excess gathers under the cake.
// For the gift sweet, the cook tucks a crease lengthwise over the crown.
function surface(id,core=false){
  const p=pastries[id],xyz=[],rgb=[],uv=[],index=[];
  const nx=64,ny=28,color=new T.Color(core?p.paste:p.skin);
  const gift=id==='peach.thinWrap',fruit=id==='peach.thinFruit',bean=id==='kyo.whiteThin';
  for(let j=0;j<=ny;j++){
    const v=j/ny,h=Math.PI*v,r=Math.sin(h),rise=-Math.cos(h);
    const shoulder=Math.max(0,r)**(bean?.79:gift?.95:.86);
    for(let i=0;i<=nx;i++){
      const a=tau*i/nx,c=Math.cos(a),s=Math.sin(a);
      const pleat=.5+.5*Math.cos(a*p.closure+.37*Math.sin(2*a)+2.7*v);
      const gathered=pleat**4*Math.exp(-((v-.19)**2)/.019);
      const crown=Math.max(rise,0);
      const tip=gift?.026*crown**3:.0;
      const radial=shoulder*(1+.019*Math.sin(3*a+.8)*r-.079*gathered-(gift?.145:fruit?.041:0)*crown);
      const x=p.rx*c*radial+tip,z=p.rz*s*radial;
      const floor=.005;
      let y=Math.max(.001,p.height*(.5+.5*rise)-floor*(1-v)+.0048*gathered*r);
      if(gift)y-=.014*Math.exp(-((x-tip-.009*s)**2)/.00022)*crown**1.2;
      if(fruit)y-=.0055*Math.exp(-((x-.023-.022*s)**2)/.00030)*crown;
      const cy=p.height*.47;
      xyz.push(core?x*(1-p.wall/p.rx):x,core?cy+(y-cy)*(1-2*p.wall/p.height):y,core?z*(1-p.wall/p.rz):z);
      const pigment=1-.057*gathered-(gift?.028:.012)*Math.max(0,1-Math.abs(x-tip)/.023)*crown;
      rgb.push(color.r*pigment,color.g*pigment,color.b*pigment);
      uv.push((.5+.47*x/p.rx)/4,(3.5+.47*z/p.rz)/4);
      const k=j*(nx+1)+i;
      if(i<nx&&j<ny)index.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  for(const [name,array,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(array,n));
  geo.computeVertexNormals();
  return geo;
}
export function makeThinPastry(id){
  const skin=new T.Mesh(surface(id),regionalFoodFinish(null,'wrap'));
  skin.name='薄く延ばして餡に沿わせた餅皮';skin.userData.thinPastry=id;skin.userData.workingHeight=pastries[id].height;
  skin.castShadow=skin.receiveShadow=true;
  return skin;
}
export function addCutFilling(skin){
  // The uncut, opaque envelope occludes this interior completely.
  const id=skin.userData.thinPastry,core=new T.Mesh(surface(id,true),skin.material);
  core.name='薄皮の内側に収まる餡';core.userData.cutFilling=id;skin.add(core);
}
export function cutFillingFace(id,ring,triangle,depth){
  const p=pastries[id],color=new T.Color(p.paste),light=new T.Color(p.speck);
  const cx=ring.reduce((s,v)=>s+v.x,0)/ring.length,cy=ring.reduce((s,v)=>s+v.y,0)/ring.length;
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    triangle({x:cx,y:cy},a,b,color,depth,true);
    minX=Math.min(minX,a.x);maxX=Math.max(maxX,a.x);minY=Math.min(minY,a.y);maxY=Math.max(maxY,a.y);
  }
  // Actual nut fragments, fine sesame and fruit fibres lie inside the paste cap.
  const fruit=id.startsWith('peach.'),nut=id==='spring.yusteam',sesame=id==='inari.whiteSesameAn';
  const rx=(maxX-minX)*.43,ry=(maxY-minY)*.43;
  const midX=(maxX+minX)/2,midY=(maxY+minY)/2;
  for(let i=0;i<p.flecks;i++){
    const a=i*2.399963,r=Math.sqrt((i+.31)/p.flecks),x=midX+rx*r*Math.cos(a),y=midY+ry*r*Math.sin(a);
    const angle=fruit?.48*Math.sin(i*1.7):i*.93,cs=Math.cos(angle),sn=Math.sin(angle);
    const size=(fruit?.0053:nut?.0043:sesame?.0026:.0018)*(.54+.46*(.5+.5*Math.cos(i*2.83)));
    const tint=color.clone().lerp(light,.37+.50*(.5+.5*Math.sin(i*3.11)));
    if(i%5===0)tint.multiplyScalar(.78);
    const edge=j=>{
      const t=tau*j/6,dx=size*Math.cos(t),dy=size*(fruit?.21:nut?.62:.45)*Math.sin(t);
      return {x:x+cs*dx-sn*dy,y:y+sn*dx+cs*dy};
    };
    for(let j=0;j<6;j++)triangle({x,y},edge(j),edge(j+1),tint,depth+.00022,true);
  }
}
