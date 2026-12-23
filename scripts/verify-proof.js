import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Horizon} from '@stellar/stellar-sdk';
import {verifyPayment} from '../src/stellar.js';
import {intentDigest,sha} from '../src/policy.js';
const path='evidence/testnet-proof.json';
const proof=JSON.parse(await readFile(path,'utf8'));
assert.equal(intentDigest(proof.intent),proof.intent.digest);
let previous='0'.repeat(64);
for(const event of proof.audit){const {hash,...body}=event;assert.equal(body.previous,previous);assert.equal(sha(JSON.stringify(body)),hash);previous=hash;}
const receipt=await verifyPayment(proof.receipt.hash,proof.intent,proof.vault.address);
const network=new Horizon.Server('https://horizon-testnet.stellar.org');
const setup=await network.transactions().transaction(proof.vault.setupHash).call();
const current=await network.loadAccount(proof.vault.address);
assert.ok(setup.successful);assert.equal(current.thresholds.med_threshold,2);
assert.ok(current.signers.some(s=>s.key===proof.vault.owner&&s.weight===1));
assert.ok(current.signers.some(s=>s.key===proof.vault.guard&&s.weight===1));
assert.equal(current.signers.find(s=>s.key===proof.vault.address)?.weight??0,0);
assert.equal(proof.blocked.status,'blocked');assert.equal(proof.blocked.reason,'Per-payment limit exceeded');
if(process.argv.includes('--refresh')){proof.receipt=receipt;proof.intent.receipt=receipt;await writeFile(path,JSON.stringify(proof,null,2)+'\n');}
console.log('PASS: intent hash, audit chain, confirmed native XLM payment, vault signer threshold and setup transaction.');
console.log(JSON.stringify(receipt,null,2));
