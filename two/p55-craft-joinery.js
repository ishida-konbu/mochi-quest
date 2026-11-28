import {sweep} from './p55-craft-profiles.js';
const tau=2*Math.PI;
const band=(b,a,z,fn,wood,kind='planedWood')=>sweep(b,t=>a.map((p,i)=>p+(z[i]-p)*t),12,fn,wood,kind,8,'cutTimber');
const colors=['#b39878','#c6a782','#ab8d6d'];
function splitBoard(b,wood,w,d,h){
  for(let i=0;i<3;i++)b.box('planedWood',i===1?wood:colors[i],[0,h/2,(i-1)*d/3],[w,h,d/3-.001],{grain:'x',bevel:.003});
}
function nail(b,x,y,z){
  sweep(b,t=>[x,y+.006*t,z],2,t=>[.007-.001*t,.007-.001*t],'#b4aaa0','forgedIron',7);
}
function ironwork(b,form,wood){
  splitBoard(b,wood,.53,.32,.045);
  const metal='#555855';
  if(form==='griddle'){
    const shape=(a,r,y)=>{const c=Math.cos(a),s=Math.sin(a);return [.231*r*Math.sign(c)*Math.abs(c)**.34,y,.135*r*Math.sign(s)*Math.abs(s)**.34];};
    const contour=[[0,.080],[.92,.080],[.97,.089],[1,.091],[1,.079],[.94,.066],[0,.066]];
    for(let k=0;k<contour.length-1;k++)for(let i=0;i<40;i++){
      const pts=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]].map(([a,j])=>shape(a/40*tau,...contour[j]));
      if(k===0)pts.splice(1,1);
      b.face('forgedIron',metal,pts);
    }
    for(const x of [-.176,.176]){
      b.box('forgedIron',metal,[x,.055,0],[.037,.023,.27],{grain:'z',bevel:.003});
      for(const side of [-1,1])nail(b,x,.072,.122*side);
    }
    return;
  }
  const chest=form==='chest',top=chest?.235:.046;
  if(chest){
    for(const side of [-1,1]){
      b.box('planedWood',wood,[0,.124,.147*side],[.50,.156,.022],{grain:'x',bevel:.004});
      b.box('planedWood',colors[0],[.244*side,.124,0],[.023,.156,.28],{grain:'z',bevel:.004});
    }
    for(let i=0;i<4;i++)b.box('planedWood',i%2?wood:colors[0],[0,.215,(i-1.5)*.077],[.51,.036,.077],{grain:'x',bevel:.004});
  }
  for(const side of [-1,1]){
    const x=side*.175;
    b.box('forgedIron',metal,[x,top,0],[.033,.008,.312],{grain:'z',bevel:.002});
    for(const z of [-.148,.148]){
      b.box('forgedIron',metal,[x,top-.019,z],[.033,.043,.015],{bevel:.002});
      nail(b,x,top+.004,z*.82);
    }
  }
  if(chest){
    b.box('forgedIron','#686960',[0,.19,.166],[.041,.056,.009],{bevel:.004});
    sweep(b,t=>[.028*Math.cos(t*tau),.159+.018*Math.sin(t*tau),.176+.004*Math.sin(t*tau)],20,()=>[.004,.004],metal,'forgedIron');
  }
}
function finial(b){
  const y0=.021,body=(u,v,side)=>{
    const width=.121*(1-.78*v),bend=-.105+v*.038+v**2.2*.26;
    const sweep=.16*(1-v)**2+.042*v;
    const x=bend+(u-.5)*sweep;
    const ridge=.006*Math.sin(u*tau*3+v*.8)*Math.sin(Math.PI*v);
    return [x,y0+.354*v+.082*v**3*(1-u),side*(width*(.65+.32*Math.sin(Math.PI*u))+.008+ridge)];
  };
  for(const sign of [-1,1])for(let i=0;i<16;i++)for(let j=0;j<20;j++){
    const pts=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([i,j])=>body(i/16,j/20,sign));
    b.face('firedTile','#68716d',pts,{uvs:[[0,0],[.07,0],[.07,.05],[0,.05]]});
    if(i===0||i===15){const t=i===0?0:1;
      b.face('firedTile','#68716d',[body(t,j/20,sign),body(t,(j+1)/20,sign),body(t,(j+1)/20,0),body(t,j/20,0)]);
    }
    if(j===19)b.face('firedTile','#797e74',[body(i/16,1,sign),body((i+1)/16,1,sign),body((i+1)/16,1,0),body(i/16,1,0)]);
  }
  for(let i=0;i<30;i++){
    const at=(a,d,r)=>[(d-.5)*.30-.048,.008+r*Math.sin(a*Math.PI),r*Math.cos(a*Math.PI)];
    for(const k of [0,1])b.face('firedTile','#656b68',[at(i/30,k,.121),at((i+1)/30,k,.121),at((i+1)/30,k,.104),at(i/30,k,.104)]);
    b.face('firedTile','#737a73',[at(i/30,0,.121),at((i+1)/30,0,.121),at((i+1)/30,1,.121),at(i/30,1,.121)]);
  }
}
export function drawSignatureJoinery(b,form,wood,d){
  if(['metalboard','griddle','chest'].includes(form)){ironwork(b,form,wood);return true;}
  if(form==='finial'){finial(b);return true;}
  if(form==='tenon'){
    // Two shoulders seat on either side of one actual shallow mortise.
    const pale='#c4a27b',dark='#977b57';
    for(const side of [-1,1]){
      b.box('planedWood',wood,[side*.162,.039,0],[.218,.078,.148],{grain:'x',bevel:.005});
      b.box('planedWood',wood,[0,.039,side*.057],[.108,.078,.035],{grain:'x',bevel:.002});
    }
    b.box('planedWood',pale,[0,.075,-.073],[.089,.079,.244],{grain:'z',bevel:.004});
    b.box('planedWood',pale,[0,.060,.109],[.066,.047,.121],{grain:'z',bevel:.003});
    for(const x of [-.020,.020])band(b,[x,.116,-.030],[x,.120,-.030],()=>[.009,.009],dark,'cutTimber');
    return true;
  }
  if(form==='rack'||form==='brace'){
    const crossed=(x,side)=>[x,.009,side*.145];
    for(const x of [-.19,.19])for(const side of [-1,1])
      band(b,crossed(x,side),[x,.31,-side*.044],()=>[.017,.016],wood,d.region==='peach'?'stumpBark':'planedWood');
    for(const side of [-1,1]){
      band(b,[-.244,.245,side*.012],[.244,.245,side*.012],()=>[.015,.014],wood);
      if(form==='brace')band(b,[-.19,.073,side*.104],[.19,.249,side*.019],()=>[.012,.010],wood);
    }
    for(const x of [-.19,.19])for(let j=0;j<3;j++)sweep(b,t=>[x+.022*Math.cos(t*tau),.248+.005*j,.028*Math.sin(t*tau)],16,
      ()=>[.0025,.0025],'#ac8b54','rope',5);
    return true;
  }
  return false;
}
