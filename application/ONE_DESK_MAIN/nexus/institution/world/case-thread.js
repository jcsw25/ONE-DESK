'use strict';
// Case threads share the messenger turn model (author, message, receipt). Their audience is the
// authenticated Owner and named collaborators. They are deliberately absent from public groups.
function caseThread(db,clock){
 db.exec('CREATE TABLE IF NOT EXISTS gd112_messages(seq INTEGER PRIMARY KEY, thread TEXT NOT NULL, author TEXT NOT NULL, at INTEGER NOT NULL, body TEXT, receipt TEXT, kind TEXT NOT NULL, event TEXT UNIQUE NOT NULL); CREATE INDEX IF NOT EXISTS gd112_message_thread ON gd112_messages(thread,seq)');
 const insert=db.prepare('INSERT OR IGNORE INTO gd112_messages(thread,author,at,body,receipt,kind,event) VALUES (?,?,?,?,?,?,?)');
 function post(thread,author,body,kind,event,receipt=null){return insert.run(thread,author,clock(),body,receipt,kind,event).changes>0;}
 function list(thread,receipts=new Map()){return db.prepare('SELECT seq,author,at,body,receipt,kind,event FROM gd112_messages WHERE thread=? ORDER BY seq').all(thread).map(({body,...m})=>({...m,text:body??receipts.get(m.receipt)?.text??''}));}
 return {post,list};
}
module.exports={caseThread};
