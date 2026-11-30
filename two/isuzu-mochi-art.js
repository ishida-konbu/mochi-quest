import * as T from './vendor/three.module.min.js';

const { cos, sin, PI, exp } = Math;
const tau = 2 * PI;
const groove=(offset,width)=>exp(-((offset/width)**2));
let confection, teacup;

// A soft pleat pressed into wet koshi-an curves down the flank as it is smoothed.
function sculptCake() {
  const profile = [
    [.02, .002], [.66, .003], [.85, .012], [.94, .028], [.97, .044],
    [.985, .047], [1, .056], [1, .064], [.98, .083], [.94, .101],
    [.87, .116], [.77, .129], [.64, .138], [.50, .145], [.36, .149],
    [.22, .152], [.1, .153], [.001, .154],
  ];
  const tones = ['#e5cdb0','#f6ead5','#f4e6cb','#efdbc3','#e8ccb0',
    '#683f41','#503039','#55343c','#613c43','#674048','#6e444b'];
  const geometry = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 64);
  const { position } = geometry.attributes, colors = [], color = new T.Color();
  for (let k=0;k<position.count;k++) {
    const row=k%profile.length, a=Math.floor(k/profile.length)*tau/64;
    const r=profile[row][0], u=sin(a)*r, v=cos(a)*r;
    const skin=T.MathUtils.smoothstep(row, 5, 11);
    const drag=u+.30*v+.17*v*v;
    const furrow=groove(drag+.45,.104) + groove(drag+.01,.11) + .82*groove(drag-.43,.103);
    const press=.014*skin*furrow*(1-.65*r*r);
    const lip=.013*sin(a+.35)+.004*cos(3*a+.1);
    const asymmetry=1+.037*sin(a*3+.51)+.014*cos(a*5);
    position.setXYZ(k, .146*u*asymmetry+.008*skin, profile[row][1]-press+lip*r*Math.min(1,row/5),
      .105*v*(.99+.044*sin(2*a+.4))+.01*u*v);
    color.set(tones[Math.min(row, tones.length-1)]);
    color.multiplyScalar(1-.19*skin*furrow+.032*sin(6*a+1.2)*r);
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  // LatheGeometry duplicates the UV seam. Average its normals after sculpting.
  const n=geometry.attributes.normal, normal=new T.Vector3(), other=new T.Vector3();
  for(let j=0;j<profile.length;j++) {
    const last=n.count-profile.length+j;
    normal.fromBufferAttribute(n,j).add(other.fromBufferAttribute(n,last)).normalize();
    n.setXYZ(j,normal.x,normal.y,normal.z); n.setXYZ(last,normal.x,normal.y,normal.z);
  }
  const size=64, pixels=new Uint8Array(size*size*4);
  let seed=1943;
  for(let i=0;i<pixels.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=(i/4%size)/size*tau, v=Math.floor(i/4/size)/size*tau;
    const paste=3.6*sin(2*u+.72*sin(v)) + 2.2*cos(3*v+2*sin(u));
    const grain=232+paste+(seed>>>28);
    pixels.set([grain,grain,grain,255],i);
  }
  const map=new T.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping; map.repeat.set(4,1);
  map.generateMipmaps=true; map.minFilter=T.LinearMipmapLinearFilter; map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.00065,
    roughness:.61,side:T.DoubleSide}));
}

export function isuzuMochi(x=0,y=0,z=0,scale=1,turn=0) {
  confection??=sculptCake();
  const cake=confection.clone();
  cake.name='五十鈴餅のこし餡と白餅'; cake.position.set(x,y,z);
  cake.rotation.y=turn; cake.scale.setScalar(scale); cake.castShadow=cake.receiveShadow=true;
  return cake;
}

function glazeTexture() {
  // Fine crackle pools more pigment in a few creases of the ash glaze. The seam
  // repeats around the potter's wheel without a straight cut through a cell.
  const width=192,height=96, data=new Uint8Array(width*height*4);
  const hash=(i,j,k)=>{
    const u=((i%20)+20)%20;
    let n=Math.imul(19349663,j)^Math.imul(73856093,u)^Math.imul(83492791,k);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296;
  };
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width*tau, px=x/width*20+.11*sin(y*.19+2*sin(u)),py=y/height*9+.1*cos(3*u);
    let first=Infinity,second=Infinity;
    for(let j=Math.floor(py)-1;j<=Math.floor(py)+1;j++)for(let i=Math.floor(px)-1;i<=Math.floor(px)+1;i++){
      const d=(i+.15+.7*hash(i,j,1)-px)**2+(j+.15+.7*hash(i,j,2)-py)**2;
      if(d<first){second=first;first=d;}else if(d<second)second=d;
    }
    const seam=1-T.MathUtils.smoothstep(Math.sqrt(second)-Math.sqrt(first),.004,.055);
    const band=.5+.5*sin(3*u+1.5*cos(y*.047)+.5*sin(7*u-y*.073));
    const ash=245-11*band-18*seam*(.3+.7*band)-4*hash(x,y,4);
    data.set([ash,ash,ash,255],(y*width+x)*4);
  }
  const map=new T.DataTexture(data,width,height);
  map.wrapS=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

// One continuous wheel-thrown section runs under the foot, over the lip and back down inside.
function throwTeacup() {
  const profile=[[.001,-.134],[.066,-.134],[.068,-.15],[.083,-.15],[.085,-.133],
    [.081,-.119],[.095,-.107],[.116,-.074],[.14,-.025],[.149,.018],[.151,.046],
    [.149,.057],[.143,.061],[.135,.056],[.134,.044],[.13,.018],[.122,-.019],[.100,-.063],[.058,-.092],[.001,-.096]];
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48), colors=[],c=new T.Color(),celadon=new T.Color('#91a298');
  const {position}=g.attributes;
  for(let i=0;i<position.count;i++){
    const row=i%profile.length, a=Math.floor(i/profile.length)*tau/48,[r,y]=profile[row];
    const thickness=1+.009*cos(3*a)+.005*sin(5*a+.9);
    position.setXYZ(i,r*sin(a)*thickness,y+.0024*cos(3*a+.3)*r/.15,r*cos(a)*thickness);
    const slip=.5+.5*cos(3*a+5*y+.84*sin(2*a));
    c.set(row<6?'#89654e':row===10?'#9e7455':row<12?'#c7ad83':'#e6d8b7');
    if(row>5 && row<11)c.lerp(celadon,.72*slip*slip);
    c.multiplyScalar(.95+.05*cos(37*a+row)*cos(5*row));
    colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const glaze=glazeTexture();
  const bowl=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:glaze,bumpMap:glaze,
    bumpScale:.0003,roughness:.35,side:T.DoubleSide}));
  bowl.castShadow=bowl.receiveShadow=true;
  const surface=new T.LatheGeometry([[.134,.049],[.130,.046],[.118,.044],[.087,.043],[0,.043]]
    .map(([r,y])=>new T.Vector2(r,y)),48);
  const reflection=[],amber=['#b88855','#ac7642','#91572d','#804622','#794423'];
  for(let i=0;i<surface.attributes.position.count;i++){
    c.set(amber[i%amber.length]);reflection.push(c.r,c.g,c.b);
  }
  surface.setAttribute('color',new T.Float32BufferAttribute(reflection,3));
  const tea=new T.Mesh(surface,new T.MeshStandardMaterial({vertexColors:true,roughness:.20}));
  tea.name='ほうじ茶の水面'; bowl.add(tea);
  return bowl;
}
export function hojichaCup(x=0,y=0,z=0,scale=1) {
  teacup??=throwTeacup();
  const cup=teacup.clone();
  cup.name='灰釉の湯呑み'; cup.position.set(x,y,z); cup.scale.setScalar(scale);
  return cup;
}
