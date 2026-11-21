'use strict';
// Single front-end state contract: configuration is not connection, and
// connection is not a verified paid agent completion.
(function(root){
 function evaluate(health,connection,httpOk=true){
  const configured=health?.configured===true || health?.enabled===true;
  const connected=configured && httpOk===true && connection?.state==='reachable' && connection?.sessionCreateAdvertised!==false;
  return {configured,connected};
 }
 const api=Object.freeze({evaluate});
 if(typeof module==='object' && module.exports)module.exports=api;
 else root.LunaHermesReadiness=api;
})(globalThis);
