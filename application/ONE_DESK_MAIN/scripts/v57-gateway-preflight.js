'use strict';
// v5.7: read-only, non-interactive Hermes verification before the Luna Desk server starts.
// Never prints/saves the ticket, endpoint port, command output, or API credentials.
const gateway=require('../nexus/hermesGatewayProbe');
async function check({configured=gateway.hasAttachConfig,discover=gateway.discover,probe=gateway.readCapabilities}={}){
 if(!configured())return {status:'NO_LOCAL_HERMES_CLI',detail:'No trusted local Hermes executable found; app remains available in research-only mode.'};
 let result;
 try{result=await discover();}catch(error){return {status:'HERMES_ATTACH_FAILED',stage:error?.stage||'unknown'};}
 if(result.state!=='attached')return {status:'HERMES_NOT_CONFIGURED'};
 try{
  const caps=await probe(result.connection);
  if(caps.state!=='reachable'||!caps.sessionCreateAdvertised)return {status:'HERMES_CAPABILITY_UNVERIFIED'};
  return {status:'HERMES_GATEWAY_READY',detail:'Authenticated socket + runtime.describe succeeded; no AI model call was made.'};
 }catch(error){return {status:'HERMES_WEBSOCKET_UNAVAILABLE',stage:error?.stage||'unknown'};}
}
if(require.main===module){
 check().then(result=>{
  if(result.status==='HERMES_GATEWAY_READY')console.log('PASS:',result.detail);
  else{
   console.log('INFO:',result.status,result.stage||'');
   console.log('The UI will remain available and retry gateway status. No fake model replies.');
  }
 }).catch(()=>console.log('INFO: Hermes readiness check incomplete; no paid request made.'));
}
module.exports={check};
