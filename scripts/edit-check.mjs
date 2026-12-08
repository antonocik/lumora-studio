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
const clickText = async (t) => page.evaluate(txt => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().includes(txt)); if(!b) return false; b.click(); return true; }, t);

// caption edit
const cap = await page.$('.inspector .textarea');
await cap.click({clickCount:3});
await page.keyboard.type('Malam ini, kopi bicara.');
await page.keyboard.press('Tab');
await new Promise(r=>setTimeout(r,500));
const caption = await page.evaluate(()=>({board:document.querySelector('.board-card p')?.textContent, input:document.querySelector('.inspector .textarea')?.value}));

// duration change via range
await page.evaluate(()=>{ const r=document.querySelector('.inspector input[type=range]'); const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; setter.call(r,'8'); r.dispatchEvent(new Event('input',{bubbles:true})); r.dispatchEvent(new Event('change',{bubbles:true})); });
await new Promise(r=>setTimeout(r,400));
const duration = await page.evaluate(()=>({meta:document.querySelector('.studio-meta')?.textContent?.trim(), chip:document.querySelector('.scene-chip')?.textContent?.trim()}));

// duplicate / delete
await clickText('Duplikat adegan ini');
await new Promise(r=>setTimeout(r,400));
const dup = await page.evaluate(()=>document.querySelectorAll('.board-card').length);
await page.evaluate(()=>{ const btns=[...document.querySelectorAll('.inspector-head-actions button')]; btns[btns.length-1].click(); });
await new Promise(r=>setTimeout(r,400));
const del = await page.evaluate(()=>document.querySelectorAll('.board-card').length);

// upload
const fileInput = await page.$('.inspector input[type=file]');
if (fileInput) {
  await fileInput.uploadFile('/tmp/player0.png');
  await new Promise(r=>setTimeout(r,1200));
}
const upload = await page.evaluate(()=>({source:document.querySelector('.inspector-meta-row')?.textContent?.trim(), img:document.querySelector('.inspector-thumb img')?.getAttribute('src')?.slice(0,20)}));

// chat style change
await page.evaluate(()=>{ const el=document.querySelector('.composer-input'); const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set; setter.call(el,'ganti gaya ke anime, buat lebih dreamy'); el.dispatchEvent(new Event('input',{bubbles:true})); });
await clickText('Rancang');
await new Promise(r=>setTimeout(r,5000));
const style = await page.evaluate(()=>({meta:document.querySelector('.studio-meta')?.textContent?.trim(), name:document.querySelector('.studio-name')?.value, bubbles:document.querySelectorAll('.bubble').length}));
console.log(JSON.stringify({caption,duration,dup,del,upload,style,logs},null,2));
await page.screenshot({path:'/tmp/edit.png'});
await browser.close();
