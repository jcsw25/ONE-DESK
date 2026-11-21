'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-memory-live-'));
 const old=[{id:'old',role:'user',at:1,content:'My research project codename is Copper Lantern. Please remember it.'},...Array.from({length:30},(_,i)=>({id:'f'+i,role:i%2?'user':'assistant',at:i+2,content:'We are discussing historical daily candle coverage and missing observations. '.repeat(15)}))];
 fs.writeFileSync(path.join(directory,'Bobby.json'),JSON.stringify(old));
 const chat=require('../privateChat').create({directory});let answer='',deltas=0;
 await chat.send('Bobby','What was my research project codename?',e=>{if(e.type==='delta'){answer+=e.text;deltas++;}});
 assert.match(answer,/Copper Lantern/i);assert.ok(deltas>1);
 const reopened=require('../privateChat').create({directory});assert.equal(reopened.history('Bobby').length,old.length+2);assert.equal(reopened.history('Maya').length,0);
 console.log(JSON.stringify({answer,deltas,savedAfterReopen:reopened.history('Bobby').length,otherAgentMessages:0}));
})().catch(e=>{console.error(e);process.exitCode=1;});
