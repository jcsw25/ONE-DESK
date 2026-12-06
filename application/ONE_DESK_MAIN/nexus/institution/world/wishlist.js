'use strict';
const path = require('node:path');
const {randomUUID, createHash} = require('node:crypto');
const {seats, requireValue} = require('./store');
const {eligible} = require('../../messengerGroups');
const canonicalName = seat => ({chairman:'Chairman',dimon:'Dimon',victor:'Victor',eva:'Eva'}[seat.id] || seat.name);
const authors = seats.filter(seat => seat.id !== 'hale' && eligible.has(canonicalName(seat)));

function initialize(store) {
  store.db.exec('CREATE TABLE IF NOT EXISTS world_wishes (id TEXT PRIMARY KEY, visitor TEXT, request TEXT, actor TEXT NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL, title TEXT, detail TEXT, provider TEXT, receipt TEXT, error TEXT, UNIQUE(visitor,request))');
}

function publish(store, {id, actor, title, detail, provider, receipt}) {
  requireValue(title && detail && receipt && provider, 'The agent did not return a complete suggestion.');
  const inserted = store.run("UPDATE world_wishes SET state='posted',title=?,detail=?,provider=?,receipt=?,error=NULL WHERE id=? AND actor=? AND state='asking'", title, detail, provider, receipt, id, actor);
  if (inserted.changes) store.event(actor, 'wishlist-posted', {id, title, provider, receipt});
}

function publishInitiative(store, request, suggestion) {
  const title = String(suggestion.title || '').trim(), detail = String(suggestion.detail || suggestion.reason || '').trim();
  requireValue(title.length >= 3 && title.length <= 120 && detail.length >= 8 && detail.length <= 1800, 'The proposed wish needs a short title and a reason.');
  store.run("INSERT INTO world_wishes(id,actor,state,at) VALUES(?,?,'asking',?)",request.id,request.actor,store.now());
  publish(store, {id:request.id,actor:request.actor,title,detail,provider:request.model,receipt:request.id});
}

function createWishlist(store, {converse = require('../../hermesMessaging').converse, directory} = {}) {
  initialize(store);
  store.run("UPDATE world_wishes SET state='interrupted', error='The application stopped before the agent finished.' WHERE state='asking'");
  function list(visitor) {
    const items = store.all("SELECT id,actor,state,at,title,detail,provider,receipt,error FROM world_wishes WHERE state='posted' OR visitor=? ORDER BY at DESC,rowid DESC LIMIT 100", visitor);
    return {items, authors:authors.map(a=>({id:a.id,name:a.name}))};
  }
  async function respond(id, actor) {
    try {
      let result;
      const prompt = 'At the shared ONE DESK HQ Ideas Studio billboard, write one improvement you personally want for this walkable workplace. Speak from your own role. Your response will be posted publicly to the institution. First line: short title. Next: one or two sentences on who it would help and why. If you have no suggestion, reply only PASS. Do not mention private conversations, claim to have implemented it or invent company activity.';
      await converse(canonicalName(actor), prompt, [], evt => {
        if(evt.type==='done' && evt.message?.status==='complete') result=evt.message;
      }, {storageDirectory:path.join(directory,'wishlist-sessions'),safeResearchOnly:true});
      const raw = String(result?.content || '').trim();
      requireValue(raw.length > 0, 'The model supplied no completed reply.');
      if (/^PASS[.!]?$/i.test(raw)) {
        store.run("UPDATE world_wishes SET state='declined' WHERE id=?",id); return;
      }
      const lines = raw.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
      const parsed = lines.length>1 ? lines : raw.split(/(?<=[.!?])\s+(?=\S)/);
      const title = (parsed.length>1 ? parsed[0] : actor.name+'’s suggestion').replace(/^#+\s*|\*\*/g,'').slice(0,120);
      const detail = (parsed.length>1 ? parsed.slice(1).join('\n') : raw).slice(0,1800);
      const receipt=result.id || createHash('sha256').update(raw).digest('hex');
      store.tx(()=>publish(store,{id,actor:actor.id,title,detail,provider:'Hermes',receipt}));
    } catch (err) {
      store.run("UPDATE world_wishes SET state='failed',error=? WHERE id=? AND state='asking'",String(err.message||err).slice(0,320),id);
    }
  }
  function ask(visitor, body) {
    const actor=authors.find(a=>a.id===body.actor);
    requireValue(actor && store.player(visitor).created, 'Choose an available colleague after entering the world.');
    requireValue(body.approval==='ASK ONE PUBLIC WORLD WISH' && /^[\w-]{10,80}$/.test(body.request||''),'Confirm one agent request for this public board.');
    const existing=store.one('SELECT id,actor FROM world_wishes WHERE visitor=? AND request=?',visitor,body.request);
    if(existing){requireValue(existing.actor===actor.id,'This request was already used for a different colleague.');return {id:existing.id};}
    const id=randomUUID();
    store.tx(()=>{
      requireValue(!store.one("SELECT id FROM world_wishes WHERE state='asking' AND (actor=? OR visitor=?)",actor.id,visitor),'A wishlist request is already waiting for a reply.');
      store.run("INSERT INTO world_wishes(id,visitor,request,actor,state,at) VALUES(?,?,?,?,'asking',?)",id,visitor,body.request,actor.id,store.now());
    });
    void respond(id,actor);
    return {id};
  }
  return {list,ask};
}
module.exports = {createWishlist,initialize,publishInitiative};

