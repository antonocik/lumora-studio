import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage();
const client = await page.createCDPSession();
await client.send('Page.setDownloadBehavior', {behavior:'allow', downloadPath:'/tmp/dl'});
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,2000));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,6000));
await page.click('.studio-actions .btn-primary');
await new Promise(r=>setTimeout(r,500));
await page.click('.export-start');
await page.waitForFunction(()=>document.querySelector('.export-done'), {timeout:90000});
await page.click('.export-done .btn-primary');
await new Promise(r=>setTimeout(r,3000));
const files = fs.readdirSync('/tmp/dl');
console.log('FILES', files);
for (const f of files) {
  const buf = fs.readFileSync('/tmp/dl/'+f);
  console.log('SIZE', f, buf.length, 'VP9', buf.includes(Buffer.from('V_VP9')), 'OPUS', buf.includes(Buffer.from('A_OPUS')), 'WEBM', buf.slice(0,4).toString('hex'));
}
if (files.length) {
  const p2 = await browser.newPage();
  await p2.goto('file:///tmp/dl/'+encodeURIComponent(files[0]));
  await new Promise(r=>setTimeout(r,1500));
  const meta = await p2.evaluate(()=>{ const v=document.querySelector('video'); return v ? {duration:v.duration, w:v.videoWidth, h:v.videoHeight, ready:v.readyState} : null; });
  console.log('META', meta);
}
await browser.close();
