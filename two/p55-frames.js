import {trackBottom,guideDepth} from './p55-door-track.js';
import {regionalWallPanel} from './p55-regional-facades.js';
import {regionalPost} from './p55-regional-post.js';
const trim='#936e4f',reed='#c3ab79',stone='#a49e90';
function blocks(b,ink){
  return (x,y,z,w,h,d,col=ink,grain='x',finish='planedWood',bevel=.006,seed=0)=>
    b.box(finish,col,[x,y,z],[w,h,d],{grain,bevel,seed});
}
export function drawWall(b,d,L,ink){
  const box=blocks(b,ink),w=L*.5-.10,c=-L*.25,start=c-w/2,end=c+w/2;
  const plaster=/土|塗壁|白壁|漆喰|真壁|黒腰|水切/.test(d.name),lattice=/格子|開放|風抜き/.test(d.name);
  const bamboo=/竹|網代|編枝|編潮/.test(d.name),grass=/藁|薄/.test(d.name),shell=/貝/.test(d.name);
  const base=/腰/.test(d.name)?.82:.265,stoneBase=/石腰/.test(d.name);
  const face=/朱/.test(d.name)?'urushi':'planedWood';
  const panelTint=/黒腰/.test(d.name)?'#695e51':ink;
  const boards=(bot,top,n)=>{
    for(let i=0;i<n;i++){
      const x=start+.043+(w-.086)*(i+.5)/n;box(x,(bot+top)/2,0,(w-.086)/n-.003,top-bot,.072,panelTint,'y',face,.003,i);
    }
  };
  const regional=regionalWallPanel(b,d,L,ink);
  if(!regional){
    if(base>.3){
      if(stoneBase||shell)for(let j=0;j<3;j++)for(let i=0;i<6;i++){
        const pitch=(w-.085)/6;
        box(start+.043+(i+.5)*pitch,.286+j*.188,0,pitch-.003,.18,.098,shell?'#b2b9ae':stone,'x',shell?'nacre':'quarryStone',.009,i+6*j);
      }else boards(.203,base,9);
    }
    if(lattice||bamboo||grass){
      const n=bamboo||grass?16:9;
      const bottom=Math.max(base,.213),top=2.33;
      if(bamboo||grass){
        for(let j=0;j<31;j++){
          const y=bottom+(j+.5)*(top-bottom)/31,dy=(top-bottom)/31*.39;
          for(let i=0;i<n;i++){
            const x=start+.035+(w-.070)*i/n,next=x+(w-.070)/n;
            const z=i%2===j%2?.018:-.018;
            b.face(bamboo?'culmSkin':'thatchStem',j%4?reed:'#ad996e',[[x,y-dy,z],[next,y-dy,-z],[next,y+dy,-z],[x,y+dy,z]],{uvs:[[i*.25,0],[(i+1)*.25,0],[(i+1)*.25,.13],[i*.25,.13]]});
          }
        }
      }
      for(let i=0;i<=n;i++){
        const x=start+.033+(w-.066)*i/n;
        box(x,(bottom+top)/2,0,bamboo?.021:grass?.014:.039,top-bottom,bamboo?.031:.044,bamboo?reed:ink,'y',bamboo?'culmSkin':face,.003,i);
      }
    }else if(plaster){
      box(c,(base+2.337)/2,0,w-.073,2.337-base,.091,/白|漆喰/.test(d.name)?'#ded5bd':'#c1ad8e','y','limeWall',.006);
      if(/水切/.test(d.name))for(const h of [.79,1.49])
        box(c,h,.048,w-.053,.039,.049,'#9a9c91','x','firedTile',.008);
    }else boards(base,2.34,/重ね|板/.test(d.name)?9:7);
  }
  for(const x of [start+.017,end-.017])box(x,1.268,0,.067,2.173,.127,ink,'y',face);
  for(const h of (regional?[.223,2.30]:[.223,base,2.30]))box(c,h,0,w,.069,.136,trim);
  // Tusks on both exposed faces pin the waist rail into its stiles.
  for(const x of [start+.055,end-.055])for(const side of [-1,1])
    box(x,base,side*.070,.029,.035,.012,'#75654d','z','cutTimber',.003);
  // Both the fixed wall and its free opening sit below the lintel. The
  // groove cheeks finish above/at the moving leaf, clear of its collision.
  box(0,2.393,0,L,.091,.150,trim);
  box(0,2.402,.087,L,.076,.098,ink,'x',face);
  for(const z of [.043,.135]){
    box(0,trackBottom+guideDepth/2,z,L,guideDepth,.020,ink);
    box(0,.190,z,L,.018,.019,ink);
  }
}
export function regionalBed(b,d,ink){
  const box=blocks(b,ink),mid=.06,W=1.54,D=2.34;
  const cane=/竹/.test(d.name),straw=/藁|畳/.test(d.name);
  const chest=/箱|引出/.test(d.name),transom=/透かし|組子|彫|花|紋|網代背/.test(d.name);
  const timber=/朱/.test(d.name)?'urushi':'planedWood',width=.052;
  for(const x of [-.63,.51])box(x,.032,mid,.102,.064,D-.074,trim,'z');
  // The bed top stays at the existing 0.13 m sleep/support plane.
  for(const x of [-.06-W*.47,-.06+W*.47])box(x,.087,mid,.071,.082,D-.015,ink,'z',timber,.008);
  if(cane){
    const n=28;
    for(let i=0;i<n;i++){
      const z=mid+(i-(n-1)/2)*(D-.045)/n;
      b.beam('culmSkin',reed,[-.06-W*.48,.095,z],[-.06+W*.48,.095,z],.071,.067,{bevel:.021});
      for(const x of [-.66,.54])box(x,.108,z,.019,.037,.071,'#9c895f','z','rope',.006);
    }
  }else{
    const n=straw?5:chest?8:17;
    for(let j=0;j<n;j++)box(-.06,.103,mid+(j-(n-1)/2)*(D-.042)/n,W-.062,.052,(D-.042)/n-.004,
      straw?reed:ink,'x',straw?'rush':timber,.004,j);
  }
  for(const z of [mid-D*.485,mid+D*.485])box(-.06,.085,z,W,.090,.065,ink);
  if(chest){
    for(const x of [-.06-W*.49,-.06+W*.49])for(let j=0;j<3;j++)
      box(x,.048,mid+(j-1)*.71,.026,.069,.689,ink,'z',timber,.004,j);
  }
  // The slatted deck is carried on two runners. End-grain through tenons
  // join the runners to the transverse feet without raising the sleep plane.
  for(const z of [mid-D*.485,mid+D*.485])for(const x of [-.63,.51])
    box(x,.063,z+Math.sign(z-mid)*.033,.057,.033,.010,'#876f50','z','cutTimber',.003);
  if(d.rank>=2){
    // Structural details on the long side remain visible with the bed made.
    const coast=['coast','tsuruga','ryugu','river'].includes(d.region);
    const boxes=chest||['snow','market','sakai'].includes(d.region);
    for(const side of [-1,1]){
      const x=-.06+side*(W*.5-.023);
      if(coast){
        for(let j=0;j<3+d.rank;j++){
          const z=mid+(j-(2+d.rank)/2)*1.78/(2+d.rank);
          for(const a of [-1,1])b.beam('rope','#aa946c',[x,.044,z-a*.045],[x+side*.015,.123,z+a*.044],.012,.013);
        }
      }else if(boxes){
        for(const z of [-.57,.04,.65]){
          box(x,.070,z,.048,.091,.56,ink,'z',timber);
          box(x+side*.030,.074,z,.027,.023,.103,'#705d48','z','forgedIron');
        }
      }else if(['shrine','terraces','moon'].includes(d.region)){
        for(let j=0;j<12;j++){
          const z=-.93+j*.18;
          for(const sign of [-1,1])b.beam('culmSkin',reed,[x,.042,z+sign*.078],[x,.117,z-sign*.078],.013,.014);
        }
      }
    }
  }
  if(d.name.includes('御帳台')||d.name.includes('屏風付き')||d.rank<3&&!transom)return;
  const top=transom?.64:.49,back=-1.04;
  for(const x of [-.76,.64])box(x,top/2,back,.059,top,.063,ink,'y',timber);
  for(const y of [.22,top-.026])box(-.06,y,back,1.44,.052,.062,ink,'x',timber);
  if(transom){
    const n=9,w=1.32/n;
    for(let i=0;i<n;i++){
      const x=-.72+w*i,half=(top-.246)*.5;
      b.beam(timber,ink,[x,.23+half,back],[x+w*.5,top-.035,back],width*.39,.027);
      b.beam(timber,ink,[x+w*.5,top-.035,back],[x+w,.23+half,back],width*.39,.027);
      b.beam(timber,ink,[x+w,.23+half,back],[x+w*.5,.235,back],width*.39,.027);
      b.beam(timber,ink,[x+w*.5,.235,back],[x,.23+half,back],width*.39,.027);
    }
  }
}
export function timberColumn(b,d,ink){
  if(regionalPost(b,d,ink))return;
  const box=blocks(b,ink),w=.14+.016*d.rank,n=12;
  const tapered=/丸|竹|皮|枝/.test(d.name),bamboo=/竹/.test(d.name);
  for(const [bottom,top,lower,upper] of [[.008,.052,w+.115,w+.11],[.052,.18,w+.11,w+.075],[.18,.208,w+.075,w+.02]]){
    const layer=(width,y)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[u*width/2,y,v*width/2]);
    const a=layer(lower,bottom),c=layer(upper,top);
    for(let i=0;i<4;i++)b.face('quarryStone',stone,[a[i],a[(i+1)%4],c[(i+1)%4],c[i]]);
    if(top===.208)b.face('quarryStone',stone,c);
  }
  if(tapered){
    const point=(j,y,r)=>[Math.sin(j*2*Math.PI/n)*r,y,Math.cos(j*2*Math.PI/n)*r];
    for(let i=0;i<n;i++){
      b.face(bamboo?'culmSkin':'planedWood',ink,[point(i,.203,w*.56),point(i+1,.203,w*.56),point(i+1,2.385,w*.48),point(i,2.385,w*.48)],{grain:'y',seed:i});
      if(bamboo)for(let j=1;j<=5;j++){
        const h=.24+.335*j,r=w*(.56-.08*(h-.2)/2.18);
        b.face('culmSkin',reed,[point(i,h,r),point(i+1,h,r),point(i+1,h+.028,r+.008),point(i,h+.028,r+.008)],{grain:'y'});
      }
    }
  }else box(0,1.299,0,w,2.194,w,ink,'y',/朱/.test(d.name)?'urushi':'planedWood',.009);
  // The head block is housed over the post, with four narrowing shoulders.
  for(const sign of [-1,1]){
    const profile=[[sign*w*.44,2.26],[sign*(w*.50+.055),2.305],[sign*(w*.50+.055),2.339],[sign*w*.44,2.339]];
    for(const z of [-.051,.051]){
      const face=profile.map(([x,y])=>[x,y,z]);
      if(Math.sign(z)!==sign)face.reverse();
      b.face('planedWood',ink,face);
    }
    for(let k=0;k<3;k++){
      const a=profile[k],c=profile[k+1];
      const face=[[...a,-.051],[...c,-.051],[...c,.051],[...a,.051]];
      b.face('planedWood',ink,sign>0?face:face.reverse());
    }
  }
  for(const [h,side,thick] of [[2.337,w+.045,.048],[2.401,w+.10,.08]])box(0,h,0,side,thick,side);
  for(const side of [-1,1])box(0,2.322,side*w*.49,.045,.034,.021,trim,'x','cutTimber',.003);
}
