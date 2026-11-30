import * as T from './vendor/three.module.min.js';

// A transparent mirror view of one scenery layer. Springs use the bather's
// layer; the Kyoto pond uses the roof, planting and bridge along its banks.
export function planarReflection(layer,width=384,height=256){
  const mirror=new T.PerspectiveCamera(),eye=new T.Vector3(),forward=new T.Vector3();
  const up=new T.Vector3(0,1,0),clear=new T.Color();
  const texture={value:null},projection={value:new T.Matrix4()};
  let target;
  function draw(renderer,scene,camera,waterY){
    if(!target){
      target=new T.WebGLRenderTarget(width,height,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
      texture.value=target.texture;
    }
    mirror.copy(camera);mirror.layers.set(layer);
    eye.copy(camera.position);eye.y=2*waterY-eye.y;
    camera.getWorldDirection(forward);forward.y*=-1;
    mirror.position.copy(eye);
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up);
    mirror.lookAt(eye.add(forward));mirror.updateMatrixWorld();
    projection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const alpha=renderer.getClearAlpha(),background=scene.background,last=renderer.getRenderTarget();
    const shadows=renderer.shadowMap.autoUpdate;
    renderer.getClearColor(clear);
    try{
      scene.background=null;renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.render(scene,mirror);
    }finally{
      renderer.setRenderTarget(last);renderer.setClearColor(clear,alpha);
      renderer.shadowMap.autoUpdate=shadows;scene.background=background;
    }
  }
  return {texture,projection,draw};
}
