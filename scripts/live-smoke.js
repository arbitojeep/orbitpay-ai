import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
const port=3388, child=spawn(process.execPath,['src/server.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
try{
 await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('Server timeout')),10000);child.stdout.once('data',()=>{clearTimeout(timer);res();});child.once('exit',()=>{clearTimeout(timer);rej(Error('Server exited'));});});
 const base='http://127.0.0.1:'+port;
 async function json(path,body){const res=await fetch(base+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(180000)}:{});const data=await res.json();return {status:res.status,data};}
 const challenge=await json('/api/service');assert.equal(challenge.status,402);
 const setup=await json('/api/setup',{});assert.equal(setup.status,200,JSON.stringify(setup.data));assert.ok(setup.data.vault);
 const {vendor,amount,purpose}=challenge.data;
 const proposed=await json('/api/propose',{vendor,amount,purpose});assert.equal(proposed.status,200);const intent=proposed.data.intents[0];assert.equal(intent.status,'pending');
 const unpaid=await json('/api/service?intent='+intent.id);assert.equal(unpaid.status,402);
 const denied=await json('/api/propose',{vendor,amount:'9',purpose});assert.equal(denied.data.intents[0].status,'blocked');
 const approval=await json('/api/approve',{id:intent.id});assert.equal(approval.status,200,JSON.stringify(approval.data));
 const settled=approval.data.intents.find(i=>i.id===intent.id);assert.equal(settled.status,'settled');
 const delivered=await json('/api/service?intent='+intent.id);assert.equal(delivered.status,200);assert.equal(delivered.data.transaction,settled.receipt.hash);
 const replay=await json('/api/approve',{id:intent.id});assert.equal(replay.status,400);
 const evidence={observedAt:new Date().toISOString(),challenge:challenge.data,vault:setup.data.vault,payment: settled,blocked:denied.data.intents[0],delivered:delivered.data,replayApprovalHttpStatus:replay.status,unpaidHttpStatus:unpaid.status};
 await writeFile('evidence/live-api-proof.json',JSON.stringify(evidence,null,2)+'\n');
 console.log('PASS: live HTTP 402 → intent → human approval endpoint → confirmed testnet payment → synthetic data delivery; blocked 9 XLM; duplicate approval rejected.');
 console.log('Ledger:',settled.receipt.ledger,'Transaction:',settled.receipt.hash);
}finally{child.kill();}
