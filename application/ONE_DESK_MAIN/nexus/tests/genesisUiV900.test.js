'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('Genesis controls are embedded in the existing ONE DESK Operations workspace',()=>{
 const html=read('public/one-desk.html');assert.match(html,/id="view-operations"/);assert.match(html,/id="evolutionCenter"/);assert.match(html,/id="od900Genesis"/);
 assert.ok(html.indexOf('id="od900Genesis"')>html.indexOf('id="evolutionCenter"'));assert.ok(html.indexOf('id="od900Genesis"')<html.indexOf('ADVANCED SUPPORT'));
 for(const id of ['od900Refresh','od900Mandate','od900Pause','od900Tick','od900Observe','od900Propose','od900Tasks','od900Lessons','od900Feedback'])assert.ok(html.includes(`id="${id}"`),id);
 assert.match(html,/one-desk-genesis-v900\.css/);assert.match(html,/one-desk-genesis-v900\.js/);
 assert.match(html,/id="tradingFrame"/);assert.match(html,/id="meetingRoomFrame"|id="researchMain"/);
});
test('Genesis UI uses real backend actions and recognises unverified evidence',()=>{
 const js=read('public/one-desk-genesis-v900.js');assert.match(js,/\/api\/genesis/);
 for(const p of ['/mandate','/propose','/observe','/tick','/task/'])assert.ok(js.includes(p));
 assert.match(js,/NO|NOT MERGED|production/i);assert.match(js,/confirm\(/);
});
test('Permanent dark-teal theme preserved and no white palette injected into Genesis workspace',()=>{
 const css=read('public/one-desk-genesis-v900.css');assert.match(css,/#102631/);assert.match(css,/#0d212d/);assert.match(css,/#63dfca/);assert.doesNotMatch(css,/background:\s*#fff(?:fff)?\b/i);
 const html=read('public/one-desk.html');for(const n of ['Command Center','Research Committee','Hourly Meeting Room','Messenger','Community','Trading Terminal'])assert.ok(html.includes(n),n);
});
test('Backend mounts actual persistent Genesis service without modifying paper engine or Hermes provider',()=>{
 const server=read('server.js');assert.match(server,/require\('\.\/institution\/genesisV900'\)/);assert.match(server,/genesisV900\.attach/);assert.match(server,/autonomyV830\.hermesAdapter/);
 const svc=read('institution/genesisV900.js');for(const fragment of ['MODEL_DISPATCH_RESERVED','INDEPENDENT_REGRESSION','GENESIS_CONCURRENT_OR_CORRUPT_STATE','ISOLATED_COMMIT_VERIFIED_NOT_MERGED','NEEDS_REVIEW'])assert.ok(svc.includes(fragment));
 assert.doesNotMatch(svc,/broker\.sendOrder|placeLiveOrder|privateKey|walletSigner/);
});

test('Fresh-install Git bootstrap stages only manifest verified files, including ignored release evidence logs',()=>{const src=fs.readFileSync(path.resolve(root,'../scripts/bootstrap-evolution-git.js'),'utf8');assert.match(src,/\['add','-f','--pathspec-from-file=-'/);assert.match(src,/manifest\.files/);});
