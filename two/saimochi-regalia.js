import { SilkPanels } from './kosode.js';

const {cos,sin,PI}=Math;
const plum='#6d3c53', wine='#96464e', gilt='#d1aa62', ivory='#e8d6ac';

export const SAIMOCHI_SCALE=.8;
export const SAIMOCHI_CABIN_FLOOR=1.42;
export const SAIMOCHI_CABIN_CLEAR=3.52;

export function saimochiRobes(){
  const panels=new SilkPanels();
  const folds=(u,v,width,y,z)=>{
    const angle=(u-.5)*2*PI;
    const pleat=1+.045*cos(9*angle+1.8*v)+.019*cos(17*angle);
    return [width*sin(angle)*pleat,y+.024*cos(3*angle),z+.79*width*cos(angle)*pleat];
  };
  const hems=['#bc7269','#ead2a2','#8a5974','#c29a5f','#ac605b','#79465e'];
  for(const [i,tint] of hems.entries()){
    panels.cut(4,44,(u,v)=>folds(u,v,.54-i*.012,.177+i*.047+.053*v,-.057),4,tint);
  }
  panels.cut(15,58,(u,v)=>{
    const width=.49-.189*v+.055*sin(PI*v);
    return folds(u,v,width,.443+.618*v,-.032);
  },4,plum);
  // Each silk layer is exposed where the robe overlaps below the face.
  const collar=['#e9cfad','#a84d55','#a48f85','#dab971','#e9dbb7'];
  for(const [i,tint] of collar.entries())for(const side of [-1,1]){
    panels.cut(14,4,(u,v)=>{
      const y=1.058-v*(.40-i*.025);
      const x=side*(.29-(.36-i*.033)*v)+.033*u;
      return [x,y,.237+.139*v+i*.002+(u-.5)*.011];
    },4,tint);
  }
  return panels.finish();
}

export function paintSaimochiHair(b) {
  b.ball(0,1.416,-.099,.409,.227,.294,'#302930');
  b.ball(0,1.112,-.263,.377,.437,.156,'#302830');
  for(const side of [-1,1]){
    b.ball(side*.314,1.300,.085,.110,.234,.124,'#342c31');
    b.stroke([[side*.175,1.594,.060],[side*.323,1.498,.136],[side*.387,1.340,.171],
      [side*.353,1.183,.169],[side*.293,1.044,.19]],.016,'#453539',16);
    b.stroke([[side*.356,1.422,-.118],[side*.341,1.197,-.244],[side*.283,.927,-.337]],.006,'#63505a',12);
  }
  b.stroke([[-.273,1.528,.143],[-.13,1.579,.198],[0,1.595,.229],[.13,1.579,.198],[.273,1.528,.143]],.017,gilt,16);
  b.ball(0,1.607,.243,.048,.046,.024,gilt);
  for(const side of [-1,1])b.ball(side*.041,1.622,.225,.026,.019,.019,ivory);
  b.ball(0,1.614,.265,.019,.020,.009,'#894d50');
}

export function paintFoldingFan(b){
  const pivot=[0,0,0], edge=[];
  for(let i=0;i<=9;i++){
    const a=(i/9-.5)*1.42;
    const r=.317+(i%2)*.010;
    edge.push([r*sin(a),r*cos(a),.010]);
    b.rod(pivot,edge[i],.009,i%2?gilt:'#77533f');
  }
  for(const [i,tint] of ['#debf8d','#d5a879','#a9635b'].entries()){
    b.stroke(edge.map(([x,y,z])=>[x*(1-.09*i),y*(1-.09*i),z+.005]),.018,tint,22);
  }
  b.ball(0,.016,.001,.019,.019,.012,gilt);
}

export function paintSaimochiCabin(b){
  const timber='#65423c', black='#342f35', screen='#c8a877';
  const roof=(u)=>SAIMOCHI_CABIN_CLEAR+.31-.21*u*u;
  b.box(0,SAIMOCHI_CABIN_FLOOR+.038,-.56,1.89,.078,2.49,'#9b7265');
  b.box(0,1.505,-.58,1.16,.046,1.38,'#ae6d64');
  for(const side of [-1,1]){
    const x=side*.99;
    for(const z of [-1.63,.56]){
      b.box(x,2.56,z,.115,2.25,.111,timber);
      for(const y of [1.52,3.48])b.box(x,y,z,.145,.095,.147,gilt);
    }
    b.box(x,1.69,-.535,.082,.51,2.30,plum);
    for(const [y,tint] of [[1.448,timber],[1.728,gilt],[1.957,timber],[3.527,gilt]])
      b.box(x,y,-.535,.115,.063,2.43,tint);
    for(let j=0;j<2;j++){
      const z=j?.27:-1.35;
      b.box(x,2.65,z,.073,1.35,.28,screen);
      for(let i=0;i<22;i++)b.box(x+side*.041,2.015+i*.06,z,.013,.012,.28,i%3?'#b49168':'#ddbe83');
    }
    // Short silk fringe leaves the passenger visible through the side lights.
    for(let i=0;i<42;i++){
      const z=-1.64+i*.053, y=3.50-.08*sin(i*.73)**2;
      b.rod([x+side*.062,3.542,z],[x+side*.065,y-.15,z+.014*sin(i)],.011,i%4===1?ivory:i%4===2?gilt:wine,.007);
    }
    for(const z of [-1.23,-.54,.14]){
      const centre=[x+side*.048,1.69,z];
      for(let i=0;i<5;i++){
        const a=i*2*PI/5;
        b.ball(centre[0],centre[1]+sin(a)*.047,z+cos(a)*.047,.009,.028,.024,gilt);
      }
      b.ball(...centre,.011,.025,.025,ivory);
    }
  }
  for(let i=-8;i<=8;i++){
    const u=i/8;
    b.box(u*1.15,roof(u),-.54,.154,.113,2.80,black,[0,0,-.26*u]);
  }
  for(const z of [-1.975,.895]){
    const arch=Array.from({length:11},(_,i)=>{const u=i/5-1;return [1.24*u,roof(u)+.015,z];});
    b.stroke(arch,.052,timber,20);
    b.stroke(arch.map(([x,y,z])=>[x,y+.043,z]),.019,gilt,20);
  }
  for(const side of [-1,1]){
    b.stroke([[side*1.25,3.69,-2.04],[side*1.188,3.60,-1.51],[side*1.172,3.59,-.54],
      [side*1.188,3.60,.44],[side*1.25,3.69,.955]],.047,timber,20);
    b.stroke([[side*1.248,3.72,-2.04],[side*1.19,3.633,-1.51],[side*1.174,3.616,-.54],
      [side*1.19,3.633,.44],[side*1.248,3.72,.955]],.013,gilt,20);
  }
  for(const x of [-.91,.91]){
    b.stroke([[x,3.62,-1.76],[x*.99,3.24,-1.67],[x*.89,2.86,-1.67]],.031,wine);
    b.ball(x*.89,2.83,-1.67,.072,.122,.068,gilt);
  }
  b.box(0,1.82,-1.61,1.09,.05,.09,wine);
  b.box(0,2.50,.59,1.87,1.08,.06,screen);
  for(let i=0;i<22;i++)b.box(0,2.004+i*.047,.63,1.86,.012,.017,i%3?'#ad8c63':'#d8b883');
}
