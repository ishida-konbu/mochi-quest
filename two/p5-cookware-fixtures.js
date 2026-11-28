import { profile, panel } from './p5-cookware-pottery.js';

const tau=2*Math.PI;
const around=(r,h,a)=>[r*Math.cos(a),h,r*Math.sin(a)];
const zero=[0,0,0];

// Thick ring lugs are cast with the shoulder. The opening goes through all
// four sides of the eye, leaving room for a bail or the tips of two mitts.
function ear(f,x,h,sign,width){
  const section=(angle,outer,depth)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    return [sign*(x+.009+.019*s+depth), h+(outer?.028:.013)*s, (outer?width:width*.54)*c];
  };
  for(const [outerA,outerB,depthA,depthB] of [[true,true,-.005,.008],[false,false,.008,-.005],[true,false,.008,.008],[false,true,-.005,-.005]])
    panel(f,26,1,(u,v)=>{
      const a=section(u*tau,outerA,depthA),b=section(u*tau,outerB,depthB);
      return a.map((n,i)=>n+(b[i]-n)*v);
    },'#575248','iron');
}

function liquid(f,r,h,kind){
  const oil=kind==='fry',broth=kind==='simmer';
  const col=oil?'#d5ad62':broth?'#b38a61':kind==='heat'?'#d5d3b6':'#b7c5b4';
  profile(f,[[r,h+.0017],[r*.976,h+.0003],[r*.79,h],[.001,h],[0,h]],col,'water',64);
  if(!['fry','heat','boil','blanch','simmer','steam'].includes(kind))return;
  for(let i=0;i<13;i++){
    const a=i*2.399+.53,rad=r*(.57+.29*Math.sin(9.7*i)),size=.0017+.0021*(.5+.5*Math.sin(i*7.6)),pos=around(rad,h,a);
    profile(f,[[size,0],[size*.81,size*.32],[size*.63,size*.46],[0,size*.52]],oil?'#f1d293':broth?'#d3ae83':'#d2d6c2','water',9,pos);
  }
}
export function cookingIron(f,kind){
  const pan=kind==='fry',r=pan?.181:.154;
  // The kettle's belly is wider than its mouth. A thickened lip protects
  // the knocking surface and the recessed bottom sits flat on the hearth.
  const shape=pan?[[0,.008],[.073,.008],[.084,.013],[.118,.032],[.154,.069],[r,.128],[r+.002,.14],
    [r-.001,.145],[r-.006,.144],[r-.009,.135],[.143,.075],[.092,.035],[.058,.027],[0,.027]]:
    [[0,.007],[.068,.007],[.075,.012],[.097,.019],[.133,.037],[r,.066],[r+.003,.093],[r-.002,.108],
      [r-.009,.126],[r-.008,.14],[r-.003,.145],[r-.003,.151],[r-.010,.154],[r-.015,.149],
      [r-.016,.137],[r-.017,.127],[r-.014,.105],[r-.010,.081],[.124,.05],[.081,.031],[0,.029]];
  profile(f,shape,'#68625a','iron',64);
  for(const sign of [-1,1])ear(f,r-.006,.108,sign,.032);
  liquid(f,pan?r*.923:r-.018,.117,kind);
}
function tub(f,kind){
  const at=(a,r,h)=>[r*Math.cos(a),h,r*.94*Math.sin(a)];
  const n=18;
  profile(f,[[.119,.006],[.147,.145]],'#8f795b','wood',72,zero,[1,1,.94]);
  for(let j=0;j<n;j++){
    const a=tau*(j+.014)/n,b=tau*(j+.986)/n;
    const wall=[[.114,.004],[.123,.006],[.15,.139],[.15,.146],[.143,.148],[.139,.145],[.113,.021],[.112,.016]];
    const tint=['#c3a071','#c9ab80','#b99a70','#ceb386','#c7a67b'][j%5];
    for(let k=0;k<wall.length-1;k++){
      const [r,h]=wall[k],[s,y]=wall[k+1];
      panel(f,3,1,(u,v)=>at(a+(b-a)*u,r+(s-r)*v,h+(y-h)*v),tint,k===3?'end':'wood',(u,v)=>[v,u]);
    }
    for(const end of [a,b])panel(f,1,1,(u,v)=>at(end,(.114+.037*v)-u*.008,.006+.139*v),'#a28a68','wood');
  }
  for(const [radius,h] of [[.129,.039],[.145,.117]])for(let row=0;row<2;row++)
    profile(f,[[radius-.001,h+row*.0033],[radius+.001,h+.001+row*.0033],[radius+.0015,h+.003+row*.0033],[radius,h+.004+row*.0033]],
      row?'#9e8254':'#b09360','basket',54,zero,[1,1,.94]);
  profile(f,[[.116,.018],[0,.018]],'#b79971','wood',48,zero,[1,1,.94]);
  // Dark wet wood below the water line remains visible through the surface.
  for(let j=0;j<n;j++){
    const a=tau*(j+.014)/n,b=tau*(j+.986)/n;
    panel(f,3,1,(u,v)=>at(a+(b-a)*u,.111+.023*v,.021+.099*v),j%3?'#8e775e':'#84735a','wood',(u,v)=>[v,u]);
  }
}
function rack(f){
  const rail=(a,b,r,col,tile)=>f.stroke([a,a.map((n,i)=>(n+b[i])*.5),b],r,col,tile,7,3);
  for(const x of [-.123,.123]){
    for(const z of [-.137,.137])rail([x,.004,z],[x,.113,z],.011,'#ab8e62','wood');
    rail([x,.105,-.155],[x,.105,.155],.014,'#b89767','wood');
  }
  for(let row=0;row<16;row++){
    const z=(row-7.5)*.019;
    // An opened bamboo culm makes a flattened splint with a shallow crown.
    panel(f,4,4,(u,v)=>[(u-.5)*.285,.115+.003*Math.sin(v*Math.PI),z+(v-.5)*.0156],'#d2b682','basket');
  }
  for(const x of [-.115,.114])for(let row=0;row<16;row++){
    const z=(row-7.5)*.019;
    f.stroke([[x-.006,.102,z-.011],[x-.004,.117,z-.005],[x+.002,.121,z],[x+.006,.117,z+.006],[x+.006,.106,z+.01]],
      .0018,'#99794f','basket',4,6);
  }
}
function slicer(f){
  // An actual throat below the skewed iron lets the shavings fall through.
  for(const side of [-1,1])panel(f,1,1,(u,v)=>[side*.118,.006+.039*v,(u-.5)*.324],'#a08465','wood');
  function board(z1,z2,h1,h2){
    const corners=[[-.119,h1,z1],[.119,h1,z1+.025],[.119,h2,z2+.025],[-.119,h2,z2]];
    for(let i=0;i<4;i++){
      const a=corners[i],b=corners[(i+1)%4];
      panel(f,1,1,(u,v)=>[a[0]+(b[0]-a[0])*u,.005+(a[1]+(b[1]-a[1])*u-.005)*v,a[2]+(b[2]-a[2])*u],
        '#bb9872',i%2?'wood':'end');
    }
    panel(f,1,1,(u,v)=>[(u-.5)*.238,h1+(h2-h1)*v,z1+(z2-z1)*v+.025*u],'#d5b78e','wood',(u,v)=>[v,u]);
  }
  board(-.173,-.025,.049,.051);board(.007,.15,.051,.049);
  panel(f,1,1,(u,v)=>[(u-.5)*.224,.057-.007*v,-.014+u*.025+.032*v],'#908d81','iron');
  panel(f,1,1,(u,v)=>[(u-.5)*.224,.057-.0008*v,-.014+u*.025+.004*v],'#c5c4b8','edge');
}
export function finishingFixture(f,op){
  if(op==='shave')slicer(f);
  else if(op==='dry')rack(f);
  else if(['cool','soak','pour'].includes(op))tub(f,op);
  else cookingIron(f,op);
}
