import * as THREE from './vendor/three.module.min.js';
import { TREES, terrainContactHeight, wrapDelta } from './terrain.js';

const { clamp, smoothstep, lerp }=THREE.MathUtils;
const airCentre=[460,644];
export const ISE_FOREST_SUN=new THREE.Vector3(.53,.70,-.48).normalize();
const canopyY=38, crownRange=96, textureSide=192;
const textureBox=[314,501,328,222];
const clearings=[
  [375,614,5.1,.72],[397,634,3.5,.58],[406,646,7.5,.78],
  [425,662,2.1,.98],[430,666,3.4,1],[437,661,1.8,.86],
  [440,668,3.2,.97],[445,655,4.1,1],[452,658,2.4,.90],
  [460,651,4.7,.78],[476,655,2.7,.66],
  [487,658,5.9,.92],[501,651,3.9,.93],[513,646,6.3,1],
  [520,653,3.0,.87],[533,642,4.4,.82],[549,627,6.6,.67],
  [457,593,6.1,.58],[473,699,9.5,.45],[547,678,5.9,.51],
];
// Narrow openings supplement the broad light passing through the foliage.
// Their axes are shared by all viewpoints and terminate at surveyed ground.
const shafts=[
  [432,652,1.3,.55],[437.5,655,1.55,.39],[442,658,1.95,.90],[447,661,1.4,.70],[454,665,1.25,.39],
  [497,650,1.45,.62],[502,650,1.65,.44],[511,651,2.15,.78],[520,654,1.4,.55],
];
const groves=[
  [375,573,89,82,.68],[451,641,128,92,1],[546,641,118,96,.87],
];

function mistRandom(n) {
  let bits=Math.imul(n^0x165667b1,0x85ebca77);
  bits=Math.imul(bits^(bits>>>13),0xc2b2ae3d);
  return ((bits^(bits>>>16))>>>0)/2**32;
}
function mistField(t,step,seed) {
  const k=Math.floor(t/step), u=(t-k*step)/step;
  return lerp(mistRandom(k+seed),mistRandom(k+1+seed),u*u*(3-2*u));
}

// Preserve deterministic, gently varying weather after save/restore.
export function iseMistDensity(time) {
  return smoothstep(.83*mistField(time+4,53,991)+.17*mistField(time,21,431),.37,.73);
}
export function iseForestShade(x,z,y) {
  let cover=0;
  for(const [u,v,w,d,strength] of groves) {
    const range=Math.hypot(wrapDelta(x-u)/w,wrapDelta(z-v)/d);
    cover=Math.max(cover,strength*(1-smoothstep(range,.35,1.05)));
  }
  return cover*(1-smoothstep(y,22,51));
}

function canopyPoint(x,y,z) {
  const height=(canopyY-y)/ISE_FOREST_SUN.y;
  return [x+height*ISE_FOREST_SUN.x,z+height*ISE_FOREST_SUN.z];
}
function forestCanopy() {
  return TREES.filter(t=>t.h>=12 && t.x>310 && t.x<660 && t.z>500 && t.z<757);
}
function crownSurvey(trees) {
  return trees.map(t=>[...canopyPoint(t.x,t.ground+t.h*.87,t.z),t.ground+t.h]);
}
function crownHeight(x,z,crowns) {
  let total=0,weight=0;
  for(const [u,v,top] of crowns){
    if(Math.abs(x-u)>40 || Math.abs(z-v)>40)continue;
    const blend=1-smoothstep(Math.hypot(x-u,z-v),9,40);
    total+=blend*top;
    weight+=blend;
  }
  return total/Math.max(weight,.16);
}
function noise(x,z,seed) {
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
  const n=i+j*4093+seed;
  return lerp(lerp(mistRandom(n),mistRandom(n+1),u*u*(3-2*u)),
    lerp(mistRandom(n+4093),mistRandom(n+4094),u*u*(3-2*u)),v*v*(3-2*v));
}
function airNoise(x,z) {
  return .65*noise(x*.051,z*.051,731)+.35*noise(x*.136,z*.136,205);
}
function canopyDrift(x,z) {
  const [left,top,width,depth]=textureBox;
  const east=smoothstep(x,left+width-18,left+width);
  const south=smoothstep(z,top+depth-18,top+depth);
  let air=airNoise(x,z);
  if(east>0)air=lerp(air,airNoise(x-width,z),east);
  if(south>0){
    let across=airNoise(x,z-depth);
    if(east>0)across=lerp(across,airNoise(x-width,z-depth),east);
    air=lerp(air,across,south);
  }
  return air;
}
function airSample(x,z,scale,u=0,v=0) {
  const [left,top,width,depth]=textureBox;
  const dx=(x-left)/width*scale+u,dz=(z-top)/depth*scale+v;
  return canopyDrift(left+(dx-Math.floor(dx))*width,top+(dz-Math.floor(dz))*depth);
}

function createCanopyTexture() {
  const [left,top,width,depth]=textureBox;
  const forest=forestCanopy(),crowns=crownSurvey(forest);
  const canopy=forest
    .map(t=>[...canopyPoint(t.x,t.ground+t.h*.66,t.z),t.h*(t.kind==='cedar'?.145:.21)]);
  const gaps=clearings.map(([x,z,width,strength])=>[...canopyPoint(x,terrainContactHeight(x,z),z),width,strength]);
  const bytes=new Uint8Array(textureSide*textureSide*4);
  for(let j=0;j<textureSide;j++)for(let i=0;i<textureSide;i++){
    const x=left+width*(i+.5)/textureSide,z=top+depth*(j+.5)/textureSide;
    let ceiling=0,opening=0;
    for(const [u,v,r] of canopy){
      if(Math.abs(x-u)>r*1.4 || Math.abs(z-v)>r*1.4)continue;
      const distance=Math.hypot(x-u,(z-v)*.86)/r;
      ceiling=Math.max(ceiling,1-smoothstep(distance,.35,1.2));
    }
    for(const [u,v,r,power] of gaps){
      const distance=Math.hypot(x-u,(z-v)*.88)/r;
      opening=Math.max(opening,power*(1-smoothstep(distance,.08,1.19)));
    }
    const flecks=.68*noise(x*.24,z*.24,8473)+.32*noise(x*.65,z*.65,5127);
    const hole=smoothstep(flecks,.24,.73);
    const light=(.020+.95*opening)*(.64+.36*hole)+.077*(1-ceiling)*hole;
    const drift=canopyDrift(x,z);
    const index=(j*textureSide+i)*4;
    bytes[index]=Math.round(255*Math.min(1,light));
    bytes[index+1]=Math.round(255*drift);
    bytes[index+2]=Math.round(255*ceiling);
    bytes[index+3]=Math.round(255*Math.min(1,crownHeight(x,z,crowns)/crownRange));
  }
  const map=new THREE.DataTexture(bytes,textureSide,textureSide);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
let canopy;

export function iseAtmosphereUniforms() {
  const crowns=crownSurvey(forestCanopy());
  const beams=shafts.map(([x,z,r])=>new THREE.Vector4(x,terrainContactHeight(x,z),z,r));
  return {iseAir:{value:new THREE.Vector4()},iseEye:{value:new THREE.Vector3()},
    iseBasis:{value:new THREE.Matrix3()},iseCanopy:{value:null},iseSun:{value:ISE_FOREST_SUN},
    iseShafts:{value:beams},
    iseShaftCrown:{value:beams.map(({x,y,z})=>crownHeight(...canopyPoint(x,y,z),crowns))},
    iseShaftFlow:{value:shafts.map(()=>new THREE.Vector3())},
    iseShaftPower:{value:shafts.map(q=>q[3])}};
}
export function updateIseAtmosphere(uniforms,camera,time,submerged) {
  const eye=camera.position,[x,z]=airCentre;
  const dx=wrapDelta(eye.x-x),dz=wrapDelta(eye.z-z);
  // No texture allocation or atmospheric sampling on the rest of the island.
  const active=Math.hypot(dx,dz)<375 && eye.y<105 && !submerged;
  if(!active){uniforms.iseAir.value.x=0;return;}
  canopy??=createCanopyTexture();
  uniforms.iseCanopy.value=canopy;
  const windX=time*.14,windZ=time*.061;
  uniforms.iseAir.value.set(1,.44+.56*iseMistDensity(time),windX,windZ);
  uniforms.iseEye.value.set(x+dx,eye.y,z+dz);
  uniforms.iseBasis.value.setFromMatrix4(camera.matrixWorld);
  // The shader samples these same drifting folds inside each beam. Use their density and
  // gradient part-way up each beam so its brightest part bends around denser passing air.
  for(let i=0;i<shafts.length;i++){
    const beam=uniforms.iseShafts.value[i],height=15;
    const x=beam.x+height*(ISE_FOREST_SUN.x/ISE_FOREST_SUN.y+.72)-windX;
    const z=beam.z+height*(ISE_FOREST_SUN.z/ISE_FOREST_SUN.y-.34)-windZ;
    const density=.68*airSample(x,z,1.56)+.32*airSample(x,z,6.3,.23,.53);
    const dx=airSample(x+3,z,1.56)-airSample(x-3,z,1.56);
    const dz=airSample(x,z+3,1.56)-airSample(x,z-3,1.56);
    uniforms.iseShaftFlow.value[i].set(clamp(dx*3.8,-1,1),clamp(dz*3.8,-1,1),clamp((density-.5)*3.5,-1,1));
  }
}

const groveTerms=groves.map(([x,z,w,d,strength])=>
  `iseGrove(p,vec2(${x}.,${z}.),vec2(${w}.,${d}.))*${strength.toFixed(2)}`);

export const iseAtmosphereGLSL=`
  uniform vec4 iseAir;
  uniform vec3 iseEye, iseSun;
  uniform vec4 iseShafts[${shafts.length}];
  uniform float iseShaftCrown[${shafts.length}];
  uniform vec3 iseShaftFlow[${shafts.length}];
  uniform float iseShaftPower[${shafts.length}];
  uniform mat3 iseBasis;
  uniform sampler2D iseCanopy;
  float iseGrove(vec2 p,vec2 origin,vec2 radius) {
    return 1.-smoothstep(.48,1.13,length((p-origin)/radius));
  }
  float iseGroveCover(vec2 p) {
    return max(${groveTerms[0]},max(${groveTerms[1]},${groveTerms[2]}));
  }
  float iseShaftLight(vec3 ray,float travel,vec2 bounds,vec2 span) {
    vec3 across=ray-iseSun*dot(ray,iseSun);
    float slope=max(.00001,dot(across,across)), shine=0.;
    for(int i=0;i<${shafts.length};i++){
      vec4 beam=iseShafts[i];
      vec3 origin=iseEye-beam.xyz;
      vec3 beside=origin-iseSun*dot(origin,iseSun);
      float t=-dot(beside,across)/slope;
      float h0=iseEye.y+clamp(t,2.,travel)*ray.y-beam.y;
      float drift=smoothstep(2.,12.,h0)*(1.-smoothstep(29.,54.,h0));
      vec3 wind=iseShaftFlow[i];
      vec3 move=vec3(wind.x,0.,wind.y)*drift*(.29+.27*iseAir.y);
      beside-=move-iseSun*dot(move,iseSun);
      t=-dot(beside,across)/slope;
      vec3 gap=beside+t*across;
      float gapSq=dot(gap,gap);
      float width=beam.w*(1.+.13*wind.z*drift);
      float widthSq=width*width, haloSq=widthSq*5.76;
      if(gapSq>=haloSq)continue;
      float haloRadius=sqrt((haloSq-gapSq)/slope);
      vec2 halo=vec2(max(2.,t-haloRadius),min(travel,t+haloRadius));
      float haloPath=halo.y-halo.x;
      if(haloPath<=0.)continue;
      vec3 p=iseEye+.5*(halo.x+halo.y)*ray;
      float height=p.y-beam.y;
      vec2 flow=(p.xz+vec2(height*.72,-height*.34)-bounds-iseAir.zw)/span;
      float fog=texture2D(iseCanopy,fract(flow*1.56)).g;
      float flecks=texture2D(iseCanopy,fract(flow*6.3+vec2(.23,.53))).g;
      float crown=iseShaftCrown[i];
      float fringe=smoothstep(21.,40.,height)*(1.-smoothstep(crown-17.-7.*fog,crown+2.+4.*flecks,p.y));
      fringe*=pow(1.-smoothstep(0.,1.,gapSq/haloSq),2.25);
      float core=0.;
      if(gapSq<widthSq){
        float radius=sqrt((widthSq-gapSq)/slope);
        vec2 chord=vec2(max(2.,t-radius),min(travel,t+radius));
        float path=max(0.,chord.y-chord.x);
        float h=iseEye.y+.5*(chord.x+chord.y)*ray.y-beam.y;
        float plume=smoothstep(-1.,3.5,h)*(1.-smoothstep(15.,37.,h));
        core=path*pow(1.-smoothstep(0.,1.,gapSq/widthSq),1.44)*plume;
      }
      shine+=(core+.34*haloPath*fringe)*iseShaftPower[i]*(.10+.29*fog+.23*flecks)*(1.+.25*wind.z);
    }
    return shine*(.69+.31*iseAir.y);
  }
  vec3 iseFog(vec3 ink,vec3 viewRay,float depth,float light) {
    if(iseAir.x<.5)return ink;
    vec3 ray=iseBasis*normalize(viewRay);
    float travel=min(depth*length(viewRay),165.);
    if(travel<2.)return ink;
    vec2 bounds=vec2(${textureBox[0]}.,${textureBox[1]}.), span=vec2(${textureBox[2]}.,${textureBox[3]}.);
    vec3 shade=mix(vec3(.058,.086,.098),vec3(.173,.185,.144),light);
    vec3 bright=vec3(1.03,.87,.69);
    vec3 end=iseEye+ray*travel;
    if(travel<115. && light>.03){
      float canopyShade=iseGroveCover(end.xz);
      vec2 leafShadow=(end.xz+iseSun.xz*((${canopyY}.-end.y)/iseSun.y)-bounds)/span;
      float aperture=texture2D(iseCanopy,leafShadow).r;
      float shelter=canopyShade*(1.-smoothstep(19.,41.,end.y));
      ink*=1.-.37*shelter*(1.-smoothstep(.04,.39,aperture))*light;
    }
    // A sky pixel still traverses the local atmosphere before reaching the distant sky.
    if(ray.y>.001)travel=min(travel,(${crownRange.toFixed(1)}-iseEye.y)/ray.y);
    if(travel<2.)return ink;
    float haze=0., sunlight=0., previous=0.;
    float facing=.45+.55*pow(max(0.,dot(ray,iseSun)),2.);
    for(int i=0;i<12;i++) {
      float f=float(i+1)/12.;
      float next=mix(f,f*f,.42)*travel;
      float t=.5*(previous+next),lengthStep=next-previous;
      previous=next;
      vec3 p=iseEye+t*ray;
      float cover=iseGroveCover(p.xz);
      if(cover<.004)continue;
      float h=p.y-mix(5.5,12.,smoothstep(479.,519.,p.x));
      float layer=(1.-smoothstep(13.,39.,h))*(.36+.64*exp2(-max(0.,h)*.073));
      layer*=smoothstep(-6.,.1,h)*smoothstep(2.,9.,t);
      if(layer<.003 && light<=.03)continue;
      vec2 wind=vec2(iseAir.z,iseAir.w);
      vec2 flow=(p.xz-bounds-wind+vec2(h*.56,-h*.31))/span;
      float folds=texture2D(iseCanopy,fract(flow*1.56)).g;
      float hazeStep=cover*lengthStep*(.0028+.0059*iseAir.y)*(.53+.93*folds);
      if(light>.03){
        vec2 canopyPoint=p.xz+iseSun.xz*((${canopyY}.-p.y)/iseSun.y);
        vec2 survey=(canopyPoint-bounds)/span;
        vec2 margin=smoothstep(vec2(0.),vec2(.08),survey)*(1.-smoothstep(vec2(.92),vec2(1.),survey));
        vec4 canopy=texture2D(iseCanopy,survey);
        float aperture=canopy.r*margin.x*margin.y;
        float top=canopy.a*${crownRange.toFixed(1)};
        // A thinner veil surrounds the real crown line and breaks into its projected leaves.
        float veil=smoothstep(21.,37.,h)*(1.-smoothstep(top-18.-5.*folds,top+3.+5.*folds,p.y));
        veil*=margin.x*margin.y*smoothstep(2.,11.,t)*(.43+.57*folds);
        haze+=hazeStep*veil*.32*light;
        float scattered=veil*aperture*(.28+.72*(1.-canopy.b));
        sunlight+=hazeStep*(layer*aperture*sqrt(aperture)+scattered*.56)*(.64+.63*folds);
      }
      haze+=hazeStep*layer;
    }
    float transmission=exp(-haze);
    float narrow=light>.03?iseShaftLight(ray,travel,bounds,span):0.;
    float scattering=(1.-exp(-sunlight*6.1-narrow))*facing*light;
    return ink*transmission+shade*(1.-transmission)+bright*scattering;
  }
`;
