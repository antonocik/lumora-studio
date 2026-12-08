import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage();
const logs = [];
page.on('console', msg => logs.push(`CONSOLE ${msg.type()}: ${msg.text()}`));
page.on('pageerror', err => logs.push(`PAGEERROR: ${err.stack}`));
await page.setViewport({width:1440,height:900,deviceScaleFactor:1});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded', timeout:60000});
await new Promise(r=>setTimeout(r,9000));
const info = await page.evaluate(() => {
  const c = document.querySelector('.reel-canvas-wrap canvas');
  if(!c) return 'no canvas';
  const ctx = c.getContext('2d');
  const d = ctx.getImageData(0,0,c.width,c.height).data;
  let sum=0, nonzero=0;
  for(let i=0;i<d.length;i+=400){ const v=d[i]+d[i+1]+d[i+2]; sum+=v; if(v>20) nonzero++; }
  return {w:c.width,h:c.height, sum, nonzero};
});
console.log('CANVAS', JSON.stringify(info));
console.log(logs.slice(0,30).join('\n'));
await page.screenshot({path:'/tmp/landing.png'});
await browser.close();
