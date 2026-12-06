'use strict';
(function(root){
 const names={chairman:'Bobby',dimon:'G-Dragon',victor:'Kyle',eva:'Minnie'};
 const historical={bobby:'Chairman','g-dragon':'Dimon',kyle:'Victor',minnie:'Eva'};
 const display=value=>names[String(value).toLowerCase()]||value;
 const lookup=value=>historical[String(value).toLowerCase()]||value;
 const api={display,lookup};if(typeof module==='object'&&module.exports)module.exports=api;else root.OneDeskIdentity=api;
})(globalThis);
