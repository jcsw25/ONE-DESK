'use strict';
// node research/run-forecast.js --fixture OR path/to/UTC-daily.csv
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {parseCsv,analyze,deterministicFixture}=require('../nexus/institution/strategyLab');
try{
 const input=process.argv[2];
 if(!input){console.error('Usage: node research/run-forecast.js --fixture | <daily_csv_file>');process.exit(2);}
 let rows,label,digest,synthetic=false;
 if(input==='--fixture'){
  rows=deterministicFixture();label='SYNTHETIC_DEMONSTRATION_ONLY';synthetic=true;
  digest=crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
 }else{
  const raw=fs.readFileSync(path.resolve(input));
  rows=parseCsv(raw.toString('utf8'));label='user_supplied_csv_unattested';
  digest=crypto.createHash('sha256').update(raw).digest('hex');
 }
 const output=analyze(rows,{sourceLabel:label,sourceSha256:digest,synthetic});
 const dir=path.resolve(__dirname,'..','nexus','data','experiments');fs.mkdirSync(dir,{recursive:true});
 const tag=synthetic?'synthetic':'user_data';
 const file=path.join(dir,'forecast_'+tag+'_'+digest.slice(0,12)+'.json');
 fs.writeFileSync(file,JSON.stringify(output,null,2)+'\n',{mode:0o600});
 console.log(JSON.stringify({result:output.verdict,observations:output.observations,holdout:output.holdoutCount,
  qlikeImprovement:output.metrics.meanQLIKEImprovement,lowerBound:output.metrics.improvementLower5,
  output:file,synthetic,realMoneyTrading:'OFF'},null,2));
}catch(e){console.error('RESEARCH LAB FAILED:',e.code||e.message);process.exitCode=1;}
