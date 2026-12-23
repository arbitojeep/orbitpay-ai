const $=id=>document.getElementById(id);
let state=null,working=false;
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
function explorer(hash){const a=el('a','View on Stellar Expert ↗');a.href='https://stellar.expert/explorer/testnet/tx/'+hash;a.target='_blank';a.rel='noreferrer';return a;}
function notice(s,error=false){$('notice').textContent=s;$('notice').className='notice'+(error?' error':'');}
function render(s){
 state=s;$('spent').textContent=s.spent;$('meter').style.width=Math.min(100,Number(s.spent)/20*100)+'%';$('pending').textContent=s.intents.filter(x=>x.status==='pending').length;$('blocked').textContent=s.intents.filter(x=>x.status==='blocked').length;
 $('setup').disabled=working||!!s.vault;$('setup').textContent=s.vault?'✓ Testnet connected':'Connect testnet vault ↗';$('vault-status').textContent=s.vault?'2-of-2 ready':'Not connected';$('vault-address').textContent=s.vault?s.vault.address.slice(0,8)+'…'+s.vault.address.slice(-6):'2-of-2 signer model';
 const list=$('intents');list.replaceChildren();list.className=s.intents.length?'':'empty';if(!s.intents.length)list.textContent='No requests yet. Create one to see the policy decision.';
 for(const i of s.intents){const item=el('article',undefined,'entry'),head=el('div',undefined,'entry-head');head.append(el('b',i.amount+' XLM · '+i.vendor),el('span',i.status,'status '+i.status));item.append(head,el('p',i.agent+' — '+i.purpose),el('div','Intent commitment: '+i.digest,'proof'));
 if(i.reason)item.append(el('p',i.reason));
 if(i.status==='pending'){const actions=el('div',undefined,'entry-actions');const approve=el('button','Approve & pay'),reject=el('button','Reject','secondary');approve.disabled=!s.vault||working;reject.disabled=working;approve.onclick=()=>post('/api/approve',{id:i.id},'Payment confirmed and verified against the intent.');reject.onclick=()=>post('/api/reject',{id:i.id},'Request rejected.');actions.append(approve,reject);item.append(actions);}
 if(i.receipt){const receipt=el('p','Confirmed in ledger '+i.receipt.ledger+' · ');receipt.append(explorer(i.receipt.hash));item.append(receipt,el('div',i.receipt.hash,'proof'));if(i.purpose==='Purchase research dataset'&&i.amount==='1.25'){const unlock=el('button','Retrieve paid demo data','secondary');unlock.onclick=async()=>{try{const r=await fetch('/api/service?intent='+encodeURIComponent(i.id)),d=await r.json();if(!r.ok)throw Error(d.message);item.append(el('p','Synthetic dataset delivered: '+JSON.stringify(d.dataset.records)));unlock.disabled=true;}catch(e){notice(e.message,true);}};item.append(el('div',undefined,'entry-actions'));item.lastChild.append(unlock);}}
 if(i.transactionHash)item.append(el('div','Unconfirmed transaction: '+i.transactionHash,'proof'));
 list.append(item);}
 const audit=$('audit-events');audit.replaceChildren();audit.className=s.audit.length?'':'empty';if(!s.audit.length)audit.textContent='No audit events yet.';
 for(const event of s.audit){const row=el('div',undefined,'entry');const head=el('div',undefined,'entry-head');head.append(el('b',event.type.replaceAll('-',' ')),el('small',new Date(event.at).toLocaleString()));row.append(head,el('p',event.detail),el('div','Event hash: '+event.hash,'proof'));if(event.type==='vault-ready'||event.type==='settled')row.append(explorer(event.detail));audit.append(row);}
}
async function refresh(){const r=await fetch('/api/state');render(await r.json());}
async function post(path,body,message){if(working)return;working=true;if(state)render(state);notice(path==='/api/setup'?'Funding and configuring a disposable testnet vault. This may take a minute…':path==='/api/approve'?'Submitting payment to Stellar and checking the ledger…':'Evaluating request…');
 try{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),data=await r.json();if(data.intents)render(data);if(!r.ok)throw Error(data.error||'Action failed');notice(message);}catch(e){notice(e.message,true);}finally{working=false;try{await refresh();}catch(e){notice(e.message,true);}}}
$('setup').onclick=()=>post('/api/setup',{},'Testnet vault created. Only testnet XLM is used.');
$('request').onsubmit=e=>{e.preventDefault();post('/api/propose',Object.fromEntries(new FormData(e.target)),'Request evaluated. Review the decision below.');};
$('safe').onclick=()=>post('/api/propose',{vendor:'Data API',amount:'1.25',purpose:'Purchase research dataset'},'Valid intent awaits human approval.');
$('risky').onclick=()=>post('/api/propose',{vendor:'Data API',amount:'9',purpose:'Over-limit API purchase'},'Over-limit intent evaluated. Review the blocked request.');
refresh().catch(e=>notice(e.message,true));
