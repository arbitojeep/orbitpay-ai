import chromium from '@sparticuz/chromium';
import {chromium as playwright} from 'playwright-core';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['src/server.js'],{env:{...process.env,PORT:'3392'},stdio:['ignore','pipe','pipe']});
let browser;
try {
 await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Server timeout')),10000);server.stdout.once('data',()=>{clearTimeout(t);res();});});
 browser=await playwright.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3392/');
 await page.getByRole('button',{name:'Try valid intent'}).click();
 await page.getByText('Valid intent awaits human approval.').waitFor();
 await page.getByRole('button',{name:'Try over-limit intent'}).click();
 await page.locator('#intents').getByText('Per-payment limit exceeded',{exact:true}).waitFor();
 await page.screenshot({path:'evidence/preview-dashboard.png',fullPage:true});
 assert.deepEqual(errors,[]);
 assert.ok(await page.getByRole('button',{name:'Approve & pay'}).isDisabled());
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'evidence/preview-mobile.png',fullPage:true});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 console.log('PASS: rendered desktop + mobile preview, valid and blocked intent, approval disabled without testnet vault, no uncaught page errors; 390px no horizontal overflow.');
}finally{if(browser)await browser.close();server.kill();}
