import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage();
const logs = [];
page.on('console', m=>{ if(m.type()==='error') logs.push('CONSOLE: '+m.text()); });
page.on('pageerror', e=>logs.push('PAGEERROR: '+e.message));
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,2000));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,7000));

// playback test
await page.click('.player-play');
await new Promise(r=>setTimeout(r,3200));
const playback = await page.evaluate(()=>({
  time: document.querySelector('.player-time')?.textContent?.trim(),
  scene: document.querySelector('.player-frame-tag')?.textContent?.trim(),
  playing: !!document.querySelector('.player-play svg rect'),
}));
await page.click('.player-play');
console.log('PLAYBACK', JSON.stringify(playback));

// export test
await page.click('.studio-actions .btn-primary');
await new Promise(r=>setTimeout(r,600));
const modal = await page.evaluate(()=>({
  title: document.querySelector('.export-title')?.textContent,
  buttons: [...document.querySelectorAll('.export-options button')].map(b=>b.textContent.trim()).slice(0,8),
}));
console.log('MODAL', JSON.stringify(modal));
await page.click('.export-start');
await page.waitForFunction(()=>document.querySelector('.export-done') || document.querySelector('.export-error'), {timeout: 90000});
const result = await page.evaluate(()=>({
  done: document.querySelector('.export-done h3')?.textContent,
  meta: document.querySelector('.export-done p')?.textContent,
  error: document.querySelector('.export-error')?.textContent,
  video: document.querySelector('.export-preview video')?.getAttribute('src')?.slice(0,20),
  progress: document.querySelector('.export-progress-head')?.textContent,
}));
console.log('RESULT', JSON.stringify(result));
await page.screenshot({path:'/tmp/export.png'});
console.log('LOGS', logs.slice(0,10));
await browser.close();
