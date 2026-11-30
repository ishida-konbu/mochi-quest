import * as THREE from './vendor/three.module.min.js';
import { ISE_NAME, ISE_RIVER, iseRiverX, onIseBridge } from './ise-landscape.js';
import { iseShrinePoint } from './ise-shrine-layout.js';

const smooth=THREE.MathUtils.smoothstep;
function mistRandom(n) {
  let bits=Math.imul(n^0x165667b1,0x85ebca77);
  bits=Math.imul(bits^(bits>>>13),0xc2b2ae3d);
  return ((bits^(bits>>>16))>>>0)/2**32;
}
function mistField(t,step,seed) {
  const k=Math.floor(t/step), u=(t-k*step)/step;
  return THREE.MathUtils.lerp(mistRandom(k+seed),mistRandom(k+1+seed),u*u*(3-2*u));
}

// Smooth keyed fronts arrive and clear at irregular intervals on the world
// clock, so a reloaded journey sees the same weather and drifting wisps.
export function iseMistDensity(time) {
  return smooth(.83*mistField(time+4,53,991)+.17*mistField(time,21,431),.37,.73);
}

function mistMaterial(phase) {
  return new THREE.ShaderMaterial({
    fog:true,transparent:true,depthWrite:false,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      airTime:{value:0}, thickness:{value:0}, puff:{value:phase},
      brightMist:{value:new THREE.Color('#e3e9dc')}},
    vertexShader:`
      varying vec2 mistUv; varying float eyeDistance;
      #include <fog_pars_vertex>
      void main(){
        mistUv=uv;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        eyeDistance=length(mvPosition.xyz);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      varying vec2 mistUv; varying float eyeDistance;
      uniform vec3 brightMist;
      uniform float airTime, thickness, puff;
      #include <fog_pars_fragment>
      float hashMist(vec2 p) {
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noiseMist(vec2 p) {
        vec2 c=floor(p), t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(hashMist(c),hashMist(c+vec2(1.,0.)),t.x),
          mix(hashMist(c+vec2(0.,1.)),hashMist(c+vec2(1.,1.)),t.x),t.y);
      }
      void main(){
        vec2 q=mistUv*2.-1.;
        float wind=airTime*.046;
        vec2 drift=vec2(q.x*3.8-wind,puff+q.y*1.06+wind*.084);
        float bend=.20*noiseMist(vec2(drift.x*.70,puff))-.08;
        float ellipse=length(vec2(q.x,(q.y-bend)*1.36));
        float fringe=1.-smoothstep(.48,1.01,ellipse);
        float folds=.65*noiseMist(drift)+.25*noiseMist(drift*2.66+7.)+.10*noiseMist(drift*5.5+19.);
        float veils=smoothstep(.20,.82,folds)*fringe;
        // Three times the optical density of the original veil, composed in
        // one transparent pass so the strongest swirls still have a soft edge.
        float transmission=1.-thickness*veils*smoothstep(2.1,7.,eyeDistance);
        float alpha=1.-transmission*transmission*transmission;
        if(alpha<.004)discard;
        vec3 tint=brightMist;
        #ifdef USE_FOG
          tint=mix(fogColor,brightMist,.44+.13*folds);
        #endif
        gl_FragColor=vec4(tint,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
}

export function createIseMist(approach,groundAt) {
  const group=new THREE.Group();
  group.name=ISE_NAME+'のたなびく霧';
  const anchors=[], plane=new THREE.PlaneGeometry(1,1);
  const add=(x,z,width,height,rise,weight=1)=>{
    const phase=anchors.length*17+163, mesh=new THREE.Mesh(plane,mistMaterial(phase));
    mesh.scale.set(width*1.14,height,1);
    mesh.name='霧の帯';
    mesh.renderOrder=5;
    group.add(mesh);
    anchors.push({x,z,base:groundAt(x,z)+height*.47+rise,phase,weight,mesh});
  };
  // Two low veils follow the river beyond the bridge, with higher wisps
  // between the trunks and behind the shrine's clearing.
  for(const [z,offset,width,height,rise] of [[ISE_RIVER.head+77,-4,53,4.9,-.2],
    [ISE_RIVER.head+114,10,49,6.4,.2],[ISE_RIVER.mouth-68,-7,58,5.6,.6]]){
    add(iseRiverX(z)+offset,z,width,height,rise);
  }
  const {points}=approach;
  const bridge=points.findIndex(([x,z])=>onIseBridge(x,z));
  const start=Math.max(0,bridge-10);
  for(let i=0;i<10;i++){
    const k=Math.min(points.length-1,Math.round(start+(points.length-1-start)*(i+.4)/10));
    const [x,z]=points[k], [u,v]=points[Math.max(0,k-1)];
    const angle=Math.atan2(z-v,x-u), side=(i%2?1:-1)*(10+13*mistRandom(i+53));
    add(x-Math.sin(angle)*side,z+Math.cos(angle)*side,31+26*mistRandom(i+133),
      4+3*mistRandom(i+299),.38+2.5*mistRandom(i+411),.73);
  }
  for(const [u,v,width,height,rise] of [[-30,26,39,7.5,.6],[29,17,43,5.4,.9],
    [-24,-22,51,8.4,1.45],[25,-36,58,7.3,1.8]]){
    const {x,z}=iseShrinePoint(u,v);
    add(x,z,width,height,rise);
  }
  return {group,update(time,camera) {
    const density=iseMistDensity(time);
    for(const q of anchors){
      const ox=q.x+group.position.x,oz=q.z+group.position.z;
      const distance=Math.hypot(camera.position.x-ox,camera.position.z-oz);
      const front=smooth(mistField(time,31,q.phase),.18,.62);
      const amount=density*(.28+.72*front)*q.weight*(1-smooth(distance,162,236));
      q.mesh.visible=amount>.015;
      if(!q.mesh.visible)continue;
      const u=2*mistField(time,21,q.phase+971)-1, v=2*mistField(time,28,q.phase+727)-1;
      q.mesh.position.set(q.x+u*7,q.base+v*.63,q.z+v*4.7);
      q.mesh.rotation.y=Math.atan2(camera.position.x-q.mesh.position.x-group.position.x,
        camera.position.z-q.mesh.position.z-group.position.z);
      q.mesh.material.uniforms.airTime.value=time;
      q.mesh.material.uniforms.thickness.value=.48*amount;
    }
  }};
}
