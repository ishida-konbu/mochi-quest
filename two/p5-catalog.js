import { CAST, SCENES } from './mochiyori-story.js';
import { regionalRows } from './p5-catalog-data.js';

export const TRACK_NAMES = Object.freeze({ food: '餅', build: '建築', make: '製作' });
export const BUILD_KEYS = Object.freeze(['post','wall','floor','roof','door','furniture','bedding','decoration','bath','kitchen','package']);
const newcomers = [
  ['market-builder','market','源蔵','蛙','蔵大工'],
  ['kyo-master','kyo','景継','鹿','都の宗匠'],
  ['todaiji-carpenter','todaiji','栄梁','猿','堂大工'],
  ['inari-priest','inari','稲守','狐','神主'],
  ['inari-builder','inari','朱吉','狐','朱塗大工'],
  ['sakai-builder','sakai','鍛蔵','猪','町大工'],
].map(([slug,region,name,species,occupation]) => ({ id:'p5.npc.'+slug, region, name, species, occupation }));

export const NPCS = Object.freeze(Object.fromEntries([...CAST,...newcomers].map(npc => [npc.id,Object.freeze(npc)])));
const buyers = [
  'character_01_01','character_02_02','character_03_04','character_04_01','character_05_01','character_06_03',
  'character_07_03','character_08_02','character_09_01','character_10_03','character_11_02','character_12_03',
  'character_13_04','character_14_03','character_15_01','character_16_03','character_17_04',
];
const labels = new Map([
  ['rice','白もち米'], ['springWater','清水'], ['sugar','砂糖'], ['sesame','黒胡麻'], ['salt','塩'],
  ['kanpyo','干瓢'], ['fryOil','油'], ['vinegar','酢'], ['wood','木材'],
]);
const units = new Map([['wood','本']]);
for (const row of Object.values(regionalRows)) {
  for (const [,name,id,,unit] of row.resources) {
    labels.set(id,name);
    units.set(id,unit);
  }
}
export const apprenticeshipMaterialName = id => labels.get(id);
export const apprenticeshipMaterialUnit = id => units.get(id) ?? 'g';

const splitNote = text => {
  const colon = text.indexOf('：');
  return colon === -1 ? { name: text, description: text } : { name: text.slice(0,colon), description: text.slice(colon + 1) };
};

function makeRegion(scene, index) {
  const source = regionalRows[scene.region];
  const teachers = Object.freeze(Object.fromEntries(Object.entries(source.teachers)
    .map(([track,assignment]) => [track,Object.freeze(Array.isArray(assignment) ? assignment : Array(5).fill(assignment))])));
  const tiers = source.tiers.map(([foodData,buildData,lessonData],i) => {
    const [id,foodNote,capability,bom,foodTitle,foodDialog] = foodData;
    const [buildTitle,buildDialog,makeNote,makeTitle,makeDialog] = lessonData;
    const ingredients = bom.split(' ').map(entry => {
      const [material,amount] = entry.split(':');
      return Object.freeze({ id:material, amount:Number(amount), unit:apprenticeshipMaterialUnit(material) });
    });
    const food = { id, ...splitNote(foodNote), capability, ingredients:Object.freeze(ingredients),
      title:foodTitle, dialog:foodDialog, issuer:teachers.food[i] };
    const build = { ...Object.fromEntries(BUILD_KEYS.map((key,j) => [key,buildData[j]])),
      title:buildTitle, dialog:buildDialog, issuer:teachers.build[i] };
    const make = { ...splitNote(makeNote), title:makeTitle, dialog:makeDialog, issuer:teachers.make[i] };
    return Object.freeze({ rank:i+1, food:Object.freeze(food), build:Object.freeze(build), make:Object.freeze(make) });
  });
  return Object.freeze({
    id:scene.region, number:index+1, name:scene.name, secret:scene.hidden, traditional:scene.mochi,
    traditionalTemplate:source.traditionalTemplate, character:source.character,
    siteHint:source.siteHint, demand:Object.freeze(source.demand), teachers, buyer:buyers[index],
    tiers:Object.freeze(tiers),
    resources:Object.freeze(source.resources.map(([kind,name,id,source,unit]) => Object.freeze({ kind,name,id,source,unit }))),
  });
}

export const REGIONAL = Object.freeze(Object.fromEntries(SCENES.map((scene,i) => [scene.region,makeRegion(scene,i)])));
export const lessonId = (region, rank, track) => `p5.${region}.r${rank}.${track}`;

export const LESSONS = Object.freeze(Object.fromEntries(Object.values(REGIONAL).flatMap(region =>
  region.tiers.flatMap(tier => Object.keys(TRACK_NAMES).map(track => {
    const id = lessonId(region.id,tier.rank,track), subject=tier[track];
    return [id,Object.freeze({
      id, regionId:region.id, rank:tier.rank, track, issuerNpcId:subject.issuer,
      siteId:'p5.workshop.'+region.id,
      priorQuestId:tier.rank > 1 ? lessonId(region.id,tier.rank-1,track) : null,
      unlockId:track === 'food' ? subject.id : `${region.id}.${track}.r${tier.rank}`,
      title:`${region.name}・第${tier.rank}段〈${TRACK_NAMES[track]}〉 ${subject.title}`,
      dialog:subject.dialog,
      subject,
    })];
  })))));
