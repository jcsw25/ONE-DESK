'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const wizard=fs.readFileSync(path.join(root,'scripts/configure-hermes-attach.ps1'),'utf8');
const runner=fs.readFileSync(path.join(root,'START_LUNADESK_HERMES.bat'),'utf8');
const cli=require('../hermesGatewayProbe');
test('v5.6 wizard prioritizes authenticated Hermes CLI on PATH',()=>{
 assert.match(wizard,/Get-Command hermes -CommandType Application/);
 assert.match(wizard,/args=@\('gateway','attach','--json'\)/);
 assert.ok(wizard.indexOf('Get-Command hermes')<wizard.indexOf('Get-CimInstance Win32_Process'));
 assert.match(wizard,/Type YES after verifying the executable origin/);
});
test('v5.6 wizard avoids stderr terminating-errors and ticket disk writes',()=>{
 assert.match(wizard,/System\.Diagnostics\.ProcessStartInfo/);
 assert.match(wizard,/RedirectStandardError = \$true/);
 assert.match(wizard,/RedirectStandardOutput = \$true/);
 assert.match(wizard,/StandardOutput\.ReadToEndAsync/);
 assert.match(wizard,/StandardError\.ReadToEndAsync/);
 assert.match(wizard,/WaitForExit\(20000\)/);
 assert.match(wizard,/\$process\.ExitCode -ne 0/);
 assert.match(wizard,/\$endpoint\.AbsolutePath -ne '\/api\/ws'/);
 assert.match(wizard,/hermes-gateway-ticket/);
 assert.doesNotMatch(wizard,/args=@\([^)]*'--start'/);
 assert.match(wizard,/\$cfg = @\{format='luna-hermes-attach-config-v1';exe=\$exe;args=\$argsList\}/);
});
test('runtime config rejects dangerous attach commands and launcher enables gateway checks',()=>{
 assert.deepEqual(cli.attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--json'])}),['gateway','attach','--json']);
 assert.throws(()=>cli.attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','ensure','--json'])}));
 assert.match(runner,/set LUNA_HERMES_PROBE=1/);
 assert.match(runner,/set MOCK=0/);
});
