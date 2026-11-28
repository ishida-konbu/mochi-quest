import * as T from './vendor/three.module.min.js';
import { createCraftModel, disposeCraftModel } from './living-craft-art.js';

const width=300, height=172;
const pictures=new Map(), jobs=new Map();
let renderer,scene,camera,idleTimer,running=false;
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));

function prepareStudio(){
  if(renderer && !renderer.getContext().isContextLost())return;
  renderer?.dispose();
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:false});
  renderer.localClippingEnabled=true;
  renderer.setSize(width,height,false);
  renderer.setClearColor(0,0);
  scene=new T.Scene();
  camera=new T.OrthographicCamera(-1,1,1,-1,.01,12);
  scene.add(new T.HemisphereLight(0xfff6e4,0x95846d,1.76));
  const lamp=new T.DirectionalLight(0xffeed5,2.2);
  lamp.position.set(-2,4,3);scene.add(lamp);
}

function awaitingPigment(object){
  let pending=false;
  object.traverseVisible(part=>{
    if(!part.isMesh)return;
    for(const material of [].concat(part.material)){
      for(const map of [material.map,material.bumpMap,material.roughnessMap]){
        if(map && !(map.image?.width>1))pending=true;
      }
    }
  });
  return pending;
}

function frameServing(model){
  // Both the traditional and the freeform studies put their food on a vessel
  // with a measured floor height. The bag illustration depicts just the food.
  for(const child of model.children)if(Number.isFinite(child.userData.floor))child.visible=false;
  model.updateMatrixWorld(true);
  camera.position.set(.76,1.16,2.46);
  camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  const bounds=new T.Box3(),point=new T.Vector3(),toView=new T.Matrix4();
  model.traverseVisible(part=>{
    if(!part.isMesh)return;
    toView.multiplyMatrices(camera.matrixWorldInverse,part.matrixWorld);
    for(let i=0;i<part.geometry.attributes.position.count;i++){
      part.getVertexPosition(i,point);
      bounds.expandByPoint(point.applyMatrix4(toView));
    }
  });
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const half=Math.max(.015,size.y/2,size.x*height/width/2)*1.14;
  camera.left=center.x-half*width/height;camera.right=center.x+half*width/height;
  camera.bottom=center.y-half;camera.top=center.y+half;
  camera.updateProjectionMatrix();
}

function copy(target,source) {
  target.getContext('2d').drawImage(source,0,0);
  target.dataset.serving='ready';
}

async function develop(job) {
  const {key,recipe,targets,sectioned}=job;
  if(!targets.some(c=>c.isConnected))return;
  prepareStudio();
  const model=createCraftModel(recipe,{sectioned});
  if(!model)return;
  try {
    frameServing(model);
    scene.add(model);
    const deadline=performance.now()+4000;
    while(awaitingPigment(model) && performance.now()<deadline){
      if(!targets.some(c=>c.isConnected))return;
      await new Promise(resolve=>setTimeout(resolve,70));
    }
    renderer.render(scene,camera);
    const master=document.createElement('canvas');
    master.width=width;master.height=height;
    copy(master,renderer.domElement);
    // If a slow atlas is still loading, this opening gets the model's pigment.
    // A later visit will retry the photograph rather than cache the placeholder.
    if(!awaitingPigment(model)){
      if(pictures.size>=32)pictures.delete(pictures.keys().next().value);
      pictures.set(key,master);
    }
    for(const target of targets)if(target.isConnected)copy(target,master);
  } finally {
    scene.remove(model);
    disposeCraftModel(model);
  }
}

async function drain(){
  if(running)return;
  running=true;clearTimeout(idleTimer);
  try {
    while(jobs.size){
      // Let the book open immediately and yield between distinct recipes.
      await frame();
      const job=jobs.values().next().value;
      try{await develop(job);}
      catch(error){
        for(const target of job.targets){
          if(!target.isConnected)continue;
          const message=document.createElement('span');
          message.className='bag-caption';message.textContent='見本を表示できません';
          target.replaceWith(message);
        }
        console.warn('素材袋の餅の見本を描けませんでした。',error);
      } finally {jobs.delete(job.key);}
    }
  } finally {
    running=false;
    idleTimer=setTimeout(()=>{
      renderer?.dispose();renderer?.forceContextLoss();
      renderer=scene=camera=undefined;
    },6000);
  }
}

export function servingPicture(recipe,sectioned=false){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;canvas.setAttribute('aria-hidden','true');
  const key=JSON.stringify([recipe,sectioned]),saved=pictures.get(key);
  if(saved){copy(canvas,saved);return canvas;}
  if(!jobs.has(key))jobs.set(key,{key,recipe,sectioned,targets:[]});
  jobs.get(key).targets.push(canvas);
  void drain();
  return canvas;
}
