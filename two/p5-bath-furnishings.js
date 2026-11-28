import {equipmentOn} from './p5-equipment.js';
import * as T from './vendor/three.module.min.js';
import {bathDimensions} from './p5-bath-profile.js';

// The heater clears the screen rails and the inlet's stone base. Compact
// tiers narrow the hearth, leaving the front of the tub free for entry.
export function bathEquipment(d,record){
  const w=d.width/2,bath=bathDimensions(d,record);
  const r=d.rank===1?.185:d.rank===2?.22:.25;
  const stove={x:w-r-.015,z:bath.screenZ+.095+r,r,height:.443};
  const shelf=[];
  if(d.rank>=3){
    const x=Math.max(d.width*.32,bath.x+bath.rx+.305);
    for(const z of [-.37,.37])for(const u of [-.23,.23]){
      shelf.push({center:[x+u,.34,z],size:[.068,.68,.068],post:true});
    }
    for(const y of [.15,.67])shelf.push({center:[x,y,0],size:[.58,.066,.85]});
  }
  return {
    stove,shelf,pail:record?.bathLayout?{x:-w+.19,z:d.depth/2-.17,r:.13}:{x:-w+.30,z:-d.depth/2+.35,r:.17},
    garden:d.rank===5&&!record?.bathLayout?{x:-w+.96,z:.05,r:.72}:null
  };
}

export function drawBathShelf(b,shelf,joint,pale){
  for(const {center,size,post} of shelf){
    b.box('wood',post?joint:pale,center,size,post?{}:{bevel:.012});
  }
}
function turned(b,kind,tint,c,r,profile){
  const g=new T.LatheGeometry(profile.map(([u,y])=>new T.Vector2(u*r,y)),32);
  g.translate(c.x,0,c.z);b.add(kind,tint,g);g.dispose();
}
export function drawBathFurnishings(b,d,record={}){
  const {stove,pail,garden}=bathEquipment(d,record);
  if(equipmentOn(record,'heater')&&record.bathLayout?.supply!=='spring'){
    const n=32,at=(i,r,y)=>[stove.x+Math.sin(i*2*Math.PI/n)*stove.r*r,y,stove.z+Math.cos(i*2*Math.PI/n)*stove.r*r];
    // Opening through the front wall exposes the recessed fire bed. The
    // lintel is carried by the two cheeks; billet ends sit inside the mouth.
    for(let i=0;i<n;i++){
      const mouth=i<4||i>=n-4,dry='quarryStone',tint=i%3?'#9a8d78':'#a39883';
      const band=(a,c,h,k,kind,color)=>b.face(kind,color,[at(i,a,h),at(i+1,a,h),at(i+1,c,k),at(i,c,k)]);
      band(1,1,0,.053,dry,tint);
      if(!mouth)band(1,.97,.053,.197,dry,tint);
      band(.97,.94,.197,.25,dry,tint);
      band(.94,.76,.25,.272,dry,tint);
      band(.76,.62,.272,.188,'dampStone','#695f51');
      if(mouth){band(1,.63,.053,.052,'quarryStone','#81725f');band(.63,.97,.197,.197,'quarryStone','#776855');}
      if(i===4||i===n-4)b.face(dry,tint,[at(i,1,.053),at(i,.63,.053),at(i,.63,.197),at(i,.97,.197)]);
    }
    b.face('quarryStone','#8a7d69',Array.from({length:n},(_,i)=>at(n-1-i,1,0)));
    turned(b,'forgedIron','#69655c',stove,stove.r,[[.54,.191],[.76,.231],[.90,.314],[.96,.397],[.99,.414],[.98,.438],[.91,stove.height],[.865,.422],[.84,.379],[.69,.302],[.36,.264],[.001,.254]]);
    const scale=stove.r/.25;
    for(let i=0;i<3;i++)b.box('bark','#655044',[stove.x+(i-1)*.067*scale,.081,stove.z+.139*scale],
      [.048*scale,.053,.16*scale],{grain:'z',bevel:.008*scale});
  }
  if(equipmentOn(record,'inlet')){
    const n=16,pt=(i,r,y)=>[pail.x+pail.r*r*Math.sin(i*2*Math.PI/n),y,pail.z+pail.r*r*Math.cos(i*2*Math.PI/n)];
    for(let i=0;i<n;i++){
      const tone=i%3?'#c2a67e':'#af926e';
      const band=(a,r,c,q,kind,color)=>b.face(kind,color,[pt(i,r,a),pt(i+1,r,a),pt(i+1,q,c),pt(i,q,c)],{grain:'y',seed:i});
      band(.007,.77,.259,1,'planedWood',tone);band(.259,1,.269,.973,'cutTimber',tone);
      band(.269,.973,.269,.885,'cutTimber',tone);band(.269,.885,.041,.71,'dampWood',tone);
      for(const h of [.066,.205]){
        const r=.77+.23*(h-.007)/.252;band(h,r+.017,h+.013,r+.03,'forgedIron','#817563');
      }
    }
    b.face('dampWood','#a58a67',Array.from({length:n},(_,i)=>pt(i,.716,.04)),{grain:'z'});
    for(let j=0;j<20;j++){
      const mark=i=>[pail.x+pail.r*.92*Math.cos(i*Math.PI/20),.247+.21*Math.sin(i*Math.PI/20),pail.z];
      b.beam('culmSkin','#ac9869',mark(j),mark(j+1),.017,.021);
    }
  }
  if(!garden)return;
  turned(b,'quarryStone','#939086',garden,garden.r,[[.05,.04],[.66,.04],[.94,.23],[1,.39],[.88,.41],[.76,.28],[.2,.21]]);
  turned(b,'gardenWater','#8aaba4',garden,garden.r,[[.001,.278],[.76,.278]]);
  for(let i=0;i<11;i++){
    const a=i*2.39996,r=.83+Math.sqrt((i+.5)/11)*.25;
    const g=new T.IcosahedronGeometry(1,1);
    g.scale(.12+(i%3)*.032,.08+(i%4)*.021,.18);
    g.rotateY(a);g.translate(garden.x+Math.sin(a)*r,.065,garden.z+Math.cos(a)*r);b.add('stone',i%3?'#888c7d':'#777b6c',g);g.dispose();
  }
}
