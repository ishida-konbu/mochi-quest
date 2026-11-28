import * as T from './vendor/three.module.min.js';

const materials=new Map();
const segments=80, rings=20, tau=Math.PI*2;
const lobe=(a,center,width)=>Math.exp(-(1-Math.cos(a-center))/width);

// The spoon leaves a broad, thin wash on the millet and a smaller pool of
// nectar on the peach. Map both to the upper dough itself, down its shoulder.
export function spoonGlaze(recipe,profile){
  const coat=recipe.stages?.find(s=>s.operation==='coat'&&['moon.honeyCoat','peach.nectarCoat'].includes(s.techniqueId));
  if(!coat)return;
  const honey=coat.techniqueId==='moon.honeyCoat',id=honey?'autumnHoney':'peachNectar';
  const flavor=recipe.seasonings.find(s=>s.id===id&&s.stage==='finish');
  if(!flavor)return;
  const dose=T.MathUtils.clamp(Math.sqrt(flavor.amount/5),.45,1.10);
  const light=new T.Color(honey?'#f8ce75':'#ffc9b1'),deep=new T.Color(honey?'#ce8633':'#db8779');
  const pos=[],colors=[],ix=[];
  for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
    const a=i/segments*tau, t=j/rings;
    const outline=honey?.62+.28*lobe(a,.93,.08)+.20*lobe(a,2.8,.20)+.055*Math.sin(3*a+.2):
      .39+.44*lobe(a,1.05,.09)+.14*lobe(a,-2.5,.25)+.044*Math.sin(3*a+.8);
    const x=profile.rx*((honey?-.07:.22)+t*dose*outline*Math.cos(a));
    const z=profile.rz*((honey?.04:.07)+t*dose*outline*Math.sin(a));
    const meniscus=Math.exp(-((t-.92)**2)/.003);
    const thickness=(honey?.00125:.00185)*(.76+.24*Math.cos(2*a)*t)+.0008*meniscus;
    const y=profile.topHeight(x,z)+.00045+thickness*(1-t**16);
    pos.push(x,y,z);
    const pigment=light.clone().lerp(deep,.15+.44*meniscus+.20*t*lobe(a,1,.19));
    const pool=.42+.28*t*lobe(a,honey?.93:1.05,.18)+.25*meniscus;
    colors.push(pigment.r,pigment.g,pigment.b,pool);
    const k=j*(segments+1)+i;
    if(i<segments&&j<rings)ix.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);
  }
  const g=new T.BufferGeometry();
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.computeVertexNormals();
  if(!materials.has(id)){
    const material=new T.MeshPhysicalMaterial({
    vertexColors:true,transparent:true,opacity:honey?.89:.81,roughness:honey?.25:.16,
    clearcoat:1,clearcoatRoughness:honey?.19:.12,ior:1.46,depthWrite:false,side:T.DoubleSide
    });
    // A broad strip of open sky reflects in the film. The highlight moves
    // with the eye across the curved skin, including in the unlit atlas rig.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec3 skyCentre=normalize(vec3(-.10,.77,-.63));
        float along=dot(skyRay,normalize(cross(skyCentre,vec3(0.,1.,0.))));
        float across=dot(skyRay,normalize(cross(skyCentre,cross(skyCentre,vec3(0.,1.,0.)))));
        float skyWindow=exp(-along*along*13.-across*across*510.)*smoothstep(.4,.85,dot(skyRay,skyCentre));
        outgoingLight+=vec3(1.,.96,.84)*skyWindow*.95;
        #include <opaque_fragment>`);
    };
    materials.set(id,material);
  }
  const mesh=new T.Mesh(g,materials.get(id));
  mesh.name=honey?'粟餅の薄い蜂蜜衣':'桃餅に添えた花蜜';
  return mesh;
}

export function spreadGlaze(mesh,progress){
  if(mesh)mesh.geometry.setDrawRange(0,Math.ceil(rings*T.MathUtils.clamp(progress,0,1))*segments*6);
}
