// Generates Google Play screenshots (1080x1920) and the feature graphic (1024x500) from the real game.
// Run in CI by .github/workflows/store-assets.yml (needs playwright + bundled fonts), writes docs/store/.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const out = 'docs/store'; fs.mkdirSync(path.join(out, 'screenshots'), { recursive: true });
const src = fs.readFileSync('www/index.html', 'utf8')
  .replace('(function boot(){', 'window.__Q={G,store,setupStage,throwKnife,actions,omega,W:()=>W,H:()=>H,save,coinUI};(function boot(){');
if (!src.includes('__Q')) throw new Error('could not instrument game');
fs.writeFileSync('www/__store.html', src);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, hasTouch: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => { try { localStorage.setItem('kh_fantasy', JSON.stringify({ coins: 1250, owned: [0, 1, 2, 3], sel: 2, cp: 1, best: 4 })); } catch (e) {} });
  await p.goto('file://' + path.resolve('www/__store.html'));
  await p.waitForFunction(() => document.querySelector('#home').classList.contains('on'), null, { timeout: 20000 });
  await sleep(1500);
  const shot = async n => { await p.screenshot({ path: path.join(out, 'screenshots', n + '.png') }); console.log('shot', n); };
  await shot('1-home');
  // gameplay: stage 3 with a few safe knives stuck
  await p.evaluate(() => { __Q.actions.play(); __Q.setupStage(3); __Q.G.state = 'play'; __Q.G.pat = 0; __Q.G.base = .9; });
  await sleep(1200);
  for (let i = 0; i < 3; i++) {
    await p.evaluate(() => {
      const { G } = __Q, u = Math.max(.6, Math.min(__Q.W() / 360, __Q.H() / 640)), tau = (__Q.H() * .84 - (G.cy + G.RR * u)) / (1750 * u);
      const tryAt = () => { const a = Math.PI / 2 - (G.rot + __Q.omega() * tau); return G.stuck.every(s => { const d = Math.abs(((a - s.a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return d > .6 }); };
      return new Promise(res => { const iv = setInterval(() => { if (tryAt() && !G.flying.length) { clearInterval(iv); __Q.throwKnife(); res(); } }, 10); });
    });
    await sleep(500);
  }
  await shot('2-gameplay');
  await p.evaluate(() => { __Q.actions.home(); __Q.actions.shop(); }); await sleep(900); await shot('3-coin-shop');
  await p.evaluate(() => { __Q.actions.home(); __Q.actions.knives(); }); await sleep(900); await shot('4-knife-shop');
  await p.evaluate(() => { __Q.actions.home(); __Q.actions.settings(); }); await sleep(700); await shot('5-settings');
  await p.evaluate(() => { __Q.actions.home(); }); await sleep(600);
  // feature graphic
  const home = fs.readFileSync(path.join(out, 'screenshots', '1-home.png')).toString('base64');
  const game = fs.readFileSync(path.join(out, 'screenshots', '2-gameplay.png')).toString('base64');
  const fp = await b.newPage({ viewport: { width: 1024, height: 500 } });
  await fp.setContent(`<style>
    @font-face{font-family:'Lilita One';src:url(file://${path.resolve('www/fonts/lilita-one-latin-400-normal.woff2')}) format('woff2')}
    body{margin:0;width:1024px;height:500px;overflow:hidden;background:linear-gradient(120deg,#150b4d,#3a1d9a 45%,#c0408f 85%,#ff9a5c);position:relative;font-family:'Lilita One',Impact,sans-serif}
    .t1{position:absolute;left:56px;top:90px;font-size:104px;color:#ffcf3f;-webkit-text-stroke:12px #2a1270;paint-order:stroke fill;transform:rotate(-4deg);text-shadow:0 8px 0 #2a1270}
    .t2{position:absolute;left:96px;top:200px;font-size:150px;color:#fff;-webkit-text-stroke:14px #2a1270;paint-order:stroke fill;font-style:italic;transform:rotate(-4deg);text-shadow:0 10px 0 #2a1270}
    .tag{position:absolute;left:62px;top:408px;font-size:34px;color:#fff;letter-spacing:.04em;text-shadow:0 3px 0 #2a1270}
    .ph{position:absolute;width:250px;height:444px;border-radius:26px;border:6px solid #1a0d52;box-shadow:0 18px 40px rgba(0,0,0,.5);background-size:cover}
    .a{right:240px;top:70px;transform:rotate(-6deg);background-image:url(data:image/png;base64,${home})}
    .b{right:-10px;top:40px;transform:rotate(7deg);background-image:url(data:image/png;base64,${game})}
  </style><div class=t1>KNIFE</div><div class=t2>HIT</div><div class=tag>TAP · THROW · SLICE</div><div class="ph a"></div><div class="ph b"></div>`);
  await fp.evaluate(() => document.fonts.ready); await sleep(500);
  await fp.screenshot({ path: path.join(out, 'feature-graphic-1024x500.png') });
  fs.copyFileSync('resources/play-store-icon-512.png', path.join(out, 'app-icon-512.png'));
  await b.close(); fs.rmSync('www/__store.html'); console.log('done');
})().catch(e => { console.error(e); process.exit(1); });
