import {frameRoof} from './p55-frame-roof-section.js';
import {coverAppearance,crownAt} from './p55-roof-courses.js';
import {roofSection} from './p5-build-roof.js';

export function ornamentMount(name){
  if(/鳥居.*門|鳥居風庭飾り/.test(name))return 'garden';
  if(/鴟尾/.test(name))return 'ridge';
  if(/軒丸瓦|軒先飾り|蓮華文瓦/.test(name))return 'eave';
  return null;
}
export function roofSockets(d,bay,mount,materials=d.bom,record){
  if(!materials.templeTile&&!materials.roofTile)return [];
  const r=record?.frame?frameRoof(d,record.frame):roofSection(d,bay),points=[];
  if(mount==='ridge'&&record?.frame?.roof==='skirt')return [];
  if(mount==='ridge'){
    if(!r.nearRidge || -r.cz<r.back || -r.cz>=r.front)return [];
    const half=r.ridgeHalf-.14;
    for(const sign of [-1,1]){
      const x=sign*half-r.cx,z=-r.cz;
      if(x>=r.left&&x<=r.right){
        const dy=d.coverType==='gardenTile'?crownAt(coverAppearance(d.coverType,d),r,x,z):r.height(x,z)+.11;
        points.push({x,z,dy,yaw:sign*Math.PI/2});
      }
    }
  }else if(mount==='eave'){
    for(const side of [-1,1]){
      const z=side<0?r.back:r.front;
      if(Math.abs(Math.abs(z+r.cz)-r.halfZ)<.01)points.push({x:0,z,dy:r.height(0,z)-.028,yaw:side>0?0:Math.PI});
    }
  }
  return points;
}
export function drawRoofOrGardenOrnament(b,d){
  const mount=ornamentMount(d.name);
  if(!mount)return false;
  const red='#b35c44',heart='#9b483c',coal='#4d5457',tile='#7a8181',highlight='#a4aaa2';
  const face=(c,points,finish='firedTile')=>b.face(finish,c,points);
  if(mount==='garden'){
    const k=d.width/2.48;
    function post(x){
      const n=14;
      for(let j=0;j<n;j++){
        const joint=(a,y,r)=>[(x*(1-.02*y)+r*Math.cos(a))*k,y*k,r*Math.sin(a)*k];
        for(const [a,c,r,s,col] of [[0,.12,.158,.163,'#8b8d83'],[.12,.32,.115,.112,coal],[.32,2.07,.105,.086,red],[2.07,2.14,.114,.114,heart]]){
          face(col,[joint(j*2*Math.PI/n,a,r),joint((j+1)*2*Math.PI/n,a,r),joint((j+1)*2*Math.PI/n,c,s),joint(j*2*Math.PI/n,c,s)],a===0?'quarryStone':'urushi');
        }
      }
    }
    post(-.82);post(.82);
    const bar=(x,y,z,w,h,t,c)=>b.box('urushi',c,[x*k,y*k,z*k],[w*k,h*k,t*k],{grain:'x',bevel:.010*k});
    bar(0,1.68,0,2.05,.106,.12,red);bar(0,1.91,0,.095,.39,.09,heart);
    bar(0,2.14,0,2.14,.123,.16,red);
    for(let i=0;i<12;i++){
      const x=-1.24+2.48*i/12,z=x+2.48/12;
      const h=u=>2.224+.084*(Math.abs(u)/1.24)**3;
      b.beam('urushi',coal,[x*k,h(x)*k,0],[z*k,h(z)*k,0],.094*k,.201*k,{bevel:.008*k});
    }
    return true;
  }
  if(mount==='eave'){
    const radius=.128;
    for(let i=0;i<32;i++){
      const a=2*Math.PI*i/32,z=2*Math.PI*(i+1)/32;
      const edge=(t,v,r)=>[r*Math.sin(t),r*Math.cos(t),v];
      face(tile,[edge(a,-.08,radius),edge(z,-.08,radius),edge(z,.046,radius),edge(a,.046,radius)]);
      face(coal,[[0,0,.047],edge(a,.047,radius),edge(z,.047,radius)]);
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,petal=(radius,dx)=>[radius*Math.sin(a)+dx*Math.cos(a),radius*Math.cos(a)-dx*Math.sin(a),.056];
      face(highlight,[petal(.017,0),petal(.061,.024),petal(.102,0),petal(.061,-.024)]);
    }
    return true;
  }
  // A curved fired-clay tail, seated astride the ridge; overlapping flutes
  // remain visible from the court and from the side of the pavilion.
  b.box('firedTile',coal,[0,.055,0],[.30,.11,.32],{bevel:.026});
  const profile=[[.085,-.002,.144,.13],[.16,-.024,.158,.12],[.32,-.054,.145,.105],[.51,-.11,.112,.087],[.68,-.18,.073,.059],[.80,-.275,.021,.022]];
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<16;i++){
    const p=(row,idx)=>{
      const [y,z,rx,rz]=profile[row],a=2*Math.PI*idx/16;
      return [rx*Math.cos(a),y,z+rz*Math.sin(a)];
    };
    face(i%4?tile:highlight,[p(j,i),p(j,i+1),p(j+1,i+1),p(j+1,i)]);
  }
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const q=profile[i+1];
    b.beam('firedTile',highlight,[side*(q[2]+.002),q[0]-.06,q[1]+.078],[side*(q[2]+.004),q[0]+.034,q[1]-.068],.017,.021,{bevel:.005});
  }
  return true;
}
