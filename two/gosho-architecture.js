import * as T from './vendor/three.module.min.js';
import { GOSHO_BED_LAMP, GOSHO_GATE, GOSHO_GALLERY, GOSHO_HALL, GOSHO_ROOF_GABLE, GOSHO_ROOF_HIP,
  GOSHO_ROOF_SHOULDER, GOSHO_SCREEN_DEPTH, GOSHO_SLEEP_SCREENS, GOSHO_WALL, GOSHO_WING, goshoDeckHeight, goshoDeckRails,
  goshoGateHeight, goshoGatePoint, goshoGatePosts, goshoGateRoof, goshoHallPosts,
  goshoHallScreens, goshoRoofProfile, goshoStairPosts, goshoStairs, goshoWalls } from './gosho-layout.js';
import { barkRoofMaterial, goshoSurface, karahafuGable, karahafuRoof, shindenGable, shindenRoof } from './gosho-roofs.js';
import { dressGoshoBed } from './gosho-bedroom.js';

const wood='#8e6949', dark='#5d4637', light='#baa078', bright='#d2af74';
const bark='#d2c1b3', plaster='#e3cda6', silk='#a99055', copper='#b29962', bronze='#6d6956';
const boards=['#bca581','#c2a580','#b99d72','#bba07d','#cbb18e'];
const reeds=['#aa9469','#ad996d','#b49e72','#ae9d77'];
const {abs,atan2,ceil,cos,PI,sin}=Math;

function wallProfile(outline){
  const mesh=goshoSurface();
  for(let i=0;i<outline.length;i++){
    const [v,y]=outline[i],[w,h]=outline[(i+1)%outline.length],dv=w-v,dy=h-y;
    mesh.patch(2,1,(s,t)=>[s-.5,y+dy*t,v+dv*t],[0,dv,-dy],1.1,1);
  }
  return mesh.finish();
}

function prepare(p){
  p.shapes.goshoBark=shindenRoof(true);
  p.shapes.goshoGallery=shindenRoof(false);
  p.shapes.goshoGable=shindenGable();
  p.shapes.goshoKarahafu=karahafuRoof();
  p.shapes.goshoKarahafuGable=karahafuGable();
  p.shapes.goshoWallStone=wallProfile([[-.54,-.81],[-.54,.61],[-.43,.76],[.43,.76],[.54,.61],[.54,-.81]]);
  p.shapes.goshoWallClay=wallProfile([[-.45,.69],[-.38,3.27],[.38,3.27],[.45,.69]]);
  const w=GOSHO_WALL,cap=[];
  for(let i=0;i<=14;i++){
    const z=w.cap*(i/14-.5);
    cap.push([z,w.eave+w.rise*(1-2*abs(z)/w.cap)**1.28]);
  }
  cap.push([w.cap/2,w.eave-.23],[-w.cap/2,w.eave-.23]);
  p.shapes.goshoWallCap=wallProfile(cap);
  const lining=new T.MeshLambertMaterial({map:p.roofTimber,side:T.DoubleSide,
    emissive:'#77563c',emissiveIntensity:.32});
  return {roofMaterial:barkRoofMaterial(),lining};
}

function architecture(p,finish){
  function part(shape,x,y,z,w,h,d,tint,mat=p.wood,yaw=0,pitch=0,roll=0){
    p.part(shape,x,y,z,w,h,d,tint,yaw,pitch,roll,mat,true,true);
  }
  const box=(...args)=>part('box',...args);
  const link=(a,b,thickness,color,material=p.wood)=>
    p.link(new T.Vector3(...a),new T.Vector3(...b),thickness,color,true,true,true,material);
  const post=(x,z,bottom,top,r,shade=wood)=>
    part('round',x,(bottom+top)/2,z,r,top-bottom,r,shade);
  return {part,box,link,post,...finish};
}

function drawGoshoWalls(p,f,groundAt){
  const {part,box,link}=f,w=GOSHO_WALL,m=new T.Matrix4(),scale=new T.Vector3();
  for(const q of goshoWalls(groundAt)){
    const grade=(q.start.grade+q.end.grade)/2,fall=q.end.grade-q.start.grade;
    const c=cos(q.yaw),s=sin(q.yaw);
    const at=(u,h,v)=>[q.x+c*u+s*v,grade+fall*u/q.length+h,q.z-s*u+c*v];
    function mold(name,tone,material){
      m.makeRotationY(q.yaw).scale(scale.set(q.length,1,1));
      m.elements[1]=fall;m.setPosition(q.x,grade,q.z);
      p.record(name,material,tone,m,q.x,q.z,true,true);
    }
    mold('goshoWallStone','#b2ae9d',p.masonry);
    mold('goshoWallClay',q.index%7===0?'#e5cca0':plaster,p.solid);
    mold('goshoWallCap','#666b65',p.roofs);
    const slow=q.index%3;
    for(const side of [-1,1]){
      for(const h of [2.30,2.42,2.54,2.66,2.78]){
        const z=(.45-(h-.69)*.027)*side;
        link(at(-q.length/2,h,z),at(q.length/2,h,z),.044,'#ecd8b1',p.solid);
      }
      link(at(-q.length/2,3.20,.43*side),at(q.length/2,3.20,.43*side),.121,'#7c664b');
      link(at(-q.length/2,3.33,.70*side),at(q.length/2,3.33,.70*side),.087,'#6e726a',p.roofs);
      for(let i=1;i<=4;i++){
        const u=q.length*(i/4-.63),v=.478*side,[x,y,z]=at(u,.30+(i%3-1)*.061,v);
        part('rock',x,y,z,.34,.23,.14,
          ['#a3a192','#989687','#b4ad98','#aaa495'][(i+slow)%4],p.stone,q.yaw);
      }
      for(let i=0;i<5;i++){
        const u=q.length*((i+.5)/5-.5),points=[0,.25,.51,.70].map(v=>at(u,
          w.eave+w.rise*(1-2*v/w.cap)**1.28+.044,v*side));
        for(let j=1;j<points.length;j++)link(points[j-1],points[j],.072,'#7b817a',p.roofs);
      }
    }
    for(const [dy,wide,tone] of [[.03,.145,'#676e69'],[.09,.095,'#798078']])
      link(at(-q.length/2,w.eave+w.rise+dy,0),at(q.length/2,w.eave+w.rise+dy,0),wide,tone,p.roofs);
    if(q.index%5===0){
      const [x,y,z]=at(0,.75,0);
      box(x,y+.10,z,.13,.18,1.13,'#ad9e81',p.stone,q.yaw);
    }
  }
}

function drawRoof(p,f,q,deck){
  const {part,box,link,roofMaterial,lining}=f,y=deck+q.wallHeight,w=q.roofWidth,d=q.roofDepth;
  const main=q===GOSHO_HALL,gabled=q!==GOSHO_GALLERY,name=gabled?'goshoBark':'goshoGallery';
  part(name,q.x,y,q.z,w,q.rise,d,bark,roofMaterial);
  part(name,q.x,y-.23,q.z,w,q.rise,d,'#9a815d',lining);
  const at=(u,v,drop=0)=>[q.x+u*w/2,y+q.rise*goshoRoofProfile(u,v,gabled)+drop,q.z+v*d/2];
  for(const side of [-1,1]){
    for(const end of [false,true]){
      function eave(u,dropped=0){return end?at(side,u,dropped):at(u,side,dropped);}
      for(let i=1;i<=18;i++){
        const a=(i-1)/9-1,b=i/9-1;
        link(eave(a,-.021),eave(b,-.021),.19,'#6d5340');
        link(eave(a,-.224),eave(b,-.224),.13,'#a08058');
      }
      const count=end?ceil(d/.54):ceil(w/.54);
      for(let i=1;i<count;i++){
        const u=2*i/count-1,inside=end?at(side*.83,u*.71,-.30):at(u*.84,side*.74,-.30);
        link(inside,eave(u,-.27),main?.128:.102,i%5?'#94734e':light);
      }
    }
    if(gabled){
      const x=q.x+side*GOSHO_ROOF_GABLE*w/2;
      part('goshoGable',x,y+GOSHO_ROOF_HIP*q.rise,q.z,1,q.rise,d,plaster,p.solid);
      box(x,y+q.rise*(GOSHO_ROOF_HIP+.31),q.z,.22,q.rise*.64,.18,wood);
      for(const half of [-1,1]){
        const v=half*GOSHO_ROOF_SHOULDER;
        link(at(side*GOSHO_ROOF_GABLE,0,-.08),at(side*GOSHO_ROOF_GABLE,v,-.08),.22,wood);
        link([x,y+GOSHO_ROOF_HIP*q.rise+.12,q.z+d*v*.36],
          [x,y+q.rise*.72,q.z],.119,light);
      }
      box(x,y+GOSHO_ROOF_HIP*q.rise,q.z,.22,.21,d*GOSHO_ROOF_SHOULDER,wood);
      part('finial',x+side*.36,y+q.rise+.15,q.z,.15,.42,.16,copper,p.bronze);
    }
  }
  const crown=(gabled?GOSHO_ROOF_GABLE:.42)*w;
  const high=y+q.rise*(gabled?1:goshoRoofProfile(0,0,false));
  box(q.x,high+.08,q.z,crown+.58,.24,main?.43:.30,dark);
  box(q.x,high+.25,q.z,crown+.69,.11,main?.33:.23,light);
}

function drawShoji(p,f,screens,deck){
  for(const [i,screen] of screens.entries()){
    const {x,z,width:w,height:h,yaw}=screen,c=cos(yaw),s=sin(yaw);
    function tile(u,y,v,w,h,d,tint,mat=p.wood){
      f.box(x+c*u+s*v,deck+y,z-s*u+c*v,w,h,d,tint,mat,yaw);
    }
    const paper=['#e8d9b7','#e5d8b6','#ebdfc2','#e7dabd'];
    const frame=GOSHO_SCREEN_DEPTH-.006;
    tile(0,h/2,0,w-.075,h-.115,.043,paper[i%paper.length],p.solid);
    for(const side of [-1,1]){
      tile(side*(w/2-.028),h/2,0,.056,h,frame,wood);
      tile(0,side>0?h-.044:.044,0,w,.088,frame,dark);
    }
    for(const side of [-1,1]){
      const depth=.036*side;
      for(const u of [-.25,0,.25])tile(w*u,h/2,depth,.025,h-.12,.058,light);
      for(let j=1;j<10;j++)
        tile(0,h*j/10,depth,w-.043,j===3?.060:.024,.052,j===3?wood:light);
      if(i%2===0)tile(w*.39,h*.31,.068*side,.081,.132,.008,'#746252',p.bronze);
    }
  }
}

function frameHall(p,f,q,deck,groundAt){
  const {part,post,box,link}=f,main=q===GOSHO_HALL,w=q.width,d=q.depth,y=deck+q.wallHeight;
  box(q.x,deck-.18,q.z,w,.27,d,dark);
  const count=ceil(w/.39);
  for(let i=0;i<count;i++){
    const u=w*((i+.5)/count-.5);
    box(q.x+u,deck-.043,q.z,w/count-.016,.086,d,boards[i%boards.length],p.deck);
  }
  for(const [x,z,r] of goshoHallPosts(q)){
    const ground=groundAt(x,z);
    part('rock',x,ground-.02,z,2.44*r,.36,2.29*r,'#a5a192',p.stone);
    post(x,z,ground-.22,y-.055,r,wood);
    part('round',x,deck+.08,z,r*1.11,.13,r*1.11,dark);
    box(x,y-.29,z,r*2.8,.31,r*2.89,light);
    box(x,y-.11,z,r*3.9,.21,r*3.68,wood);
  }
  for(const side of [-1,1]){
    const z=q.z+side*d*.38;
    box(q.x,deck-.42,z,w+.2,.45,.30,dark);
    box(q.x,y-.58,z,w*.96,.38,.34,wood);
    box(q.x,y-.91,z,w*.95,.13,.13,light);
    for(const u of [-.43,.43]){
      const x=q.x+w*u;
      box(x,y-.44,q.z,.31,.28,d*.82,wood);
      box(x,deck-.53,q.z,.33,.36,d,wood);
    }
  }
  drawShoji(p,f,goshoHallScreens(q),deck);
  if(q!==GOSHO_GALLERY){
    for(const side of [-1,1]){
      const width=main?3.18:2.56,x=q.x+side*w*.232,z=q.z+d*.33;
      const height=main?1.03:.72,y=deck+q.wallHeight-.83;
      const count=ceil(height/.045);
      for(let i=0;i<count;i++)
        box(x,y+height*((i+.5)/count-.5),z,width,height/count-.007,.058,
          reeds[(i+(side===1?0:2))%reeds.length],p.solid);
      for(const u of [-.34,-.11,.11,.34])
        box(x+u*width,y,z,.034,height,.075,'#8b7052');
      for(const v of [-1,1]){
        box(x+v*width/2,y,z,.075,height+.09,.094,'#695d4a');
        const edge=deck+q.wallHeight-.32;
        link([x+v*(width/2-.23),edge,z+.025],[x+v*(width/2-.23),y-.47,z+.085],.035,silk);
      }
      box(x,y-height*.51,z,width+.10,.073,.11,'#6e604c');
    }
  }
  drawRoof(p,f,q,deck);
}

function deckDetails(p,f,deck,groundAt){
  const {part,box,link,post}=f;
  for(const rail of goshoDeckRails()){
    const {x,z,length,yaw}=rail,c=cos(yaw),s=sin(yaw),count=ceil(length/1.54);
    box(x,deck+.82,z,length+.11,.145,.171,wood,p.wood,yaw);
    box(x,deck+.32,z,length,.11,.12,light,p.wood,yaw);
    for(let i=0;i<=count;i++){
      const u=length*(i/count-.5),xx=x+c*u,zz=z-s*u;
      box(xx,deck+.42,zz,.141,.844,.14,i%3?wood:light);
      if(i===0 || i===count)part('finial',xx,deck+.94,zz,.052,.16,.061,copper,p.bronze);
    }
  }
  const stairs=goshoStairs(groundAt,deck);
  for(const [i,q] of stairs.entries())
    box(q.x,(q.bottom+q.top)/2,q.z,q.width,q.top-q.bottom,q.depth+.007,boards[i%boards.length]);
  for(const q of goshoStairPosts(stairs,groundAt)){
    part('rock',q.x,q.bottom+.13,q.z,.37,.29,.36,'#a19e8c',p.stone);
    post(q.x,q.z,q.bottom,q.top,q.radius,dark);
  }
  for(const u of [-.38,0,.38]){
    const first=stairs[0],last=stairs.at(-1),x=first.x+first.width*u;
    link([x,first.bottom-.12,first.z+.08],[x,last.bottom-.12,last.z-.12],.255,dark);
  }
  for(const side of [-1,1]){
    const first=stairs[0],x=first.x+side*(first.width/2-.07);
    for(let i=0;i<stairs.length;i+=3){
      const q=stairs[i];
      box(x,q.top+.33,q.z,.14,.67,.14,wood);
    }
    const a=[x,stairs[0].top+.69,first.z+.17],b=[x,deck+.69,stairs.at(-1).z-.19];
    link(a,b,.14,light);
  }
  // Movable screens and mats sit behind the middle veranda. The footway
  // and the attendants' spots along the garden side remain free.
  for(const i of [-2,-1,1,2]){
    const x=GOSHO_HALL.x+i*2.24,z=GOSHO_HALL.z+.05;
    box(x,deck+.021,z,2.09,.042,2.88,i%2?'#a8a074':'#b7a47a',p.boarding);
    for(const side of [-1,1])box(x+side*1.035,deck+.041,z,.068,.014,2.89,'#6d725d');
  }
  for(const {x,z} of [GOSHO_BED_LAMP,{x:GOSHO_HALL.x+6.95,z:GOSHO_HALL.z-2.88},
    {x:GOSHO_WING.x,z:GOSHO_WING.z-2.25}]){
    box(x,deck+.076,z,.45,.141,.45,'#74604a');
    box(x,deck+.42,z,.37,.50,.37,'#fff',p.lamps.shoji);
    box(x,deck+.702,z,.45,.075,.45,bronze,p.bronze);
    for(const u of [-.199,.199])for(const v of [-.199,.199])
      box(x+u,deck+.404,z+v,.045,.63,.045,wood);
    for(const side of [-1,1]){
      box(x,deck+.395,z+side*.204,.41,.028,.031,wood);
      box(x+side*.204,deck+.395,z,.031,.028,.41,wood);
    }
    p.lamps.covered(x,deck+.43,z,.29,deck,false);
  }
}

function drawKarahafu(p,f,groundAt){
  const {part,box,post,link,roofMaterial,lining}=f,g=GOSHO_GATE,base=goshoGateHeight(groundAt);
  const at=(u,y,v)=>{
    const {x,z}=goshoGatePoint(u,v);return [x,base+y,z];
  };
  function beam(u,y,v,width,height,depth,tint=wood,mat=p.wood){
    const [x,Y,z]=at(u,y,v);
    box(x,Y,z,width,height,depth,tint,mat,g.yaw);
  }
  for(const q of goshoGatePosts()){
    const y=groundAt(q.x,q.z),r=q.radius;
    if(q.kind==='oval'){
      part('rock',q.x,y-.06,q.z,2*r+.25,.40,2*r+.25,'#a7a398',p.stone,g.yaw);
      post(q.x,q.z,y-.18,base+q.height,r);
      part('round',q.x,y+.37,q.z,r*1.035,.21,r*1.035,bronze,p.bronze);
      for(const [dy,width,height] of [[-.28,1.33,.22],[-.09,1.79,.20],[.095,2.24,.17]])
        beam(q.u,q.height+dy,q.v,width,height,width*.70,dy>0?light:wood);
    }else{
      beam(q.u,(q.height+y-base)/2,q.v,r*2,q.height-y+base,.55,dark);
    }
  }
  beam(0,g.head+.165,0,9.31,.33,.54,dark);
  beam(0,g.head+.25,.292,8.96,.11,.075,bright);
  for(const v of [-g.pillarV,g.pillarV]){
    beam(0,g.head+.52,v,10.17,.63,.62,wood);
    beam(0,g.head+.86,v,10.36,.16,.70,light);
  }
  part('goshoKarahafu',g.x,base,g.z,1,1,1,'#d9c6b3',roofMaterial,g.yaw);
  part('goshoKarahafu',g.x,base-.31,g.z,1,1,1,'#967b55',lining,g.yaw);
  const w=g.roofWidth/2,d=g.roofDepth/2;
  for(const side of [-1,1]){
    const v=side*d;
    const [gx,gy,gz]=at(0,0,g.gableV*side);
    part('goshoKarahafuGable',gx,gy,gz,1,1,1,'#a78157',p.boarding,g.yaw);
    beam(0,g.gableBase+.072,g.gableV*side,g.gableWidth,.145,.234,dark);
    for(let i=1;i<=42;i++){
      const a=w*((i-1)/21-1),b=w*(i/21-1);
      const ya=goshoGateRoof(a,v),yb=goshoGateRoof(b,v);
      for(const [dy,r,tint] of [[-.057,.176,dark],[-.238,.185,wood],[-.374,.088,bright]])
        link(at(a,ya+dy,v),at(b,yb+dy,v),r,tint);
    }
    for(let i=-13;i<=13;i++){
      const u=i*w/13.4,a=goshoGateRoof(u,v)-.355,b=goshoGateRoof(u,v*.75)-.355;
      link(at(u,a,v),at(u,b,v*.75),.12,i%4?light:wood);
    }
    for(const u of [-4.17,4.17]){
      const top=goshoGateRoof(u,v)-.26,low=g.head+.17;
      beam(u,(top+low)/2,v-.46*side,.18,top-low,.19,bright);
    }
    // The shallow painted timber tympanum holds a three-flower crest and
    // nested openwork above the human-height part of the gate.
    beam(0,g.head+1.87,v-.57*side,3.49,.44,.23,wood);
    for(const u of [-.68,0,.68]){
      const [x,y,z]=at(u,g.head+2.11-.18*abs(u),v-.44*side);
      part('ball',x,y,z,.285,.29,.086,copper,p.bronze,g.yaw);
      for(let i=0;i<5;i++){
        const a=i*2*PI/5;
        beam(u+.215*cos(a),g.head+2.11-.18*abs(u)+.215*sin(a),v-.40*side,.128,.129,.115,bright,p.bronze);
      }
    }
  }
  for(const u of [-3.30,3.30]){
    const [x,y,z]=at(u,g.head-.07,1.60);
    part('kasa',x,y+.12,z,.36,.23,.36,bronze,p.bronze);
    beam(u,g.head-.27,1.60,.38,.45,.38,'#ffefd5',p.lamps.shoji);
    p.lamps.covered(x,y-.20,z,.36,base,true,3.25);
  }
}

export function dressGoshoArchitecture(p,groundAt){
  const finish=prepare(p),frame=architecture(p,finish);
  const deck=goshoDeckHeight(groundAt);
  drawGoshoWalls(p,frame,groundAt);
  for(const hall of [GOSHO_HALL,GOSHO_WING,GOSHO_GALLERY])frameHall(p,frame,hall,deck,groundAt);
  deckDetails(p,frame,deck,groundAt);
  drawShoji(p,frame,GOSHO_SLEEP_SCREENS,deck);
  dressGoshoBed(p,deck);
  drawKarahafu(p,frame,groundAt);
}
