'use strict';
// Archived compatibility prompt skeleton for the previous custom runtime.
// This is NOT an active model provider; it cannot run any network inference.
const POLICY='\nARCHIVED LEGACY COMPATIBILITY POLICY: This module does not execute model requests. Never fabricate sources, task completions, tool calls, market data or trading. Approved research runtime uses GPT via Hermes.';
function makeMessage(text){return {role:'system',content:require('../honestyRules').block()+POLICY};}
module.exports={POLICY,makeMessage,active:false};
