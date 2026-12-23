import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Gate} from './policy.js';
import {initVault,publicVault,pay} from './stellar.js';
import {Keypair} from '@stellar/stellar-sdk';
const port=Number(process.env.PORT||3000);
let vault=null, busy=false, gate=new Gate({'Data API':Keypair.random().publicKey()});
const snapshot=()=>({...gate.snapshot(),vault:vault?publicVault(vault):null,busy,mode:vault?'TESTNET':'PREVIEW'});
async function read(req){let s='';for await (const c of req){s+=c;if(s.length>8192)throw Error('Request too large');}return JSON.parse(s||'{}');}
const json=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
const staticFiles={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript'],'/styles.css':['styles.css','text/css']};
const server=http.createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET'&&path==='/api/service'){
   const id=new URL(req.url,'http://localhost').searchParams.get('intent');
   const intent=gate.intents.get(id);
   if(intent?.status==='settled'&&intent.vendor==='Data API'&&intent.purpose==='Purchase research dataset'&&intent.amount==='1.25'&&intent.receipt?.successful){
     return json(res,200,{dataset:{name:'Demo research dataset',synthetic:true,records:[{metric:'request_latency_ms',value:120},{metric:'records_delivered',value:100}]},transaction:intent.receipt.hash});
   }
   return json(res,402,{message:'Payment required',vendor:'Data API',amount:'1.25',asset:'XLM',network:'Stellar Testnet',purpose:'Purchase research dataset',note:'Local HTTP 402 demonstration, not x402-compliant'});
  }
  if(req.method==='GET'&&path==='/api/state')return json(res,200,snapshot());
  if(req.method==='GET'&&staticFiles[path]){const [file,type]=staticFiles[path];res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'"});return res.end(await readFile(resolve('public',file)));}
  if(req.method!=='POST')return json(res,404,{error:'Not found'});
  if(req.headers['content-type']!=='application/json')return json(res,415,{error:'JSON required'});
  const body=await read(req);
  if(busy)return json(res,409,{error:'Another network action is in progress'});
  if(path==='/api/setup'){
   if(vault)throw Error('Session already connected');
   busy=true;try{vault=await initVault();gate=new Gate({'Data API':vault.merchant});gate.event('vault-ready','vault',vault.setupHash);}finally{busy=false;}
  }else if(path==='/api/propose'){gate.propose(body);}
  else if(path==='/api/reject'){gate.reject(body.id);}
  else if(path==='/api/approve'){
   if(!vault)throw Error('Connect the testnet vault first');
   const intent=gate.begin(body.id);busy=true;
   try{gate.settle(intent.id,await pay(intent,vault));}catch(error){gate.uncertain(intent.id,error.message,error.hash);throw error;}finally{busy=false;}
  }else return json(res,404,{error:'Not found'});
  return json(res,200,snapshot());
 }catch(e){return json(res,400,{error:e.message,...snapshot()});}
});
server.listen(port,'127.0.0.1',()=>console.log('OrbitPay AI: http://127.0.0.1:'+port));
