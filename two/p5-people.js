import {storyReservations} from './story-reservations.js';
import { NPCS, REGIONAL } from './p5-catalog.js';
import { LEGACY_ARTISAN_ASSIGNMENTS } from './p5-artisans.js';
import { DAY_MINUTES } from './world-clock.js';

const contactFlags = ['discovered','localIntroduced','tradePermission','exportPermission','publicDisclosurePermission'];
const emptyContact = Object.freeze(Object.fromEntries(contactFlags.map(flag => [flag,false])));
const record = value => value && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const failure = reason => ({ ok:false, reason });

export const contactFor = (world,region) => world.contacts?.[region] ?? emptyContact;

export function localVisible(world, region, here) {
  if (!Object.hasOwn(REGIONAL,region)) return false;
  if (!REGIONAL[region].secret) return true;
  const c = contactFor(world,region);
  return here === true || here === region ? c.localIntroduced : c.exportPermission && c.publicDisclosurePermission;
}

export function validContacts(contacts) {
  return record(contacts) && Object.entries(contacts).every(([region,value]) =>
    Object.hasOwn(REGIONAL,region) && REGIONAL[region].secret && record(value) &&
    Object.keys(value).length === contactFlags.length && contactFlags.every(key => typeof value[key] === 'boolean') &&
    (!value.localIntroduced || value.discovered) && (!value.tradePermission || value.localIntroduced) &&
    (!value.exportPermission || value.tradePermission) && (!value.publicDisclosurePermission || value.localIntroduced));
}

const greeting = {
  peach: {
    discovered:'果樹園の外に、里の方と話せる腰掛けがあります。',
    localIntroduced:'ちとせ「いらっしゃい。果樹園の中へは入らず、まずはこの庭でお手伝いを覚えていってくださいね。」',
    tradePermission:'ちとせ「この里で使う分なら、里の市と店先の分け籠をご利用ください。余ったものは里の帳場に預けてくださいね。」',
  },
  ryugu: {
    discovered:'一階の乾いた板間に、取り次ぎの場所があります。',
    localIntroduced:'なぎ「おいでなさいました。こちらの板間で手仕事を覚えていかれますか。」',
    tradePermission:'なぎ「板間の市と店先の分け籠をお使いください。こちらでお分けした品は、このあたりでお使いになる分です。」',
  },
};

export function meetRegionalContact(world, site, flag) {
  const region = site?.region;
  if (!Object.hasOwn(greeting,region) || site.id !== 'p5.workshop.'+region) return failure('現地の取次所にお越しください。');
  const before = contactFor(world,region);
  const i = contactFlags.indexOf(flag);
  if (i < 0 || i > 2 || before[flag] || (i > 0 && !before[contactFlags[i-1]])) {
    return failure('先に取次所でご挨拶ください。');
  }
  world.contacts[region] = { ...before, [flag]:true };
  return { ok:true, message:greeting[region][flag] };
}

export function residentsFor(region) {
  const area = REGIONAL[region];
  if (!area) return [];
  return [...new Set([...Object.values(area.teachers).flat(),area.buyer])].map(id => NPCS[id]);
}

const ROUTINE_LABELS = Object.freeze({
  prepare:'仕入れ・準備', work:'仕事・指南', close:'片付け', rest:'休息', unload:'荷役', story:'別の用向き',
});
const openingHours = npc => npc.region === 'spring' || npc.id === 'character_07_03' ?
  [6,7,20,21] : ['tsuruga','sakai'].includes(npc.region) ? [6,10,17,19] : [6,9,17,19];

export function regionalRoutine(npc, minute, busy = false) {
  const [prepare,start,end,close] = openingHours(npc);
  const hour = minute % DAY_MINUTES / 60;
  const slot = busy ? 'story' : hour < prepare || hour >= close ? 'rest' :
    hour < start ? (start === 10 ? 'unload' : 'prepare') : hour < end ? 'work' : 'close';
  const day = Math.floor(minute / DAY_MINUTES);
  return {
    slot, label:ROUTINE_LABELS[slot], available:slot === 'work', start, end,
    nextMinute:(hour >= end ? day+1 : day)*DAY_MINUTES + 60*start,
  };
}

export function busyInStory(book,npcId) {
  return !!book && (storyReservations(book).has(npcId) || ['おこげ','玄鐘'].includes(NPCS[npcId]?.name));
}

export function syncRegionalRoutine(world, npc, busy = false) {
  // A former teacher's friendship and tasting history remain attached to that
  // person. They no longer take a second shift at the new artisans' work yard.
  if (!npc || !residentsFor(npc.region).includes(npc)) return;
  const { slot } = regionalRoutine(npc,world.worldMinute,busy);
  const prior = world.npcState[npc.id];
  if (prior?.routineSlot === slot) return;
  world.npcState[npc.id] = { ...prior ?? emptyNpc(), routineSlot:slot };
}
const emptyNpc = () => ({ routineSlot:'rest', relationship:0, knownFacts:[], recentTastings:[] });

export function rememberRegionalLesson(world, lesson) {
  const npc = NPCS[lesson.issuerNpcId];
  const prior = world.npcState[npc.id] ?? emptyNpc();
  world.npcState[npc.id] = {
    ...prior, relationship:Math.min(100,prior.relationship+1),
    knownFacts:[...prior.knownFacts,lesson.id],
  };
}

const preferences = {
  character_15_01:'aroma',
  'p5.npc.inari-priest':'travel',
  character_07_03:'keeping',
  'p5.npc.kyo-master':'aroma',
  character_08_02:'aroma',
};
const preferredFeedback = {
  aroma:'ふわっと香るのがいいですね。', salty:'この塩加減なら食が進みますね。',
  sweet:'この甘さなら茶にも合いますね。', savory:'噛むほどうま味が出ますね。',
  chewy:'この弾む口当たりがいいですね。', bite:'歯切れがよくて食べやすいですね。',
  keeping:'冷めてからも楽しめそうな仕上がりですね。', travel:'片手でも食べやすいですね。',
  beauty:'盛りつけがきれいですね。', fullness:'これなら仕事の合間に力が出ますね。',
};

export function regionalGiftPreview(world, npcId, batchId, site, busy = false) {
  const npc = NPCS[npcId];
  const region = site?.region;
  if (!npc || npc.region !== region || !residentsFor(region).includes(npc) ||
      site.id !== 'p5.workshop.'+region || !localVisible(world,region,true) ||
      !regionalRoutine(npc, world.worldMinute,busy).available) return failure('仕事の時間に、工房で会える方にお渡しください。');
  const batch = world.batches.find(item => item.id === batchId);
  const recipe = world.recipes.find(item => item.id === batch?.recipeId);
  if (!batch?.quantity || !recipe) return failure('お餅が手元に見当たりません。');
  if (batch.secretRegions?.some(origin => !localVisible(world,origin,region))) {
    return failure('この餅は作った土地の中でのみお渡しできます。');
  }
  return { ok:true, npc, recipe, portion:{ batchId:batch.id, quantity:batch.quantity }, batch };
}

export function giftRegionalMochi(world, npcId, batchId, site, busy = false, offered = null) {
  const checked = regionalGiftPreview(world,npcId,batchId,site,busy);
  if (!checked.ok) return checked;
  const { npc,batch,recipe }=checked, region=site.region;
  if (offered && (offered.batchId!==batch.id || offered.quantity!==batch.quantity)) {
    return failure('手元のお餅の数が変わりました。渡すものを選び直してください。');
  }

  const personal = npc.taste ?? preferences[npc.id] ?? REGIONAL[region].demand[0];
  const attributes = REGIONAL[region].demand.filter(key => key !== personal);
  const taste = (key => Math.max(0,Math.min(100,batch.attributes?.[key] ?? 0)));
  const score = Math.round(taste(personal)*.6 + attributes.reduce((sum,key) => sum+taste(key),0) / Math.max(1,attributes.length)*.4);
  const minute = Math.floor(world.worldMinute);
  const oldState = world.npcState[npcId] ?? emptyNpc();
  const sameDay = oldState.recentTastings.some(t => Math.floor(t.minute/DAY_MINUTES) === Math.floor(minute/DAY_MINUTES));
  const reaction = score >= 54 ? preferredFeedback[personal] : 'ひと口いただきました。お気遣いありがとう。';
  const message = `${npc.name}に餅を一つ渡した。「${reaction}」`;
  const tasting = { recipeId:recipe.id, minute, score };
  batch.quantity--;
  if (!batch.quantity) world.batches.splice(world.batches.indexOf(batch),1);
  world.tastings.push({ recipeId:recipe.id, recipientId:npcId.replaceAll('.',':'), minute, message });
  if (world.tastings.length > 64) world.tastings.shift();
  world.npcState[npcId] = { ...oldState, routineSlot:'work',
    relationship:Math.min(100,oldState.relationship+(!sameDay && score>=54 ? 2 : 0)),
    recentTastings:[...oldState.recentTastings,tasting].slice(-8) };
  return { ok:true, message };
}

export function validNpcState(world,lessons) {
  if (!record(world.npcState)) return false;
  return Object.entries(world.npcState).every(([id,state]) => {
    const npc = NPCS[id];
    // Version 15 journeys can contain lessons learned from the former cast.
    // Keep those memories with their original person; a new teacher neither
    // inherits that friendship nor pretends to have shared the old tasting.
    const formerTeachers = Object.values(LEGACY_ARTISAN_ASSIGNMENTS[npc?.region] ?? {}).flat();
    return Object.hasOwn(NPCS,id) && (residentsFor(npc.region).includes(npc) || formerTeachers.includes(id)) &&
      localVisible(world,npc.region,true) && record(state) && Object.keys(state).length === 4 &&
      Object.hasOwn(ROUTINE_LABELS,state.routineSlot) && integer(state.relationship,0,100) &&
      Array.isArray(state.knownFacts) && new Set(state.knownFacts).size === state.knownFacts.length &&
      state.knownFacts.every(key => {
        if (!Object.hasOwn(lessons,key) || !Object.hasOwn(world.apprenticeship.completed,key)) return false;
        const lesson = lessons[key];
        const formerIssuer = LEGACY_ARTISAN_ASSIGNMENTS[lesson.regionId]?.[lesson.track]?.[lesson.rank-1];
        return lesson.issuerNpcId === id || formerIssuer === id;
      }) &&
      Array.isArray(state.recentTastings) && state.recentTastings.length <= 8 &&
      state.recentTastings.every(t => record(t) && Object.keys(t).length === 3 &&
        world.recipes?.some(recipe => recipe.id === t.recipeId) && integer(t.minute,0,Math.floor(world.worldMinute)) && integer(t.score,0,100));
  });
}
