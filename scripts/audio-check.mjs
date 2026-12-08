import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({executablePath:'/usr/bin/chromium', headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const page = await browser.newPage();
await page.goto('http://localhost:12000/', {waitUntil:'domcontentloaded'});
const r = await page.evaluate(async () => {
  const v = document.createElement('video');
  v.src = '/kopi-susu.webm';
  v.style.position='fixed'; v.style.opacity='0';
  document.body.appendChild(v);
  await new Promise(res => v.addEventListener('loadedmetadata', res, {once:true}));
  const ac = new AudioContext();
  const src = ac.createMediaElementSource(v);
  const an = ac.createAnalyser(); an.fftSize = 2048;
  src.connect(an); an.connect(ac.destination);
  await ac.resume();
  v.currentTime = 1;
  await v.play();
  await new Promise(res => setTimeout(res, 1500));
  const d = new Float32Array(an.fftSize);
  an.getFloatTimeDomainData(d);
  let sum=0, peak=0;
  for (const x of d) { sum += x*x; peak = Math.max(peak, Math.abs(x)); }
  return {rms: Math.sqrt(sum/d.length), peak, duration: v.duration, w: v.videoWidth, h: v.videoHeight};
});
console.log('AUDIO', JSON.stringify(r));
await browser.close();
