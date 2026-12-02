const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { after, test } = require('node:test');
const { root, dom, simulate, openGallery, relaunches, mount, skeletonId, emptyId, loadingId, nativeAttribute } = require('./native.cjs');

after(() => dom.window.close());

async function tap(button) {
  button.querySelector('.t-button').dispatchEvent('tap', { bubbles: true });
  await simulate.sleep();
}

for (const environment of ['trial', 'release']) {
  test(`${environment} 直连开发页执行 reLaunch 回首页，未挂载组件`, async (t) => {
    const page = await openGallery(environment);
    t.after(() => page.detach());
    assert.deepEqual(relaunches, ['/pages/home/index']);
    assert.equal(page.data.permitted, false);
    assert.equal(page.querySelectorAll('.specimen').length, 0);
    console.log(`${environment} -> wx.reLaunch /pages/home/index; mounted specimens=0`);
  });
}

test('develop 比照 app 路由直连后挂载 11 个实际组件状态', async (t) => {
  const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json')));
  assert.deepEqual(app.pages, ['pages/home/index', 'pages/dev/components']);
  const page = await openGallery('develop');
  t.after(() => page.detach());
  assert.deepEqual(relaunches, []);
  assert.equal(page.data.permitted, true);
  assert.equal(page.querySelectorAll('.specimen').length, 11);
});

test('环境未知时只执行首页跳转', async (t) => {
  const page = await openGallery('unknown');
  t.after(() => page.detach());
  assert.deepEqual(relaunches, ['/pages/home/index']);
  assert.equal(page.querySelectorAll('.specimen').length, 0);
});

test('5 个空态完整绑定不同插画、标题、说明及可选按钮', async (t) => {
  const page = await openGallery('develop');
  t.after(() => page.detach());
  const variants = [...page.dom.querySelectorAll('empty-state')];
  assert.equal(variants.length, 5);
  const scenes = ['no-data', 'no-result', 'network-error', 'no-permission', 'need-auth'];
  const titles = ['暂无内容', '没有找到结果', '网络连接异常', '暂无访问权限', '认证后可查看'];
  const actions = ['', '清空筛选', '重新加载', '', '去认证'];
  variants.forEach((component, i) => {
    assert.equal(component.parentNode.dataset.state, `empty-${scenes[i]}`);
    assert.equal(component.querySelector('.empty-state--empty__title').textContent, titles[i]);
    assert.ok(component.querySelector('.empty-state--empty__description').textContent.length > 5);
    const image = component.querySelector('.empty-state--empty__image');
    const source = nativeAttribute(image, 'src');
    assert.equal(nativeAttribute(image, 'mode'), 'aspectFit');
    assert.equal(source, `/assets/states/${scenes[i]}.svg`);
    assert.ok(fs.existsSync(path.join(root, source.slice(1))));
    const action = component.querySelector('.empty-state--empty__action');
    assert.equal(action?.textContent.trim() ?? '', actions[i]);
  });
});

test('空态按钮根据当前场景发出 action，调用方可关闭操作', async (t) => {
  const component = await mount(emptyId, { scene: 'no-result' });
  t.after(() => component.detach());
  const actual = [];
  component.addEventListener('action', (e) => actual.push(e.detail));
  await tap(component.querySelector('#action-button'));
  component.setData({ scene: 'network-error' });
  await simulate.sleep();
  await tap(component.querySelector('#action-button'));
  assert.deepEqual(actual, [
    { scene: 'no-result', action: 'reset' },
    { scene: 'network-error', action: 'retry' },
  ]);
  component.setData({ scene: 'need-auth', showAction: false });
  await simulate.sleep();
  assert.ok(!component.querySelector('#action-button'));
  component.instance.act();
  assert.equal(actual.length, 2);
  component.setData({ showAction: true });
  await simulate.sleep();
  await tap(component.querySelector('#action-button'));
  assert.deepEqual(actual.slice(2), [{ scene: 'need-auth', action: 'authenticate' }]);
});

test('列表进入加载、失败重试、结束时反馈与事件跟随状态', async (t) => {
  const component = await mount(loadingId, { status: 'loading' });
  t.after(() => component.detach());
  let retries = 0;
  component.addEventListener('retry', () => { retries += 1; });
  assert.ok(component.dom.textContent.includes('正在加载更多'));
  assert.ok(!component.querySelector('#retry-button'));
  component.setData({ status: 'error' });
  await simulate.sleep();
  await tap(component.querySelector('#retry-button'));
  assert.equal(retries, 1);
  component.setData({ status: 'no-more' });
  await simulate.sleep();
  assert.equal(component.querySelector('.loading-more__end').dom.textContent, '已显示全部内容');
  assert.ok(!component.querySelector('#retry-button'));
  component.instance.retry();
  assert.equal(retries, 1);
});

test('骨架预设默认四行，支持行数变化，详情和首页结构正确', async (t) => {
  const component = await mount(skeletonId);
  t.after(() => component.detach());
  assert.equal(component.querySelectorAll('.skeleton__card').length, 4);
  component.setData({ rows: 2 });
  await simulate.sleep();
  assert.equal(component.querySelectorAll('.skeleton__card').length, 2);
  component.setData({ preset: 'detail' });
  await simulate.sleep();
  assert.ok(component.querySelector('.skeleton__cover'));
  assert.equal(component.querySelectorAll('.skeleton__paragraph').length, 3);
  component.setData({ preset: 'home' });
  await simulate.sleep();
  assert.equal(component.querySelectorAll('.skeleton__entry').length, 4);
  assert.equal(component.querySelectorAll('.skeleton__recommendation').length, 2);
});

test('骨架行数接受 0 到 100 的整数，异常值回落默认四行且可继续更新', async (t) => {
  const component = await mount(skeletonId, { rows: 0 });
  t.after(() => component.detach());
  assert.equal(component.querySelectorAll('.skeleton__card').length, 0);
  for (const [rows, count] of [[100, 100], [2 ** 32, 4], [0, 0], [101, 4], [2, 2], [-1, 4], [1, 1], [1.5, 4], [3, 3]]) {
    component.setData({ rows });
    await simulate.sleep();
    assert.equal(component.querySelectorAll('.skeleton__card').length, count, `rows=${rows}`);
  }
});

test('五个原始 SVG 都在 8KB 以内', () => {
  const folder = path.join(root, 'assets/states');
  const names = fs.readdirSync(folder).sort();
  assert.equal(names.length, 5);
  for (const name of names) {
    assert.match(name, /\.svg$/);
    const body = fs.readFileSync(path.join(folder, name));
    assert.match(body.toString(), /^<svg[ >]/);
    assert.ok(body.length > 0 && body.length <= 8192);
  }
});
