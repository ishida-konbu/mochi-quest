import * as T from './vendor/three.module.min.js';

// Cross sections are photographed in metres. Each tile covers a 32 × 16 cm
// patch, the same size on a small filling as on the rice envelope.
const TILE=128, COLS=4;
const rice=0, bean=1, pulp=2, nut=3, kelp=4;
export const smoothRiceTile=5,halfRiceTile=6;
const interiors=new Map([
  ['peachFruit',pulp],['yuzu',pulp],['chestnut',nut],['walnut',nut],['lotusSeed',nut],
  ['kombu',kelp],['coastNori',kelp],['coastAosa',kelp],['ryuguAlgae',kelp]
]);
export function fillingTile(id) { return interiors.get(id)??bean; }
export function cutUv(p,tile) {
  // Clamp inside each atlas cell so a wide portion cannot sample the next ingredient.
  const at=v=>T.MathUtils.clamp(v,.016,.984);
  return [(tile%COLS+at(.5+p.x/.40))/COLS,(Math.floor(tile/COLS)+at(.06+p.y/.22))/2];
}
let maps;
function makeMaps(){
  const width=COLS*TILE,height=2*TILE;
  const albedo=new Uint8Array(width*height*4),normals=new Uint8Array(albedo.length),rough=new Uint8Array(albedo.length);
  let seed=17491;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let tile=rice;tile<=halfRiceTile;tile++){
    const surface=new Float32Array(TILE*TILE);
    const spot=(x,y)=>((y+TILE)%TILE)*TILE+(x+TILE)%TILE;
    // Pressed rice grains, bean pinholes, torn fruit fibres and angular nut crumbs.
    const count=[490,1600,560,870,710,150,410][tile];
    for(let n=0;n<count;n++){
      const cx=random()*TILE,cy=random()*TILE;
      const angle=tile===pulp?.18+random()*.65:tile===kelp?.09*random():random()*Math.PI;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      const rx=[2.5,1.1,6.2,2.2,6.3,4.1,3.3][tile]*(.43+random());
      const ry=[1.5,.8,.7,1.5,.42,.72,1.65][tile]*(.53+random());
      const extent=Math.ceil(Math.max(rx,ry));
      for(let j=-extent;j<=extent;j++)for(let i=-extent;i<=extent;i++){
        const x=Math.floor(cx)+i,y=Math.floor(cy)+j;
        const u=((x-cx)*cs+(y-cy)*sn)/rx,v=((y-cy)*cs-(x-cx)*sn)/ry;
        const d=tile===nut?Math.abs(u)+Math.abs(v):u*u+v*v;
        if(d>=1)continue;
        const k=spot(x,y),h=(1-d)*(.55+.45*Math.cos(n*2.73));
        surface[k]=Math.max(surface[k],h);
      }
    }
    const baseRoughness=[.55,.80,.46,.84,.52,.43,.67][tile];
    for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){
      const ox=(tile%COLS)*TILE,oy=Math.floor(tile/COLS)*TILE,k=4*((oy+y)*width+ox+x);
      const relief=surface[spot(x,y)],grain=3*random();
      // Smooth, fully pounded dough carries faint directional knife fibres.
      // Half-pounded rice retains the pale centres of individual steamed kernels.
      const fibre=Math.sin(y*.51+.9*Math.sin(x*.083))*.9;
      const value=tile===smoothRiceTile?241+5*relief+fibre:
        tile===halfRiceTile?209+40*Math.sqrt(relief):tile===bean?248-46*relief:221+29*relief;
      const channel=Math.round(value+grain);
      albedo.set([channel,channel-1,channel-3,255],k);
      const direction=tile===smoothRiceTile?.12:tile===bean?-1:1;
      const dx=direction*(surface[spot(x-1,y)]-surface[spot(x+1,y)]);
      const dy=direction*(surface[spot(x,y-1)]-surface[spot(x,y+1)]);
      const n=1/Math.hypot(.53*dx,.53*dy,1);
      normals.set([128+126*.53*dx*n,128+126*.53*dy*n,128+126*n,255],k);
      const r=Math.round(255*(baseRoughness+.10*(relief-.5)));
      rough.set([r,r,r,255],k);
    }
  }
  const texture=data=>{
    const t=new T.DataTexture(data,width,height);
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  };
  const map=texture(albedo);map.colorSpace=T.SRGBColorSpace;
  return {map,normalMap:texture(normals),roughnessMap:texture(rough)};
}
export function cutFaceMaterial() {
  maps??=makeMaps();
  return new T.MeshStandardMaterial({...maps,vertexColors:true,side:T.DoubleSide,roughness:1,normalScale:new T.Vector2(.72,.72)});
}
