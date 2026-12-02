const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('@playwright/test');

function viewportUnits(value) {
  return value.replace(/(-?\d+(?:\.\d+)?)rpx\b/g, (_, n) => `${Number(n) / 7.5}vw`);
}

// WeChat's simulator scopes WXSS to the native component instances and normalizes bound rpx to px.
require('miniprogram-simulate/src/utils').transformRpx = viewportUnits;
const { root, dom, openGallery, nativeAttribute } = require('./native.cjs');

const output = path.resolve(__dirname, '../evidence');
const viewport = { width: 390, height: 844 };
const browserDefaults = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #f3f5f3; color: #1c312a; font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif; }
  state-gallery, empty-state, loading-more, skeleton, wx-view, wx-image { display: block; }
  wx-text { display: inline; }
  .local-illustration { display: block; width: 100%; height: 100%; object-fit: contain; }
  .proof-environment { display: block; margin: 0 13px; padding: 8px 0; border-top: 1px solid #ecf0ee;
    color: #52695f; font-size: 10px; }
`;

async function addLocalIllustrations(gallery) {
  for (const node of gallery.dom.querySelectorAll('wx-image')) {
    const source = nativeAttribute(node, 'src');
    assert.match(source, /^\/assets\/states\/[a-z-]+\.svg$/);
    const svg = await fs.readFile(path.join(root, source.slice(1)));
    const image = document.createElement('img');
    image.src = `data:image/svg+xml;base64,${svg.toString('base64')}`;
    image.className = 'local-illustration';
    image.alt = '';
    node.append(image);
  }
}

function html(gallery) {
  const styles = [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');
  const markup = gallery.dom.outerHTML.replace(/style="([^"]*)"/g, (_, style) =>
    `style="${viewportUnits(style.replace(/(-?\d+(?:\.\d+)?)px\b/g, '$1rpx'))}"`);
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>${browserDefaults}\n${styles}</style>${markup}</html>`;
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });
  try {
    const gallery = await openGallery('develop');
    await addLocalIllustrations(gallery);
    for (const node of gallery.dom.querySelectorAll('[data-state]')) {
      const caption = document.createElement('span');
      caption.className = 'proof-environment';
      caption.textContent = '微信原生组件模拟 · Mac Chrome · 390 × 844';
      node.append(caption);
    }
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2, locale: 'zh-CN' });
    const externalRequests = [];
    await page.route(/^https?:\/\//, (route) => {
      externalRequests.push(route.request().url());
      return route.abort();
    });
    await page.setContent(html(gallery));
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
    const manifests = Object.entries({
      'empty-no-data': '暂无内容', 'empty-no-result': '没有找到结果', 'empty-network-error': '网络连接异常',
      'empty-no-permission': '暂无访问权限', 'empty-need-auth': '认证后可查看',
      'loading-loading': '正在加载更多', 'loading-no-more': '已显示全部内容', 'loading-error': '加载失败',
      'skeleton-card-list': 'card-list', 'skeleton-detail': 'detail', 'skeleton-home': 'home',
    });
    assert.equal(await page.locator('[data-state]').count(), 11);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    const records = [];
    for (const [state, expected] of manifests) {
      const element = page.locator(`[data-state="${state}"]`);
      assert.equal(await element.getByText(expected, { exact: true }).count(), 1);
      const metrics = await element.evaluate((node) => {
        const count = (name) => node.querySelectorAll(`[class$="--${name}"]`).length;
        const bar = node.querySelector('.skeleton--bar');
        const sweep = bar?.getAnimations().find(({ animationName }) => animationName === 'state-skeleton-sweep');
        let sweepMoves = false;
        if (sweep) {
          sweep.pause();
          sweep.currentTime = 0;
          const start = getComputedStyle(bar).backgroundPosition;
          sweep.currentTime = sweep.effect.getTiming().duration / 2;
          sweepMoves = start !== getComputedStyle(bar).backgroundPosition;
          sweep.play();
        }
        return {
          illustrations: node.querySelectorAll('img').length,
          actions: node.querySelectorAll('wx-button').length,
          cardRows: count('skeleton__card'),
          detailCovers: count('skeleton__cover'),
          detailParagraphs: node.querySelectorAll('[class*="--skeleton__paragraph--"]').length,
          homeEntries: count('skeleton__entry'),
          homeRecommendations: count('skeleton__recommendation'),
          animation: sweep?.animationName ?? null,
          sweepMoves,
        };
      });
      if (state.startsWith('empty-')) assert.equal(metrics.illustrations, 1);
      const actionStates = ['empty-no-result', 'empty-network-error', 'empty-need-auth', 'loading-error'];
      assert.equal(metrics.actions, Number(actionStates.includes(state)));
      if (state === 'skeleton-card-list') assert.equal(metrics.cardRows, 4);
      if (state === 'skeleton-detail') {
        assert.equal(metrics.detailCovers, 1);
        assert.equal(metrics.detailParagraphs, 3);
      }
      if (state === 'skeleton-home') {
        assert.equal(metrics.homeEntries, 4);
        assert.equal(metrics.homeRecommendations, 2);
      }
      if (state.startsWith('skeleton-')) {
        assert.equal(metrics.animation, 'state-skeleton-sweep');
        assert.equal(metrics.sweepMoves, true);
      }
      const file = `screenshots/${state}.png`;
      await element.screenshot({ path: path.join(output, file), animations: 'disabled' });
      records.push({ state, expected, file, ...metrics });
      console.log(`${state} -> ${file} | ${expected} | ${JSON.stringify(metrics)}`);
    }
    for (const width of [320, 430]) {
      await page.setViewportSize({ width, height: viewport.height });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    assert.deepEqual(externalRequests, []);
    await fs.writeFile(path.join(output, 'screenshots.json'), JSON.stringify({
      environment: 'Mac Chrome with official WeChat WXML compiler and miniprogram-simulate',
      viewport, no_horizontal_overflow_at_widths: [320, 390, 430],
      external_request_count: externalRequests.length, status_count: records.length, records,
    }, null, 2) + '\n');
    console.log(`11 screenshots generated with native WXML and TDesign, Chrome ${browser.version()}`);
  } finally {
    dom.window.close();
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
