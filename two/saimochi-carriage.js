import * as THREE from './vendor/three.module.min.js';
import { SilkPanels } from './kosode.js';

const {PI, abs, cos, sin}=Math;
const vermilion='#8b433c', lacquer='#502e33', ink='#322e35', gold='#d3ae69',
  edgeGold='#edcc87', russet='#ac6f54', hemp='#d8b784';
const floor=1.42, clear=3.52;
const tau=2*PI;
const wheelRim=new THREE.TorusGeometry(1,.024,6,45);

function crest(b,side,x,y,z,r){
  b.rod([x-side*.008,y,z],[x+side*.016,y,z],r,'#3e3b3b');
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    b.ball(x+side*.020,y+sin(a)*r*.52,z+cos(a)*r*.52,
      .010,r*.31,r*.25,gold,[a+.4,0,0]);
  }
  b.ball(x+side*.033,y,z,.013,r*.18,r*.18,edgeGold);
}

function lacquerPanel(b,side,z){
  const x=side*1.005;
  b.box(x,1.765,z,.086,.48,.708,lacquer);
  const edge=x+side*.047;
  for(const y of [1.54,1.99])b.box(edge,y,z,.021,.018,.69,gold);
  for(const u of [-.344,.344])b.box(edge,1.765,z+u,.018,.44,.021,gold);
  const waves=(u,v)=>[
    [edge+side*.012,1.64+v,z+u-.20],
    [edge+side*.013,1.61+v,z+u-.123],
    [edge+side*.013,1.657+v,z+u+.014],
    [edge+side*.012,1.645+v,z+u+.133],
  ];
  b.stroke(waves(-.04,0),.009,'#789187',15);
  b.stroke(waves(.048,.032),.009,'#b59966',15);
  // Inlaid wings, a quiet crest, and scattered dots read from the side of the road.
  const wing=(a,c)=>[edge+side*.018,1.811+a,z+c];
  b.stroke([wing(0,-.194),wing(.069,-.122),wing(.069,-.033),wing(.032,.004),
    wing(.076,.062),wing(.086,.131),wing(.031,.202)],.014,gold,22);
  b.stroke([wing(.015,-.100),wing(.048,-.051),wing(.024,.015),wing(.055,.104)],.007,edgeGold,14);
  b.ball(...wing(.016,.019),.014,.017,.027,'#e3c89a');
  b.ball(...wing(-.028,.212),.012,.014,.019,'#d5b17c');
  for(const [a,c] of [[.082,-.21],[-.038,-.17],[.106,.219],[-.036,.252]])
    b.ball(...wing(a,c),.010,.008,.009,edgeGold);
}

function silkEave(b,side){
  const x=side*1.196;
  b.stroke([[x,3.530,-1.995],[x,3.510,-1.42],[x,3.505,-.56],
    [x,3.510,.42],[x,3.530,.91]],.055,vermilion,22);
  b.stroke([[x+side*.033,3.535,-1.995],[x+side*.033,3.513,-1.42],[x+side*.033,3.512,-.56],
    [x+side*.033,3.513,.42],[x+side*.033,3.535,.91]],.022,gold,22);
  for(let i=0;i<53;i++){
    const z=-1.979+.054*i, y=3.49-.085*sin(i*PI/9)**2;
    for(const j of [-1,1]){
      const u=.014*j;
      b.rod([x+side*.010,3.526,z+u],[x+side*.030,y-.165,z-u],.011,
        i%3===0?edgeGold:i%3===1?'#bd6b60':'#a25249',.007);
      b.rod([x+side*.029,y-.13,z-u],[x+side*.040,y-.205,z+2*u],.008,
        i%3===0?'#c0995e':'#a65851',.004);
    }
  }
}

function hungScreen(b,side,z){
  const x=side*1.015, width=.385;
  const cloth=new SilkPanels();
  cloth.cut(14,20,(u,v)=>[
    x+side*(.014+.027*cos(u*PI*6)*(.48+.52*v)),
    3.43-1.303*v+.05*sin(u*PI*3)*v**3,
    z+width*(u-.5)*(1-.27*v+.26*v**4),
  ],4);
  b.add(cloth.finish(),hemp);
  for(let i=0;i<26;i++){
    const t=i/25,y=3.43-1.303*t,w=width*.5*(1-.27*t+.26*t**4);
    const pts=Array.from({length:7},(_,j)=>[
      x+side*(.025+.027*cos(j*PI)*(.48+.52*t)),
      y+.05*sin(j*PI/2)*t**3,
      z+w*(j/3-1),
    ]);
    b.stroke(pts,.006,i%4?'#b69264':'#ebc98a',8,4);
  }
  b.stroke([[x+side*.044,3.39,z-.12],[x+side*.047,2.91,z-.052],
    [x+side*.081,2.76,z+.05],[x+side*.075,2.68,z+.02]],.018,vermilion,12);
  crest(b,side,x+side*.081,2.75,z+.049,.034);
}

export function paintSaimochiCabin(b){
  const roof=(u,v,lift=0)=>[
    (1.24+.026*abs(v)**3)*u,
    clear+.260-.209*u*u+.094*abs(v)**3+lift,
    -.54+1.465*v,
  ];
  // Cypress roof boards with raised copper-toned seams and a lacquered eave.
  for(let i=0;i<10;i++){
    const board=new SilkPanels(),from=i/5-1,to=(i+1)/5-1;
    board.cut(12,4,(u,v)=>roof(from+(to-from)*u,2*v-1),4);
    b.add(board.finish(),i%2?'#423840':ink);
  }
  for(let i=0;i<19;i++){
    const v=i/9-1;
    b.stroke(Array.from({length:13},(_,j)=>roof(j/6-1,v,.009)),i%3?.013:.019,
      i%3?'#695258':'#8c685b',16);
  }
  for(const v of [-1,1]){
    const arch=Array.from({length:15},(_,j)=>roof(j/7-1,v));
    b.stroke(arch,.048,lacquer,20);
    b.stroke(arch.map(([x,y,z])=>[x,y+.034,z+v*.019]),.018,gold,20);
    const brackets=[-.89,-.53,.53,.89];
    for(const x of brackets)b.rod([x,3.656,-.54+v*1.41],[x,3.493,-.54+v*1.345],.028,russet,.037);
    const ornament=roof(0,v,.03);
    b.ball(...ornament,.065,.056,.065,gold);
    b.ball(ornament[0],ornament[1]+.054,ornament[2],.035,.047,.035,vermilion);
  }

  b.box(0,floor+.04,-.56,1.89,.077,2.49,russet);
  b.box(0,floor+.091,-.76,1.57,.027,1.64,hemp);
  for(let i=0;i<37;i++)b.box(0,floor+.11,-1.56+.044*i,1.55,.008,.008,
    i%4?'#bd9a68':'#f0d294');
  b.box(0,1.524,-.43,.91,.056,.86,'#a75157');
  for(const s of [-1,1])b.box(s*.463,1.544,-.43,.017,.036,.88,gold);

  for(const side of [-1,1]){
    const x=side*.992;
    for(const z of [-1.63,.56]){
      b.box(x,2.53,z,.122,2.22,.122,lacquer);
      b.box(x+side*.063,2.52,z,.017,1.82,.018,russet);
      for(const y of [1.49,1.988,3.47])b.box(x,y,z,.149,.080,.154,gold);
      crest(b,side,x+side*.070,3.418,z,.048);
    }
    b.box(x,1.76,-.535,.091,.51,2.28,vermilion);
    for(const z of [-1.26,-.53,.20])lacquerPanel(b,side,z);
    for(const [y,dy,color] of [[1.435,.083,vermilion],[1.485,.024,gold],[2.017,.086,vermilion],
      [2.060,.017,gold],[3.486,.085,lacquer],[3.528,.021,gold]]){
      b.box(x+side*.027,y,-.535,.124,dy,2.45,color);
    }
    const eave=Array.from({length:15},(_,j)=>roof(side,j/7-1));
    b.stroke(eave,.058,lacquer,22);
    b.stroke(eave.map(([u,y,z])=>[u+side*.026,y+.024,z]),.018,gold,22);
    for(const z of [-1.41,.35])hungScreen(b,side,z);
    silkEave(b,side);
  }
  b.box(0,1.76,-1.61,1.87,.12,.12,vermilion);
  b.box(0,1.81,-1.68,1.84,.019,.021,gold);
  b.box(0,2.51,.57,1.85,1.06,.052,hemp);
  for(let i=0;i<31;i++)b.box(0,1.996+i*.034,.604,1.86,.012,.020,
    i%4?'#b38c62':'#dcb97e');
  for(const x of [-.58,0,.58])b.box(x,2.511,.621,.024,1.051,.015,vermilion);
  b.box(0,3.035,.622,1.86,.046,.033,lacquer);
}

export function paintSaimochiWheel(b,side){
  const x=side*.041;
  b.add(wheelRim,gold,[x,0,0],[.944,.944,.944],[0,PI/2,0]);
  b.add(wheelRim,vermilion,[x+side*.009,0,0],[.877,.877,.70],[0,PI/2,0]);
  for(let i=0;i<14;i++){
    const a=i*tau/14, y=sin(a),z=cos(a);
    b.rod([x,.152*y,.152*z],[x,.833*y,.833*z],.030,vermilion,.022);
    b.rod([x+side*.022,.222*y,.222*z],[x+side*.022,.797*y,.797*z],.008,gold,.004);
    b.ball(x+side*.022,.916*y,.916*z,.016,.018,.018,edgeGold);
  }
  b.rod([side*.124,0,0],[side*.167,0,0],.147,gold,.131);
  b.rod([side*.169,0,0],[side*.183,0,0],.109,lacquer,.104);
  crest(b,side,side*.180,0,0,.074);
}

export function paintSaimochiYoke(b){
  const strap=[[-.402,1.555,.390],[-.488,1.315,.447],[-.382,.997,.479],
    [0,.680,.486],[.382,.997,.479],[.488,1.315,.447],[.402,1.555,.390]];
  b.stroke(strap,.036,vermilion,26);
  b.stroke(strap.map(([x,y,z])=>[x,y+.022,z+.022]),.013,gold,25);
  for(const side of [-1,1]){
    b.rod([side*.294,1.169,.489],[side*.311,.903,.534],.013,gold);
    b.rod([side*.311,.914,.533],[side*.323,.814,.550],.033,vermilion,.014);
    b.ball(side*.316,.889,.542,.028,.029,.027,gold);
  }
}

export function paintSaimochiBrowband(b){
  const band=[[-.288,.178,.212],[-.241,.307,.194],[-.124,.400,.167],
    [0,.444,.151],[.124,.400,.167],[.241,.307,.194],[.288,.178,.212]];
  b.stroke(band,.025,lacquer,22);
  b.stroke(band.map(([x,y,z])=>[x,y+.013,z+.015]),.011,gold,22);
  b.ball(0,.415,.171,.053,.050,.024,vermilion);
  b.ball(0,.423,.191,.034,.032,.017,gold);
  b.ball(0,.423,.205,.016,.018,.011,'#8e6453');
}
