'use strict';
/** Read-only localhost smoke. No Hermes generation, no broker request, no paper trades. */
const origin='http://127.0.0.1:3020';
async function get(path,json=true){const r=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(path+' HTTP '+r.status);
 const data=json?await r.json():await r.text();if(json&&data.error)throw Error(path+': '+data.error);return data;}
(async()=>{
 const [shell,s,modeA,modeB,supervisor]=await Promise.all([get('/one-desk.html',false),get('/api/v800/snapshot'),get('/api/terminal-v691/status'),get('/api/derivatives-v704/status'),get('/api/portfolio-supervision-v709/state')]);
 if(!shell.includes('Command Center')||!shell.includes('System &amp; Operations'))throw Error('V800_APP_SHELL_UNAVAILABLE');
 if(!['8.0.0','8.0.1'].includes(s.release)||s.accounts?.length!==2||s.combinedPortfolio!==null||s.realMoneyExecution!=='DISABLED')throw Error('V800_ACCOUNT_CONTRACT_INVALID');
 if(!Array.isArray(s.checks)||!Array.isArray(s.research.meetings)||!Array.isArray(s.workflows))throw Error('V800_READ_MODEL_INVALID');
 if(modeA.exchangeExecution!=='DISABLED'||modeB.exchangeOrders!=='DISABLED'||supervisor.noBrokerExecution!==true)throw Error('V800_REAL_BROKER_DISABLING_UNVERIFIED');
 if(s.accounts[0].status==='READY'&&s.accounts[0].balanceUsd!==modeA.paper.balanceUsd)throw Error('V800_MODE_A_BALANCE_MISMATCH');
 if(s.accounts[1].status==='READY'&&s.accounts[1].balanceUsd!==modeB.paper.balanceUsd)throw Error('V800_MODE_B_BALANCE_MISMATCH');
 console.log('PASS: actual localhost serves consolidated ONE DESK shell and read-only institutional source contract.');
 console.log('PASS: Mode A and Mode B reported independently without summed portfolio.');
 console.log('PASS: original trading and supervision services report real-money execution disabled.');
 console.log('Mode A:',JSON.stringify({balanceUsd:s.accounts[0].balanceUsd,positions:s.accounts[0].positions?.length,status:s.accounts[0].status}));
 console.log('Mode B:',JSON.stringify({balanceUsd:s.accounts[1].balanceUsd,positions:s.accounts[1].positions?.length,status:s.accounts[1].status}));
 console.log('Readiness:',s.checks.map(x=>`${x.name}=${x.status}`).join('; '));
 console.log('PENDING: actual Windows/browser click-path and responsive layout verification, authenticated 32-call Hermes research, genuine market-provider proof, Owner-authorised paper transaction, restart/migration acceptance.');
})().catch(e=>{console.error('ONE DESK WINDOWS READ-ONLY ACCEPTANCE FAILED: '+e.message);process.exitCode=1;});
