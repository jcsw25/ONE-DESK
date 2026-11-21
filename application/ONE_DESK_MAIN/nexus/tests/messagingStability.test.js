'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..'),pub=path.join(root,'public');
const html=fs.readFileSync(path.join(pub,'messaging.html'),'utf8'),css=fs.readFileSync(path.join(pub,'messaging.css'),'utf8'),js=fs.readFileSync(path.join(pub,'messaging.js'),'utf8');
test('messenger uses two-pane independently scrolling inbox and conversation',()=>{
 for(const id of ['msgContactList','msgChatName','msgMessages','msgForm','msgText','msgSend','msgSync','msgSearch'])assert.ok(html.includes(`id="${id}"`),id);
 assert.match(css,/\.msg-workspace\{grid-template-columns/);
 assert.match(css,/\.msg-contact-list\{flex:1 1 0;min-height:0;overflow-y:scroll/);
 assert.match(css,/\.msg-messages\{flex:1 1 0;min-height:0;overflow-y:auto/);
 assert.match(css,/@media\(max-width:650px\)/);
});
test('most recent activity sorts contacts and never invents a model response',()=>{
 assert.match(js,/Number\(b\.lastAt\|\|0\)-Number\(a\.lastAt\|\|0\)/);
 assert.match(js,/role===\'user\'\|\|author===\'Human\'/);
 assert.match(js,/Hermes did not complete a reply/);
 assert.match(js,/Send this to \x24\{count\} individual Hermes/);
 assert.match(js,/unseen\.add\(next\.name\)/);
});
test('proactive check-ins are opt in, bounded, and excluded from public Hale access',()=>{
 const backend=fs.readFileSync(path.join(root,'hermesMessaging.js'),'utf8');
 assert.match(html,/id="msgCheckinDialog"/);
 assert.match(backend,/function createCheckins/);
 assert.match(backend,/enabled:false/);
 assert.match(backend,/body\.maxDaily>4/);
 assert.match(backend,/body\.intervalHours<2/);
 assert.match(backend,/chatAvailable!==false/);
});
test('release keeps historical archive and revs client assets',()=>{
 assert.match(html,/messaging-legacy\.html/);
 assert.match(html,/messaging\.css\?v=42/);
 assert.match(html,/messaging\.js\?v=57/);
 assert.match(html,/hermes-readiness-v57\.js\?v=57/);
 assert.ok(fs.existsSync(path.join(root,'..','start.bat')));
});
