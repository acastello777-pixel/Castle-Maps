// Assert newly loaded 3D tiles lift, then settle fully grounded.
const pw = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function runCase(browser, query) {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    geolocation: { latitude: 25.7110, longitude: -80.4303 }, permissions: ['geolocation']
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('castle_maps_birthday_v1', '"skipped"');
    localStorage.setItem('castle_maps_game_intro_seen_v1', '1');
    localStorage.setItem('castle_maps_whatsnew_seen_v1', 'v68');
    localStorage.setItem('castle_maps_tour_v1', '1');
    localStorage.setItem('eink_last_coords_v1', JSON.stringify({ lon: -80.4303, lat: 25.7110 }));
  });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:' + process.env.CASTLE_PORT + '/index.html' + query, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.CastleMapRevealDone, null, { timeout: 40000 });
  await sleep(400);
  await page.evaluate(() => { try { isFollowing = false; } catch (e) {} map.jumpTo({ zoom: 15.2, pitch: 60 }); });
  await sleep(1200);
  await page.evaluate(() => {
    window.__samples = [];
    window.__sampTimer = setInterval(() => {
      const sc = map.style.sourceCaches.openmaptiles;
      let mx = 0;
      for (const id of Object.keys(sc._tiles)) {
        const t = sc._tiles[id];
        const bk = t.buckets && t.buckets['3d-buildings'];
        if (!bk) continue;
        const bd = bk.programConfigurations.programConfigurations['3d-buildings'].binders['fill-extrusion-base'];
        const arr = bd.paintVertexArray && bd.paintVertexArray.float32;
        if (arr) for (let j = 0; j < arr.length; j++) if (arr[j] > mx) mx = arr[j];
      }
      window.__samples.push(Math.round(mx));
    }, 40);
    map.jumpTo({ center: [-80.405, 25.755] });
  });
  await sleep(3200);
  const samples = await page.evaluate(() => { clearInterval(window.__sampTimer); return window.__samples; });
  await ctx.close();
  const peak = Math.max(...samples, 0);
  const peakAt = samples.indexOf(peak);
  const after = samples.slice(peakAt);
  const descended = after.some(v => v < peak - 20);
  const end = samples.slice(-8);
  const grounded = end.length > 0 && end.every(v => v <= 1);
  const ok = peak >= 40 && descended && grounded;
  console.log(JSON.stringify({ query: query || '(none)', ok, peak, descended, grounded, samples }));
  return ok;
}

(async () => {
  const browser = await pw.chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  let ok = true;
  for (const q of ['', '?holiday=nye']) if (!(await runCase(browser, q))) ok = false;
  await browser.close();
  console.log(ok ? 'PASS dropfix-animation' : 'FAIL dropfix-animation');
  process.exit(ok ? 0 : 1);
})().catch(err => { console.error(err); process.exit(1); });
