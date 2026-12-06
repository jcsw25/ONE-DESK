'use strict';
(()=>{
 const endpoint='/api/governance/gd8/session';
 let unlocked=false;
 function render(value){unlocked=value;for(const input of document.querySelectorAll('#paperOwner,[name=credential]')){input.closest('label').hidden=value;input.required=!value;if(value)input.value='';}
 document.querySelector('#gd8Access').textContent=value?'Owner access remembered in this browser.':'Enter your Owner token once to unlock meeting and paper-order controls.';
 document.querySelector('#gd8Remember').hidden=value;document.querySelector('#gd8Lock').hidden=!value;}
 async function authorize(input){
  if(unlocked)return;
  const token=input.value.trim();if(!token){input.focus();throw Error('Enter the Local Owner token to continue.');}
  const res=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token}});
  if(!res.ok)throw Error(res.status===401?'Owner token was not accepted. Use the token from this installation.':'Unable to unlock Owner access.');
  render(true);
 }
 window.meetingAccessGD8={authorize,expired:()=>render(false)};
 document.querySelector('#gd8Remember').onclick=async()=>{try{await authorize(document.querySelector('#paperOwner'));}catch(e){document.querySelector('#gd8Access').textContent=e.message;}};
 document.querySelector('#gd8Lock').onclick=async()=>{try{const r=await fetch(endpoint,{method:'DELETE'});if(!r.ok)throw Error();render(false);}catch{document.querySelector('#gd8Access').textContent='Could not lock this browser. Retry.';}};
 fetch(endpoint,{cache:'no-store'}).then(r=>r.ok?r.json():{}).then(x=>render(!!x.unlocked)).catch(()=>render(false));
})();
