'use strict';
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {diagnose}=require('../nexus/officerStationGD10');
(async()=>{
 const s=await diagnose();if(s.state!=='ready')throw Error(s.message);
 const dir=process.env.LUNA_OFFICER_DATA_DIR||path.join(__dirname,'../.luna-officer');
 const value=JSON.parse(fs.readFileSync(path.join(dir,'credentials.json'),'utf8')).ownerToken;
 if(!/^[0-9a-f]{64}$/.test(value))throw Error('Local Officer credentials could not be read.');
 const copied=spawnSync(path.join(process.env.SystemRoot,'System32','clip.exe'),[],{input:value,windowsHide:true,stdio:['pipe','ignore','ignore']});
 if(copied.error||copied.status!==0)throw Error('Windows could not copy the Officer token.');
 console.log('Dedicated Officer token copied. Paste it into the Officer Hale private dashboard.');
})().catch(e=>{console.error('Could not copy Officer access. '+e.message);process.exitCode=1;});
