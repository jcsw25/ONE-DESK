'use strict';
/** Windows acceptance — actual running localhost application, GET only.
 * Does NOT trigger Hermes billing, market provider calls, paper orders or
 * ledger / memory writes. Owner approves additional checks separately. */
const base='http://127.0.0.1:3020';
async function get(u,asText=false){const r=await fetch(base+u,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:asText?'text/html':'application/json'}});
 if(!r.ok)throw Error(u+': HTTP '+r.status);const v=asText?await r.text():await r.json();if(v?.error)throw Error(u+': '+v.error);return v;}
(async()=>{
 const [html,overview,work,diag,connect,alpha,a,b]=await Promise.all([
  get('/one-desk.html',true),get('/api/v800/snapshot'),get('/api/v810/workflows'),get('/api/v810/diagnostics'),
  get('/api/v820/diagnostics'),get('/api/alpha-v708/overview'),get('/api/terminal-v691/status'),get('/api/derivatives-v704/status')]);
 if(!html.includes('connectWorkflowChoice')||!html.includes('connectCollaboration')||!html.includes('reconcileConnect'))throw Error('V820_INSTITUTIONAL_CONNECT_UI_MISSING');
 if(overview.connectRelease!=='8.2.0'||overview.realMoneyExecution!=='DISABLED'||overview.accounts?.length!==2||overview.combinedPortfolio!==null)throw Error('V820_PROJECTION_CONTRACT_FAILED');
 if(!Array.isArray(work.workflows)||!['8.1.0','8.2.0'].includes(work.release)||diag.status!=='READY')throw Error('V820_WORKFLOW_ARCHIVE_FAILED');
 if(connect.modelCallsByConnect!==0||connect.financialMutationsByConnect!==0||connect.noRealExchangeExecution!==true)throw Error('V820_UNEXPECTED_PAID_OR_FINANCIAL_AUTHORITY');
 if(!Array.isArray(alpha.institutionalEvidence))throw Error('V820_EXISTING_ALPHA_MEMORY_NOT_CONNECTED');
 if(a.exchangeExecution!=='DISABLED'||b.exchangeOrders!=='DISABLED')throw Error('V820_PAPER_ONLY_GATES_MISSING');
 if(overview.accounts[0].status==='READY'&&overview.accounts[0].balanceUsd!==a.paper.balanceUsd)throw Error('V820_MODE_A_BALANCE_MISMATCH');
 if(overview.accounts[1].status==='READY'&&overview.accounts[1].balanceUsd!==b.paper.balanceUsd)throw Error('V820_MODE_B_BALANCE_MISMATCH');
 // Validate at most one workflow's source-backed context and collaboration
 // without triggering a new paid meeting or a financial order.
 if(work.workflows.length){const id=encodeURIComponent(work.workflows[0].id);const [ctx,collab]=await Promise.all([
  get('/api/v820/workflows/'+id+'/context'),get('/api/v820/workflows/'+id+'/collaboration')]);
  if(ctx.workflowId!==work.workflows[0].id||collab.workflowId!==ctx.workflowId)throw Error('V820_WORKFLOW_CONTEXT_MISMATCH');
  if(ctx.noNewModelCalls!==true||ctx.noFinancialMutation!==true||ctx.noRealExchangeExecution!==true)throw Error('V820_CONTEXT_AUTHORITY_VIOLATION');
  if(!Array.isArray(collab.contributions)||!Array.isArray(ctx.requiredEvidence))throw Error('V820_COLLABORATION_CONTRACT_INVALID');
  console.log('Validated first recorded workflow:',ctx.workflowId,'completed turns:',collab.completedTurns,'no new model calls.');
 }
 console.log('PASS real localhost ONE DESK, workflow, existing alpha archive, v8.2 evidence endpoints, both distinct paper accounts.');
 console.log('CONNECT background status:',connect.status,connect.lastSuccessAt||'(not yet verified)');
 console.log('NOTE: no paid Hermes calls and no paper-trading actions executed by this script.');
 console.log('PENDING: live Hermes completions, source market data, actual browser buttons, full paper lifecycle, private history migration, Windows restart acceptance.');
})().catch(e=>{console.error('V820 WINDOWS ACCEPTANCE FAILED:',e.message);process.exitCode=1;});
