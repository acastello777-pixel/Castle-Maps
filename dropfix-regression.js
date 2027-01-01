// Regression: after the intro, 3D building tiles must not stay lifted.
// Checks vertex base attributes for more than 2 s after tiles load, in 3D,
// with and without ?holiday=nye.
const pw = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function sample(page) {
  return page.evaluate(() => {
    if (!window.map || !map.style || !map.style.sourceCaches) return { ready: false };
    const sc = map.style.sourceCaches.openmaptiles;
    if (!sc) return { ready: false };
    const lifted = [];
    let buildings = 0;
    const ids = new Set(sc.getRenderableIds());
    for (const id of Object.keys(sc._tiles)) ids.add(id);
    for (const id of ids) {
      const t = sc._tiles[id];
      if (!t) continue;
      const bk = t.buckets && t.buckets['3d-buildings'];
      if (!bk) continue;
      buildings++;
      const bd = bk.programConfigurations.programConfigurations['3d-buildings'].binders['fill-extrusion-base'];
      let mx = 0;
      if (bd.paintVertexArray && bd.paintVertexArray.float32) {
        const f = bd.paintVertexArray.float32;
        for (let j = 0; j < f.length; j++) if (f[j] > mx) mx = f[j];
      } else if (typeof bd.value === 'number') mx = bd.value;
      if (mx > 1) {
        const c = t.tileID.canonical;
        lifted.push(c.z + '/' + c.x + '/' + c.y + ':' + Math.round(mx));
      }
    }
    let paint = null;
    try { paint = map.getPaintProperty('3d-buildings', 'fill-extrusion-base'); } catch (e) {}
    return {
      ready: true,
      rev: !!window.CastleMapRevealDone,
      pitch: map.getPitch(),
      zoom: map.getZoom(),
      buildings,
      lifted,
      paintExpr: Array.isArray(paint) && JSON.stringify(paint).indexOf('feature-state') === -1
    };
  });
}

async function runCase(browser, query) {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    geolocation: { latitude: 25.7110, longitude: -80.4303 }, permissions: ['geolocation']
  });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('castle_maps_birthday_v1', '"skipped"');
      localStorage.setItem('castle_maps_game_intro_seen_v1', '1');
      localStorage.setItem('castle_maps_whatsnew_seen_v1', 'v68');
      localStorage.setItem('castle_maps_tour_v1', '1');
      localStorage.setItem('eink_last_coords_v1', JSON.stringify({ lon: -80.4303, lat: 25.7110 }));
    } catch (e) {}
  });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:' + process.env.CASTLE_PORT + '/index.html' + query, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.map && map.style && window.CastleMapRevealDone, null, { timeout: 40000 });
  const revealedAt = Date.now();
  const bad = [];
  const early = [];
  while (Date.now() - revealedAt < 2600) {
    const s = await sample(page);
    if (Date.now() - revealedAt > 2000 && ((s.lifted && s.lifted.length) || s.paintExpr)) early.push(s);
    await sleep(200);
  }
  if (early.length) bad.push({ early: early.slice(0, 3) });
  await page.evaluate(() => { try { isFollowing = false; } catch (e) {} map.jumpTo({ zoom: 14.4, pitch: 60, bearing: -15 }); });
  await sleep(800);
  await page.evaluate(() => map.panBy([260, -420], { duration: 700 }));
  await sleep(2200);
  await page.evaluate(() => map.panBy([-220, 180], { duration: 700 }));
  let sawBuildings = false;
  const start = Date.now();
  while (Date.now() - start < 4500) {
    const s = await sample(page);
    if (s.buildings) sawBuildings = true;
    if (s.lifted && s.lifted.length && Date.now() - revealedAt > 2000) bad.push({ t: Date.now() - start, lifted: s.lifted, paintExpr: s.paintExpr });
    if (s.paintExpr && Date.now() - revealedAt > 2000) bad.push({ t: Date.now() - start, paintExpr: true });
    await sleep(300);
  }
  const end = await sample(page);
  await ctx.close();
  const ok = sawBuildings && bad.length === 0 && end.pitch > 40;
  console.log(JSON.stringify({ query: query || '(none)', ok, sawBuildings, pitch: end.pitch, buildings: end.buildings, bad: bad.slice(0, 6) }));
  return ok;
}

(async () => {
  const browser = await pw.chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  let ok = true;
  for (const q of ['', '?holiday=nye']) {
    const pass = await runCase(browser, q);
    if (!pass) ok = false;
  }
  await browser.close();
  console.log(ok ? 'PASS dropfix-regression' : 'FAIL dropfix-regression');
  process.exit(ok ? 0 : 1);
})().catch(err => { console.error(err); process.exit(1); });
