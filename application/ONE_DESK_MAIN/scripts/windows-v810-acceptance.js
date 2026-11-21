'use strict';
/** Read-only, running-backend verification. No paid model requests or financial actions. */
const base='http://127.0.0.1:3020';
async function get(url,isJson=true){const r=await fetch(base+url,{redirect:'error',signal:AbortSignal.timeout(13000)});
 if(!r.ok)throw Error(url+': HTTP '+r.status);const data=isJson?await r.json():await r.text();
 if(isJson&&data?.error)throw Error(url+': '+data.error);return data;}
(async()=>{
 const [shell,one,work,diag,a,b,sup]=await Promise.all([
  get('/one-desk.html',false),get('/api/v800/snapshot'),get('/api/v810/workflows'),get('/api/v810/diagnostics'),
  get('/api/terminal-v691/status'),get('/api/derivatives-v704/status'),get('/api/portfolio-supervision-v709/state')]);
 if(!shell.includes('Research &amp; Committee')||!shell.includes('workflowHandoff')||!shell.includes('researchWorkflowList'))throw Error('V810_RESEARCH_UI_CONTROLS_MISSING');
 if(!['8.0.1','8.1.0'].includes(one.release)||!Array.isArray(one.institutionalWorkflows)||one.accounts?.length!==2||one.combinedPortfolio!==null||one.realMoneyExecution!=='DISABLED')throw Error('V810_UNIFIED_STATE_CONTRACT_INVALID');
 if(work.release!=='8.1.0'||!Array.isArray(work.workflows)||work.realMoneyExecution!=='DISABLED'||diag.status!=='READY')throw Error('V810_WORKFLOW_JOURNAL_UNAVAILABLE');
 if(a.exchangeExecution!=='DISABLED'||b.exchangeOrders!=='DISABLED'||sup.noBrokerExecution!==true)throw Error('V810_PAPER_ONLY_GATES_MISSING');
 if(one.accounts[0].status==='READY'&&one.accounts[0].balanceUsd!==a.paper.balanceUsd)throw Error('V810_MODE_A_ACCOUNT_MISMATCH');
 if(one.accounts[1].status==='READY'&&one.accounts[1].balanceUsd!==b.paper.balanceUsd)throw Error('V810_MODE_B_ACCOUNT_MISMATCH');
 console.log('PASS actual localhost ONE DESK and v8.1 read-only workflow routes.');
 console.log('PASS both separate fictional accounts and paper-only services; no model or financial mutations made.');
 console.log('Workflow journal:',JSON.stringify({status:diag.status,count:diag.workflows,pending:diag.pending}));
 console.log('Account  A:',JSON.stringify({status:one.accounts[0].status,balance:one.accounts[0].balanceUsd}));
 console.log('Account  B:',JSON.stringify({status:one.accounts[1].status,balance:one.accounts[1].balanceUsd}));
 console.log('PENDING: genuine owner-authorised 32-call Hermes meeting, real market provider, paid Meridian/Circuit, fictional paper order, Dimon review and exit, restart and browser clicks.');
})().catch(e=>{console.error('V810 WINDOWS ACCEPTANCE FAILED:',e.message);process.exitCode=1;});
