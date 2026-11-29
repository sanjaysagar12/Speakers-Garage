// Captures the landing-page background from the game itself: public/landing-bg.jpg (2560x1440, no HUD).
//   node scripts/capture-landing-bg.mjs            (run on a machine with a real GPU: software
//                                                    rendering draws water and shadows wrongly)
//   node scripts/capture-landing-bg.mjs --time 0.4 --yaw 0.5 --x 0 --z 0   (time of day, camera, spot)
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const arg = (k, d) => (process.argv.includes(`--${k}`) ? Number(process.argv[process.argv.indexOf(`--${k}`) + 1]) : d);
const server = await createServer({ server: { port: 5197, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
page.setDefaultTimeout(300000);
await page.goto('http://127.0.0.1:5197/');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => window.__store);
await page.fill('input[placeholder="Your name"]', 'Guest');
await page.evaluate(() => window.__store.getState().setOnline(false));
await page.click('form button[type=submit]');
await page.waitForFunction(() => window.__game);
await page.evaluate(([t, yaw, x, z]) => {
  const st = window.__store.getState();
  st.setUi({ qualityMode: 'high', quality: 'high', hintOpen: false, dayNight: true, timeOfDay: t });
  window.__game.teleport(x, z, 0);
  window.__game.setYaw(yaw);
}, [arg('time', 0.4), arg('yaw', 0.5), arg('x', 0), arg('z', 0)]);
await page.addStyleTag({ content: '.pointer-events-none.absolute.inset-0.z-10{display:none!important}' });
await page.waitForTimeout(15000);
writeFileSync(new URL('../public/landing-bg.jpg', import.meta.url), await page.screenshot({ type: 'jpeg', quality: 88 }));
console.log('wrote public/landing-bg.jpg');
await browser.close();
await server.close();
