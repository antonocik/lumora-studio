import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage']});
const page = await browser.newPage();
await page.setViewport({width:1440,height:900});
await page.goto('http://localhost:12001', {waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,1500));
await page.click('.template-card');
await new Promise(r=>setTimeout(r,7000));
const info = await page.evaluate(()=>{
  const el = document.querySelector('.inspector-thumb');
  if(!el) return 'no thumb';
  const img = el.querySelector('img');
  const cs = getComputedStyle(el);
  return {
    rect: {w:el.getBoundingClientRect().width, h:el.getBoundingClientRect().height},
    aspect: cs.aspectRatio, display: cs.display, position: cs.position,
    img: img ? {src: img.getAttribute('src')?.slice(0,60), w: img.getBoundingClientRect().width, h: img.getBoundingClientRect().height, nw: img.naturalWidth, nh: img.naturalHeight, display:getComputedStyle(img).display} : null,
    html: el.innerHTML.slice(0,200),
  };
});
console.log(JSON.stringify(info,null,2));
await page.screenshot({path:'/tmp/inspector.png'});
await browser.close();
