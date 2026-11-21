'use strict';
// Owner-only local administration. Keep token in a credential file, not CLI arguments.
const fs=require('fs'),path=require('path');
(async()=>{
 const token=JSON.parse(fs.readFileSync(path.join(__dirname,'.owner/governance/credentials.json'),'utf8')).ownerToken;
 const command=process.argv[2]||'status';
 const rest=process.argv.slice(3);
 const parse=(value)=>{try{return JSON.parse(value);}catch{throw Error('Expected a JSON object argument');}};
 let route='',method='GET',body=null;
 switch(command){
  case 'status': break;
  case 'events':route='/events';break;
  case 'cases':route='/cases';break;
  case 'permission':
   if(!['true','false'].includes(rest[2]))throw Error('Usage: permission <agent> <tier 0-4> <detained true|false> <reason>');
   route='/permissions';method='POST';body={agent:rest[0],tier:Number(rest[1]),detained:rest[2]==='true',reason:rest.slice(3).join(' ')};break;
  case 'case-open':route='/cases';method='POST';body=parse(rest.join(' '));break;
  case 'case-refer':route='/cases/'+encodeURIComponent(rest[0])+'/refer';method='POST';body={};break;
  case 'case-model-response':route='/cases/'+encodeURIComponent(rest[0])+'/model-response';method='POST';body={};break;
  case 'case-warden-review':route='/cases/'+encodeURIComponent(rest[0])+'/warden-review';method='POST';body={};break;
  case 'case-response':route='/cases/'+encodeURIComponent(rest[0])+'/response';method='POST';body={response:rest.slice(1).join(' ')};break;
  case 'case-evidence':route='/cases/'+encodeURIComponent(rest[0])+'/evidence';method='POST';body=parse(rest.slice(1).join(' '));break;
  case 'case-rule':route='/cases/'+encodeURIComponent(rest[0])+'/ruling';method='POST';body=parse(rest.slice(1).join(' '));break;
  case 'case-close-observation':route='/cases/'+encodeURIComponent(rest[0])+'/close-observation';method='POST';body={};break;
  default:throw Error('Commands: status, events, cases, permission, case-open, case-refer, case-response, case-evidence, case-rule, case-close-observation');
 }
 if(route.includes('undefined'))throw Error('Missing case ID');
 const options={method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}};
 if(method==='POST')options.body=JSON.stringify(body||{});
 const response=await fetch('http://127.0.0.1:3020/api/governance'+route,options);
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Owner API HTTP '+response.status);
 console.log(JSON.stringify(result,null,2));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
