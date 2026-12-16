const { test, expect } = require('@playwright/test');

const player = page => page.locator('.selected-work .music-player-shell');

async function openPortfolio(page, suffix = '?lang=en') {
  await page.goto('selected-works.html' + suffix);
  await expect(player(page)).toHaveCount(3);
  await expect(page.locator('.floating-lang-btn[data-lang="ja"]')).toBeVisible();
}

test('portfolio localizes in place, exposes real metadata and preserves artist credits', async ({ page }) => {
  await openPortfolio(page, '?lang=ja');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('h1')).toHaveText('作品選集');
  await expect(page.locator('.floating-lang-btn[data-lang="ja"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.selected-work h2')).toHaveText(['Affizieren', 'Orchid', 'He and Me']);
  await expect(page.locator('#affizieren .selected-version')).toHaveText('HazezZ 歌唱版');
  await expect(page.locator('#orchid')).toContainText('Haze_zzZ feat. 初音ミク');
  await expect(page.locator('#orchid a[href="https://vocadb.net/Al/57003"]')).toBeVisible();
  await expect(page.locator('.selected-live')).toContainText('IMAGES © JUN');
  await expect.poll(() => page.locator('.selected-work audio').evaluateAll(nodes => nodes.every(a => a.duration > 180 && Number.isFinite(a.duration)))).toBe(true);
  const metadata = await page.locator('.selected-work audio').evaluateAll(nodes => nodes.map(a => ({src: a.getAttribute('src'), duration: a.duration, preload: a.preload, paused: a.paused, autoplay: a.autoplay})));
  console.log('Verified full-length audio metadata:', metadata);
  expect(metadata.every(a => a.paused && !a.autoplay && a.preload === 'metadata')).toBe(true);
  expect(metadata[0].src).toContain('d535eae92e52004a1b3bdb88eca4f651.mp3');
  for (const lang of ['zh', 'en', 'ja']) {
    await page.locator(`.floating-lang-btn[data-lang="${lang}"]`).click();
    await expect(page).toHaveURL(new RegExp(`lang=${lang}`));
    await expect(page.locator(`.floating-lang-btn[data-lang="${lang}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.selected-work-detail').first()).toHaveAttribute('href', new RegExp(`lang=${lang === "ja" ? "en" : lang}`));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`lang=${lang}$`));
  }
  await expect(page.locator('link[hreflang="ja"]')).toHaveCount(1);
  expect(await page.locator('.selected-contact a[data-email-link]').getAttribute('href')).toMatch(/^mailto:/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('three full tracks share one player, support keyboard seeking and keep playing across language changes', async ({ page }) => {
  await openPortfolio(page);
  const audio = page.locator('.persistent-audio-element');
  const snapshot = () => audio.evaluate(a => ({
    time: a.currentTime, paused: a.paused, ready: a.readyState, seeking: a.seeking,
    buffered: Array.from({length: a.buffered.length}, (_, i) => [a.buffered.start(i), a.buffered.end(i)]),
    error: a.error?.message, network: a.networkState,
  }));
  await audio.evaluate(a => {
    for (const e of ['play','pause','playing','waiting','seeking','seeked','stalled','error','canplay','loadstart','suspend','emptied']) {
      a.addEventListener(e, () => console.log('PLAYBACK EVENT', e, a.currentTime, a.readyState, a.paused));
    }
  });
  page.on('console', m => { if (m.text().startsWith('PLAYBACK EVENT')) console.log(m.text()); });
  for (let i = 0; i < 3; i++) {
    const src = await page.locator('.selected-work audio').nth(i).evaluate(element => element.src);
    await player(page).nth(i).locator('button').click();
    await expect.poll(() => audio.evaluate((element, expected) => (
      element.currentSrc === expected && !element.paused && element.currentTime > .05
    ), src)).toBe(true);
    await expect.poll(() => page.locator('audio').evaluateAll(nodes => nodes.filter(a => !a.paused).length)).toBe(1);
    await expect(page.locator('.selected-work .is-playing')).toHaveCount(1);
    await expect(page.locator('.selected-player-status').nth(i)).toHaveText('Playing');
  }
  // Let the clock move away from zero so Home requests a real backward seek.
  await expect.poll(() => audio.evaluate(element => element.currentTime)).toBeGreaterThan(1);
  await audio.evaluate(element => {
    element.addEventListener('seeked', () => {
      element.dataset.testSeekTime = String(element.currentTime);
    }, { once: true });
  });
  await player(page).nth(2).locator('input[type=range]').press('Home');
  await expect.poll(() => audio.evaluate(element => ({
    seekTime: element.dataset.testSeekTime === undefined ? null : Math.round(Number(element.dataset.testSeekTime)),
    seeking: element.seeking,
    error: element.error?.message ?? null,
  })), { message: 'The keyboard seek completes at the start of the track' }).toEqual({ seekTime: 0, seeking: false, error: null });
  await expect.poll(() => audio.evaluate(element => element.currentTime), {
    message: 'Playback advances after the seek completes',
  }).toBeGreaterThan(.15);
  await expect(page.locator('.selected-player-status').nth(2)).toHaveText('Playing');

  const before = await audio.evaluate(element => element.currentTime);
  console.log('PLAYBACK before language', await snapshot());
  await page.locator('.floating-lang-btn[data-lang="ja"]').click();
  try {
    await expect(page.locator('.selected-player-status').nth(2)).toHaveText('再生中');
  } finally {
    console.log('PLAYBACK after language', await snapshot());
  }
  await expect.poll(() => audio.evaluate(element => element.currentTime)).toBeGreaterThan(before);
  await player(page).nth(2).locator('button').press('Space');
  await expect.poll(() => page.evaluate(() => window.ChronohazeShared.persistentAudioController.audio.paused)).toBe(true);
  await expect(page.locator('.selected-player-status').nth(2)).toHaveText('一時停止中');
  // Seeking another track before pressing play must not start audio automatically.
  await player(page).nth(0).locator('input[type=range]').press('End');
  expect(await page.evaluate(() => window.ChronohazeShared.persistentAudioController.audio.paused)).toBe(true);
});

test('no query uses saved site language, otherwise English, and page-swap entry loads page styles', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'zh-CN', ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await openPortfolio(page, '');
  await expect(page.locator('h1')).toHaveText('Selected Works');
  await page.locator('.floating-lang-btn[data-lang="ja"]').click();
  await page.goto('selected-works.html');
  await expect(page.locator('h1')).toHaveText('作品選集');
  await page.goto('music.html?lang=en');
  await expect(page.locator('.music-selected-works-link')).toBeVisible();
  await page.locator('.music-selected-works-link').click();
  await expect(player(page)).toHaveCount(3);
  await expect(page.locator('link[href*="selected-works.css"]')).toHaveCount(1);
  expect(await page.locator('.selected-work').first().evaluate(e => getComputedStyle(e).display)).toBe('grid');
  await context.close();
});


test('Japanese portfolio labels English destinations and preserves tuning credits', async ({ page }) => {
  await openPortfolio(page, '?lang=ja');
  await expect(page.locator('#orchid .selected-credits')).toContainText('ボーカロイド調声');
  await expect(page.locator('#he-and-me .selected-credits')).toContainText('ボーカロイド調声');
  await expect(page.locator('#affizieren .selected-credits')).not.toContainText('ボーカロイド調声');
  await expect(page.locator('.selected-work-detail')).toHaveText(Array(3).fill('作品詳細（英語）— 歌詞・クレジット・制作ノート'));
  await expect(page.locator('.selected-intro-copy')).toContainText('一貫して自ら手がけています。');
  const destinations = await page.locator('a[href]').evaluateAll(nodes => nodes.map(n => new URL(n.href)).filter(u => u.origin === location.origin && u.pathname.endsWith('.html') && u.pathname !== location.pathname).map(u => u.searchParams.get('lang')));
  expect(destinations.every(lang => lang === 'en')).toBe(true);
  await page.locator('#orchid .selected-work-detail').click();
  await expect(page).toHaveURL(/track-orchid\.html\?lang=en/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.music-detail-meta').filter({ hasText: 'Vocaloid tuning' })).toContainText('HazezZ');
});

test('collapsible lyrics default to each page language and keep per-track choices independent', async ({ page }) => {
  for (const lang of ['en', 'ja', 'zh']) {
    await openPortfolio(page, `?lang=${lang}`);
    await expect(page.locator('.selected-lyrics')).toHaveCount(3);
    await expect(page.locator('.selected-lyrics[open]')).toHaveCount(0);
    const summaries = {en:'Read lyrics & translations',ja:'歌詞を見る（日本語訳・中国語原文）',zh:'查看歌词与译文'};
    await expect(page.locator('.selected-lyrics summary').first()).toHaveText(summaries[lang]);
    for (const track of ['affizieren', 'orchid', 'he-and-me']) {
      const section = page.locator(`#${track} .selected-lyrics`);
      await section.locator('summary').press('Enter');
      await expect(section.locator(`[data-lyrics-lang="${lang}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(section.locator('.selected-lyrics-stanza').first()).toBeVisible();
      await expect(section.locator('.selected-lyrics-reading section h3')).toHaveText(['Part 1', 'Part 2']);
      await section.locator('[data-lyrics-lang="en"]').click();
      await expect(section.locator('.selected-lyrics-stanza').first()).toBeVisible();
      await expect(section.locator('.selected-lyrics-stanza').first()).toContainText('\n');
      await section.locator('summary').press('Enter');
    }
    await expect(page).toHaveURL(new RegExp(`lang=${lang}$`));
  }
});

test('lyric disclosure and translation switches preserve the active audio and manual lyric language', async ({ page }) => {
  await openPortfolio(page, '?lang=ja');
  await player(page).first().locator('button').click();
  await expect.poll(() => page.evaluate(() => window.ChronohazeShared.persistentAudioController.audio.currentTime)).toBeGreaterThan(.2);
  const initial = await page.evaluate(() => {
    const a = window.ChronohazeShared.persistentAudioController.audio;
    window.__lyricsAudioIdentity = a;
    return {src:a.src,time:a.currentTime};
  });
  const lyrics = page.locator('#affizieren .selected-lyrics');
  await lyrics.locator('summary').click();
  await expect(lyrics.locator('.selected-lyrics-caption')).toHaveText('歌詞の日本語訳');
  await expect(lyrics.locator('.selected-lyrics-stanza').first()).toContainText('私の記憶は退屈な映画のよう');
  for (const lang of ['zh','en','ja']) {
    await lyrics.locator(`[data-lyrics-lang="${lang}"]`).click();
    await expect(lyrics.locator('.selected-lyrics-stanza').first()).toBeVisible();
  }
  await page.locator('.floating-lang-btn[data-lang="en"]').click();
  await expect(lyrics.locator('[data-lyrics-lang="ja"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#orchid [data-lyrics-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  await lyrics.locator('summary').click();
  const current = await page.evaluate(() => {
    const a = window.ChronohazeShared.persistentAudioController.audio;
    return {same:a === window.__lyricsAudioIdentity,src:a.src,time:a.currentTime,paused:a.paused};
  });
  expect(current.same).toBe(true);
  expect(current.src).toBe(initial.src);
  expect(current.time).toBeGreaterThanOrEqual(initial.time);
  expect(current.paused).toBe(false);
  await expect(page.locator('.selected-work .is-playing')).toHaveCount(1);
});

test('fresh private context opens Japanese lyrics on mobile with working detail links and resources', async ({ browser, browserName, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'en-GB', viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true });
  const errors = [];
  const origin = new URL(baseURL).origin;
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    // Playwright's macOS WebKit can log missing native media-control icons.
    // These browser-owned blob resources are unrelated to site resources.
    if (browserName === 'webkit' && !message.location().url && /^Button failed to load, iconName = (?:invalid|pip|airplay)-placard, layoutTraits = \[MacOSLayoutTraits Inline\], src = blob:/.test(message.text())) return;
    errors.push(message.text());
  });
  page.on('response', response => {
    if (new URL(response.url()).origin === origin && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', request => {
    const failure = request.failure()?.errorText || '';
    // WebKit cancels metadata range requests on navigation or once it has
    // enough metadata. Match its equivalent of Chromium's ERR_ABORTED only
    // for media; HTTP errors and other failed resources still fail the test.
    const isAudioRequest = request.resourceType() === 'media' || request.headers()['sec-fetch-dest'] === 'audio';
    if (browserName === 'webkit' && isAudioRequest && /^(?:Load request cancelled|cancelled)$/.test(failure)) return;
    if (new URL(request.url()).origin === origin && !failure.includes('ERR_ABORTED')) errors.push(`${failure} ${request.url()}`);
  });
  try {
    expect(await context.cookies()).toEqual([]);
    await openPortfolio(page, '?lang=ja');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.locator('.selected-lyrics-intro')).toHaveText('歌詞は主に中国語で、一部に英語を使用しています。日本語訳・英訳もご覧いただけます。');
    await expect(page.locator('.selected-lyrics[open]')).toHaveCount(0);
    for (const track of ['affizieren', 'orchid', 'he-and-me']) {
      const lyrics = page.locator(`#${track} .selected-lyrics`);
      await lyrics.locator('summary').click();
      await expect(lyrics.locator('[data-lyrics-lang="ja"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(lyrics.locator('.selected-lyrics-caption')).toHaveText('歌詞の日本語訳');
      for (const lang of ['zh', 'en', 'ja']) {
        await lyrics.locator(`[data-lyrics-lang="${lang}"]`).click();
        await expect(lyrics.locator('.selected-lyrics-stanza').first()).toBeVisible();
        await expect(lyrics.locator('.selected-lyrics-reading section h3')).toHaveText(['Part 1', 'Part 2']);
        await expect(lyrics.locator('.selected-lyrics-status')).toBeEmpty();
        await expect(lyrics.locator('.selected-lyrics-pending')).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      await lyrics.locator('summary').click();
    }
    await expect.poll(() => page.locator('.selected-work audio').evaluateAll(nodes => nodes.every(a => a.readyState >= 1 && Number.isFinite(a.duration) && !a.error))).toBe(true);
    for (const [track, route] of [['affizieren', 'track-04'], ['orchid', 'track-orchid'], ['he-and-me', 'track-02']]) {
      await page.locator(`#${track} .selected-work-detail`).click();
      await expect(page).toHaveURL(new RegExp(`${route}\\.html\\?lang=en$`));
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('h1')).toHaveText(track === 'he-and-me' ? 'He and Me' : track === 'affizieren' ? 'Affizieren' : 'Orchid');
      await openPortfolio(page, '?lang=ja');
    }
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
