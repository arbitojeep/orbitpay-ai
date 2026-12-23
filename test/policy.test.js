import test from 'node:test';
import assert from 'node:assert/strict';
import {Gate, amountToStroops, format, sha, intentDigest} from '../src/policy.js';
import {Keypair,TransactionBuilder,Networks} from '@stellar/stellar-sdk';
import {buildAndSign,offlineSource} from '../src/stellar.js';
const vendors={'Data API':Keypair.random().publicKey()};
const make=()=>new Gate(vendors);
const request=(amount='1.25',vendor='Data API')=>({amount,vendor,purpose:'dataset'});
const receipt=i=>({hash:'f'.repeat(64),memo:i.digest,successful:true});
test('exact decimal stroops and rejection of invalid values',()=>{
 assert.equal(amountToStroops('0.0000001'),1n);
 assert.equal(format(amountToStroops('1.2500000')),'1.25');
 for(const value of ['0','-1','1e1','1.00000001','NaN',' 1','01',1,null])assert.throws(()=>amountToStroops(value));
});
test('allowlist and per-request rule',()=>{
 const g=make();
 assert.equal(g.propose(request()).status,'pending');
 assert.equal(g.propose(request('5')).status,'pending');
 assert.equal(g.propose(request('5.0000001')).status,'blocked');
 assert.equal(g.propose(request('1','Unverified')).status,'blocked');
 assert.equal(g.propose(request('1','__proto__')).status,'blocked');
});
test('approval rechecks cumulative budget including in-flight reservations',()=>{
 const g=make();const intents=Array.from({length:5},()=>g.propose(request('5')));
 for(const i of intents.slice(0,4))g.begin(i.id);
 assert.equal(g.spent(),200000000n);
 assert.throws(()=>g.begin(intents[4].id),/Daily budget/);
 assert.equal(g.intents.get(intents[4].id).status,'blocked');
});
test('duplicate approvals, replay and rejected intents are refused',()=>{
 const g=make(), i=g.propose(request());g.begin(i.id);
 assert.throws(()=>g.begin(i.id));g.settle(i.id,receipt(i));assert.throws(()=>g.begin(i.id));
 assert.throws(()=>g.settle(i.id,receipt(i)));const j=g.propose(request());g.reject(j.id);assert.throws(()=>g.begin(j.id));
});
test('ambiguous network result conservatively retains reservation',()=>{
 const g=make(),i=g.propose(request());g.begin(i.id);g.uncertain(i.id,'timeout','a'.repeat(64));
 assert.equal(g.spent(),12500000n);assert.equal(g.intents.get(i.id).status,'unknown');assert.throws(()=>g.begin(i.id));
});
test('mismatched or unsuccessful proof is not settled',()=>{
 const g=make(),i=g.propose(request());g.begin(i.id);
 assert.throws(()=>g.settle(i.id,{...receipt(i),memo:'bad'}));
 assert.throws(()=>g.settle(i.id,{...receipt(i),successful:false}));
 assert.equal(g.intents.get(i.id).status,'submitting');
});
test('intent digest catches mutations; audit events form a verifiable hash chain',()=>{
 const g=make(),i=g.propose(request());assert.equal(i.digest,intentDigest(i));
 g.intents.get(i.id).amount='2';assert.throws(()=>g.begin(i.id),/integrity/);
 g.propose(request('9'));let prev='0'.repeat(64);
 for(const event of g.audit){const {hash,...body}=event;assert.equal(body.previous,prev);assert.equal(sha(JSON.stringify(body)),hash);prev=hash;}
});
test('daily budget resets at UTC boundary',()=>{
 let now=new Date('2026-12-23T23:59:59Z');const g=new Gate(vendors,undefined,()=>now);
 const i=g.propose(request('5'));g.begin(i.id);g.settle(i.id,receipt(i));assert.equal(g.spent(),50000000n);
 now=new Date('2026-12-24T00:00:00Z');assert.equal(g.spent(),0n);
});
test('signed Stellar XDR encodes exact payment, memo and both signatures',()=>{
 const g=make(),i=g.propose(request()),source=Keypair.random(),owner=Keypair.random(),guard=Keypair.random();
 const tx=buildAndSign(i,offlineSource(source.publicKey()),owner,guard);
 const decoded=TransactionBuilder.fromXDR(tx.toXDR(),Networks.TESTNET);
 assert.equal(decoded.source,source.publicKey());assert.equal(decoded.operations.length,1);assert.equal(decoded.operations[0].type,'payment');
 assert.equal(decoded.operations[0].destination,i.destination);assert.equal(amountToStroops(decoded.operations[0].amount),12500000n);
 assert.equal(Buffer.from(decoded.memo.value).toString('hex'),i.digest);assert.equal(decoded.signatures.length,2);
 assert.ok(owner.verify(decoded.hash(),decoded.signatures[0].signature));assert.ok(guard.verify(decoded.hash(),decoded.signatures[1].signature));
});
