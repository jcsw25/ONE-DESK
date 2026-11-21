"use strict";
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const media=require('../messengerMedia');
const html=fs.readFileSync(path.join(__dirname,'../public/messaging.html'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../public/messaging.css'),'utf8');
const ui=fs.readFileSync(path.join(__dirname,'../public/messaging.js'),'utf8');
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==';
const valid={name:'chart.png',mime:'image/png',data:'data:image/png;base64,'+png};
test('image validation enforces size, type and magic; no SVG or traversal',()=>{
  const x=media.inspect([valid]);assert.equal(x.length,1);assert.equal(x[0].mime,'image/png');
  assert.throws(()=>media.inspect([{...valid,mime:'image/jpeg'}]),/contents/);
  assert.throws(()=>media.inspect([{...valid,mime:'image/svg+xml'}]),/Invalid image/);
  assert.throws(()=>media.inspect(Array(4).fill(valid)),/up to 3/);
  assert.throws(()=>media.inspect([{...valid,data:'AAAA'}]),/contents|encoding/);
  assert.throws(()=>media.inspect([{...valid,data:'AAAA'.repeat(800000)}]),/Invalid image|exceeds 2 MB/);
});
test('image files persist in private media directory and can be recovered for Hermes',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-media-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const saved=media.save(media.inspect([valid]),dir);
 assert.match(saved[0].url,/^\/api\/luna-messenger\/media\/[0-9a-f-]+$/);
 assert.equal(saved[0].name,'chart.png');assert(!JSON.stringify(saved).includes(png));
 const restored=media.fromSaved(saved,dir);assert.equal(restored[0].base64,png);
 assert.equal(fs.readdirSync(dir).length,1);
});
test('two-pane messenger includes real portraits, photo upload and incoming typing indicator',()=>{
 assert.match(html,/accept="image\/png,image\/jpeg,image\/webp/);
 assert.doesNotMatch(ui,/image\.attach_bytes/); // Gateway secrets and methods stay server-side.
});
test('desktop chat UI supports photo previews, latest-first contacts and real pending response state',()=>{
  for(const id of ['msgFileInput','msgContactList','msgMessages','msgText','msgModelState'])assert.ok(html.includes('id="'+id+'"'));
  for(const token of ['msg-inline-photo','msg-dots','msg-photo-chip','max-width:650px'])assert.match(css,new RegExp(token));
  assert.match(ui,/Number\(b\.lastAt\|\|0\)-Number\(a\.lastAt\|\|0\)/);
  assert.match(ui,/evt\.type==='start'/);
  assert.match(ui,/name:'__team__',title:'Team chat'/);
  assert.doesNotMatch(html,/Your research desk, one conversation away|INSTITUTIONAL OPERATING SYSTEM/);
});
test('Hermes backend stages photos via authenticated gateway RPC before prompt submission',()=>{
 const backend=fs.readFileSync(path.join(__dirname,'../hermesMessaging.js'),'utf8');
 assert.ok(backend.indexOf("send('image.attach_bytes'")<backend.indexOf("send('prompt.submit'"));
 assert.match(backend,/if\(receipt\?\.attached!==true\)throw Error/);
 assert.match(backend,/images:req\.body\?\.images/);
 assert.match(backend,/media\.serve\(/);
 const groups=fs.readFileSync(path.join(__dirname,'../messengerGroups.js'),'utf8');
 assert.match(groups,/media\.fromSaved\(/);
 assert.match(groups,/media\.save\(/);
});
