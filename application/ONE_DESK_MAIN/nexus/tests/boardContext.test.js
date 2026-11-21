const {test}=require('node:test'),assert=require('node:assert/strict');
const {prepare,HORIZON}=require('../boardContext');
const {schema}=require('../boardPrompt');
test('horizon and primary tool evidence survive case handoff without promoting opinions to facts',()=>{
 const context=prepare({caseFile:{symbol:'BTC-USD',contributions:[{agent:'Maya',text:'An unsupported claim',tools:[{action:'price_history',result:{symbol:'BTC-USD',last:100}}]}]},conversation:[{speaker:'Elon',text:'An unsupported claim'}]});
 assert.equal(context.investmentHorizon,HORIZON);assert.equal(context.evidenceLedger.completedTools[0].result.last,100);
 assert.ok(!JSON.stringify(context.evidenceLedger).includes('An unsupported claim'));
 const finding=schema({...context,stage:'decision',finalOnly:true}).properties.finding;
 assert.deepEqual(finding.properties.direction.enum,['LONG','SHORT']);assert.ok(finding.required.includes('confidence'));
});
test('pre-vote reviews isolate each symbol while retaining every voter',async()=>{
 const current={id:'test',cases:['BTC-USD','NVDA'].map(symbol=>({id:'case-'+symbol+'-r5',symbol,evidence:{symbol,last:100,stance:'LONG WATCHLIST',observedAt:Date.now(),source:'https://example.com/'+symbol},contributions:[]}))};
 const result=await require('../boardWork').build({id:'next'},{current});
 assert.equal(result.lines.length,28);
 for(const symbol of ['BTC-USD','NVDA']){const lines=result.lines.filter(line=>line.voteSymbol===symbol);assert.equal(new Set(lines.map(line=>line.speaker)).size,14);assert.ok(lines.every(line=>line.caseId==='case-'+symbol+'-r5'));}
});
