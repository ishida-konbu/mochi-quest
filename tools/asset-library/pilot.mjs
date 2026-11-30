// Opt-in, bounded Poly Haven intake. Nothing is downloaded by the game or build.
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, writeFile, rename, rm, realpath, stat } from 'node:fs/promises';
import { resolve, join, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const pilots=Object.freeze({
 hinoki_planks:{title:'Hinoki Planks',authors:['Charlotte Baglioni'],widthM:1.9},
 japanese_cedar_planks:{title:'Japanese Cedar Planks',authors:['Charlotte Baglioni','Rico Cilliers'],widthM:1.1}
});
const maxBytes=8*1024*1024;
const roleAliases={baseColor:['diffuse','albedo','basecolor'],normal:['nor_gl','normal_gl'],roughness:['rough','roughness']};
export function selectMaps(data){
  return Object.entries(roleAliases).map(([role,aliases])=>{
    const key=Object.keys(data).find(k=>aliases.includes(k.toLowerCase()));
    const formats=data[key]?.['1k'];
    const file=formats?.jpg??formats?.png;
    if(!file||!Number.isInteger(file.size)||file.size<=0||file.size>maxBytes||!/^[a-f0-9]{32}$/i.test(file.md5))throw Error('Missing/invalid 1k '+role);
    const url=new URL(file.url);
    if(url.protocol!=='https:'||!['dl.polyhaven.org','cdn.polyhaven.com'].includes(url.hostname)||url.username||url.password||url.port)throw Error('Unexpected download host');
    const ext=formats.jpg?'jpg':'png';
    return {role,ext,url:url.href,size:file.size,md5:file.md5.toLowerCase()};
  });
}
export function verifyMap(bytes,file){
  const hash=algorithm=>createHash(algorithm).update(bytes).digest('hex');
  if(bytes.length!==file.size||hash('md5')!==file.md5)throw Error('Provider size/hash mismatch');
  const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  const png=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(file.ext==='jpg'?!jpeg:!png)throw Error('Unexpected image format');
  return hash('sha256');
}
const userAgent='MochiQuest-AssetLab/1.0 (offline production)';
async function readBounded(response,max){
  if(!response.ok||!response.body)throw Error('HTTP '+response.status);
  const chunks=[];let count=0;
  for await(const chunk of response.body){count+=chunk.length;if(count>max)throw Error('Response exceeds byte budget');chunks.push(Buffer.from(chunk));}
  return Buffer.concat(chunks);
}
async function acquire(id,vault){
  if(!Object.hasOwn(pilots,id))throw Error('Choose hinoki_planks or japanese_cedar_planks');
  const root=fileURLToPath(new URL('../../',import.meta.url));
  // Require an existing vault and resolve symlinks before checking containment.
  const target=await realpath(resolve(vault)), repo=await realpath(root);
  const rel=relative(repo,target);if(!rel||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)))throw Error('Vault must be outside game repository');
  const dest=join(target,'polyhaven-'+id);
  if(await stat(dest).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;}))throw Error('Existing intake is immutable; use another vault or inspect existing evidence');
  const get=url=>fetch(url,{headers:{'User-Agent':userAgent},redirect:'error',signal:AbortSignal.timeout(45000)});
  const apiUrl='https://api.polyhaven.com/files/'+id;
  const metadata=JSON.parse((await readBounded(await get(apiUrl),2*1024*1024)).toString('utf8'));
  const maps=selectMaps(metadata);
  const staging=await mkdtemp(join(target,'.polyhaven-'));
  try{
    const files=[];
    for(const file of maps){
      const data=await readBounded(await get(file.url),maxBytes);
      const sha256=verifyMap(data,file),name=file.role+'.'+file.ext;
      await writeFile(join(staging,name),data,{flag:'wx'});files.push({...file,name,sha256});
    }
    const receipt={provider:'Poly Haven',id,...pilots[id],source:'https://polyhaven.com/a/'+id,license:'CC0-1.0',licenseUrl:'https://polyhaven.com/license',apiTerms:'https://polyhaven.com/our-api',metadataUrl:apiUrl,acquiredAt:new Date().toISOString(),resolution:'1k',files,rights:'pending',visual:'unreviewed',release:'blocked'};
    await writeFile(join(staging,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    await writeFile(join(staging,'provider-files.json'),JSON.stringify(metadata,null,2)+'\n',{flag:'wx'});
    await rename(staging,dest);return receipt;
  }finally{await rm(staging,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [id,vault,...rest]=process.argv.slice(2);
  if(!id||!vault||rest.length){console.error('Usage: node tools/asset-library/pilot.mjs <asset-id> <existing-vault-outside-repo>');process.exitCode=1;}
  else try{console.log(JSON.stringify(await acquire(id,vault),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}
