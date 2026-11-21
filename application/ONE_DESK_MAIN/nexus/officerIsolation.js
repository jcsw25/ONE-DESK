'use strict';
// Stage 6 strict-mode identity guard. This is defense in depth, NOT a substitute
// for Windows ACL audits. The Windows scheduled-task runner must additionally
// execute scripts/Test-Hale-Isolation.ps1 and fail closed before starting Node.
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const SID=/^S-1-\d+(?:-\d+)+$/i;
function beneath(candidate,root){
 const a=path.win32.normalize(String(candidate||'')).replace(/[\\/]+$/,'').toLowerCase();
 const b=path.win32.normalize(String(root||'')).replace(/[\\/]+$/,'').toLowerCase();
 return Boolean(a&&b&&(a===b||a.startsWith(b+'\\')));
}
function currentWindowsSid(){
 const output=execFileSync('whoami.exe',['/user','/fo','csv','/nh'],{encoding:'utf8',timeout:5000,windowsHide:true});
 const sid=output.match(/S-1-\d+(?:-\d+)+/i)?.[0];
 if(!sid)throw Error('Hale could not establish his Windows security identifier (SID)');
 return sid;
}
function assessIsolation({env=process.env,platform=process.platform,privateDirectory,ledgerPath,projectDirectory,sidProvider=currentWindowsSid}={}){
 if(env.LUNA_OFFICER_STRICT_MODE!=='1')return {label:'separate_process_only_windows_acl_not_verified',checks:'not_run'};
 if(platform!=='win32')throw Error('Strict Officer isolation is Windows-only and must fail closed elsewhere');
 const expected=env.LUNA_OFFICER_EXPECTED_SID, research=env.LUNA_RESEARCH_SID;
 if(!SID.test(expected||'')||!SID.test(research||'')||expected.toLowerCase()===research.toLowerCase())throw Error('Strict isolation requires distinct valid research and Officer Windows SIDs');
 const current=sidProvider();
 if(!SID.test(current)||current.toLowerCase()!==expected.toLowerCase())throw Error('Officer process is not running as the configured restricted Windows account');
 if(env.LUNA_OFFICER_ACL_PREFLIGHT!=='PASSED')throw Error('Officer private-storage ACL preflight not completed; refusing to start');
 if(!env.ProgramData||!beneath(privateDirectory,path.win32.join(env.ProgramData,'LunaDesk','OfficerPrivate')))throw Error('Strict Officer storage must be under protected ProgramData\\LunaDesk\\OfficerPrivate');
 if(beneath(privateDirectory,projectDirectory)||beneath(privateDirectory,path.win32.dirname(ledgerPath)))throw Error('Officer private storage must not be inside the research project or ledger tree');
 return {label:'distinct_windows_sid_with_local_acl_preflight',checks:'windows_identity_and_acl_preflight_passed_not_full_security_certification'};
}
module.exports={assessIsolation,beneath,currentWindowsSid};
