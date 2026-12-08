import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
const logs=[];
page.on('pageerror', e=>logs.push('PAGEERROR '+e.message));
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,1500));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,4000));
const before = await page.evaluate(()=>({name:document.querySelector('.studio-name').value, scenes:document.querySelectorAll('.board-card').length, caption:document.querySelector('.inspector .textarea')?.value}));
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,2000));
const recent = await page.evaluate(()=>({cards:document.querySelectorAll('.recent-card').length, title:document.querySelector('.recent-info strong')?.textContent, view:!!document.querySelector('.studio')}));
if (recent.cards) {
  await page.click('.recent-main');
  await new Promise(r=>setTimeout(r,5000));
}
const after = await page.evaluate(()=>({name:document.querySelector('.studio-name')?.value, scenes:document.querySelectorAll('.board-card').length, caption:document.querySelector('.inspector .textarea')?.value, status:document.querySelector('.player-status')?.textContent?.trim()}));
// change aspect to 9:16 via inspector project settings
const selects = await page.$$('.project-settings-body select');
// selects: style, aspect, mood, genre
await selects[1].select('9:16');
await new Promise(r=>setTimeout(r,2500));
const portrait = await page.evaluate(()=>({
  canvas: (()=>{const c=document.querySelector('.player-canvas-wrap canvas'); return c?{w:c.width,h:c.height}:null})(),
  ratio: document.querySelector('.player-canvas-wrap')?.style.aspectRatio,
  meta: document.querySelector('.studio-meta')?.textContent?.trim(),
}));
await page.screenshot({path:'/tmp/portrait.png'});
console.log(JSON.stringify({before,recent,after,portrait,logs},null,2));
await browser.close();
