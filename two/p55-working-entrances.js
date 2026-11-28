// Bundles and drying gear live within the footprint of the fitted shelf.
// Keep the passage from the receiving floor to the sleeping room clear.
const tau=Math.PI*2;

export function netFrame(b){
  const height=1.53,back=-.196;
  for(const x of [-.454,.454]){
    b.beam('dampWood','#846941',[x,.17,back],[x,height+.052,back],.043,.042);
    for(const y of [.28,.52,1.48])b.box('rope','#b39a70',[x,y,back],[.056,.026,.055],{bevel:.005});
  }
  b.beam('culmSkin','#a08b60',[-.50,height,back],[.50,height,back],.047,.045);
  const meshPoint=(i,j)=>{
    const u=i/10,v=j/6;
    const sag=Math.sin(Math.PI*u);
    return [-.45+.90*u,1.48-.88*v-.075*sag*(1-v),back+.14*v*v+.036*Math.sin(u*9+v)*v];
  };
  for(let j=0;j<6;j++)for(let i=0;i<=10;i++)if((i+j)%2===0){
    for(const k of [-1,1])if(i+k>=0&&i+k<=10){
      b.beam('rope','#655e45',meshPoint(i,j),meshPoint(i+k,j+1),.014,.013);
    }
  }
  for(let i=0;i<10;i++)b.beam('rope','#a38d63',meshPoint(i,0),meshPoint(i+1,0),.019,.018);
  for(let i=0;i<=10;i+=2){
    const [x,y,z]=meshPoint(i,0);
    b.box('cutTimber','#b7955c',[x,y,z],[.067,.042,.045],{bevel:.011});
  }
}

function bale(b,cx,y,cz,r,length){
  const profile=[[-.50,.70],[-.46,.91],[-.32,1],[.32,1],[.46,.91],[.50,.70]];
  const point=(s,t,k,extra=0)=>[cx+length*s,y+(r*t+extra)*Math.cos(k*tau/14),cz+(r*t+extra)*Math.sin(k*tau/14)];
  for(let i=1;i<profile.length;i++)for(let k=0;k<14;k++){
    const [a,sa]=profile[i-1],[c,sc]=profile[i];
    b.face('rush',k%3?'#b59960':'#c3aa73',[point(a,sa,k),point(a,sa,k+1),point(c,sc,k+1),point(c,sc,k)],{grain:'x'});
  }
  for(const s of [-.50,.50]){
    b.face('strawButt','#ab915d',Array.from({length:14},(_,k)=>point(s,.70,s>0?k:13-k)));
    for(const k of [1,4])b.beam('rope','#8c744c',point(s,.70,k),point(s,.70,k+7),.016,.014);
  }
  for(const s of [-.30,0,.30])for(let k=0;k<14;k++)
    b.beam('rope','#8b784e',point(s,1,k,.002),point(s,1,k+1,.002),.018,.012);
}

// Two bound bales and a fresh sheaf are set down just inside the receiving
// bay. The cart track stays clear down the middle of the packed-earth floor.
export const grainDelivery={x:1.03,z:.97,width:.98,depth:.67,top:1.12};
export function drawGrainDelivery(b){
  const {x,z}=grainDelivery;
  bale(b,x,.35,z-.145,.17,.94);
  bale(b,x,.35,z+.15,.17,.92);
  bale(b,x,.615,z,.15,.78);
  for(let i=0;i<13;i++){
    const f=(i-6)/6;
    const foot=[x-.37,.70,z+.073*f],tie=[x-.16,.825,z+.039*f];
    const shoulder=[x+.11+.025*f,1.075-.065*f*f,z+.12*f];
    const tip=[x+.35+.035*f,.89+.09*f*f,z+.17*f];
    b.beam('thatchStem','#bfa457',foot,tie,.021,.018);
    b.beam('thatchStem','#d4b358',tie,shoulder,.024,.020);
    b.beam('strawButt',i%3?'#d7ad4e':'#bd9141',shoulder,tip,.042,.034);
  }
  b.box('rope','#836746',[x-.16,.827,z],[.047,.057,.112],{bevel:.009});
}
export function harvestLoad(b){
  bale(b,0,.174+.126,0,.126,.78);
  // Unthreshed sheaves hang head down over a drying pole above the load.
  // The two fans of each tied bundle straddle the pole.
  const railY=1.59,railZ=-.142;
  for(const x of [-.455,.455]){
    b.beam('culmSkin','#a18b64',[x,.17,railZ],[x,railY+.06,railZ],.048,.047);
    b.box('rope','#8c7454',[x,railY-.008,railZ],[.067,.036,.065],{bevel:.006});
  }
  b.beam('culmSkin','#ab9466',[-.50,railY,railZ],[.50,railY,railZ],.051,.053);
  for(let clump=0;clump<3;clump++)for(const side of [-1,1]){
    const cx=(clump-1)*.268;
    for(let stem=0;stem<9;stem++){
      const f=(stem-4)/4,drift=.017*Math.sin(stem*4+clump);
      const root=[cx+.026*f,railY+.039+drift,railZ];
      const waist=[cx+.036*f,railY-.035,railZ+side*.071];
      const neck=[cx+.096*f,railY-.32+drift,railZ+side*(.090+.027*(1-f*f))];
      const head=[neck[0]+.034*f,railY-.45+drift,neck[2]+side*.013];
      b.beam('thatchStem','#b39655',root,waist,.017,.016);
      b.beam('thatchStem',stem%3?'#c4ac65':'#ae9859',waist,neck,.019,.015);
      b.beam('strawButt',stem%2?'#bb9a50':'#d2b266',neck,head,.027,.024);
    }
    b.box('rope','#87714e',[cx,railY-.048,railZ+side*.072],[.096,.024,.039],{bevel:.008});
  }
  // The shelf top carries the sheaves being sorted.
  for(let n=0;n<3;n++)for(let i=0;i<8;i++){
    const t=tau*i/8,z=(n-1)*.102,y=.5045+.051;
    const foot=[-.39,y+.039*Math.cos(t),z+.038*Math.sin(t)];
    const tie=[-.13,y+.045+.017*Math.cos(t),z+.018*Math.sin(t)];
    const tip=[.28+.032*Math.cos(t*3),y+.145+.067*Math.cos(t),z+.063*Math.sin(t)];
    b.beam('thatchStem','#b7a161',foot,tie,.024,.014);
    b.beam('thatchStem','#c3a662',tie,tip,.025,.017);
    b.beam('strawButt','#ac8e48',tip,[tip[0]+.12,tip[1]-.069,tip[2]+.016*Math.sin(t)],.036,.023);
    const loop=(a)=>[-.13,y+.045+.03*Math.cos(a),z+.035*Math.sin(a)];
    b.beam('rope','#87704b',loop(t),loop(t+tau/8),.015,.011);
  }
}

export function shopCurtain(b,counter,region){
  const {x,z,top}=counter,bar=1.96,rail=z-.16;
  const dye=region==='sakai'?'#675344':region==='kyo'?'#8d635a':'#4f6671';
  for(const u of [-.51,.51])
    b.beam('planedWood','#8c7454',[x+u,top,rail],[x+u,bar+.035,rail],.041,.043);
  b.beam('culmSkin','#b8a171',[x-.57,bar,rail],[x+.57,bar,rail],.040,.044);
  for(let panel=0;panel<3;panel++){
    const left=x-.49+panel*.333;
    const at=(k,v)=>{
      const u=k/5,fold=.021*Math.sin((panel+u)*8);
      return [left+u*.315,bar-.014-(.36+.027*panel)*v+.016*Math.cos(u*6)*v,rail+.02+fold*(.4+.6*v)];
    };
    for(let k=0;k<5;k++)for(const [a,c,tint] of [[0,.76,dye],[.76,.80,'#d3c5a1'],[.80,1,dye]]){
      const quad=[at(k,a),at(k,c),at(k+1,c),at(k+1,a)];
      b.face('silk',tint,quad,{seed:panel});b.face('silk',tint,quad.slice().reverse(),{seed:panel});
    }
    for(const k of [0,4])b.box('silk',dye,[at(k,0)[0]+.024,bar-.001,rail],[.044,.062,.052],{bevel:.005});
  }
}

export function receptionBlinds(b,length){
  // The guest can look into the central dais between two bound bamboo blinds.
  // Their pull cords loop back over the rolled lower rails.
  for(const side of [-1,1]){
    const x=side*(length/2-.39),z=.034,w=.58;
    b.box('planedWood','#745b43',[x,2.342,z],[w+.055,.061,.075],{grain:'x',bevel:.008});
    for(let i=0;i<29;i++){
      const y=2.306-i*.029;
      b.box('culmSkin',i%4?'#b29564':'#c4aa76',[x,y,z],[w,.025,.024],{grain:'x',bevel:.005});
    }
    for(const edge of [-1,1]){
      const u=x+edge*(w/2-.020);
      b.box('silk','#78625e',[u,1.90,z+.016],[.047,.837,.016],{grain:'y'});
      b.box('silk','#a48a68',[u,1.90,z+.027],[.013,.837,.006],{grain:'y'});
      const v=x+edge*.155;
      b.beam('rope','#84744d',[v,2.34,z-.017],[v,1.46,z-.034],.014,.015);
      b.beam('rope','#84744d',[v,1.46,z-.034],[v,1.452,z+.043],.014,.015);
      b.beam('rope','#84744d',[v,1.452,z+.043],[v,1.65,z+.040],.014,.015);
    }
    b.beam('culmSkin','#ac8654',[x-w/2-.018,1.468,z],[x+w/2+.018,1.468,z],.066,.068);
  }
}
