import * as T from './vendor/three.module.min.js';
import { ISE_BRIDGE, ISE_BRIDGE_TIMBER, ISE_DECK, ISE_NAME, iseBridgeDeckHeight, iseBridgePostOffset } from './ise-landscape.js';
import { sculpture } from './pilgrimage-pigment.js';

const cedar=['#97714c','#a88155','#987851','#b28d60','#92704e'];

export function createIseBridge(groundAt) {
  const {x,z,width,length}=ISE_BRIDGE;
  const {thickness,planks,plankGap,railOffset,railHeight,railDepth,railHalfWidth,railOverhang,
    postCount,postSize,postBottom,postTop,capSize,capDepth,capTop,bents,pileSize,sill}=ISE_BRIDGE_TIMBER;
  const riseAt=u=>iseBridgeDeckHeight(x+u)-ISE_DECK;
  const bridge=sculpture();

  function curvedBox(color,u,y,v,span,height,depth,segments) {
    const geometry=new T.BoxGeometry(span,height,depth,segments);
    const coords=geometry.attributes.position;
    for(let i=0;i<coords.count;i++)coords.setY(i,coords.getY(i)+riseAt(u+coords.getX(i)));
    geometry.computeVertexNormals();
    bridge.add(geometry,color,u,y,v);
    geometry.dispose();
  }

  // Keep the original gaps and square edges while the board tops follow the walking surface.
  const stride=length/planks;
  for(let i=0;i<planks;i++)
    curvedBox(cedar[i%cedar.length],(i+.5)*stride-length/2,-thickness/2,0,stride-plankGap,thickness,width,2);

  for(const side of [-1,1]){
    const v=side*railOffset;
    curvedBox('#816045',0,-.32,v,length,.36,.22,44);
    curvedBox('#764f33',0,railHeight-railDepth/2,v,length+2*railOverhang,railDepth,2*railHalfWidth,45);
    curvedBox('#a98055',0,.53,v,length,.103,.12,44);
    for(let i=0;i<postCount;i++){
      const u=iseBridgePostOffset(i),deck=riseAt(u);
      bridge.box('#9d7754',u,deck+(postTop+postBottom)/2,v,postSize,postTop-postBottom,postSize);
      bridge.box('#6d523c',u,deck+capTop-capDepth/2,v,capSize,capDepth,capSize);
    }
    for(const u of bents){
      const bottom=groundAt(x+u,z+v)-ISE_DECK-.20,top=riseAt(u);
      bridge.box('#7c654d',u,(bottom+top)/2,v,pileSize,top-bottom,pileSize);
    }
    bridge.box('#aaa99a',side*(length/2-sill.inset),sill.top-sill.height/2,0,
      sill.length,sill.height,width+2*sill.overhang);
  }

  const crossing=new T.Mesh(bridge.finish(),new T.MeshLambertMaterial({vertexColors:true}));
  crossing.name=ISE_NAME+'の木橋';
  crossing.position.set(x,ISE_DECK,z);
  crossing.castShadow=crossing.receiveShadow=true;
  return crossing;
}
