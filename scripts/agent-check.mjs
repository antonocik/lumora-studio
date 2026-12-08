import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
const logs=[];
page.on('pageerror', e=>logs.push('PAGEERROR '+e.message));
page.on('console', m=>{ if(m.type()==='error' && !m.text().includes('403')) logs.push('CONSOLE '+m.text()); });
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,1500));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,4000));
const send = async (text) => {
  await page.evaluate((t)=>{ const el=document.querySelector('.composer-input'); const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set; setter.call(el,t); el.dispatchEvent(new Event('input',{bubbles:true})); }, text);
  await new Promise(r=>setTimeout(r,150));
  await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Rancang')); if(b) b.click(); });
  await new Promise(r=>setTimeout(r,3300));
  return page.evaluate(()=>({
    meta: document.querySelector('.studio-meta')?.textContent?.trim(),
    name: document.querySelector('.studio-name')?.value,
    scenes: document.querySelectorAll('.board-card').length,
    canvas: (()=>{const c=document.querySelector('.player-canvas-wrap canvas'); return c?{w:c.width,h:c.height}:null})(),
    bubbles: document.querySelectorAll('.bubble').length,
    last: [...document.querySelectorAll('.bubble')].pop()?.textContent?.trim().slice(0,120),
  }));
};
const results = {};
results.aspect = await send('9:16');
results.count = await send('4 adegan');
results.shorter = await send('lebih pendek');
results.title = await send('ganti judul jadi Malam Kopi');
results.style = await send('ganti gaya ke vaporwave');
console.log(JSON.stringify({results,logs},null,2));
await page.screenshot({path:'/tmp/agent-edit.png'});
await browser.close();
