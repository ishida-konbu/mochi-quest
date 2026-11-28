import * as T from './vendor/three.module.min.js';

import {marketSheets} from './p55-market-stock.js';

const tau=Math.PI*2, spiral=2.399963, zero=[0,0,0], cube=new T.BoxGeometry(), grain=new T.OctahedronGeometry(1);
const lathe=(rings,segments)=>new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),segments);
const mound=lathe(Array.from({length:23},(_,i)=>{
  const r=1-i/22;
  return [Math.max(.001,r),1-r*r];
}),56);
const chestnut=lathe([[.05,-.65],[.64,-.62],[.91,-.40],[1,-.13],[.88,.27],[.62,.62],[.25,.91],[.04,1.13]],15);
const lotus=new T.SphereGeometry(1,8,5);
const wrinkle=new T.SphereGeometry(1,20,10);
const seamPeach=new T.SphereGeometry(1,20,13);
const petals=new T.Shape();
petals.moveTo(0,0);petals.bezierCurveTo(-.26,.16,-.64,.63,-.42,.93);
petals.quadraticCurveTo(-.24,1.09,0,.88);petals.quadraticCurveTo(.22,1.08,.40,.94);
petals.bezierCurveTo(.64,.72,.32,.17,0,0);
const petal=new T.ShapeGeometry(petals,4);
petal.rotateX(-Math.PI/2);
// Baked relief and vertex washes distinguish the shell suture, the pale
// basal scar of a chestnut and the crease over the shoulder of a peach.
function sculpt(geometry,shape) {
  const positions=geometry.attributes.position,colors=[];
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    const [px,py,pz,shade]=shape(x,y,z);
    positions.setXYZ(i,px,py,pz);colors.push(...shade);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
}
sculpt(wrinkle,(x,y,z)=>{
  const a=Math.atan2(z,x),equator=Math.sqrt(Math.max(0,1-y*y));
  const ridge=Math.cos(8*a+1.25*Math.sin(y*6)+.45*Math.cos(11*y+a))*equator;
  const seam=Math.exp(-30*z*z)*equator,relief=1+.095*ridge+.10*seam;
  const shade=.89+.14*ridge+.12*seam;
  return [x*relief,y,z*relief,[shade,shade*.98,shade*.91]];
});
sculpt(chestnut,(x,y,z)=>[x+.09*Math.max(0,y)**2,y,z*(z>0?.89:.73),
  y<-.38?[1.30,1.59,1.69]:y>.90?[.72,.77,.71]:[1,1,1]]);
sculpt(seamPeach,(x,y,z)=>{
  const crease=Math.exp(-22*x*x)*Math.max(0,z)*(.76+.24*y);
  return [x,y+.13*Math.max(0,-y)**3,z*(1-.22*crease),[1,.98-.22*crease,.98-.14*crease]];
});
sculpt(petal,(x,y,z)=>[x,y+.16*x*x+.12*Math.sin(-z*Math.PI),z,[1,.80+.18*-z,.89+.10*-z]]);
const sample=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n);};
sculpt(mound,(x,y,z)=>{
  const grit=sample(Math.round(x*256)+Math.round(z*255)*337),tone=.86+.26*grit;
  return [x,y+.021*(grit-.5),z,[tone,tone,tone]];
});
function stamp(form,geometry,position,scale,tint,rotation=zero,tile='rice'){
  const start=form.c.length;
  form.draw(geometry,position,scale,tint,rotation,tile);
  const wash=geometry.attributes.color?.array;
  if(wash)for(let i=0;i<wash.length;i++)form.c[start+i]*=wash[i];
}
const surfaceHeight=r=>.928+.082*(1-r*r);
function fineGoods(form,ware,tint) {
  const salt=ware==='salt',sesame=ware==='sesame';
  stamp(form,mound,[-.31,.928,.075],[.251,.082,.203],tint);
  const palette=salt?['#fff9e8','#e2dcca','#eee8d9']:sesame?['#27241f','#776b5b','#938773']:['#ac7c3c','#e1c68b','#f1dc9c'];
  for(let i=0;i<330;i++){
    const a=i*spiral+.17*sample(i),r=Math.sqrt((i+.5)/330);
    const x=-.31+.251*r*Math.cos(a),z=.075+.203*r*Math.sin(a);
    const size=(salt?.0054:sesame?.0041:.0027)*(.65+.87*sample(i+1));
    const scale=salt?[size*1.3,size*.80,size]:sesame?[size*1.45,size*.39,size*.68]:[size,size*.73,size];
    stamp(form,salt?cube:grain,[x,surfaceHeight(r),z],scale,palette[i%3],[sample(i)*.6,a,.15]);
  }
}
function blossoms(form,tint) {
  stamp(form,mound,[-.31,.905,.075],[.231,.047,.185],'#a66d75');
  for(let i=0;i<36;i++){
    const a=i*spiral,r=Math.sqrt((i+.5)/36),x=-.31+.21*r*Math.cos(a),z=.075+.164*r*Math.sin(a);
    const y=.918+.052*(1-r*r),len=.024+.010*sample(i),tilt=.19+.55*sample(i+3);
    for(let k=0;k<5;k++){
      const angle=a+k*tau/5;
      stamp(form,petal,[x,y,z],[len,len,len],k%2?tint:'#dda2a7',[tilt,angle,0,'YXZ']);
    }
    stamp(form,grain,[x,y+.002,z],[.004,.002,.004],'#d3ac70');
  }
}
function nutsAndSeeds(form,ware,tint) {
  const small=ware==='lotus',nut=ware==='nuts',geo=small?lotus:nut?wrinkle:chestnut;
  const counts=small?[48,37,24]:[21,17,11];
  for(const [layer,count] of counts.entries())for(let i=0;i<count;i++){
    const a=i*spiral+layer*1.61,r=Math.sqrt((i+.5)/count)*(1-layer*.23);
    const x=-.31+.224*r*Math.cos(a),z=.075+.176*r*Math.sin(a);
    const size=(small?.016:.032)*(.84+.25*sample(i)),y=.880+layer*(small?.026:.040)+.038*r*r;
    const shape=small?[size*.86,size*1.14,size*.86]:nut?[size,size*1.13,size*.93]:[size*1.16,size,size];
    const pitch=(sample(i+7)-.45)*(small?2.2:1.35);
    const rotation=[pitch,a,.07,'YXZ'];
    stamp(form,geo,[x,y,z],shape,tint,rotation);
    if(small){
      const axis=1.06*size,along=axis*Math.sin(pitch);
      stamp(form,grain,[x+along*Math.sin(a),y+axis*Math.cos(pitch),z+along*Math.cos(a)],[.0028,.0019,.0028],'#917244',rotation);
    }
  }
}
export function fillMarketBowl(form,ware,tint) {
  if(['grain','sesame','salt'].includes(ware))return fineGoods(form,ware,tint);
  if(ware==='blossom')return blossoms(form,tint);
  if(['nuts','chestnuts','lotus'].includes(ware))return nutsAndSeeds(form,ware,tint);
  if(['kelp','tofu','leaves'].includes(ware)){
    for(let i=0;i<6;i++){
      const x=-.31+.07*Math.sin(i*2.4),z=.075+.034*Math.cos(i*2.4);
      const thick=ware==='tofu'?.021:ware==='leaves'?.009:.011;
      const width=ware==='leaves'?.276:.222,depth=ware==='tofu'?.145:ware==='leaves'?.085:.078;
      stamp(form,marketSheets[ware],[x,.924+i*thick*.81,z],[width,thick,depth],tint,[0,i*.39,.025],ware==='tofu'?'rice':'leaf');
    }
    return;
  }
  for(let i=0;i<12;i++){
    const a=i*spiral,r=.177*Math.sqrt((i+.5)/12),x=-.31+r*Math.cos(a),z=.075+r*.82*Math.sin(a);
    const y=.932+(1-r/.18)*.059;
    stamp(form,ware==='peaches'?seamPeach:lotus,[x,y,z],[.063,.054,.057],tint,[0,a,.17]);
    form.oval([x+.012,y+.048,z],[.022,.006,.011],'#727b4a',[0,a,0],'leaf');
  }
}
