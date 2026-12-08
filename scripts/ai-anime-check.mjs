import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
const logs=[];
page.on('pageerror', e=>logs.push('PAGEERROR '+e.message));
page.on('console', m=>{ if(m.type()==='error') logs.push('CONSOLE '+m.text()); });
page.on('response', r=>{ if(r.url().includes('/api/ai-image')) console.log('RESP', r.status(), r.headers()['content-type'], r.url().slice(0,70)); });
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,1500));
await page.evaluate(()=>document.querySelectorAll('.template-card')[2].click());
let found=false;
for(let i=0;i<24;i++){
  await new Promise(r=>setTimeout(r,2000));
  const t=await page.evaluate(()=>document.querySelector('.inspector-meta-row')?.textContent||'');
  if(t.includes('FLUX')){found=true;break;}
}
const state=await page.evaluate(()=>({meta:document.querySelector('.studio-meta')?.textContent?.trim(), source:document.querySelector('.inspector-meta-row')?.textContent?.trim(), status:document.querySelector('.player-status')?.textContent?.trim()}));
console.log('AI',found,JSON.stringify(state));
console.log('LOGS',logs.slice(0,20));
await page.screenshot({path:'/tmp/ai-anime.png'});
await browser.close();
