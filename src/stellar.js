import {amountToStroops} from './policy.js';
import {Keypair, Account, Asset, Operation, TransactionBuilder, Memo, Networks, BASE_FEE, Horizon} from '@stellar/stellar-sdk';
const HORIZON='https://horizon-testnet.stellar.org';
const FRIEND='https://friendbot.stellar.org';
const server = new Horizon.Server(HORIZON);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function account(id){return server.loadAccount(id);}
async function fund(key) {
  const response=await fetch(FRIEND+'?addr='+encodeURIComponent(key.publicKey()),{signal:AbortSignal.timeout(40000)});
  if(!response.ok)throw Error('Friendbot response '+response.status);
  for(let n=0;n<8;n++){try{return await account(key.publicKey());}catch{await sleep(1500);}}
  throw Error('Funded account not visible on Horizon');
}
function builder(source) {return new TransactionBuilder(source,{fee:BASE_FEE,networkPassphrase:Networks.TESTNET});}
export function buildPayment({source, destination, amount, digest}) {
  return builder(source).addOperation(Operation.payment({destination,asset:Asset.native(),amount})).addMemo(Memo.hash(Buffer.from(digest,'hex'))).setTimeout(120).build();
}
export async function initVault(){
  const vault=Keypair.random(),owner=Keypair.random(),guard=Keypair.random(),merchant=Keypair.random();
  const source=await fund(vault); await fund(merchant);
  const setup=builder(source)
  .addOperation(Operation.setOptions({signer:{ed25519PublicKey:owner.publicKey(),weight:1}}))
  .addOperation(Operation.setOptions({signer:{ed25519PublicKey:guard.publicKey(),weight:1}}))
  .addOperation(Operation.setOptions({masterWeight:0,lowThreshold:2,medThreshold:2,highThreshold:2}))
  .setTimeout(120).build();
  setup.sign(vault);const result=await server.submitTransaction(setup);
  if(!result.successful) throw Error('Vault setup was not successful');
  const state=await account(vault.publicKey());
  if(state.thresholds.med_threshold!==2||!state.signers.some(s=>s.key===owner.publicKey()&&s.weight===1)||!state.signers.some(s=>s.key===guard.publicKey()&&s.weight===1))throw Error('Vault signer configuration not verified');
  return {vault:vault.publicKey(),owner,guard,merchant:merchant.publicKey(),setupHash:result.hash,setupLedger:result.ledger};
}
export function publicVault(v){return {address:v.vault,owner:v.owner.publicKey(),guard:v.guard.publicKey(),merchant:v.merchant,setupHash:v.setupHash,setupLedger:v.setupLedger,network:'Stellar Testnet'};}
export function buildAndSign(intent,source,owner,guard){
  const tx=buildPayment({source,destination:intent.destination,amount:intent.amount,digest:intent.digest});
  tx.sign(owner); tx.sign(guard);return tx;
}
export async function verifyPayment(hash,intent,vault){
  const tx=await server.transactions().transaction(hash).call();
  const ops=await server.operations().forTransaction(hash).call();
  const memo=Buffer.from(tx.memo??'','base64').toString('hex');
  const op=ops.records[0];
  if(!tx.successful||tx.source_account!==vault||tx.memo_type!=='hash'||memo!==intent.digest||ops.records.length!==1||op.type!=='payment'||op.asset_type!=='native'||op.from!==vault||op.to!==intent.destination||amountToStroops(op.amount)!==amountToStroops(intent.amount))throw Error('Ledger receipt does not match intent');
  return {hash:tx.hash,ledger:tx.ledger_attr,memo,successful:true,source:vault,destination:op.to,amount:op.amount,network:'Stellar Testnet',createdAt:tx.created_at};
}
export async function pay(intent,v){
  const source=await account(v.vault);const tx=buildAndSign(intent,source,v.owner,v.guard);
  const hash=Buffer.from(tx.hash()).toString('hex');
  try{await server.submitTransaction(tx);return await verifyPayment(hash,intent,v.vault);}
  catch(error){const e=new Error('Submission or verification not confirmed: '+error.message);e.hash=hash;throw e;}
}
export function offlineSource(publicKey){return new Account(publicKey,'100');}
