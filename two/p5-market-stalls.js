import * as T from './vendor/three.module.min.js';
import {InkForm,surface} from './ryugu-ink.js';
import {marketFabricMaterial,marketTiles} from './p5-market-textiles.js';
import {dressMarketDisplay} from './p5-market-displays.js';
import {terrainContactHeight} from './terrain.js';
import {worktopPoint} from './living-layout.js';
import {marketSignMaterial} from './civic-art.js';
import {marketRoofHeight} from './p5-market-roof.js';

const cube=new T.BoxGeometry(),stick=new T.CylinderGeometry(1,1,1,10);
const plane=new T.PlaneGeometry(1,1),unit=[1,1,1],origin=[0,0,0],up=new T.Vector3(0,1,0);
const labels=new Map();
const dyes={
  river:['#826f77','#687f71'], shrine:['#657454','#969777'], market:['#475b66','#aa775c'],
  spring:['#797458','#ad8e74'], terraces:['#7d825c','#a2875f'], coast:['#536d70','#8d9c8d'],
  snow:['#646e7d','#ac9a7d'], autumn:['#945f46','#83775a'], moon:['#747552','#9d8461'],
  dawn:['#996e4d','#9d844f'], kyo:['#72647a','#8a6157'], peach:['#a17578','#839370'],
  ryugu:['#486e71','#9e6355'], todaiji:['#827153','#737d6c'], inari:['#945c44','#75826a'],
  tsuruga:['#536e6e','#7c7967'], sakai:['#696278','#8e7057'],
};
function panel(nx,ny,vertex) {
  const p=[],uv=[],indices=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const s=i/nx,t=j/ny;
    p.push(...vertex(s,t));uv.push(s,1-t);
    if(i<nx&&j<ny){
      const k=j*(nx+1)+i;
      indices.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);
    }
  }
  return surface(p,indices,uv);
}
export function createMarketBay(bay,marketName){
  const {width,depth,region,style}=bay,half=width/2,back=depth/2;
  const roofed=style==='awning'||style==='pavilion',palace=region==='ryugu',storehouse=region==='market',capital=region==='kyo';
  const [dye,accent]=dyes[region],wood=palace?'#946451':storehouse?'#76674f':'#937451';
  const cloth=bay.main?dye:bay.merchandise.length%2?accent:dye;
  const form=new InkForm(marketTiles,4,3),group=new T.Group();
  group.name=marketName+'・'+bay.name;group.position.set(bay.x,bay.y,bay.z);group.rotation.y=bay.yaw;
  function ground(x,z){
    if(palace)return 0;
    const p=worktopPoint(bay,x,z);
    return terrainContactHeight(p.x,p.z)-bay.y;
  }
  const box=(x,y,z,w,h,d,color,tile='timber')=>form.draw(cube,[x,y,z],[w,h,d],color,undefined,tile);
  function bar(a,b,r,color,tile='timber',square=false){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
    const q=new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize());
    form.draw(square?cube:stick,start.lerp(end,.5).toArray(),square?[2*r,dir.length(),2*r]:[r,dir.length(),r],color,q,tile);
  }
  function skin(nx,ny,vertex,color,tile){
    form.draw(panel(nx,ny,vertex),origin,unit,color,undefined,tile);
  }
  function label(name,x,y,z,w,h,boardColor='#594d40'){
    box(x,y,z,w+.033,h+.037,.040,boardColor);
    const key=name+'|'+cloth;
    if(!labels.has(key))labels.set(key,marketSignMaterial(name,cloth));
    const face=new T.Mesh(plane,labels.get(key));face.position.set(x,y,z+.022);face.scale.set(w,h,1);group.add(face);
  }

  // Small gaps between the batches of woven rush expose the stitched bindings.
  // Follow the triangulated ground beneath the baskets, including road camber.
  const lift=bay.mat.lift;
  for(let i=0;i<2;i++){
    const left=-half+i*half+.008,start=left+.005,right=left+half-.024;
    skin(8,10,(s,t)=>{
      const x=start+(right-start)*s,z=back-t*depth;
      return [x,ground(x,z)+lift,z];
    },i?'#c5ac79':'#cfb785','mat');
    for(const v of [-back,back]){
      for(let k=0;k<8;k++){
        const x=start+(right-start)*(k+.42)/8;
        bar([x,ground(x,v)+lift,v],[x+.012,ground(x,v)+lift-.009,v+Math.sign(v)*.045],.007,'#ac956b','reed');
      }
    }
  }
  const y=bay.display.y-bay.y;
  if(style==='mat'){
    for(const [i,x] of [-.44,.44].entries()){
      const z=-.38,h=ground(x,z)+lift,first=form.p.length;
      dressMarketDisplay(form,x,h,z,bay.merchandise,i,true);
      // Rest the entire display on the same local slope as its woven mat.
      const du=(ground(x+.24,z)-ground(x-.24,z))/.48;
      const dv=(ground(x,z+.20)-ground(x,z-.20))/.40,normal=new T.Vector3();
      for(let k=first;k<form.p.length;k+=3){
        form.p[k+1]+=(form.p[k]-x)*du+(form.p[k+2]-z)*dv;
        const n=normal.set(form.n[k]-du*form.n[k+1],form.n[k+1],form.n[k+2]-dv*form.n[k+1]).normalize();
        form.n[k]=n.x;form.n[k+1]=n.y;form.n[k+2]=n.z;
      }
    }
    const base=ground(0,-.787);
    bar([0,base,-.787],[0,y+.60,-.787],.028,'#826a4b','timber',true);
    label(bay.main?marketName:bay.name,0,y+.47,-.74,.558,.243);
    if(bay.main)label(bay.name,0,y+.288,-.74,.45,.084);
  }
  if(roofed){
    const p=half-.16,q=back-.15,ledge=2.50,rise=.88;
    const pavilion=style==='pavilion',wall=v=>pavilion?ledge:v<0?2.98:2.46;
    const roofW=half+.18,roofD=back+.12;
    const roof=(x,z)=>marketRoofHeight(style,region,roofW,roofD,x,z);
    for(const x of [-p,p])for(const v of [-q,q]){
      const foot=ground(x,v);
      bar([x,foot-.018,v],[x,wall(v),v],.055,wood,'timber',palace||storehouse);
      for(const k of [0,1,2])form.draw(stick,[x,wall(v)-.115-.019*k,v],[.068,.012,.068],
        palace?'#c4a673':'#c3aa74',undefined,'reed');
      if(palace){
        box(x,foot+.048,v,.167,.09,.167,'#817c6a','ceramic');
        box(x,wall(v)-.085,v,.29,.074,.19,'#ac6852');
        box(x,wall(v)-.016,v,.37,.085,.22,'#977349');
      }
    }
    for(const v of [-q,q])bar([-p-.07,wall(v)-.025,v],[p+.07,wall(v)-.025,v],.055,wood,'timber',true);
    for(const x of [-p,p]){
      for(const v of [-q,q]){
        bar([x,wall(v)-.34,v],[x-Math.sign(x)*.29,wall(v)-.038,v],.026,wood,'timber',true);
      }
      if(!pavilion)bar([x,wall(-q),-q],[x,wall(q),q],.037,wood,'timber',true);
    }
    if(!pavilion){
      // Hand-laced canvas is pulled between the timber battens. Shallow
      // scallops and separately hemmed widths catch daylight from both sides.
      for(let i=0;i<4;i++){
        const x0=-roofW+2*roofW*i/4,x1=x0+roofW/2;
        skin(5,8,(s,t)=>{
          const x=x0+(x1-x0)*s,z=roofD*(1-2*t);
          return [x,roof(x,z)-.026*Math.sin(s*Math.PI)*Math.sin(t*Math.PI),z];
        },i%2?cloth:new T.Color(cloth).lerp(new T.Color('#dfcfad'),.15),'linen');
        bar([x0,roof(x0,roofD),roofD],[x1,roof(x1,roofD),roofD],.020,'#c6ac83','reed');
      }
      for(let j=0;j<=4;j++){
        const x=-roofW+j*.5*roofW;
        for(let i=0;i<4;i++){
          const z=roofD*(1-i*.5),z2=z-roofD*.5;
          bar([x,roof(x,z)+.003,z],[x,roof(x,z2)+.003,z2],.008,'#d1bf9c','linen');
        }
      }
    }else{
      const roofTint=palace?'#688983':storehouse?'#616c6b':capital?'#96775c':'#807763';
      const swatch=palace||storehouse?'tile':'shingle';
      // A hip at each end meets the uninterrupted central ridge. Outline the
      // cut edges, fascia and ridge so the roof reads in distant silhouettes.
      for(const side of [-1,1]){
        skin(14,6,(s,t)=>{
          const x=(s-.5)*2*roofW,z=side*t*roofD;
          return [x,roof(x,z),z];
        },roofTint,swatch);
        for(let i=0;i<14;i++){
          const x=roofW*(2*i/14-1),x2=x+2*roofW/14,z=side*roofD;
          bar([x,roof(x,z)-.035,z],[x2,roof(x2,z)-.035,z],.038,wood,'timber',true);
        }
      }
      for(const sign of [-1,1]){
        for(let j=0;j<8;j++){
          const z=-roofD+2*roofD*j/8,z2=z+2*roofD/8,x=roofW*sign;
          bar([x,roof(x,z)-.036,z],[x,roof(x,z2)-.036,z2],.038,wood,'timber',true);
        }
        for(const flank of [-1,1]){
          const start=[roofW*.53*sign,ledge+rise+.017,0],end=[roofW*sign,roof(roofW,roofD)+.025,roofD*flank];
          const points=Array.from({length:6},(_,i)=>{
            const t=i/5,x=start[0]+(end[0]-start[0])*t,z=end[2]*t;return [x,roof(x,z)+.024,z];
          });
          form.stroke(points,palace?.038:.03,palace?'#b8ae86':roofTint,'ceramic',6,9);
        }
      }
      bar([-roofW*.55,ledge+rise+.036,0],[roofW*.55,ledge+rise+.036,0],.061,palace?'#c7b58e':'#7b705e','ceramic');
      if(palace)for(const hand of [-1,1]){
        const x=hand*roofW*.53;
        form.stroke([[x-.16*hand,3.414,0],[x+.02*hand,3.426,0],[x+.18*hand,3.48,0],[x+.235*hand,3.56,0]],
          [.048,.059,.045,.009],'#c7af7b','shell',7,12);
      }
    }
    // Split shop curtains flank the central nameboard; the counter remains
    // visible down the clear aisle. Local crests are resist-dyed into the hems.
    const hanger=roof(0,roofD)-.015;
    bar([-roofW+.05,hanger,roofD],[roofW-.05,hanger,roofD],.027,'#b29666','reed');
    const emblem=palace||region==='tsuruga'?'wave':capital||region==='terraces'?'flower':'diamond';
    for(const sign of [-1,1])for(let j=0;j<2;j++){
      const a=(.77+j*.46)*sign,w=.44;
      skin(8,4,(s,t)=>{
        const ripple=Math.sin(s*Math.PI*2+.7*j);
        return [a+(s-.5)*w,hanger-.013-t*(.36+.025*ripple-.033*Math.abs(s-.5)*2),roofD+.027*ripple+.045*t];
      },new T.Color(cloth).lerp(new T.Color('#e4d7b7'),.39),emblem);
    }
    label(bay.main?marketName:bay.name,0,hanger-.198,roofD+.032,1.04,.251,wood);
    for(const x of [-.36,.36])bar([x,hanger,roofD],[x,hanger-.09,roofD+.023],.009,'#c8b68a','reed');

    // Mortised low timber trestle. Each foot meets the ground independently.
    for(const x of [-1.12,1.12])for(const z of [-.62,-.14]){
      const h=ground(x,z);box(x,(y+.606+h)*.5,z,.087,y+.606-h,.091,wood);
    }
    for(const z of [-.62,-.14])box(0,y+.502,z,2.36,.14,.073,wood);
    for(let i=0;i<3;i++)box(0,y+.609,-.38+(i-1)*.227,2.64,.062,.225,i%2?'#c2a278':'#b69a76');
    for(const [i,x] of [-.83,0,.83].entries()){
      dressMarketDisplay(form,x,y+.64,-.38,bay.merchandise,i);
    }
    if(capital||storehouse||palace){
      const front=-.043;
      for(const x of [-.94,.94]){
        box(x,y+.37,front,.49,.37,.027,palace?'#985e50':storehouse?'#d2c8af':'#846d59',palace?'ceramic':'linen');
        for(let i=-2;i<=2;i++)box(x+i*.091,y+.37,front+.023,.018,.36,.021,wood);
        box(x,y+.38,front+.024,.49,.023,.021,wood);
      }
    }
  }
  const model=new T.Mesh(form.geometry(),marketFabricMaterial());
  model.castShadow=model.receiveShadow=true;group.add(model);
  group.userData.dispose=()=>model.geometry.dispose();
  return group;
}
