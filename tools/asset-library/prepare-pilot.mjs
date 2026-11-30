// Local, opt-in WebP preparation; no runtime dependency or production promotion.
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, realpath, rm } from 'node:fs/promises';
import { resolve,join,relative,isAbsolute,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { pilots } from './pilot.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function run(cmd,args,input){
  const result=spawnSync(cmd,args,{input,maxBuffer:20*1024*1024,timeout:45000});
  if(result.error||result.status!==0)throw Error(cmd+': '+(result.error?.message??result.stderr.toString().slice(0,600)));
  return result.stdout;
}
function decode(file){
  return run('ffmpeg',['-v','error','-threads','1','-i',file,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-']);
}
const sourceDir=process.argv[2];
try{
  if(!sourceDir||process.argv.length!==3)throw Error('Usage: node tools/asset-library/prepare-pilot.mjs <intake-directory-outside-repo>');
  const dir=await realpath(resolve(sourceDir)), repo=await realpath(fileURLToPath(new URL('../../',import.meta.url)));
  const rel=relative(repo,dir);if(!rel||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)))throw Error('Input must be outside checkout');
  const input=JSON.parse(await readFile(join(dir,'receipt.json'),'utf8'));
  if(input.provider!=='Poly Haven'||!Object.hasOwn(pilots,input.id)||input.license!=='CC0-1.0'||input.resolution!=='1k'||input.files?.length!==3)throw Error('Invalid pilot receipt');
  const version=run('ffmpeg',['-version']).toString().split('\n')[0];
  const out=join(dir,'prepared');await mkdir(out); // exclusive; never overwrite prior derivatives
  try{
    const files=[];let dims;
    for(const role of ['baseColor','normal','roughness']){
      const matches=input.files.filter(x=>x.role===role);
      if(matches.length!==1)throw Error('Missing/duplicate '+role);
      const f=matches[0];
      if(!['jpg','png'].includes(f.ext)||f.name!==role+'.'+f.ext)throw Error('Unexpected input name');
      const src=join(dir,f.name);if(await realpath(src)!==src)throw Error('Symlink input rejected');
      const bytes=await readFile(src);if(bytes.length!==f.size||hash(bytes)!==f.sha256)throw Error('Intake hash mismatch');
      const probe=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','json',src]).toString()).streams[0];
      const {width,height}=probe;if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||Math.max(width,height)>1024)throw Error('Unexpected 1k dimensions');
      const size=width+'x'+height;if(dims&&dims!==size)throw Error('Map dimensions do not match');dims=size;
      const raw=decode(src);if(raw.length!==width*height*3)throw Error('Unexpected decoded size');
      const name=role+'.webp',dest=join(out,name),lossless=role!=='baseColor';
      run('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',size,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-compression_level','6',...(lossless?['-pix_fmt','bgra','-lossless','1']:['-pix_fmt','yuv420p','-quality','86']),dest],raw);
      const decoded=decode(dest);if(decoded.length!==raw.length)throw Error('Output dimensions mismatch');
      if(lossless&&!raw.equals(decoded))throw Error(role+' data pixels changed');
      let squared=0;for(let i=0;i<raw.length;i++)squared+=(raw[i]-decoded[i])**2;
      const psnr=squared===0?null:Math.round(10*Math.log10(255**2/(squared/raw.length))*100)/100;
      const result=await readFile(dest);
      files.push({role,name,width,height,bytes:result.length,sha256:hash(result),sourceBytes:f.size,sourceSha256:f.sha256,lossless,decodedIdentical:raw.equals(decoded),psnrDb:psnr,colorSpace:role==='baseColor'?'sRGB':'linear-data'});
    }
    const receipt={source:input.source,id:input.id,title:input.title,authors:input.authors,widthM:input.widthM,license:input.license,licenseUrl:input.licenseUrl,tool:version,sourceAcquiredAt:input.acquiredAt,files,rights:'pending',visual:'unreviewed',release:'blocked'};
    await writeFile(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify(receipt,null,2));
  }catch(e){await rm(out,{recursive:true,force:true});throw e;}
}catch(e){console.error(e.message);process.exitCode=1;}
