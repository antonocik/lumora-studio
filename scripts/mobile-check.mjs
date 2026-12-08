import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
const logs=[];
page.on('pageerror', e=>logs.push('PAGEERROR '+e.message));
await page.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,4000));
const landingOverflow = await page.evaluate(()=>({sw:document.documentElement.scrollWidth, iw:innerWidth}));
await page.screenshot({path:'/tmp/mobile-landing.png'});
await page.evaluate(()=>document.querySelector('.nav-actions .btn-primary').click());
await new Promise(r=>setTimeout(r,800));
const tabs = await page.evaluate(()=>({tabs:[...document.querySelectorAll('.mobile-tabs button')].map(b=>b.textContent.trim()), active:document.querySelector('.studio')?.dataset.tab}));
await page.evaluate(()=>document.querySelector('.empty-quick .chip').click());
await new Promise(r=>setTimeout(r,300));
await page.evaluate(()=>document.querySelector('.composer-send').click());
await new Promise(r=>setTimeout(r,8000));
const studio = await page.evaluate(()=>({
  tab:document.querySelector('.studio')?.dataset.tab,
  overflow:{sw:document.documentElement.scrollWidth, iw:innerWidth},
  canvas: (()=>{const c=document.querySelector('.player-canvas-wrap canvas'); return c?{w:c.width,h:c.height}:null})(),
  status:document.querySelector('.player-status')?.textContent?.trim(),
  tabsVisible: getComputedStyle(document.querySelector('.mobile-tabs')).display,
}));
await page.screenshot({path:'/tmp/mobile-studio.png'});
await page.evaluate(()=>document.querySelectorAll('.mobile-tabs button')[3].click());
await new Promise(r=>setTimeout(r,500));
const sceneTab = await page.evaluate(()=>({tab:document.querySelector('.studio')?.dataset.tab, inspector: getComputedStyle(document.querySelector('.inspector')).display}));
await page.screenshot({path:'/tmp/mobile-scene.png'});
console.log(JSON.stringify({landingOverflow,tabs,studio,sceneTab,logs},null,2));
await browser.close();
