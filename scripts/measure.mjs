import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,1500));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,2500));
const m = await page.evaluate(()=>{
  const rect = s => { const el=document.querySelector(s); if(!el) return null; const r=el.getBoundingClientRect(); return {top:Math.round(r.top),h:Math.round(r.height)}; };
  return {
    agent: rect('.agent'), head: rect('.agent-head'), log: rect('.agent-log'), composer: rect('.composer'),
    suggestions: rect('.suggestions'), box: rect('.composer-box'), input: rect('.composer-input'),
    options: rect('.composer-options'), send: rect('.composer-send'), hint: rect('.composer-hint'), skills: rect('.skills'),
    bodyH: document.body.clientHeight,
  };
});
console.log(JSON.stringify(m,null,2));
await browser.close();
