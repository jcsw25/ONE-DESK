'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {assessIsolation,beneath}=require('../officerIsolation');
const common={
 platform:'win32',
 privateDirectory:'C:\\ProgramData\\LunaDesk\\OfficerPrivate',
 ledgerPath:'C:\\LunaDesk\\nexus\\data\\governance\\ledger.sqlite',
 projectDirectory:'C:\\LunaDesk',
 sidProvider:()=> 'S-1-5-21-20-20-20-2000',
 env:{ProgramData:'C:\\ProgramData',LUNA_OFFICER_STRICT_MODE:'1',LUNA_OFFICER_ACL_PREFLIGHT:'PASSED',LUNA_OFFICER_EXPECTED_SID:'S-1-5-21-20-20-20-2000',LUNA_RESEARCH_SID:'S-1-5-21-20-20-20-1000'}
};
test('Non-strict Hale is truthfully labelled process-only',()=>{
 const state=assessIsolation({env:{},platform:'win32'});
 assert.match(state.label,/process_only/);assert.equal(state.checks,'not_run');
});
test('Strict mode requires separate Windows account identity and trusted preflight',()=>{
 const success=assessIsolation(common);
 assert.equal(success.label,'distinct_windows_sid_with_local_acl_preflight');
 const run=(patch)=>assessIsolation({...common,...patch,env:{...common.env,...patch.env}});
 assert.throws(()=>run({platform:'linux'}),/Windows-only/);
 assert.throws(()=>run({sidProvider:()=>common.env.LUNA_RESEARCH_SID}),/not running as/);
 assert.throws(()=>run({env:{LUNA_OFFICER_EXPECTED_SID:common.env.LUNA_RESEARCH_SID}}),/distinct/);
 assert.throws(()=>run({env:{LUNA_OFFICER_ACL_PREFLIGHT:'NO'}}),/ACL preflight/);
 assert.throws(()=>run({privateDirectory:'C:\\LunaDesk\\.luna-officer'}),/ProgramData/);
 assert.throws(()=>run({projectDirectory:'C:\\ProgramData\\LunaDesk'}),/inside the research project/);
});
test('Windows-path containment uses segment boundaries, not common string prefixes',()=>{
 assert.equal(beneath('C:\\ProgramData\\LunaDesk\\OfficerPrivate\\credentials.json','C:\\ProgramData\\LunaDesk'),true);
 assert.equal(beneath('C:\\ProgramData\\LunaDeskX','C:\\ProgramData\\LunaDesk'),false);
});
