import { isTimberFelled } from './living-build-trees.js';
import { iseSwardCover } from './ise-sward-layout.js';
import * as THREE from './vendor/three.module.min.js';
import { MOUNTAIN_STREAMS, mountainStreamWaterAt } from './mountain-streams.js';
import { DISTRICTS, TERRAIN_TILES, TERRAIN_SUBDIVISIONS } from './geography.js';
import { PEACH_RANGE_BOUNDS } from './peach-range.js';
import { scrollCoverage } from './scroll-paper.js';
import { KYO_HILL_SHEET, kyoRidgeHeight } from './higashiyama.js';
import { DEFAULT_SCENERY_QUALITY, SCENERY_PROFILES } from './scenery-quality.js';
import { FOREST_LAKE, LAKE_ISLET, lakeRadius, isletRadius } from './snow-country.js';
import { BOUND, TREES, wrapDelta, terrainHeight as h, regionAt, shoreDistance, riverZ,
  riverHalfWidth, riverMouthFlare, seasonAt, springGround } from './terrain.js';

const {abs,min,max,cos,sin} = Math;
const css = c => new THREE.Color(c);
const span = 2*BOUND/TERRAIN_TILES;
const detailBudgetMs = 3;
const tributaryBounds=MOUNTAIN_STREAMS.map(({stations})=>({
  west:min(...stations.map(s=>s.x-s.width)),east:max(...stations.map(s=>s.x+s.width)),
  north:min(...stations.map(s=>s.z-s.width)),south:max(...stations.map(s=>s.z+s.width)),
}));

// Keep the survey vertices along every tile edge. Inside each two-cell square
// only omit a midpoint if its surveyed height is within 4 cm of the chord.
// Steep folds, the firebeds and the joins with neighbouring tiles stay intact.
function distantHillSurface(ground,grid) {
  const triangles=[],positions=ground.attributes.position,stride=grid+1;
  const keep=(a,m,b)=>Math.abs(positions.getY(m)-(positions.getY(a)+positions.getY(b))*.5)>.04;
  for(let z=0;z<grid;z+=2)for(let x=0;x<grid;x+=2){
    const nw=z*stride+x,ne=nw+2,sw=nw+2*stride,se=sw+2,centre=nw+stride+1;
    const edges=[nw,sw,se,ne];
    const midpoints=[
      x===0 || keep(nw,nw+stride,sw), z+2===grid || keep(sw,sw+1,se),
      x+2===grid || keep(se,ne+stride,ne), z===0 || keep(ne,nw+1,nw),
    ];
    if(!midpoints.some(Boolean) && !keep(ne,centre,sw)){
      triangles.push(nw,sw,ne,ne,sw,se);
      continue;
    }
    for(let i=0;i<4;i++){
      const a=edges[i],b=edges[(i+1)%4],m=(a+b)/2;
      if(midpoints[i])triangles.push(centre,a,m,centre,m,b);
      else triangles.push(centre,a,b);
    }
  }
  const distant=new THREE.BufferGeometry();
  for(const [key,value] of Object.entries(ground.attributes))distant.setAttribute(key,value);
  distant.setIndex(triangles);
  return distant;
}
// A summit view reaches past the street-level terrain radius. One shared
// index draws the original survey at 20 m intervals, retaining every edge
// vertex so a 100 m tile meets both its near and its distant neighbours.
function horizonIndex(grid){
  const index=[],stride=grid+1,step=8;
  for(let z=0;z<grid;z+=step)for(let x=0;x<grid;x+=step){
    const endX=Math.min(x+step,grid),endZ=Math.min(z+step,grid);
    const centre=Math.floor((z+endZ)/2)*stride+Math.floor((x+endX)/2);
    const rim=[];
    for(let j=z;j<endZ;j+=x===0?1:step)rim.push(j*stride+x);
    for(let i=x;i<endX;i+=endZ===grid?1:step)rim.push(endZ*stride+i);
    for(let j=endZ;j>z;j-=endX===grid?1:step)rim.push(j*stride+endX);
    for(let i=endX;i>x;i-=z===0?1:step)rim.push(z*stride+i);
    for(let k=0;k<rim.length;k++)index.push(centre,rim[k],rim[(k+1)%rim.length]);
  }
  // A distant arrival samples only the vertices used by this topology.
  // Both indices describe precisely the same triangles in survey coordinates.
  const samples=[...new Set(index)], compact=new Map(samples.map((v,i)=>[v,i]));
  return { full:new THREE.Uint16BufferAttribute(index,1), samples,
    sparse:new THREE.Uint16BufferAttribute(index.map(v=>compact.get(v)),1) };
}
export function createTerrainTiles(scene, mat) {
  const colors = ['#f2f0dc','#e3edce','#ebe8d7','#e6e2cc','#ede5ca','#e1e6d6',
    '#f4f6fc','#e8ca9e','#dfd7b9','#f3e0bd','#e4d5b5','#efd5ce','#a9c1b3','#e1d8bb','#dbd6bb','#d8d7bf','#e1d1b4','#c8d2af'].map(css);
  const swardLight=css('#a9bc81'),swardShade=css('#889667'),sward=new THREE.Color();
  const soil = css('#efeadc'), stone = css('#d5d4c6'), hillPaper = css('#ebe9da'), c = new THREE.Color(), season = {};
  const bins = new Map();
  for (const tree of TREES) {
    const rad = tree.h*.67+2.3;
    for (let i=Math.floor((tree.x-rad)/18); i<=Math.floor((tree.x+rad)/18); i++)
      for (let j=Math.floor((tree.z-rad)/18); j<=Math.floor((tree.z+rad)/18); j++) {
        const key=i*256+j;
        if (!bins.has(key)) bins.set(key,[]);
        bins.get(key).push(tree);
      }
  }
  function canopyAt(x,z) {
    let canopy=0;
    for (const tree of bins.get(Math.floor(x/18)*256+Math.floor(z/18)) || []) {
      if(isTimberFelled(tree))continue;
      const radius=tree.h*.67+2.3;
      canopy=max(canopy,1-((x-tree.x)**2+(z-tree.z)**2)/(radius*radius));
    }
    return canopy;
  }
  const farIndices=horizonIndex(TERRAIN_SUBDIVISIONS);
  function* build({row,column,x:midX,z:midZ,peachTile,deep}, sparse) {
    const grid=deep ? 1 : TERRAIN_SUBDIVISIONS;
    const samples=sparse?farIndices.samples.length:(grid+1)**2;
    const p=[], ix=[], uv=[], col=[], surface=[], seasons=[], scroll=[], ridges=[];
    const heightStride=grid+3;
    const heights=sparse?new Float64Array(heightStride**2).fill(NaN):null;
    const heightAt=(i,j,x,z)=>{
      if(!heights)return h(x,z);
      const key=(j+1)*heightStride+i+1;
      if(Number.isNaN(heights[key]))heights[key]=h(x,z);
      return heights[key];
    };
    let ridgeTile=false;
    for (let slot=0; slot<samples; slot++) {
      const vertex=sparse?farIndices.samples[slot]:slot;
      const i=vertex%(grid+1),j=Math.floor(vertex/(grid+1));
      const x=(column+i/grid)*span-BOUND, z=(row+j/grid)*span-BOUND, y=heightAt(i,j,x,z);
      p.push(x,y,z);
      uv.push(x/3.7,z/3.7);
      const r=regionAt(x,z), coast=shoreDistance(x,z);
      const river=abs(z-riverZ(x))-riverHalfWidth(x)-6.4*riverMouthFlare(x);
      c.copy(colors[r]).lerp(soil, max(0,1-abs(river-2)/7)*.72);
      c.lerp(stone, max(0,min(1,(y-15)/30))*.68);
      const rise=kyoRidgeHeight(x,z);
      const ridge=THREE.MathUtils.smoothstep(rise,1.5,17);
      ridges.push(ridge);
      if(rise>0)ridgeTile=true;
      c.multiplyScalar(.96+.042*cos(x*.076+sin(z*.044))+.039*sin(z*.115+sin(x*.093)));
      c.lerp(hillPaper,ridge*.90);
      const canopy=canopyAt(x,z),swardCover=iseSwardCover(x,z);
      if(swardCover>0)c.lerp(sward.copy(swardLight).lerp(swardShade,canopy*.63),swardCover*.76);
      const lakeBank=max(0,1-abs(lakeRadius(x,z)-1)*FOREST_LAKE.rz/4.8,
        1-abs(isletRadius(x,z)-1)*LAKE_ISLET.rz/2.1);
      surface.push(canopy,max(lakeBank,max(0,1-abs(river-.2)/7.3),max(0,min(1,(7.6-coast)/8.2))),-.8);
      scroll.push(scrollCoverage(x,z));
      seasonAt(x,z,season);
      seasons.push(season.snow,season.autumn,season.moon, season.dawn*max(0,min(1,(30-coast)/23)));
      col.push(c.r,c.g,c.b);
      if (!sparse && i<grid && j<grid) {
        const k=j*(grid+1)+i,l=k+grid+1;
        ix.push(k,l,k+1,k+1,l,l+1);
      }
      if (slot%128===127) yield;
    }
    if(!deep && !sparse)springGround.refineTile(column,row,p,ix,[[uv,2],[col,3],[ridges,1],[surface,3],[scroll,1],[seasons,4]],h);
    // Sample after local refinement so the wet pigment stays on the same
    // narrow, sloping channel triangles that support the swimmer.
    if(tributaryBounds.some(b=>midX+span/2>b.west && midX-span/2<b.east &&
      midZ+span/2>b.north && midZ-span/2<b.south)){
      for(let k=0;k<p.length;k+=3)surface[k+2]=max(-.8,mountainStreamWaterAt(p[k],p[k+2])-p[k+1]);
    }
    const ground=new THREE.BufferGeometry();
    ground.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    ground.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    ground.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    ground.setIndex(sparse?farIndices.sparse:ix);
    if(sparse)ground.setAttribute('normal',new THREE.Float32BufferAttribute(p.length,3));
    else ground.computeVertexNormals();
    ground.setAttribute('ridgeRelief',new THREE.Float32BufferAttribute(ridges,1));
    ground.setAttribute('terrainMix',new THREE.Float32BufferAttribute(surface,3));
    ground.setAttribute('scrollAmount',new THREE.Float32BufferAttribute(scroll,1));
    ground.setAttribute('seasons',new THREE.Float32BufferAttribute(seasons,4));
    // Adjacent tiles compute their own normals. Sample both sides at the
    // join so a sunlit rock face stays continuous across the tile boundary.
    if(!deep && (sparse || peachTile || ridgeTile)){
      const step=span/grid,normals=ground.attributes.normal;
      function surveyNormal(v){
        const vertex=sparse?farIndices.samples[v]:v;
        const i=vertex%(grid+1),j=Math.floor(vertex/(grid+1));
        const x=p[v*3],z=p[v*3+2];
        const nx=heightAt(i-1,j,x-step,z)-heightAt(i+1,j,x+step,z);
        const nz=heightAt(i,j-1,x,z-step)-heightAt(i,j+1,x,z+step),ny=2*step;
        const length=Math.hypot(nx,ny,nz);
        normals.setXYZ(v,nx/length,ny/length,nz/length);
      }
      if(sparse) {
        for(let v=0;v<samples;v++)surveyNormal(v);
      } else {
        for(let i=0;i<=grid;i++){surveyNormal(i);surveyNormal(grid*(grid+1)+i);}
        for(let j=1;j<grid;j++){surveyNormal(j*(grid+1));surveyNormal(j*(grid+1)+grid);}
      }
    }
    const land=new THREE.Mesh(ground,mat);
    if(!deep && !sparse){
      const skyline=new THREE.BufferGeometry();
      for(const [name,attr] of Object.entries(ground.attributes))skyline.setAttribute(name,attr);
      skyline.setIndex(farIndices.full);
      land.userData.skylineGeometry=skyline;
      land.userData.nearGeometry=ground;
    }
    if(ridgeTile && !deep && !sparse){
      land.userData.farGeometry=distantHillSurface(ground,grid);
    }
    land.receiveShadow=true;
    land.userData.sparse=sparse;
    land.userData.highlands=peachTile || ridgeTile;
    ground.computeBoundingSphere();
    return land;
  }

  // This envelope includes every surveyed summit and the deep ocean shelf.
  // It is used only until a tile has its exact radius, never for its drawing.
  const floor=-64, ceiling=256, half=span/2;
  const maxRadius=Math.hypot(half,half,(ceiling-floor)/2);
  const tiles=[];
  for(let row=0;row<TERRAIN_TILES;row++)for(let column=0;column<TERRAIN_TILES;column++) {
    const x=(column+.5)*span-BOUND,z=(row+.5)*span-BOUND;
    const peach=PEACH_RANGE_BOUNDS,kyo=KYO_HILL_SHEET;
    const peachTile=x+half>peach.west && x-half<peach.east && z+half>peach.north && z-half<peach.south;
    const kyoTile=x+half>=kyo.x && x-half<=kyo.x+kyo.width && z+half>=kyo.z && z-half<=kyo.z+kyo.depth;
    // The deep shelf only needs its four corners. Shores and reefs retain the survey.
    const deep=shoreDistance(x,z)<-span*1.6 &&
      Math.hypot(x-DISTRICTS.ryugu.x,z-DISTRICTS.ryugu.z)>span*1.8;
    tiles.push({row,column,x,z,peachTile,deep,detailRange:peachTile || kyoTile?710:475,mesh:null,compact:null});
  }
  const frustum=new THREE.Frustum(), matrix=new THREE.Matrix4(), box=new THREE.Box3();
  function survey(camera) {
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  }
  function intersectsView(x,z) {
    box.min.set(x-half,floor,z-half);
    box.max.set(x+half,ceiling,z+half);
    return frustum.intersectsBox(box);
  }
  function load(tile,next) {
    if(tile.mesh)unload(tile);
    tile.mesh=next;
    tile.mesh.visible=false;
    tile.mesh.matrixAutoUpdate=false;
    scene.add(tile.mesh);
  }
  function unload(tile) {
    const mesh=tile.mesh, data=mesh.userData;
    mesh.removeFromParent();
    // The summit index is shared by all tiles. Its GPU buffer belongs to
    // the landscape; each tile owns its own vertices and other indices.
    if(data.skylineGeometry) {
      data.skylineGeometry.setIndex(null);
      data.skylineGeometry.dispose();
    }
    if(data.sparse)mesh.geometry.setIndex(null);
    data.farGeometry?.dispose();
    (data.nearGeometry || mesh.geometry).dispose();
    if(data.sparse)mesh.geometry.setIndex(farIndices.sparse);
    tile.mesh=null;
  }
  function buildNow(tile,sparse) {
    const steps=build(tile,sparse);
    let step;
    do { step=steps.next(); } while (!step.done);
    return step.value;
  }
  function* prepare(camera,profile=SCENERY_PROFILES[DEFAULT_SCENERY_QUALITY]) {
    if(camera)survey(camera);
    const eye=camera?.position;
    const summit=eye && eye.y>10 && Math.hypot(eye.x-DISTRICTS.kyo.x,eye.z-DISTRICTS.kyo.z)<710;
    const range=summit?1350:profile.terrainRange;
    for(const tile of tiles) {
      if(!eye) {
        load(tile,yield* build(tile,false));
        tile.mesh.visible=true;
        yield;
        continue;
      }
      const dx=wrapDelta(tile.x-eye.x), dz=wrapDelta(tile.z-eye.z);
      const squared=dx*dx+dz*dz;
      const close=nearFooting(dx,dz);
      const tileRange=tile.deep?profile.terrainRange:range;
      const inView=squared<(tileRange+maxRadius)**2 && intersectsView(eye.x+dx,eye.z+dz);
      // Cache the compact survey so a sudden turn or map jump can show joined
      // ground immediately, including areas outside the opening view.
      if(!tile.deep)tile.compact=yield* build(tile,true);
      if(inView || close) {
        const sparse=!tile.deep && !close && squared>(tile.detailRange+maxRadius)**2;
        load(tile,sparse?tile.compact:yield* build(tile,false));
      }
      yield;
    }
  }
  function nearFooting(dx,dz) {
    return max(abs(dx),abs(dz))<=half+12;
  }
  function viewTile(tile,x,z,maxRange,skyline,profile) {
    const mesh=tile.mesh, data=mesh.userData, near=data.nearGeometry || mesh.geometry;
    const {center,radius}=near.boundingSphere;
    const bx=wrapDelta(center.x-x), bz=wrapDelta(center.z-z), distanceSq=bx*bx+bz*bz;
    const offsetX=Math.round((x+bx-center.x)/(2*BOUND))*2*BOUND;
    const offsetZ=Math.round((z+bz-center.z)/(2*BOUND))*2*BOUND;
    if(mesh.position.x!==offsetX || mesh.position.z!==offsetZ) {
      mesh.position.set(offsetX,0,offsetZ);
      mesh.updateMatrix();
    }
    const range=tile.deep?profile.terrainRange:maxRange;
    mesh.visible=distanceSq<(range+radius)**2;
    if(data.nearGeometry) {
      const skylineDistance=skyline?385:data.highlands?710:475;
      const nearHillDistance=73*profile.detailScale;
      if(distanceSq>(skylineDistance+radius)**2)mesh.geometry=data.skylineGeometry;
      else mesh.geometry=data.farGeometry && distanceSq>(nearHillDistance+radius)**2?data.farGeometry:near;
    }
  }
  let pending=null, scheduled=false, lastTravellerX, lastTravellerZ, lastTime;
  function advanceSurvey(job,deadline) {
    while(performance.now()<deadline) {
      const step=job.steps.next();
      if(step.done){job.ready=step.value;break;}
    }
  }
  function scheduleSurvey() {
    if(scheduled)return;
    scheduled=true;
    const run=()=>{
      scheduled=false;
      if(pending && !pending.ready)advanceSurvey(pending,performance.now()+detailBudgetMs);
    };
    if(globalThis.scheduler?.postTask)globalThis.scheduler.postTask(run,{priority:'background'});
    else setTimeout(run,0);
  }
  function update(camera,valleyView,profile=SCENERY_PROFILES[DEFAULT_SCENERY_QUALITY],options) {
    // An explicit budget lets an offline survey finish synchronously.
    const budgetMs=typeof options==='number'?options:options?.budgetMs;
    const traveller=options?.traveller, time=options?.time;
    survey(camera);
    const {x,z}=camera.position, skyline=valleyView>.015;
    const extension=skyline?Math.min(1,valleyView*3):0;
    const maxRange=THREE.MathUtils.lerp(profile.terrainRange,1350,extension);
    // A passenger can be carried with zero walking velocity. Follow actual
    // displacement, including across the seam, independently of camera yaw.
    let leadX=0,leadZ=0;
    if(traveller) {
      const dt=time-lastTime;
      const dx=wrapDelta(traveller.x-lastTravellerX), dz=wrapDelta(traveller.z-lastTravellerZ);
      const distance=Math.hypot(dx,dz);
      if(dt>0 && dt<.5 && distance>0 && distance<span/2) {
        const horizon=Math.min(4/dt,span/distance);
        leadX=wrapDelta(traveller.x-x)+dx*horizon;
        leadZ=wrapDelta(traveller.z-z)+dz*horizon;
      }
      lastTime=time;lastTravellerX=traveller.x;lastTravellerZ=traveller.z;
    }
    const promotions=[];
    for(const tile of tiles) {
      const dx=wrapDelta(tile.x-x), dz=wrapDelta(tile.z-z), squared=dx*dx+dz*dz;
      if(squared>(maxRange+maxRadius+250)**2) {
        if(tile.mesh)unload(tile);
        if(pending?.tile===tile)pending=null;
        continue;
      }
      if(pending?.tile===tile && pending.ready) {
        load(tile,pending.ready);
        pending=null;
      }
      if(!tile.mesh || tile.mesh.userData.sparse) {
        const close=nearFooting(dx,dz);
        const tileRange=tile.deep?profile.terrainRange:maxRange;
        const inView=squared<(tileRange+maxRadius)**2 && intersectsView(x+dx,z+dz);
        const approaching=(leadX!==0 || leadZ!==0) && nearFooting(dx-leadX,dz-leadZ);
        if(close || inView || approaching) {
          if(close || tile.deep) {
            if(pending?.tile===tile)pending=null;
            load(tile,buildNow(tile,false));
          } else {
            if(inView && !tile.mesh)load(tile,tile.compact ??= buildNow(tile,true));
            if(approaching || squared<((skyline?385:tile.detailRange)+maxRadius)**2)
              promotions.push({tile,priority:approaching?-1:squared});
          }
        }
      }
      if(tile.mesh)viewTile(tile,x,z,maxRange,skyline,profile);
    }
    // Finish the current survey while it is useful, then favor the next
    // footing on the route. Other visible parcels follow in distance order.
    promotions.sort((a,b)=>a.priority-b.priority);
    const continued=pending?promotions.findIndex(({tile})=>tile===pending.tile):-1;
    if(continued<0)pending=null;
    else if(continued>0)promotions.unshift(...promotions.splice(continued,1));
    const deadline=budgetMs===undefined?0:performance.now()+budgetMs;
    for(const {tile} of promotions) {
      if(budgetMs===0)break;
      pending ??= {tile,steps:build(tile,false)};
      // The compact survey stays in the scene while the next parcel is built
      // between frames. Commit at update time, with the current camera/LOD.
      if(budgetMs===undefined){scheduleSurvey();break;}
      advanceSurvey(pending,deadline);
      if(pending.ready) {
        load(tile,pending.ready);
        viewTile(tile,x,z,maxRange,skyline,profile);
        pending=null;
      }
      if(budgetMs!==Infinity)break;
    }
  }
  // Near and horizon LODs share this attribute. Repaint only the loaded
  // parcels beneath the changed crowns; newly streamed tiles use canopyAt.
  function refreshCanopy(trees) {
    const dirty=new Set();
    for(const t of trees){
      const r=t.h*.67+2.3;
      for(let row=Math.floor((t.z-r+BOUND)/span); row<=Math.floor((t.z+r+BOUND)/span);row++)
        for(let col=Math.floor((t.x-r+BOUND)/span);col<=Math.floor((t.x+r+BOUND)/span);col++)
          dirty.add(row*TERRAIN_TILES+col);
    }
    for(const id of dirty){
      const tile=tiles[id];
      if(!tile)continue;
      if(pending?.tile===tile)pending=null;
      for(const mesh of new Set([tile.mesh,tile.compact])) {
        if(!mesh)continue;
        const g=mesh.userData.nearGeometry || mesh.geometry,p=g.attributes.position,mix=g.attributes.terrainMix;
        for(let i=0;i<p.count;i++)mix.setX(i,canopyAt(p.getX(i),p.getZ(i)));
        mix.needsUpdate=true;
      }
    }
  }
  return {prepare,update,refreshCanopy};
}
