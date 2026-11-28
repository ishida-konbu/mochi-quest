import {moulding,ellipse,petalWheel} from './p55-joinery.js';
import {drawCraftExample} from './p5-making-art.js';

function turned(b,profile,kind,tint,facets=16){
  const p=(i,k)=>[profile[k][0]*Math.sin(2*Math.PI*i/facets),profile[k][1],profile[k][0]*Math.cos(2*Math.PI*i/facets)];
  for(let j=1;j<profile.length;j++)for(let i=0;i<facets;i++)
    b.face(kind,tint,[p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j)],{uvs:[[i/facets,profile[j-1][1]],[(i+1)/facets,profile[j-1][1]],[(i+1)/facets,profile[j][1]],[i/facets,profile[j][1]]]});
}
function crest(b,d,x,y,z,r,ink){
  const name=d.name,wood=/木札|欄間/.test(name)?'planedWood':'urushi';
  if(/桜|花|桃|蓮|楓|紅葉|狐/.test(name)){
    if(/狐/.test(name)){
      moulding(b,wood,ink,[[-1,.68],[-.43,.43],[0,.54],[.43,.43],[1,.68],[.72,-.28],[0,-.94],[-.72,-.28]].map(([u,v])=>[x+r*u,y+r*v]),z,.011,.016,true);
    }else petalWheel(b,wood,ink,x,y,z,r,/蓮|紅葉/.test(name)?7:5);
  }else if(/月|朝日|雪/.test(name))moulding(b,wood,ink,ellipse(x,y,r,r,32),z,.012,.018,true);
  else if(/波|川|海|湯|潮|貝|昆布|浜|港/.test(name)){
    for(let i=0;i<3;i++){
      const pts=Array.from({length:20},(_,j)=>[x+r*(2*j/19-1),y+(i-1)*r*.39+Math.sin(2*Math.PI*j/19+.30*i)*r*.26]);
      moulding(b,wood,ink,pts,z,.011,.016);
    }
  }else{
    for(const s of [-1,1])moulding(b,wood,ink,[[x-r,y],[x-.48*r,y+s*.7*r],[x,y],[x+.48*r,y-s*.7*r],[x+r,y]],z,.011,.016);
  }
}
export function householdOrnament(b,d,ink){
  const n=d.name,wood='planedWood',dark='#795c43',pale='#c7a77e';
  const box=(u,y,z,w,h,dep,c=ink,grain='x',finish=wood)=>b.box(finish,c,[u,y,z],[w,h,dep],{grain,bevel:.004});
  if(/行灯|灯籠|庭灯|浜灯|雪灯|陶灯|港灯|月灯|庭.*灯|透かし灯|水光灯/.test(n)){
    const mineral=/石|陶|雪見灯籠|陶灯/.test(n),kind=mineral?(/陶/.test(n)?'kilnGlaze':'quarryStone'):wood;
    const tone=mineral?(/陶/.test(n)?'#8e9988':'#a4a298'):ink;
    if(mineral){
      turned(b,[[.003,0],[.162,0],[.178,.032],[.139,.062],[.102,.077],[.077,.109],[.080,.196],[.106,.208],[.115,.226],[.163,.244],[.166,.266],[.134,.277]],kind,tone,16);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        box(.113*Math.cos(a),.367,.113*Math.sin(a),.045,.20,.045,tone,'y',kind);
      }
      turned(b,[[.015,.458],[.221,.458],[.224,.479],[.179,.487],[.095,.543],[.064,.574],[.047,.584],[.055,.608],[.034,.636],[.002,.658]],kind,tone,18);
      turned(b,[[.002,.278],[.066,.278],[.075,.302],[.056,.313],[.002,.313]],'forgedIron','#716152');
    }else{
      for(const x of [-.14,.14])for(const z of [-.106,.106]){
        box(x,.309,z,.031,.599,.031,dark,'y');
        box(x,.029,z,.051,.056,.051,ink,'y');
      }
      for(const h of [.093,.580])for(const s of [-1,1]){
        box(0,h,s*.106,.302,.039,.033,dark);
        box(s*.139,h,0,.034,.039,.213,dark,'z');
      }
      for(const s of [-1,1]){
        box(0,.336,s*.100,.251,.454,.006,'#efe1bd','y','screenPaper');
        box(s*.132,.336,0,.006,.454,.186,'#eee0bb','y','screenPaper');
      }
      for(const h of [.22,.444])for(const s of [-1,1])box(0,h,s*.108,.266,.017,.018,ink);
      box(0,.610,0,.341,.045,.273,ink);
      moulding(b,'forgedIron','#82755c',[[-.080,.633],[-.079,.664],[-.06,.682],[.06,.682],[.079,.664],[.080,.633]],0,.012,.016);
    }
    return;
  }
  if(/欄間|木鼻|妻飾り/.test(n)){
    // A framed pierced panel rests on two short display feet until placed.
    for(const x of [-.237,.237]){box(x,.023,0,.064,.046,.185,dark);box(x,.324,0,.043,.60,.051,dark,'y');}
    for(const y of [.251,.599])box(0,y,0,.504,.042,.057,ink);
    for(let i=-1;i<=1;i++){
      const x=i*.15;
      crest(b,d,x,.423,.003,.076,pale);
      for(const s of [-1,1])box(x,.424+s*.112,0,.014,.113,.017,ink,'y');
    }
    return;
  }
  if(/札|看板|扁額/.test(n)){
    for(const x of [-.166,.166]){box(x,.026,.002,.068,.052,.165,dark);box(x,.201,.006,.041,.353,.045,dark,'y');}
    const tint=/陶/.test(n)?'#9eab9c':pale,kind=/陶/.test(n)?'kilnGlaze':wood;
    const outline=[[-.228,.198],[.228,.198],[.228,.537],[.169,.586],[-.169,.586],[-.228,.537]];
    b.face(kind,tint,outline.map(([u,y])=>[u,y,.036]));b.face(kind,tint,outline.map(([u,y])=>[u,y,-.012]).reverse());
    for(let i=0;i<outline.length;i++){
      const [a,c]=[outline[i],outline[(i+1)%outline.length]];
      b.face(kind,tint,[[...a,.036],[...a,-.012],[...c,-.012],[...c,.036]]);
    }
    crest(b,d,0,.398,.049,.14,dark);
    return;
  }
  const shared=/暖簾|のれん/.test(n)?['market',3]:/花籠|竹の花入れ|薄の花入れ/.test(n)?['shrine',5]:
    /縄|結び|組紐|白紐/.test(n)?['inari',4]:/石組|庭石|庭園/.test(n)?['spring',3]:
    /屋号瓦|陶器瓦|釉瓦/.test(n)?['todaiji',2]:/水口|湯口/.test(n)?['spring',5]:
    /三方/.test(n)?['moon',2]:/稲架/.test(n)?['terraces',3]:/金具/.test(n)?['sakai',2]:null;
  if(shared){drawCraftExample(b,{region:shared[0],rank:shared[1]},ink);return;}
  // Suspended decorations have a real support, a knotted suspension and a
  // material-specific pendant. Set the supporting feet on the placement plane.
  for(const s of [-1,1]){
    box(s*.179,.033,0,.063,.066,.174,dark);
    box(s*.179,.313,0,.033,.584,.044,ink,'y');
  }
  box(0,.60,0,.445,.041,.047,ink);
  for(let i=-1;i<=1;i++){
    const u=i*.105,top=.518-.043*Math.abs(i);
    b.beam('rope',pale,[u,.591,0],[u+.002,top,0],.009,.008);
    if(/花|笹|貝/.test(n)){
      const finish=/貝/.test(n)?'nacre':'rush',tone=/貝/.test(n)?'#c1c1b1':/花/.test(n)?'#b98580':'#989b70';
      const outline=[[u,top,0],[u+.042,top-.052,.007],[u+.031,top-.089,0],[u-.014,top-.118,-.001],[u-.045,top-.065,0]];
      for(let j=0;j<outline.length;j++)b.face(finish,tone,[[u,top-.056,.014],outline[j],outline[(j+1)%outline.length]]);
    }else for(let j=0;j<5;j++){
      const x=u+(j-2)*.009;
      b.beam('thatchStem','#b49a61',[u,top,0],[x,top-.144-Math.abs(j-2)*.008,.002],.009,.010);
    }
  }
}
