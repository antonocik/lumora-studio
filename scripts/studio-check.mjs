import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage();
const logs = [];
page.on('console', msg => { if(msg.type()==='error'||msg.type()==='warning') logs.push(`${msg.type()}: ${msg.text()}`); });
page.on('pageerror', err => logs.push(`PAGEERROR: ${err.stack}`));
await page.setViewport({width:1440,height:900,deviceScaleFactor:1});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded', timeout:60000});
await new Promise(r=>setTimeout(r,2500));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,12000));
const info = await page.evaluate(() => {
  const canvas = document.querySelector('.player-canvas-wrap canvas');
  const boardImgs = [...document.querySelectorAll('.board-thumb img')].map(i=>i.getAttribute('src'));
  let canvasInfo = null;
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const d = ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let sum=0, nonzero=0;
    for(let i=0;i<d.length;i+=400){ const v=d[i]+d[i+1]+d[i+2]; sum+=v; if(v>20) nonzero++; }
    canvasInfo = {w:canvas.width,h:canvas.height,sum,nonzero};
  }
  return {
    canvasInfo,
    boardCount: document.querySelectorAll('.board-card').length,
    boardImgs,
    status: document.querySelector('.player-status')?.textContent?.trim(),
    meta: document.querySelector('.studio-meta')?.textContent?.trim(),
    name: document.querySelector('.studio-name')?.value,
    bubbles: document.querySelectorAll('.bubble').length,
  };
});
console.log(JSON.stringify(info,null,2));
console.log('LOGS:\n'+logs.slice(0,20).join('\n'));
await page.screenshot({path:'/tmp/studio.png'});
await browser.close();
