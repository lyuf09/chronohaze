const { test, expect } = require("@playwright/test");

const MOBILE_PROJECTS = new Set([
  "iphone13",
  "iphone16",
  "iphone16promax",
  "iphone16promax-landscape",
]);

function isMobileProject(testInfo) {
  return MOBILE_PROJECTS.has(testInfo.project.name);
}

function trackPageErrors(page) {
  const errors = [];
  const onPageError = (err) => {
    errors.push(String(err && err.message ? err.message : err));
  };
  page.on("pageerror", onPageError);
  Object.defineProperty(errors, "stop", {
    value: () => page.off("pageerror", onPageError),
  });
  return errors;
}

async function waitForCriticalLoaderRelease(page) {
  await page.waitForFunction(() => {
    return !document.documentElement.classList.contains("chronohaze-critical-loading");
  });
}

test("English-only reflection keeps its language and article metadata through page swaps", async ({ page }) => {
  await page.goto("index.html?lang=zh");
  await page.getByRole("link", { name: "When Proofs Are No Longer the Bottleneck", exact: true }).click();
  await expect(page.locator("article.research-reflection")).toBeVisible();
  await expect(page.locator("article.research-reflection")).toHaveAttribute("lang", "en");
  await expect(page.locator('.reflection-body p').last()).toHaveText("As for mathematical research, I'm still genuinely excited about what comes next.");
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute("content", "2026-10-08");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
  await expect(page.locator('meta[property="article:tag"]')).toHaveCount(3);
  await expect(page.locator('link[hreflang="zh-CN"]')).toHaveCount(0);
  await expect(page.locator('link[hreflang="en"]')).toHaveCount(1);
  await page.locator('.math-post-hub-links a').click();
  await expect(page.locator('#notes-archive .math-card').first()).toContainText("When Proofs Are No Longer the Bottleneck");
  await expect(page.locator('link[hreflang="zh-CN"]')).toHaveCount(1);
  await expect(page.locator('meta[property="article:published_time"]')).toHaveCount(0);
});

test("home page renders hero and player shell", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("index.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator("body.home-body")).toBeVisible();
  await expect(page.locator(".hero-portrait")).toBeVisible();
  await expect(page.locator("#playerShell")).toBeVisible();
  await expect(page.locator("#audioToggle")).toHaveAttribute(
    "aria-label",
    "播放或暂停精选音频"
  );
  await expect(page.locator(".identity-panel-creative #playerShell")).toHaveCount(1);
  await expect(page.locator("#playerTime")).not.toHaveText(/^$/);
  await expect(page.locator("#selected-evidence")).toBeVisible();
  await expect(page.locator("#selected-evidence .selected-evidence-card")).toHaveCount(3);
  await expect(
    page.locator(".selected-evidence-card > .selected-evidence-status + h3")
  ).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "当前工作" })).toBeVisible();
  await expect(page.locator(".selected-evidence-status")).toHaveText([
    "已发表 · AFP · 2026",
    "已发表 · AFP · 2026",
    "进行中 · 合作研究",
  ]);
  await expect(page.getByRole("heading", { name: "Isabelle/HOL 中的光滑凸优化一阶方法" })).toBeVisible();
  await expect(page.locator(".selected-evidence-card").nth(0)).toContainText("投影几何、投影梯度映射、收敛证书与强凸条件下的线性收敛率");
  await expect(page.getByRole("heading", { name: "基数约束子模最大化的贪心算法" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "网络定位中的二阶几何" })
  ).toBeVisible();
  await expect(page.locator(".selected-evidence-card").nth(2)).toContainText(
    "与 Shoham Sabach、Owen Li 合作研究网络结构与二阶几何；我与 Owen 共同承担理论推导和数值实验。"
  );
  await expect(page.locator(".identity-panel-math")).toContainText("学术身份 · FEIER LYU");
  await expect(page.locator(".identity-panel-creative")).toContainText("创作身份 · HAZEZZ");
  await expect(page.locator("#now")).toContainText("StochasticGreedy / Isabelle/HOL");
  await expect(page.locator("#now")).toContainText("新乐队 / 贝斯");
  await expect(page.locator("#now")).toContainText("Kaleidoscope / EP");
  await expect(page.locator("#selected-evidence")).not.toContainText("Current research");
  await expect(page.locator("#welcome")).not.toContainText("Music & Image");
  await expect(page.locator("#now")).not.toContainText("Network localization & nonconvex optimization");
  await expect(page.locator("#homeMathPreview")).toHaveCount(0);
  await expect(page.locator("#now")).not.toContainText("正式发表于 AFP");
  await expect(page.locator(".hero-authority-line")).toHaveText(
    "University of Edinburgh, BSc Mathematics · Cornell University Exchange · Expected Graduation 2027"
  );
  await expect(page.locator(".hero-research-signal")).toHaveText(
    "两项 Archive of Formal Proofs 形式化成果，均为唯一作者。"
  );
  await expect(page.locator(".hero-academic-links .hero-academic-link")).toHaveText([
    "学术",
    "下载 CV（PDF）",
    "精选工作",
    "个人档案",
    "GitHub",
  ]);
  const evidenceStatusFontSize = await page
    .locator(".selected-evidence-status")
    .first()
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  expect(evidenceStatusFontSize).toBeGreaterThanOrEqual(10.5);
  await expect(page.locator(".home-footer [data-i18n='footerCopy']")).toContainText(
    "由 GitHub Pages 托管"
  );
  await expect(page.locator("main")).not.toContainText("2005 年出生");
  await expect(page.locator("#welcome")).toContainText("这里记录我的数学研究、音乐制作与摄影");
  await expect(page.locator('link[rel="preload"][as="image"]')).toHaveAttribute(
    "imagesrcset",
    /hero_portrait-600\.webp 600w.*hero_portrait-960\.webp 960w.*hero_portrait-1600\.webp 1600w/
  );
  await expect(page.locator('link[rel="preload"][as="image"]')).toHaveAttribute(
    "imagesizes",
    /max-width: 640px/
  );

  expect(errors).toEqual([]);
});

test("English home uses the Latin subset and exposes keyboard and pointer targets", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "single-browser typography and target regression");
  const fontRequests = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") {
      fontRequests.push(request.url());
    }
  });

  await page.goto("index.html?lang=en", { waitUntil: "networkidle" });
  await waitForCriticalLoaderRelease(page);
  await page.evaluate(() => document.fonts.ready);

  const bodyFamily = await page.locator("body").evaluate(
    (node) => window.getComputedStyle(node).fontFamily
  );
  expect(bodyFamily).toContain("Chronohaze Sans Latin");
  expect(bodyFamily).not.toContain("Chronohaze Sans SC");
  expect(fontRequests.some((url) => url.endsWith("/noto-sans-latin.woff2"))).toBe(true);
  expect(fontRequests.some((url) => /chronohaze-(?:sans|serif)-sc\.woff2/.test(url))).toBe(false);
  await expect(page.locator('link[rel="preload"][href*="-sc.woff2"]')).toHaveCount(0);

  await page.keyboard.press("Tab");
  const skipLink = page.locator(".skip-link");
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  const skipBox = await skipLink.boundingBox();
  expect(skipBox.height).toBeGreaterThanOrEqual(44);

  const player = page.locator("#audioToggle");
  await player.scrollIntoViewIfNeeded();
  await expect(player.locator("xpath=ancestor::*[@data-reveal][1]")).toHaveClass(/is-visible/);
  const playerBox = await player.boundingBox();
  expect(playerBox.width).toBeGreaterThanOrEqual(44);
  expect(playerBox.height).toBeGreaterThanOrEqual(44);

  const copyButton = page.locator(".home-footer .obf-email-copy");
  await copyButton.scrollIntoViewIfNeeded();
  const copyBox = await copyButton.boundingBox();
  expect(copyBox.width).toBeGreaterThanOrEqual(44);
  expect(copyBox.height).toBeGreaterThanOrEqual(44);
});

test("analytics footer control opts out, clears cookies, and persists the choice", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "single-browser analytics privacy regression");
  const tagRequests = [];
  await page.addInitScript(() => {
    try {
      if (window.sessionStorage.getItem("chronohaze-analytics-test-ready") !== "1") {
        window.localStorage.removeItem("chronohaze-analytics");
        window.sessionStorage.setItem("chronohaze-analytics-test-ready", "1");
      }
    } catch (_err) {}
    try {
      Object.defineProperty(Navigator.prototype, "doNotTrack", {
        configurable: true,
        get: () => null,
      });
    } catch (_err) {}
  });
  await page.route("https://www.googletagmanager.com/gtag/js**", async (route) => {
    tagRequests.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "window.__chronohazeTestGoogleTagLoaded = true;",
    });
  });

  await page.goto("policy.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await page.waitForFunction(() => !!window.__chronohazeAnalytics);
  const control = page.locator("[data-analytics-control]");
  await expect(control).toHaveText("Analytics: On · Turn off");
  await expect(page.getByRole("heading", { name: "2. Analytics, Cookies & Local Storage" })).toBeVisible();
  await expect(page.locator('[data-lang-block="en"]')).toContainText(
    "Analytics is enabled by default and is not used for advertising, personalization, or cross-site profiling."
  );
  await expect(page.locator('[data-lang-block="en"]')).toContainText(
    "Search state and recent search terms are stored only in this browser and can be removed using “Clear history.”"
  );
  await expect(page.locator('[data-lang-block="en"]')).toContainText(
    "Temporary audio playback state is stored under chronohaze:persistent-audio:v1 in session storage and normally expires when the browser session ends."
  );
  await expect(page.locator('[data-lang-block="en"]')).not.toContainText(
    "Continued use of this website means"
  );

  await page.evaluate(() => window.__chronohazeAnalytics.load());
  await expect.poll(() => tagRequests.length).toBe(1);
  const initialCommands = await page.evaluate(() =>
    window.dataLayer.map((entry) => Array.from(entry))
  );
  const privacySet = initialCommands.find((entry) => entry[0] === "set");
  const config = initialCommands.find((entry) => entry[0] === "config");
  expect(privacySet[1]).toMatchObject({
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  expect(config[2]).toMatchObject({
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: 90 * 24 * 60 * 60,
  });

  await page.evaluate(() => {
    document.cookie = "_ga=test-client; path=/";
    document.cookie = "_ga_TEST=test-session; path=/";
  });
  await control.locator("[data-analytics-toggle]").click();
  await expect(control).toHaveText("Analytics: Off · Turn on");
  const optedOut = await page.evaluate(() => ({
    preference: window.localStorage.getItem("chronohaze-analytics"),
    disabled: window["ga-disable-G-JWZY2TVYFZ"],
    cookies: document.cookie,
    commands: window.dataLayer.map((entry) => Array.from(entry)),
  }));
  expect(optedOut.preference).toBe("off");
  expect(optedOut.disabled).toBe(true);
  expect(optedOut.cookies).not.toContain("_ga=");
  expect(optedOut.cookies).not.toContain("_ga_TEST=");
  expect(optedOut.commands.at(-1)).toEqual([
    "consent",
    "update",
    expect.objectContaining({ analytics_storage: "denied" }),
  ]);

  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await page.waitForFunction(() => !!window.__chronohazeAnalytics);
  const homeControl = page.locator("[data-analytics-control]");
  await expect(homeControl).toHaveText("Analytics: Off · Turn on");
  await page.evaluate(() => window.__chronohazeAnalytics.load());
  await page.waitForTimeout(100);
  expect(tagRequests).toHaveLength(1);
  expect(await page.locator("#chronohaze-google-tag").count()).toBe(0);

  await homeControl.locator("[data-analytics-toggle]").click();
  await expect(homeControl).toHaveText("Analytics: On · Turn off");
  await expect(page.locator("#chronohaze-google-tag")).toHaveCount(1);
  await expect.poll(() => tagRequests.length).toBe(2);
  const optedIn = await page.evaluate(() => ({
    preference: window.localStorage.getItem("chronohaze-analytics"),
    disabled: window["ga-disable-G-JWZY2TVYFZ"],
  }));
  expect(optedIn).toEqual({ preference: "on", disabled: false });

  await page.locator('.home-footer-policy a[href="policy.html"]').click();
  await page.waitForURL(/policy\.html/);
  const swappedControl = page.locator("[data-analytics-control]");
  await expect(swappedControl).toHaveText("Analytics: On · Turn off");
  await swappedControl.locator("[data-analytics-toggle]").click();
  await expect(swappedControl).toHaveText("Analytics: Off · Turn on");
  expect(await page.evaluate(() => window.localStorage.getItem("chronohaze-analytics"))).toBe("off");
});

test("page navigation cancels pending image metadata without trying stale fallback URLs", async ({ page }) => {
  const errors = trackPageErrors(page);
  const requests = [];
  let pending;
  await page.route("**/assets/data/image-variants.json", async (route) => {
    requests.push(route.request().url());
    if (requests.length === 1) {
      pending = route;
      return;
    }
    await route.continue();
  });
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await expect.poll(() => !!pending).toBe(true);
  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".music-room-shell").first()).toBeVisible();
  await pending.abort().catch(() => {});
  await expect.poll(() => requests.length).toBe(2);
  // Exercise another navigation so callbacks from the old document have settled.
  await page.goto("math.html?lang=en", { waitUntil: "load" });
  await expect(page.locator(".math-fractal-highlight")).toBeVisible();
  expect(requests.every((url) => new URL(url).pathname === "/chronohaze/assets/data/image-variants.json")).toBe(true);
  expect(errors).toEqual([]);
});

test("bare home URL defaults to English and releases the critical loader at DOM ready", async ({ page }) => {
  const errors = trackPageErrors(page);

  await page.goto("index.html?lang=zh", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    window.localStorage.setItem("siteLang", "zh");
    window.localStorage.setItem("chronohaze-lang", "zh");
  });

  await page.goto("index.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).not.toHaveClass(/chronohaze-critical-loading/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('.lang-btn[data-lang="en"]')).toHaveClass(/active/);
  await expect(page.locator(".hero-kicker")).toHaveText("Origin / Chronohaze");
  await expect(page.locator(".selected-evidence-status")).toHaveText([
    "PUBLISHED · AFP · 2026",
    "PUBLISHED · AFP · 2026",
    "ONGOING · JOINT RESEARCH",
  ]);
  await expect(page.getByRole("heading", { name: "First-Order Methods for Smooth Convex Optimization in Isabelle/HOL" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Greedy Algorithms for Cardinality-Constrained Submodular Maximization" })).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Second-Order Geometry in Network Localization",
    })
  ).toBeVisible();
  await expect(page).toHaveURL(/[?&]lang=en(?:&|$)/);
  await expect(page).toHaveTitle(
    "Feier Lyu | Optimization & Formal Verification"
  );

  expect(errors).toEqual([]);
});

test("compact desktop home keeps portrait, identity, and actions in the first viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "exact desktop-fold geometry check");
  const errors = trackPageErrors(page);

  await page.setViewportSize({ width: 1363, height: 936 });
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const geometry = await page.evaluate(() => {
    const box = (selector) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    };
    return {
      left: box(".hero-left"),
      right: box(".hero-right"),
      heading: box(".hero-right h1"),
      links: box(".hero-academic-links"),
      contact: box(".contact-btn"),
      researchSignal: box(".hero-research-signal"),
    };
  });

  expect(geometry.left).not.toBeNull();
  expect(geometry.right.left).toBeGreaterThanOrEqual(geometry.left.right - 2);
  expect(geometry.right.top).toBeLessThan(geometry.left.bottom);
  expect(geometry.heading.top).toBeGreaterThanOrEqual(70);
  expect(geometry.heading.bottom).toBeLessThan(936);
  expect(geometry.links.bottom).toBeLessThan(936);
  expect(geometry.contact.bottom).toBeLessThan(936);
  expect(geometry.researchSignal.bottom).toBeLessThan(936);

  expect(errors).toEqual([]);
});

test("mobile home keeps the portrait clear and moves the decorative logo into the menu drawer", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "deterministic mobile portrait check");
  const errors = trackPageErrors(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".hero-mobile-evidence")).toHaveCount(0);
  await expect(page.locator(".hero-authority-line")).toBeVisible();
  await expect(page.locator('.hero-academic-link[href*="github.com"]')).toBeVisible();
  const floatingLogo = page.locator(".floating-site-logo");
  await expect(floatingLogo).toBeHidden();
  await expect(floatingLogo).toHaveAttribute("data-mobile-anchor", "menu");
  await expect(floatingLogo).toHaveAttribute("aria-hidden", "true");
  await expect(floatingLogo).not.toHaveAttribute("role", "button");
  await expect(page.locator(".site-share-shell")).toBeHidden();
  const drawerLogo = page.locator(".drawer-logo-decoration");
  await expect(drawerLogo).toBeHidden();

  const mobileGeometry = await page.evaluate(() => {
    const frame = document.querySelector(".hero-portrait-frame")?.getBoundingClientRect();
    const portrait = document.querySelector(".hero-portrait")?.getBoundingClientRect();
    const visibleQuickLinks = Array.from(document.querySelectorAll(".hero-academic-link")).filter(
      (link) => window.getComputedStyle(link).display !== "none"
    );
    return {
      frame,
      portrait,
      visibleQuickLinks: visibleQuickLinks.length,
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
  expect(mobileGeometry.portrait.top).toBeGreaterThanOrEqual(mobileGeometry.frame.top);
  expect(mobileGeometry.portrait.bottom).toBeLessThanOrEqual(mobileGeometry.frame.bottom + 10.5);
  expect(mobileGeometry.visibleQuickLinks).toBe(5);
  expect(mobileGeometry.scrollWidth).toBeLessThanOrEqual(mobileGeometry.viewport);

  await page.locator(".menu-open").click();
  await expect(drawerLogo).toBeVisible();
  await expect(drawerLogo.locator("img")).toBeVisible();
  expect(errors).toEqual([]);
});

test("touch home retains education and GitHub identity links", async ({ page }, testInfo) => {
  test.skip(!isMobileProject(testInfo), "touch-device visibility regression");
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".hero-authority-line")).toBeVisible();
  await expect(page.locator('.hero-academic-link[href*="github.com"]')).toBeVisible();
});

test("home keeps core first-view content readable outside the reveal sequence", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "first-view reveal contract check");
  const errors = trackPageErrors(page);

  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const revealContract = await page.evaluate(() => {
    const selectors = [
      ".home-brand",
      ".lang-pill",
      ".menu-open",
      ".hero-kicker",
      ".hero-right h1",
      ".hero-role-line",
      ".hero-authority-line",
      ".hero-research-signal",
      ".hero-academic-module",
      ".contact-btn",
    ];
    return {
      core: selectors.map((selector) => {
        const node = document.querySelector(selector);
        const style = node ? window.getComputedStyle(node) : null;
        return {
          selector,
          exists: Boolean(node),
          reveal: node ? node.hasAttribute("data-reveal") : null,
          opacity: style ? Number(style.opacity) : null,
          visibility: style ? style.visibility : null,
        };
      }),
      portraitReveal: document.querySelector(".hero-portrait")?.getAttribute("data-reveal"),
    };
  });

  revealContract.core.forEach((item) => {
    expect(item.exists, item.selector).toBe(true);
    expect(item.reveal, item.selector).toBe(false);
    expect(item.opacity, item.selector).toBe(1);
    expect(item.visibility, item.selector).toBe("visible");
  });
  expect(revealContract.portraitReveal).toBe("zoom");
  expect(errors).toEqual([]);
});

test("floating logo uses a genuinely dark mark over declared light surfaces", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop and responsive contrast regression check");

  const errors = trackPageErrors(page);
  await page.goto("index.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const logo = page.locator(".floating-site-logo");
  await expect(logo).toBeVisible();
  await expect(logo).toHaveClass(/is-contrast-ready/);

  async function placeLogoOver(selector) {
    await page.evaluate((targetSelector) => {
      const target = document.querySelector(targetSelector);
      const logoNode = document.querySelector(".floating-site-logo");
      if (!target || !logoNode) return;
      const targetRect = target.getBoundingClientRect();
      const logoRect = logoNode.getBoundingClientRect();
      const targetY = Math.min(
        targetRect.bottom - Math.min(24, targetRect.height / 4),
        targetRect.top + targetRect.height / 2
      );
      const logoY = logoRect.top + logoRect.height / 2;
      window.scrollBy(0, targetY - logoY);
    }, selector);
  }

  await placeLogoOver(".hero-right");
  await expect.poll(async () => logo.evaluate((node) => node.classList.contains("is-contrast"))).toBe(true);
  await expect(logo.locator("img")).toHaveCSS("filter", /brightness\(0\)/);

  await placeLogoOver(".identity-panel-creative");
  await expect.poll(async () => logo.evaluate((node) => node.classList.contains("is-contrast"))).toBe(false);

  await page.evaluate(() => {
    const overlay = document.createElement("div");
    overlay.dataset.logoSamplingOverlay = "";
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:transparent";
    document.body.appendChild(overlay);
  });
  await placeLogoOver(".home-footer");
  await expect.poll(async () => logo.evaluate((node) => node.classList.contains("is-contrast"))).toBe(true);
  await page.evaluate(() => document.querySelector("[data-logo-sampling-overlay]")?.remove());

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(logo).toBeHidden();
  await expect(logo).toHaveAttribute("data-mobile-anchor", "menu");
  await expect(page.locator(".site-share-shell")).toBeHidden();
  await page.locator(".menu-open").click();
  await expect(page.locator(".drawer-logo-decoration img")).toBeVisible();

  expect(errors).toEqual([]);
});

test("floating logo samples CSS gradients on non-home pages without a white flash", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop gradient contrast regression check");
  const errors = trackPageErrors(page);

  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  const logo = page.locator(".floating-site-logo");

  const initialState = await logo.evaluate((node) => ({
    ready: node.classList.contains("is-contrast-ready"),
    opacity: Number(window.getComputedStyle(node).opacity),
  }));
  expect(initialState.ready || initialState.opacity === 0).toBe(true);

  await page.evaluate(() => {
    const gradient = document.createElement("div");
    gradient.id = "logo-gradient-test-surface";
    gradient.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:60",
      "background:linear-gradient(135deg,#ffffff 0%,#e4eaf2 100%)",
    ].join(";");
    document.body.appendChild(gradient);
    window.dispatchEvent(new Event("resize"));
  });
  await expect(logo).toBeVisible();
  await expect(logo).toHaveClass(/is-contrast-ready/);
  await expect.poll(async () => logo.evaluate((node) => node.classList.contains("is-contrast"))).toBe(true);

  await page.evaluate(() => {
    const gradient = document.querySelector("#logo-gradient-test-surface");
    gradient.style.background = "radial-gradient(circle at 72% 78%,#27303d 0%,#0b0f16 100%)";
    window.dispatchEvent(new Event("resize"));
  });
  await expect.poll(async () => logo.evaluate((node) => node.classList.contains("is-contrast"))).toBe(false);

  expect(errors).toEqual([]);
});

test("home drawer keeps state, focus, and Escape handling in sync", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const openButton = page.locator("#openMenu");
  const closeButton = page.locator("#closeMenu");
  const drawer = page.locator("#drawer");
  const backdrop = page.locator("#backdrop");

  await openButton.click();
  await expect(openButton).toHaveAttribute("aria-expanded", "true");
  await expect(drawer).toHaveClass(/(?:^|\s)open(?:\s|$)/);
  await expect(drawer).toHaveAttribute("aria-hidden", "false");
  await expect(backdrop).toBeVisible();
  await expect(closeButton).toBeFocused();
  await expect(drawer.locator(".drawer-nav > a")).toHaveText([
    "Home",
    "Academic",
    "Profile",
    "Search",
  ]);
  await expect(drawer.locator(".drawer-studio-label")).toHaveText("Studio");
  await expect(drawer.locator(".drawer-studio-links a")).toHaveText([
    "Music",
    "Photography",
  ]);

  await page.keyboard.press("Escape");
  await expect(openButton).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).not.toHaveClass(/(?:^|\s)open(?:\s|$)/);
  await expect(drawer).toHaveAttribute("aria-hidden", "true");
  await expect(backdrop).toBeHidden();
  await expect(openButton).toBeFocused();
  expect(errors).toEqual([]);
});

test("home hero keeps localized Chinese and English copy", async ({ page }) => {
  const errors = trackPageErrors(page);

  await page.goto("index.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".hero-kicker")).toHaveText("起点 / Chronohaze");
  await expect(page.locator(".hero-primary-name")).toHaveText("Feier Lyu");
  await expect(page.locator(".hero-secondary-name")).toHaveText("Fay");
  await expect(page.locator(".hero-role-line")).toHaveText(
    "OPTIMIZATION · FORMAL VERIFICATION · MACHINE-CHECKED MATHEMATICS"
  );
  await expect(page.locator(".hero-poetic-line")).toHaveText("在时间的薄雾里，为复杂性寻找结构。");
  await expect(page.locator(".hero-identity-line")).toHaveText(
    "我研究优化与形式化验证；也以 HazezZ 的名义写作、制作音乐与摄影。"
  );
  await expect(page.locator(".hero-world-line")).toHaveCount(0);
  await expect(page.locator(".hero-authority-line")).toHaveText(
    "University of Edinburgh, BSc Mathematics · Cornell University Exchange · Expected Graduation 2027"
  );
  await expect(page.locator(".hero-research-signal")).toHaveText(
    "两项 Archive of Formal Proofs 形式化成果，均为唯一作者。"
  );
  await expect(page.locator('.hero-academic-link[href="assets/Feier-Lyu-CV.pdf"]')).toHaveText("下载 CV（PDF）");
  await expect(page.locator('.hero-academic-link[href="projects.html"]')).toHaveText("精选工作");
  await expect(page.locator('.hero-academic-link[href="cv.html"]')).toHaveText("个人档案");
  await expect(page.locator('[data-i18n="nowCard1Body"]')).toHaveText(
    "未发表扩展：已完成概率语义连接与期望近似证明，并建立预言机调用次数界；当前重点是实现改进、实验评估与论文范围整理。最新实现尚未公开。"
  );
  await expect(page.locator('[data-i18n="nowCard2Body"]')).toHaveText(
    "最近加入了两个新乐队：remonko cake（柠檬籽蛋糕）和 the biscuit tin collective，都是担任贝斯手：）最近把更多时间放在贝斯和乐队排练上。"
  );
  await expect(page.locator('[data-i18n="nowCard3Body"]')).toHaveText(
    "最近正在写一张音乐小说 EP，叫《Kaleidoscope》。"
  );
  await expect(page.locator('[data-i18n="nowTitle"]')).toHaveText("近况 / 2026年10月");

  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".hero-kicker")).toHaveText("Origin / Chronohaze");
  await expect(page.locator(".hero-primary-name")).toHaveText("Feier Lyu");
  await expect(page.locator(".hero-secondary-name")).toHaveText("Fay");
  await expect(page.locator(".hero-role-line")).toHaveText(
    "OPTIMIZATION · FORMAL VERIFICATION · MACHINE-CHECKED MATHEMATICS"
  );
  await expect(page.locator(".hero-poetic-line")).toHaveText(
    "In the haze of time, I look for structure in complexity."
  );
  await expect(page.locator(".hero-identity-line")).toHaveText(
    "I work on optimization and formal verification. As HazezZ, I write and produce music and make photographs."
  );
  await expect(page.locator(".hero-world-line")).toHaveCount(0);
  await expect(page.locator('[data-i18n="nowTitle"]')).toHaveText("Now / October 2026");
  await expect(page.locator('[data-i18n="nowCard1Body"]')).toHaveText(
    "Unpublished extension: the probability-semantics connection and expected approximation guarantee are established, along with oracle-cost bounds. Current work focuses on implementation improvements, experimental evaluation, and defining the paper scope. The latest implementation is not yet public."
  );
  await expect(page.locator('[data-i18n="nowCard2Body"]')).toHaveText(
    "I’ve recently joined two new bands, remonko cake and the biscuit tin collective, both on bass :) Lately I’ve been spending more time on bass and band rehearsals."
  );
  await expect(page.locator('[data-i18n="nowCard3Body"]')).toHaveText(
    "I’m currently writing Kaleidoscope, an EP combining music and fiction."
  );
  await expect(page.locator(".hero-authority-line")).toHaveText(
    "University of Edinburgh, BSc Mathematics · Cornell University Exchange · Expected Graduation 2027"
  );
  await expect(page.locator(".hero-research-signal")).toHaveText(
    "Sole author of two entries in the Archive of Formal Proofs."
  );
  await expect(page.locator("main")).not.toContainText("Born in 2005");
  await expect(page.getByRole("heading", { name: "Research Snapshot" })).toBeVisible();
  await expect(page.locator(".selected-evidence-card").nth(2)).toContainText(
    "With Shoham Sabach and Owen Li, I study network structure and second-order geometry. Owen and I share theoretical derivations and numerical experiments."
  );
  await expect(page.locator(".hero-portrait")).toHaveAttribute("alt", "Portrait of Feier Lyu (HazezZ)");
  await expect(page.locator(".now-grid")).toHaveAttribute(
    "aria-label",
    "Current research and studio work in October 2026"
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Mathematics BSc student at the University of Edinburgh/
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Feier Lyu | Optimization & Formal Verification"
  );
  await expect(page).toHaveURL(/[?&]lang=en(?:&|$)/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /[?&]lang=en$/);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /[?&]lang=en$/);
  await expect(page.locator('.home-footer-policy a[href="accessibility.html"]')).toHaveText(
    "Accessibility"
  );

  await page.locator('.lang-btn[data-lang="zh"]').click();
  await expect(page).toHaveURL(/[?&]lang=zh(?:&|$)/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /[?&]lang=zh$/);

  expect(errors).toEqual([]);
});

test("English page transitions keep the loading feedback in English", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const loaderCopy = await page.evaluate(() => {
    const target = new URL("policy.html?lang=en", window.location.href).href;
    window.ChronohazeShared.navigateWithPageSwap(target);
    const loader = document.querySelector(".chronohaze-loader");
    return {
      lang: loader && loader.getAttribute("lang"),
      status: loader && loader.querySelector(".chronohaze-loader__status")?.textContent,
      title: loader && loader.querySelector(".chronohaze-loader__title")?.textContent,
      meta: loader && loader.querySelector(".chronohaze-loader__meta")?.textContent,
    };
  });

  expect(loaderCopy).toEqual({
    lang: "en",
    status: "Opening",
    title: "Opening the next page",
    meta: "Please wait while the next page comes into focus.",
  });
  await expect(page).toHaveURL(/policy\.html\?lang=en/);
  await expect
    .poll(() =>
      page.evaluate(() => ({
        tagName: document.activeElement && document.activeElement.tagName,
        text: document.activeElement && document.activeElement.textContent?.trim(),
      }))
    )
    .toEqual({ tagName: "H1", text: "Site Policy (Privacy & Copyright)" });
  await expect(page.locator("h1:focus")).toHaveAttribute("tabindex", "-1");
  await page.locator('.nav a[href="index.html"]').focus();
  await expect(page.locator('h1[tabindex="-1"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("page swaps preserve destination stylesheet order", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await page.locator(".music-performance-full-link").click();
  await expect(page).toHaveURL(/music\/live-003-chongqing-fuli\.html\?lang=en/);
  await expect(page.locator("body.music-live-archive-page")).toBeVisible();

  const swappedStyles = await page.locator('link[rel="stylesheet"][href]').evaluateAll((links) =>
    links.map((link) => new URL(link.getAttribute("href"), document.baseURI).pathname)
  );
  expect(swappedStyles.findIndex((href) => href.endsWith("/styles.min.css"))).toBeLessThan(
    swappedStyles.findIndex((href) => href.endsWith("/assets/css/performance-archive.min.css"))
  );
  await expect(page.locator(".performance-set-grid .performance-set-thumb")).toHaveCount(49);
  expect(errors).toEqual([]);
});

test("home-to-music page swaps load the performance archive stylesheet before reveal", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await page.locator('main a[href="music.html"]').first().click();
  await expect(page).toHaveURL(/music\.html\?lang=en/);
  await expect(page.locator("body.music-index-page")).toBeVisible();
  await expect(
    page.locator('link[rel="stylesheet"][href*="performance-archive.min.css"]')
  ).toHaveCount(1);

  const performanceLayout = await page.locator(".music-performance-hero img").evaluate((hero) => {
    const gallery = document.querySelector(".music-editorial-gallery");
    const box = hero.getBoundingClientRect();
    return {
      galleryDisplay: gallery ? getComputedStyle(gallery).display : "",
      heroWidth: box.width,
      heroHeight: box.height,
    };
  });
  expect(performanceLayout.galleryDisplay).toBe("grid");
  expect(performanceLayout.heroWidth).toBeGreaterThan(0);
  expect(performanceLayout.heroHeight).toBeLessThan(performanceLayout.heroWidth);
  expect(errors).toEqual([]);
});

test("page swaps replace localized title attributes and robots directives", async ({ page, baseURL }) => {
  await page.goto("post/projected-gradient-descent-isabelle-hol.html?lang=en");
  await page.evaluate(() => { window.__auditDocument = true; });
  const swap = async (path) => {
    await page.evaluate((href) => window.ChronohazeShared.navigateWithPageSwap(href), new URL(path, baseURL).href);
    expect(await page.evaluate(() => window.__auditDocument)).toBe(true);
  };

  await swap("music.html?lang=en");
  await expect(page).toHaveTitle("Music / Listening Room | Chronohaze");
  await expect(page.locator("title")).not.toHaveAttribute("data-title-en");
  await swap("post/stochasticgreedy-executable-refinement.html?lang=en");
  await expect(page).toHaveTitle("From a Framework to a Randomized Algorithm That Actually Runs: Executable Refinement of StochasticGreedy | Chronohaze");
  await expect(page.locator("title")).toHaveAttribute("data-title-en", await page.title());
  await swap("post/projected-gradient-descent-isabelle-hol.html?lang=zh");
  await expect(page).toHaveTitle("从子模优化之后继续往前：Projected Gradient Descent in Isabelle/HOL | Chronohaze");
  await swap("post/dual-score-saddle-certificates.html?lang=en");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow, noarchive");
  await swap("music.html?lang=en");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page).toHaveTitle("Music / Listening Room | Chronohaze");
});

test("search shortcuts survive repeated page swaps and release other pages", async ({ page, baseURL }) => {
  await page.goto("search.html?lang=en");
  const focusHeading = async () => page.locator("h1").first().evaluate((node) => {
    node.tabIndex = -1;
    node.focus();
  });
  const swap = async (path) => page.evaluate((href) => window.ChronohazeShared.navigateWithPageSwap(href), new URL(path, baseURL).href);
  for (let visit = 0; visit < 3; visit += 1) {
    for (const key of ["/", "Control+k", "Meta+k"]) {
      await focusHeading();
      await page.keyboard.press(key);
      await expect(page.locator("#site-search-input")).toBeFocused();
    }
    // A pending input debounce must not rewrite the destination page's URL.
    await page.locator("#site-search-input").fill("orchid");
    await swap("music.html?lang=en");
    await expect(page).toHaveURL(new URL("music.html?lang=en", baseURL).href);
    const intercepted = await page.evaluate(() => ["/", "k"].map((key) => {
      const event = new KeyboardEvent("keydown", { key, ctrlKey: key === "k", bubbles: true, cancelable: true });
      document.dispatchEvent(event);
      return event.defaultPrevented;
    }));
    expect(intercepted).toEqual([false, false]);
    await swap("search.html?lang=en&q=orchid");
  }
});

test("history traversal restores each visit's scroll position in long photo archives", async ({ page }) => {
  // Keep gallery geometry stable in sparse checkouts that omit photo assets.
  await page.route(/\/assets\/(?:images\/wix|template)\//, route => route.fulfill({
    path: "assets/images/wix/64569d_579d08bc89b24604ae2cabe0f85a7bcc~mv2-960.webp",
    contentType: "image/webp",
  }));
  await page.goto("photography.html?lang=en", { waitUntil: "networkidle" });
  await waitForCriticalLoaderRelease(page);
  await page.evaluate(() => document.addEventListener("click", event => {
    if (event.target.closest('main a[href="photo/photo-05.html"]')) window.auditArchiveY = scrollY;
    if (event.target.closest('.photo-detail-pager a[href="../photography.html"]')) window.auditDetailY = scrollY;
  }, true));
  // The archive is intentionally long: use a late entry as a visitor would.
  const lateLink = page.locator('main a[href="photo/photo-05.html"]').first();
  await page.locator(".photo-archive").evaluate(node => node.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await lateLink.evaluate(node => {
    const box = node.getBoundingClientRect();
    window.scrollTo({ top: scrollY + (box.top + box.bottom - innerHeight) / 2, behavior: "instant" });
  });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  await lateLink.evaluate(node => node.focus({ preventScroll: true }));
  await lateLink.press("Enter");
  await expect(page.locator("h1")).toHaveText("Summer 2022, Somewhere");
  await expect(page.locator("h1")).toBeFocused();
  const originalArchiveY = await page.evaluate(() => window.auditArchiveY);
  expect(originalArchiveY).toBeGreaterThan(1000);
  const backLink = page.getByRole("link", { name: "← Back to Photography", exact: true });
  await backLink.evaluate(node => {
    node.scrollIntoView({ block: "center", behavior: "instant" });
    node.focus({ preventScroll: true });
  });

  await backLink.press("Enter");
  await expect(page.locator("h1")).toHaveText("Photography / Selected Works");
  await expect(page.locator("h1")).toBeFocused();
  const detailY = await page.evaluate(() => window.auditDetailY);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(10);
  await page.evaluate(() => window.scrollTo({ top: 1300, behavior: "instant" }));
  const laterArchiveY = await page.evaluate(() => scrollY);

  const traverse = async (direction, heading, expectedY) => {
    await page[direction]();
    await expect(page.locator("h1")).toHaveText(heading);
    await expect(page.locator("h1")).toBeFocused();
    await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - expectedY)).toBeLessThan(8);
    expect(Math.abs(await page.evaluate(() => scrollY) - expectedY)).toBeLessThan(8);
  };
  await traverse("goBack", "Summer 2022, Somewhere", detailY);
  await traverse("goBack", "Photography / Selected Works", originalArchiveY);
  await traverse("goForward", "Summer 2022, Somewhere", detailY);
  await traverse("goForward", "Photography / Selected Works", laterArchiveY);
});

test("both Search home entrances reset stored queries and filters in either language", async ({ page }) => {
  const traverse = async method => {
    await Promise.all([
      page.evaluate(() => new Promise(resolve => document.addEventListener("chronohaze:page-swapped", resolve, { once: true }))),
      page[method](),
    ]);
    await expect(page.locator("h1")).toBeFocused();
  };
  for (const lang of ["en", "zh"]) {
    for (const container of [".search-suggest-links", ".search-nav-quick-links"]) {
      await page.goto(`search.html?lang=${lang}&q=__no_match_reset__&scope=music&tag=single`);
      await expect(page.locator(".search-no-results-panel")).toBeVisible();
      await expect(page.locator("#site-search-tag")).toHaveValue("single");
      const link = page.locator(container).getByRole("link", {
        name: lang === "en" ? "Search home" : "搜索页首页", exact: true,
      });
      await link.click();
      await expect(page.locator("#site-search-input")).toHaveValue("");
      await expect(page.locator("#site-search-scope")).toHaveValue("all");
      await expect(page.locator("#site-search-tag")).toHaveValue("all");
      await expect(page.locator(".search-no-results-panel")).toBeHidden();
      await expect(page.locator(".search-result-link")).toHaveCount(0);
      await expect(page).toHaveURL(new RegExp(`search\\.html\\?lang=${lang}$`));
      await expect(page.locator("h1")).toBeFocused();
      await traverse("goBack");
      await expect(page.locator("#site-search-input")).toHaveValue("__no_match_reset__");
      await expect(page.locator("#site-search-scope")).toHaveValue("music");
      await expect(page.locator("#site-search-tag")).toHaveValue("single");
      await traverse("goForward");
      await expect(page.locator("#site-search-input")).toHaveValue("");
      await expect(page.locator("#site-search-scope")).toHaveValue("all");
      await expect(page.locator("#site-search-tag")).toHaveValue("all");
      // Re-entering without explicit query parameters must retain the reset.
      await page.reload();
      await expect(page.locator("#site-search-input")).toHaveValue("");
      await expect(page.locator("#site-search-scope")).toHaveValue("all");
      await expect(page.locator("#site-search-tag")).toHaveValue("all");
    }
  }
});

test("nested missing URLs keep 404 recovery links and resources at the site root", async ({ page, request, baseURL }) => {
  const html = await (await request.get("404.html")).text();
  const failures = [];
  page.on("response", (response) => {
    if (response.status() >= 400 && ["font", "stylesheet", "script"].includes(response.request().resourceType())) {
      failures.push(response.url());
    }
  });
  await page.route("**/missing-audit.html*", (route) => route.fulfill({status: 404, contentType: "text/html", body: html}));
  for (const path of ["photo/missing-audit.html", "music/deep/missing-audit.html"]) {
    const response = await page.goto(new URL(path + "?lang=en", baseURL).href);
    expect(response.status()).toBe(404);
    await expect(page.locator("#pageTitle")).toHaveText("This page seems to be elsewhere");
    for (const language of ["zh", "en"]) {
      await page.locator('[data-lang="' + language + '"]').click();
      const destinations = await page.locator(".action-link, .secondary-link, .brand").evaluateAll((links) => links.map((link) => new URL(link.href).pathname));
      const root = new URL(baseURL).pathname;
      expect(destinations).toEqual(["index.html", "index.html", "academic.html", "projects.html", "cv.html", "photography.html", "music.html"].map((path) => root + path));
    }
    await page.waitForFunction(() => !!window.__chronohazeAnalytics);
    expect(await page.locator(".skip-link").evaluate((node) => new URL(node.href).pathname)).toBe(new URL(path, baseURL).pathname);
  }
  expect(failures).toEqual([]);
  await page.locator("#homeLink").click();
  await expect(page.locator("body.home-body")).toBeVisible();
});

test("mobile music links use text-only symbols instead of emoji presentation", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("music.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const typography = await page.evaluate(() => ({
    emojiVariant: getComputedStyle(document.documentElement).fontVariantEmoji,
    visibleEmoji: Array.from(document.body.innerText.matchAll(/\p{Emoji_Presentation}/gu)).map(
      (match) => match[0]
    ),
  }));
  expect([undefined, "text"]).toContain(typography.emojiVariant);
  expect(typography.visibleEmoji).toEqual([]);

  const archiveLinks = await page.locator(
    ".music-performance-full-link, .music-performance-card-link"
  ).allTextContents();
  expect(archiveLinks.length).toBeGreaterThan(0);
  archiveLinks.forEach((copy) => expect(copy).toMatch(/↗\uFE0E$/u));
  expect(errors).toEqual([]);
});

test("PGD note leads with its mathematical value", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("post/projected-gradient-descent-isabelle-hol.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);

  const article = page.locator('[data-lang-block="en"]');
  await expect(article.locator(".article-meta").first()).toContainText("Originally posted 2026-05-22");
  const publicationUpdate = article.locator(".math-post-update").first();
  const chronology = article.locator(".math-post-update").nth(1);
  await expect(chronology).toContainText("predates the submodular-greedy entry's AFP publication on May 26");
  await expect(publicationUpdate).toContainText("Publication update — August 2026");
  await expect(publicationUpdate).toContainText("accepted and published in the Archive of Formal Proofs");
  await expect(chronology).toContainText("Submitted: July 2, 2026 · Published in AFP: July 2, 2026");
  // Check the mathematical content rather than preserving particular editorial wording.
  await expect(article).toContainText(/projected gradient descent|PGD/i);
  await expect(article).toContainText("projection geometry");
  await expect(article).toContainText("variational inequality");
  await expect(article).toContainText("projected-gradient mapping");
  await expect(article).toContainText("telescoping");
  await expect(article).toContainText("linear convergence under strong convexity");
  await expect(article).not.toContainText("strange open interval after exams");
  await expect(article).not.toContainText("temporarily blocked by a technical issue");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /A publication retrospective on the sole-authored AFP entry/
  );

  expect(errors).toEqual([]);
});

test("network-localization research record is bilingual and contains no public PDF shell", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("notes/network_localization_structural_certificates.html?lang=en", {
    waitUntil: "domcontentloaded",
  });

  await expect(page.getByRole("heading", {
    name: "Second-Order Geometry in Network Localization: A Research Overview",
    exact: true,
  })).toBeVisible();
  const englishRecord = page.locator('[data-lang-block="en"]');
  await expect(englishRecord).toContainText("Prof. Shoham Sabach, and Owen Li");
  await expect(englishRecord).toContainText("collaborative project is ongoing");
  await expect(englishRecord).toContainText("technical results are not yet public");
  await expect(englishRecord).not.toContainText("Cheap sufficient certificate first");
  await expect(englishRecord).not.toContainText("structured matrix test");
  await expect(englishRecord).not.toContainText("recover an escape direction");
  await expect(englishRecord).not.toContainText("effective resistance");
  await expect(englishRecord).not.toContainText("pseudoinverse");
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://lyuf09.github.io/chronohaze/assets/og/math/network-localization.png"
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    "https://lyuf09.github.io/chronohaze/assets/og/math/network-localization.png"
  );
  const previousNote = page.getByRole("link", {
    name: "Previous note · From a Framework to a Randomized Algorithm That Actually Runs: Executable Refinement of StochasticGreedy",
    exact: true,
  });
  await expect(previousNote).toHaveAttribute(
    "href",
    /post\/stochasticgreedy-executable-refinement\.html\?lang=en$/
  );
  await expect(page.locator(".site-footer .social a")).toHaveCount(4);

  await page.goto("notes/network_localization_structural_certificates.html?lang=zh", {
    waitUntil: "domcontentloaded",
  });
  const chineseRecord = page.locator('[data-lang-block="zh"]');
  await expect(chineseRecord.getByRole("heading", {
    name: "网络定位中的二阶几何：研究概览",
    exact: true,
  })).toBeVisible();
  await expect(chineseRecord).toContainText("Prof. Shoham Sabach、Owen Li");
  // Keep the ongoing status and publication boundary clear.
  await expect(chineseRecord).toContainText("研究仍在进行，技术结果尚未公开");
  await expect(page.locator('[data-lang-block="en"]')).toBeHidden();
  await expect(chineseRecord).not.toContainText("结构化矩阵测试");
  await expect(chineseRecord).not.toContainText("escape direction");
  await expect(chineseRecord).not.toContainText("effective resistance");
  await expect(chineseRecord).not.toContainText("伪逆");
  await expect(page.locator(".academic-local-nav a").first()).toHaveAttribute(
    "href",
    /projects\.html\?lang=zh/
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileRecordLayout = await page.evaluate(() => {
    const visibleRecord = document.querySelector('[data-lang-block="zh"]:not([hidden])');
    const recordRect = visibleRecord.getBoundingClientRect();
    const paragraphFonts = Array.from(visibleRecord.querySelectorAll("p")).map(
      (node) => window.getComputedStyle(node).fontFamily
    );
    return {
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      recordLeft: recordRect.left,
      recordRight: recordRect.right,
      paragraphFonts,
    };
  });
  expect(mobileRecordLayout.documentWidth).toBeLessThanOrEqual(mobileRecordLayout.viewportWidth);
  expect(mobileRecordLayout.recordLeft).toBeGreaterThanOrEqual(0);
  expect(mobileRecordLayout.recordRight).toBeLessThanOrEqual(mobileRecordLayout.viewportWidth);
  expect(
    mobileRecordLayout.paragraphFonts.every(
      (font) => /Cormorant Garamond/i.test(font) && /Chronohaze Serif SC/i.test(font)
    )
  ).toBe(true);

  const nextNote = page.getByRole("link", {
    name: "下一篇 · 子模贪心算法形式化正式进入 AFP",
    exact: true,
  });
  await expect(nextNote).toHaveAttribute(
    "href",
    /post\/submodular-greedy-formalization-enters-afp\.html\?lang=zh$/
  );
  await nextNote.click();
  await expect(page).toHaveURL(
    /post\/submodular-greedy-formalization-enters-afp\.html\?lang=zh$/
  );

  expect(errors).toEqual([]);
});

test("mini player exposes only valid track links across playback entry points", async ({ page }) => {
  const entries = [
    ["index.html?lang=zh", "#audioToggle", "music/track-04.html"],
    ["music.html?lang=en", '.music-room-track-card:has(a[href="music/track-07.html"]) .music-room-track-play', "music/track-07.html"],
    ["music/track-07.html?lang=zh", ".music-detail-article .music-player-play", "music/track-07.html"],
  ];
  for (const [route, playSelector, detailPath] of entries) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    await page.locator(playSelector).click();
    const dock = page.locator(".persistent-audio-dock");
    if (await dock.evaluate(node => node.classList.contains("is-collapsed"))) {
      await page.locator(".persistent-audio-peek").click();
    }
    await expect(page.locator(".persistent-audio-project")).toHaveCount(0);
    await expect(page.locator(".persistent-audio-open")).toBeVisible();
    await expect(page.locator(".persistent-audio-open")).toHaveAttribute("href", new RegExp(detailPath.replace(/\./g, "\\.")));
    await expect(dock.locator('a[href="#"]:visible')).toHaveCount(0);
  }

  // Seed after pagehide persists the old player, before the next page restores it.
  // Album previews can lack a detail page and legacy snapshots can retain a project URL.
  await page.addInitScript(() => {
    const key = "chronohaze:persistent-audio:v1";
    const snapshot = JSON.parse(sessionStorage.getItem(key));
    snapshot.pageHref = "";
    snapshot.projectHref = new URL("../music.html", location.href).href;
    snapshot.projectLabel = "查看作品 ↗︎";
    snapshot.paused = true;
    sessionStorage.setItem(key, JSON.stringify(snapshot));
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".persistent-audio-project")).toHaveCount(0);
  await expect(page.locator(".persistent-audio-open")).toBeHidden();
  await expect(page.locator('.persistent-audio-dock a:visible')).toHaveCount(0);
});

test("music controls survive audio synchronization during a press", async ({ page }) => {
  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  const card = page.locator(".music-room-track-card").nth(3);
  const button = card.locator(".music-room-track-play");
  const title = (await card.locator(".music-room-track-title").innerText()).trim();
  await button.evaluate((node) => {
    node.addEventListener("mousedown", () => {
      document.dispatchEvent(new CustomEvent("chronohaze:persistent-audio-sync"));
    }, { once: true });
  });
  await button.click();
  await expect(page.locator(".persistent-audio-title")).toHaveText(title.toUpperCase());
  const dock = page.locator(".persistent-audio-dock");
  if (await dock.evaluate((node) => node.classList.contains("is-collapsed"))) {
    await page.locator(".persistent-audio-peek").click();
  }
  const collapse = page.locator(".persistent-audio-collapse");
  await collapse.evaluate((node) => {
    node.addEventListener("mousedown", () => {
      document.querySelector(".persistent-audio-element").dispatchEvent(new Event("timeupdate"));
    }, { once: true });
  });
  await collapse.click();
  await expect(dock).toHaveClass(/is-collapsed/);
});

test("music album cards preserve full artwork across mobile widths", async ({ page }) => {
  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  const covers = page.locator(".music-room-album-cover");
  await expect(covers).toHaveCount(2);
  await expect.poll(() => covers.locator("img").evaluateAll(images =>
    images.every(image => image.complete && image.naturalWidth > 0)
  )).toBe(true);

  for (const width of [320, 390, 440, 768, 956]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(async () => {
      const artwork = await covers.evaluateAll(nodes => nodes.map(cover => {
        const image = cover.querySelector("img");
        const box = cover.getBoundingClientRect();
        const imageBox = image.getBoundingClientRect();
        return {
          width: box.width,
          height: box.height,
          cardWidth: cover.closest(".music-room-album-link").getBoundingClientRect().width,
          naturalRatio: image.naturalWidth / image.naturalHeight,
          imageWidth: imageBox.width,
          imageHeight: imageBox.height,
          imageLeft: imageBox.left - box.left,
          imageTop: imageBox.top - box.top,
          fit: getComputedStyle(image).objectFit,
        };
      }));
      return artwork.filter(cover =>
        Math.abs(cover.width - cover.cardWidth) >= 1 ||
        Math.abs(cover.height - cover.width / cover.naturalRatio) >= 2 ||
        Math.abs(cover.imageWidth - cover.width) >= 1 ||
        Math.abs(cover.imageHeight - cover.height) >= 1 ||
        Math.abs(cover.imageLeft) >= 1 || Math.abs(cover.imageTop) >= 1 ||
        cover.fit !== "contain"
      );
    }, { message: `full artwork at ${width}px` }).toEqual([]);
  }
});

test("music index renders and remains interactive", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("music.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator("body.music-index-page")).toBeVisible();
  await expect(page.locator(".music-room-shell").first()).toBeVisible();
  await expect(page.locator(".music-room-current-project")).toBeVisible();
  await expect(page.locator(".music-room-current-project-heading")).toHaveText(
    "当前 / 创作中的 EP"
  );
  await expect(page.locator(".music-room-current-project-enter")).toHaveCount(0);
  await expect(page.locator('a[href*="lyuf09.github.io/kaleidoscope"]')).toHaveCount(0);
  await expect(page.locator(".music-room-current-project-eyebrow")).toHaveText(
    "PROJECT 003 / FORTHCOMING"
  );
  await expect(page.locator(".music-room-current-project-title")).toHaveText("Kaleidoscope");
  await expect(page.locator(".music-room-current-project-title-zh")).toHaveText("万花镜");
  await expect(page.locator(".music-room-current-project-detail")).toHaveText(
    "音乐小说 EP · 创作中"
  );
  await expect(page.locator(".music-room-current-project-tracklist li")).toHaveCount(9);
  await expect(page.locator(".music-room-current-project-play")).toBeDisabled();
  await expect(page.locator(".music-room-current-project-track-play")).toHaveCount(9);
  await expect(page.locator(".music-room-current-project-track-play:enabled")).toHaveCount(0);
  await expect(page.locator('a[href*="album-kaleidoscope.html"]')).toHaveCount(0);
  await expect(page.locator(".music-room-selected")).toBeVisible();
  const archiveLinksAreReal = await page.locator(".music-list-source .track-row").evaluateAll(
    (rows) => rows.every((row) => {
      const link = row.querySelector(".track-title a[href]");
      return Boolean(link && link.getAttribute("href") === row.getAttribute("data-href"));
    })
  );
  expect(archiveLinksAreReal).toBe(true);
  await expect.poll(async () => page.locator(".music-room-track-card").count()).toBeGreaterThan(3);
  await expect(page.locator(".music-room-track-roles")).toHaveCount(5);
  await expect(page.locator(".music-room-track-card").first().locator(".music-room-track-role")).toHaveCount(9);
  await expect(page.locator(".music-room-track-card").first().locator(".music-room-track-roles")).toContainText("贝斯");
  await expect(page.locator(".music-room-track-card").first().locator(".music-room-track-roles")).toContainText("编程");
  await expect(page.locator(".music-room-track-card").first().locator(".music-room-track-roles")).toContainText("混音");
  await expect(page.locator(".music-room-track-card").nth(2).locator(".music-room-track-role")).toHaveCount(5);
  await expect.poll(async () => page.locator(".music-room-album").count()).toBeGreaterThan(1);
  await expect(page.locator(".music-room-album-credit")).toHaveText(
    "除特别说明外，作品的写作、编曲、演奏、录制与制作均由 HazezZ 完成。"
  );
  await expect(page.locator(".music-hero-copy h1")).toHaveText("HAZEZZ");
  await expect(page.locator(".music-hero-kicker")).toHaveText("音乐 / 聆听室");
  await expect(page.locator(".music-hero-roles")).toHaveText("作曲 · 编曲 · 贝斯 · 吉他 · 制作");
  await expect(page.locator(".music-hero-statement")).toHaveText(
    "前卫金属核、日系摇滚，以及叙事型器乐创作。"
  );
  await expect(page.locator(".music-room-selected .music-room-section-kicker")).toHaveText("聆听室");
  await expect(page.locator(".music-room-selected .music-room-section-title")).toHaveText("精选作品");
  await expect(page.locator(".music-room-featured .music-room-section-title")).toHaveText(
    "专辑 / 概念项目"
  );
  const musicRoomOrder = await page.locator(".music-room-shell").first().evaluate((shell) =>
    Array.from(shell.children).map((node) => node.className)
  );
  expect(musicRoomOrder.slice(0, 3)).toEqual([
    "music-room-current-project",
    "music-room-featured",
    "music-room-selected",
  ]);
  const heroLayout = await page.evaluate(() => {
    const image = document.querySelector(".music-hero img");
    const copy = document.querySelector(".music-hero-copy");
    const imageRect = image ? image.getBoundingClientRect() : null;
    const copyRect = copy ? copy.getBoundingClientRect() : null;
    return {
      imageRatio: imageRect && imageRect.height ? imageRect.width / imageRect.height : 0,
      imageLoaded: Boolean(image && image.naturalWidth),
      imageBottom: imageRect ? imageRect.bottom : 0,
      copyTop: copyRect ? copyRect.top : 0,
    };
  });
  if (heroLayout.imageLoaded) {
    expect(heroLayout.imageRatio).toBeGreaterThan(3.4);
  }
  expect(heroLayout.copyTop).toBeGreaterThanOrEqual(heroLayout.imageBottom - 1);
  await expect(page.locator(".music-practice-copy")).toContainText("钢琴和小提琴");
  await expect(page.locator(".music-practice-path")).toHaveText(
    /钢琴\s*→\s*小提琴\s*→\s*作曲\s*→\s*贝斯 \/ 吉他\s*→\s*制作/
  );
  await expect(page.locator(".music-collaboration-projects")).toContainText("合辑收录");
  await expect(page.locator('.music-collaboration-projects a[href="music/track-19.html"]')).toHaveCount(1);
  await expect(page.locator('.music-collaboration-projects a[href="music/track-orchid.html"]')).toHaveCount(1);
  await expect(page.locator('.music-collaboration-projects a[href="https://vocadb.net/Ar/104728"]')).toContainText("收录不全");
  await expect(page.locator(".music-background-title").last()).toHaveText("演出档案");
  await expect(page.locator(".music-intro-figure img")).toHaveAttribute(
    "src",
    "assets/template/music-intro-img6370.jpg"
  );
  await expect(page.locator('a[href="music/live-002-xian.html"]')).toHaveCount(1);
  await expect(page.locator('a[href="music/early-performance-records.html"]')).toHaveCount(1);
  await expect(page.locator("main")).not.toContainText("屏幕、时差");
  await expect(page.locator(".music-room-archive-section")).toBeVisible();
  await expect(page.locator(".music-room-archive .music-room-section-title")).toHaveText("作品档案");
  await expect(page.locator(".music-room-archive-group-title").first()).toHaveText("专辑与合集");
  await expect.poll(async () => page.locator(".music-room-archive-group").count()).toBeGreaterThan(2);
  await expect(page.locator('[data-archive-year="2025"] [data-date="2025-03-22"]')).toHaveCount(1);
  await expect(page.locator('[data-archive-year="2024"] [data-date="2024-02-14"]')).toHaveCount(1);
  await expect(page.locator('[data-archive-year="2024"]')).not.toHaveAttribute("open", "");
  await expect(page.locator("body.music-index-page")).toHaveAttribute(
    "data-music-listening-room-state",
    "ready"
  );
  await expect(page.locator('.music-room-archive [data-href="music/track-10.html"]')).toHaveCount(0);
  await expect(page.locator('.music-room-archive [data-href="music/track-felix.html"]')).toHaveCount(0);
  await expect(page.locator(".music-room-archive")).not.toContainText(/音频待上传|audio pending upload/i);

  const archiveFilter = page.locator(".music-room-archive-filter-select");
  if ((await archiveFilter.count()) > 0) {
    await archiveFilter.selectOption("progcore");
    await expect
      .poll(async () => page.locator(".music-room-archive-section .track-row:visible").count())
      .toBeGreaterThan(0);
  }

  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".music-room-track-card").first().locator(".music-room-track-roles")).toContainText(
    "Lyrics"
  );
  await expect(page.locator(".music-hero-kicker")).toHaveText("MUSIC / LISTENING ROOM");
  await expect(page.locator(".music-room-current-project-heading")).toHaveText(
    "CURRENT / EP IN PROGRESS"
  );
  await expect(page.locator(".music-room-current-project-detail")).toHaveText(
    "Music-and-fiction EP · In progress"
  );
  await expect(page.locator(".music-room-current-project-summary p")).toHaveText([
    "As the west greenhouse of an old botanical garden approaches permanent closure, Ena revisits records from three years earlier—and begins to question memories she had long taken for granted.",
    "Kaleidoscope is a narrative project comprising a nine-chapter novel and nine original tracks. The text and music follow the same sequence, approaching a shared story through different forms.",
    "The novel is complete and available to read. The music is currently in production.",
  ]);
  await expect(page.locator(".music-hero-roles")).toHaveText(
    "Composer · Arranger · Bassist · Guitarist · Producer"
  );
  await expect(page.locator(".music-room-selected .music-room-section-title")).toHaveText(
    "Listening Room / Selected Works"
  );
  await expect(page.locator(".music-room-track-card").first().locator(".music-room-track-role")).toHaveCount(9);
  await expect(page.locator(".music-room-track-play").first()).toHaveText("Play");
  await expect(page.locator(".music-room-track-open").first()).toHaveText("Open Track");
  const selectedTrackAudioPaths = [
    "assets/audio/juke/d535eae92e52004a1b3bdb88eca4f651.mp3",
    "assets/audio/juke/HaM51513.mp3",
    "assets/audio/juke/春日和煦26.mp3",
    "assets/audio/juke/hakoniwa-new.mp3",
    "assets/audio/juke/orchid51513.mp3",
  ];
  const selectedTrackCards = page.locator(".music-room-track-card");
  await expect(selectedTrackCards).toHaveCount(selectedTrackAudioPaths.length);
  await expect(selectedTrackCards.locator('a[href="music/track-20.html"]')).toHaveCount(0);
  await expect(selectedTrackCards.last()).toHaveAttribute("data-cover-orientation", "portrait");
  await expect(selectedTrackCards.last().locator(".music-room-track-title")).toHaveText("Orchid");
  for (let index = 0; index < selectedTrackAudioPaths.length; index += 1) {
    const card = selectedTrackCards.nth(index);
    const title = (await card.locator(".music-room-track-title").innerText()).trim();
    await card.locator(".music-room-track-play").click();
    await expect(page.locator(".persistent-audio-dock")).toBeVisible();
    await expect(page.locator(".persistent-audio-title")).toHaveText(title.toUpperCase());
    const boundAudioPath = await page.locator(".persistent-audio-element").evaluate((audio) =>
      decodeURIComponent(new URL(audio.src).pathname)
    );
    expect(boundAudioPath).toContain("/chronohaze/" + selectedTrackAudioPaths[index]);
  }
  const workControlTypography = await page.evaluate(() => {
    const play = document.querySelector(".music-room-track-play");
    const open = document.querySelector(".music-room-track-open");
    const read = (node) => {
      if (!node) return null;
      const style = window.getComputedStyle(node);
      return {
        fontFamily: style.fontFamily,
        height: node.getBoundingClientRect().height,
      };
    };
    return { play: read(play), open: read(open) };
  });
  expect(workControlTypography.play.fontFamily).toContain("Chronohaze Sans Latin");
  expect(workControlTypography.open.fontFamily).toContain("Chronohaze Sans Latin");
  expect(workControlTypography.play.fontFamily).not.toContain("Chronohaze Sans SC");
  expect(workControlTypography.open.fontFamily).not.toContain("Chronohaze Sans SC");
  expect(workControlTypography.play.height).toBeGreaterThanOrEqual(40);
  expect(workControlTypography.open.height).toBeGreaterThanOrEqual(40);
  await expect(page.locator(".music-room-album-credit")).toHaveText(
    "Written, arranged, performed and produced by HazezZ, unless otherwise noted."
  );
  await expect(page.locator(".music-practice-copy")).toContainText(
    "My current practice treats songwriting, low-end design"
  );
  await expect(page.locator("main")).not.toContainText("across screens");
  await expect(page.locator(".music-hero")).toHaveAttribute(
    "aria-label",
    "HazezZ music portfolio"
  );
  await expect(page.locator(".music-hero img")).toHaveAttribute("alt", "HazezZ");
  await expect(page.locator(".music-intro img")).toHaveAttribute(
    "alt",
    "HazezZ playing bass beside a microphone under blue stage light"
  );
  await expect(page.locator(".music-bottom")).toHaveAttribute(
    "aria-label",
    "Performance archive"
  );
  await expect(page.locator(".music-performance-hero")).toHaveCount(1);
  await expect(page.locator(".music-editorial-gallery picture")).toHaveCount(6);
  await expect(page.locator(".music-performance-card-shell")).toHaveCount(3);
  await expect(page.locator(".music-performance-archive img[alt='']")).toHaveCount(0);
  await expect(page.locator(".music-performance-full-link")).toContainText("49 frames");
  const intrinsicImageSizes = await page
    .locator(".music-hero img, .music-intro img, .music-performance-archive img")
    .evaluateAll((images) =>
      images.map((image) => ({
        src: image.getAttribute("src"),
        width: Number(image.getAttribute("width") || 0),
        height: Number(image.getAttribute("height") || 0),
      }))
    );
  expect(intrinsicImageSizes.length).toBeGreaterThanOrEqual(10);
  expect(intrinsicImageSizes.filter((image) => image.width <= 0 || image.height <= 0)).toEqual([]);

  await page.setViewportSize({ width: 390, height: 844 });
  const artworkSlots = page.locator(".music-room-album-cover, .music-room-track-cover");
  await expect
    .poll(async () =>
      artworkSlots.evaluateAll(
        (covers) =>
          covers.filter((cover) => {
            const style = window.getComputedStyle(cover);
            return style.aspectRatio === "auto" || cover.getBoundingClientRect().height <= 0;
          }).length
      )
    )
    .toBe(0);
  const reservedArtworkSlots = await artworkSlots.evaluateAll((covers) =>
    covers.map((cover) => ({
      aspectRatio: window.getComputedStyle(cover).aspectRatio,
      height: cover.getBoundingClientRect().height,
    }))
  );
  expect(reservedArtworkSlots.length).toBeGreaterThan(5);
  expect(
    reservedArtworkSlots.filter((slot) => slot.aspectRatio === "auto" || slot.height <= 0)
  ).toEqual([]);

  await page.setViewportSize({ width: 1280, height: 900 });
  const playingAudioSrc = await page.locator(".persistent-audio-element").getAttribute("src");
  expect(playingAudioSrc).toContain(selectedTrackAudioPaths[selectedTrackAudioPaths.length - 1]);
  await expect(page.locator(".persistent-audio-dock")).toBeVisible();
  await page.locator('.nav a[href="academic.html"]').click();
  await expect(page).toHaveURL(/academic\.html\?lang=en$/);
  await expect(page.locator("body.academic-page")).toBeVisible();
  await expect(page.locator(".persistent-audio-dock")).toBeHidden();
  await expect(page.locator(".persistent-audio-element")).toHaveAttribute("src", playingAudioSrc);
  await page.locator('.academic-local-link[href="research.html"]').click();
  await expect(page).toHaveURL(/research\.html\?lang=en$/);
  await expect(page.locator("body.research-page")).toBeVisible();
  await expect(page.locator(".persistent-audio-dock")).toBeHidden();
  await expect(page.locator(".persistent-audio-element")).toHaveAttribute("src", playingAudioSrc);

  expect(errors).toEqual([]);
});

test("Xi'an performance archive exposes all frames and lightbox navigation", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("music/live-002-xian.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator("body.music-live-archive-page")).toBeVisible();
  await expect(page.locator(".performance-set-header")).toContainText("27 FRAMES");
  await expect(page.locator(".performance-set-thumb")).toHaveCount(27);
  await expect(page.locator(".performance-set-grid img[alt='']")).toHaveCount(0);

  await page.locator(".performance-set-thumb").nth(26).click();
  await expect(page.locator(".performance-lightbox")).toBeVisible();
  await expect(page.locator(".performance-lightbox figcaption")).toHaveText("27 / 27");
  await expect(page.locator(".performance-lightbox figure img")).toHaveAttribute(
    "src",
    /live-002-xian-img3391-1600\.webp$/
  );
  await page.locator(".performance-lightbox-prev").click();
  await expect(page.locator(".performance-lightbox figcaption")).toHaveText("26 / 27");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".performance-lightbox figcaption")).toHaveText("27 / 27");
  await page.locator(".performance-lightbox-close").click();
  await expect(page.locator(".performance-lightbox")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Ice Lake is a standalone guitar portrait series", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("music/guitar-portrait-ice-lake.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".performance-set-header")).toContainText("19 FRAMES");
  await expect(page.locator(".performance-set-header time")).toHaveAttribute("datetime", "2025-12");
  await expect(page.locator(".performance-set-header time")).toHaveText("DECEMBER 2025");
  await expect(page.locator(".portrait-tone-group")).toHaveCount(2);
  await expect(page.locator(".portrait-tone-group--warm .performance-set-thumb")).toHaveCount(8);
  await expect(page.locator(".portrait-tone-group--cool .performance-set-thumb")).toHaveCount(11);
  await expect(page.locator(".performance-set-thumb")).toHaveCount(19);
  await expect(page.locator(".performance-set-grid img[alt='']")).toHaveCount(0);
  await expect(page.locator('img[src*="IMG_6845"]')).toHaveCount(0);

  await expect(page.locator(".performance-set-thumb").first()).toHaveAttribute(
    "data-full",
    /ice-lake-10-1600\.webp$/
  );
  await expect(page.locator(".portrait-tone-group--cool .performance-set-thumb").first()).toHaveAttribute(
    "data-full",
    /ice-lake-19-1600\.webp$/
  );

  await page.locator(".performance-set-thumb").nth(18).click();
  await expect(page.locator(".performance-lightbox figcaption")).toHaveText("19 / 19");
  await expect(page.locator(".performance-lightbox figure img")).toHaveAttribute(
    "src",
    /ice-lake-12-1600\.webp$/
  );

  await page.goto("music/early-performance-records.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".performance-set-header")).toContainText("04 FRAMES");
  await expect(page.locator(".performance-set-thumb")).toHaveCount(4);
  await expect(page.locator('img[alt*="frozen lake"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("music index completes its layout before DOM ready settles", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "deterministic desktop layout stability check");
  const errors = trackPageErrors(page);
  await page.setViewportSize({ width: 1363, height: 936 });
  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator("body.music-index-page")).toHaveAttribute(
    "data-music-listening-room-state",
    "ready"
  );
  const initialHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.waitForTimeout(1200);
  const settledHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(Math.abs(settledHeight - initialHeight)).toBeLessThanOrEqual(80);
  expect(errors).toEqual([]);
});

test("search page loads grouped results and query state works", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("search.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator("body.search-index-page")).toBeVisible();
  await expect(page.locator("#site-search-input")).toBeVisible();
  await expect(page.locator(".search-status")).toHaveText(
    "Enter a keyword, or choose a scope / tag to start searching."
  );
  await expect(page.locator(".search-result-link")).toHaveCount(0);
  await expect(page.locator(".search-empty")).toBeHidden();
  await expect(page.locator(".search-no-results-panel")).toBeHidden();
  await expect(page.locator(".search-share-tools")).toBeHidden();
  await expect(page.locator(".search-submit")).toHaveCSS("color", "rgba(244, 248, 255, 0.96)");
  await expect(page.locator(".search-shortcuts")).toHaveText("/ or Ctrl/Cmd+K to focus search");
  await expect(page.locator("header .nav")).toHaveAttribute("aria-label", "Main navigation");
  await expect(page.locator("header .nav > a")).toHaveText([
    "Home",
    "Academic",
    "Profile",
    "Search",
  ]);
  await expect(page.locator("header .nav .nav-studio-trigger")).toHaveText("Studio");
  await expect(page.locator("header .nav .nav-studio-panel a")).toHaveText([
    "Music",
    "Photography",
  ]);
  await expect(page.locator("#site-search-scope option")).toHaveText([
    "All",
    "Technical Notes",
    "Photography",
    "Music",
    "Academic Profile",
  ]);
  await expect(page.locator(".site-share-fab")).toHaveAttribute(
    "aria-label",
    "Share this page"
  );
  await expect(page.locator(".search-form")).toHaveAttribute("aria-label", "Site search form");
  await expect(page.locator('.floating-lang-btn[data-lang="en"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('.floating-lang-btn[data-lang="zh"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Search Chronohaze across Technical Notes, photography, music, research, and Academic Profile content."
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /search\.html\?lang=en$/);
  await expect(page.locator('link[rel="alternate"][hreflang="zh-CN"]')).toHaveAttribute(
    "href",
    /search\.html\?lang=zh$/
  );
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
    "href",
    /search\.html\?lang=en$/
  );
  const visibleTagLabels = await page.locator("#site-search-tag option").allTextContents();
  expect(visibleTagLabels).not.toEqual(expect.arrayContaining(["home", "work", "cv", "调香"]));

  await page.fill("#site-search-input", "Affizieren");
  await page.click(".search-submit");

  await expect.poll(async () => page.locator(".search-result-link").count()).toBeGreaterThan(0);
  await expect.poll(async () => page.locator(".search-result-group").count()).toBeGreaterThan(0);
  await expect(page.locator(".search-shortcuts")).toContainText("select");
  await expect(page).toHaveURL(/[\?&]q=Affizieren/);
  await expect(page).toHaveURL(/[\?&]lang=en/);

  await page.fill("#site-search-input", "projected gradient");
  await page.click(".search-submit");
  await expect(page.locator(".search-result-title").first()).toContainText(
    "Projected Gradient Descent"
  );
  await expect(page.locator(".search-result-excerpt").first()).toContainText("Isabelle/HOL");
  await expect(page.locator('.search-result-link[href="post/projected-gradient-descent-isabelle-hol.html"]')).toBeVisible();

  await page.fill("#site-search-input", "PGD");
  await page.click(".search-submit");
  await expect(page.locator('.search-result-link[href="math.html"]')).toHaveCount(0);
  await expect(page.locator(".search-result-rank")).toHaveCount(0);

  await page.fill("#site-search-input", "TTGDA");
  await page.click(".search-submit");
  const englishExcerpt = await page.locator(".search-result-excerpt").first().innerText();
  expect(englishExcerpt).not.toMatch(/[\u3400-\u9fff]/);

  await page.fill("#site-search-input", "AFP");
  await page.click(".search-submit");
  const homeResult = page.locator('.search-result-link[href="index.html"]');
  await expect(homeResult).toContainText(
    "Chronohaze brings together Feier Lyu’s current work in optimization"
  );
  await expect(homeResult).not.toContainText("AFFIZIEREN");
  await expect(homeResult).not.toContainText("00:00 / 00:00");
  await expect(page.locator(".search-results")).not.toContainText(
    "Chronohaze page for Academic"
  );

  await page.fill("#site-search-input", "__chronohaze_no_match__");
  await page.click(".search-submit");
  await expect(page.locator(".search-status")).toHaveText("0 results");
  await expect(page.locator(".search-empty")).toHaveText("No matching results.");
  await expect(page.locator(".search-no-results-lead")).toHaveText(
    "No matching results yet. Try these nearby tags or entry points:"
  );
  await expect(page.locator(".search-shortcuts")).toHaveText("/ or Ctrl/Cmd+K to focus search");

  expect(errors).toEqual([]);
});

test("English utility and music-detail pages expose English metadata", async ({ page }) => {
  const errors = trackPageErrors(page);
  const cases = [
    ["policy.html?lang=en", "Privacy, data handling, copyright, and content usage information"],
    ["accessibility.html?lang=en", "Accessibility support, current practices, known limitations"],
    ["music/track-04.html?lang=en", "Odd-meter fragments"],
  ];

  for (const [url, expectedDescription] of cases) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toContain(expectedDescription);
    expect(description).not.toMatch(/[\u3400-\u9fff]/);
  }

  expect(errors).toEqual([]);
});

test("unreleased music pages expose no placeholder player and localize status UI", async ({ page }) => {
  const cases = [
    ["music/track-10.html?lang=en", "I Can’t Fall in Love Again (恋に落ちてしまえない)"],
    ["music/track-felix.html?lang=en", "Felix"],
    ["music/track-negau.html?lang=en", "願う"],
    ["music/track-seaside-town.html?lang=en", "mer d'étoiles"],
    ["music/track-kaleidoscope.html?lang=en", "鼓動"],
    ["music/track-the-rain-in-my-head.html?lang=en", "The rain in my head"],
  ];

  for (const [url, title] of cases) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    await expect(page.locator(".music-detail-article h1")).toHaveText(title);
    await expect(page.locator(".music-detail-article audio")).toHaveCount(0);
    await expect(page.locator(".music-detail-status")).toContainText("Audio coming soon.");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Audio coming soon\./
    );
  }

  await page.goto("music/track-felix.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".music-detail-meta").first()).toContainText("December 2024");
  await page.goto("music/track-negau.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".music-detail-meta").first()).toContainText("December 2022");
  await page.goto("music/track-seaside-town.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".music-detail-meta").first()).toContainText("Summer 2022");
  await page.goto("music/track-the-rain-in-my-head.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator('.music-detail-article h2[data-copy-en="Status"]')).toHaveText("Status");
  await expect(page.getByRole("link", { name: "Back to the Ipomoea Alba album" })).toBeVisible();
});

test("Affizieren shows metadata duration and progressive technical disclosure before playback", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("music/track-04.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const metas = page.locator(".music-detail-meta");
  await expect(metas.nth(0)).toHaveText("Creation period · Sep–Dec 2024");
  await expect(metas.nth(1)).toContainText("Echoes of Two Years");
  await expect(metas.nth(1)).toContainText(
    "Lyrics · Composition · Arrangement · Vocals · Guitar · Bass · Programming · Mixing · Production — HazezZ"
  );
  const players = page.locator(".music-player-shell");
  await expect(players).toHaveCount(2);
  await expect(players.nth(0).locator(".music-player-track-title")).toHaveText(
    "AFFIZIEREN · HAZEZZ VOCAL VER."
  );
  await expect(players.nth(1).locator(".music-player-track-title")).toHaveText(
    "AFFIZIEREN · HATSUNE MIKU V4C VER."
  );
  await expect(page.locator(".music-detail-article h2").first()).toHaveText("About the work");
  await expect(page.locator(".music-detail-article h2").first().locator("xpath=following-sibling::p[1]")).toContainText(
    "began in the autumn of my nineteenth year"
  );
  await expect(page.locator(".music-detail-article h2").first().locator("xpath=following-sibling::p[1]")).toContainText(
    "The line “vision shattered by rain” returns to the summer when I was seventeen"
  );
  await expect(page.locator(".affizieren-note-summary-card")).toHaveCount(4);
  await expect(page.locator(".affizieren-note-summary-grid")).toContainText("A♯–E–A–D–G–B–E");
  await expect(page.locator(".affizieren-note-details")).not.toHaveAttribute("open", "");
  await expect(page.locator(".affizieren-note-details > summary")).toHaveText(
    "Full production and arrangement notes"
  );
  await page.locator(".affizieren-note-details > summary").click();
  await expect(page.locator(".affizieren-note-full-copy")).toContainText(
    "The solo is technically demanding, and I can’t play it perfectly live."
  );
  await expect(page.locator(".affizieren-note-full-copy")).toContainText("I wrote it by accident");
  await expect(page.locator(".affizieren-note-full-copy")).toContainText(
    "the piano sound from Guitar Pro"
  );
  await expect(page.locator(".affizieren-note-full-copy")).not.toContainText(
    "deliberately difficult to reproduce live"
  );
  await expect(page.locator(".affizieren-note-full-copy")).not.toContainText("-bar");
  await expect(page.locator(".music-player-time").first()).toContainText("/ 05:48");
  await expect(players.nth(1).locator(".music-player-time")).toContainText("/ 05:43");
  for (const [index, filename] of [
    "d535eae92e52004a1b3bdb88eca4f651.mp3",
    "ZK8iOaJLM0p2757mXaquFqQ9d36eRqkm.mp3",
  ].entries()) {
    await players.nth(index).locator(".music-player-play").click();
    await expect(page.locator(".persistent-audio-element")).toHaveAttribute(
      "src", new RegExp(filename.replace(/\./g, "\\."))
    );
    await expect.poll(() => page.locator(".persistent-audio-element").evaluate(
      (audio) => !audio.paused && audio.currentTime > 0
    )).toBe(true);
  }

  await page.goto("music/track-20.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  const supernovaMetas = page.locator(".music-detail-meta");
  await expect(supernovaMetas.nth(0)).toHaveText("Creation period · Mar–May 2022");
  await expect(supernovaMetas.nth(1)).toContainText(
    "Lyrics · Composition · Arrangement — HazezZ"
  );
  await expect(supernovaMetas.nth(1)).toContainText("Guitar — Franklimn Zhang");
  await expect(supernovaMetas.nth(1)).toContainText("Mixing — Rinya");
  await expect(page.locator(".music-detail-article")).toContainText("mixed time signatures");
  await expect(page.locator(".music-detail-article")).not.toContainText(
    "The lyrics point to no specific person, instead"
  );

  await page.goto("music/track-18.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".music-detail-article")).toContainText(
    "I wrote that on an afternoon after the rain."
  );
  await expect(page.locator(".music-detail-article")).not.toContainText("thaton");

  await page.goto("music/album-teenage-best.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".album-intro")).toContainText("2022–2024");
  await expect(page.locator(".album-intro")).toContainText("HazezZ composed every track");
  await expect(page.locator(".album-intro")).toContainText(
    "keep a record of what I was writing"
  );

  expect(errors).toEqual([]);
});

test("Affizieren keeps its duration when audio metadata is unavailable", async ({ page }) => {
  await page.route("**/d535eae92e52004a1b3bdb88eca4f651.mp3", (route) =>
    route.abort("failed")
  );
  await page.goto("music/track-04.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".music-player-time").first()).toHaveText("00:00 / 05:48");
});

test("server-rendered math catalog does not refetch its JSON payload", async ({ page }) => {
  let catalogRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/assets/data/math-catalog.json")) {
      catalogRequests += 1;
    }
  });

  await page.goto("math.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".math-list .math-card")).toHaveCount(10);
  expect(catalogRequests).toBe(0);
});

test("touch links inside technical-note cards remain directly navigable", async ({ page }, testInfo) => {
  test.skip(!isMobileProject(testInfo), "touch-navigation regression check");

  await page.goto("math.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const latestCard = page.locator(".math-list .math-card").first();
  await latestCard.locator(".math-title-link").tap();
  await expect(page).toHaveURL(/post\/when-proofs-are-no-longer-the-bottleneck\.html/);
  await expect(page.getByRole("heading", {
    name: "When Proofs Are No Longer the Bottleneck",
    exact: true,
  })).toBeVisible();

  await page.goto("math.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  const networkCard = page.locator('.math-card[data-href="notes/network_localization_structural_certificates.html"]');
  await networkCard.locator(".math-more").tap();
  await expect(page).toHaveURL(/notes\/network_localization_structural_certificates\.html/);
  await expect(page.getByRole("heading", {
    name: "网络定位中的二阶几何：研究概览",
    exact: true,
  })).toBeVisible();
});

test("mobile home hides sharing while secondary-page sharing manages focus", async ({ page }, testInfo) => {
  test.skip(!isMobileProject(testInfo), "mobile-only share interaction check");

  const errors = trackPageErrors(page);
  await page.goto("index.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const homeLogo = page.locator(".floating-site-logo");
  await expect(homeLogo).toBeHidden();
  await expect(homeLogo).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".site-share-shell")).toBeHidden();

  const drawer = page.locator("#drawer");
  const drawerLogo = drawer.locator(".drawer-logo-decoration");
  await expect(drawerLogo).toBeHidden();
  await page.locator("#openMenu").click();
  await expect(drawer).toHaveClass(/open/);
  await expect(drawerLogo).toBeVisible();
  await expect(drawerLogo.locator("img")).toHaveAttribute("src", "assets/logo-float.png");
  await page.locator("#closeMenu").click();
  await expect(drawerLogo).toBeHidden();

  const compactTargets = await page
    .locator(
      ".home-brand, .lang-btn, .menu-open, .hero-academic-link, .selected-evidence-link, " +
        ".home-footer-brand, .home-footer-email, .home-footer .obf-email-copy, .home-footer-policy a"
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => window.getComputedStyle(node).display !== "none")
        .map((node) => ({
          target: `${node.tagName.toLowerCase()}.${node.className || ""}`,
          text: (node.textContent || "").trim(),
          width: node.getBoundingClientRect().width,
          height: node.getBoundingClientRect().height,
        }))
    );
  expect(compactTargets.filter((target) => target.width < 44 || target.height < 44)).toEqual([]);
  await expect(page.locator(".hero-authority-line")).toBeVisible();
  await expect(page.locator('.hero-academic-link[href*="github.com"]')).toBeVisible();

  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const logo = page.locator(".floating-site-logo.is-share-trigger");
  const panel = page.locator(".site-share-panel");
  const closeButton = panel.locator('[data-share-action="close"]');

  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute("data-mobile-anchor", "header-language");
  await expect(logo).toHaveAttribute("aria-label", "Share this page");
  const logoBox = await logo.boundingBox();
  const headerBox = await page.locator(".site-header").boundingBox();
  const languageBox = await page.locator(".site-header .floating-lang-switch").boundingBox();
  expect(logoBox).not.toBeNull();
  expect(headerBox).not.toBeNull();
  expect(languageBox).not.toBeNull();
  expect(logoBox.width).toBeLessThanOrEqual(50);
  expect(logoBox.height).toBeLessThanOrEqual(50);
  const logoGap = logoBox.y - (headerBox.y + headerBox.height);
  expect(logoGap).toBeGreaterThanOrEqual(7.5);
  expect(Math.abs(
    logoBox.x + logoBox.width - (languageBox.x + languageBox.width)
  )).toBeLessThanOrEqual(2);

  await logo.click({ force: true });
  await expect(panel).toBeVisible();
  await expect(closeButton).toBeFocused();

  await closeButton.click();
  await expect(panel).toBeHidden();
  await expect(logo).toBeFocused();
  expect(errors).toEqual([]);
});

test("share launcher rebinds when the viewport crosses the mobile breakpoint", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "desktop-to-mobile resize regression check");

  const errors = trackPageErrors(page);
  await page.goto("music.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const shell = page.locator(".site-share-shell");
  const launcher = page.locator(".site-share-fab");
  const logo = page.locator(".floating-site-logo");

  await expect(shell).not.toHaveAttribute("data-mobile-share-via-logo", "1");
  await expect(logo).not.toHaveClass(/is-share-trigger/);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(shell).toHaveAttribute("data-mobile-share-via-logo", "1");
  await expect(launcher).toBeHidden();
  await expect(logo).toHaveClass(/is-share-trigger/);
  await expect(logo).toHaveAttribute("role", "button");

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(shell).not.toHaveAttribute("data-mobile-share-via-logo", "1");
  await expect(launcher).toBeVisible();
  await expect(logo).not.toHaveClass(/is-share-trigger/);
  expect(errors).toEqual([]);
});

test("olfactory notes page keeps Chinese and English content separated", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("olfactory.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator("body.olfactory-page")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Olfactory Notes" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Selected Scents" })).toHaveCount(0);
  await expect(page.locator(".scent-card")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Scent as Structure" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Scent Archive" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/[\u3400-\u9fff]/);

  await page.goto("olfactory.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.getByRole("heading", { name: "调香手记" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "气味作为结构" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "气味档案" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("cv and research pages render key faculty-entry nodes", async ({ page }) => {
  const errors = trackPageErrors(page);

  await page.goto("cv.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  const cvEnglish = page.locator('[data-lang-block="en"]');
  await expect(page.locator('main [data-lang-block="zh"]')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-rendered-lang', 'en');
  await expect(page.locator(".cv-utility-bar")).toBeVisible();
  await expect(page.locator("a.cv-research-link")).toBeVisible();
  await expect(page.locator(".page-last-updated-label")).toHaveText("Last updated:");
  await expect(page.locator(".page-last-updated-time")).toHaveText("October 2026");
  await expect(cvEnglish.locator("#cv-en-highlights")).toContainText("Expected graduation: 2027");
  await expect(cvEnglish.getByRole("heading", { name: "Academic Profile" })).toBeVisible();
  await expect(cvEnglish.locator("#cv-en-projects")).toContainText("Archive of Formal Proofs · July 2026");
  await expect(cvEnglish.locator("#cv-en-projects > .cv-project-list").first().locator("li")).toHaveCount(2);
  await expect(cvEnglish.getByRole("heading", { name: "Selected Evidence" })).toHaveCount(0);
  await expect(cvEnglish.getByRole("link", { name: "AFP entry" }).first()).toHaveAttribute(
    "href",
    "https://isa-afp.org/entries/Projected_Gradient_Descent.html"
  );
  await expect(cvEnglish.getByRole("link", { name: "AFP entry" }).nth(1)).toHaveAttribute(
    "href",
    "https://isa-afp.org/entries/Submodular_Greedy.html"
  );
  await expect(cvEnglish.getByRole("link", { name: "Proof document" }).nth(1)).toHaveAttribute(
    "href",
    "https://isa-afp.org/browser_info/current/AFP/Submodular_Greedy/document.pdf"
  );
  await expect(cvEnglish.locator("#cv-en-highlights")).toContainText("BSc Mathematics, University of Edinburgh");
  await expect(cvEnglish.locator("#cv-en-highlights")).toContainText("Exchange student at Cornell University, 2025–2026");
  await expect(page.locator("main")).toContainText("Feier Lyu (Fay Lyu)");
  await expect(page.locator("main")).not.toContainText("currently between");
  const collaboration = cvEnglish.locator(".cv-experience-item").filter({
    has: page.getByRole("heading", { name: "Research Collaboration with Shoham Sabach and Owen Li" }),
  });
  await expect(collaboration).toContainText("2026–Present");
  await expect(collaboration).toContainText("network structure and second-order geometry");
  await expect(collaboration).toContainText("Technical results are not yet public");
  await expect(cvEnglish.locator("#cv-en-projects")).not.toContainText("Independent Research — Optimization");
  const pgdProject = cvEnglish.locator(".cv-project-list li").filter({
    has: page.getByRole("heading", { name: "First-Order Methods for Smooth Convex Optimization in Isabelle/HOL" }),
  });
  await expect(pgdProject).toContainText("Archive of Formal Proofs · July 2026");
  await expect(pgdProject).toContainText("An Isabelle/HOL formalization of smooth convex first-order optimization");
  const submodularProject = cvEnglish.locator(".cv-project-list li").filter({ hasText: "Wenda Li" });
  await expect(submodularProject).toContainText("With feedback and guidance from Wenda Li.");
  const industry = cvEnglish.locator(".cv-experience-item").filter({
    has: page.getByRole("heading", { name: "Data Engineering Intern" }),
  });
  await expect(industry).toContainText("Liblib AI (Beijing Qidian Xingyu Technology Co., Ltd.)");
  await expect(industry).toContainText("Jun 2025 – Jul 2025");
  await expect(industry).toContainText(
    "Wrote SQL in Alibaba Cloud DataWorks to answer data requests from the operations team"
  );
  await expect(cvEnglish.getByRole("heading", { name: "Patents" })).toBeVisible();
  await expect(cvEnglish.locator("#cv-en-projects")).toContainText(
    "Application No. 202411275605.1, pending"
  );
  await expect(cvEnglish.locator("#cv-en-projects")).toContainText("Role: Co-inventor");
  await expect(cvEnglish.locator("#cv-en-projects")).toContainText(
    "Patent No. ZL202422234130.3, granted July 4, 2025"
  );
  await expect(cvEnglish.locator("#cv-en-experience")).not.toContainText("Data Analytics");
  await expect(cvEnglish.locator("#cv-en-experience")).not.toContainText("Modeling and Engineering Analysis");
  await expect(cvEnglish.getByRole("link", { name: "ORCID 0009-0000-5670-8831" })).toHaveAttribute(
    "href",
    "https://orcid.org/0009-0000-5670-8831"
  );
  await expect(cvEnglish.getByRole("link", { name: "AFP author profile" })).toHaveAttribute(
    "href",
    "https://isa-afp.org/authors/lyu/"
  );
  await expect(cvEnglish.locator('a[data-email-key="school"]')).toHaveAttribute(
    "href",
    "mailto:s2528336@ed.ac.uk"
  );
  const personSameAs = await page.locator("#chronohaze-structured-data").evaluate((node) => {
    const graph = JSON.parse(node.textContent || "{}")["@graph"] || [];
    const person = graph.find((entry) => entry && entry["@type"] === "Person");
    return person ? person.sameAs || [] : [];
  });
  expect(personSameAs).toEqual(expect.arrayContaining([
    "https://orcid.org/0009-0000-5670-8831",
    "https://isa-afp.org/authors/lyu/",
  ]));

  await page.goto("cv.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  const cvChinese = page.locator('[data-lang-block="zh"]');
  await expect(page.locator(".page-last-updated-label")).toHaveText("最近更新：");
  await expect(page.locator(".page-last-updated-time")).toHaveText("2026 年 10 月");
  await expect(cvChinese.locator("#cv-zh-projects")).toContainText("Archive of Formal Proofs · 2026年7月");
  await expect(cvChinese.locator("#cv-zh-projects")).not.toContainText("等待审核");
  await expect(cvChinese.locator("#cv-zh-projects")).toContainText(
    "Wenda Li 提供了审阅意见和指导。"
  );
  await expect(cvChinese.locator("#cv-zh-projects")).not.toContainText(
    /Selected Work|Submitted Formalization|Patents|development/
  );
  await expect(cvChinese.locator("#cv-zh-projects")).toContainText("网络结构与二阶几何");
  await expect(cvChinese.locator("#cv-zh-experience")).toContainText("数据工程实习生");
  await expect(cvChinese.locator("#cv-zh-experience")).toContainText("2025 年 6 月–7 月");
  const currentYear = await page.evaluate(() => new Date().getFullYear());
  await expect(page.locator(".footer-copy")).toHaveText(`© ${currentYear} CHRONOHAZE。由 GitHub Pages 托管。`);

  await page.goto("research.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator("body.research-landing-page")).toBeVisible();
  await expect(page.locator('.research-hero [data-lang-block="zh"] h1')).toHaveText("研究陈述");
  await expect(page.locator('.research-hero [data-lang-block="zh"]')).toContainText(
    "我的工作目前有两个方向"
  );
  await expect(page.locator('#research-questions [data-lang-block="zh"] li')).toHaveCount(3);
  await expect(page.locator('#research-questions ol[data-lang-block="zh"]')).toContainText(
    "已建立的概率运行语义"
  );
  await expect(page.locator('#research-questions ol[data-lang-block="zh"]')).toContainText("哪些图结构与几何条件控制其二阶行为");
  await expect(page.locator("#research-projects")).toBeVisible();
  await expect(page.locator("#research-outputs")).toBeVisible();
  await expect(page.locator('#research-projects [data-lang-block="zh"] .research-project-card')).toHaveCount(2);
  await expect(page.locator('main [data-lang-block="en"]')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-rendered-lang', 'zh');
  const formalizationLine = page.locator(
    '#research-projects [data-lang-block="zh"] .research-project-card'
  ).first();
  await expect(formalizationLine).toContainText("原来的保证还需要哪些条件");
  await expect(formalizationLine).toContainText("未发表扩展：StochasticGreedy");
  await expect(formalizationLine).toContainText("理想随机位语义、期望近似保证与预言机调用次数界");
  await expect(page.locator("#research-outputs .research-output-card")).toHaveCount(0);
  await expect(page.locator("#research-outputs").getByRole("link", { name: "查看代表性工作" })).toHaveAttribute(
    "href", "projects.html"
  );
  await expect(formalizationLine.getByRole("link", { name: "阅读当前研究记录", exact: true })).toHaveAttribute(
    "href", "post/stochasticgreedy-executable-refinement.html?lang=zh"
  );
  await expect(page.locator("#research-perspective")).toContainText("每一步究竟用了哪个假设");
  await expect(page.locator('main')).not.toContainText('Metalcore Piano Lab');
  await expect(page.locator('main')).not.toContainText('SUPPORTING COMPUTATIONAL');

  await page.goto("research.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".research-thesis-line")).toHaveText(
    "My work currently has two main directions. The first is formal verification of optimization algorithms in Isabelle/HOL, including submodular greedy methods and projected gradient descent. The second is nonconvex network localization, where I study how network structure shapes second-order geometry near stationary points."
  );
  await expect(page.locator("#research-questions .research-question-list")).toContainText(
    "How can executable selection be improved and evaluated using the established probabilistic run semantics and oracle-cost bounds?"
  );
  await expect(page.locator("#research-outputs .research-output-card")).toHaveCount(0);
  await expect(page.locator("#research-outputs").getByRole("link", { name: "View Selected Work" })).toHaveAttribute(
    "href", "projects.html"
  );

  expect(errors).toEqual([]);
});

test("academic prose is legible and CV entrances expose a valid PDF download", async ({ page, request }) => {
  for (const lang of ["en", "zh"]) {
    for (const name of ["index", "cv"]) {
      await page.goto(`${name}.html?lang=${lang}`, { waitUntil: "domcontentloaded" });
      await waitForCriticalLoaderRelease(page);
      const link = page.locator('a[download][href="assets/Feier-Lyu-CV.pdf"]');
      await expect(link).toHaveText(lang === "en" ? "Download CV (PDF)" : "下载 CV（PDF）");
      const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
      expect(download.suggestedFilename()).toBe("Feier-Lyu-CV.pdf");
      // Chromium may cancel saving from the local self-signed HTTPS server.
      // Check the browser download event and validate the actual payload below.
    }
    for (const [name, selector] of [
      ["academic", ".academic-evidence-list p:not(.academic-proof-kicker)"],
      ["projects", ".academic-evidence-list p:not(.academic-proof-kicker)"],
      ["research", ".research-thesis-line"],
      ["cv", ".policy p"],
    ]) {
      await page.goto(`${name}.html?lang=${lang}`, { waitUntil: "domcontentloaded" });
      await waitForCriticalLoaderRelease(page);
      const textStyle = await page.locator(selector).first().evaluate((el) => {
        const style = getComputedStyle(el);
        return { font: style.fontFamily, size: parseFloat(style.fontSize), leading: parseFloat(style.lineHeight), color: style.color };
      });
      expect(textStyle.font).toContain(lang === "en" ? "Chronohaze Sans Latin" : "Chronohaze Sans SC");
      expect(textStyle.size).toBeGreaterThanOrEqual(16);
      expect(textStyle.leading / textStyle.size).toBeGreaterThanOrEqual(1.75);
      expect(textStyle.color).toBe("rgb(41, 52, 67)");
    }
  }
  const response = await request.get("assets/Feier-Lyu-CV.pdf");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("Chinese academic surfaces do not expose English interface labels", async ({ page }) => {
  const bannedInterfaceCopy =
    /Selected Work|Submitted Formalization|Patents|PUBLISHED|ONGOING COLLABORATION|EXPLORATORY NOTE|full Isabelle\/HOL development/;

  for (const path of ["academic.html", "projects.html", "cv.html"]) {
    await page.goto(`${path}?lang=zh`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    const chineseBlocks = await page
      .locator('main [data-lang-block="zh"]')
      .allInnerTexts();
    expect(chineseBlocks.join(" ")).not.toMatch(bannedInterfaceCopy);
  }
});

test("selected work page primary navigation omits Work and follows the language switch", async ({ page }) => {
  await page.goto("projects.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const primaryLinks = page.locator(".site-header .nav > a");
  await expect(primaryLinks).toHaveText(["Home", "Academic", "Profile", "Search"]);
  await expect(primaryLinks.filter({ hasText: "Work" })).toHaveCount(0);
  await expect(page.locator('.site-header .nav > a[data-nav-key="academic"]')).toHaveClass(
    /active/
  );

  await page.locator('.floating-lang-btn[data-lang="zh"]').click();
  await expect(page).toHaveURL(/(?:\?|&)lang=zh(?:&|$)/);
  await expect(primaryLinks).toHaveText(["主页", "学术", "个人档案", "搜索"]);
  await expect(page.locator(".site-header .nav .nav-studio-trigger")).toHaveText("工作室");
  await expect(page.locator('.floating-lang-btn[data-lang="zh"]')).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".site-header .nav > a")).toHaveText([
    "主页",
    "学术",
    "个人档案",
    "搜索",
  ]);
});

test("academic section navigation stays on the three canonical destinations", async ({ page }) => {
  const pages = [
    { path: "academic.html", active: null },
    { path: "research.html", active: "研究陈述" },
    { path: "projects.html", active: "代表性工作" },
    { path: "math.html", active: "技术笔记" },
    { path: "notes/huber_glm_sparsification_refinement_note.html", active: "技术笔记", back: true },
    { path: "notes/theorem11_convexity_note.html", active: "技术笔记", back: true },
    { path: "notes/ttgda_second_order_tracking_note.html", active: "技术笔记", back: true },
    { path: "post/first-isabelle-proof.html", active: "技术笔记", footerNav: true },
    { path: "post/isabelle-submodular-greedy.html", active: "技术笔记", footerNav: true },
    { path: "post/metalcore-piano-lab.html", active: "技术笔记", footerNav: true },
    { path: "post/projected-gradient-descent-isabelle-hol.html", active: "技术笔记", footerNav: true },
    { path: "post/spring-2026.html", active: "技术笔记", footerNav: true },
    { path: "post/submodular-greedy-formalization-enters-afp.html", active: "技术笔记", footerNav: true },
    { path: "post/theorem-to-framework-isabelle-submodular.html", active: "技术笔记", footerNav: true },
  ];
  const expectedLabels = ["代表性工作", "研究陈述", "技术笔记"];
  const expectedPaths = ["/projects.html", "/research.html", "/math.html"];

  for (const item of pages) {
    await page.goto(`${item.path}?lang=zh`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);

    const nav = page.locator(".academic-local-nav");
    const links = nav.locator(".academic-local-link");
    await expect(links).toHaveCount(3);
    await expect(links).toHaveText(expectedLabels);

    const destinations = await links.evaluateAll((anchors) =>
      anchors.map((anchor) => new URL(anchor.href).pathname)
    );
    expectedPaths.forEach((expectedPath, index) => {
      expect(destinations[index]).toMatch(new RegExp(`${expectedPath.replace(".", "\\.")}$`));
    });

    const activeLinks = nav.locator(".academic-local-link.is-active");
    if (item.active) {
      await expect(activeLinks).toHaveCount(1);
      await expect(activeLinks).toHaveText(item.active);
    } else {
      await expect(activeLinks).toHaveCount(0);
    }

    if (item.back) {
      await expect(page.locator(".note-detail-back")).toHaveText("返回技术笔记");
    }

    if (item.footerNav) {
      const footerRows = page.locator(".academic-hub-links-label + .research-link-row");
      await expect.poll(async () => footerRows.count()).toBeGreaterThan(0);
      for (let index = 0; index < await footerRows.count(); index += 1) {
        await expect(footerRows.nth(index).locator("a")).toHaveText(expectedLabels);
      }
    }
  }
});

test("album page renders cover and track links", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("music/album-ipomoea-alba.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(
    page.locator('.album-track-link[href="track-seaside-town.html"] .album-track-name')
  ).toHaveText("浮游");

  await expect(page.locator(".album-cover img")).toBeVisible();
  await expect(page.locator(".album-authorship")).toHaveText(
    "除特别说明外，作品的写作、编曲、演奏、录制与制作均由 HazezZ 完成。"
  );
  await expect(page.locator(".album-note")).toHaveCount(6);
  await expect(page.locator(".album-intro")).toContainText("作品本身就是留下来的部分");
  await expect(page.locator(".album-intro")).not.toContainText("屏幕、时差");
  await expect(page.locator(".album-intro")).not.toContainText("如果有一天被听见");
  await expect(page.locator('.album-track-link[href="track-felix.html"] .album-track-status')).toHaveText("待上传音频");
  await expect.poll(async () => page.locator(".album-tracklist .album-track-link").count()).toBeGreaterThan(10);
  await expect
    .poll(async () => page.locator(".album-tracklist [data-track-status], .album-tracklist .track-status-badge").count())
    .toBeGreaterThan(0);

  await page.goto("music/album-ipomoea-alba.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(
    page.locator('.album-track-link[href="track-seaside-town.html"] .album-track-name')
  ).toHaveText("mer d'étoiles");
  await expect(page.locator(".album-authorship")).toHaveText(
    "Written, arranged, performed and produced by HazezZ, unless otherwise noted."
  );
  await expect(page.locator(".album-note")).toHaveText(
    "This evolving album gathers rain, sea air, deep-blue persistence, imagined futures, and the distance between reality and ideal."
  );
  await expect(page.locator(".album-production-note")).toHaveText(
    "This is an evolving archive; several tracks are being re-recorded and revised."
  );
  await expect(page.locator(".album-intro")).not.toContainText("This albu");
  await expect(page.locator(".album-intro")).not.toContainText(
    "or more like a collection for now"
  );
  await expect(page.locator(".page-last-updated-row")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("最近更新");
  await expect(page.locator('.album-track-link[href="track-felix.html"] .album-track-status')).toHaveText("Audio pending");
  await expect(page.locator('.album-novella-entry')).toContainText("Serial in progress");

  await page.goto("music/ipomoea-alba/novella/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('.ia-chapter-list a[href]')).toHaveCount(1);
  await expect(page.locator('.ia-chapter-list a[href]')).toHaveAttribute("href", "prologue.html");
  await expect(page.locator('.ia-chapter-list a[aria-disabled="true"][href]')).toHaveCount(0);
  await page.locator('.ia-start-link').click();
  await expect(page.locator('.ia-manuscript')).not.toContainText("[ 正文 ]");
  await expect(page.locator('.ia-next')).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator('.ia-next')).not.toHaveAttribute("href");
  await page.goto("music/ipomoea-alba/novella/01.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('.ia-manuscript')).toContainText("本章仍在写作，暂未开放");
  await expect(page.locator('.ia-manuscript')).not.toContainText("[ 正文 ]");

  expect(errors).toEqual([]);
});

test("Studio tab shares the desktop navigation box alignment", async ({ page }, testInfo) => {
  test.skip(
    !["chromium", "webkit"].includes(testInfo.project.name),
    "desktop-engine geometry regression check"
  );
  await page.setViewportSize({ width: 1468, height: 500 });

  for (const lang of ["zh", "en"]) {
    const errors = trackPageErrors(page);
    await page.goto(`academic.html?lang=${lang}`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);

    const alignment = await page.evaluate(() => {
      const reference = document.querySelector(".site-header .nav > a");
      const studio = document.querySelector(".site-header .nav-studio-trigger");
      if (!reference || !studio) return null;
      const referenceRect = reference.getBoundingClientRect();
      const studioRect = studio.getBoundingClientRect();
      return {
        topDelta: studioRect.top - referenceRect.top,
        heightDelta: studioRect.height - referenceRect.height,
        referencePaddingBottom: window.getComputedStyle(reference).paddingBottom,
        studioPaddingBottom: window.getComputedStyle(studio).paddingBottom,
      };
    });

    expect(alignment).not.toBeNull();
    expect(Math.abs(alignment.topDelta)).toBeLessThan(0.1);
    expect(Math.abs(alignment.heightDelta)).toBeLessThan(0.1);
    expect(alignment.studioPaddingBottom).toBe(alignment.referencePaddingBottom);
    expect(errors).toEqual([]);
  }
});

test("secondary pages keep mobile nav within the viewport", async ({ page }, testInfo) => {
  const runsMobileNavCheck = isMobileProject(testInfo) || testInfo.project.name === "chromium";
  test.skip(!runsMobileNavCheck, "mobile-only nav safety check");

  if (testInfo.project.name === "chromium") {
    await page.setViewportSize({ width: 390, height: 844 });
  }

  const pages = [
    "policy.html",
    "accessibility.html",
    "olfactory.html",
    "search.html",
    "music/album-ipomoea-alba.html",
    "music/album-teenage-best.html",
  ];

  for (const path of pages) {
    const errors = trackPageErrors(page);
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);

    await expect(page.locator(".site-header .nav")).toBeVisible();
    await expect(page.locator(".site-header .nav a")).toHaveCount(6);
    await expect(page.locator(".site-header .brand img")).toHaveAttribute(
      "src",
      /logo-header\.png$/
    );
    await expect(page.locator(".cursor-atmosphere-layer")).toHaveCount(0);

    const navTargets = await page.locator(".site-header .nav a").evaluateAll((links) =>
      links.map((link) => (link.getAttribute("href") || "").replace(/^\.\.\//, ""))
    );
    expect(navTargets).toEqual([
      "index.html",
      "academic.html",
      "cv.html",
      "music.html",
      "photography.html",
      "search.html",
    ]);

    const metrics = await page.evaluate(() => {
      const nav = document.querySelector(".site-header .nav");
      const header = document.querySelector(".site-header");
      const body = document.body;
      const root = document.documentElement;
      const visibleTargetHeights = nav
        ? Array.from(nav.querySelectorAll("a, .nav-studio-trigger"))
            .map((target) => target.getBoundingClientRect().height)
            .filter((height) => height > 0)
        : [];
      return {
        viewport: window.innerWidth,
        filmGrainContent: window.getComputedStyle(document.body, "::before").content,
        rootScrollWidth: root ? root.scrollWidth : 0,
        bodyScrollWidth: body ? body.scrollWidth : 0,
        headerScrollWidth: header ? header.scrollWidth : 0,
        navScrollWidth: nav ? nav.scrollWidth : 0,
        minNavTargetHeight: visibleTargetHeights.length
          ? Math.min(...visibleTargetHeights)
          : 0,
      };
    });

    expect(metrics.rootScrollWidth).toBeLessThanOrEqual(metrics.viewport + 2);
    expect(metrics.filmGrainContent).toBe("none");
    expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(metrics.viewport + 2);
    expect(metrics.headerScrollWidth).toBeLessThanOrEqual(metrics.viewport + 2);
    expect(metrics.navScrollWidth).toBeLessThanOrEqual(metrics.viewport + 2);
    expect(metrics.minNavTargetHeight).toBeGreaterThanOrEqual(44);

    const studioMenu = page.locator(".site-header .nav-studio-menu");
    const studioTrigger = studioMenu.locator(".nav-studio-trigger");
    const triggerTopBeforeOpen = await studioTrigger.evaluate(
      (trigger) => trigger.getBoundingClientRect().top
    );
    await studioTrigger.click();
    await expect(studioMenu).toHaveAttribute("open", "");
    const triggerTopWhileOpen = await studioTrigger.evaluate(
      (trigger) => trigger.getBoundingClientRect().top
    );
    expect(Math.abs(triggerTopWhileOpen - triggerTopBeforeOpen)).toBeLessThan(1);
    const studioTargetHeights = await studioMenu
      .locator(".nav-studio-panel a")
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
    expect(studioTargetHeights.every((height) => height >= 44)).toBe(true);

    await page.locator("main").dispatchEvent("click");
    await expect(studioMenu).not.toHaveAttribute("open", "");
    await expect(studioTrigger).not.toBeFocused();
    const triggerTopAfterDismiss = await studioTrigger.evaluate(
      (trigger) => trigger.getBoundingClientRect().top
    );
    expect(Math.abs(triggerTopAfterDismiss - triggerTopBeforeOpen)).toBeLessThan(1);

    expect(errors).toEqual([]);
  }
});

test("music detail lyrics span the full mobile viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "single-engine geometry regression check");
  await page.setViewportSize({ width: 390, height: 844 });

  const errors = trackPageErrors(page);
  await page.goto("music/track-04.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const lyrics = page.locator(".music-detail-article > .lyrics-showcase");
  await expect(lyrics).toBeVisible();

  const geometry = await lyrics.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      width: rect.width,
      viewport: window.innerWidth,
      rootScrollWidth: document.documentElement.scrollWidth,
    };
  });

  expect(Math.abs(geometry.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.right - geometry.viewport)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.width - geometry.viewport)).toBeLessThanOrEqual(1);
  expect(geometry.rootScrollWidth).toBeLessThanOrEqual(geometry.viewport + 1);
  expect(errors).toEqual([]);
});

test("selected music and photography reuse their index descriptions", async ({ page }) => {
  await page.goto("music/track-04.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Odd-meter fragments, low-end scaffolding, and emotional melody lines crossing each other. A vision shattered by rain, rising in deep blue-grey-white tide."
  );

  await page.goto("photo/photo-07.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Height, speed, and camera shake let the city lose its stable shape."
  );
});

test("Chinese mobile pages use the same self-hosted faces as desktop", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const pages = [
    { path: "index.html?lang=zh", title: ".hero-right h1" },
    { path: "academic.html?lang=zh", title: '[data-lang-block="zh"] h1' },
    { path: "math.html?lang=zh", title: ".page-head h1" },
    { path: "research.html?lang=zh", title: '[data-lang-block="zh"] h1' },
    { path: "projects.html?lang=zh", title: '[data-lang-block="zh"] h1' },
    { path: "cv.html?lang=zh", title: '[data-lang-block="zh"] h1' },
    { path: "music.html?lang=zh", title: ".music-hero-copy h1" },
    { path: "music/track-04.html?lang=zh", title: ".music-detail-article h1" },
    { path: "photography.html?lang=zh", title: ".page-head h1" },
    { path: "olfactory.html?lang=zh", title: ".olfactory-hero h1" },
    { path: "search.html?lang=zh", title: ".page-head h1" },
  ];

  for (const entry of pages) {
    const errors = trackPageErrors(page);
    await page.goto(entry.path, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);

    const typography = await page.locator(entry.title).first().evaluate(async (title) => {
      await document.fonts.ready;
      const family = window.getComputedStyle(title).fontFamily;
      const loadedFaces = await document.fonts.load('400 32px "Cormorant Garamond"', "Chronohaze");
      const loadedCjkSerif = await document.fonts.load('400 24px "Chronohaze Serif SC"', "网络定位");
      const loadedCjkSans = await document.fonts.load('400 16px "Chronohaze Sans SC"', "移动字体");
      return {
        family,
        loadedCormorant: loadedFaces.length > 0,
        loadedCjkSerif: loadedCjkSerif.length > 0,
        loadedCjkSans: loadedCjkSans.length > 0,
      };
    });
    expect(typography.family).toMatch(/cormorant(?:garamond)?(?:-light)?(?:\s+garamond)?/i);
    expect(typography.family).toContain("Chronohaze Serif SC");
    expect(typography.loadedCormorant).toBe(true);
    expect(typography.loadedCjkSerif).toBe(true);
    expect(typography.loadedCjkSans).toBe(true);
    expect(errors).toEqual([]);
    errors.stop();
  }

  await page.goto("music/track-04.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".music-detail-article h1")).toHaveCSS(
    "font-family",
    /Cormorant Garamond/
  );
});

test("academic gateway pages mount only the selected language", async ({ page }) => {
  const pages = [
    { path: "academic.html?lang=zh", active: "zh", inactive: "en" },
    { path: "research.html?lang=en", active: "en", inactive: "zh" },
    { path: "cv.html?lang=zh", active: "zh", inactive: "en" },
    { path: "projects.html?lang=en", active: "en", inactive: "zh" },
  ];

  for (const item of pages) {
    await page.goto(item.path, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    await expect(page.locator("body")).toHaveAttribute("data-rendered-lang", item.active);
    await expect(page.locator(`main [data-lang-block="${item.inactive}"]`)).toHaveCount(0);
    await expect(page.locator(`main [data-lang-block="${item.active}"]`).first()).toBeVisible();
    await expect(page.locator(".site-header .floating-lang-switch")).toHaveCount(1);
    await expect(page.locator(".site-header .floating-lang-switch")).toBeVisible();

    const nextLang = item.active === "zh" ? "en" : "zh";
    await page.locator(`.site-header .floating-lang-btn[data-lang="${nextLang}"]`).click();
    await expect(page.locator("body")).toHaveAttribute("data-rendered-lang", nextLang);
    await expect(page).toHaveURL(new RegExp(`[?&]lang=${nextLang}(?:&|$)`));
    await expect(page.locator(`main [data-lang-block="${item.active}"]`)).toHaveCount(0);
    await expect(page.locator(`main [data-lang-block="${nextLang}"]`).first()).toBeVisible();
  }
});

test("academic page isolates languages and renders a concise academic index", async ({ page }, testInfo) => {
  const errors = trackPageErrors(page);

  await page.goto("academic.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const evidence = page.locator("#selected-academic-work");
  await expect(evidence).toBeVisible();
  await expect(evidence.locator('[data-lang-block="zh"]')).toBeVisible();
  await expect(page.locator('main [data-lang-block="en"]')).toHaveCount(0);
  await expect(page.locator('.research-hero [data-lang-block="zh"] .academic-snapshot-list')).toHaveCount(2);
  await expect(page.locator('.research-hero [data-lang-block="zh"] .academic-snapshot-list li')).toHaveCount(4);
  await expect(page.locator('.research-hero [data-lang-block="zh"]')).toContainText(
    "我研究优化理论与形式化验证"
  );
  await expect(page.locator('.research-hero [data-lang-block="zh"]')).toContainText(
    '合作研究网络结构与二阶几何'
  );
  await expect(evidence.getByRole("link", { name: "Greedy Algorithms for Cardinality-Constrained Submodular Maximization" })).toHaveAttribute(
    "href",
    "https://isa-afp.org/entries/Submodular_Greedy.html"
  );
  await expect(evidence.getByRole("link", { name: "个人档案" })).toHaveAttribute("href", "cv.html");
  await expect(evidence.getByRole("link", { name: "研究陈述" })).toHaveAttribute(
    "href",
    "research.html"
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await expect(page.locator("body")).toHaveAttribute("data-rendered-lang", "zh");

  await page.goto("academic.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator('main [data-lang-block="zh"]')).toHaveCount(0);
  await expect(evidence.locator('[data-lang-block="en"]')).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("body")).toHaveAttribute("data-rendered-lang", "en");
  await expect(page.getByText("Selected Publications & Ongoing Research", { exact: true })).toBeVisible();
  await expect(page.locator('.research-hero [data-lang-block="en"]')).toContainText("Feier Lyu (Fay Lyu)");
  await expect(page.locator('.research-hero [data-lang-block="en"]')).toContainText(
    "My current projects cover formalizations of submodular greedy methods"
  );
  await expect(page.locator('.research-hero [data-lang-block="en"]')).toContainText(
    'Collaborative work on network structure and second-order geometry'
  );
  await expect(evidence.locator('time[datetime="2026-05-26"]')).toHaveText("May 26, 2026");
  await expect(evidence.locator('[data-lang-block="en"]')).toContainText("AFP · 2026");
  await expect(evidence.locator('[data-lang-block="en"]')).toContainText("Ongoing collaborative research");
  await expect(page.locator("main")).not.toContainText("Born in 2005");
  await expect(page.locator("main")).not.toContainText("HazezZ");

  const academicActionSizes = await page
    .locator(".academic-local-link, .academic-proof-links a, .academic-evidence-list a")
    .evaluateAll((links) => links.map((link) => parseFloat(window.getComputedStyle(link).fontSize)));
  expect(academicActionSizes.length).toBeGreaterThan(0);
  expect(academicActionSizes.every((size) => size >= 14)).toBe(true);

  const metrics = await page.evaluate(() => ({
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.viewport + 2);

  await evidence.screenshot({
    path: `/tmp/chronohaze-academic-evidence-${testInfo.project.name}.png`,
  });
  expect(errors).toEqual([]);
});

test("publication citations and reuse links work with the keyboard in both languages", async ({ page }) => {
  const errors = trackPageErrors(page);

  for (const labels of [
    { lang: "zh", link: "论文引用与复用资源", cite: "引用（BibTeX）", reuse: "复用资源", index: "定理索引（JSON）" },
    { lang: "en", link: "Publication citations and resources", cite: "Cite (BibTeX)", reuse: "Reuse resources", index: "Theorem Index (JSON)" },
  ]) {
    await page.goto(`research.html?lang=${labels.lang}`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    await page.getByRole("link", { name: labels.link, exact: true }).click();
    await expect(page).toHaveURL(/academic\.html(?:\?[^#]*)?#selected-academic-work$/);
    await waitForCriticalLoaderRelease(page);
    await expect(page.locator("body")).toHaveAttribute("data-rendered-lang", labels.lang);
    await expect.poll(() => page.evaluate(() => {
      const heading = document.querySelector("#selected-academic-work h2").getBoundingClientRect();
      const header = document.querySelector(".site-header").getBoundingClientRect();
      return heading.top >= header.bottom && heading.bottom <= window.innerHeight;
    })).toBe(true);

    const rows = page.locator(".academic-gateway-evidence > li").filter({ has: page.locator("time") });
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all()) {
      await expect(row.locator("details[open]")).toHaveCount(0);
      const cite = row.locator("summary").filter({ hasText: labels.cite });
      await cite.focus();
      await page.keyboard.press("Enter");
      await expect(row.locator("pre code")).toBeVisible();
      await expect(row.locator("pre code")).toContainText("journal = {Archive of Formal Proofs}");
      const cff = row.getByRole("link", { name: "CITATION.cff" });
      await expect(cff).toHaveAttribute("target", "_blank");
      await expect(cff).toHaveAttribute("rel", "noopener noreferrer");

      const reuse = row.locator("summary").filter({ hasText: labels.reuse });
      await reuse.focus();
      await page.keyboard.press("Space");
      await expect(row.getByRole("link", { name: labels.index, exact: true })).toHaveAttribute(
        "href",
        /^https:\/\/raw\.githubusercontent\.com\/lyuf09\/.+\/main\/docs\/theorem-index\.json$/
      );
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(2);
  }
  expect(errors).toEqual([]);
});

test("AFP publication status stays synchronized across work page and project history", async ({ page }) => {
  const errors = trackPageErrors(page);

  await page.goto("projects.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator('main [data-lang-block="zh"]')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-rendered-lang', 'en');
  await expect(
    page.locator('#selected-work-list [data-lang-block="en"] > .academic-evidence > .academic-evidence-list li')
  ).toHaveCount(3);
  const pgdProject = page.locator(
    '#selected-work-list [data-lang-block="en"] > .academic-evidence > .academic-evidence-list li'
  ).first();
  await expect(pgdProject).toContainText("Published in the Archive of Formal Proofs on July 2, 2026");
  await expect(pgdProject).not.toContainText("Sole-authored formalization");
  await expect(pgdProject).toContainText("projection geometry");
  await expect(pgdProject).toContainText("projected-gradient mappings");
  await expect(pgdProject).toContainText("residual certificates");
  await expect(pgdProject.getByRole("link", { name: "AFP", exact: true })).toHaveAttribute(
    "href",
    "https://isa-afp.org/entries/Projected_Gradient_Descent.html"
  );
  const publishedProject = page.locator(
    '#selected-work-list [data-lang-block="en"] > .academic-evidence > .academic-evidence-list li'
  ).nth(1);
  await expect(publishedProject).toContainText("Published in the Archive of Formal Proofs on May 26, 2026");
  await expect(publishedProject).toContainText("with feedback and guidance from Wenda Li");
  await expect(publishedProject).toContainText("Unpublished extension: StochasticGreedy");
  await expect(publishedProject.getByRole("link", { name: "Software release DOI (Zenodo)", exact: true })).toHaveAttribute(
    "href",
    "https://doi.org/10.5281/zenodo.21054718"
  );
  const localizationProject = page.locator(
    '#selected-work-list [data-lang-block="en"] > .academic-evidence > .academic-evidence-list li'
  ).nth(2);
  await expect(localizationProject).toContainText("Ongoing collaboration with Shoham Sabach and Owen Li");
  await expect(localizationProject).toContainText(
    "technical results are not yet public"
  );
  await expect(localizationProject.getByRole("link", { name: "Research overview" })).toHaveAttribute(
    "href",
    "notes/network_localization_structural_certificates.html?lang=en"
  );
  const exploratoryArchive = page.locator("#exploratory-work-en");
  await expect(exploratoryArchive).toContainText("Exploratory Archive");
  await expect(exploratoryArchive).toContainText("TTGDA and Second-Order Tracking");
  await expect(exploratoryArchive).toContainText("2026-06-20");
  const bodyReadability = await publishedProject.locator("p:not(.academic-proof-kicker)").first().evaluate((node) => {
    const style = window.getComputedStyle(node);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
    };
  });
  expect(bodyReadability.fontSize).toBeGreaterThanOrEqual(14);
  expect(bodyReadability.lineHeight / bodyReadability.fontSize).toBeGreaterThanOrEqual(1.55);
  const creativePrototype = page.locator(
    '#selected-work-list [data-lang-block="en"] .academic-hub-links:not(#exploratory-work-en)'
  );
  await expect(creativePrototype).toContainText("CREATIVE COMPUTATION");
  await expect(creativePrototype).toContainText("Experimental Prototype");
  await expect(creativePrototype).toContainText("Personal project");
  await expect(creativePrototype).toContainText("In development");
  await expect(creativePrototype).toContainText("Metalcore Piano Lab");

  await page.goto("post/theorem-to-framework-isabelle-submodular.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);
  const update = page.locator('[data-lang-block="en"] .math-post-update');
  await expect(update).toBeVisible();
  await expect(update).toContainText("Published May 26, 2026");
  await expect(update).toContainText("Updated October 25, 2026");
  await expect(page.locator('[data-lang-block="en"] .article-meta').first()).toContainText("Originally posted 2026-03-14");
  await expect(update).toContainText("Post-publication extension");
  await expect(update.getByRole("link", { name: "AFP entry" })).toHaveAttribute(
    "href",
    "https://isa-afp.org/entries/Submodular_Greedy.html"
  );
  await expect(update.getByRole("link", { name: "Software release DOI (Zenodo)" })).toHaveAttribute(
    "href",
    "https://doi.org/10.5281/zenodo.21054718"
  );

  await page.goto("post/isabelle-submodular-greedy.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);
  await expect(page.getByRole("heading", { name: "Early Project Note: Formalising Submodular Greedy" })).toBeVisible();
  await expect(page.locator('[data-lang-block="en"] .article-meta')).toContainText("Feier Lyu");
  await expect(page.locator('[data-lang-block="en"] .article-meta')).not.toContainText("HazezZ");
  await expect(page.locator('[data-lang-block="en"] .math-post-update')).toContainText("Published in AFP on May 26, 2026");
  await expect(page.locator('[data-lang-block="en"] .math-post-update')).toContainText("Post-publication extension");

  expect(errors).toEqual([]);
});

test("technical notes use explicit status labels and a local Julia fractal", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.setViewportSize({ width: 1363, height: 936 });
  await page.goto("math.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const fractal = page.locator(".math-fractal-highlight");
  await expect(fractal).toBeVisible();
  await expect(fractal.locator("img")).toHaveAttribute("src", "assets/template/julia-banner.webp");
  await expect(fractal.locator("img")).toHaveAttribute("alt", "Julia fractal image");
  await expect(fractal.locator("figcaption")).toHaveAttribute("data-copy-zh", "我最喜欢的 Julia 分形");
  await expect(fractal.locator("figcaption")).toHaveAttribute("data-copy-en", "My favorite Julia fractal");
  await expect(fractal.locator("a")).toHaveCount(0);
  const fractalLayout = await fractal.evaluate((figure) => {
    const node = figure.querySelector("img");
    const image = node.getBoundingClientRect();
    const caption = figure.querySelector("figcaption").getBoundingClientRect();
    return {
      width: image.width,
      ratio: image.width / image.height,
      verticalGap: caption.top - image.bottom,
      border: getComputedStyle(node).borderTopWidth,
      shadow: getComputedStyle(node).boxShadow,
    };
  });
  expect(fractalLayout.width).toBeGreaterThanOrEqual(640);
  expect(fractalLayout.ratio).toBeCloseTo(3, 1);
  expect(fractalLayout.verticalGap).toBeGreaterThanOrEqual(12);
  expect(fractalLayout.border).toBe("0px");
  expect(fractalLayout.shadow).toBe("none");
  await expect(page.locator("#pinned-notes .math-note-status")).toHaveCount(3);
  await expect(page.locator("#exploratory-archive")).toHaveCount(0);
  await expect(page.locator("#notes-archive .math-note-status")).toHaveCount(10);
  const labels = await page.locator(".math-note-status").allTextContents();
  const allowed = new Set([
    "Published formalization",
    "Published · AFP · Sole author",
    "Publication retrospective · AFP",
    "Ongoing joint research",
    "Unpublished extension",
    "Historical note · Superseded",
    "Exploratory derivation",
    "Reading note",
    "Research Reflection",
  ]);
  expect(labels.every((label) => allowed.has(label.trim()))).toBe(true);
  const verticalOrder = await page.evaluate(() => ({
    pinned: document.querySelector("#pinned-notes").getBoundingClientRect().top,
    fractal: document.querySelector(".math-fractal-banner").getBoundingClientRect().top,
  }));
  expect(verticalOrder.pinned).toBeLessThan(936);
  expect(verticalOrder.pinned).toBeLessThan(verticalOrder.fractal);

  await page.goto("notes/theorem11_convexity_note.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".note-detail-meta")).toContainText("Reading note");
  await expect(page.locator(".note-detail-citation")).toContainText(
    "Characterizing Online and Private Learnability under Distributional Constraints via Generalized Smoothness"
  );
  await expect(page.getByRole("link", { name: "arXiv:2602.20585" })).toHaveAttribute(
    "href",
    "https://arxiv.org/abs/2602.20585"
  );
  expect(errors).toEqual([]);
});

test("shared modal-invariants note is formal, direct-link only, and non-indexable", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("shared/modal_invariants_symplectic_euler.html", {
    waitUntil: "domcontentloaded",
  });

  await expect(
    page.getByRole("heading", {
      name: "Modal Invariants and a Sharp Stability Threshold for Quadratic Symplectic Euler",
    })
  ).toBeVisible();
  await expect(page.locator(".shared-affiliation")).toHaveText(
    "BSc Mathematics (expected 2027), University of Edinburgh"
  );
  await expect(page.locator(".shared-abstract")).toContainText(
    "symplectic Euler applied to a positive-definite separable quadratic Hamiltonian"
  );
  await expect(page.locator(".shared-abstract")).toContainText(
    "power-boundedness of the linear symplectic Euler update"
  );
  await expect(page.locator(".site-header .nav a")).toHaveCount(5);
  await expect(page.locator(".academic-local-nav a")).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Back to Academic" })).toHaveAttribute(
    "href",
    "../academic.html"
  );
  await expect(page.locator("main article > section")).toHaveCount(5);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, noarchive, nosnippet"
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://lyuf09.github.io/chronohaze/shared/modal_invariants_symplectic_euler.html"
  );
  await expect(page.getByText("Back to Technical Notes")).toHaveCount(0);
  await expect(page.locator('a[href="modal_invariants_symplectic_euler.pdf"]')).toHaveCount(2);
  await expect(page.locator(".shared-pdf-frame")).toHaveAttribute(
    "src",
    "modal_invariants_symplectic_euler.pdf#view=FitH"
  );
  await expect(page.getByRole("link", { name: "Academic Profile", exact: true })).toHaveAttribute(
    "href",
    "../academic.html"
  );
  await expect(page.getByRole("link", { name: "View at JMLR" })).toHaveAttribute(
    "href",
    "https://jmlr.org/papers/v27/24-0792.html"
  );

  const discoveryData = await page.evaluate(async () => {
    const [search, sitemap] = await Promise.all([
      fetch("../assets/search-index.json").then((response) => response.text()),
      fetch("../sitemap.xml").then((response) => response.text()),
    ]);
    return { search, sitemap };
  });
  expect(discoveryData.search).not.toContain("shared/modal_invariants_symplectic_euler");
  expect(discoveryData.sitemap).not.toContain("shared/modal_invariants_symplectic_euler");

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  expect(hasOverflow).toBe(false);

  for (const archivedPath of [
    "post/dual-score-saddle-certificates.html?lang=en",
    "post/what-i-really-got-when-a-dual-route-failed.html?lang=en",
  ]) {
    await page.goto(archivedPath, { waitUntil: "domcontentloaded" });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow, noarchive"
    );
    await expect(page.locator("main")).toContainText("Owen Li");
    await expect(page.locator("main")).not.toContainText("effective resistance");
    await expect(page.locator("main")).not.toContainText("pseudoinverse");
    await expect(page.locator("main")).not.toContainText("Range(B)");
    await expect(page.locator("main")).not.toContainText("cycle-rank");
  }
  expect(errors).toEqual([]);
});

test("the reflection leads the math archive and AFP work exposes primary evidence", async ({ page }) => {
  const errors = trackPageErrors(page);

  for (const lang of ["zh", "en"]) {
    await page.goto(`post/stochasticgreedy-executable-refinement.html?lang=${lang}`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    const summary = page.locator(`article [data-lang-block="${lang}"]`);
    await expect(summary.locator(".research-public-status")).toBeVisible();
    await expect(summary.locator(".research-public-status")).toContainText(
      lang === "zh" ? "最新实现尚未公开" : "The latest implementation is not yet public"
    );
    await expect(summary).toContainText(lang === "zh" ? "理想随机位语义" : "ideal random-bit semantics");
    await expect(summary).toContainText(
      lang === "zh" ? "并不证明 PCG 输出等同于独立公平随机位" : "do not establish that PCG output is equivalent to independent fair random bits"
    );
    await expect(summary.getByRole("link", {
      name: lang === "zh" ? "GitHub · 较早公开版本" : "GitHub · Earlier public development",
      exact: true,
    })).toHaveAttribute("href", "https://github.com/lyuf09/isabelle-submodular-greedy");
  }


  await page.goto("math.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.getByRole("heading", { name: "技术笔记" })).toBeVisible();
  await expect(page.locator("main")).toContainText("Feier Lyu（Fay Lyu）");
  await expect(page.locator("#pinned-notes .academic-evidence-list li")).toHaveCount(3);
  await expect(page.locator("#pinned-notes .academic-evidence-list li").nth(0)).toContainText(
    "Isabelle Submodular Greedy Project"
  );
  await expect(page.locator("#pinned-notes .academic-evidence-list li").nth(1)).toContainText(
    "Projected Gradient Descent in Isabelle/HOL"
  );
  await expect(page.locator("#pinned-notes .academic-evidence-list li").nth(2)).toContainText(
    "网络定位中的二阶几何"
  );
  await expect(page.locator("#pinned-notes .academic-evidence-list li").nth(2)).toContainText(
    "Prof. Shoham Sabach、Owen Li"
  );
  await expect(page.locator("#exploratory-archive")).toHaveCount(0);
  await expect(page.locator('main a[href="notes/ttgda_second_order_tracking_note.html"]')).toHaveCount(0);
  await expect(page.locator("#notes-archive")).toBeVisible();
  const archiveNotes = page.locator(".math-list .math-card");
  await expect(archiveNotes).toHaveCount(10);
  await expect(archiveNotes.nth(0)).toContainText("When Proofs Are No Longer the Bottleneck");
  await expect(archiveNotes.nth(0)).toContainText("Research Reflection");
  await expect(archiveNotes.nth(0).locator(".math-date")).toHaveText("2026-10-08");
  await expect(archiveNotes.nth(1)).toContainText("从一套框架到真正会运行的随机算法");
  await expect(archiveNotes.nth(1)).toContainText("未发表扩展");
  await expect(archiveNotes.nth(2)).toContainText("网络定位中的二阶几何：研究概览");
  await expect(archiveNotes.nth(2)).toContainText("进行中的合作研究");
  await expect(archiveNotes.nth(3)).toContainText("子模贪心算法形式化正式进入 AFP");
  await expect(archiveNotes.nth(3).locator(".math-date")).toContainText("原始发布 · 2026-06-30");
  await expect(page.locator('a[href="notes/theorem11_convexity_note.html"]')).toHaveCount(0);
  await expect(page.locator('a[href="notes/huber_glm_sparsification_refinement_note.html"]')).toHaveCount(0);

  await page.goto("post/submodular-greedy-formalization-enters-afp.html?lang=zh", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);
  const zhNote = page.locator('[data-lang-block="zh"]');
  await expect(zhNote.getByRole("heading", { name: "子模贪心算法形式化正式进入 AFP" })).toBeVisible();
  await expect(zhNote).toContainText("Isabelle/HOL, submodular maximization, greedy algorithms");
  await expect(zhNote.getByRole("link", { name: "AFP 条目" })).toHaveAttribute(
    "href",
    "https://isa-afp.org/entries/Submodular_Greedy.html"
  );
  await expect(zhNote.getByRole("link", { name: "软件版本 DOI（Zenodo）" })).toHaveAttribute(
    "href",
    "https://doi.org/10.5281/zenodo.21054718"
  );
  await expect(zhNote.getByRole("link", { name: "GitHub · 较早公开版本" })).toHaveAttribute(
    "href",
    "https://github.com/lyuf09/isabelle-submodular-greedy"
  );

  await page.goto("post/submodular-greedy-formalization-enters-afp.html?lang=en", {
    waitUntil: "domcontentloaded",
  });
  await waitForCriticalLoaderRelease(page);
  await expect(page.getByRole("heading", { name: "Formalizing Submodular Greedy Is Now in the AFP" })).toBeVisible();
  await expect(page.locator('[data-lang-block="zh"]')).toBeHidden();

  const metrics = await page.evaluate(() => ({
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.viewport + 2);
  expect(errors).toEqual([]);
});

test("photography vocabulary and Blue still frames render without overflow", async ({ page }, testInfo) => {
  const errors = trackPageErrors(page);

  await page.goto("photography.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".photo-vocabulary")).toBeVisible();
  await expect(page.locator(".photo-vocabulary")).toContainText("蓝灰色光线");
  await expect(page.locator(".photo-feature-concept")).toHaveCount(3);
  await expect(page.locator(".photo-feature-why, .photo-feature-keywords")).toHaveCount(0);
  await expect(page.locator(".photo-feature-view")).toHaveCount(3);
  await expect(page.locator(".photo-feature-view").first()).toHaveText("进入系列");
  await expect(page.getByRole("heading", { name: "Blue / 跨媒介作品" })).toBeVisible();
  await expect(page.locator(".photo-blue-evidence-result")).toContainText("满分");
  await expect(page.locator(".photo-blue-evidence-stills img")).toHaveCount(5);
  await expect(page.locator("a.photo-blue-evidence-stills")).toHaveCount(1);
  await expect(page.locator(".photo-archive img[alt='']")).toHaveCount(0);
  await expect(page.locator(".photo-archive img[aria-hidden='true']")).toHaveCount(0);
  await expect(page.locator(".photo-archive img[data-alt-en][data-alt-zh]")).toHaveCount(18);
  await expect(page.locator(".nav a.active")).toHaveAttribute("aria-current", "page");

  const photographyMetrics = await page.evaluate(() => ({
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(photographyMetrics.scrollWidth).toBeLessThanOrEqual(photographyMetrics.viewport + 2);

  await page.locator(".photo-vocabulary").screenshot({
    path: `/tmp/chronohaze-photo-vocabulary-${testInfo.project.name}.png`,
  });

  await page.route("**/assets/template/blue.mp4", (route) => route.abort());
  await page.goto("photo/blue.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".photo-blue-statement")).toContainText("同一个记忆空间");
  await expect(page.locator(".photo-blue-article > .article-meta")).toHaveCount(1);
  await expect(page.locator(".photo-blue-award")).toHaveText(
    "A-LEVEL PHOTOGRAPHY FINAL PROJECT · AWARDED FULL MARKS"
  );
  await expect(page.locator(".photo-blue-article")).not.toContainText(
    "A-level Photography final outcome"
  );
  const blueHeaderRows = await page.evaluate(() => {
    const date = document.querySelector(".photo-blue-page .photo-detail-date");
    const award = document.querySelector(".photo-blue-page .photo-blue-award");
    const credit = document.querySelector(".photo-blue-page .photo-blue-credit");
    const read = (node) => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    };
    return { date: read(date), award: read(award), credit: read(credit) };
  });
  expect(blueHeaderRows.award.top).toBeGreaterThanOrEqual(blueHeaderRows.date.bottom);
  expect(blueHeaderRows.credit.top).toBeGreaterThanOrEqual(blueHeaderRows.award.bottom);
  await expect(page.locator(".photo-blue-still-grid img")).toHaveCount(5);
  await expect
    .poll(async () => {
      return page.locator(".photo-blue-still-grid img").evaluateAll((images) => {
        return images.filter((image) => image.complete && image.naturalWidth > 0).length;
      });
    })
    .toBe(5);

  const blueMetrics = await page.evaluate(() => ({
    viewport: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    columns: getComputedStyle(document.querySelector(".photo-blue-still-grid")).gridTemplateColumns,
  }));
  expect(blueMetrics.scrollWidth).toBeLessThanOrEqual(blueMetrics.viewport + 2);
  if (testInfo.project.name === "iphone13") {
    expect(blueMetrics.columns.trim().split(/\s+/)).toHaveLength(1);
  }

  await page.locator(".photo-blue-stills").screenshot({
    path: `/tmp/chronohaze-blue-stills-${testInfo.project.name}.png`,
  });
  expect(errors).toEqual([]);
});

test("photography archive dates use one numeric format", async ({ page }) => {
  await page.goto("photography.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const exactDates = await page.locator(".photo-archive .photo-date").evaluateAll((nodes) =>
    nodes
      .map((node) => (node.textContent || "").trim())
      .filter((value) => /^\d/.test(value) && !value.includes("·"))
  );
  expect(exactDates).toEqual(expect.arrayContaining(["18/05/2026", "30/08/2025"]));
  expect(exactDates.every((value) => /^\d{2}\/\d{2}\/\d{4}$/.test(value))).toBe(true);
});

test("photo detail lead image prefers a landscape composition", async ({ page }) => {
  await page.goto("photo/photo-13.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const hero = page.locator(
    '.photo-detail-lead-composition .photo-detail-item[data-photo-slot="hero"] img'
  );
  await expect(hero).toHaveCount(1);
  await expect(hero).toHaveAttribute(
    "data-full-res-src",
    /64569d_db5c80b9c2dc4e60bd05ff0831f66e12~mv2\.jpg$/
  );
});

test("photo lightbox zoom stays anchored, pans smoothly, and protects images", async ({
  page,
}, testInfo) => {
  const errors = trackPageErrors(page);
  await page.route("**/assets/images/wix/**", (route) =>
    route.fulfill({
      path: "assets/images/wix/64569d_579d08bc89b24604ae2cabe0f85a7bcc~mv2-960.webp",
      contentType: "image/webp",
    })
  );
  await page.goto("photo/photo-01.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  const sourceImage = page.locator(".photo-detail-gallery img").first();
  await expect(sourceImage).toHaveAttribute("draggable", "false");
  await sourceImage.click();

  const lightbox = page.locator(".photo-lightbox");
  const viewport = lightbox.locator(".photo-lightbox-viewport");
  const image = lightbox.locator(".photo-lightbox-image");
  await expect(lightbox).toBeVisible();
  for (const button of await lightbox.locator(".photo-lightbox-controls button").all()) {
    await expect(button).toHaveCSS("color", "rgba(249, 251, 255, 0.94)");
  }
  await expect(image).toHaveAttribute("data-media-protected", "1");
  await expect(image).toHaveAttribute("draggable", "false");
  await expect(lightbox).toHaveAttribute("data-zoom", "100");
  await expect(image).toHaveCSS("opacity", "1");
  const initialLayout = await viewport.evaluate((node) => {
    const viewportRect = node.getBoundingClientRect();
    const imageRect = node.querySelector(".photo-lightbox-image").getBoundingClientRect();
    return {
      centerOffsetX:
        imageRect.left + imageRect.width / 2 - (viewportRect.left + viewportRect.width / 2),
      centerOffsetY:
        imageRect.top + imageRect.height / 2 - (viewportRect.top + viewportRect.height / 2),
    };
  });
  expect(Math.abs(initialLayout.centerOffsetX)).toBeLessThan(2);
  expect(Math.abs(initialLayout.centerOffsetY)).toBeLessThan(2);

  const contextMenuPrevented = await image.evaluate((node) => {
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    return !node.dispatchEvent(event);
  });
  expect(contextMenuPrevented).toBe(true);

  await lightbox.locator(".photo-lightbox-btn-zoom-in").click();
  await expect(lightbox).toHaveAttribute("data-zoom", "132");
  await expect(viewport).toHaveClass(/is-zoomed/);

  const viewportBox = await viewport.boundingBox();
  expect(viewportBox).not.toBeNull();
  const focusX = viewportBox.x + viewportBox.width * 0.7;
  const focusY = viewportBox.y + viewportBox.height * 0.45;
  if (!isMobileProject(testInfo)) {
    await page.mouse.move(focusX, focusY);
    await page.mouse.wheel(0, -420);
    await expect.poll(async () => Number(await lightbox.getAttribute("data-zoom"))).toBeGreaterThan(132);

    const beforePan = await image.evaluate((node) => node.style.transform);
    await page.mouse.move(viewportBox.x + viewportBox.width / 2, viewportBox.y + viewportBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      viewportBox.x + viewportBox.width / 2 - 70,
      viewportBox.y + viewportBox.height / 2 - 35,
      { steps: 4 }
    );
    await page.mouse.up();
    const afterPan = await image.evaluate((node) => node.style.transform);
    expect(afterPan).not.toBe(beforePan);
  }

  const scrollPosition = await viewport.evaluate((node) => ({
    left: node.scrollLeft,
    top: node.scrollTop,
  }));
  expect(scrollPosition).toEqual({ left: 0, top: 0 });

  await lightbox.locator(".photo-lightbox-btn-zoom-reset").click();
  await expect(lightbox).toHaveAttribute("data-zoom", "100");
  const resetTransform = await image.evaluate((node) => node.style.transform);
  expect(resetTransform).toMatch(
    /^translate3d\(0(?:\.0+)?px, 0(?:\.0+)?px, 0(?:\.0+)?px\) scale\(1(?:\.0+)?\)$/
  );

  await lightbox.locator(".photo-lightbox-btn-close").click();
  await expect(lightbox).toBeHidden();

  await page.setViewportSize({ width: 393, height: 852 });
  await sourceImage.click();
  await expect(lightbox).toBeVisible();
  const mobileLayout = await lightbox.evaluate((node) => {
    const rootRect = node.getBoundingClientRect();
    const buttons = Array.from(node.querySelectorAll(".photo-lightbox-btn"));
    return {
      rootWidth: rootRect.width,
      scrollWidth: node.scrollWidth,
      buttonWidths: buttons.map((button) => button.getBoundingClientRect().width),
      buttonHeights: buttons.map((button) => button.getBoundingClientRect().height),
    };
  });
  expect(mobileLayout.scrollWidth).toBeLessThanOrEqual(mobileLayout.rootWidth + 1);
  expect(Math.min(...mobileLayout.buttonWidths)).toBeGreaterThanOrEqual(40);
  expect(Math.min(...mobileLayout.buttonHeights)).toBeGreaterThanOrEqual(40);

  const mobileViewport = lightbox.locator(".photo-lightbox-viewport");
  await mobileViewport.dispatchEvent("pointerdown", {
    pointerId: 21,
    pointerType: "touch",
    clientX: 120,
    clientY: 420,
    button: 0,
  });
  await mobileViewport.dispatchEvent("pointerdown", {
    pointerId: 22,
    pointerType: "touch",
    clientX: 270,
    clientY: 420,
    button: 0,
  });
  await mobileViewport.dispatchEvent("pointermove", {
    pointerId: 22,
    pointerType: "touch",
    clientX: 330,
    clientY: 420,
    button: 0,
  });
  await mobileViewport.dispatchEvent("pointerup", {
    pointerId: 22,
    pointerType: "touch",
    clientX: 330,
    clientY: 420,
    button: 0,
  });
  await mobileViewport.dispatchEvent("pointerup", {
    pointerId: 21,
    pointerType: "touch",
    clientX: 120,
    clientY: 420,
    button: 0,
  });
  await expect.poll(async () => Number(await lightbox.getAttribute("data-zoom"))).toBeGreaterThan(100);

  if (testInfo.project.name === "chromium") {
    await page.screenshot({ path: "/tmp/chronohaze-photo-lightbox-mobile.png" });
  }
  await lightbox.locator(".photo-lightbox-btn-close").click();
  await expect(lightbox).toBeHidden();
  expect(errors).toEqual([]);
});

test("photo detail page supports keyboard prev/next navigation", async ({ page }) => {
  const errors = trackPageErrors(page);
  await page.goto("photo/photo-01.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);

  await expect(page.locator(".photo-detail-article, .photo-blue-article")).toBeVisible();
  await expect(page.locator(".photo-detail-pager")).toBeVisible();
  await expect(page.locator(".photo-detail-pager [data-photo-nav-label='next']")).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/photo\/photo-02\.html\?lang=zh$/);
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".photo-detail-pager")).toBeVisible();

  expect(errors).toEqual([]);
});

test("photo detail metadata localizes dates, places, statements, and image alt text", async ({
  page,
}) => {
  const errors = trackPageErrors(page);

  await page.goto("photo/photo-17.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".photo-detail-date")).toHaveText("18 May 2026");
  await expect(page.locator(".photo-detail-article .article-meta")).toHaveText(
    "Ithaca, USA · 2026"
  );
  await expect(page.locator(".photo-detail-statement")).toContainText(
    "one of my last ordinary walks in Ithaca"
  );
  const englishPhotoAlts = await page
    .locator(".photo-detail-gallery img")
    .evaluateAll((images) => images.map((image) => image.getAttribute("alt") || ""));
  expect(englishPhotoAlts.every((alt) => alt.includes("Ithaca, USA · 2026"))).toBe(true);
  expect(englishPhotoAlts.join(" ")).not.toMatch(/[\u3400-\u9fff]/);

  await page.goto("photo/photo-17.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".photo-detail-date")).toHaveText("2026 年 5 月 18 日");
  await expect(page.locator(".photo-detail-statement")).toContainText(
    "观察普通景象怎样慢慢变成记忆"
  );

  await page.goto("photo/photo-14.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".photo-detail-date")).toHaveText("30 August 2025");

  await page.goto("photo/photo-14.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page.locator(".photo-detail-date")).toHaveText("2025 年 8 月 30 日");

  expect(errors).toEqual([]);
});

test("latest Edinburgh photo set exposes its title and leaves its statement blank", async ({ page }) => {
  const errors = trackPageErrors(page);

  await page.goto("photo/photo-18.html?lang=zh", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page).toHaveTitle("湿光 | 摄影 | Chronohaze");
  await expect(page.locator(".photo-detail-article h1")).toHaveText("湿光");
  await expect(page.locator(".photo-detail-statement")).toHaveCount(0);
  await expect(page.locator(".photo-detail-date")).toHaveText("2026 年 10 月 9 日");
  await expect(page.locator(".photo-detail-article .article-meta")).toHaveText(
    "英国爱丁堡 · 2026年"
  );
  await expect(page.locator(".photo-detail-gallery img")).toHaveCount(22);

  await page.goto("photo/photo-18.html?lang=en", { waitUntil: "domcontentloaded" });
  await waitForCriticalLoaderRelease(page);
  await expect(page).toHaveTitle("Wet Light | Photography | Chronohaze");
  await expect(page.locator(".photo-detail-article h1")).toHaveText("Wet Light");
  await expect(page.locator(".photo-detail-date")).toHaveText("9 October 2026");
  await expect(page.locator(".photo-detail-article .article-meta")).toHaveText(
    "Edinburgh, UK · 2026"
  );

  expect(errors).toEqual([]);
});

test("SEO feeds exclude noindex notes and expose current dates", async ({ request }) => {
  const sitemapText = await (await request.get("sitemap.xml")).text();
  expect(sitemapText).not.toContain("notes/theorem11_convexity_note");
  expect(sitemapText).not.toContain("notes/huber_glm_sparsification_refinement_note");
  const lastmods = Array.from(sitemapText.matchAll(/<lastmod>([^<]+)<\/lastmod>/g), (match) => match[1]);
  expect(lastmods.length).toBeGreaterThan(50);
  expect(lastmods.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))).toBe(true);
  expect(lastmods.every((value) => Number.isFinite(Date.parse(value)))).toBe(true);
  expect(lastmods.some((value) => value >= "2026-09-07")).toBe(true);

  const feedText = await (await request.get("feed.xml")).text();
  const lastBuildDate = feedText.match(/<lastBuildDate>([^<]+)<\/lastBuildDate>/)?.[1] || "";
  expect(Date.parse(lastBuildDate)).toBeGreaterThanOrEqual(Date.parse("2026-08-01T00:00:00Z"));
});


test("four earlier mathematics posts have complete Chinese and English views", async ({ page }) => {
  const cases = [
    ["metalcore-piano-lab", "Metalcore Piano Lab | From Audio to Chart", "音频怎么变成谱面", "How the audio becomes a chart"],
    ["spring-2026", "Spring 2026 | A New Research Direction", "这学期我们计划研究", "Our plan this semester"],
    ["isabelle-submodular-greedy", "Early Project Note: Formalising Submodular Greedy", "写进 Isabelle 后碰到的细节", "Details that needed more care in Isabelle"],
    ["first-isabelle-proof", "My First Isabelle Formalization Project", "为什么用 Isabelle", "Why Isabelle?"],
  ];
  for (const [slug, englishTitle, chineseText, englishText] of cases) {
    await page.goto(`post/${slug}.html?lang=en`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    await expect(page.locator('html')).toHaveAttribute("lang", "en");
    await expect(page.locator('.article [data-lang-block="en"]')).toBeVisible();
    await expect(page.locator('.article [data-lang-block="zh"]')).toBeHidden();
    await expect(page.locator('.article [data-lang-block="en"] h1')).toContainText(englishTitle);
    await expect(page.locator('.article [data-lang-block="en"]')).toContainText(englishText);
    await expect(page.locator('.article [data-lang-block="en"] .math-post-nav')).toContainText("Previous note");
    expect(await page.title()).toContain(englishTitle);
    await page.goto(`post/${slug}.html?lang=zh`, { waitUntil: "domcontentloaded" });
    await waitForCriticalLoaderRelease(page);
    await expect(page.locator('html')).toHaveAttribute("lang", "zh-CN");
    await expect(page.locator('.article [data-lang-block="zh"]')).toBeVisible();
    await expect(page.locator('.article [data-lang-block="en"]')).toBeHidden();
    await expect(page.locator('.article [data-lang-block="zh"]')).toContainText(chineseText);
  }
});
