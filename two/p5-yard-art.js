import * as T from './vendor/three.module.min.js';
import {marketsForWorld,workshopsForWorld,marketNodesForWorld,siteOccupied} from './p5-sites.js';
import {dressMarketBays,marketBasketGoods} from './p5-market-art.js';
import {canTrade} from './p5-trade.js';
import {localVisible} from './p5-lessons.js';
import {P5_RESOURCES} from './p5-resources.js';
import {plotStatus} from './p5-farming.js';
import {createRegionalKitchen} from './p5-cooking-kitchen.js';
import {worktopPoint} from './living-layout.js';
import {marketBasketDetail} from './p55-share-basket.js';
import {cropPatch} from './p5-crop-art.js';

const wood=new T.BoxGeometry(1,1,1);
const hoop=new T.TorusGeometry(.29,.012,6,28);
const basket=new T.LatheGeometry([[.18,0],[.22,.03],[.28,.28],[.306,.40],[.296,.409],[.27,.37],[.187,.052]].map(p=>new T.Vector2(...p)),28);
function wicker(){
  const a=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const warp=(i>>3)%2===(j>>3)%2, u=(warp?i:j)%8,shade=(Math.sin(u*Math.PI/7)*24-12)+(warp?8:-4);
    const n=(j*64+i)*4;a.set([180+shade,143+shade,90+shade,255],n);
  }
  const t=new T.DataTexture(a,64,64);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,2);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;
}
const weave=new T.MeshStandardMaterial({map:wicker(),color:0xffe4ab,roughness:.94,side:T.DoubleSide});
const pigment=new T.MeshStandardMaterial({color:0xffffff,roughness:.83}),metal=new T.MeshStandardMaterial({color:0x675641,roughness:.58});
const labels=new Map();
function sign(text){
  if(!labels.has(text)){
    const c=document.createElement('canvas');c.width=384;c.height=96;const ctx=c.getContext('2d');
    ctx.fillStyle='#e8d4aa';ctx.fillRect(0,0,384,96);
    ctx.strokeStyle='#aa8b5d';ctx.lineWidth=4;ctx.strokeRect(5,6,374,84);
    ctx.fillStyle='#483725';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 39px serif';ctx.fillText(text,192,47,349);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    labels.set(text,new T.MeshStandardMaterial({map:t,roughness:.97,side:T.DoubleSide}));
  }
  return labels.get(text);
}
const plaque=new T.PlaneGeometry(1.05,.263);
function instances(parent,geom,mat,entries){
  if(!entries.length)return;
  const m=new T.InstancedMesh(geom,mat,entries.length),d=new T.Object3D();
  entries.forEach(([x,y,z,w,h,l,color,a=0,b=0],i)=>{
    d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(a,b,0);d.updateMatrix();m.setMatrixAt(i,d.matrix);
    if(color)m.setColorAt(i,new T.Color(color));
  });m.receiveShadow=true;m.computeBoundingSphere();parent.add(m);
}
function yard(s,introduced){
  const root=new T.Group(),poles=[];
  root.add(createRegionalKitchen(s));
  const c=s.counter,foot=worktopPoint({...c,yaw:s.yaw},.64,-.65),ground=s.floorY(foot.x,foot.z);
  const board=new T.Mesh(plaque,sign(introduced?s.name:'取次所'));
  board.position.set(foot.x,ground+.88,foot.z);board.rotation.y=s.yaw;board.scale.setScalar(1.45);root.add(board);
  poles.push([board.position.x,ground+.43,board.position.z,.08,.86,.08,'#72563d']);
  instances(root,wood,pigment,poles);
  return root;
}
function market(s,world){
  const root=new T.Group(),baskets=[],bands=[],poles=[];
  const nodes=marketNodesForWorld(world).filter(n=>n.region===s.region);
  dressMarketBays(s,root);
  if(nodes.length)root.add(marketBasketGoods(nodes));
  for(const n of nodes){
    const {x,z,y}=n.basket,r=P5_RESOURCES[n.resource];
    baskets.push([x,y,z,1,1,1]);
    bands.push([x,y+.39,z,1,1,1,null,Math.PI/2],[x,y+.17,z,.84,.84,1,null,Math.PI/2]);
    const yaw=Math.atan2(n.x-x,n.z-z),sx=Math.sin(yaw),sz=Math.cos(yaw);
    const marker=new T.Mesh(plaque,sign(r.name));marker.position.set(x-sx*.32,y+.70,z-sz*.32);
    marker.rotation.set(-.13,yaw,0,'YXZ');if(n.compact)marker.scale.x=.69;root.add(marker);
    poles.push([x-sx*.34,y+.34,z-sz*.34,.055,.68,.05,'#83633e']);
  }
  if(baskets.length){
    const distant=new T.Group();
    instances(distant,basket,weave,baskets);instances(distant,hoop,metal,bands);
    const detail=marketBasketDetail(baskets,distant);root.add(detail);
    root.userData.updateDistance=detail.userData.updateDistance;
  }
  instances(root,wood,pigment,poles);return root;
}
export function createRegionalScenery(scene){
  const groups=new Map();
  function dispose(group){
    scene.remove(group);
    for(const child of [...group.children]){
      if(child.userData.dispose)child.userData.dispose();
      else if(child.isInstancedMesh)child.dispose();
    }
  }
  function update(world,p){
    if(!world)return;
    const used=new Set();
    function add(id,create){used.add(id);if(!groups.has(id)){const g=create();groups.set(id,g);scene.add(g);}groups.get(id).userData.updateDistance?.(p);}
    for(const s of workshopsForWorld(world))if(Math.hypot(p.x-s.x,p.z-s.z)<65&&!siteOccupied(s,world.structures)){
      const introduced=localVisible(world,s.region,s.region);
      add(s.id+'-'+s.x+'-'+introduced,()=>yard(s,introduced));
    }
    for(const s of marketsForWorld(world))if(canTrade(world,s.region)&&Math.hypot(p.x-s.x,p.z-s.z)<65){
      add(s.sceneryKey??s.id,()=>market(s,world));
    }
    for(const plot of world.plots)if(Math.hypot(p.x-plot.x,p.z-plot.z)<65){
      const v=plotStatus(plot,world.worldMinute),stage=Math.min(4,Math.floor(4*v.growth/v.needed));
      add(plot.id+'-'+stage+'-'+v.dry,()=>cropPatch(plot,stage,!v.dry));
    }
    for(const [id,g] of groups)if(!used.has(id)){dispose(g);groups.delete(id);}
  }
  return {update};
}
