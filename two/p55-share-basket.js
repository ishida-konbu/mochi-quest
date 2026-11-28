import {GLTFLoader} from './vendor/GLTFLoader.min.js';
import {InstancedMesh,Matrix4,Group} from './vendor/three.module.min.js';

let loaded;
export function loadShareBasket(){
  if(!loaded){
    const url=new URL('./assets/world/p55-share-basket.glb',import.meta.url);
    loaded=new GLTFLoader().loadAsync(url.href).then(({scene})=>{
      const body=scene.getObjectByProperty('isMesh',true);
      if(!body)throw Error('Missing split-bamboo basket mesh');
      return body;
    }).catch(error=>{loaded=null;throw error;});
  }
  return loaded;
}
// The woven openings occupy less than one pixel in the mid-distance. Keep the
// banded silhouette there and submit one instanced woven mesh for the near market.
export function marketBasketDetail(positions,distant) {
  const group=new Group();group.add(distant);
  let near=null,requested=false,gone=false,retryAt=0;
  group.userData.updateDistance=player=>{
    const reach=near?.visible?20:16;
    const close=positions.some(([x,y,z])=>(x-player.x)**2+(y-player.y)**2+(z-player.z)**2<reach*reach);
    if(close&&!requested&&!near&&performance.now()>retryAt){
      requested=true;
      loadShareBasket().then(({geometry,material})=>{
        if(gone)return;
        near=new InstancedMesh(geometry,material,positions.length);
        positions.forEach(([x,y,z],i)=>near.setMatrixAt(i,new Matrix4().makeTranslation(x,y,z)));
        near.computeBoundingSphere();near.receiveShadow=true;near.visible=false;group.add(near);
      }).catch(()=>{retryAt=performance.now()+60000;}).finally(()=>{requested=false;});
    }
    if(near)near.visible=close;
    distant.visible=!near||!close;
  };
  group.userData.dispose=()=>{
    gone=true;near?.dispose();for(const child of distant.children)child.dispose();
  };
  return group;
}
