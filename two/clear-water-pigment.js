import * as THREE from './vendor/three.module.min.js';

// The same translucent blue-green water is used for the Ise river and
// the quieter Gosho pond, whose waves drift more slowly without a sea mouth.
export function clearWaterPigment(clock,calm=false){
  const drift=calm?.29:1;
  const m=new THREE.MeshPhongMaterial({color:'#80b7ad',side:THREE.DoubleSide,
    shininess:calm?62:82,specular:calm?'#647f76':'#a4c9bd',transparent:true,depthWrite:false});
  m.onBeforeCompile=shader=>{
    shader.uniforms.iseFlow=clock;
    shader.uniforms.waterDrift={value:drift};
    shader.uniforms.landlocked={value:calm?1:0};
    shader.vertexShader='varying vec2 streamUv;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nstreamUv=uv;');
    shader.fragmentShader='varying vec2 streamUv; uniform float iseFlow,waterDrift,landlocked;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float u=streamUv.x, z=streamUv.y;
        float across=u*mix(1.,2.75,landlocked);
        float wave=sin(z*2.3-iseFlow*2.8*waterDrift+sin(across*25.+z*.19)*.73);
        float crossing=sin(z*1.32-iseFlow*1.39*waterDrift-across*19.);
        float glint=smoothstep(.77,.995,wave*crossing)*mix(1.,.33,landlocked);
        float edge=(1.-landlocked)*smoothstep(.34,.50,abs(u-.5));
        float shallow=1.-(1.-landlocked)*smoothstep(218.,253.,z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.84,.75),.43*glint+.16*edge);
        diffuseColor.a=(.33+.21*glint-.09*edge)*shallow;
      `);
  };
  return m;
}
