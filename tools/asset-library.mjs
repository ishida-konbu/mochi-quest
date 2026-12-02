import { catalogue,search } from './asset-library/catalog.mjs';
const opts={};let inspect=false,stats=false;
try{
  for(let i=2;i<process.argv.length;i++){
    const key=process.argv[i];
    if(key==='--inspect'){inspect=true;continue;}
    if(key==='--stats'){stats=true;continue;}
    if(!['--id','--category','--region','--part','--query','--limit'].includes(key)||!process.argv[i+1]||process.argv[i+1].startsWith('--'))throw Error('Invalid argument: '+key);
    const v=process.argv[++i];opts[key.slice(2)]=key==='--limit'?Number(v):v;
  }
  const rows=catalogue();
  if(stats){
    const kinds={};for(const row of rows)kinds[row.kind]=(kinds[row.kind]??0)+1;
    console.log(JSON.stringify({total:rows.length,kinds,scope:'regional catalogue, shared carpentry finishes and representative factory families; not whole-world coverage'}));
  }else if(inspect){
    if(!opts.id)throw Error('--inspect requires an exact --id');
    const [row]=search(rows,opts);if(!row)throw Error('Unknown ID');
    const {createSample,inspectSample}=await import('./asset-library/geometry.mjs');
    const mesh=createSample(row);try{console.log(JSON.stringify({...row,measurement:inspectSample(mesh)}));}finally{mesh.geometry.dispose();}
  }else for(const row of search(rows,opts))console.log(JSON.stringify(row));
}catch(e){console.error(e.message);process.exitCode=1;}
