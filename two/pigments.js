import {forecourtPigment} from './inari-forecourt.js';
import { KYO_HILL_SHEET } from './higashiyama.js';
import { PEACH_RANGE_BOUNDS } from './peach-range.js';
import { PEACH_BOUT } from './scroll-encounters.js';
import { waterbedPigmentGLSL, waterbedContacts } from './waterbed-pigment.js';
import { groundPrintGLSL } from './ground-print.js';
import { LAKE_HOKORA, LAKE_ISLET } from './snow-country.js';
import { groundImpressions } from './scroll-paper.js';
import * as THREE from './vendor/three.module.min.js';

const asset = (name) => new URL('./assets/world/' + name + '.webp' +
  (name === 'kyo-hills' ? '?v=kyoto-open-basin-1' : ''), import.meta.url).href;

export function loadPigments() {
  const loader = new THREE.TextureLoader();
  const read = (name, repeat = true) => {
    const tex = loader.load(asset(name));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 6;
    if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  };
  const bedPlate=read('waterbed-impressions');
  // The channels hold independent ink densities.
  bedPlate.colorSpace=THREE.NoColorSpace;
  return {
    bedPlate,
    turf: read('turf'),
    fieldInk: read('field-ink', false),
    forest: read('forest-floor'),
    gravel: read('stream-stones'),
    trail: read('trail'),
    bark: read('pine-bark'),
    rock: read('granite'),
    escarpment: read('pass-escarpment',false),
    cedar: read('cedar'),
    tile: read('kawara'),
    herbs: read('wayside-herbs', false),
    hillPainting: read('kyo-hills',false),
  };
}

export function meadowMaterial(art, clock={value:0}, contacts=waterbedContacts()) {
  const mat = new THREE.MeshLambertMaterial({ map: art.turf, vertexColors: true });
  const impressions=groundImpressions();
  const {west,east,north,south}=PEACH_RANGE_BOUNDS;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.fieldInk = { value: art.fieldInk };
    shader.uniforms.benthicPlate = { value: art.bedPlate };
    shader.uniforms.bedTime = clock;
    shader.uniforms.bedContacts = { value:contacts.map };
    shader.uniforms.contactOrigin = { value:contacts.origin };
    shader.uniforms.impressions = { value: impressions };
    shader.uniforms.hillPainting = { value:art.hillPainting };
    shader.uniforms.woodFloor = { value: art.forest };
    shader.uniforms.bankStones = { value: art.gravel };
    shader.uniforms.escarpmentInk = { value: art.escarpment };
    shader.vertexShader =
      'attribute float ridgeRelief; varying float vRidge; attribute float scrollAmount; varying float vScroll; varying vec3 inkPoint; attribute vec3 terrainMix; varying float streamDepth; attribute vec4 seasons; varying vec4 vSeasons; varying float incline; varying vec2 vTerrainMix;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRidge=ridgeRelief; vScroll=.76+.24*scrollAmount; inkPoint=position; vTerrainMix = terrainMix.xy; streamDepth=terrainMix.z; vSeasons = seasons; incline=1.-abs(normal.y);');
    shader.fragmentShader =
      groundPrintGLSL + waterbedPigmentGLSL + 'uniform sampler2D fieldInk, woodFloor, bankStones, impressions, hillPainting, escarpmentInk; varying float vRidge; varying float vScroll; varying vec3 inkPoint; varying vec2 vTerrainMix; varying vec4 vSeasons; varying float incline;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec2 field=inkPoint.xz, plot=vMapUv;
        float depth=max(.38-inkPoint.y,streamDepth);
        vec2 bedDx=dFdx(field)*1.36,bedDy=dFdy(field)*1.36;
        vec3 ground=vec3(0.);
        if(depth < .22) {
        Impressions stamps=groundPrint(plot);
        vec2 dx=dFdx(plot), dy=dFdy(plot);
        float wash=.68*groundWash(field*.039)+.32*groundWash(field*.112+17.2);
        vec3 strokes=readGround(fieldInk,stamps,dx,dy,1.);
        // The drawing's paper supplies the lightest tone. The dilute tide
        // marks and the nearly black tips of a stroke carry different weights.
        float brush=clamp((.83-strokes.r)*1.35,0.,1.);
        float woodland=smoothstep(.08,.89,vTerrainMix.x+.46*(wash-.5));
        float bank=smoothstep(.03,.94,vTerrainMix.y+.31*(wash-.5));
        vec3 blades=readGround(map,stamps,dx,dy,2.35);
        vec3 understory=blades, shingle=blades;
        if(woodland>.001) understory=readGround(woodFloor,stamps,dx,dy,1.85);
        if(bank>.001 || vSeasons.y*incline>.015)
          shingle=readGround(bankStones,stamps,dx,dy,1.72);
        vec3 pigment=mix(mix(blades,understory,woodland),shingle,bank);
        float luma=dot(pigment,vec3(.27,.59,.14));
        pigment=mix(vec3(luma*.93,luma*1.05,luma*1.04),pigment,.63);
        ground=pigment*vec3(.99,1.10,1.19)+vec3(.020,.029,.031);
        vec3 openPaper=mix(vec3(.61,.56,.398),vec3(.295,.344,.211),wash);
        vec3 duff=mix(vec3(.35,.289,.195),vec3(.214,.240,.153),wash);
        ground=mix(ground,mix(openPaper,duff,woodland)*(.80+.52*luma),.57-.28*bank);
        vec3 loam=mix(vec3(.20,.096,.048),vec3(.48,.28,.107),clamp(luma*2.4,0.,1.));
        float litter=smoothstep(.14,.45,luma+.22*(wash-.5));
        ground=mix(ground,loam,vSeasons.y*(.36+.54*litter));
        vec3 scree=shingle*.8+vec3(.055,.053,.045);
        ground=mix(ground,scree,vSeasons.y*smoothstep(.12,.52,incline)*.92);
        ground=mix(ground,vec3(.52,.40,.25)*(.74+.54*shingle.r+.18*wash),vSeasons.w);
        ground=mix(ground,vec3(.25,.27,.148)*(.56+1.7*luma),vSeasons.z*.65);
        float snowCover=smoothstep(.035,.96,vSeasons.x+(luma-.24)*.20);
        vec3 snow=mix(vec3(.65,.77,.85),vec3(.94,.96,.98),wash*.47+clamp(luma,0.,.53));

        vec3 mark=vec3(0.);
        if(vScroll>.001 || vRidge>.001) mark=readGround(impressions,stamps,dx,dy,.83);
        if(vScroll>.001) {
          // Reserve the paper between clumps. The coarser wash stays in the
          // distance while the fine root and bristle marks vanish through mips.
          float pool=wash;
          float damp=smoothstep(-.4,1.9,.38-inkPoint.y);
          float cliff=smoothstep(.032,.36,incline);
          float grass=mark.r*(.60+.32*pool)*(1.-cliff);
          // Horizontal beds catch dry brush; breaks in the stroke expose
          // pale stone where the ridge turns towards the sky.
          float beds=inkPoint.y*.54+field.x*.051+.69*sin(field.y*.084+field.x*.022);
          vec2 spur=abs((field-vec2(${((west+east)/2).toFixed(1)},${((north+south)/2).toFixed(1)}))
            /vec2(${((east-west)/2).toFixed(1)},${((south-north)/2).toFixed(1)}));
          float mountain=1.-smoothstep(.80,1.,max(spur.x,spur.y));
          // Short, tilted seams turn around the peach spurs. The exposed rock
          // carries a separate, hand-painted wash on its steepest faces.
          beds+=mountain*(1.7*sin(.064*field.x-.042*field.y)+1.2*sin(.075*field.y+inkPoint.y*.13));
          float broken=smoothstep(.36,.76,shingle.g+pool*.51);
          float bedding=(1.-smoothstep(.045,.22,abs(sin(beds))))*broken*(1.-.73*mountain);
          float stria=max(mark.g,bedding*.62)*cliff;
          float stroke=mix(max(grass,stria),mark.b,damp);
          float mottling=clamp(.55*luma+.10*pool+.09*woodland,0.,.55);
          vec3 fieldWash=mix(vec3(.87,.83,.72),vec3(.44,.48,.39),mottling+.17*woodland);
          fieldWash=mix(fieldWash,vec3(.57,.58,.51)*(.85+.17*pool),cliff*.83);
          fieldWash=mix(fieldWash,vec3(.63,.70,.64)*(.88+.21*pool),damp);
          // Scuffs in the earth curve around the wrestlers. Leave broken
          // crescents, like the trailing end of a single half-dry brushstroke.
          vec2 bout=(field-vec2(${PEACH_BOUT.x}.,${PEACH_BOUT.z}.))*vec2(.90,1.05);
          if(max(abs(bout.x),abs(bout.y))<2.4) {
            float r=length(bout), ang=atan(bout.y,bout.x+.00001);
            float scuff=abs(r-2.1-.055*sin(3.*ang)-.035*sin(8.*ang));
            float nick=.5+.5*sin(5.*ang+.85*sin(7.*ang));
            float rim=(1.-smoothstep(.018,.084,scuff))*(.19+.74*nick*nick);
            fieldWash=mix(fieldWash,vec3(.79,.69,.54)*(.91+.18*luma),1.-smoothstep(1.95,2.4,r));
            fieldWash*=1.-.36*rim;
          }
          fieldWash*=1.-.59*stroke;
          fieldWash*=.93+.11*pool+.055*smoothstep(.08,.4,luma);
          ground=mix(ground,fieldWash,vScroll*.88);
        }
        float exposed=(1.-.80*bank)*(1.-.91*snowCover)*smoothstep(-.8,1.3,inkPoint.y);
        ground*=1.-exposed*(.54*brush+.07*(1.-wash));

        if(field.x>401. && field.x<447. && field.y> -435. && field.y< -395.){
          float wear=0.;
          ${forecourtPigment}
          vec3 gravel=readGround(bankStones,stamps,dx,dy,2.1);
          float grain=dot(gravel,vec3(.27,.59,.14));
          vec3 clay=mix(vec3(.46,.38,.258),vec3(.62,.55,.41),wash);
          ground=mix(ground,clay*(.85+.26*grain+.08*strokes.g),wear*.92);
        }
        if(vRidge>.001){
          // One painted sheet covers the three ranges. Every inked rock face
          // and patch of foliage stays registered to its own slope in all views.
          vec2 survey=(inkPoint.xz-vec2(${KYO_HILL_SHEET.x}.,${KYO_HILL_SHEET.z}.))
            /vec2(${KYO_HILL_SHEET.width}.,${KYO_HILL_SHEET.depth}.);
          vec3 painting=texture2D(hillPainting,vec2(survey.x,1.-survey.y)).rgb;
          // The broad hillside wash is legible from town. Walking up to it
          // brings out the grain of the soil and tapered marks on the rocks.
          // The panorama takes its colour from the continuous mountain wash.
          // Weave and leaf litter only gain contrast within walking distance.
          float bristle=clamp(.92+.32*luma,.94,1.07);
          float close=1.-smoothstep(16.,75.,distance(cameraPosition,inkPoint));
          float rock=smoothstep(.064,.28,incline);
          float fineInk=mix(brush*.65,mark.g*.63,rock);
          vec3 hillside=painting*mix(1.,bristle,close)*(1.-close*fineInk*.68);
          ground=mix(ground,hillside,vRidge*(1.-.18*close));
        }
        // Snow catches on broad shelves. A little dry ink shows through
        // its paper-white wash on wind-scoured ledges and steep rock faces.
        float ledge=smoothstep(.14,.55,incline);
        snow*=1.-ledge*(.13+.29*mark.g)-.044*mark.r;
        ground=mix(ground,snow,snowCover*(1.-.39*ledge));
        if(field.x>33. && field.x<128. && field.y> -884. && field.y< -812.){
          vec2 edge=min(field-vec2(33.,-884.),vec2(128.,-812.)-field);
          // The waterfall side has a shaded moss floor. Keep the turning
          // court open and gradually meet the original mountain soil at the wall.
          float hillGarden=(1.-smoothstep(55.,68.,field.x))*smoothstep(-882.,-872.,field.y);
          float sideGarden=smoothstep(116.,123.,field.x);
          float turf=smoothstep(.5,3.,min(edge.x,edge.y))*max(max(hillGarden,sideGarden),smoothstep(-857.,-849.,field.y));
          float speckle=.58*groundWash(field*.46)+.42*groundWash(field*1.14+.7);
          float moss=clamp(hillGarden*.80+.63*sideGarden+.20*groundWash(field*.22),0.,1.);
          float tufts=texture2D(woodFloor,field*.72).g;
          vec3 lawn=mix(vec3(.116,.222,.079),vec3(.321,.424,.199),speckle);
          vec3 shaded=mix(vec3(.088,.186,.086),vec3(.239,.367,.138),speckle);
          lawn=mix(lawn,shaded*(.82+.42*tufts),moss);
          vec2 shore=(field-vec2(77.,-831.))/vec2(18.4,9.45);
          float angle=atan(shore.y,shore.x);
          float radial=length(shore)/(1.+.115*sin(3.*angle+.35)+.063*cos(5.*angle-.38)+.04*sin(2.*angle-.68));
          float shoal=(1.-smoothstep(.98,1.105,radial))*smoothstep(.41,.99,length((field-vec2(74.8,-829.8))/vec2(3.52,2.48)));
          vec3 silt=mix(vec3(.176,.203,.149),vec3(.38,.36,.28),smoothstep(.65,1.,radial));
          lawn=mix(lawn,silt,shoal);
          ground=mix(ground,lawn*(.80+.31*luma)*(1.-.26*mark.r),turf*(.86+.08*speckle));
        }
        vec2 islet=field-vec2(${LAKE_ISLET.x}.,${LAKE_ISLET.z}.);
        if(all(lessThan(abs(islet),vec2(17.,13.))) && inkPoint.y>-.5){
          // Dull celadon moss follows the dry crown. The landing and the
          // worn way up to the stone treads retain the paper of the sand.
          vec2 court=field-vec2(${LAKE_HOKORA.x},${LAKE_HOKORA.z});
          vec2 front=vec2(${Math.sin(LAKE_HOKORA.yaw).toFixed(5)},${Math.cos(LAKE_HOKORA.yaw).toFixed(5)});
          float across=dot(court,vec2(front.y,-front.x)), along=dot(court,front);
          float mossPool=groundWash(field*.36+.28*groundWash(field*.89));
          float worn=(1.-smoothstep(.68,1.65,abs(across+.35*sin(along*.7))))*smoothstep(.7,2.4,along);
          float moss=smoothstep(.46,1.48,inkPoint.y+.51*mossPool)*(1.-worn);
          vec3 patina=mix(vec3(.265,.322,.179),vec3(.42,.466,.278),mossPool);
          ground=mix(ground,patina*(.77+.31*luma)*(1.-.43*mark.r),moss*(.65+.27*mossPool));
          float dampGravel=1.-smoothstep(.37,1.0,inkPoint.y+.16*mossPool);
          ground=mix(ground,vec3(.39,.385,.30)*(.75+.68*luma),dampGravel*.48);
        }
        // Both exposures belong to one continuous survey: the east–west
        // escarpment above the lake turns south at the head of the maple valley.
        // Project onto elevation so upright slate joints retain their length.
        if(field.x>0. && field.x<314. && field.y>=-308. && field.y< -189.){
          float longFace=(1.-smoothstep(1.1,3.8,abs(field.y+303.75)))*(1.-smoothstep(309.,312.,field.x));
          float returnFace=(1.-smoothstep(1.1,3.8,abs(field.x-308.75)))*smoothstep(-307.,-304.,field.y);
          float station=field.x+max(0.,field.y+305.);
          vec3 face=cross(dFdx(inkPoint),dFdy(inkPoint));
          float grade=1.-abs(face.y)*inversesqrt(max(dot(face,face),1.e-12));
          float exposure=max(longFace,returnFace)*smoothstep(.13,.54,grade)*smoothstep(1.,10.,station);
          if(exposure>.001){
            vec2 wall=vec2((station+8.)/448.,(inkPoint.y+2.)/48.);
            vec3 slate=texture2D(escarpmentInk,wall).rgb;
            // Up close pale mineral grains interrupt the dry tip of a stroke.
            // At walking distance the baked mip chain preserves the larger folds.
            float close=1.-smoothstep(3.,25.,distance(cameraPosition,inkPoint));
            if(close>.01){
              float grain=groundWash(vec2(station,inkPoint.y)*9.4);
              slate*=1.+.14*close*(grain-.5);
            }
            ground=mix(ground,slate*vec3(1.13,1.24,1.36)+vec3(.023,.028,.034),exposure);
          }
        }
        }
        if(depth>0.){
          ground=mix(ground,sediment(inkPoint,depth,bedDx,bedDy),smoothstep(0.,.22,depth));
        }
        diffuseColor.rgb *= ground;
      `,
      );
  };
  return mat;
}

export function trailMaterial(art) {
  const mat = new THREE.MeshLambertMaterial({
    map: art.trail,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    color: 0xffffff,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader='attribute float snowAmount; varying float snowCover; varying vec2 pathMetres;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nsnowCover=snowAmount; pathMetres=position.xz;');
    shader.fragmentShader = groundPrintGLSL+'varying float snowCover; varying vec2 pathMetres;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 plot=pathMetres/4.3;
      Impressions stamps=groundPrint(plot);
      vec3 pigment=readGround(map,stamps,dFdx(plot),dFdy(plot),2.4);
      float wash=groundWash(pathMetres*.17+7.5);
      float edge=min(vMapUv.x,1.-vMapUv.x);
      float fade=smoothstep(.012,.17,edge+(pigment.g-.30)*.10+(wash-.5)*.105);
      float ochre=dot(pigment,vec3(.37,.51,.12));
      float worn=smoothstep(.08,.36,edge+.18*(wash-.5));
      vec3 dirt=mix(pigment,vec3(ochre*1.11,ochre*1.01,ochre*.88),.44);
      // Feet sweep the middle of the road clean. At the verge, broken
      // wheel marks, pebbles and grass still carry the darker earth pigment.
      dirt=mix(dirt,vec3(.72,.665,.54),.22+.34*worn);
      diffuseColor.rgb*=dirt*(.93+.12*wash)+vec3(.044,.041,.033);
      vec3 snowPath=mix(vec3(.48,.56,.61),vec3(.77,.84,.88),smoothstep(.03,.48,ochre));
      diffuseColor.rgb=mix(diffuseColor.rgb,snowPath,snowCover*.94);
      diffuseColor.a *= fade*smoothstep(0.,1.,vMapUv.y);
    `,
    );
  };
  return mat;
}

// Tinted structural timbers retain the existing joinery palette. The sample
// supplies relative grain density, with deep pigment in creases and knots.
export function tintedSurface(texture, colorStrength = 0.32, roughness = 0.86, bump = 0.021) {
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: bump,
    roughness,
    metalness: 0,
    envMapIntensity: 0.3,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.colorStrength = { value: colorStrength };
    shader.fragmentShader =
      'uniform float colorStrength;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 sampleInk=texture2D(map,vMapUv).rgb;
      float grain=dot(sampleInk,vec3(.27,.58,.15));
      vec3 tint=mix(vec3(grain),sampleInk,colorStrength);
      diffuseColor.rgb*=clamp(tint*2.65+.27,.23,1.72);
    `,
      );
  };
  return mat;
}

export { roundedStone } from './rock-forms.js';
