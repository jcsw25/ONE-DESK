'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const records=await fetch('http://127.0.0.1:3020/api/pipeline/lookup?kind=rss').then(r=>r.json());
 const selected=records.filter(r=>r.status==='available'&&r.summaryInput?.length).sort((a,b)=>(b.observedAt||0)-(a.observedAt||0)).slice(0,2);assert.ok(selected.length);
 const result=await require('../pipelineBrief').generate(selected,{model:process.env.SOLAR_BRIEF_TEST_MODEL||require('../modelConfig.json').model});
 assert.ok(result.sourceIds.every(id=>selected.some(r=>r.id===id)));
 console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
