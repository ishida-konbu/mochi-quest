import {netFrame,harvestLoad} from './p55-working-entrances.js';
// Tools rest on existing furniture. Shelf interiors take their load at their
// actual slat or plank top; a chest lid stays clear of upright assemblies.
const tau=Math.PI*2;
function turned(b,kind,tint,x,y,z,profile,segments=20){
  const point=(j,p)=>[x+p[0]*Math.cos(tau*j/segments),y+p[1],z+p[0]*Math.sin(tau*j/segments)];
  for(let k=1;k<profile.length;k++)for(let j=0;j<segments;j++){
    // The profile runs up the outer wall, over the lip and down the inner wall.
    const a=profile[k-1],c=profile[k];
    b.face(kind,tint,[point(j,a),point(j,c),point(j+1,c),point(j+1,a)],{seed:k%3,grain:'y'});
  }
}
function tray(b,x,y,z,r){
  turned(b,'culmSkin','#ad966a',x,y,z,[[.77*r,0],[.82*r,.013],[r,.045],[r,.060],[r-.012,.060],[.78*r,.018],[.001,.018]],24);
  for(let j=-4;j<=4;j++){
    const p=j*r*.15,half=Math.sqrt((r*.78)**2-p*p);
    b.beam('rush','#b5a477',[x-half,y+.020,z+p],[x+half,y+.020,z+p],.011,.006);
  }
}
function cord(b,points,width,tone){
  for(let j=1;j<points.length;j++)b.beam('rope',tone,points[j-1],points[j],width,width);
}
function fishGear(b,h,rank,shelf){
  const y=h,zbase=-.03;
  // Coil and float line, each turn lies on the board or previous strand.
  const coil=Array.from({length:75},(_,i)=>{
    const a=i*tau/17,r=.052+.00125*i;
    return [-.24+Math.cos(a)*r,y+.009,zbase+Math.sin(a)*r*.85];
  });
  cord(b,coil,.015,'#947b51');
  const floats=[-.035,.08,.19,.31],line=floats.map((x,i)=>[x,y+.045,.02+.033*Math.sin(i)]);
  cord(b,line,.010,'#786c50');
  for(const [x,cy,z] of line)turned(b,'cutTimber','#b99b66',x,y,z,[[.019,0],[.037,.012],[.047,.043],[.036,.069],[.021,.080],[.009,.080]],12);
  if(!shelf)return;
  if(rank>1){netFrame(b);return;}
  // The headline is lashed to two shelf uprights. A strip of net sags
  // between the lashings and folds forward onto the lower shelf.
  const at=(i,j)=>{const u=i/12,v=j/5;return [-.421+.842*u,.18+v*.53-.064*Math.sin(Math.PI*u)*v,.217+.029*Math.sin(Math.PI*u)*(1-v)];};
  for(let i=0;i<=12;i++)for(let j=0;j<5;j++)if(!(i+j&1))for(const d of [-1,1]){
    if(i+d>=0&&i+d<=12)cord(b,[at(i,j),at(i+d,j+1)],.009,'#a69169');
  }
  cord(b,Array.from({length:13},(_,i)=>at(i,5)),.015,'#877353');
}
function riceWork(b,h,rank){
  // A shallow winnowing tray has a flat working bed and an upturned reed lip.
  tray(b,.14,h,.012,.186);
  const r=.132;
  for(let i=0;i<36;i++){
    const a=i*2.39996,d=r*Math.sqrt((i+.5)/36),x=.14+d*Math.cos(a),z=.012+d*Math.sin(a);
    const col=i%4?'#d3bb80':'#c7a76c';
    b.beam('thatchStem',col,[x-.010,h+.024,z-.005],[x+.010,h+.028,z+.004],.009,.008);
  }
  if(rank<2)return;
  // A bound sheaf, stem ends on the bench and seed heads held over the tray.
  for(let i=0;i<13;i++){
    const dz=(i-6)*.007,z=-.065+dz;
    b.beam('thatchStem','#b4a065',[-.49,h+.009,z],[-.12,h+.038,z+dz*.8],.009,.008);
    b.beam('thatchStem','#c8ac6b',[-.12,h+.038,z+dz*.8],[-.063,h+.022,z+dz*1.4],.014,.010);
  }
  for(const x of [-.36,-.34])b.beam('rope','#85724e',[x,h+.020,-.132],[x,h+.035,-.003],.012,.012);
}
function shopTools(b,h,region){
  // Fitted measuring frame. Beads run along actual rods inside the groove.
  const base=-.17,cy=h+.024,forward=.015,W=.42,D=.202;
  for(const x of [base-W/2,base+W/2])b.box('planedWood','#63503f',[x,cy,forward],[.019,.048,D],{bevel:.004});
  for(const z of [forward-D*.46,forward+D*.46,forward-.022])b.box('planedWood','#786044',[base,cy,z],[W,.043,.015],{bevel:.002});
  for(let i=0;i<8;i++){
    const x=base+(i-3.5)*.047;
    b.beam('culmSkin','#b49b68',[x,cy,forward-D*.46],[x,cy,forward+D*.46],.006,.006);
    for(let j=0;j<4;j++){
      const z=forward+(j===0?-.058:.012+(j-1)*.027);
      const p=(a,r,dz)=>[x+Math.cos(a)*r,cy+Math.sin(a)*r,z+dz];
      for(let k=0;k<8;k++){
        const a=k*tau/8,c=(k+1)*tau/8;
        b.face('urushi','#825b3c',[p(a,.006,-.010),p(c,.006,-.010),p(c,.018,0),p(a,.018,0)]);
        b.face('urushi','#825b3c',[p(a,.018,0),p(c,.018,0),p(c,.006,.010),p(a,.006,.010)]);
      }
    }
  }
  if(region==='sakai'){
    turned(b,'kilnGlaze','#a1a99a',.23,h,.018,[[.067,0],[.057,.012],[.091,.031],[.13,.086],[.128,.10],[.118,.097],[.099,.062],[.060,.026],[.001,.026]]);
  }else{
    for(let k=0;k<4;k++)b.box('washi',k%2?'#d7c6a1':'#d8cfaf',[.24,h+.004+k*.007,.007],[.215,.007,.266],{bevel:.002});
    for(const x of [.17,.23,.29])b.beam('linen','#756a52',[x,h+.032,-.133],[x,h+.032,-.103],.008,.008);
  }
}
function courtTools(b,h,region){
  // The guest-facing tray and covered cups leave a serving handhold on either side.
  b.box('urushi','#804e3d',[.02,h+.014,0],[.61,.028,.31],{grain:'x',bevel:.013});
  for(const z of [-.148,.148])b.box('urushi','#874d36',[.02,h+.04,z],[.61,.043,.014],{grain:'x',bevel:.005});
  for(const x of [-.278,.318])b.box('urushi','#874d36',[x,h+.04,0],[.014,.043,.29],{grain:'z',bevel:.005});
  for(const x of [-.104,.118]){
    const tone=region==='todaiji'?'#786e59':'#a0a493';
    turned(b,'kilnGlaze',tone,x,h+.028,-.016,[[.038,0],[.046,.011],[.058,.036],[.069,.069],[.066,.078],[.059,.078],[.046,.028],[.001,.024]],20);
  }
}
function orchard(b,h){
  tray(b,-.02,h,.002,.205);
  for(const [x,z,r] of [[-.088,-.06,.055],[.043,-.058,.058],[-.028,.073,.061]]){
    const base=h+.021;
    const p=(a,t)=>{
      const lat=(t-.5)*Math.PI,s=Math.cos(lat),seam=1-.095*Math.max(0,Math.cos(a))**16;
      return [x+r*s*seam*Math.cos(a),base+r*(1+Math.sin(lat))-.006*Math.max(0,t-.7),z+r*.94*s*Math.sin(a)];
    };
    for(let j=0;j<9;j++)for(let i=0;i<16;i++){
      const a=i*tau/16,c=(i+1)*tau/16;
      b.face('limeWall',Math.cos(a-.7)>.2?'#d39278':'#d8b58a',[p(a,j/9),p(a,(j+1)/9),p(c,(j+1)/9),p(c,j/9)]);
    }
    b.beam('bark','#786548',[x,base+2*r-.006,z],[x+.008,base+2*r+.011,z+.005],.008,.007);
  }
}
export function householdTools(b,d,form,height){
  if(!['table','shelf','drawers','coffer'].includes(form))return;
  const shelf=form==='shelf';
  // Lower shelf boards are 44 mm thick; slatted racks top out at 0.5045 m.
  const racks=/干|編|網|籠/.test(d.name);
  const h=shelf?(racks?.5045:.502):height;
  switch(d.region){
    case 'coast':case 'tsuruga':fishGear(b,h,d.rank,shelf);break;
    case 'terraces':if(shelf && /米俵|稲束|米蔵/.test(d.name))harvestLoad(b);else riceWork(b,h,d.rank);break;
    case 'sakai':case 'market':shopTools(b,h,d.region);break;
    case 'kyo':case 'todaiji':courtTools(b,h,d.region);break;
    case 'peach':orchard(b,h);break;
  }
}
