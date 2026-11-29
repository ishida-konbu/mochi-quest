// Pure visibility model. Gameplay state is read-only, settings are device-local.
export const HUD_SETTINGS_KEY='mochi-quest.two.hud.v1';
export function normalizeHudSettings(input) {
  const v=input&&typeof input==='object'?input:{};
  return {
    mode:['dynamic','full','immersive'].includes(v.mode)?v.mode:'dynamic',
    delay:Number.isFinite(v.delay)?Math.min(15,Math.max(2,Math.round(v.delay))):5,
    opacity:Number.isFinite(v.opacity)?Math.min(100,Math.max(30,Math.round(v.opacity))):45,
    pinHealth:v.pinHealth===true,pinMap:v.pinMap===true,pinModes:v.pinModes===true,
  };
}
export function createHudModel(initial) {
  let prefs=normalizeHudSettings(initial),last=null,activeAt=-Infinity,peekUntil=-Infinity;
  let arrivalUntil=-Infinity,healthUntil=-Infinity,low=false,critical=false;
  return {
    get settings(){return {...prefs};},
    configure(next){prefs=normalizeHudSettings(next);},
    activity(now){activeAt=now;},
    reveal(now){peekUntil=now+prefs.delay*1000;},
    update(now,s){
      const delay=prefs.delay*1000;
      if(s.active||!last)activeAt=now;
      if(!last||s.region!==last.region)arrivalUntil=now+4000;
      if(!last||s.hp!==last.hp||s.mp!==last.mp)healthUntil=now+delay;
      low=low?s.hp<=35||s.mp<=35:s.hp<=30||s.mp<=30;
      critical=critical?s.hp<=20||s.mp<=20:s.hp<=15||s.mp<=15;
      last={region:s.region,hp:s.hp,mp:s.mp};
      const idle=now-activeAt>=delay,peek=now<peekUntil,full=prefs.mode==='full',immersive=prefs.mode==='immersive';
      const suppressed=!!s.suppressed;
      return {idle:idle&&!peek&&!full,full,peek,critical,suppressed,
        health:!suppressed&&(low||critical||prefs.pinHealth||full||peek||(!immersive&&now<healthUntil)),
        place:suppressed?'hidden':now<arrivalUntil?'arrival':full||peek||(!immersive&&!idle)?'compact':'hidden',
        map:!suppressed&&(full||peek||prefs.pinMap||s.tracking||s.mapInteraction||(!immersive&&!idle)),
        modes:!suppressed&&(full||prefs.pinModes||s.modeExpanded)};
    },
  };
}
export function createDynamicHud({stage,read,write,now=()=>performance.now()}){
  const q=id=>document.getElementById(id),model=createHudModel(read(HUD_SETTINGS_KEY));
  const modeButton=q('mode-toggle'),miniButton=q('mini-expand'),notice=q('hud-event');
  let modeExpanded=false,mapExpanded=false,previous=null,latest=null,queue=[],shown=null;
  const set=(key,value)=>{const v=String(value);if(stage.dataset[key]!==v)stage.dataset[key]=v;};
  function refreshPanels(){
    const open=modeExpanded||model.settings.mode==='full'||model.settings.pinModes;
    set('hudModeExpanded',open);set('hudMapExpanded',mapExpanded);
    modeButton.setAttribute('aria-expanded',String(open));miniButton.setAttribute('aria-expanded',String(mapExpanded));
  }
  function applySettings(){
    set('hudProfile',model.settings.mode);stage.style.setProperty('--hud-idle-opacity',String(model.settings.opacity/100));refreshPanels();
  }
  applySettings();
  modeButton.addEventListener('click',()=>{modeExpanded=!modeExpanded;refreshPanels();model.activity(now());});
  miniButton.addEventListener('click',()=>{mapExpanded=!mapExpanded;refreshPanels();model.activity(now());});
  q('hud-peek').addEventListener('click',()=>{model.reveal(now());if(latest)tick(latest);});
  stage.addEventListener('pointerdown',event=>{
    // Do not hide the fallback map button underneath a held pointer.
    if(event.target===q('scene')||q('touch').contains(event.target))model.activity(now());
  },true);
  // Dismiss after a click, not pointerdown: the contextual button may move
  // when the mode lane collapses and would otherwise lose the pending tap.
  stage.addEventListener('click',event=>{
    if(!q('modes').contains(event.target)&&!modeButton.contains(event.target))modeExpanded=false;
    if(!q('mini-chart').contains(event.target))mapExpanded=false;
    refreshPanels();
  });
  function notify(kind,label,seconds=3,value=0){
    const entry={kind,label,seconds,value};
    const idx=queue.findIndex(x=>x.kind===kind);
    if(idx>=0){
      if(kind==='score'){entry.value+=queue[idx].value;entry.label='三条通知が届いた　＋'+entry.value;}
      queue[idx]=entry;
    }else{queue.push(entry);if(queue.length>4)queue.shift();}
  }
  function observe(s){
    if(previous){
      if(s.stamps>previous.stamps)notify('stamp','御朱印を拝受　'+s.stamps+' / '+s.totalRegions,5);
      if(s.wallet!==previous.wallet){const d=s.wallet-previous.wallet;notify('wallet',(d>0?'持ち銭 ＋':'持ち銭 −')+Math.abs(d)+'文　（'+s.wallet+'文）',4);}
      if(s.chapter!==previous.chapter&&s.chapter)notify('chapter','物語が進みました　'+s.chapter,5);
    }
    previous={stamps:s.stamps,wallet:s.wallet,chapter:s.chapter};
  }
  function tick(s){
    latest=s;const t=now(),chart=q('mini-chart');
    if(s.suppressed){modeExpanded=false;mapExpanded=false;refreshPanels();}
    const out=model.update(t,{...s,modeExpanded,mapInteraction:mapExpanded||chart.hasAttribute('data-dragging')||chart.hasAttribute('data-panned')||chart.contains(document.activeElement)});
    for(const [key,value] of Object.entries({hudIdle:out.idle,hudHealth:out.health,hudCritical:out.critical,hudPlace:out.place,hudMap:out.map,hudSuppressed:out.suppressed,hudModeExpanded:out.modes,hudTracking:!!s.tracking,hudSwimming:!!s.swimming}))set(key,value);
    observe(s);
    if(out.suppressed||!q('toast').hidden){notice.hidden=true;return out;}
    if(shown&&t>=shown.until)shown=null;
    if(!shown&&queue.length){const n=queue.shift();shown={...n,until:t+n.seconds*1000};}
    if(shown){if(notice.textContent!==shown.label)notice.textContent=shown.label;notice.hidden=false;}else notice.hidden=true;
    return out;
  }
  return {get settings(){return model.settings;},
    configure(next){model.configure(next);write(HUD_SETTINGS_KEY,model.settings);applySettings();},
    reveal(){model.reveal(now());},
    closeModes(){modeExpanded=false;refreshPanels();},
    closePanels(){const changed=modeExpanded||mapExpanded;modeExpanded=false;mapExpanded=false;refreshPanels();return changed;},
    tick,notify,
  };
}
