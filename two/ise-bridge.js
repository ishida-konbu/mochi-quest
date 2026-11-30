import * as T from './vendor/three.module.min.js';
import { ISE_BRIDGE, ISE_BRIDGE_TIMBER, ISE_DECK, ISE_NAME, iseBridgeDeckHeight } from './ise-landscape.js';
import { sculpture } from './pilgrimage-pigment.js';

const paleHinoki=['#dfc79d','#e0cba6','#d8bf95','#e4cfaa','#dcc29a','#e5cea2'];
const caps=['#5c6050','#565747','#696958','#51594b'];
const woodGrainSize=192;

function hinokiGrain() {
  const size=woodGrainSize, pixels=new Uint8Array(size*size*4);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size,v=j/size;
    const seam=.018*Math.sin(v*2*Math.PI)+.010*Math.sin(v*5*Math.PI+u*7);
    const rings=(u+seam)*2*Math.PI;
    const summerwood=(.5+.5*Math.sin(rings*19+.64*Math.sin(rings*4+v*2)))**5;
    const fine=.5+.5*Math.sin(81*rings-.9*Math.cos(13*rings+5*v));
    const damp=.5+.5*Math.cos(4*rings+1.4*Math.sin(v*Math.PI*2));
    const brightness=Math.round(254-15*summerwood-5*fine-3*damp);
    const p=(j*size+i)*4;
    pixels[p]=brightness;pixels[p+1]=brightness-1;pixels[p+2]=brightness-3;pixels[p+3]=255;
  }
  const tex=new T.DataTexture(pixels,size,size);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

function timberBatch(deckAt) {
  const pos=[],norm=[],uv=[],colors=[],faces=[];
  const turn=new T.Matrix4(), point=new T.Vector3(), normal=new T.Vector3(), color=new T.Color();
  function timber(tint,x,y,z,length,height,width,{followDeck=false,run='vertical',angle=0,steps=1}={}) {
    const box=new T.BoxGeometry(length,height,width,steps);
    const {position,normal:n,uv:grain}=box.attributes;
    const first=pos.length/3;
    const offset=Math.sin(x*12.735+z*2.923+y*7.152)*.45;
    if(followDeck){
      for(let i=0;i<position.count;i++)position.setY(i,position.getY(i)+deckAt(x+position.getX(i)));
      box.computeVertexNormals();
    }
    color.set(tint);turn.makeRotationX(angle);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(turn);
      normal.fromBufferAttribute(n,i).transformDirection(turn);
      pos.push(point.x+x,point.y+y,point.z+z);
      norm.push(normal.x,normal.y,normal.z);
      colors.push(color.r,color.g,color.b);
      const u=grain.getX(i),v=grain.getY(i);
      // Every member carries growth rings across the short grain and streaks
      // running the whole length of the board, beam or upright.
      if(run==='length')uv.push(offset+v*height*.82,u*length*.18);
      else uv.push(offset+u*length*.95,v*(run==='plank'?width:height)*.37);
    }
    for(const i of box.index.array)faces.push(i+first);
    box.dispose();
  }
  function finish(){
    const g=new T.BufferGeometry();
    for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',colors,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(faces);
    return g;
  }
  return {timber,finish};
}

export function createIseBridge(groundAt) {
  const {x,z,width,length}=ISE_BRIDGE;
  const {thickness,railOffset,railHeight,bents,pileOffsets,pileSize}=ISE_BRIDGE_TIMBER;
  const deckAt=u=>iseBridgeDeckHeight(x+u)-ISE_DECK;
  const root=new T.Group();
  root.name=ISE_NAME+'の木橋';
  root.position.set(x,ISE_DECK,z);
  const {timber,finish}=timberBatch(deckAt);
  const metal=sculpture(), stone=sculpture();

  // The top of each plank follows the walking profile. Adjoining pale
  // boards meet at hairline joints without opening the floor to the river.
  const planks=64, plank=length/planks;
  for(let i=0;i<planks;i++){
    const u=(i+.5)*plank-length/2;
    timber(paleHinoki[i%6],u,-thickness/2,0,plank,thickness,width,{followDeck:true,run:'plank',steps:2});
  }
  for(const v of [-railOffset,...pileOffsets,0,railOffset]){
    const edge=Math.abs(v)===railOffset;
    timber(edge?'#b09166':'#977957',0,-thickness-.165,v,length,.33,edge?.28:.34,
      {followDeck:true,run:'length',steps:44});
    if(edge)timber('#cfb289',0,-.217,v,length,.16,.32,{followDeck:true,run:'length',steps:44});
  }

  const finial=new T.LatheGeometry([
    [.0,0],[.108,0],[.121,.024],[.120,.049],[.099,.066],[.089,.100],[.093,.128],
    [.123,.162],[.126,.193],[.116,.223],[.084,.255],[.048,.281],[.028,.315],[0,.343],
  ].map(([u,v])=>new T.Vector2(u,v)),18);
  for(const side of [-1,1]){
    const v=side*railOffset;
    timber('#d0b184',0,.205,v,length,.17,.22,{followDeck:true,run:'length',steps:44});
    timber('#d7bb92',0,.655,v,length,.123,.125,{followDeck:true,run:'length',steps:44});
    timber('#c9ac82',0,railHeight-.096,v,length,.192,.25,{followDeck:true,run:'length',steps:44});
    timber('#e2c79b',0,railHeight-.024,v,length,.048,.265,{followDeck:true,run:'length',steps:44});
    for(let i=0;i<8;i++){
      const u=(i/7-.5)*(length-.27), y=deckAt(u);
      timber('#d7bb90',u,y+.6,v,.26,1.28,.26);
      timber('#bb9b73',u,y+.105,v,.285,.16,.282);
      metal.add(finial,caps[i%4],u,y+1.224,v);
    }
    for(let i=0;i<7;i++)for(let j=1;j<=4;j++){
      const u=((i+j/5)/7-.5)*(length-.27),y=deckAt(u);
      timber(paleHinoki[(i+j)%6],u,y+.62,v,.092,.91,.103);
    }
  }

  // Keyaki piles sit at four transverse bents. Broad crossheads are wedged
  // into the columns above the water, under the longer hinoki stringers.
  for(const u of bents){
    const y=deckAt(u),bearer=y-thickness-.35;
    timber('#a08261',u,bearer,0,.38,.31,width-.17);
    for(const v of pileOffsets){
      const bottom=groundAt(x+u,z+v)-ISE_DECK-.20, top=y-thickness;
      timber('#947551',u,(bottom+top)/2,v,pileSize,top-bottom,pileSize);
      timber('#aa8c69',u,bearer-.26,v,pileSize+.045,.14,pileSize+.045);
      timber('#9a7a57',u,bearer-.40,v*.83,.179,1.18,.18,{angle:-Math.sign(v)*.51});
      for(const side of [-1,1])timber('#806145',u+side*.208,bearer+.008,v,.065,.136,.17);
    }
  }

  // Sills retain the boards at the two unchanged landings. Joints in their
  // stone footing remain legible when approached from the riverbank.
  for(const side of [-1,1]){
    const u=side*(length/2-.23);
    timber('#c4a57e',u,-.215,0,.43,.225,width+.02);
    for(let row=0;row<2;row++)for(let i=0;i<7;i++){
      const v=(i-3)*.78+(row===0?.027:-.027);
      stone.box(['#999285','#a9a093','#a39d8d'][(i+row)%3],u,-.50-row*.25,v,.66,.238,.761);
    }
  }

  const wood=new T.Mesh(finish(),new T.MeshStandardMaterial({vertexColors:true,map:hinokiGrain(),roughness:.91}));
  const giboshi=new T.Mesh(metal.finish(),new T.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.58}));
  const sill=new T.Mesh(stone.finish(),new T.MeshLambertMaterial({vertexColors:true}));
  wood.name='檜の橋板・高欄と欅の橋脚';giboshi.name='高欄の擬宝珠';sill.name='橋台の石積み';
  for(const mesh of [wood,giboshi,sill]){
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }
  return root;
}
