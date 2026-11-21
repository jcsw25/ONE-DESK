'use strict';
// Read-only Owner dashboard projection. Never invent operational activity, outcomes or sources.
const roster = require('./boardProfiles');
const ACTIVE = new Set(['working', 'running', 'in_progress', 'in progress']);
const COMPLETE = new Set(['completed', 'reviewed', 'done']);
const PENDING_REVIEW = new Set(['Ready for Owner', 'Awaiting Owner decision']);
const limited = (value, max = 700) => String(value == null ? '' : value).slice(0, max);
const validTime = value => {
  const timestamp = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : null;
};
function snapshot({meeting = {}, pipeline = {}, investments = {}, governance = {}, activity = {}, now = Date.now()} = {}) {
  const ai = meeting.agents || {};
  const tasks = Array.isArray(ai.workQueue) ? ai.workQueue : [];
  const rawAgents = Array.isArray(ai.agents) ? ai.agents : [];
  const members = Array.isArray(roster) ? roster : [];
  const presences=new Map(require('./agentPresence').project({agents:ai,activity,now}).map(a=>[a.name,a]));
  const agents = members.map((member) => {
    const name = member.name;
    const live = rawAgents.find(a => a.name === name);
    const pending = tasks.filter(t => t.owner === name && !COMPLETE.has(String(t.status || '').toLowerCase()));
    const active = pending.find(t => ACTIVE.has(String(t.status || '').toLowerCase()));
    const currentTask = active || pending[0] || null;
    // Task state wins over stale descriptions or an agent's last message.
    let status = 'idle';
    if (!live) status = 'unavailable';
    else if (!ai.connected) status = 'disconnected';
    else if (['unavailable','error','fired'].includes(String(live.status || '').toLowerCase())) status = String(live.status).toLowerCase() === 'fired' ? 'disabled' : 'unavailable';
    else if (active) status = 'active';
    else if (currentTask) status = String(currentTask.status || 'queued').toLowerCase();
    else if (String(live.status || '').toLowerCase() === 'fired') status = 'disabled';
    return {
      name, role: limited(member.role || member.title || live?.role || 'Specialist', 90),
      status, taskId: currentTask ? limited(currentTask.id, 120) : null,
      currentTask: currentTask ? limited(currentTask.objective || currentTask.question || currentTask.title, 340) : null,
      blocker: currentTask?.blocker ? limited(currentTask.blocker, 300) : null,
      presence: presences.get(name),
    };
  });
  const cards = (Array.isArray(investments.cards) ? investments.cards : []).map(c => ({
    id: limited(c.id, 120), asset: limited(c.asset, 25), action: limited(c.action, 30),
    status: limited(c.status, 60), horizonDays: Number.isFinite(c.horizonDays) ? c.horizonDays : null,
    confidence: Number.isFinite(c.confidence) ? c.confidence : null,
    // Confidence is subjective; do not label it a probability.
    thesis: limited(c.thesis, 550), risks: (Array.isArray(c.risks) ? c.risks : []).slice(0, 4).map(v => limited(v, 180)),
    evidenceCount: Array.isArray(c.keyEvidence) ? c.keyEvidence.length : 0,
    evidence: (Array.isArray(c.keyEvidence) ? c.keyEvidence : []).slice(0, 4).map(e => ({
      name:limited(e.name,80), sourceId:limited(e.sourceId,90),
      observedAt:validTime(e.observedAt || e.asOf)
    })),
    supporters:(Array.isArray(c.supportingAgents)?c.supportingAgents:[]).slice(0,4).map(a=>limited(a,40)),
    dissenters:(Array.isArray(c.dissentingAgents)?c.dissentingAgents:[]).slice(0,4).map(a=>limited(a,40)),
    blockers:(Array.isArray(c.blockers)?c.blockers:[]).slice(0,3).map(a=>limited(a,160)),
    phase:limited(c.phase || '',80),
    updatedAt: validTime(c.updatedAt || c.createdAt),
  })).sort((a, b) => Number(PENDING_REVIEW.has(b.status)) - Number(PENDING_REVIEW.has(a.status)) || (b.updatedAt || 0) - (a.updatedAt || 0));
  const sources = (Array.isArray(pipeline.sourceHealth) ? pipeline.sourceHealth : []).map(s => ({
    id: limited(s.id, 90), asset: limited(s.asset, 30), status: limited(s.status, 25),
    lastSuccessAt: validTime(s.lastSuccessAt), observedAt: validTime(s.observedAt),
    lastAttemptAt: validTime(s.lastAttemptAt), evidenceId: limited(s.evidenceId, 90),
    error: s.error ? limited(s.error, 250) : null,
  }));
  const messages = (Array.isArray(meeting.current?.messages) ? meeting.current.messages : []).slice(-12).reverse().map(m => ({
    id: limited(m.id, 120), agent: limited(m.speaker || 'System', 40),
    text: limited(m.text, 300), at: validTime(m.at), topic: limited(m.topic, 100),
  }));
  const alerts = [];
  if (governance.healthy === false) alerts.push({kind:'integrity', label:'Governance ledger integrity verification failed; inspect the protected ledger before relying on recorded activity', href:'/mission-control.html#security'});
  if (!ai.connected) alerts.push({kind:'model', label:'Local AI connection unavailable', href:'/desk.html'});
  if (pipeline.lastError) alerts.push({kind:'source', label:'Pipeline: ' + limited(pipeline.lastError, 220), href:'/pipeline.html'});
  if (investments.worker?.lastError) alerts.push({kind:'research', label:'Research: ' + limited(investments.worker.lastError, 220), href:'/investments.html'});
  for (const src of sources.filter(s => !['available', 'disabled'].includes(s.status)).slice(0, 8))
    alerts.push({kind:'source', label:src.id + ' · ' + src.status, href:'/pipeline.html'});
  const health = {
    ledger: governance.healthy === true ? 'verified' : governance.healthy === false ? 'failed' : 'unknown',
    models: ai.connected === true && (!Number.isFinite(ai.checkedAt)||!ai.checkedAt||now-ai.checkedAt<=75000) ? 'connected' : 'unavailable',
    pipeline: pipeline.enabled === true ? 'enabled' : 'paused',
    sourcesAvailable: sources.filter(s => s.status === 'available').length,
    sourcesEnabled: sources.filter(s => s.status !== 'disabled').length,
  };
  const systemStatus = health.ledger === 'failed' ? 'critical' :
    (health.models !== 'connected' || health.pipeline !== 'enabled' || sources.some(s => s.status !== 'available' && s.status !== 'disabled')) ? 'degraded' :
    (health.ledger === 'verified' && sources.length) ? 'operational' : 'unknown';
  const completedToday = tasks.filter(t => COMPLETE.has(String(t.status || '').toLowerCase()) &&
    (t.completedAt || t.reviewedAt || t.finishedAt) &&
    validTime(t.completedAt || t.reviewedAt || t.finishedAt) >= new Date(now).setUTCHours(0,0,0,0)).length;
  return {
    generatedAt: now, researchOnly: true, trading: 'OFF',
    systemStatus, health, agents,
    tasks: {
      active: tasks.filter(t => ACTIVE.has(String(t.status || '').toLowerCase())).length,
      queued: tasks.filter(t => ['queued', 'pending'].includes(String(t.status || '').toLowerCase())).length,
      blocked: tasks.filter(t => String(t.status || '').toLowerCase() === 'blocked').length,
      // null means completion timestamps absent, not a misleading zero.
      completedToday: tasks.some(t => COMPLETE.has(String(t.status || '').toLowerCase()) && !(t.completedAt || t.reviewedAt || t.finishedAt)) ? null : completedToday,
      latest: tasks.slice(-8).map(t => ({id:limited(t.id,120), owner:limited(t.owner,40), title:limited(t.objective || t.question || t.title,280), status:limited(t.status,45)})),
    },
    decisions: {
      pending: cards.filter(c => PENDING_REVIEW.has(c.status)).length,
      underDebate: cards.filter(c => c.status === 'Under debate').length,
      cards: cards.slice(0, 8),
      outcomes: {
        evaluated: Number.isInteger(investments.performance?.evaluated) ? investments.performance.evaluated : null,
        pending: Number.isInteger(investments.performance?.pending) ? investments.performance.pending : null,
      },
    },
    sources, alerts, activity: messages,
    meeting: {status: limited(meeting.current?.status || 'no meeting', 55),
      topic: limited(meeting.current?.topic, 220), nextAt: validTime(meeting.nextAt)},
    // No independent Officer exists until the Stage 6 service and its authentication are implemented.
    security: {state:'direct_owner_auth_required', label:'Officer runs on separate local service; authenticate on Security tab', independentProcessVerified:false,
      chatAvailable:false, investigationsAvailable:false, lastHeartbeat:null},
  };
}
function attach(app, {meetings, pipeline, investments, governance}) {
  // Inherits authenticated, loopback-only /api/governance middleware.
  app.get('/api/governance/mission-control', (_req, res) => {
    try {
      let ledger;
      try { ledger = governance.verify(); } catch (_) { ledger = {healthy:false}; }
      res.json(snapshot({meeting:meetings.state(), pipeline:pipeline.snapshot(),
        investments:investments.snapshot(), governance:ledger,
        activity:require('./agentActivityLedger').get().snapshot()}));
    }
    catch (error) { res.status(503).json({error:'Mission Control state unavailable', detail:limited(error.message,160)}); }
  });
}
module.exports = {snapshot, attach};
