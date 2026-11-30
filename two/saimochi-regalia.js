import * as THREE from './vendor/three.module.min.js';
import { SilkPanels } from './kosode.js';
import { foldMark } from './emaki-costume.js';
import { brushWash } from './scroll-sculpt.js';

const {PI, abs, cos, sin, sign, sqrt}=Math;
const tau=2*PI;
const cinnabar='#a84b49', plum='#633749', gold='#d9b975', ivory='#fbf0d3';
export const SAIMOCHI_SCALE=.8;

let silk;
export function saimochiSilk(){
  if(silk)return silk;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const dye=canvas.getContext('2d');
  dye.fillStyle='#fbf4e3';dye.fillRect(0,0,512,512);
  const bolts=[
    ['#f4dfb3','#cc956c','#b79959'],
    ['#edeee0','#8ba79a','#bfaa84'],
    ['#a75352','#d98a77','#dcad77'],
    ['#734157','#b6757b','#cd9c69'],
  ];
  for(const [i,[ground,thread,edge]] of bolts.entries()){
    const x=i%2*256,y=(i>>1)*512*4/9;
    dye.save();dye.translate(x,y);dye.beginPath();dye.rect(0,0,256,512*4/9);dye.clip();
    dye.fillStyle=ground;dye.fillRect(0,0,256,512*4/9);
    for(let row=-1;row<7;row++)for(let col=-1;col<7;col++){
      const u=col*48+(row%2)*24,v=row*38;
      dye.lineWidth=1.6;dye.strokeStyle=thread;
      dye.beginPath();dye.moveTo(u-19,v+5);
      dye.bezierCurveTo(u-10,v-8,u-3,v-8,u+2,v-2);
      dye.bezierCurveTo(u+6,v+3,u+13,v+4,u+19,v-3);dye.stroke();
      dye.lineWidth=1.15;dye.strokeStyle=edge;
      dye.beginPath();dye.moveTo(u-17,v+10);
      dye.bezierCurveTo(u-8,v+1,u-3,v+1,u+2,v+6);
      dye.quadraticCurveTo(u+9,v+13,u+17,v+7);dye.stroke();
      dye.fillStyle=edge;
      for(let n=0;n<5;n++){
        const a=n*tau/5;
        dye.beginPath();dye.ellipse(u+cos(a)*4,v-11+sin(a)*4,2.6,1.8,a,0,tau);dye.fill();
      }
      dye.fillStyle=ground;dye.fillRect(u-1,v-12,2,2);
    }
    dye.restore();
  }
  // Thin alternating warp and weft lines keep the large motifs in the weave.
  for(let i=0;i<512;i+=2){
    dye.fillStyle=i%4?'rgba(255,247,224,.10)':'rgba(66,43,38,.07)';
    dye.fillRect(i,0,1,512);dye.fillRect(0,i,512,1);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  silk=brushWash(new THREE.MeshStandardMaterial({map,vertexColors:true,side:THREE.DoubleSide,roughness:.68}),.19);
  return silk;
}

function robe(u,v,lift=0){
  const a=(u-.5)*tau;
  const fall=(1-v)**1.45;
  const radius=.567-.259*v+.058*sin(PI*v)+lift+
    (.031*cos(7*a+v*1.5)+.012*cos(13*a-v))*fall;
  return [radius*sin(a),.218+.881*v+.024*sin(4*a+.5)*fall,
    -.045+radius*.78*cos(a)-.038*fall*(1-cos(a))];
}

export function saimochiRobes(){
  const silk=new SilkPanels();
  const hems=[
    [0,.075,'#9f473f'],[.071,.127,'#b75d56'],[.124,.171,'#db9b79'],
    [.168,.211,'#ead5a5'],[.208,.243,'#a7ac81'],[.24,.275,'#e0b576'],
  ];
  for(const [i,[start,end,color]] of hems.entries()){
    silk.cut(4,58,(u,v)=>robe(u,start+(end-start)*v,.017-i*.0014+.006*sin(PI*v)),4,color);
    silk.cut(1,58,(u,v)=>robe(u,start+.009*v,.025-i*.0014),4,i%2?'#e3bd92':'#f1d9a3');
  }
  silk.cut(25,72,(u,v)=>robe(u,.272+.728*v),0);
  for(const [start,end,color] of [[.275,.294,plum],[.293,.302,gold]]){
    silk.cut(2,72,(u,v)=>robe(u,start+(end-start)*v,.008),4,color);
  }
  // Each panel of the collar overlaps the one below it on the way to the shoulder.
  const collars=['#913b46','#c46759','#e1ae79','#a9ae87','#f2deaf'];
  for(const side of [1,-1])for(const [i,color] of collars.entries()){
    silk.cut(18,4,(u,v)=>{
      const turn=.5+side*(.149*(1-v)-.048*v)+side*i*.011+(u-.5)*.014;
      return robe(turn,1-.39*v,.016+(side<0?.004:0)+i*.002);
    },4,color);
  }
  // The pleated mo falls from the back and separates from the robe into a pale train.
  const train=(u,v,lift=0)=>{
    const w=.17+.344*v, across=u-.5;
    const pleat=cos(7*tau*u+.26*sin(PI*v));
    return [2*across*w,.69-.538*v+.023*pleat*(.4+.6*v),
      -.322-.453*v-.060*(1-abs(across)*2)*v+.030*pleat-v*.014+lift];
  };
  silk.cut(18,56,train,1);
  for(const [lo,hi,color] of [[.89,.942,'#9fac95'],[.94,.976,'#d2b58a'],[.975,1,ivory]]){
    silk.cut(3,56,(u,v)=>train(u,lo+(hi-lo)*v,-.004),4,color);
  }
  for(const u of [.12,.32,.50,.68,.88]){
    foldMark(silk,train,[[u,.14],[u+.018,.40],[u+.007,.71],[u,.94]],.026,'#f4ead2',-.008);
  }
  return silk.finish();
}

export function saimochiSleeve(side){
  const silk=new SilkPanels(),reach=side>0?.366:.257;
  const sleeve=(u,v,lift=0)=>{
    const a=u*tau, lateral=sign(sin(a))*sqrt(abs(sin(a))), height=sign(cos(a))*sqrt(abs(cos(a)));
    const fall=(1-height)*.5;
    return [side*(.269+.224*v+.054*sin(PI*v))+lateral*(.113+.054*sin(PI*v*.85)+lift),
      .858-.105*v+height*(.110+.043*v+lift)-(.247+.064*sin(PI*v))*fall*v**.74,
      -.031+reach*v+.032*sin(PI*v)+.017*cos(5*a-v)*fall];
  };
  silk.cut(22,46,sleeve,0);
  // The lower part of the cuff is sewn shut. The upper slit follows the actual hand.
  const cuff=(u,v)=>{
    const a=.232+.268*v,p=sleeve(a,1),q=sleeve(1-a,1);
    return p.map((n,i)=>n+(q[i]-n)*u+(i===2?.018*sin(PI*u)*(1-v):0));
  };
  silk.cut(12,14,cuff,0);
  silk.cut(2,14,(u,v)=>cuff(u,v*.095),4,'#b77659');
  for(const [i,tint] of [plum,cinnabar,'#db9a70','#b2b18b',gold,ivory].entries()){
    silk.cut(2,46,(u,v)=>{
      const q=sleeve(u,.895+.016*(i+v),.012+i*.0013);
      q[2]+=.021*i/5;return q;
    },4,tint);
  }
  silk.cut(5,42,(u,v)=>{
    const q=sleeve(u,1,-.021*v);
    q[2]-=.065*v;return q;
  },2);
  return silk.finish();
}

export function paintSaimochiHair(b){
  const hair='#2d2833', lacquer='#483443';
  b.ball(0,1.420,-.100,.405,.221,.296,hair);
  b.ball(0,1.111,-.255,.376,.428,.168,hair);
  for(const side of [-1,1]){
    b.ball(side*.308,1.306,.083,.112,.244,.126,hair);
    for(let i=0;i<8;i++){
      const k=i/7;
      b.stroke([[side*(.035+.177*k),1.625-.028*k,-.025+.137*k],
        [side*(.162+.137*k),1.584-.027*k,-.132+.243*k],
        [side*(.297+.080*k),1.442-.009*k,-.192+.353*k],
        [side*(.327+.045*k),1.234-.022*k,-.324+.493*k],
        [side*(.287+.019*k),1.031+.022*k,-.363+.536*k]],.012,i%3?hair:lacquer,16);
    }
  }
  for(let i=-3;i<=3;i++){
    const u=i/3,x=u*.27;
    b.stroke([[x*.7,1.128,-.341],[x*.93,.91,-.421],[x*.88,.701,-.456],
      [x*.69,.562+.018*abs(u),-.516+.037*abs(u)]],.057-abs(u)*.016,i%2?'#382c3a':hair,13);
    b.stroke([[x*.83,1.082,-.404],[x*.94,.883,-.446],[x*.87,.708,-.504],[x*.69,.575,-.548]],.005,'#604653',12);
  }
  const comb=Array.from({length:13},(_,i)=>{
    const u=i/6-1;
    return [u*.271,1.565+.056*(1-u*u),.161+.058*(1-u*u)];
  });
  b.stroke(comb,.022,'#784b37',20);
  b.stroke(comb.map(([x,y,z])=>[x,y+.014,z+.009]),.012,gold,20);
  for(const side of [-1,1]){
    const x=.172*side,y=1.603,z=.224;
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      b.ball(x+cos(a)*.029,y+sin(a)*.026,z,.015,.021,.009,ivory,[0,0,a+.98]);
    }
    b.ball(x,y,z+.010,.014,.014,.010,gold);
  }
}

export function paintFoldingFan(b){
  const slats=15;
  const leaf=(u,v)=>{
    const a=(u-.5)*1.55,r=.071+v*(.291+.018*cos(PI*(u-.5)));
    return [r*sin(a),r*cos(a),.012+.025*sin(PI*v)+.006*cos(tau*u*slats)*v];
  };
  for(let i=0;i<slats;i++){
    const sheet=new SilkPanels();
    sheet.cut(4,3,(u,v)=>leaf((i+u)/slats,v),4);
    b.add(sheet.finish(),i%2?'#e2c297':'#ebd3a5');
    b.rod([0,0,0],leaf(i/slats,1),i===0?.009:.004,i===0?'#a16a43':'#bc9567');
  }
  b.rod([0,0,0],leaf(1,1),.009,'#a16a43');
  for(const [v,color] of [[.69,'#a57562'],[.76,'#80918b'],[.98,gold]]){
    const edge=Array.from({length:22},(_,i)=>leaf(i/21,v).map((q,j)=>j===2?q+.003:q));
    b.stroke(edge,.0048,color,22);
  }
  b.ball(.016,.271,.047,.030,.028,.006,'#c5755a');
  b.stroke([[0,-.009,0],[-.017,-.031,.012],[-.046,-.040,.021],[-.052,-.056,.026]],.006,cinnabar,12);
  b.rod([-.052,-.055,.026],[-.072,-.089,.032],.009,gold,.004);
  b.ball(0,.012,.011,.015,.016,.009,'#9b6c43');
}
