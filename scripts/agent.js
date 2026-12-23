const base='http://127.0.0.1:3000';
if(process.argv[2]==='retrieve'){
 const result=await fetch(base+'/api/service?intent='+encodeURIComponent(process.argv[3]??''));
 console.log(result.status,JSON.stringify(await result.json(),null,2));if(!result.ok)process.exitCode=1;
}else{
 const challenge=await fetch(base+'/api/service');
 if(challenge.status!==402)throw Error('Expected a 402 payment challenge');
 const terms=await challenge.json();
 const input={agent:'Research agent CLI',vendor:process.argv[3]??terms.vendor,amount:process.argv[2]??terms.amount,purpose:terms.purpose};
 const response=await fetch(base+'/api/propose',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
 const data=await response.json();if(!response.ok)throw Error(data.error);
 console.log(JSON.stringify(data.intents[0],null,2));
 console.log('A human must approve in the dashboard. Then run: npm run agent -- retrieve '+data.intents[0].id);
}
