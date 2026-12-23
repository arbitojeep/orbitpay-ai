import { createHash, randomUUID } from 'node:crypto';
export const STROOPS = 10000000n;
export function amountToStroops(value) {
  if (typeof value !== 'string' || !/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,7})?$/.test(value)) throw Error('Use a positive decimal with up to 7 decimal places.');
  const [whole, frac=''] = value.split('.');
  const n = BigInt(whole)*STROOPS + BigInt(frac.padEnd(7,'0'));
  if(n<=0n) throw Error('Amount must be greater than zero.');
  return n;
}
export function format(n) {const whole=n/STROOPS, part=(n%STROOPS).toString().padStart(7,'0').replace(/0+$/,''); return whole.toString()+(part?'.'+part:'');}
export function sha(value){return createHash('sha256').update(value).digest('hex');}
export function intentDigest(intent) {return sha(JSON.stringify([intent.id,intent.agent,intent.vendor,intent.destination,intent.amount,intent.purpose,intent.createdAt]));}
export const DEFAULT_POLICY=Object.freeze({perPayment:'5', daily:'20'});
export class Gate {
  constructor(vendors, policy=DEFAULT_POLICY, clock=()=>new Date()) {
    this.vendors=Object.freeze({...vendors}); this.policy={...policy}; this.clock=clock; this.intents=new Map(); this.audit=[];
    amountToStroops(this.policy.perPayment); amountToStroops(this.policy.daily);
  }
  event(type,id,detail='') {
    const event={index:this.audit.length,type,id,detail,at:this.clock().toISOString(),previous:this.audit.at(-1)?.hash??'0'.repeat(64)};
    event.hash=sha(JSON.stringify(event)); this.audit.push(event); return event;
  }
  spent(){const day=this.clock().toISOString().slice(0,10);return [...this.intents.values()].filter(x=>['settled','submitting','unknown'].includes(x.status)&&x.approvalAt?.startsWith(day)).reduce((s,x)=>s+amountToStroops(x.amount),0n);}
  evaluate(intent){
    if(!Object.hasOwn(this.vendors,intent.vendor)||this.vendors[intent.vendor]!==intent.destination) return 'Merchant not on the allowlist';
    const amount=amountToStroops(intent.amount);
    if(amount>amountToStroops(this.policy.perPayment)) return 'Per-payment limit exceeded';
    if(this.spent()+amount>amountToStroops(this.policy.daily)) return 'Daily budget exceeded';
    return null;
  }
  propose({agent='Research agent',vendor,amount,purpose}){
    if(typeof agent!=='string'||!agent.trim()||agent.length>80||typeof vendor!=='string'||vendor.length>80||typeof purpose!=='string'||!purpose.trim()||purpose.length>180) throw Error('Invalid request fields');
    const intent={id:randomUUID(),agent:agent.trim(),vendor,destination:Object.hasOwn(this.vendors,vendor)?this.vendors[vendor]:null,amount:format(amountToStroops(amount)),purpose:purpose.trim(),createdAt:this.clock().toISOString()};
    intent.digest=intentDigest(intent); intent.reason=this.evaluate(intent); intent.status=intent.reason?'blocked':'pending'; this.intents.set(intent.id,intent);
    this.event(intent.status,intent.id,intent.reason||intent.digest); return {...intent};
  }
  begin(id){
    const i=this.intents.get(id);if(!i||i.status!=='pending')throw Error('Only a pending intent can be approved');
    if(intentDigest(i)!==i.digest)throw Error('Intent integrity failed');
    const reason=this.evaluate(i);if(reason){i.status='blocked';i.reason=reason;this.event('blocked',id,reason);throw Error(reason);}
    i.status='submitting'; i.approvalAt=this.clock().toISOString();this.event('approved',id,i.digest);return {...i};
  }
  reject(id){const i=this.intents.get(id);if(!i||i.status!=='pending')throw Error('Only pending intents can be rejected');i.status='rejected';this.event('rejected',id);return {...i};}
  settle(id,receipt){
    const i=this.intents.get(id);if(!i||i.status!=='submitting')throw Error('No active submission');
    if(!receipt||!/^[a-f0-9]{64}$/.test(receipt.hash)||receipt.memo!==i.digest||receipt.successful!==true)throw Error('Invalid receipt');
    i.status='settled';i.receipt=receipt;this.event('settled',id,receipt.hash);return {...i};
  }
  uncertain(id,message,hash){const i=this.intents.get(id);if(i?.status==='submitting'){i.status='unknown';i.reason=message;i.transactionHash=hash??null;this.event('unknown',id,hash??message);}return {...i};}
  snapshot(){return {policy:this.policy,vendors:this.vendors,spent:format(this.spent()),intents:[...this.intents.values()].reverse(),audit:[...this.audit].reverse()};}
}
