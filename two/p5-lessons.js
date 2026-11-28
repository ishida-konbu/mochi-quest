import { LESSONS, NPCS, REGIONAL, lessonId } from './p5-catalog.js';
import { localVisible, regionalRoutine, rememberRegionalLesson, validContacts, validNpcState } from './p5-people.js';

export { localVisible };
export const createLessonsState = () => ({ apprenticeship:{ completed:{}, learnedIds:{}, accepted:{} }, contacts:{}, npcState:{} });
const failure = reason => ({ ok:false, reason });
const success = message => ({ ok:true, message });
const record = value => value && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const known = id => Object.hasOwn(LESSONS,id);

export function learned(world, region, rank, track) {
  const id = lessonId(region,rank,track);
  return known(id) && Object.hasOwn(world.apprenticeship?.completed ?? {},id) &&
    world.apprenticeship.learnedIds?.[LESSONS[id].unlockId] === id;
}

export function lessonPieces(lesson) {
  const { floor,post,wall } = lesson.subject;
  return [floor,post,wall].slice(0,Math.min(lesson.rank,3));
}

const lessonSteps = (lesson, mode) => {
  if (lesson.track === 'food') {
    return mode === 'practice' ? ['demonstrate','serve'] : ['demonstrate','serve','check'];
  }
  if (lesson.track === 'build') {
    const pieces = lessonPieces(lesson);
    return mode === 'practice' ? pieces.map((_,i) => 'place-'+i) : [...pieces.map((_,i) => 'carry-'+i),'check'];
  }
  return mode === 'practice' ? ['prep','work','hand-over'] : ['carry','demonstrate','check'];
};

const observationStock = {
  river:'hempRope', shrine:'bamboo', market:'indigoCloth', spring:'sugiBoard', terraces:'riceStraw', coast:'pineWood',
  snow:'firWood', autumn:'mapleWood', moon:'silverGrass', dawn:'dawnHemp', kyo:'mulberryPaper', peach:'peachFiber',
  ryugu:'seaCord', todaiji:'templeTile', inari:'cypressWood', tsuruga:'hempRope', sakai:'ceramicClay',
};
export const observationMaterial = lesson => lesson.track === 'make' && lesson.rank > 1 ? observationStock[lesson.regionId] : null;
const amountHeld = (world,resource) => world.materials?.[resource] ?? 0;

export function lessonStatus(world, lesson, local) {
  if (!localVisible(world,lesson.regionId,local)) return 'unknown';
  const { completed, accepted } = world.apprenticeship;
  if (Object.hasOwn(completed,lesson.id)) return accepted[lesson.id]?.rehearsal ? accepted[lesson.id].status : 'completed';
  return accepted[lesson.id]?.status ?? (!lesson.priorQuestId || Object.hasOwn(completed,lesson.priorQuestId) ? 'available' : 'unknown');
}

function atLesson(world,lesson,site) {
  return site?.id === lesson.siteId && site.region === lesson.regionId && localVisible(world,lesson.regionId,true);
}

export function acceptLesson(world, id, site, busy = false) {
  if (!known(id)) return failure('受ける手ほどきを選んでください。');
  const lesson = LESSONS[id];
  if (!atLesson(world,lesson,site)) return failure('現地の工房でお申し込みください。');
  const status = lessonStatus(world,lesson,true);
  if (!['available','completed'].includes(status)) return failure('先に前の段を納めるか、受けている稽古を続けてください。');
  const routine = regionalRoutine(NPCS[lesson.issuerNpcId],world.worldMinute,busy);
  world.apprenticeship.accepted[id] = {
    status:'accepted', mode:null, step:0, rehearsal:status === 'completed',
  };
  return success(routine.available
    ? '稽古を引き受けました。自分で作るか、見本を見学するか選べます。'
    : '工房の受付に伝言を残しました。次の仕事の時間に稽古を始められます。');
}

export function chooseLessonMode(world,id,site,mode,busy = false) {
  if (!known(id) || !['practice','observe'].includes(mode)) return failure('稽古の方法を選んでください。');
  const lesson = LESSONS[id], session = world.apprenticeship.accepted[id];
  if (!atLesson(world,lesson,site) || session?.status !== 'accepted' || session.mode) return failure('工房でこの稽古を受けてください。');
  const routine = regionalRoutine(NPCS[lesson.issuerNpcId],world.worldMinute);
  if (!routine.available) return failure(`稽古は ${routine.start}:00 から ${routine.end}:00 まで始められます。`);
  const material = mode === 'observe' && observationMaterial(lesson);
  if (material && amountHeld(world,material) < 2) return failure('持参品が足りません。支給品だけで行う稽古も選べます。');
  session.mode = mode;
  session.status = mode === 'observe' ? 'observing' : 'practicing';
  return success(busy ? '受付で見本と手順を預かりました。作業台で稽古を始められます。' :
    mode === 'observe' ? '見学を始めました。' : '稽古用の材料が作業台に揃いました。');
}

export function nextLessonStep(world,id) {
  const session = world.apprenticeship.accepted[id];
  const lesson = LESSONS[id];
  return lesson && session?.mode ? lessonSteps(lesson,session.mode)[session.step] ?? null : null;
}

export function advanceLesson(world,id,site,event,answer) {
  if (!known(id)) return failure('稽古を選んでください。');
  const lesson = LESSONS[id], session = world.apprenticeship.accepted[id];
  if (!atLesson(world,lesson,site) || !['practicing','observing'].includes(session?.status)) {
    return failure('工房に戻って稽古を再開してください。');
  }
  const steps = lessonSteps(lesson,session.mode);
  if (steps[session.step] !== event) return failure('作業台の次の手順を確認してください。');
  if (event === 'check' && answer !== 'supported') {
    return failure('見本と比べて、手順が合う絵札を選んでみましょう。');
  }
  if (event.startsWith('place-')) {
    const mark = ['base','edge','partition'][session.step];
    if (answer !== mark) return failure(answer === 'path'
      ? '通り道が狭くなります。空けておきましょう。'
      : 'この部材はその位置では支えられません。');
  }
  const material = event === 'carry' && observationMaterial(lesson);
  if (material && amountHeld(world,material) < 2) return failure('持参品を2つ、作業台へお持ちください。');
  session.step++;
  if (session.step === steps.length) {
    session.status = 'ready';
    return success('見本が整いました。指南役に仕上がりを見せましょう。');
  }
  return success('次の手順に進みます。');
}

export function pauseLesson(world,id,site) {
  if (!known(id)) return failure('稽古を選んでください。');
  const lesson = LESSONS[id], session = world.apprenticeship.accepted[id];
  if (!atLesson(world,lesson,site) || !['accepted','practicing','observing','ready'].includes(session?.status)) {
    return failure('中断できる稽古が見つかりません。');
  }
  session.status = 'paused';
  return success('作業台に見本を預けました。戻ったら続きから始められます。');
}

export function resumeLesson(world,id,site) {
  if (!known(id)) return failure('稽古を選んでください。');
  const lesson = LESSONS[id], session = world.apprenticeship.accepted[id];
  if (!atLesson(world,lesson,site) || session?.status !== 'paused') return failure('現地の工房で稽古を再開してください。');
  session.status = !session.mode ? 'accepted' : !nextLessonStep(world,id) ? 'ready' :
    session.mode === 'practice' ? 'practicing' : 'observing';
  return success('稽古を再開しました。見本は中断したときのままです。');
}

export function reportLesson(world,id,site) {
  if (!known(id)) return failure('稽古を選んでください。');
  const lesson = LESSONS[id], a = world.apprenticeship, session = a.accepted[id];
  if (!atLesson(world,lesson,site) || session?.status !== 'ready') {
    return failure('工房で試作や見学を終えてから、指南役にお知らせください。');
  }
  delete a.accepted[id];
  if (session.rehearsal) return success('復習が終わりました。');
  a.completed[id] = Math.floor(world.worldMinute);
  a.learnedIds[lesson.unlockId] = id;
  rememberRegionalLesson(world,lesson);
  if (lesson.subject.id === 'inari.tofuPouch') {
    return success('稲守「口がきちんと結べましたね。これなら煮汁がしみても、形を保てます。次からはご自身の台所でも作れますよ。」');
  }
  return success(NPCS[lesson.issuerNpcId].name+'「作り方は暮らし帖に残しておきます。次はご自身で試してみてください。」');
}

export function validLessonsState(world) {
  const a = world.apprenticeship;
  if (!record(a) || Object.keys(a).length !== 3 || !record(a.completed) || !record(a.learnedIds) ||
      !record(a.accepted) || !validContacts(world.contacts)) return false;
  for (const [id,minute] of Object.entries(a.completed)) {
    if (!known(id) || !Number.isSafeInteger(minute) || minute < 0 || minute > Math.floor(world.worldMinute)) return false;
    const { priorQuestId,regionId,unlockId } = LESSONS[id];
    if ((priorQuestId && (!Object.hasOwn(a.completed,priorQuestId) || a.completed[priorQuestId] > minute)) ||
        !localVisible(world,regionId,true) || a.learnedIds[unlockId] !== id) return false;
  }
  for (const [unlock,id] of Object.entries(a.learnedIds)) {
    if (!known(id) || !Object.hasOwn(a.completed,id) || LESSONS[id].unlockId !== unlock) return false;
  }
  for (const [id,session] of Object.entries(a.accepted)) {
    if (!known(id) || !record(session) || Object.keys(session).length !== 4 || !Number.isSafeInteger(session.step) ||
        session.step < 0 || ![null,'practice','observe'].includes(session.mode) ||
        session.rehearsal !== Object.hasOwn(a.completed,id)) return false;
    const lesson = LESSONS[id];
    if (!localVisible(world,lesson.regionId,true) || (lesson.priorQuestId && !Object.hasOwn(a.completed,lesson.priorQuestId))) return false;
    if (session.mode === null) {
      if (session.step !== 0 || !['accepted','paused'].includes(session.status)) return false;
    } else {
      const goal = lessonSteps(lesson,session.mode).length;
      const progressing = session.mode === 'practice' ? 'practicing' : 'observing';
      if (session.step > goal || (!['paused',session.step === goal ? 'ready' : progressing].includes(session.status))) return false;
    }
  }
  return validNpcState(world,LESSONS);
}
