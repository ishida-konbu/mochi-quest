// Personal conversation reads the named artisan's own memories. Learning from
// somebody else in an older journey does not give a new person that friendship.
export function artisanKnownLessons(world, npc) {
  if (!npc?.track) return [];
  const prefix = `p5.${npc.region}.r`, suffix = '.' + npc.track;
  return (world.npcState?.[npc.id]?.knownFacts ?? []).filter(id =>
    id.startsWith(prefix) && id.endsWith(suffix) &&
    Object.hasOwn(world.apprenticeship.completed, id));
}

export function artisanGreeting(world, npc) {
  if (!npc?.track) return '';
  const known = artisanKnownLessons(world, npc);
  if (known.length >= 5) return npc.recognitionLine ?? npc.workLine;
  return known.length ? npc.workLine : npc.greeting;
}

export function artisanReportLine(npc, lesson, rehearsal = false) {
  const line = npc.reportLine ?? npc.workLine;
  const record = rehearsal ? '手ならしはここまで。また道具を使いにおいで。' :
    lesson.track === 'food' ? '手本を暮らし帖に記したよ。自分の台所でも試しておいで。' :
    lesson.track === 'build' ? '図面を暮らし帖に納めたよ。次は自分の敷地でも使えるね。' :
    '型紙を暮らし帖に納めたよ。次は自分の道具を仕立ててごらん。';
  return `${npc.name}「${line}」　${record}`;
}
