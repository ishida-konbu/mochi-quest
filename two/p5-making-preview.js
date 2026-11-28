import * as T from './vendor/three.module.min.js';
import {regionalGeometry,planPreview} from './p5-build-art.js';
import {homesteadFinish} from './homestead-pigment.js';
import {createRegionalKitchen} from './p5-cooking-kitchen.js';
import {kitchenSite} from './p5-installation.js';

let renderer,lastStudy;
function makeStudyModel(def){
  const item=def.part==='package'?planPreview(def):new T.Mesh(regionalGeometry(def.id),homesteadFinish());
  let kitchen;
  if(def.part==='kitchen'){
    kitchen=createRegionalKitchen(kitchenSite({kind:def.id,id:'sample',x:0,y:0,z:0,yaw:0,regionId:def.region}));
    item.add(kitchen);
  }
  item.userData.dispose=()=>{
    kitchen?.userData.dispose?.();
    item.userData.disposeKitchens?.();
  };
  return item;
}
export function makingPreview(canvas,def,shared,site,remote=false){
  if(site && shared?.showWorkPreview){
    const model=makeStudyModel(def);
    if(shared.showWorkPreview({site,model,kind:'making',label:def.name,remote})){
      canvas.hidden=true;
      return;
    }
    model.userData.dispose();
  }
  if(!renderer)renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  lastStudy?.userData.dispose();
  const scene=new T.Scene(),item=makeStudyModel(def);lastStudy=item;
  scene.add(item,new T.HemisphereLight(0xfff4db,0x969c96,1.8));
  const light=new T.DirectionalLight(0xffedde,2.1);light.position.set(-4,7,3);scene.add(light);
  const bounds=new T.Box3().setFromObject(item),centre=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const radius=Math.max(.22,Math.hypot(size.x,size.z)/2,size.y*.58);
  const camera=new T.OrthographicCamera(-2,2,1,-1,.01,radius*10+10);
  let angle=.54,tilt=.43;
  function paint(){
    if(!canvas.isConnected)return;
    const width=canvas.clientWidth||320,height=canvas.clientHeight||160,aspect=width/height;
    renderer.setSize(width*1.4,height*1.4,false);renderer.setClearColor(0xeae2cd,0);
    const half=Math.max(radius*1.17/aspect,(radius*Math.sin(tilt)+size.y*.5*Math.cos(tilt))*1.15);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
    camera.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(radius*4+2).add(centre);
    camera.lookAt(centre);renderer.render(scene,camera);
    canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height;
    canvas.getContext('2d').drawImage(renderer.domElement,0,0);
  }
  canvas.tabIndex=0;canvas.style.touchAction='pan-y';
  canvas.setAttribute('aria-label',def.name+'の立体見本。横にドラッグ、または左右の矢印キーで回転します。');
  canvas.onpointerdown=e=>{if(e.isPrimary){canvas.setPointerCapture(e.pointerId);}};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle-=e.movementX*.014;tilt=T.MathUtils.clamp(tilt+e.movementY*.007,.12,1.25);paint();}};
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();angle+=e.key==='ArrowRight'?.24:-.24;paint();}};
  requestAnimationFrame(paint);
}
