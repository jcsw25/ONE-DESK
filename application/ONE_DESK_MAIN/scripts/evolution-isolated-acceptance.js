'use strict';
/* Explicit, read-only-with-respect-to-production acceptance. Creates a Git worktree,
 * injects a defect in the worktree only, then fixes it with actual source writes and
 * genuine Node unit tests. No Hermes call, exchange action or application restart. */
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const evo=require('../nexus/institution/evolutionV850');
const root=path.resolve(__dirname,'..');
async function main(){
 if(!process.argv.includes('--run-isolated-demo'))throw Error('Use --run-isolated-demo to authorise controlled fixture injection in a Git worktree.');
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'od-evolution-proof-'));let svc=evo.create({root,directory,autoTimer:false});
 const original=fs.readFileSync(path.join(root,evo.DEMO_FILE),'utf8');
 const t=svc.seedControlledDefect();svc.approve(t.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});
 svc.mandate({enabled:true,approval:'AUTHORISE ISOLATED DEVELOPMENT ONLY',maxCycles:18,expiresAt:new Date(Date.now()+3600000).toISOString(),maxModelCalls:0});
 let c=0;while(c++<12){const r=svc.tick();if(r.task?.state==='DONE')break;}
 const finished=svc.detail(t.id);if(finished.state!=='DONE'||!finished.review?.verifiedCommit||finished.review.productionApplied!==false)throw Error('Autonomous fixture failed independent verification');
 const restored=fs.readFileSync(path.join(root,evo.DEMO_FILE),'utf8');if(restored!==original)throw Error('Production source changed during experiment');
 const report={release:'OD-EVOLUTION-014',label:'ISOLATED_CONTROLLED_DEVELOPMENT_PROOF_NOT_LIVE_HERMES',baseline:finished.baseCommit,defectCommit:finished.defectCommit,
   sourceFixCommit:finished.review.verifiedCommit,lessonCommit:finished.review.lessonCommit,taskId:t.id,originalProductionUnchanged:true,modelCalls:0,
   sourceFile:evo.DEMO_FILE,observedFailure:!finished.results[0].passed,verifiedPass:finished.results.at(-1).passed,attempts:finished.attempts,lessons:svc.status().lessons.length};
 const folder=path.join(root,'logs');fs.mkdirSync(folder,{recursive:true});const filepath=path.join(folder,'od-evolution-isolated-acceptance-'+Date.now()+'.json');fs.writeFileSync(filepath,JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));console.log('Report written to',filepath);
 svc.rollback(t.id);svc.stop();
}
main().catch(e=>{console.error('EVOLUTION_ACCEPTANCE_FAILED',e.stack||e.message);process.exitCode=1;});
