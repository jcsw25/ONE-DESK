'use strict';
// Run only from the pinned GD02 container worker. Skipped by the normal host suite.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
test('GD02 actual constrained Linux-container boundary (only in sandbox)',{skip:process.env.GD02_SANDBOX_SECURITY_SELF_TEST!=='1'},()=>{
 assert.equal(process.platform,'linux');
 assert.equal(process.getuid(),65534,'worker must run as a nonroot UID');
 assert.equal(fs.existsSync('/var/run/docker.sock'),false,'no Docker socket mount');
 assert.equal(fs.existsSync('/work/nexus/data'),false,'no private runtime journals');
 assert.equal(fs.existsSync('/work/.owner'),false,'no owner token');
 assert.equal(fs.existsSync('/work/.git'),false,'no Git metadata or host checkout');
 assert.ok(Object.values(os.networkInterfaces()).flat().every(i=>!i||i.internal),'no non-loopback interfaces');
 assert.throws(()=>fs.writeFileSync('/work/nexus/public/gd02-unauthorized-write','X'),/EACCES|EROFS|EPERM/);
 assert.throws(()=>fs.writeFileSync('/gd02-forbidden-root-write','X'),/EACCES|EROFS|EPERM/);
 assert.ok(!Object.keys(process.env).some(k=>/TOKEN|SECRET|PASSWORD|CREDENTIAL|API_KEY/i.test(k)),'no parent secrets');
 const t=path.join(os.tmpdir(),'gd02-probe-'+process.pid);fs.writeFileSync(t,'allowed temp only');fs.unlinkSync(t);
});
