import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage();
page.on('pageerror', e=>console.log('ERR', e.message));
page.on('console', m=>{ if(m.type()==='error') console.log('CONSOLE', m.text()); });
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,2000));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,8000));
const saveCanvas = async (name) => {
  const data = await page.evaluate(() => {
    const c = document.querySelector('.player-canvas-wrap canvas');
    if(!c) return null;
    return {url:c.toDataURL('image/png'), time: document.querySelector('.player-time')?.textContent};
  });
  if (data) { fs.writeFileSync(`/tmp/${name}.png`, Buffer.from(data.url.split(',')[1], 'base64')); console.log(name, data.time); }
};
await saveCanvas('player0');
await page.click('.player-play');
await new Promise(r=>setTimeout(r,2500));
await saveCanvas('player2');
await page.click('.player-play');
await page.screenshot({path:'/tmp/studio2.png'});
await browser.close();
