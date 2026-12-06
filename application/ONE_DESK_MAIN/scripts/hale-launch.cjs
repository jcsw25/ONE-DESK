'use strict';
const { spawn }=require('node:child_process');
const path=require('node:path');
const {setTimeout:delay}=require('node:timers/promises');
const {diagnose}=require('../nexus/officerStationGD10');
(async()=>{
 const status=await diagnose();
 if(status.state==='ready'){console.log('Officer Hale is ready at '+status.url);return;}
 if(status.state==='conflict')throw Error(status.message);
 const child=spawn(process.execPath,[path.join(__dirname,'../nexus/officerHale.js')],{cwd:path.join(__dirname,'../nexus'),windowsHide:true,detached:true,stdio:'ignore'});
 let failed=null;
 child.once('error',e=>{failed=e.message;});
 child.unref();
 for(let i=0;i<24;i++){
  await delay(300);
  const s=await diagnose();
  if(s.state==='ready'){console.log('Officer Hale is ready at '+s.url);return;}
  if(s.state==='conflict')throw Error(s.message);
  if(failed||child.exitCode!==null)break;
 }
 throw Error('Officer Hale could not start. Run node officerHale.js in the application nexus directory to see the startup error. Check Node 22.13 or later and the private Officer directory.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
