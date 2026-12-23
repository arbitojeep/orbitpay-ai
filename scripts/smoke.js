import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const port=3387, child=spawn(process.execPath,['src/server.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
try{
 await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('Server timeout')),10000);child.stdout.once('data',()=>{clearTimeout(timer);res();});child.once('exit',()=>{clearTimeout(timer);rej(Error('Server exited'));});});
 const root='http://127.0.0.1:'+port;
 const endpoint=async(path,body)=>{const res=await fetch(root+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});return [res.status,await res.json()];};
 const html=await fetch(root);assert.equal(html.status,200);assert.match(await html.text(),/OrbitPay AI/);
 for(const file of ['/app.js','/styles.css'])assert.equal((await fetch(root+file)).status,200);
 const challenge=await fetch(root+'/api/service');assert.equal(challenge.status,402);assert.equal((await challenge.json()).amount,'1.25');
 let [status,s]=await endpoint('/api/state');assert.equal(status,200);assert.equal(s.mode,'PREVIEW');
 [status,s]=await endpoint('/api/propose',{vendor:'Data API',amount:'1.25',purpose:'Research dataset'});assert.equal(status,200);assert.equal(s.intents[0].status,'pending');const id=s.intents[0].id;
 [status,s]=await endpoint('/api/approve',{id});assert.equal(status,400);
 [status,s]=await endpoint('/api/propose',{vendor:'Data API',amount:'9',purpose:'Over limit payment'});assert.equal(s.intents[0].status,'blocked');
 [status,s]=await endpoint('/api/propose',{vendor:'Unverified vendor',amount:'1',purpose:'Unknown merchant'});assert.equal(s.intents[0].status,'blocked');
 [status,s]=await endpoint('/api/reject',{id});assert.equal(s.intents.find(i=>i.id===id).status,'rejected');
 console.log('PASS: HTML, assets, state endpoint, pending intent, missing-vault approval guard, cap and merchant rejection, human rejection, HTTP 402 challenge');
}finally{child.kill();}
