// Chrome headless + native Node WebSocket; checks the actual lab, not an art approval.
import { spawn } from 'node:child_process';
import { mkdtemp,readFile,rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profile=await mkdtemp(join(tmpdir(),'mochi-chrome-'));
const root=fileURLToPath(new URL('../../',import.meta.url));
const source=resolve(process.argv[2]??'');
const port=8841,server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
const chrome=spawn(process.env.CHROME_BIN??'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1200,900','about:blank'],{stdio:'ignore'});
let socket,errors=[],seq=0,pending=new Map(),spawnError;
chrome.on('error',e=>spawnError=e);server.on('error',e=>spawnError=e);
async function until(fn,description,timeout=20000){
  const end=Date.now()+timeout;
  while(Date.now()<end){if(spawnError)throw spawnError;try{const value=await fn();if(value)return value;}catch{}await sleep(250);}
  throw Error('Timed out: '+description);
}
function call(method,params={}){
  const id=++seq;
  return new Promise((ok,no)=>{
    const timer=setTimeout(()=>{pending.delete(id);no(Error('CDP timeout: '+method));},15000);
    pending.set(id,{ok:r=>{clearTimeout(timer);ok(r);},no:e=>{clearTimeout(timer);no(e);}});
    socket.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error('Evaluation exception');return r.result.value;}
try{
  const debugPort=await until(async()=>Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]),'Chrome debugging port');
  await until(async()=> (await fetch('http://127.0.0.1:'+port+'/tools/asset-library/index.html')).ok,'local server');
  const page=(await (await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json()).find(t=>t.type==='page');
  socket=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true});});
  socket.addEventListener('message',e=>{
    const m=JSON.parse(e.data);
    if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.no(Error(m.error.message)):p.ok(m.result);}}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);
    if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push((m.params.entry.url??'')+' '+m.params.entry.text);
    if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description??'').join(' '));
  });
  await call('Runtime.enable');await call('Log.enable');await call('Page.enable');
  await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/tools/asset-library/'});
  const baseline=await until(()=>evaluate("document.querySelector('#metrics')?.textContent.includes('triangles') && document.querySelector('#trialmetrics')?.textContent.includes('planedWood')"),'existing material render');
  if(!baseline)throw Error('Baseline not rendered');
  const {root:dom}=await call('DOM.getDocument');
  for(const role of ['baseColor','normal','roughness']){
    const {nodeId}=await call('DOM.querySelector',{nodeId:dom.nodeId,selector:'#'+role});
    await call('DOM.setFileInputFiles',{nodeId,files:[join(source,role+'.webp')]});
  }
  await evaluate("document.querySelector('#compare').click()");
  await until(()=>evaluate("document.querySelector('#trialmetrics')?.textContent.includes('同一造形の側面PBR試験')"),'external material comparison');
  await sleep(4500);
  const state=await evaluate("({metrics:JSON.parse(document.querySelector('#metrics').textContent),trial:document.querySelector('#trialmetrics').textContent,canvases:[...document.querySelectorAll('canvas')].map(c=>({w:c.width,h:c.height,webgl:!!c.getContext('webgl2'),lost:c.getContext('webgl2')?.isContextLost()}))})");
  if(state.canvases.length!==2||state.canvases.some(c=>!c.webgl||c.lost||c.w<1||c.h<1)||!state.metrics.finishes.includes('planedWood'))throw Error('Canvas/geometry missing');
  const relevant=errors.filter(e=>!e.includes('favicon.ico'));
  if(relevant.length)throw Error(relevant.slice(0,8).join('\n'));
  const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  console.log(JSON.stringify({status:'rendered',...state,screenshotSha256:createHash('sha256').update(Buffer.from(shot.data,'base64')).digest('hex'),scope:'software WebGL smoke, not visual or Mac performance approval'}));
}catch(e){console.error(e.message);process.exitCode=1;}
finally{socket?.close();chrome.kill();server.kill();await sleep(500);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
